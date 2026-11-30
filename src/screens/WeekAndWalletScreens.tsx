import React, { useEffect, useMemo, useState } from 'react';
import {
  Baby,
  Copy,
  CreditCard,
  FileDown,
  ImagePlus,
  Lock,
  Plus,
  ScanText,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  Volume2,
  VolumeX,
  ZoomIn,
} from 'lucide-react';
import type { AppStore } from '../store/useAppStore';
import type { WalletCard, WalletCardType } from '../types/app';
import { ALL_WEEKS_GUIDE, speakWeekSummary, stopSpeech } from '../lib/pregnancy';
import {
  exportMedicationSafetyPdf,
  normalizeSearchText,
  parseCardTextLocally,
} from '../lib/localEngines';
import { MEDICATION_SAFETY_LIST } from '../data/seedData';
import { t } from '../lib/i18n';
import { ModalSheet, PinKeypad } from '../components/BrandEmblem';

// ---------------------------------------------------------------------------
// 1. 42-Week Baby Development Viewer (S1–S42) with FR/EN Web Speech Narration
// ---------------------------------------------------------------------------
export function WeekViewerScreen({
  store,
  selectedWeek,
  onSelectWeek,
}: {
  store: AppStore;
  selectedWeek: number;
  onSelectWeek: (w: number) => void;
}) {
  const { lang, showToast } = store;
  const [speaking, setSpeaking] = useState(false);

  const guide = ALL_WEEKS_GUIDE[Math.min(41, Math.max(0, selectedWeek - 1))];

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  const toggleSpeech = () => {
    if (speaking) {
      stopSpeech();
      setSpeaking(false);
    } else {
      const ok = speakWeekSummary(guide, lang);
      if (ok) {
        setSpeaking(true);
      } else {
        showToast(
          lang === 'fr'
            ? 'Synthèse vocale indisponible sur ce navigateur.'
            : 'Speech narration is unavailable in this browser.',
        );
      }
    }
  };

  return (
    <div className="space-y-5">
      <section className="card-soft p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold text-foreground">
              {lang === 'fr' ? 'Développement de Bébé · S1 à S42' : 'Baby Development · W1 to W42'}
            </h1>
            <p className="text-xs text-muted-foreground">
              {lang === 'fr'
                ? 'Guide hors-ligne semaine par semaine avec lecture vocale FR/EN'
                : 'Offline week-by-week fetal guide with FR/EN voice narration'}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleSpeech}
            className={`min-h-[44px] px-4 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
              speaking
                ? 'bg-alert text-white'
                : 'bg-primary text-primary-foreground shadow-soft'
            }`}
          >
            {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {speaking
              ? lang === 'fr'
                ? 'Arrêter la lecture'
                : 'Stop narration'
              : lang === 'fr'
                ? 'Écouter (FR)'
                : 'Listen (EN)'}
          </button>
        </div>

        {/* Scrollable S1–S42 Timeline */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 -mx-1 px-1">
          {ALL_WEEKS_GUIDE.map((w) => {
            const active = w.week === guide.week;
            return (
              <button
                key={w.week}
                type="button"
                onClick={() => {
                  stopSpeech();
                  setSpeaking(false);
                  onSelectWeek(w.week);
                }}
                className={`min-h-[42px] min-w-[46px] px-2.5 rounded-xl text-xs font-semibold tabular-nums transition-colors cursor-pointer shrink-0 ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-soft'
                    : 'bg-muted/70 text-foreground hover:bg-muted'
                }`}
              >
                {t(lang, 'weekShort')}
                {w.week}
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Week Detail */}
      <section className="hero-gradient rounded-3xl p-6 shadow-lift space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider opacity-85">
            {t(lang, 'trimester')} {guide.trimester} · {lang === 'fr' ? `Semaine ${guide.week}` : `Week ${guide.week}`}
          </span>
          <span className="text-xs font-semibold tabular-nums opacity-90">
            {guide.lengthCm} · {guide.weightG}
          </span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold">
          {lang === 'fr' ? guide.titleFr : guide.titleEn}
        </h2>
        <div className="inline-flex items-center gap-2 text-sm opacity-95">
          <Baby className="w-4 h-4" />
          <span>
            {lang === 'fr'
              ? `Taille comparable : ${guide.sizeFr}`
              : `Comparable size: ${guide.sizeEn}`}
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card-soft p-5 space-y-2">
          <h3 className="font-display text-base font-semibold text-foreground">
            {lang === 'fr' ? 'Évolution de bébé' : 'Baby’s Growth'}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {lang === 'fr' ? guide.babyFr : guide.babyEn}
          </p>
        </div>
        <div className="card-soft p-5 space-y-2">
          <h3 className="font-display text-base font-semibold text-foreground">
            {lang === 'fr' ? 'Côté maman' : 'For Mom'}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {lang === 'fr' ? guide.momFr : guide.momEn}
          </p>
        </div>
        <div className="card-soft p-5 space-y-2">
          <h3 className="font-display text-base font-semibold text-foreground">
            {lang === 'fr' ? 'Conseil de la semaine' : 'Weekly Tip'}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {lang === 'fr' ? guide.tipFr : guide.tipEn}
          </p>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Stacked Health Wallet (ID-Only PIN Gate default 8888, Front/Back Zoom, Local Card Parser)
// ---------------------------------------------------------------------------
export function WalletScreen({ store }: { store: AppStore }) {
  const { lang, data, walletIdPin, updateData, showToast } = store;

  const [idsUnlocked, setIdsUnlocked] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<WalletCard | null>(null);
  const [zoomScale, setZoomScale] = useState(1);

  // Add Card Modal
  const [addOpen, setAddOpen] = useState(false);
  const [rawScanText, setRawScanText] = useState('');
  const [cardType, setCardType] = useState<WalletCardType>('insurance');
  const [label, setLabel] = useState('');
  const [holderName, setHolderName] = useState('');
  const [number, setNumber] = useState('');
  const [groupNumber, setGroupNumber] = useState('');
  const [issuer, setIssuer] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [frontImage, setFrontImage] = useState<string | undefined>(undefined);
  const [backImage, setBackImage] = useState<string | undefined>(undefined);

  const nonIdCards = data.walletCards.filter((c) => c.type !== 'id');
  const idCards = data.walletCards.filter((c) => c.type === 'id');

  const handleCardImage = (side: 'front' | 'back') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (side === 'front') setFrontImage(String(reader.result));
      else setBackImage(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  // Merge ONLY into empty form fields (never overwrites user-typed values)
  const runLocalCardParse = () => {
    if (!rawScanText.trim()) return;
    const parsed = parseCardTextLocally(rawScanText);
    if (!label && parsed.label) setLabel(parsed.label);
    if (!holderName && parsed.holderName) setHolderName(parsed.holderName);
    if (!number && parsed.number) setNumber(parsed.number);
    if (!groupNumber && parsed.groupNumber) setGroupNumber(parsed.groupNumber);
    if (!issuer && parsed.issuer) setIssuer(parsed.issuer);
    if (!expiryDate && parsed.expiryDate) setExpiryDate(parsed.expiryDate);
    showToast(
      lang === 'fr' ? 'Carte analysée localement (champs vides remplis)' : 'Card parsed locally (empty fields filled)',
      'success',
    );
  };

  const saveCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !number.trim()) return;
    const accents: Record<WalletCardType, string> = {
      insurance: '#C89675',
      mutual: '#6F988A',
      membership: '#688CB5',
      id: '#2E1D15',
    };
    const next: WalletCard = {
      id: `card-${Date.now()}`,
      type: cardType,
      label: label.trim(),
      holderName: holderName.trim() || data.profile.momName,
      number: number.trim(),
      groupNumber: groupNumber.trim() || undefined,
      issuer: issuer.trim() || 'Health Wallet',
      expiryDate: expiryDate.trim() || undefined,
      accentHex: accents[cardType],
      frontImage,
      backImage,
    };
    updateData((d) => ({ ...d, walletCards: [next, ...d.walletCards] }));
    setLabel('');
    setHolderName('');
    setNumber('');
    setGroupNumber('');
    setIssuer('');
    setExpiryDate('');
    setRawScanText('');
    setFrontImage(undefined);
    setBackImage(undefined);
    setAddOpen(false);
    showToast(lang === 'fr' ? 'Carte ajoutée au portefeuille' : 'Card added to wallet', 'success');
  };

  return (
    <div className="space-y-5">
      <section className="card-soft p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-foreground">{t(lang, 'secWallet')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {lang === 'fr'
              ? 'Assurances accessibles directement · Pièces d’identité verrouillées par PIN'
              : 'Insurance cards open directly · Identity cards protected by 4-digit PIN'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="min-h-[42px] px-4 rounded-2xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 shadow-soft cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {lang === 'fr' ? 'Ajouter une carte' : 'Add Card'}
        </button>
      </section>

      {/* Non-ID Cards (Direct Access) */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-foreground">
          {lang === 'fr' ? 'Assurance, Mutuelle & Adhésions' : 'Insurance, Mutual & Memberships'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {nonIdCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                setSelectedCard(card);
                setZoomScale(1);
              }}
              className="text-left rounded-3xl p-5 text-white shadow-lift hover:brightness-105 transition-all cursor-pointer flex flex-col justify-between min-h-[156px]"
              style={{ backgroundColor: card.accentHex }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider opacity-85">
                    {card.issuer}
                  </div>
                  <div className="font-display text-xl font-semibold mt-0.5">{card.label}</div>
                </div>
                <CreditCard className="w-5 h-5 opacity-80 shrink-0" />
              </div>
              <div className="pt-4 space-y-1">
                <div className="font-mono text-sm tracking-wider">{card.number}</div>
                <div className="text-xs opacity-85">
                  {card.holderName}
                  {card.groupNumber ? ` · ${card.groupNumber}` : ''}
                  {card.expiryDate ? ` · Exp ${card.expiryDate}` : ''}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Identity Cards Section — Strictly PIN-Gated (default 8888) */}
      <section className="card-soft p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {idsUnlocked ? (
              <Unlock className="w-4 h-4 text-success" />
            ) : (
              <Lock className="w-4 h-4 text-primary" />
            )}
            <h2 className="font-display text-lg font-semibold text-foreground">
              {lang === 'fr' ? 'Pièces d’identité (Protégées par PIN)' : 'Identity Documents (PIN-Protected)'}
            </h2>
          </div>

          {idsUnlocked ? (
            <button
              type="button"
              onClick={() => setIdsUnlocked(false)}
              className="min-h-[40px] px-3.5 rounded-xl bg-muted text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              {t(lang, 'lock')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPinModalOpen(true)}
              className="min-h-[40px] px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              {t(lang, 'unlock')}
            </button>
          )}
        </div>

        {!idsUnlocked ? (
          <div className="rounded-2xl bg-muted/60 p-5 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">
              {lang === 'fr'
                ? `${idCards.length} pièce(s) d’identité masquée(s)`
                : `${idCards.length} identity document(s) hidden`}
            </p>
            <p className="text-xs text-muted-foreground">
              {lang === 'fr'
                ? 'Saisissez le code PIN du Portefeuille pour afficher les pièces d’identité (PIN par défaut : 8888).'
                : 'Enter your Wallet ID PIN to view identity cards (default PIN: 8888).'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {idCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  setSelectedCard(card);
                  setZoomScale(1);
                }}
                className="text-left rounded-3xl p-5 text-ivory bg-espresso border border-rose-gold/30 shadow-lift cursor-pointer"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-rose-gold-soft">
                  {card.issuer}
                </div>
                <div className="font-display text-lg font-semibold mt-0.5">{card.label}</div>
                <div className="font-mono text-sm tracking-wider text-rose-gold-soft mt-4">{card.number}</div>
                <div className="text-xs text-ivory/75 mt-1">
                  {card.holderName} {card.expiryDate ? `· Exp ${card.expiryDate}` : ''}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* PIN Keypad Modal for IDs */}
      <ModalSheet
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        title={lang === 'fr' ? 'Déverrouiller les pièces d’identité' : 'Unlock Identity Cards'}
      >
        <PinKeypad
          title={lang === 'fr' ? 'Code PIN Portefeuille' : 'Wallet ID PIN'}
          subtitle={
            lang === 'fr'
              ? 'Protège uniquement les pièces d’identité (CNI, passeport, permis).'
              : 'Protects identity cards only (insurance cards stay directly accessible).'
          }
          hintText={lang === 'fr' ? 'PIN par défaut : 8888 (modifiable dans Paramètres)' : 'Default PIN: 8888 (editable in Settings)'}
          expectedPin={walletIdPin}
          lang={lang}
          onCancel={() => setPinModalOpen(false)}
          onSuccess={() => {
            setIdsUnlocked(true);
            setPinModalOpen(false);
            showToast(lang === 'fr' ? 'Pièces d’identité déverrouillées' : 'Identity cards unlocked', 'success');
          }}
        />
      </ModalSheet>

      {/* Card Detail & Front/Back Zoom Viewer Modal */}
      <ModalSheet
        open={Boolean(selectedCard)}
        onClose={() => setSelectedCard(null)}
        title={selectedCard?.label ?? ''}
        subtitle={selectedCard ? `${selectedCard.issuer} · ${selectedCard.holderName}` : undefined}
      >
        {selectedCard && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-muted/60 p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {lang === 'fr' ? 'Numéro' : 'Member / ID Number'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(selectedCard.number).catch(() => {});
                    showToast(t(lang, 'copiedToast'), 'success');
                  }}
                  className="font-mono font-semibold text-foreground inline-flex items-center gap-1.5 hover:text-primary"
                >
                  {selectedCard.number}
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              {selectedCard.groupNumber && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">
                    {lang === 'fr' ? 'Groupe' : 'Group'}
                  </span>
                  <span className="font-mono text-xs font-semibold">{selectedCard.groupNumber}</span>
                </div>
              )}
              {selectedCard.expiryDate && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">
                    {lang === 'fr' ? 'Expiration' : 'Expiry'}
                  </span>
                  <span className="text-xs font-semibold tabular-nums">{selectedCard.expiryDate}</span>
                </div>
              )}
              {selectedCard.notes && (
                <p className="text-xs text-muted-foreground pt-1 border-t border-border/70">
                  {selectedCard.notes}
                </p>
              )}
            </div>

            {(selectedCard.frontImage || selectedCard.backImage) && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground inline-flex items-center gap-1">
                    <ZoomIn className="w-3.5 h-3.5" />
                    {lang === 'fr' ? 'Photos recto / verso' : 'Front / Back Photos'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setZoomScale((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                      className="min-h-[32px] px-2.5 rounded-lg bg-muted text-xs font-semibold"
                    >
                      −
                    </button>
                    <span className="text-xs tabular-nums">{Math.round(zoomScale * 100)}%</span>
                    <button
                      type="button"
                      onClick={() => setZoomScale((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
                      className="min-h-[32px] px-2.5 rounded-lg bg-muted text-xs font-semibold"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="overflow-auto rounded-2xl border border-border bg-surface p-2 space-y-2">
                  {selectedCard.frontImage && (
                    <img
                      src={selectedCard.frontImage}
                      alt="Front"
                      style={{ transform: `scale(${zoomScale})`, transformOrigin: 'top left' }}
                      className="rounded-xl w-full transition-transform"
                    />
                  )}
                  {selectedCard.backImage && (
                    <img
                      src={selectedCard.backImage}
                      alt="Back"
                      style={{ transform: `scale(${zoomScale})`, transformOrigin: 'top left' }}
                      className="rounded-xl w-full transition-transform"
                    />
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => {
                  updateData((d) => ({
                    ...d,
                    walletCards: d.walletCards.filter((c) => c.id !== selectedCard.id),
                  }));
                  setSelectedCard(null);
                  showToast(lang === 'fr' ? 'Carte supprimée' : 'Card deleted');
                }}
                className="min-h-[42px] px-3.5 rounded-xl bg-alert-container text-alert text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t(lang, 'delete')}
              </button>
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                className="min-h-[42px] px-5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
              >
                {t(lang, 'close')}
              </button>
            </div>
          </div>
        )}
      </ModalSheet>

      {/* Add Card Modal with On-Device Card Regex Parser */}
      <ModalSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={lang === 'fr' ? 'Ajouter une carte au portefeuille' : 'Add Wallet Card'}
        subtitle={
          lang === 'fr'
            ? 'Extraction locale CNI / Assurance / Passeport (0 % IA externe)'
            : 'On-device regex card parser (zero external AI)'
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl bg-muted/60 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5">
                <ScanText className="w-4 h-4 text-primary" />
                {lang === 'fr' ? 'Analyser un texte de carte' : 'Parse Card Text Locally'}
              </span>
              <button
                type="button"
                onClick={runLocalCardParse}
                className="min-h-[34px] px-3 rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
              >
                {lang === 'fr' ? 'Pré-remplir' : 'Auto-fill'}
              </button>
            </div>
            <textarea
              rows={2}
              value={rawScanText}
              onChange={(e) => setRawScanText(e.target.value)}
              placeholder="32BJ Health Fund · Member ID: 32BJ991204 · Group: NY32BJ · Exp 12/2029"
              className="w-full p-2.5 rounded-xl bg-card border border-input text-xs"
            />
          </div>

          <form onSubmit={saveCard} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">Type</label>
                <select
                  value={cardType}
                  onChange={(e) => setCardType(e.target.value as WalletCardType)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
                >
                  <option value="insurance">{lang === 'fr' ? 'Assurance santé' : 'Health Insurance'}</option>
                  <option value="mutual">{lang === 'fr' ? 'Mutuelle / Rx' : 'Mutual / Rx'}</option>
                  <option value="membership">{lang === 'fr' ? 'Adhésion / Hôpital' : 'Membership / Clinic'}</option>
                  <option value="id">{lang === 'fr' ? 'Pièce d’identité (PIN)' : 'Identity Card (PIN)'}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  {lang === 'fr' ? 'Titulaire' : 'Holder'}
                </label>
                <input
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder="Fatou"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Nom de la carte *' : 'Card label *'}
              </label>
              <input
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  {lang === 'fr' ? 'Numéro *' : 'Card / Member # *'}
                </label>
                <input
                  required
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  {lang === 'fr' ? 'Émetteur' : 'Issuer'}
                </label>
                <input
                  value={issuer}
                  onChange={(e) => setIssuer(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  {lang === 'fr' ? 'N° Groupe' : 'Group #'}
                </label>
                <input
                  value={groupNumber}
                  onChange={(e) => setGroupNumber(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  {lang === 'fr' ? 'Expiration' : 'Expiry'}
                </label>
                <input
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  placeholder="12/2029"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <label className="min-h-[40px] px-3 rounded-xl bg-muted hover:bg-accent text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <ImagePlus className="w-4 h-4 text-primary" />
                {frontImage ? 'Recto ✓' : lang === 'fr' ? 'Photo Recto' : 'Front Photo'}
                <input type="file" accept="image/*" onChange={handleCardImage('front')} className="hidden" />
              </label>
              <label className="min-h-[40px] px-3 rounded-xl bg-muted hover:bg-accent text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <ImagePlus className="w-4 h-4 text-primary" />
                {backImage ? 'Verso ✓' : lang === 'fr' ? 'Photo Verso' : 'Back Photo'}
                <input type="file" accept="image/*" onChange={handleCardImage('back')} className="hidden" />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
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
        </div>
      </ModalSheet>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Bilingual Offline Medication Safety Guide + PDF Export
// ---------------------------------------------------------------------------
export function MedicationSafetyScreen({ store }: { store: AppStore }) {
  const { lang, showToast } = store;
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | 'safe' | 'caution' | 'avoid'>('all');

  const filtered = useMemo(() => {
    const q = normalizeSearchText(query);
    return MEDICATION_SAFETY_LIST.filter((item) => {
      if (tierFilter !== 'all' && item.tier !== tierFilter) return false;
      if (!q) return true;
      const blob = normalizeSearchText(
        `${item.nameFr} ${item.nameEn} ${item.categoryFr} ${item.categoryEn} ${item.summaryFr} ${item.summaryEn}`,
      );
      return blob.includes(q);
    });
  }, [query, tierFilter]);

  return (
    <div className="space-y-5">
      <section className="card-soft p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-foreground">{t(lang, 'secMedSafety')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {lang === 'fr'
              ? 'Guide bilingue hors-ligne · Toujours confirmer avec Dr. Brauer ou votre OB'
              : 'Offline bilingual reference · Always verify with Dr. Brauer or your OB-GYN'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            exportMedicationSafetyPdf(filtered, lang);
            showToast(lang === 'fr' ? 'Guide PDF généré localement' : 'Safety Guide PDF generated', 'success');
          }}
          className="min-h-[42px] px-4 rounded-2xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 shadow-soft cursor-pointer"
        >
          <FileDown className="w-4 h-4" />
          {t(lang, 'exportPdf')}
        </button>
      </section>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'fr' ? 'Rechercher un médicament (Tylenol, ibuprofène, B6…)' : 'Search medication (Tylenol, ibuprofen, B6…)'
            }
            className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-card border border-border text-sm"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: 'all', fr: 'Tous', en: 'All' },
              { id: 'safe', fr: 'Autorisé', en: 'Safe' },
              { id: 'caution', fr: 'Prudence', en: 'Caution' },
              { id: 'avoid', fr: 'À éviter', en: 'Avoid' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTierFilter(f.id)}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                tierFilter === f.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card border border-border text-foreground hover:bg-muted'
              }`}
            >
              {lang === 'fr' ? f.fr : f.en}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item) => {
          const isSafe = item.tier === 'safe';
          const isAvoid = item.tier === 'avoid';
          return (
            <div key={item.id} className="card-soft p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-foreground">
                    {lang === 'fr' ? item.nameFr : item.nameEn}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {lang === 'fr' ? item.categoryFr : item.categoryEn}
                  </p>
                </div>
                <span
                  className={`text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 ${
                    isSafe
                      ? 'text-success'
                      : isAvoid
                        ? 'text-alert'
                        : 'text-safety-caution'
                  }`}
                >
                  {isSafe ? (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  ) : (
                    <ShieldAlert className="w-3.5 h-3.5" />
                  )}
                  {isSafe
                    ? lang === 'fr'
                      ? 'Autorisé'
                      : 'Safe'
                    : isAvoid
                      ? lang === 'fr'
                        ? 'À éviter'
                        : 'Avoid'
                      : lang === 'fr'
                        ? 'Prudence'
                        : 'Caution'}
                </span>
              </div>
              <p className="text-xs text-foreground/85 leading-relaxed">
                {lang === 'fr' ? item.summaryFr : item.summaryEn}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
