import React, { useState } from 'react';
import { BookMarked, Delete, Lock, Send, Sparkles, X } from 'lucide-react';
import type { Language, ToastMessage } from '../types/app';
import { askOfflineAssistant } from '../lib/localEngines';
import { t } from '../lib/i18n';

/**
 * Bespoke Metallic Rose-Gold F&B Monogram Emblem (from the Maman & Bébé brand identity).
 */
export function FBMonogramEmblem({ size = 128 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="F&B Monogram"
      className="select-none"
    >
      <defs>
        <linearGradient id="fbRoseMetal" x1="18" y1="14" x2="162" y2="166" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5DFC6" />
          <stop offset="42%" stopColor="#C89675" />
          <stop offset="78%" stopColor="#A97453" />
          <stop offset="100%" stopColor="#E6C3A1" />
        </linearGradient>
        <radialGradient id="fbEspressoCore" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#3B261C" />
          <stop offset="100%" stopColor="#20130E" />
        </radialGradient>
      </defs>
      {/* Outer stitched medallion */}
      <circle cx="90" cy="90" r="84" fill="url(#fbEspressoCore)" stroke="url(#fbRoseMetal)" strokeWidth="2.5" />
      <circle
        cx="90"
        cy="90"
        r="74"
        fill="none"
        stroke="url(#fbRoseMetal)"
        strokeWidth="1"
        strokeDasharray="3 4"
        opacity="0.7"
      />
      {/* Delicate heart crest above initials */}
      <path
        d="M90 42C86.2 36.8 78.5 37.2 76.2 42.6C74 47.6 78.8 52.8 90 60C101.2 52.8 106 47.6 103.8 42.6C101.5 37.2 93.8 36.8 90 42Z"
        stroke="url(#fbRoseMetal)"
        strokeWidth="1.6"
        fill="url(#fbRoseMetal)"
        fillOpacity="0.18"
      />
      {/* Editorial Serif F & B */}
      <text
        x="90"
        y="112"
        textAnchor="middle"
        fill="url(#fbRoseMetal)"
        style={{
          fontFamily: '"Fraunces Variable", Georgia, serif',
          fontSize: '46px',
          fontWeight: 500,
          letterSpacing: '2px',
        }}
      >
        F&amp;B
      </text>
      {/* Subtle botanical flourish beneath */}
      <path
        d="M62 132C74 128 106 128 118 132"
        stroke="url(#fbRoseMetal)"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.75"
      />
      <circle cx="90" cy="130" r="2.2" fill="url(#fbRoseMetal)" />
    </svg>
  );
}

/**
 * Accessible bottom-sheet / centered modal container (mobile sheet, desktop dialog).
 */
export function ModalSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-card border border-border shadow-lift overflow-hidden animate-[rise_0.22s_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-border mx-auto mt-2.5" />
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-border/80">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold text-foreground leading-tight">{title}</h3>
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-full text-muted-foreground hover:bg-muted transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
      </div>
    </div>
  );
}

/**
 * Tactile 4-digit PIN Keypad used for Wallet IDs (8888), App Lock, and IVF Archive (1998).
 */
export function PinKeypad({
  title,
  subtitle,
  expectedPin,
  onSuccess,
  onCancel,
  lang,
  hintText,
}: {
  title: string;
  subtitle: string;
  expectedPin: string;
  onSuccess: () => void;
  onCancel?: () => void;
  lang: Language;
  hintText?: string;
}) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState(false);

  const handleDigit = (d: string) => {
    if (digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    setError(false);

    if (next.length === 4) {
      if (next === expectedPin) {
        window.setTimeout(() => {
          setDigits('');
          onSuccess();
        }, 120);
      } else {
        setError(true);
        window.setTimeout(() => setDigits(''), 450);
      }
    }
  };

  const handleBackspace = () => {
    setDigits((prev) => prev.slice(0, -1));
    setError(false);
  };

  return (
    <div className="flex flex-col items-center text-center py-2">
      <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center text-primary mb-3">
        <Lock className="w-5 h-5" />
      </div>
      <h4 className="font-display text-lg font-semibold text-foreground">{title}</h4>
      <p className="text-xs text-muted-foreground mt-1 max-w-xs">{subtitle}</p>

      {/* 4 PIN dots */}
      <div className="flex items-center gap-3.5 my-5" aria-label="PIN progress">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`w-3.5 h-3.5 rounded-full border transition-all ${
              error
                ? 'bg-destructive border-destructive scale-110'
                : idx < digits.length
                  ? 'bg-primary border-primary scale-105'
                  : 'bg-transparent border-muted-foreground/50'
            }`}
          />
        ))}
      </div>

      {error && (
        <p className="text-xs font-medium text-destructive mb-3">{t(lang, 'wrongPin')}</p>
      )}
      {hintText && !error && (
        <p className="text-[11px] text-muted-foreground mb-3">{hintText}</p>
      )}

      <div className="grid grid-cols-3 gap-2.5 w-full max-w-[240px]">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => handleDigit(num)}
            className="min-h-[52px] rounded-2xl bg-muted/70 hover:bg-muted active:scale-95 text-lg font-semibold text-foreground tabular-nums transition-all"
          >
            {num}
          </button>
        ))}
        <div className="flex items-center justify-center">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[52px] px-3 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              {t(lang, 'cancel')}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => handleDigit('0')}
          className="min-h-[52px] rounded-2xl bg-muted/70 hover:bg-muted active:scale-95 text-lg font-semibold text-foreground tabular-nums transition-all"
        >
          0
        </button>
        <button
          type="button"
          onClick={handleBackspace}
          aria-label="Backspace"
          className="min-h-[52px] rounded-2xl bg-muted/40 hover:bg-muted flex items-center justify-center text-foreground active:scale-95 transition-all"
        >
          <Delete className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

