import React, { useState } from 'react';
import { ArrowLeft, Globe, KeyRound, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { Language, UserSession } from '../types/app';
import {
  ALLOWED_ACCOUNTS,
  UNAUTHORIZED_EMAIL_MESSAGE_EN,
  UNAUTHORIZED_EMAIL_MESSAGE_FR,
  createSessionForAccount,
  findAllowedAccount,
} from '../lib/allowlist';
import { t } from '../lib/i18n';
import { FBMonogramEmblem } from '../components/BrandEmblem';

export function LandingAndAuth({
  lang,
  onToggleLang,
  onAuthenticated,
}: {
  lang: Language;
  onToggleLang: () => void;
  onAuthenticated: (session: UserSession) => void;
}) {
  const [step, setStep] = useState<'landing' | 'auth'>('landing');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResetMessage(null);

    const allowed = findAllowedAccount(email);
    if (!allowed) {
      setErrorMsg(lang === 'fr' ? UNAUTHORIZED_EMAIL_MESSAGE_FR : UNAUTHORIZED_EMAIL_MESSAGE_EN);
      return;
    }

    if (password.trim().length < 4) {
      setErrorMsg(
        lang === 'fr'
          ? 'Veuillez saisir votre mot de passe (4 caractères minimum).'
          : 'Please enter your password (at least 4 characters).',
      );
      return;
    }

    onAuthenticated(createSessionForAccount(allowed));
  };

  const handleForgotPassword = () => {
    setErrorMsg(null);
    const allowed = findAllowedAccount(email);
    if (!allowed) {
      setErrorMsg(lang === 'fr' ? UNAUTHORIZED_EMAIL_MESSAGE_FR : UNAUTHORIZED_EMAIL_MESSAGE_EN);
      return;
    }
    setResetMessage(t(lang, 'resetSent'));
  };

  const handleQuickFill = (accountEmail: string) => {
    setEmail(accountEmail);
    setPassword('fatoubala2027');
    setErrorMsg(null);
    setResetMessage(null);
  };

  return (
    <div className="min-h-screen w-full bg-brand-backdrop text-ivory flex flex-col justify-between">
      {/* Top Brand Bar */}
      <header className="w-full max-w-5xl mx-auto px-5 pt-5 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          {step === 'auth' && (
            <button
              type="button"
              onClick={() => {
                setStep('landing');
                setErrorMsg(null);
                setResetMessage(null);
              }}
              aria-label={t(lang, 'backToLanding')}
              className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-full text-rose-gold-soft hover:bg-white/5 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <span className="text-xs sm:text-sm font-semibold tracking-wide text-rose-gold-soft truncate">
            {t(lang, 'brandTop')}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleLang}
          className="min-h-[44px] px-3.5 rounded-full border border-rose-gold/30 text-xs font-semibold text-rose-gold-soft hover:bg-white/5 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <Globe className="w-3.5 h-3.5" />
          {lang === 'fr' ? 'FR · EN' : 'EN · FR'}
        </button>
      </header>

      {/* Main Centered Stage */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        {step === 'landing' ? (
          <div className="w-full max-w-md flex flex-col items-center text-center animate-[rise_0.45s_ease-out]">
            <div
              className="rounded-full p-2 mb-7"
              style={{ boxShadow: 'var(--rose-glow)' }}
            >
              <FBMonogramEmblem size={152} />
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-medium text-ivory tracking-tight">
              Maman &amp; Bébé
            </h1>
            <p className="mt-3 text-sm sm:text-base text-rose-gold-soft/85 max-w-xs leading-relaxed">
              {lang === 'fr'
                ? 'Compagnon privé de grossesse, portefeuille santé et suivi bébé pour Fatou & Bala.'
                : 'Private pregnancy companion, health wallet, and newborn tracker for Fatou & Bala.'}
            </p>

            <button
              type="button"
              onClick={() => setStep('auth')}
              className="mt-9 w-full max-w-[270px] min-h-[52px] rounded-2xl bg-rose-gold-metal text-espresso font-semibold text-base tracking-wide shadow-lift hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
            >
              {t(lang, 'signIn')}
            </button>

            <p className="mt-6 text-xs text-rose-gold-soft/60">
              {t(lang, 'privateAccessOnly')} · {lang === 'fr' ? '100 % privé · Hors-ligne' : '100% private · Offline-ready'}
            </p>
          </div>
        ) : (
          <div className="w-full max-w-md rounded-3xl bg-espresso-raised border border-rose-gold/25 p-6 sm:p-7 shadow-lift animate-[rise_0.3s_ease-out]">
            <div className="flex items-center gap-3.5 mb-6">
              <FBMonogramEmblem size={56} />
              <div>
                <h1 className="font-display text-2xl font-medium text-ivory leading-tight">
                  {t(lang, 'signIn')}
                </h1>
                <p className="text-xs text-rose-gold-soft/75 mt-0.5">
                  {t(lang, 'brandSubtitle')}
                </p>
              </div>
            </div>

            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-rose-gold-soft mb-1.5">
                  {t(lang, 'emailLabel')}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="bala1fatou@gmail.com"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-espresso border border-rose-gold/30 text-sm text-ivory placeholder:text-rose-gold-soft/40 focus:outline-none focus:border-rose-gold"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-rose-gold-soft">
                    {t(lang, 'passwordLabel')}
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-xs text-rose-gold-soft/80 hover:text-rose-gold underline underline-offset-2"
                  >
                    {t(lang, 'forgotPassword')}
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="••••••••"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-espresso border border-rose-gold/30 text-sm text-ivory placeholder:text-rose-gold-soft/40 focus:outline-none focus:border-rose-gold"
                />
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-[#4A2024] border border-[#D47A80]/40 px-3.5 py-2.5 text-xs text-[#FFDCE0] flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#F09BA1]" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {resetMessage && (
                <div className="rounded-xl bg-[#1F3A31] border border-[#72B69F]/40 px-3.5 py-2.5 text-xs text-[#D8F5EA] flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#8DD4BC]" />
                  <span>{resetMessage}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[50px] rounded-2xl bg-rose-gold-metal text-espresso font-semibold text-sm tracking-wide shadow-soft hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                {t(lang, 'signIn')}
              </button>
            </form>

            {/* Authorized couple quick-fill helper */}
            <div className="mt-6 pt-5 border-t border-rose-gold/15">
              <p className="text-[11px] font-medium text-rose-gold-soft/70 flex items-center gap-1.5 mb-2.5">
                <KeyRound className="w-3.5 h-3.5" />
                {t(lang, 'quickAccessHint')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {ALLOWED_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => handleQuickFill(acc.email)}
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-espresso/75 hover:bg-espresso border border-rose-gold/20 text-left transition-colors"
                  >
                    <div className="text-xs font-semibold text-ivory truncate">{acc.displayName}</div>
                    <div className="text-[10px] text-rose-gold-soft/70 truncate">{acc.email}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Subtle Bottom Footer */}
      <footer className="w-full max-w-5xl mx-auto px-5 pb-6 pt-2 text-center text-[11px] text-rose-gold-soft/50">
        F&amp;B · {lang === 'fr' ? 'Chiffrement local & Zéro IA externe' : 'Local encryption & Zero external AI'}
      </footer>
    </div>
  );
}
