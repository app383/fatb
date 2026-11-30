import React, { useMemo, useState } from 'react';
import {
  Apple,
  Check,
  ChevronRight,
  Copy,
  HeartHandshake,
  MapPin,
  Phone,
  Pill,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { AppStore } from '../store/useAppStore';
import type { RouteId, SharedMedication } from '../types/app';
import { calculatePregnancyStatus } from '../lib/pregnancy';
import { formatDateLocalized, t, todayYmd } from '../lib/i18n';
import { ModalSheet } from '../components/BrandEmblem';

export function PregnantScreen({
  store,
  onNavigate,
}: {
  store: AppStore;
  onNavigate: (route: RouteId) => void;
}) {
  const { lang, data, activePartner, toggleMedicationToday, updateData, showToast } = store;
  const status = useMemo(() => calculatePregnancyStatus(data.profile.dueDate), [data.profile.dueDate]);
  const today = todayYmd();

  const [medModalOpen, setMedModalOpen] = useState(false);
  const [mName, setMName] = useState('');
  const [mDosage, setMDosage] = useState('');
  const [mTime, setMTime] = useState('09:00');
  const [mSchedule, setMSchedule] = useState('');
  const [mNotes, setMNotes] = useState('');

  const checkedTodayCount = data.medications.filter((m) => m.checkedDate === today).length;
  const primaryContacts = data.contacts.filter((c) => c.isPrimaryCare);

  const addMedication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mName.trim()) return;
    const hour = parseInt(mTime.split(':')[0] || '8', 10);
    const timeOfDay: SharedMedication['timeOfDay'] = hour < 12 ? 'morning' : hour < 17 ? 'midday' : 'evening';
    const next: SharedMedication = {
      id: `med-${Date.now()}`,
      name: mName.trim(),
      dosage: mDosage.trim() || '1 dose',
      scheduleFr: mSchedule.trim() || `Quotidien · ${mTime}`,
      scheduleEn: mSchedule.trim() || `Daily · ${mTime}`,
      timeOfDay,
      timeLabel: mTime,
      notesFr: mNotes.trim() || undefined,
      notesEn: mNotes.trim() || undefined,
    };
    updateData((d) => ({ ...d, medications: [...d.medications, next] }));
    setMName('');
    setMDosage('');
    setMSchedule('');
    setMNotes('');
    setMedModalOpen(false);
    showToast(lang === 'fr' ? 'Médicament ajouté au suivi partagé' : 'Medication added to shared schedule', 'success');
  };

  const deleteMed = (id: string) => {
    updateData((d) => ({ ...d, medications: d.medications.filter((m) => m.id !== id) }));
    showToast(lang === 'fr' ? 'Médicament retiré' : 'Medication removed');
  };

  const trimesterRoadmap = [
    {
      num: 1,
      weeksFr: 'Semaines 1 – 13',
      weeksEn: 'Weeks 1 – 13',
      titleFr: 'Confirmation clinique & Protocole RMA',
      titleEn: 'Clinical confirmation & RMA protocol',
      bulletsFr: [
        'Échographies de viabilité avec Dr. Brauer (RMA NY)',
        'Estrace 2 mg (3x/j) & PIO 50 mg/1 ml soir jusqu’au feu vert OB',
        'Inscription Programme Maternité 32BJ & dépistage NIPT',
      ],
      bulletsEn: [
        'Viability ultrasounds with Dr. Brauer (RMA NY)',
        'Estrace 2 mg (3x/day) & evening PIO 50 mg/1 ml until OB clearance',
        '32BJ Maternity Program enrollment & NIPT screening',
      ],
    },
    {
      num: 2,
      weeksFr: 'Semaines 14 – 27',
      weeksEn: 'Weeks 14 – 27',
      titleFr: 'Croissance, morphologie & confort',
      titleEn: 'Growth, anatomy scan & comfort',
      bulletsFr: [
        'Échographie morphologique complète à la semaine 20',
        'Test de glycémie (diabète gestationnel) entre S24 et S28',
        'Commande du tire-lait pris en charge par 32BJ',
      ],
      bulletsEn: [
        'Detailed 20-week anatomy ultrasound',
        'Gestational diabetes glucose test between W24–W28',
        'Order 32BJ-covered breast pump',
      ],
    },
    {
      num: 3,
      weeksFr: 'Semaines 28 – 40+',
      weeksEn: 'Weeks 28 – 40+',
      titleFr: 'Préparation Elmhurst & Rencontre',
      titleEn: 'Elmhurst readiness & meeting baby',
      bulletsFr: [
        'Comptage quotidien des mouvements (10 coups en moins de 2 h)',
        'Vaccin Tdap, dépistage Streptocoque B (S36) & visite maternité Elmhurst',
        'Valises Maman & Bébé prêtes + siège auto installé',
      ],
      bulletsEn: [
        'Daily kick counts (10 movements within 2 hours)',
        'Tdap vaccine, Group B Strep swab (W36) & Elmhurst maternity tour',
        'Mom & Baby hospital bags packed + infant car seat installed',
      ],
    },
  ];

  return (
    <div className="space-y-5">
      {/* Confirmed Clinical Pregnancy Dashboard Header */}
      <section className="hero-gradient rounded-3xl p-5 sm:p-6 shadow-lift">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider opacity-85">
              {lang === 'fr' ? 'Grossesse clinique confirmée' : 'Confirmed Clinical Pregnancy'}
            </p>
            <h1 className="font-display text-3xl font-semibold">
              {lang === 'fr'
                ? `Terme : ${formatDateLocalized(data.profile.dueDate, lang)}`
                : `EDD: ${formatDateLocalized(data.profile.dueDate, lang)}`}
            </h1>
            <p className="text-xs sm:text-sm opacity-90">
              {data.profile.obName} · {data.profile.hospitalName}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="font-display text-2xl font-semibold tabular-nums">
              {status.weeks}
              {lang === 'fr' ? ' SA' : 'w'} + {status.days}
              {lang === 'fr' ? 'j' : 'd'}
            </div>
            <div className="text-xs opacity-85">
              {t(lang, 'trimester')} {status.trimester} · {status.daysRemaining} {t(lang, 'daysLeft')}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Shared Daily Medication Checklist */}
        <div className="lg:col-span-7 space-y-5">
          <section className="card-soft p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Pill className="w-4 h-4 text-primary" />
                  <h2 className="font-display text-lg font-semibold text-foreground">
                    {lang === 'fr' ? 'Médicaments quotidiens partagés' : 'Shared Daily Medications'}
                  </h2>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {lang === 'fr'
                    ? `Réinitialisation automatique chaque matin · ${checkedTodayCount}/${data.medications.length} pris aujourd’hui`
                    : `Resets automatically every morning · ${checkedTodayCount}/${data.medications.length} taken today`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMedModalOpen(true)}
                className="min-h-[38px] px-3 rounded-xl bg-muted hover:bg-accent text-xs font-semibold text-foreground inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                {t(lang, 'add')}
              </button>
            </div>

            <div className="space-y-2.5">
              {data.medications.map((med) => {
                const isDone = med.checkedDate === today;
                return (
                  <div
                    key={med.id}
                    className={`rounded-2xl border p-3.5 flex items-start justify-between gap-3 transition-colors ${
                      isDone ? 'bg-success-container/40 border-success/30' : 'bg-surface border-border'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        toggleMedicationToday(med.id);
                        showToast(
                          isDone
                            ? lang === 'fr'
                              ? `${med.name} décoché`
                              : `${med.name} unchecked`
                            : lang === 'fr'
                              ? `${med.name} coché par ${activePartner === 'fatou' ? 'Fatou' : 'Bala'}`
                              : `${med.name} checked by ${activePartner === 'fatou' ? 'Fatou' : 'Bala'}`,
                          isDone ? 'default' : 'success',
                        );
                      }}
                      className="flex items-start gap-3 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                          isDone
                            ? 'bg-success border-success text-white'
                            : 'bg-card border-muted-foreground/40'
                        }`}
                      >
                        {isDone && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-semibold ${
                            isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                          }`}
                        >
                          {med.name} · <span className="font-normal">{med.dosage}</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {lang === 'fr' ? med.scheduleFr : med.scheduleEn}
                        </div>
                        {(med.notesFr || med.notesEn) && (
                          <div className="text-[11px] text-muted-foreground/90 mt-1">
                            {lang === 'fr' ? med.notesFr : med.notesEn}
                          </div>
                        )}
                        {isDone && med.checkedBy && (
                          <div className="text-[11px] font-semibold text-success mt-1">
                            {lang === 'fr'
                              ? `Validé par ${med.checkedBy === 'fatou' ? 'Fatou' : 'Bala'}`
                              : `Checked by ${med.checkedBy === 'fatou' ? 'Fatou' : 'Bala'}`}
                          </div>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMed(med.id)}
                      aria-label={t(lang, 'delete')}
                      className="min-h-[36px] min-w-[36px] rounded-xl text-muted-foreground hover:text-alert hover:bg-alert-container flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Trimester 1 / 2 / 3 Milestone Roadmap */}
          <section className="card-soft p-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-foreground">
              {lang === 'fr' ? 'Feuille de route T1 · T2 · T3' : 'Trimester 1 · 2 · 3 Roadmap'}
            </h2>
            <div className="space-y-3">
              {trimesterRoadmap.map((tri) => {
                const isCurrent = tri.num === status.trimester;
                return (
                  <div
                    key={tri.num}
                    className={`rounded-2xl p-4 border ${
                      isCurrent ? 'bg-muted/80 border-primary/40' : 'bg-surface border-border'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-primary">
                        {t(lang, 'trimester')} {tri.num} · {lang === 'fr' ? tri.weeksFr : tri.weeksEn}
                      </span>
                      {isCurrent && (
                        <span className="text-[11px] font-semibold text-primary">
                          {lang === 'fr' ? 'En cours' : 'Current'}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-base font-semibold text-foreground mt-1">
                      {lang === 'fr' ? tri.titleFr : tri.titleEn}
                    </h3>
                    <ul className="mt-2 space-y-1 text-xs text-muted-foreground list-disc pl-4">
                      {(lang === 'fr' ? tri.bulletsFr : tri.bulletsEn).map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Primary Care Contacts + Nutrition & Safety Guides */}
        <div className="lg:col-span-5 space-y-5">
          <section className="card-soft p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-primary" />
              <h2 className="font-display text-lg font-semibold text-foreground">
                {lang === 'fr' ? 'Équipe de soins principale' : 'Primary Care Contacts'}
              </h2>
            </div>

            <div className="divide-y divide-border/75">
              {primaryContacts.map((c) => (
                <div key={c.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                  <div>
                    <div className="text-sm font-semibold text-foreground">{c.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {c.organization} · {lang === 'fr' ? c.roleFr : c.roleEn}
                    </div>
                    {c.address && <div className="text-[11px] text-muted-foreground mt-0.5">{c.address}</div>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}
                      className="min-h-[36px] px-3 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {c.phone}
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(c.phone).catch(() => {});
                        showToast(t(lang, 'copiedToast'), 'success');
                      }}
                      className="min-h-[36px] px-2.5 rounded-xl bg-muted text-foreground text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {t(lang, 'copyAction')}
                    </button>
                    {c.address && (
                      <a
                        href={`https://maps.google.com/?q=${encodeURIComponent(c.address)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="min-h-[36px] px-2.5 rounded-xl bg-muted text-foreground text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Maps
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Nutrition & Safety Guides */}
          <section className="card-soft p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <Apple className="w-4 h-4 text-primary" />
              <h2 className="font-display text-lg font-semibold text-foreground">
                {lang === 'fr' ? 'Nutrition & Précautions' : 'Nutrition & Safety Guide'}
              </h2>
            </div>

            <div className="space-y-2.5 text-xs text-foreground/90">
              <div className="rounded-2xl bg-success-container/60 p-3.5 space-y-1">
                <div className="font-semibold text-success">
                  {lang === 'fr' ? 'À privilégier au quotidien' : 'Daily Priorities'}
                </div>
                <p className="leading-relaxed">
                  {lang === 'fr'
                    ? '2 à 2,5 L d’eau, folate (épinards, lentilles), fer doux, calcium pasteurisé, protéines bien cuites et saumon faible en mercure.'
                    : '2–2.5 L water, folate (spinach, lentils), gentle iron, pasteurized calcium, thoroughly cooked proteins, and low-mercury salmon.'}
                </p>
              </div>
              <div className="rounded-2xl bg-alert-container/70 p-3.5 space-y-1">
                <div className="font-semibold text-alert">
                  {lang === 'fr' ? 'À éviter pendant la grossesse' : 'Avoid During Pregnancy'}
                </div>
                <p className="leading-relaxed">
                  {lang === 'fr'
                    ? 'Poissons crus / sushis crus, fromages au lait cru, viandes saignantes, alcool, caféine > 200 mg/j et anti-inflammatoires AINS.'
                    : 'Raw fish/sushi, unpasteurized soft cheeses, undercooked meats, alcohol, caffeine > 200 mg/day, and NSAIDs.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('medication-safety')}
              className="w-full min-h-[44px] px-4 rounded-2xl bg-muted hover:bg-accent text-xs font-semibold text-foreground flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-success" />
                {lang === 'fr' ? 'Ouvrir le Guide Sécurité Médicaments' : 'Open Medication Safety Guide'}
              </span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
          </section>
        </div>
      </div>

      {/* Add Medication Modal */}
      <ModalSheet
        open={medModalOpen}
        onClose={() => setMedModalOpen(false)}
        title={lang === 'fr' ? 'Ajouter un médicament quotidien' : 'Add Daily Medication'}
      >
        <form onSubmit={addMedication} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Nom *' : 'Medication name *'}
            </label>
            <input
              required
              value={mName}
              onChange={(e) => setMName(e.target.value)}
              placeholder="Ex. Vitamine D3"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Dosage' : 'Dosage'}
              </label>
              <input
                value={mDosage}
                onChange={(e) => setMDosage(e.target.value)}
                placeholder="1000 UI"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Heure' : 'Time'}
              </label>
              <input
                type="time"
                value={mTime}
                onChange={(e) => setMTime(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Horaire / instruction' : 'Schedule / instructions'}
            </label>
            <input
              value={mSchedule}
              onChange={(e) => setMSchedule(e.target.value)}
              placeholder={lang === 'fr' ? 'Avec le petit-déjeuner' : 'With breakfast'}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">Notes</label>
            <input
              value={mNotes}
              onChange={(e) => setMNotes(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMedModalOpen(false)}
              className="min-h-[44px] px-4 rounded-xl bg-muted text-sm font-semibold"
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