/**
 * Offline Local Rule-Based Assistant Sheet (Zero external AI — answers on-device & saves to Notebook).
 */
export function OfflineAssistantSheet({
  open,
  onClose,
  lang,
  onSaveNote,
}: {
  open: boolean;
  onClose: () => void;
  lang: Language;
  onSaveNote: (title: string, content: string) => void;
}) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Array<{ id: string; q: string; a: string }>>([]);

  const quickPrompts =
    lang === 'fr'
      ? [
          'Protocole Estrace & PIO',
          'Nausées matinales',
          'Valise maternité Elmhurst',
          'Règle 5-1-1 travail',
          'Médicaments autorisés',
        ]
      : [
          'Estrace & PIO protocol',
          'Morning nausea tips',
          'Elmhurst hospital bag',
          '5-1-1 labor rule',
          'Safe medications',
        ];

  const handleAsk = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;
    const answer = askOfflineAssistant(trimmed, lang);
    setMessages((prev) => [{ id: `${Date.now()}`, q: trimmed, a: answer }, ...prev]);
    setInput('');
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={t(lang, 'assistantTitle')}
      subtitle={t(lang, 'assistantSub')}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {quickPrompts.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => handleAsk(qp)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-muted hover:bg-accent text-xs font-medium text-foreground transition-colors whitespace-nowrap"
            >
              {qp}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t(lang, 'assistantPlaceholder')}
            className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="submit"
            aria-label="Ask"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-primary text-primary-foreground flex items-center justify-center hover:opacity-95 transition-opacity"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        {messages.length === 0 ? (
          <div className="rounded-2xl bg-muted/50 p-4 text-xs text-muted-foreground leading-relaxed flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p>
              {lang === 'fr'
                ? 'Toutes les réponses sont générées localement par notre base clinique embarquée, sans appel serveur ni partage de données.'
                : 'All answers are generated locally from our built-in clinical rules with zero external servers or data sharing.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((item) => (
              <div key={item.id} className="rounded-2xl bg-surface border border-border p-4 space-y-2">
                <p className="text-xs font-semibold text-primary">{item.q}</p>
                <p className="text-sm text-foreground leading-relaxed">{item.a}</p>
                <button
                  type="button"
                  onClick={() => onSaveNote(item.q, item.a)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline pt-1"
                >
                  <BookMarked className="w-3.5 h-3.5" />
                  {t(lang, 'saveToNotebook')}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModalSheet>
  );
}

/**
 * Non-intrusive inline Toast Host (replaces window.alert completely).
 */
export function ToastHost({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-sm flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          onClick={() => onDismiss(toast.id)}
          className={`pointer-events-auto cursor-pointer rounded-2xl px-4 py-3 text-sm font-medium shadow-lift border flex items-center justify-between gap-2 animate-[rise_0.2s_ease-out] ${
            toast.tone === 'alert'
              ? 'bg-alert-container text-alert border-alert/30'
              : toast.tone === 'success'
                ? 'bg-success-container text-success border-success/30'
                : 'bg-espresso text-ivory border-rose-gold/30'
          }`}
        >
          <span>{toast.text}</span>
          <X className="w-4 h-4 opacity-70 shrink-0" />
        </div>
      ))}
    </div>
  );
}
