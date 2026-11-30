import React, { useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Download,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Palette,
  ShieldCheck,
  Unlock,
  Upload,
  Users,
} from 'lucide-react';
import type { AppStore, PersistedAppData } from '../store/useAppStore';
import { LEATHER_OPTIONS, PALETTE_OPTIONS } from '../lib/themes';
import {
  IVF_ARCHIVE_PIN,
  decryptBackupJson,
  encryptBackupJson,
} from '../lib/allowlist';
import { formatDateLocalized, t } from '../lib/i18n';
import { ModalSheet, PinKeypad } from '../components/BrandEmblem';

export function SettingsScreen({ store }: { store: AppStore }) {
  const {
    lang,
    palette,
    leatherTheme,
    session,
    activePartner,
    walletIdPin,
    appLockPin,
    data,
    setLang,
    setPalette,
    setLeatherTheme,
    switchActivePartner,
    setWalletIdPin,
    setAppLockPin,
    setAppLocked,
    setSession,
    updateData,
    restoreData,
    showToast,
  } = store;

  // Profile editor state
  const [dueDate, setDueDate] = useState(data.profile.dueDate);
  const [obName, setObName] = useState(data.profile.obName);
  const [hospitalName, setHospitalName] = useState(data.profile.hospitalName);
  const [hsaGoal, setHsaGoal] = useState(String(data.profile.hsaGoal));

  // PIN editors
  const [newWalletPin, setNewWalletPin] = useState('');
  const [newAppPin, setNewAppPin] = useState('');

  // Encrypted backup passphrase
  const [backupPassphrase, setBackupPassphrase] = useState('');

  // Archived IVF Journey behind PIN 1998
  const [ivfUnlocked, setIvfUnlocked] = useState(false);
  const [ivfPinModalOpen, setIvfPinModalOpen] = useState(false);

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateData((d) => ({
      ...d,
      profile: {
        ...d.profile,
        dueDate,
        obName: obName.trim() || d.profile.obName,
        hospitalName: hospitalName.trim() || d.profile.hospitalName,
        hsaGoal: Math.max(100, Number(hsaGoal) || d.profile.hsaGoal),
      },
    }));
    showToast(lang === 'fr' ? 'Profil mis à jour' : 'Profile updated', 'success');
  };

  const handleUpdateWalletPin = () => {
    if (!/^\d{4}$/.test(newWalletPin)) {
      showToast(lang === 'fr' ? 'Entrez exactement 4 chiffres' : 'Enter exactly 4 digits', 'alert');
      return;
    }
    setWalletIdPin(newWalletPin);
    setNewWalletPin('');
    showToast(lang === 'fr' ? 'PIN Portefeuille ID mis à jour' : 'Wallet ID PIN updated', 'success');
  };

  const handleUpdateAppPin = () => {
    if (!/^\d{4}$/.test(newAppPin)) {
      showToast(lang === 'fr' ? 'Entrez exactement 4 chiffres' : 'Enter exactly 4 digits', 'alert');
      return;
    }
    setAppLockPin(newAppPin);
    setNewAppPin('');
    showToast(lang === 'fr' ? 'Verrouillage PIN activé' : 'App Lock PIN enabled', 'success');
  };

  const handleExportEncrypted = async () => {
    if (backupPassphrase.trim().length < 4) {
      showToast(
        lang === 'fr' ? 'Définissez une phrase secrète (4+ caractères)' : 'Enter a passphrase (4+ chars)',
        'alert',
      );
      return;
    }
    try {
      const encrypted = await encryptBackupJson(data, backupPassphrase.trim());
      const blob = new Blob([encrypted], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `maman-bebe-encrypted-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(lang === 'fr' ? 'Sauvegarde chiffrée AES-GCM téléchargée' : 'AES-GCM encrypted backup exported', 'success');
    } catch {
      showToast(lang === 'fr' ? 'Erreur lors du chiffrement local' : 'Local encryption error', 'alert');
    }
  };

  const handleImportEncrypted = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (backupPassphrase.trim().length < 4) {
      showToast(
        lang === 'fr' ? 'Saisissez la phrase secrète avant de restaurer' : 'Enter passphrase before restoring',
        'alert',
      );
      return;
    }
    try {
      const text = await file.text();
      const restored = await decryptBackupJson<PersistedAppData>(text, backupPassphrase.trim());
      restoreData(restored);
      showToast(lang === 'fr' ? 'Sauvegarde restaurée avec succès' : 'Backup restored successfully', 'success');
    } catch {
      showToast(
        lang === 'fr' ? 'Phrase secrète incorrecte ou fichier invalide' : 'Wrong passphrase or invalid backup file',
        'alert',
      );
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <section className="card-soft p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-foreground">{t(lang, 'secSettings')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {session?.email} · {lang === 'fr' ? session?.roleLabelFr : session?.roleLabelEn}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSession(null)}
          className="min-h-[42px] px-4 rounded-2xl bg-alert-container text-alert text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          {t(lang, 'signOut')}
        </button>
      </section>

      {/* 1. Language + Couple Shared Space */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="card-soft p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-primary" />
            <h2 className="font-display text-lg font-semibold text-foreground">
              {lang === 'fr' ? 'Langue de l’appareil (FR / EN)' : 'Device Language (FR / EN)'}
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            {lang === 'fr'
              ? 'Bascule instantanément toute l’interface sans modifier vos données enregistrées.'
              : 'Instantly translates the UI on this device without altering stored database values.'}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setLang('fr')}
              className={`min-h-[46px] rounded-2xl text-sm font-semibold cursor-pointer transition-colors ${
                lang === 'fr' ? 'bg-primary text-primary-foreground shadow-soft' : 'bg-muted text-foreground'
              }`}
            >
              Français (FR)
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`min-h-[46px] rounded-2xl text-sm font-semibold cursor-pointer transition-colors ${
                lang === 'en' ? 'bg-primary text-primary-foreground shadow-soft' : 'bg-muted text-foreground'
              }`}
            >
              English (EN)
            </button>
          </div>
        </section>

        <section className="card-soft p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            <h2 className="font-display text-lg font-semibold text-foreground">
              {lang === 'fr' ? 'Espace partagé · Fatou & Bala' : 'Shared Space · Fatou & Bala'}
            </h2>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-2xl bg-muted/70 px-4 py-3">
            <div>
              <div className="text-[11px] text-muted-foreground">
                {lang === 'fr' ? 'Code d’invitation couple' : 'Couple Invite Code'}
              </div>
              <div className="font-mono text-sm font-bold text-foreground">{data.profile.inviteCode}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(data.profile.inviteCode).catch(() => {});
                showToast(t(lang, 'copiedToast'), 'success');
              }}
              className="min-h-[38px] px-3 rounded-xl bg-card border border-border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-primary" />
              {t(lang, 'copyAction')}
            </button>
          </div>

          <div>
            <div className="text-xs font-semibold text-muted-foreground mb-2">
              {lang === 'fr' ? 'Partenaire actif sur cet appareil :' : 'Active partner on this device:'}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(['fatou', 'bala'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    switchActivePartner(p);
                    showToast(
                      lang === 'fr'
                        ? `Connecté en tant que ${p === 'fatou' ? 'Fatou' : 'Bala'}`
                        : `Active partner switched to ${p === 'fatou' ? 'Fatou' : 'Bala'}`,
                      'success',
                    );
                  }}
                  className={`min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer ${
                    activePartner === p
                      ? 'bg-primary text-primary-foreground shadow-soft'
                      : 'bg-muted text-foreground'
                  }`}
                >
                  {p === 'fatou' ? 'Fatou (bala1fatou@gmail.com)' : 'Bala (410bala@gmail.com)'}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 2. 10 Light Palettes & 10 Synchronized Leather Bar Themes */}
      <section className="card-soft p-5 space-y-5">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-primary" />
          <h2 className="font-display text-lg font-semibold text-foreground">
            {lang === 'fr' ? '10 Palettes Claires & 10 Cuirs Synchronisés' : '10 Light Palettes & 10 Synchronized Leather Bars'}
          </h2>
        </div>

        {/* 10 Light Palettes */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {lang === 'fr' ? 'Palette de l’interface (10 choix)' : 'Page Light Palette (10 themes)'}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {PALETTE_OPTIONS.map((opt) => {
              const active = palette === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPalette(opt.id)}
                  className={`min-h-[54px] px-3 py-2 rounded-2xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                    active
                      ? 'border-primary ring-2 ring-primary/30 bg-muted/60'
                      : 'border-border bg-surface hover:bg-muted/40'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full border border-black/10 shrink-0 flex items-center justify-center"
                    style={{ backgroundColor: opt.swatch }}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-white" />}
                  </span>
                  <span className="text-xs font-semibold text-foreground leading-tight truncate">
                    {lang === 'fr' ? opt.labelFr : opt.labelEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 10 Leather Bar Themes */}
        <div className="space-y-2.5 pt-2 border-t border-border/75">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {lang === 'fr'
              ? 'Cuir de la barre haute & barre basse (10 choix synchronisés)'
              : 'Top & Bottom Bar Leather Theme (10 synchronized finishes)'}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {LEATHER_OPTIONS.map((opt) => {
              const active = leatherTheme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLeatherTheme(opt.id)}
                  style={{ backgroundImage: opt.gradientVar }}
                  className={`min-h-[54px] px-3 py-2 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    active ? 'ring-2 ring-primary border-primary' : 'border-black/15'
                  }`}
                >
                  <span className="text-xs font-semibold text-[#23150E] leading-tight truncate">
                    {lang === 'fr' ? opt.labelFr : opt.labelEn}
                  </span>
                  {active && <Check className="w-4 h-4 text-[#23150E] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Household Medical Profile + Security PINs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={saveProfile} className="card-soft p-5 space-y-3.5">
          <h2 className="font-display text-lg font-semibold text-foreground">
            {lang === 'fr' ? 'Profil Grossesse' : 'Pregnancy Profile'}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {t(lang, 'dueDateLabel')}
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Plafond HSA/FSA ($)' : 'HSA/FSA Goal ($)'}
              </label>
              <input
                type="number"
                value={hsaGoal}
                onChange={(e) => setHsaGoal(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Médecin principal' : 'Primary Doctor'}
            </label>
            <input
              value={obName}
              onChange={(e) => setObName(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Maternité prévue' : 'Delivery Hospital'}
            </label>
            <input
              value={hospitalName}
              onChange={(e) => setHospitalName(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-2xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
          >
            {t(lang, 'save')}
          </button>
        </form>

        {/* PIN Security + Encrypted Backup */}
        <section className="card-soft p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <h2 className="font-display text-lg font-semibold text-foreground">
              {lang === 'fr' ? 'Codes PIN & Sauvegarde Chiffrée' : 'PIN Security & Encrypted Backup'}
            </h2>
          </div>

          {/* Wallet ID PIN */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-muted-foreground">
              {lang === 'fr'
                ? `Code PIN Pièces d’identité Portefeuille (actuel : ${walletIdPin})`
                : `Wallet Identity Cards PIN (current: ${walletIdPin})`}
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                maxLength={4}
                inputMode="numeric"
                value={newWalletPin}
                onChange={(e) => setNewWalletPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="8888"
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm tabular-nums"
              />
              <button
                type="button"
                onClick={handleUpdateWalletPin}
                className="min-h-[42px] px-4 rounded-xl bg-muted hover:bg-accent text-xs font-semibold cursor-pointer"
              >
                {t(lang, 'save')}
              </button>
            </div>
          </div>

          {/* App Lock PIN */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-muted-foreground">
              {lang === 'fr'
                ? `Verrouillage PIN de l’application (${appLockPin ? 'Actif' : 'Désactivé'})`
                : `Device App Lock PIN (${appLockPin ? 'Active' : 'Off'})`}
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="password"
                maxLength={4}
                inputMode="numeric"
                value={newAppPin}
                onChange={(e) => setNewAppPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder={lang === 'fr' ? '4 chiffres' : '4 digits'}
                className="flex-1 min-w-[120px] min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm tabular-nums"
              />
              <button
                type="button"
                onClick={handleUpdateAppPin}
                className="min-h-[42px] px-3.5 rounded-xl bg-muted hover:bg-accent text-xs font-semibold cursor-pointer"
              >
                {lang === 'fr' ? 'Activer' : 'Set PIN'}
              </button>
              {appLockPin && (
                <>
                  <button
                    type="button"
                    onClick={() => setAppLocked(true)}
                    className="min-h-[42px] px-3 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                  >
                    {t(lang, 'lock')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAppLockPin(null);
                      showToast(lang === 'fr' ? 'Verrouillage PIN retiré' : 'App Lock PIN removed');
                    }}
                    className="min-h-[42px] px-3 rounded-xl bg-alert-container text-alert text-xs font-semibold cursor-pointer"
                  >
                    {lang === 'fr' ? 'Retirer' : 'Remove'}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Encrypted PBKDF2 / AES-GCM JSON Backup */}
          <div className="pt-3 border-t border-border/75 space-y-2.5">
            <div className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-primary" />
              {lang === 'fr'
                ? 'Sauvegarde & Restauration Chiffrée (PBKDF2 / AES-256-GCM)'
                : 'Encrypted Backup & Restore (PBKDF2 / AES-256-GCM)'}
            </div>
            <input
              type="password"
              value={backupPassphrase}
              onChange={(e) => setBackupPassphrase(e.target.value)}
              placeholder={lang === 'fr' ? 'Phrase secrète de chiffrement…' : 'Encryption passphrase…'}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportEncrypted}
                className="min-h-[42px] px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {lang === 'fr' ? 'Exporter JSON chiffré' : 'Export Encrypted JSON'}
              </button>
              <label className="min-h-[42px] px-4 rounded-xl bg-muted hover:bg-accent text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-primary" />
                {lang === 'fr' ? 'Restaurer' : 'Restore'}
                <input type="file" accept="application/json" onChange={handleImportEncrypted} className="hidden" />
              </label>
            </div>
          </div>
        </section>
      </div>

      {/* 4. Archived IVF Journey Panel behind 4-digit PIN 1998 */}
      <section className="card-soft p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Archive className="w-4 h-4 text-primary" />
            <div>
              <h2 className="font-display text-lg font-semibold text-foreground">
                {lang === 'fr' ? 'Archive du parcours FIV (Protégé par PIN)' : 'Archived IVF Journey (PIN-Protected)'}
              </h2>
              <p className="text-xs text-muted-foreground">
                {lang === 'fr'
                  ? 'Historique clinique RMA NY conservé en archive privée'
                  : 'Private clinical RMA NY protocol history stored safely in archive'}
              </p>
            </div>
          </div>

          {ivfUnlocked ? (
            <button
              type="button"
              onClick={() => setIvfUnlocked(false)}
              className="min-h-[40px] px-4 rounded-xl bg-muted text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              {lang === 'fr' ? 'Reverrouiller' : 'Re-lock'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIvfPinModalOpen(true)}
              className="min-h-[40px] px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              {lang === 'fr' ? 'Déverrouiller l’archive' : 'Unlock Archive'}
            </button>
          )}
        </div>

        {ivfUnlocked && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-2">
            {data.ivfArchive.map((rec) => (
              <div key={rec.id} className="rounded-2xl bg-surface border border-border p-4 space-y-1.5">
                <div className="text-[11px] font-semibold text-primary">
                  {formatDateLocalized(rec.date, lang)} · {lang === 'fr' ? rec.phaseFr : rec.phaseEn}
                </div>
                <div className="font-display text-sm font-semibold text-foreground">
                  {lang === 'fr' ? rec.titleFr : rec.titleEn}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {lang === 'fr' ? rec.detailsFr : rec.detailsEn}
                </p>
                <div className="text-[11px] text-muted-foreground/80 pt-1">{rec.clinic}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* PIN 1998 Keypad Modal for IVF Archive */}
      <ModalSheet
        open={ivfPinModalOpen}
        onClose={() => setIvfPinModalOpen(false)}
        title={lang === 'fr' ? 'Archive du parcours FIV' : 'Archived IVF Journey'}
      >
        <PinKeypad
          title={lang === 'fr' ? 'Code PIN Archive FIV' : 'IVF Archive PIN'}
          subtitle={
            lang === 'fr'
              ? 'Entrez le code PIN à 4 chiffres pour consulter l’archive FIV de Fatou & Bala.'
              : 'Enter the 4-digit PIN to unlock Fatou & Bala’s archived IVF records.'
          }
          hintText={lang === 'fr' ? 'Code d’archive configuré : 1998' : 'Configured archive PIN: 1998'}
          expectedPin={IVF_ARCHIVE_PIN}
          lang={lang}
          onCancel={() => setIvfPinModalOpen(false)}
          onSuccess={() => {
            setIvfUnlocked(true);
            setIvfPinModalOpen(false);
            showToast(lang === 'fr' ? 'Archive FIV déverrouillée' : 'IVF Archive unlocked', 'success');
          }}
        />
      </ModalSheet>
    </div>
  );
}
