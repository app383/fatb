// Carnet de Notes & Mémo Vocal: shared notebook with live dictation + audio memo recorder.
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Mic, MicOff, Pin, Copy, Share2, Trash2, Plus, Search, Square, Pause, Play, Download, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useDeleteRow, useInsertRow, useRows, useUpdateRow, type Row } from "@/lib/db";
import { uploadMedia, removeMedia, useMediaUrl } from "@/lib/storage";
import { usePregnancy } from "@/hooks/use-profile";
import { NOTE_CATEGORIES, createRecognizer, pickAudioMime, fmtDuration, type NoteCategory } from "@/utils/notebookVoiceStorage";
import { cn } from "@/lib/utils";
import { tr, useLang, localize, appLocale } from "@/lib/i18n";

type Note = Row<"notebook_notes">;

export function NotebookAndVoiceHub({ compact = false }: { compact?: boolean }) {
  useLang();
  const [cat, setCat] = useState<NoteCategory | "all">("all");
  const [q, setQ] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const notes = useRows("notebook_notes", { orderBy: "updated_at" });
  const insert = useInsertRow("notebook_notes");
  const { week } = usePregnancy();
  const list = (notes.data ?? [])
    .filter((n) => (cat === "all" || n.category === cat) && `${n.title} ${n.content}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const editing = notes.data?.find((n) => n.id === editingId) ?? null;

  async function newNote(category: NoteCategory) {
    if (category === "memos") { setCat("memos"); return; }
    const row = await insert.mutateAsync({ title: "", content: "", category, pregnancy_week: week, pinned: false });
    setCat(category);
    setEditingId((row as Note[])[0]?.id ?? null);
  }

  return (
    <section id="carnet-notes" className="card-soft scroll-mt-24 space-y-4 p-5">
      <div>
        <p className="text-xs tracking-widest text-muted-foreground">{tr("CARNET DE NOTES & MÉMO VOCAL")}</p>
        <h2 className="mt-1 text-lg">{tr("Mes pensées, questions et souvenirs")}</h2>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {NOTE_CATEGORIES.map((c) => (
          <button key={c.id} onClick={() => (cat === c.id ? setCat("all") : setCat(c.id))} className={cn("rounded-xl border p-3 text-left text-sm transition", cat === c.id ? "border-primary bg-primary/10" : "border-border bg-background hover:bg-accent")}>
            <span className="text-lg">{localize(c.emoji)}</span> {tr(c.label)}
            <span className="block text-xs text-muted-foreground">{localize(c.id === "memos" ? tr("Enregistrer") : `${(notes.data ?? []).filter((n) => n.category === c.id).length} note(s)`)}</span>
          </button>
        ))}
      </div>
      {cat === "memos" ? <VoiceRecorder /> : (
        <>
          <div className="flex gap-2">
            <div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label={tr("Rechercher une note")} placeholder={tr("Rechercher…")} className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <Button onClick={() => void newNote(cat === "all" ? "questions" : cat)} disabled={insert.isPending}><Plus className="size-4" />{tr("Note")}</Button>
          </div>
          {localize(editing && <NoteEditor key={editing.id} note={editing} onClose={() => setEditingId(null)} />)}
          <ul className="space-y-2">
            {(compact ? list.slice(0, 3) : list).filter((n) => n.id !== editingId).map((n) => (
              <li key={n.id}>
                <button onClick={() => setEditingId(n.id)} className="w-full rounded-xl border border-border bg-background p-3 text-left hover:bg-accent">
                  <p className="text-sm font-bold">{localize(n.pinned && "📌 ")}{localize(n.title || "Sans titre")}</p>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{localize(n.content || "…")}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{localize(NOTE_CATEGORIES.find((c) => c.id === n.category)?.label)}{localize(n.pregnancy_week ? ` · Semaine ${n.pregnancy_week}` : "")}</p>
                </button>
              </li>
            ))}
          </ul>
          {localize(!notes.isPending && list.length === 0 && !editing && <p className="text-sm text-muted-foreground">{tr("Aucune note ici. Touchez une catégorie puis « Note ».")}</p>)}
        </>
      )}
    </section>
  );
}

function NoteEditor({ note, onClose }: { note: Note; onClose: () => void }) {
  const lang = useLang();
  const update = useUpdateRow("notebook_notes");
  const remove = useDeleteRow("notebook_notes", tr("Note supprimée"));
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [category, setCategory] = useState(note.category);
  const [saved, setSaved] = useState(true);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const rec = useRef<ReturnType<typeof createRecognizer>>(null);

  useEffect(() => {
    if (title === note.title && content === note.content && category === note.category) return;
    setSaved(false);
    const id = window.setTimeout(() => { update.mutate({ id: note.id, values: { title, content, category } }, { onSuccess: () => setSaved(true) }); }, 700);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, content, category]);
  useEffect(() => () => rec.current?.stop(), []);

  useEffect(() => { rec.current?.stop(); setListening(false); setInterim(""); }, [lang]);
  function toggleDictation() {
    if (listening) { rec.current?.stop(); return; }
    const r = createRecognizer();
    if (!r) { toast.error(tr("La dictée vocale n'est pas prise en charge par ce navigateur. Essayez Chrome ou Safari.")); return; }
    r.onresult = (e) => {
      let finalText = ""; let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) { const res = e.results[i]!; if (res.isFinal) finalText += res[0].transcript; else live += res[0].transcript; }
      if (finalText) setContent((c) => (c ? `${c.trimEnd()} ${finalText.trim()}` : finalText.trim()));
      setInterim(live);
    };
    r.onend = () => { setListening(false); setInterim(""); };
    r.onerror = () => { setListening(false); toast.error(tr("Micro indisponible.")); };
    rec.current = r; r.start(); setListening(true);
  }
  const text = `${title}\n\n${content}`.trim();

  return (
    <div className="space-y-2 rounded-2xl border border-[#C9A15B]/50 bg-[#FBF7EF] p-3 text-[#2B2110]">
      <div className="flex flex-wrap items-center gap-2">
        <Input aria-label={tr("Titre")} placeholder={tr("Titre")} value={title} onChange={(e) => setTitle(e.target.value)} className="flex-1 border-[#C9A15B]/40 bg-transparent font-bold" />
        <span className="text-xs text-[#6B5634]">{localize(saved ? tr("Enregistré ✓") : tr("Enregistrement…"))}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {NOTE_CATEGORIES.filter((c) => c.id !== "memos").map((c) => (
          <button key={c.id} onClick={() => setCategory(c.id)} className={cn("rounded-full border px-2.5 py-0.5 text-xs", category === c.id ? "border-[#8A6A2E] bg-[#8A6A2E] text-[#FBF7EF]" : "border-[#C9A15B]/50")}>{tr(c.label)}</button>
        ))}
        {localize(note.pregnancy_week && <span className="rounded-full bg-[#EADBC0] px-2.5 py-0.5 text-xs">{tr("Semaine")}{" "}{localize(note.pregnancy_week)}</span>)}
      </div>
      <Textarea aria-label={tr("Contenu")} value={content} onChange={(e) => setContent(e.target.value)} rows={7} placeholder={tr("Écrivez ou dictez…")}
        className="border-[#C9A15B]/40 bg-[repeating-linear-gradient(transparent,transparent_27px,rgba(201,161,91,0.25)_28px)] leading-7" />
      {localize(interim && <p className="text-sm italic text-[#6B5634]">{localize(interim)}…</p>)}
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant={listening ? "destructive" : "default"} onClick={toggleDictation}>{listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}{localize(listening ? tr("Arrêter la dictée") : tr("Dicter (Voix → Texte)"))}</Button>
        <Button size="sm" variant="ghost" onClick={() => update.mutate({ id: note.id, values: { pinned: !note.pinned } })}><Pin className="size-4" />{localize(note.pinned ? tr("Désépingler") : tr("Épingler"))}</Button>
        <Button size="sm" variant="ghost" onClick={() => void navigator.clipboard.writeText(text).then(() => toast.success(tr("Copié")))}><Copy className="size-4" />{tr("Copier")}</Button>
        <Button size="sm" variant="ghost" onClick={() => { if (navigator.share) void navigator.share({ title: title || "Note", text }).catch(() => {}); else void navigator.clipboard.writeText(text).then(() => toast.success(tr("Copié pour partager"))); }}><Share2 className="size-4" />{tr("Partager")}</Button>
        <Button size="sm" variant="ghost" onClick={async () => { await remove.mutateAsync(note.id); onClose(); }}><Trash2 className="size-4" />{tr("Supprimer")}</Button>
        <Button size="sm" variant="outline" onClick={onClose}>{tr("Fermer")}</Button>
      </div>
    </div>
  );
}

function VoiceRecorder() {
  useLang();
  const memos = useRows("voice_memos");
  const insert = useInsertRow("voice_memos", tr("Mémo vocal enregistré"));
  const { week } = usePregnancy();
  const [state, setState] = useState<"idle" | "recording" | "paused">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stream = useRef<MediaStream | null>(null);
  const raf = useRef(0);
  const timer = useRef(0);

  useEffect(() => () => { stream.current?.getTracks().forEach((t) => t.stop()); cancelAnimationFrame(raf.current); window.clearInterval(timer.current); }, []);

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { toast.error(tr("L'enregistrement audio n'est pas pris en charge ici.")); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const mime = pickAudioMime();
      const r = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
      chunks.current = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
      r.start(250);
      recorder.current = r;
      const ac = new AudioContext(); const an = ac.createAnalyser(); an.fftSize = 256; ac.createMediaStreamSource(s).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      const tick = () => { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); setLevel(m / 128); raf.current = requestAnimationFrame(tick); };
      tick();
      setElapsed(0); setState("recording");
      timer.current = window.setInterval(() => setElapsed((x) => (recorder.current?.state === "recording" ? x + 1 : x)), 1000);
    } catch { toast.error(tr("Accès au micro refusé.")); }
  }
  function pause() { const r = recorder.current; if (!r) return; if (r.state === "recording") { r.pause(); setState("paused"); } else { r.resume(); setState("recording"); } }
  async function finish() {
    const r = recorder.current; if (!r) return;
    const stopped = new Promise<void>((res) => { r.onstop = () => res(); });
    r.stop(); await stopped;
    stream.current?.getTracks().forEach((t) => t.stop()); cancelAnimationFrame(raf.current); window.clearInterval(timer.current);
    setState("idle"); setLevel(0);
    const type = r.mimeType || "audio/webm";
    const blob = new Blob(chunks.current, { type });
    const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
    setBusy(true);
    try {
      const path = await uploadMedia(blob, "voice", `memo.${ext}`);
      await insert.mutateAsync({ title: title.trim() || `Mémo du ${new Date().toLocaleDateString(appLocale())}`, audio_path: path, mime_type: type, duration_seconds: elapsed, pregnancy_week: week, note: "" });
      setTitle("");
    } catch { toast.error(tr("Impossible d'enregistrer le mémo.")); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-3">
      <div className="space-y-3 rounded-2xl border border-border bg-background p-4 text-center">
        <p className="text-3xl font-bold tabular-nums">{localize(fmtDuration(elapsed))}</p>
        <div className="flex h-10 items-center justify-center gap-1" aria-hidden="true">
          {localize(Array.from({ length: 24 }, (_, i) => <span key={i} className="w-1.5 rounded-full bg-primary transition-all" style={{ height: `${state === "recording" ? 6 + Math.abs(Math.sin(i * 1.3 + elapsed)) * level * 34 : 4}px` }} />))}
        </div>
        <Input aria-label={tr("Titre du mémo")} placeholder={tr("Titre du mémo (optionnel)")} value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="flex flex-wrap justify-center gap-2">
          {state === "idle" ? <Button onClick={() => void start()} disabled={busy}><Mic className="size-4" />{localize(busy ? tr("Enregistrement…") : tr("Enregistrer"))}</Button> : (
            <>
              <Button variant="outline" onClick={pause}>{state === "paused" ? <Play className="size-4" /> : <Pause className="size-4" />}{localize(state === "paused" ? tr("Reprendre") : tr("Pause"))}</Button>
              <Button onClick={() => void finish()}><Square className="size-4" />{tr("Terminer & Sauvegarder")}</Button>
            </>
          )}
        </div>
      </div>
      <ul className="space-y-2">{(memos.data ?? []).map((m) => <MemoItem key={m.id} memo={m} />)}</ul>
      {localize(!memos.isPending && !memos.data?.length && <p className="text-sm text-muted-foreground">{tr("Aucun mémo vocal pour l'instant.")}</p>)}
    </div>
  );
}

function MemoItem({ memo }: { memo: Row<"voice_memos"> }) {
  useLang();
  const { data: url } = useMediaUrl(memo.audio_path);
  const update = useUpdateRow("voice_memos");
  const remove = useDeleteRow("voice_memos", tr("Mémo supprimé"));
  const [note, setNote] = useState(memo.note);
  const ext = memo.mime_type.includes("mp4") ? "m4a" : memo.mime_type.includes("ogg") ? "ogg" : "webm";
  return (
    <li className="space-y-2 rounded-xl border border-border bg-background p-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="flex-1 text-sm font-bold">🎙️ {localize(memo.title)}</p>
        {localize(memo.pregnancy_week && <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{tr("S")}{localize(memo.pregnancy_week)}</span>)}
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums">{localize(fmtDuration(memo.duration_seconds))}</span>
      </div>
      <p className="text-xs text-muted-foreground">{localize(new Date(memo.created_at).toLocaleString(appLocale()))}</p>
      {url ? <audio controls src={url} className="w-full" preload="metadata" /> : <p className="text-xs text-muted-foreground">{tr("Chargement…")}</p>}
      <div className="flex gap-2"><Input aria-label={tr("Note du mémo")} placeholder={tr("Résumé / note…")} value={note} onChange={(e) => setNote(e.target.value)} /><Button size="icon" variant="ghost" aria-label={tr("Enregistrer la note")} onClick={() => update.mutate({ id: memo.id, values: { note: note.trim() } })}><Save className="size-4" /></Button></div>
      <div className="flex flex-wrap gap-1.5">
        {localize(url && <Button size="sm" variant="soft" asChild><a href={url} download={`${memo.title}.${ext}`}><Download className="size-4" />{tr("Télécharger (.")}{localize(ext)})</a></Button>)}
        <Button size="sm" variant="ghost" onClick={async () => { await remove.mutateAsync(memo.id); await removeMedia(memo.audio_path); }}><Trash2 className="size-4" />{tr("Supprimer")}</Button>
      </div>
    </li>
  );
}
