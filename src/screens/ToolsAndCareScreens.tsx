import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Baby,
  Bell,
  BookOpen,
  Calendar,
  Camera,
  ChevronRight,
  Clock,
  Footprints,
  Heart,
  ImagePlus,
  Mic,
  MicOff,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Square,
  Timer,
  Trash2,
} from 'lucide-react';
import type { AppStore } from '../store/useAppStore';
import type {
  Appointment,
  BabyName,
  BumpPhoto,
  ContractionItem,
  NewbornEvent,
  NoteItem,
  RouteId,
} from '../types/app';
import { calculatePregnancyStatus } from '../lib/pregnancy';
import { formatDateLocalized, formatDateTimeLocalized, t, todayYmd } from '../lib/i18n';

// ---------------------------------------------------------------------------
// 1. Bump Photo Journal + Before/After Comparison Slider
// ---------------------------------------------------------------------------
export function BumpPhotoScreen({ store }: { store: AppStore }) {
  const { lang, data, updateData, showToast } = store;
  const status = useMemo(() => calculatePregnancyStatus(data.profile.dueDate), [data.profile.dueDate]);

  const [week, setWeek] = useState(String(status.weeks));
  const [caption, setCaption] = useState('');
  const [photoData, setPhotoData] = useState<string | undefined>(undefined);
  const [sliderPos, setSliderPos] = useState(50);

  const firstPhoto = data.bumpPhotos[0];
  const latestPhoto = data.bumpPhotos[data.bumpPhotos.length - 1];

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoData(String(reader.result));
    reader.readAsDataURL(file);
  };

  const addBumpPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    const wk = Math.max(1, Math.min(42, Number(week) || status.weeks));
    const tones = ['#E8C9A8', '#D5E8D4', '#D6EAF8', '#FADBD8', '#E8DAEF'];
    const next: BumpPhoto = {
      id: `bump-${Date.now()}`,
      week: wk,
      date: todayYmd(),
      caption: caption.trim() || (lang === 'fr' ? `Souvenir semaine ${wk}` : `Week ${wk} memory`),
      imageDataUrl: photoData,
      toneHex: tones[data.bumpPhotos.length % tones.length],
    };
    updateData((d) => ({
      ...d,
      bumpPhotos: [...d.bumpPhotos, next].sort((a, b) => a.week - b.week),
    }));
    setCaption('');
    setPhotoData(undefined);
    showToast(lang === 'fr' ? 'Photo du ventre enregistrée' : 'Bump photo saved', 'success');
  };

  return (
    <div className="space-y-5">
      <section className="card-soft p-5">
        <h1 className="font-display text-2xl font-semibold text-foreground">{t(lang, 'secBump')}</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          {lang === 'fr'
            ? 'Album privé semaine par semaine avec comparateur avant / après'
            : 'Private week-by-week bump album with before/after slider'}
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Before / After Comparison Slider */}
        {firstPhoto && latestPhoto && (
          <section className="lg:col-span-7 card-soft p-5 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-foreground">
              <span>
                {lang === 'fr' ? `Comparateur · S${firstPhoto.week} vs S${latestPhoto.week}` : `Compare · W${firstPhoto.week} vs W${latestPhoto.week}`}
              </span>
              <span className="tabular-nums text-primary">{sliderPos} %</span>
            </div>

            <div className="relative h-64 rounded-2xl overflow-hidden border border-border select-none">
              {/* Right / Latest layer */}
              <div
                className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center"
                style={{ backgroundColor: latestPhoto.toneHex }}
              >
                {latestPhoto.imageDataUrl ? (
                  <img src={latestPhoto.imageDataUrl} alt={latestPhoto.caption} className="w-full h-full object-cover absolute inset-0" />
                ) : (
                  <>
                    <Camera className="w-8 h-8 text-espresso/60 mb-1" />
                    <div className="font-display text-2xl font-semibold text-espresso">
                      {lang === 'fr' ? `Semaine ${latestPhoto.week}` : `Week ${latestPhoto.week}`}
                    </div>
                    <div className="text-xs text-espresso/80 mt-1 max-w-[200px]">{latestPhoto.caption}</div>
                  </>
                )}
              </div>

              {/* Left / Earlier clipped layer */}
              <div
                className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center border-r-2 border-white shadow-lift"
                style={{
                  backgroundColor: firstPhoto.toneHex,
                  clipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
                }}
              >
                {firstPhoto.imageDataUrl ? (
                  <img src={firstPhoto.imageDataUrl} alt={firstPhoto.caption} className="w-full h-full object-cover absolute inset-0" />
                ) : (
                  <>
                    <Camera className="w-8 h-8 text-espresso/60 mb-1" />
                    <div className="font-display text-2xl font-semibold text-espresso">
                      {lang === 'fr' ? `Semaine ${firstPhoto.week}` : `Week ${firstPhoto.week}`}
                    </div>
                    <div className="text-xs text-espresso/80 mt-1 max-w-[200px]">{firstPhoto.caption}</div>
                  </>
                )}
              </div>
            </div>

            <input
              type="range"
              min={5}
              max={95}
              value={sliderPos}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              aria-label="Comparison slider"
              className="w-full accent-primary cursor-pointer"
            />
          </section>
        )}

        {/* Upload New Bump Photo */}
        <form onSubmit={addBumpPhoto} className="lg:col-span-5 card-soft p-5 space-y-3.5">
          <h2 className="font-display text-lg font-semibold text-foreground">
            {lang === 'fr' ? 'Ajouter une photo' : 'Add Bump Photo'}
          </h2>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Semaine (1–42)' : 'Week (1–42)'}
            </label>
            <input
              type="number"
              min={1}
              max={42}
              value={week}
              onChange={(e) => setWeek(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Légende' : 'Caption'}
            </label>
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={lang === 'fr' ? 'Petit souvenir de la semaine…' : 'Weekly milestone caption…'}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
            />
          </div>
          <div>
            <label className="min-h-[44px] px-4 rounded-xl bg-muted hover:bg-accent text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
              <ImagePlus className="w-4 h-4 text-primary" />
              {photoData
                ? lang === 'fr'
                  ? 'Photo prête ✓'
                  : 'Photo selected ✓'
                : lang === 'fr'
                  ? 'Importer depuis l’appareil'
                  : 'Upload from device'}
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-2xl bg-primary text-primary-foreground text-sm font-semibold shadow-soft cursor-pointer"
          >
            {t(lang, 'save')}
          </button>
        </form>
      </div>

      {/* Gallery Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
        {data.bumpPhotos.map((p) => (
          <div key={p.id} className="card-soft overflow-hidden flex flex-col">
            <div
              className="aspect-square relative flex items-center justify-center"
              style={{ backgroundColor: p.toneHex }}
            >
              {p.imageDataUrl ? (
                <img src={p.imageDataUrl} alt={p.caption} className="w-full h-full object-cover" />
              ) : (
                <span className="font-display text-2xl font-bold text-espresso">S{p.week}</span>
              )}
            </div>
            <div className="p-3 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-foreground">
                  {lang === 'fr' ? `Semaine ${p.week}` : `Week ${p.week}`} · {formatDateLocalized(p.date, lang)}
                </div>
                <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{p.caption}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateData((d) => ({ ...d, bumpPhotos: d.bumpPhotos.filter((x) => x.id !== p.id) }))
                }
                aria-label={t(lang, 'delete')}
                className="p-1 text-muted-foreground hover:text-alert shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Kick Counter (10-Kick Session Goal)
// ---------------------------------------------------------------------------
export function KickCounterScreen({ store }: { store: AppStore }) {
  const { lang, data, updateData, showToast } = store;
  const [count, setCount] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [active]);

  const handleKick = () => {
    if (!active) setActive(true);
    setCount((c) => c + 1);
  };

  const handleSaveSession = () => {
    if (count === 0) return;
    updateData((d) => ({
      ...d,
      kicks: [
        { id: `kick-${Date.now()}`, date: new Date().toISOString(), count, durationSeconds: seconds },
        ...d.kicks,
      ],
    }));
    setCount(0);
    setSeconds(0);
    setActive(false);
    showToast(lang === 'fr' ? 'Session de mouvements enregistrée' : 'Kick session saved', 'success');
  };

  const fmtTime = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-5">
      <section className="card-soft p-6 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-foreground">{t(lang, 'secKicks')}</h1>
        <p className="text-xs text-muted-foreground">
          {lang === 'fr'
            ? 'Objectif recommandé : 10 mouvements distincts en moins de 2 heures.'
            : 'Recommended goal: 10 distinct movements within 2 hours.'}
        </p>

        <div className="py-3">
          <button
            type="button"
            onClick={handleKick}
            className="w-40 h-40 rounded-full hero-gradient shadow-lift mx-auto flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <Footprints className="w-7 h-7 mb-1" />
            <span className="font-display text-4xl font-semibold tabular-nums">{count}</span>
            <span className="text-xs opacity-90">{lang === 'fr' ? 'Toucher +1' : 'Tap +1'}</span>
          </button>
        </div>

        <div className="text-sm font-semibold text-foreground tabular-nums">
          {lang === 'fr' ? 'Durée : ' : 'Elapsed: '}
          {fmtTime(seconds)} · {Math.min(100, count * 10)} %
        </div>

        <div className="flex justify-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setCount(0);
              setSeconds(0);
              setActive(false);
            }}
            className="min-h-[44px] px-4 rounded-2xl bg-muted text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            {lang === 'fr' ? 'Réinitialiser' : 'Reset'}
          </button>
          <button
            type="button"
            disabled={count === 0}
            onClick={handleSaveSession}
            className="min-h-[44px] px-5 rounded-2xl bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {t(lang, 'save')}
          </button>
        </div>
      </section>

      <section className="card-soft p-5 space-y-3">
        <h2 className="font-display text-lg font-semibold text-foreground">
          {lang === 'fr' ? 'Sessions récentes' : 'Recent Sessions'}
        </h2>
        <div className="divide-y divide-border/75">
          {data.kicks.map((k) => (
            <div key={k.id} className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-foreground tabular-nums">
                  {k.count} {lang === 'fr' ? 'mouvements' : 'kicks'} · {fmtTime(k.durationSeconds)}
                </div>
                <div className="text-muted-foreground">{formatDateTimeLocalized(k.date, lang)}</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateData((d) => ({ ...d, kicks: d.kicks.filter((x) => x.id !== k.id) }))
                }
                aria-label={t(lang, 'delete')}
                className="p-2 text-muted-foreground hover:text-alert"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. 5-1-1 Contraction Timer
// ---------------------------------------------------------------------------
export function ContractionTimerScreen({ store }: { store: AppStore }) {
  const { lang, data, updateData, showToast } = store;
  const [running, setRunning] = useState(false);
  const [startMs, setStartMs] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [intensity, setIntensity] = useState<ContractionItem['intensity']>('moderate');

  useEffect(() => {
    if (!running || !startMs) return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.max(1, Math.round((Date.now() - startMs) / 1000)));
    }, 500);
    return () => window.clearInterval(id);
  }, [running, startMs]);

  const toggleTimer = () => {
    if (!running) {
      setStartMs(Date.now());
      setElapsedSec(0);
      setRunning(true);
    } else {
      const nowMs = Date.now();
      const dur = startMs ? Math.max(1, Math.round((nowMs - startMs) / 1000)) : elapsedSec;
      const last = data.contractions[0];
      const interval = last
        ? Math.max(1, Math.round((nowMs - new Date(last.startedAt).getTime()) / 1000))
        : undefined;

      const next: ContractionItem = {
        id: `cntx-${nowMs}`,
        startedAt: new Date(startMs ?? nowMs).toISOString(),
        durationSeconds: dur,
        intervalSeconds: interval,
        intensity,
      };
      updateData((d) => ({ ...d, contractions: [next, ...d.contractions] }));
      setRunning(false);
      setStartMs(null);
      setElapsedSec(0);
      showToast(lang === 'fr' ? 'Contraction enregistrée' : 'Contraction recorded', 'success');
    }
  };

  // Detect 5-1-1 pattern on last 3 contractions (duration >= 50s and interval <= 360s)
  const alert511 = useMemo(() => {
    if (data.contractions.length < 3) return false;
    const recent = data.contractions.slice(0, 3);
    return recent.every(
      (c) => c.durationSeconds >= 50 && (c.intervalSeconds === undefined || c.intervalSeconds <= 360),
    );
  }, [data.contractions]);

  return (
    <div className="space-y-5">
      <section className="card-soft p-6 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-foreground">{t(lang, 'secContractions')}</h1>
        <p className="text-xs text-muted-foreground">
          {lang === 'fr'
            ? 'Règle 5-1-1 : toutes les 5 min, durée ≥ 1 min, pendant 1 heure → contactez Elmhurst.'
            : '5-1-1 Rule: 5 min apart, lasting ≥ 1 min, for 1 hour → contact Elmhurst Labor & Delivery.'}
        </p>

        {alert511 && (
          <div className="rounded-2xl bg-alert-container text-alert border border-alert/30 p-3.5 text-xs font-semibold">
            {lang === 'fr'
              ? 'Rythme rapproché détecté (proche 5-1-1) — contactez votre maternité Elmhurst : (718) 334-4000.'
              : 'Frequent pattern detected (near 5-1-1) — call Elmhurst Maternity Triage: (718) 334-4000.'}
          </div>
        )}

        <div className="font-display text-5xl font-semibold tabular-nums text-foreground py-2">
          {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
          {String(elapsedSec % 60).padStart(2, '0')}
        </div>

        <div className="flex justify-center gap-2">
          {(['mild', 'moderate', 'strong'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setIntensity(lvl)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
                intensity === lvl ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'
              }`}
            >
              {lvl === 'mild'
                ? lang === 'fr'
                  ? 'Légère'
                  : 'Mild'
                : lvl === 'moderate'
                  ? lang === 'fr'
                    ? 'Modérée'
                    : 'Moderate'
                  : lang === 'fr'
                    ? 'Forte'
                    : 'Strong'}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={toggleTimer}
          className={`min-h-[52px] px-8 rounded-2xl text-sm font-semibold inline-flex items-center gap-2 shadow-lift cursor-pointer ${
            running ? 'bg-alert text-white' : 'bg-primary text-primary-foreground'
          }`}
        >
          {running ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {running
            ? lang === 'fr'
              ? 'Arrêter & Enregistrer'
              : 'Stop & Log'
            : lang === 'fr'
              ? 'Démarrer une contraction'
              : 'Start Contraction'}
        </button>
      </section>

      <section className="card-soft p-5 space-y-3">
        <h2 className="font-display text-lg font-semibold text-foreground">
          {lang === 'fr' ? 'Historique des contractions' : 'Contraction Log'}
        </h2>
        {data.contractions.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {lang === 'fr' ? 'Aucune contraction enregistrée.' : 'No contractions recorded yet.'}
          </p>
        ) : (
          <div className="divide-y divide-border/75">
            {data.contractions.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-foreground tabular-nums">
                    {c.durationSeconds}s · {c.intensity}
                    {c.intervalSeconds ? ` · ${lang === 'fr' ? 'Intervalle' : 'Apart'}: ${Math.round(c.intervalSeconds / 60)} min` : ''}
                  </div>
                  <div className="text-muted-foreground">{formatDateTimeLocalized(c.startedAt, lang)}</div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateData((d) => ({
                      ...d,
                      contractions: d.contractions.filter((x) => x.id !== c.id),
                    }))
                  }
                  aria-label={t(lang, 'delete')}
                  className="p-2 text-muted-foreground hover:text-alert"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Shared Notebook with Pinning & On-Device Voice Dictation
// ---------------------------------------------------------------------------
export function NotebookScreen({ store }: { store: AppStore }) {
  const { lang, data, activePartner, updateData, showToast } = store;
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoteItem['category']>('general');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const toggleVoiceDictation = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => { lang: string; continuous: boolean; interimResults: boolean; onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void; onend: () => void; start: () => void; stop: () => void }; webkitSpeechRecognition?: new () => { lang: string; continuous: boolean; interimResults: boolean; onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void; onend: () => void; start: () => void; stop: () => void } }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; continuous: boolean; interimResults: boolean; onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void; onend: () => void; start: () => void; stop: () => void } }).webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast(
        lang === 'fr'
          ? 'Dictée vocale non prise en charge sur ce navigateur.'
          : 'Voice dictation is not supported in this browser.',
      );
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = lang === 'fr' ? 'fr-FR' : 'en-US';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join(' ');
      setContent((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setCategory('voice');
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const addNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;
    const next: NoteItem = {
      id: `note-${Date.now()}`,
      title: title.trim() || (lang === 'fr' ? 'Note rapide' : 'Quick note'),
      content: content.trim(),
      category,
      pinned: false,
      createdAt: new Date().toISOString(),
      author: activePartner,
    };
    updateData((d) => ({ ...d, notes: [next, ...d.notes] }));
    setTitle('');
    setContent('');
    showToast(lang === 'fr' ? 'Note ajoutée au carnet' : 'Note saved to notebook', 'success');
  };

  const sortedNotes = useMemo(
    () => [...data.notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt)),
    [data.notes],
  );

  return (
    <div className="space-y-5">
      <section className="card-soft p-5">
        <h1 className="font-display text-2xl font-semibold text-foreground">{t(lang, 'secNotebook')}</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          {lang === 'fr'
            ? 'Notes partagées, questions pour le médecin, mémos vocaux et réponses enregistrées'
            : 'Shared notes, doctor questions, voice dictation, and saved assistant answers'}
        </p>
      </section>

      <form onSubmit={addNote} className="card-soft p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={lang === 'fr' ? 'Titre de la note…' : 'Note title…'}
            className="sm:col-span-2 min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as NoteItem['category'])}
            className="min-h-[44px] px-3 rounded-xl bg-surface border border-input text-sm"
          >
            <option value="general">{lang === 'fr' ? 'Général' : 'General'}</option>
            <option value="doctor_questions">{lang === 'fr' ? 'Questions médecin' : 'Doctor Questions'}</option>
            <option value="voice">{lang === 'fr' ? 'Mémo vocal' : 'Voice Memo'}</option>
          </select>
        </div>
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={lang === 'fr' ? 'Écrivez ou dictez votre note…' : 'Write or dictate your note…'}
          className="w-full p-3 rounded-xl bg-surface border border-input text-sm"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={toggleVoiceDictation}
            className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              listening ? 'bg-alert text-white' : 'bg-muted text-foreground'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-primary" />}
            {listening
              ? lang === 'fr'
                ? 'Écoute en cours…'
                : 'Listening…'
              : lang === 'fr'
                ? 'Dictée vocale'
                : 'Voice Dictation'}
          </button>
          <button
            type="submit"
            className="min-h-[42px] px-5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
          >
            {t(lang, 'save')}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sortedNotes.map((note) => (
          <article key={note.id} className="card-soft p-5 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-foreground">{note.title}</h2>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      updateData((d) => ({
                        ...d,
                        notes: d.notes.map((n) => (n.id === note.id ? { ...n, pinned: !n.pinned } : n)),
                      }))
                    }
                    aria-label="Pin"
                    className={`p-1.5 rounded-lg ${note.pinned ? 'text-primary bg-muted' : 'text-muted-foreground hover:bg-muted'}`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateData((d) => ({ ...d, notes: d.notes.filter((n) => n.id !== note.id) }))
                    }
                    aria-label={t(lang, 'delete')}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-alert"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-foreground/85 whitespace-pre-line leading-relaxed">{note.content}</p>
            </div>
            <div className="text-[11px] text-muted-foreground">
              {note.author === 'fatou' ? 'Fatou' : 'Bala'} · {formatDateTimeLocalized(note.createdAt, lang)}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. Newborn Tracker & Couple Baby Names Rater
// ---------------------------------------------------------------------------
export function NewbornScreen({ store }: { store: AppStore }) {
  const { lang, data, activePartner, updateData, showToast } = store;
  const [type, setType] = useState<NewbornEvent['type']>('feed');
  const [detail, setDetail] = useState('');

  const addEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackDetail =
      type === 'feed'
        ? lang === 'fr'
          ? 'Tétée / Biberon (90 ml)'
          : 'Feed / Bottle (3 oz)'
        : type === 'diaper'
          ? lang === 'fr'
            ? 'Couche mouillée'
            : 'Wet diaper'
          : lang === 'fr'
            ? 'Sieste 1h30'
            : 'Nap 1h30';
    const next: NewbornEvent = {
      id: `nb-${Date.now()}`,
      type,
      timestamp: new Date().toISOString(),
      detail: detail.trim() || fallbackDetail,
      loggedBy: activePartner,
    };
    updateData((d) => ({ ...d, newbornEvents: [next, ...d.newbornEvents] }));
    setDetail('');
    showToast(lang === 'fr' ? 'Suivi bébé enregistré' : 'Newborn event logged', 'success');
  };

  return (
    <div className="space-y-5">
      <section className="card-soft p-5">
        <h1 className="font-display text-2xl font-semibold text-foreground">{t(lang, 'secNewborn')}</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          {lang === 'fr'
            ? 'Journal partagé tétées, biberons, couches et sommeil dès la naissance'
            : 'Shared feeds, bottles, diapers, and sleep log once baby arrives'}
        </p>
      </section>

      <form onSubmit={addEvent} className="card-soft p-5 space-y-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'feed', fr: 'Tétée / Biberon', en: 'Feed / Bottle' },
              { id: 'diaper', fr: 'Couche', en: 'Diaper' },
              { id: 'sleep', fr: 'Sommeil', en: 'Sleep' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setType(opt.id)}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold cursor-pointer ${
                type === opt.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'
              }`}
            >
              {lang === 'fr' ? opt.fr : opt.en}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder={lang === 'fr' ? 'Ex. Sein droit 15 min / 90 ml…' : 'e.g. Right side 15 min / 3 oz…'}
            className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
          />
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
          >
            {t(lang, 'add')}
          </button>
        </div>
      </form>

      <section className="card-soft p-5 divide-y divide-border/75">
        {data.newbornEvents.map((ev) => (
          <div key={ev.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs">
            <div>
              <div className="font-semibold text-foreground">{ev.detail}</div>
              <div className="text-muted-foreground">
                {ev.type.toUpperCase()} · {ev.loggedBy === 'fatou' ? 'Fatou' : 'Bala'} · {formatDateTimeLocalized(ev.timestamp, lang)}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                updateData((d) => ({ ...d, newbornEvents: d.newbornEvents.filter((x) => x.id !== ev.id) }))
              }
              aria-label={t(lang, 'delete')}
              className="p-2 text-muted-foreground hover:text-alert"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}

export function BabyNamesScreen({ store }: { store: AppStore }) {
  const { lang, data, activePartner, updateData, showToast } = store;
  const [name, setName] = useState('');
  const [gender, setGender] = useState<BabyName['gender']>('neutral');
  const [origin, setOrigin] = useState('');
  const [meaning, setMeaning] = useState('');

  const addName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const next: BabyName = {
      id: `name-${Date.now()}`,
      name: name.trim(),
      gender,
      origin: origin.trim() || '—',
      meaning: meaning.trim() || '—',
      fatouVote: activePartner === 'fatou',
      balaVote: activePartner === 'bala',
    };
    updateData((d) => ({ ...d, babyNames: [next, ...d.babyNames] }));
    setName('');
    setOrigin('');
    setMeaning('');
    showToast(lang === 'fr' ? 'Prénom ajouté à la liste' : 'Baby name added', 'success');
  };

  const toggleVote = (id: string, partner: 'fatou' | 'bala') => {
    updateData((d) => ({
      ...d,
      babyNames: d.babyNames.map((n) =>
        n.id === id
          ? {
              ...n,
              fatouVote: partner === 'fatou' ? !n.fatouVote : n.fatouVote,
              balaVote: partner === 'bala' ? !n.balaVote : n.balaVote,
            }
          : n,
      ),
    }));
  };

  return (
    <div className="space-y-5">
      <section className="card-soft p-5">
        <h1 className="font-display text-2xl font-semibold text-foreground">{t(lang, 'secBabyNames')}</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          {lang === 'fr'
            ? 'Votes croisés Fatou & Bala · Coups de cœur communs mis en avant'
            : 'Fatou & Bala shared voting · Mutual matches highlighted'}
        </p>
      </section>

      <form onSubmit={addName} className="card-soft p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={lang === 'fr' ? 'Prénom *' : 'Name *'}
          className="min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
        />
        <select
          value={gender}
          onChange={(e) => setGender(e.target.value as BabyName['gender'])}
          className="min-h-[44px] px-3 rounded-xl bg-surface border border-input text-sm"
        >
          <option value="girl">{lang === 'fr' ? 'Fille' : 'Girl'}</option>
          <option value="boy">{lang === 'fr' ? 'Garçon' : 'Boy'}</option>
          <option value="neutral">{lang === 'fr' ? 'Mixte' : 'Neutral'}</option>
        </select>
        <input
          value={meaning}
          onChange={(e) => setMeaning(e.target.value)}
          placeholder={lang === 'fr' ? 'Signification / Origine' : 'Meaning / Origin'}
          className="min-h-[44px] px-3.5 rounded-xl bg-surface border border-input text-sm"
        />
        <button
          type="submit"
          className="min-h-[44px] px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
        >
          {t(lang, 'add')}
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {data.babyNames.map((item) => {
          const isMatch = item.fatouVote && item.balaVote;
          return (
            <div
              key={item.id}
              className={`card-soft p-4 flex items-center justify-between gap-3 ${
                isMatch ? 'ring-1 ring-primary/50' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
                  {item.name}
                  {isMatch && (
                    <span className="text-[11px] font-sans font-semibold text-primary">
                      · {lang === 'fr' ? 'Coup de cœur F&B' : 'F&B Match'}
                    </span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  {item.origin} · {item.meaning}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleVote(item.id, 'fatou')}
                  className={`min-h-[38px] px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    item.fatouVote ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" /> F
                </button>
                <button
                  type="button"
                  onClick={() => toggleVote(item.id, 'bala')}
                  className={`min-h-[38px] px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    item.balaVote ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" /> B
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. Pregnancy Tools Hub (48h Appointment Reminders, Weekly/Refill Opt-Ins, Shortcuts)
// ---------------------------------------------------------------------------
export function PregnancyToolsScreen({
  store,
  onNavigate,
}: {
  store: AppStore;
  onNavigate: (r: RouteId) => void;
}) {
  const { lang, data, updateData, showToast } = store;
  const [aTitle, setATitle] = useState('');
  const [aDateTime, setADateTime] = useState('2027-01-15T10:00');
  const [aProvider, setAProvider] = useState('NYC Health + Hospitals / Elmhurst');
  const [aLocation, setALocation] = useState('79-01 Broadway, Elmhurst, NY 11373');

  const addAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aTitle.trim()) return;
    const next: Appointment = {
      id: `appt-${Date.now()}`,
      titleFr: aTitle.trim(),
      titleEn: aTitle.trim(),
      dateTime: aDateTime,
      provider: aProvider.trim() || 'OB-GYN',
      location: aLocation.trim() || 'NYC',
      remind48h: true,
    };
    updateData((d) => ({
      ...d,
      appointments: [...d.appointments, next].sort((a, b) => a.dateTime.localeCompare(b.dateTime)),
    }));
    setATitle('');
    showToast(lang === 'fr' ? 'Rendez-vous ajouté (rappel 48h actif)' : 'Appointment added (48h reminder on)', 'success');
  };

  const quickTools: Array<{ id: RouteId; labelFr: string; labelEn: string; icon: React.ReactNode }> = [
    { id: 'kicks', labelFr: 'Compteur de Coups', labelEn: 'Kick Counter', icon: <Footprints className="w-4 h-4 text-primary" /> },
    { id: 'contractions', labelFr: 'Chrono Contractions 5-1-1', labelEn: '5-1-1 Contraction Timer', icon: <Timer className="w-4 h-4 text-primary" /> },
    { id: 'bump', labelFr: 'Photos du Ventre', labelEn: 'Bump Photos', icon: <Camera className="w-4 h-4 text-primary" /> },
    { id: 'notebook', labelFr: 'Carnet & Dictée', labelEn: 'Notebook & Voice', icon: <BookOpen className="w-4 h-4 text-primary" /> },
    { id: 'newborn', labelFr: 'Suivi Nouveau-Né', labelEn: 'Newborn Tracker', icon: <Baby className="w-4 h-4 text-primary" /> },
    { id: 'baby-names', labelFr: 'Prénoms de Bébé', labelEn: 'Baby Names', icon: <Heart className="w-4 h-4 text-primary" /> },
  ];

  return (
    <div className="space-y-5">
      <section className="card-soft p-5">
        <h1 className="font-display text-2xl font-semibold text-foreground">{t(lang, 'secTools')}</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          {lang === 'fr'
            ? 'Rendez-vous avec rappels 48h, notifications hebdomadaires et outils grossesse'
            : '48-hour appointment reminders, opt-in notifications, and companion tools'}
        </p>
      </section>

      {/* Tool Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {quickTools.map((tool) => (
          <button
            key={tool.id}
            type="button"
            onClick={() => onNavigate(tool.id)}
            className="card-soft p-4 hover:bg-muted/50 transition-colors flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {tool.icon}
              <span className="text-xs sm:text-sm font-semibold text-foreground truncate">
                {lang === 'fr' ? tool.labelFr : tool.labelEn}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
          </button>
        ))}
      </div>

      {/* Appointments & 48h Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 card-soft p-5 space-y-3.5">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <h2 className="font-display text-lg font-semibold text-foreground">
              {lang === 'fr' ? 'Rendez-vous & Rappels 48h' : 'Appointments & 48h Reminders'}
            </h2>
          </div>

          <div className="divide-y divide-border/75">
            {data.appointments.map((appt) => (
              <div key={appt.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-semibold text-foreground">
                    {lang === 'fr' ? appt.titleFr : appt.titleEn}
                  </div>
                  <div className="text-xs font-medium text-primary tabular-nums">
                    {formatDateTimeLocalized(appt.dateTime, lang)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {appt.provider} · {appt.location}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateData((d) => ({ ...d, appointments: d.appointments.filter((x) => x.id !== appt.id) }))
                  }
                  aria-label={t(lang, 'delete')}
                  className="p-2 text-muted-foreground hover:text-alert shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <div className="lg:col-span-5 space-y-5">
          <form onSubmit={addAppointment} className="card-soft p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-foreground flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" />
              {lang === 'fr' ? 'Ajouter un rendez-vous' : 'Schedule Appointment'}
            </h2>
            <input
              required
              value={aTitle}
              onChange={(e) => setATitle(e.target.value)}
              placeholder={lang === 'fr' ? 'Ex. Échographie T2' : 'e.g. Anatomy ultrasound'}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
            />
            <input
              type="datetime-local"
              value={aDateTime}
              onChange={(e) => setADateTime(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm tabular-nums"
            />
            <input
              value={aProvider}
              onChange={(e) => setAProvider(e.target.value)}
              placeholder={lang === 'fr' ? 'Médecin / Clinique' : 'Doctor / Clinic'}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
            />
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              {t(lang, 'save')}
            </button>
          </form>

          <section className="card-soft p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" />
              <h2 className="font-display text-base font-semibold text-foreground">
                {lang === 'fr' ? 'Rappels opt-in locaux' : 'Opt-In Local Reminders'}
              </h2>
            </div>
            <label className="flex items-center justify-between gap-3 text-xs cursor-pointer">
              <span className="text-foreground">
                {lang === 'fr' ? 'Résumé hebdomadaire (nouvelle semaine)' : 'Weekly milestone summary'}
              </span>
              <input
                type="checkbox"
                checked={data.weeklyReminderOptIn}
                onChange={(e) => updateData((d) => ({ ...d, weeklyReminderOptIn: e.target.checked }))}
                className="w-4 h-4 accent-primary"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-xs cursor-pointer">
              <span className="text-foreground">
                {lang === 'fr' ? 'Rappel renouvellement Estrace / PIO' : 'Estrace / PIO refill check-in'}
              </span>
              <input
                type="checkbox"
                checked={data.refillReminderOptIn}
                onChange={(e) => updateData((d) => ({ ...d, refillReminderOptIn: e.target.checked }))}
                className="w-4 h-4 accent-primary"
              />
            </label>
            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {lang === 'fr'
                ? 'Rappels stockés localement sur cet appareil.'
                : 'Reminders stay private on this device.'}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
