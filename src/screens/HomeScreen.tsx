import React, { useMemo, useState } from 'react';
import {
  Baby,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  CreditCard,
  Edit3,
  HeartPulse,
  Lock,
  MapPin,
  Phone,
  Pill,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { AppStore } from '../store/useAppStore';
import type { MedicalContact, RouteId } from '../types/app';
import { ALL_WEEKS_GUIDE, calculatePregnancyStatus } from '../lib/pregnancy';
import { runSmartLocalSearch } from '../lib/localEngines';
import { formatDateLocalized, formatDateTimeLocalized, t, todayYmd } from '../lib/i18n';
import { ModalSheet } from '../components/BrandEmblem';

export function HomeScreen({
  store,
  onNavigate,
  onOpenWeek,
}: {
  store: AppStore;
  onNavigate: (route: RouteId) => void;
  onOpenWeek: (week: number) => void;
}) {
  const { lang, data, activePartner, toggleMedicationToday, updateData, showToast } = store;
  const [searchQuery, setSearchQuery] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const [expandedContactId, setExpandedContactId] = useState<string | null>(data.contacts[0]?.id ?? null);
  const [editingContact, setEditingContact] = useState<MedicalContact | null>(null);
  const [contactModalOpen, setContactModalOpen] = useState(false);

  // Contact form state
  const [cName, setCName] = useState('');
  const [cRole, setCRole] = useState('');
  const [cOrg, setCOrg] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cAddress, setCAddress] = useState('');
  const [cNotes, setCNotes] = useState('');

  const status = useMemo(() => calculatePregnancyStatus(data.profile.dueDate), [data.profile.dueDate]);
  const weekGuide = ALL_WEEKS_GUIDE[Math.min(41, Math.max(0, status.weeks - 1))];
  const today = todayYmd();

  const todayFormatted = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(new Date()),
    [lang],
  );

  // On-device Smart Fuzzy Search (accent-insensitive + Levenshtein, excludes ID cards)
  const searchHits = useMemo(
    () =>
      runSmartLocalSearch({
        query: searchQuery,
        lang,
        notes: data.notes,
        contacts: data.contacts,
        appointments: data.appointments,
        checklist: data.checklist,
        walletCards: data.walletCards,
        medications: data.medications,
      }),
    [searchQuery, lang, data.notes, data.contacts, data.appointments, data.checklist, data.walletCards, data.medications],
  );

  // Next-4 Live Queue (today's unchecked meds first, then checked meds / top tasks)
  const liveQueue = useMemo(() => {
    const sortedMeds = [...data.medications].sort((a, b) => {
      const aDone = a.checkedDate === today ? 1 : 0;
      const bDone = b.checkedDate === today ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      return a.timeLabel.localeCompare(b.timeLabel);
    });
    return sortedMeds.slice(0, 4);
  }, [data.medications, today]);

  // Next upcoming appointment
  const nextAppt = useMemo(() => {
    const sorted = [...data.appointments].sort((a, b) => a.dateTime.localeCompare(b.dateTime));
    return sorted[0] ?? null;
  }, [data.appointments]);

  // Contacts sorted by recent usage, limited to 3 compact accordion rows unless searching
  const visibleContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    const sorted = [...data.contacts].sort((a, b) => (b.lastUsedAt ?? '').localeCompare(a.lastUsedAt ?? ''));
    const filtered = q
      ? sorted.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.organization.toLowerCase().includes(q) ||
            c.phone.toLowerCase().includes(q),
        )
      : sorted.slice(0, 3);
    return filtered;
  }, [data.contacts, contactSearch]);

  const nonIdCards = useMemo(() => data.walletCards.filter((c) => c.type !== 'id'), [data.walletCards]);
  const idCardCount = useMemo(() => data.walletCards.filter((c) => c.type === 'id').length, [data.walletCards]);

  const openNewContact = () => {
    setEditingContact(null);
    setCName('');
    setCRole('');
    setCOrg('');
    setCPhone('');
    setCAddress('');
    setCNotes('');
    setContactModalOpen(true);
  };

  const openEditContact = (c: MedicalContact) => {
    setEditingContact(c);
    setCName(c.name);
    setCRole(lang === 'fr' ? c.roleFr : c.roleEn);
    setCOrg(c.organization);
    setCPhone(c.phone);
    setCAddress(c.address ?? '');
    setCNotes((lang === 'fr' ? c.notesFr : c.notesEn) ?? '');
    setContactModalOpen(true);
  };

  const saveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim() || !cPhone.trim()) return;
    if (editingContact) {
      updateData((d) => ({
        ...d,
        contacts: d.contacts.map((c) =>
          c.id === editingContact.id
            ? {
                ...c,
                name: cName.trim(),
                roleFr: cRole.trim() || c.roleFr,
                roleEn: cRole.trim() || c.roleEn,
                organization: cOrg.trim() || c.organization,
                phone: cPhone.trim(),
                address: cAddress.trim() || undefined,
                notesFr: cNotes.trim() || undefined,
                notesEn: cNotes.trim() || undefined,
                lastUsedAt: new Date().toISOString(),
              }
            : c,
        ),
      }));
      showToast(lang === 'fr' ? 'Contact mis à jour' : 'Contact updated', 'success');
    } else {
      const next: MedicalContact = {
        id: `cnt-${Date.now()}`,
        name: cName.trim(),
        roleFr: cRole.trim() || 'Équipe médicale',
        roleEn: cRole.trim() || 'Care team',
        organization: cOrg.trim() || 'Cabinet médical',
        phone: cPhone.trim(),
        address: cAddress.trim() || undefined,
        notesFr: cNotes.trim() || undefined,
        notesEn: cNotes.trim() || undefined,
        lastUsedAt: new Date().toISOString(),
      };
      updateData((d) => ({ ...d, contacts: [next, ...d.contacts] }));
      showToast(lang === 'fr' ? 'Contact ajouté' : 'Contact added', 'success');
    }
    setContactModalOpen(false);
  };

  const deleteContact = (id: string) => {
    updateData((d) => ({ ...d, contacts: d.contacts.filter((c) => c.id !== id) }));
    showToast(lang === 'fr' ? 'Contact supprimé' : 'Contact deleted');
  };

  const copyText = (value: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    showToast(t(lang, 'copiedToast'), 'success');
  };

  const latestBump = data.bumpPhotos[data.bumpPhotos.length - 1];

  return (
    <div className="space-y-5">
      {/* Date Greeting + Smart Fuzzy Search directly under date header */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground capitalize">
              {todayFormatted}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground mt-0.5">
              {lang === 'fr'
                ? `Bonjour ${activePartner === 'fatou' ? 'Fatou' : 'Bala'}`
                : `Hello ${activePartner === 'fatou' ? 'Fatou' : 'Bala'}`}
            </h1>
          </div>
          <p className="text-xs text-muted-foreground">
            {t(lang, 'sharedLive')}
          </p>
        </div>

        {/* Smart Local Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t(lang, 'searchPlaceholder')}
            className="w-full min-h-[46px] pl-10 pr-10 rounded-2xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground shadow-soft focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {searchQuery.trim().length >= 2 && (
            <div className="absolute left-0 right-0 mt-2 z-30 rounded-2xl bg-card border border-border shadow-lift overflow-hidden">
              {searchHits.length === 0 ? (
                <div className="px-4 py-3.5 text-xs text-muted-foreground">
                  {lang === 'fr'
                    ? 'Aucun résultat local (les pièces d’identité restent protégées par PIN).'
                    : 'No local matches (ID documents remain PIN-protected).'}
                </div>
              ) : (
                <ul className="divide-y divide-border/70 max-h-72 overflow-y-auto">
                  {searchHits.map((hit) => (
                    <li key={hit.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          if (hit.weekNumber) {
                            onOpenWeek(hit.weekNumber);
                          } else {
                            onNavigate(hit.route);
                          }
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-muted/60 transition-colors flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-primary">
                            {lang === 'fr' ? hit.kindFr : hit.kindEn}
                          </div>
                          <div className="text-sm font-semibold text-foreground truncate">{hit.title}</div>
                          <div className="text-xs text-muted-foreground truncate">{hit.subtitle}</div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Main Responsive 2-Column Desktop / Single-Column Mobile Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column (Primary Pregnancy Journey & Live Queue) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Hero Pregnancy Card */}
          <section className="hero-gradient rounded-3xl p-5 sm:p-6 shadow-lift">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider opacity-85">
                  {t(lang, 'trimester')} {status.trimester} · {t(lang, 'dueDateLabel')} {formatDateLocalized(data.profile.dueDate, lang)}
                </p>
                <div className="flex items-baseline gap-2.5 mt-1.5">
                  <span className="font-display text-4xl sm:text-5xl font-semibold tabular-nums">
                    {status.weeks}
                    <span className="text-2xl font-normal opacity-90">
                      {lang === 'fr' ? ' SA' : 'w'}
                    </span>
                  </span>
                  <span className="text-lg font-medium opacity-90 tabular-nums">
                    + {status.days} {lang === 'fr' ? 'j' : 'd'}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <div className="font-display text-2xl sm:text-3xl font-semibold tabular-nums">
                  {status.daysRemaining}
                </div>
                <div className="text-xs opacity-85">{t(lang, 'daysLeft')}</div>
              </div>
            </div>

            <div className="mt-5 space-y-1.5">
              <div className="flex items-center justify-between text-xs opacity-90">
                <span>{lang === 'fr' ? 'Progression globale' : 'Overall progress'}</span>
                <span className="font-semibold tabular-nums">{status.progressPercent} %</span>
              </div>
              <progress value={status.progressPercent} max={100} className="w-full h-2" />
            </div>

            {/* Integrated 42-Week Baby Development Preview */}
            <button
              type="button"
              onClick={() => onOpenWeek(status.weeks)}
              className="mt-5 w-full rounded-2xl bg-black/15 hover:bg-black/20 px-4 py-3.5 text-left transition-colors flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Baby className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs opacity-85">
                    {lang === 'fr'
                      ? `Semaine ${weekGuide.week} · Taille d’une ${weekGuide.sizeFr.toLowerCase()} · ${weekGuide.lengthCm}`
                      : `Week ${weekGuide.week} · Size of a ${weekGuide.sizeEn.toLowerCase()} · ${weekGuide.lengthCm}`}
                  </div>
                  <div className="text-sm font-semibold truncate mt-0.5">
                    {lang === 'fr' ? weekGuide.titleFr : weekGuide.titleEn}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 shrink-0 opacity-90" />
            </button>
          </section>

          {/* Next-4 Live Queue */}
          <section className="card-soft p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Pill className="w-4 h-4 text-primary" />
                <h2 className="font-display text-lg font-semibold text-foreground">
                  {t(lang, 'nextFourTitle')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('pregnant')}
                className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
              >
                {lang === 'fr' ? 'Tout voir' : 'See all'}
              </button>
            </div>

            <div className="space-y-2.5">
              {liveQueue.map((med, idx) => {
                const isDone = med.checkedDate === today;
                const isLead = idx === 0 && !isDone;
                return (
                  <button
                    key={med.id}
                    type="button"
                    onClick={() => {
                      toggleMedicationToday(med.id);
                      showToast(
                        isDone
                          ? lang === 'fr'
                            ? `${med.name} décoché`
                            : `${med.name} unchecked`
                          : lang === 'fr'
                            ? `${med.name} validé par ${activePartner === 'fatou' ? 'Fatou' : 'Bala'}`
                            : `${med.name} checked by ${activePartner === 'fatou' ? 'Fatou' : 'Bala'}`,
                        isDone ? 'default' : 'success',
                      );
                    }}
                    className={`w-full text-left rounded-2xl transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      isLead
                        ? 'p-4 bg-muted/80 border border-primary/30'
                        : 'px-3.5 py-2.5 hover:bg-muted/50 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                          isDone
                            ? 'bg-success text-white border-success'
                            : isLead
                              ? 'bg-card border-primary text-primary'
                              : 'bg-card border-border text-muted-foreground'
                        }`}
                      >
                        {isDone ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <span className="text-xs font-bold tabular-nums">{idx + 1}</span>
                        )}
                      </span>
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-semibold truncate ${
                            isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                          }`}
                        >
                          {med.name} · <span className="font-normal">{med.dosage}</span>
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {lang === 'fr' ? med.scheduleFr : med.scheduleEn}
                          {isDone && med.checkedBy
                            ? ` · ${lang === 'fr' ? 'Par' : 'By'} ${med.checkedBy === 'fatou' ? 'Fatou' : 'Bala'}`
                            : ''}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-primary shrink-0">
                      {med.timeLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Upcoming Appointment + Bump Photo + Med Safety row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Next Appointment */}
            <section className="card-soft p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                  <Calendar className="w-4 h-4" />
                  <span>{t(lang, 'nextAppointment')}</span>
                </div>
                {nextAppt ? (
                  <div className="mt-2.5 space-y-1">
                    <h3 className="font-display text-base font-semibold text-foreground leading-snug">
                      {lang === 'fr' ? nextAppt.titleFr : nextAppt.titleEn}
                    </h3>
                    <p className="text-xs font-medium text-foreground/85 tabular-nums">
                      {formatDateTimeLocalized(nextAppt.dateTime, lang)}
                    </p>
                    <p className="text-xs text-muted-foreground">{nextAppt.provider}</p>
                    <p className="text-xs text-muted-foreground truncate">{nextAppt.location}</p>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground mt-2">
                    {lang === 'fr' ? 'Aucun rendez-vous planifié.' : 'No upcoming visits.'}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tools')}
                className="text-xs font-semibold text-primary hover:underline text-left"
              >
                {lang === 'fr' ? 'Gérer les rappels 48h →' : 'Manage 48h reminders →'}
              </button>
            </section>

            {/* Bump Photo Quick Card */}
            <section className="card-soft p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                  <Camera className="w-4 h-4" />
                  <span>{t(lang, 'secBump')}</span>
                </div>
                {latestBump ? (
                  <div className="mt-2.5 flex items-center gap-3">
                    {latestBump.imageDataUrl ? (
                      <img
                        src={latestBump.imageDataUrl}
                        alt={latestBump.caption}
                        className="w-14 h-14 rounded-2xl object-cover border border-border shrink-0"
                      />
                    ) : (
                      <div
                        className="w-14 h-14 rounded-2xl border border-border flex flex-col items-center justify-center shrink-0"
                        style={{ backgroundColor: latestBump.toneHex }}
                      >
                        <span className="font-display text-sm font-bold text-espresso">S{latestBump.week}</span>
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-foreground">
                        {lang === 'fr' ? `Semaine ${latestBump.week}` : `Week ${latestBump.week}`}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{latestBump.caption}</p>
                    </div>
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('bump')}
                className="text-xs font-semibold text-primary hover:underline text-left"
              >
                {lang === 'fr' ? 'Ouvrir & comparer →' : 'Open & compare →'}
              </button>
            </section>
          </div>
        </div>

        {/* Right Column (Stacked Wallet, Medical Contacts Book, Med Safety Shortcut) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Stacked Health Wallet Quick Card */}
          <section className="card-soft p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-primary" />
                <h2 className="font-display text-lg font-semibold text-foreground">{t(lang, 'secWallet')}</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('wallet')}
                className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
              >
                {lang === 'fr' ? 'Ouvrir' : 'Open'}
              </button>
            </div>

            <div className="space-y-2">
              {nonIdCards.slice(0, 2).map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onNavigate('wallet')}
                  className="w-full text-left rounded-2xl p-3.5 text-white shadow-soft hover:brightness-105 transition-all cursor-pointer"
                  style={{ backgroundColor: card.accentHex }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold opacity-90">{card.issuer}</span>
                    <span className="text-[11px] font-mono opacity-90">{card.number}</span>
                  </div>
                  <div className="font-display text-base font-semibold mt-1">{card.label}</div>
                </button>
              ))}

              <button
                type="button"
                onClick={() => onNavigate('wallet')}
                className="w-full rounded-2xl px-3.5 py-3 bg-muted/70 hover:bg-muted border border-border flex items-center justify-between text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-primary" />
                  {lang === 'fr'
                    ? `${idCardCount} pièce(s) d’identité protégée(s) par PIN`
                    : `${idCardCount} PIN-protected ID document(s)`}
                </span>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          </section>

          {/* Medical Contact Book (Compact 3 Accordion Rows) */}
          <section className="card-soft p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HeartPulse className="w-4 h-4 text-primary" />
                <h2 className="font-display text-lg font-semibold text-foreground">
                  {t(lang, 'contactsBook')}
                </h2>
              </div>
              <button
                type="button"
                onClick={openNewContact}
                className="min-h-[36px] px-2.5 rounded-xl bg-muted hover:bg-accent text-xs font-semibold text-foreground inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                {t(lang, 'add')}
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                placeholder={lang === 'fr' ? 'Filtrer les contacts…' : 'Filter contacts…'}
                className="w-full min-h-[40px] pl-8 pr-3 rounded-xl bg-surface border border-input text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="divide-y divide-border/75">
              {visibleContacts.map((contact, idx) => {
                const isOpen = expandedContactId === contact.id;
                return (
                  <div key={contact.id} className="py-2.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => setExpandedContactId(isOpen ? null : contact.id)}
                      className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-foreground truncate">
                          {contact.name}
                          {idx === 0 && !contactSearch && (
                            <span className="ml-2 text-[11px] font-semibold text-primary">
                              · {t(lang, 'recentTag')}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {contact.organization} · {contact.phone}
                        </div>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="pt-2 pb-1 space-y-2.5 text-xs">
                        <p className="text-muted-foreground">
                          {lang === 'fr' ? contact.roleFr : contact.roleEn}
                        </p>
                        {contact.address && (
                          <p className="text-foreground/80">{contact.address}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <a
                            href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                            className="min-h-[38px] px-3 rounded-xl bg-primary text-primary-foreground font-semibold inline-flex items-center gap-1.5"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            {t(lang, 'callAction')}
                          </a>
                          {contact.address && (
                            <a
                              href={`https://maps.google.com/?q=${encodeURIComponent(contact.address)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="min-h-[38px] px-3 rounded-xl bg-muted hover:bg-accent text-foreground font-semibold inline-flex items-center gap-1.5"
                            >
                              <MapPin className="w-3.5 h-3.5" />
                              {t(lang, 'directionsAction')}
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => copyText(contact.phone)}
                            className="min-h-[38px] px-3 rounded-xl bg-muted hover:bg-accent text-foreground font-semibold inline-flex items-center gap-1.5"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            {t(lang, 'copyAction')}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditContact(contact)}
                            aria-label={t(lang, 'edit')}
                            className="min-h-[38px] min-w-[38px] rounded-xl bg-muted/60 hover:bg-muted text-foreground flex items-center justify-center"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteContact(contact.id)}
                            aria-label={t(lang, 'delete')}
                            className="min-h-[38px] min-w-[38px] rounded-xl bg-alert-container text-alert flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Medication Safety Shortcut Card */}
          <button
            type="button"
            onClick={() => onNavigate('medication-safety')}
            className="w-full card-soft p-4 hover:bg-muted/40 transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-success-container text-success flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-foreground">{t(lang, 'secMedSafety')}</div>
                <div className="text-xs text-muted-foreground truncate">
                  {lang === 'fr'
                    ? 'Guide bilingue hors-ligne & export PDF'
                    : 'Bilingual offline reference & PDF export'}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
          </button>
        </div>
      </div>

      {/* Add/Edit Contact Modal */}
      <ModalSheet
        open={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        title={
          editingContact
            ? lang === 'fr'
              ? 'Modifier le contact'
              : 'Edit Contact'
            : lang === 'fr'
              ? 'Nouveau contact médical'
              : 'New Medical Contact'
        }
      >
        <form onSubmit={saveContact} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Nom / Service *' : 'Name / Clinic *'}
            </label>
            <input
              required
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Organisation' : 'Organization'}
              </label>
              <input
                value={cOrg}
                onChange={(e) => setCOrg(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Téléphone *' : 'Phone *'}
              </label>
              <input
                required
                value={cPhone}
                onChange={(e) => setCPhone(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Spécialité / Rôle' : 'Specialty / Role'}
            </label>
            <input
              value={cRole}
              onChange={(e) => setCRole(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Adresse' : 'Address'}
            </label>
            <input
              value={cAddress}
              onChange={(e) => setCAddress(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">Notes</label>
            <textarea
              rows={2}
              value={cNotes}
              onChange={(e) => setCNotes(e.target.value)}
              className="w-full p-3 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setContactModalOpen(false)}
              className="min-h-[44px] px-4 rounded-xl bg-muted text-sm font-semibold text-foreground"
            >
              {t(lang, 'cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
            >
              {t(lang, 'save')}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
