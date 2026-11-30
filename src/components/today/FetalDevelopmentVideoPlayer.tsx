// "Une fenêtre sur bébé": offline animated canvas viewer (Écho 3D / Mouvements / Cœur 3D) + French audio guide.
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Play, Pause, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePregnancy } from "@/hooks/use-profile";
import { getFetalWeek, FETAL_WEEKS } from "@/data/fetalDevelopmentWeeks";
import { WeekGrid } from "@/components/today/WeekGrid";
import { tr, getLang, speechLang, useLang, localize } from "@/lib/i18n";
import { englishWeekScript, englishSize } from "@/i18n/fetal-en";

type Mode = "echo" | "moves" | "heart";
const MODES: [Mode, string][] = [["echo", "Écho 3D"], ["moves", "Mouvements"], ["heart", "Cœur 3D"]];

function drawFetus(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, week: number, glow: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = glow;
  ctx.shadowColor = glow;
  ctx.shadowBlur = 18;
  if (week < 6) {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.35, 0, Math.PI * 2); ctx.fill();
  } else if (week < 10) {
    // curled embryo: big head + tapered body
    ctx.beginPath(); ctx.arc(-s * 0.1, -s * 0.15, s * 0.32, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.12, s * 0.2, s * 0.22, s * 0.32, -0.6, 0, Math.PI * 2); ctx.fill();
  } else {
    const headR = s * (week < 20 ? 0.34 : 0.28);
    ctx.beginPath(); ctx.arc(-s * 0.25, -s * 0.3, headR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.1, s * 0.15, s * 0.36, s * 0.48, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = s * 0.1; ctx.lineCap = "round"; ctx.strokeStyle = glow;
    ctx.beginPath(); ctx.moveTo(-s * 0.05, -s * 0.05); ctx.quadraticCurveTo(-s * 0.35, s * 0.05, -s * 0.38, -s * 0.18); ctx.stroke(); // arm to face
    ctx.beginPath(); ctx.moveTo(s * 0.3, s * 0.45); ctx.quadraticCurveTo(s * 0.0, s * 0.7, -s * 0.2, s * 0.5); ctx.stroke(); // leg
  }
  ctx.restore();
}

export function FetalDevelopmentVideoPlayer({ className }: { className?: string }) {
  const lang = useLang();
  const { week: currentWeek } = usePregnancy();
  const [week, setWeek] = useState(() => Math.min(42, Math.max(1, currentWeek)));
  useEffect(() => setWeek(Math.min(42, Math.max(1, currentWeek))), [currentWeek]);
  const data = getFetalWeek(week);
  const [mode, setMode] = useState<Mode>("echo");
  const [muted, setMuted] = useState(true);
  const [speaking, setSpeaking] = useState<"idle" | "playing" | "paused">("idle");
  const [customUrl, setCustomUrl] = useState("");
  const [draft, setDraft] = useState("");
  const [editUrl, setEditUrl] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const bpm = data.heartRateBpm || 0;

  // Canvas animation
  useEffect(() => {
    const c = canvas.current;
    if (!c || (customUrl && !videoFailed)) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    const size = 40 + (Math.min(week, 40) / 40) * 70;
    const render = (now: number) => {
      const t = (now - start) / 1000;
      const w = c.width, h = c.height;
      const bg = ctx.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h / 2, w * 0.6);
      bg.addColorStop(0, "#5a3a1c"); bg.addColorStop(0.6, "#24160b"); bg.addColorStop(1, "#0d0804");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      // womb sac
      ctx.strokeStyle = "rgba(232,197,142,0.35)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w * 0.36, h * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
      // fluid shimmer
      for (let i = 0; i < 24; i++) {
        const x = (w / 2) + Math.cos(i * 1.7 + t * 0.3) * w * 0.3 * ((i % 5) / 5 + 0.2);
        const y = (h / 2) + Math.sin(i * 2.3 + t * 0.4) * h * 0.3 * ((i % 4) / 4 + 0.2);
        ctx.fillStyle = `rgba(255,220,170,${0.08 + 0.08 * Math.sin(t * 2 + i)})`;
        ctx.beginPath(); ctx.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
      const beat = bpm ? Math.pow(Math.max(0, Math.sin((t * bpm / 60) * Math.PI)), 12) : 0;
      let cx = w / 2, cy = h / 2, scale = size;
      if (mode === "moves") {
        cx += Math.sin(t * 0.8) * 14; cy += Math.cos(t * 0.6) * 10;
        for (let r = 0; r < 3; r++) {
          const rad = ((t * 40 + r * 40) % 120) + 20;
          ctx.strokeStyle = `rgba(232,197,142,${0.3 * (1 - rad / 140)})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(cx, cy, rad + size * 0.6, 0, Math.PI * 2); ctx.stroke();
        }
      }
      if (mode === "heart") scale = size * (1 + beat * 0.04);
      drawFetus(ctx, cx, cy, scale, week, mode === "heart" ? "rgba(240,190,140,0.75)" : "rgba(244,206,160,0.85)");
      if (mode === "heart" && week >= 6) {
        const hr = 8 + beat * 10;
        ctx.fillStyle = `rgba(255,120,90,${0.55 + beat * 0.45})`; ctx.shadowColor = "#ff7a5a"; ctx.shadowBlur = 20 * beat + 4;
        ctx.beginPath(); ctx.arc(cx + size * 0.05, cy + size * 0.02, hr, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
        // ECG strip
        ctx.strokeStyle = "rgba(232,197,142,0.9)"; ctx.lineWidth = 2; ctx.beginPath();
        for (let x = 0; x < w; x += 2) {
          const ph = ((x / w) * 4 - t * (bpm / 60)) % 1;
          const p = ph < 0 ? ph + 1 : ph;
          const y = h - 26 - (p > 0.45 && p < 0.5 ? 18 : p >= 0.5 && p < 0.55 ? -10 : 0);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // ultrasound scanlines
      if (mode === "echo") {
        ctx.fillStyle = "rgba(0,0,0,0.12)";
        for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
        const sweep = ((t * 60) % (h + 40)) - 20;
        ctx.fillStyle = "rgba(255,230,190,0.06)"; ctx.fillRect(0, sweep, w, 20);
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [mode, week, bpm, customUrl, videoFailed]);

  // Synthesized double heartbeat
  useEffect(() => {
    if (muted || mode !== "heart" || !bpm) return;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = audio.current ?? new Ctx();
    audio.current = ac;
    void ac.resume();
    const thump = (at: number, f: number) => {
      const o = ac.createOscillator(); const g = ac.createGain();
      o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(40, at + 0.12);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.5, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.15);
      o.connect(g).connect(ac.destination); o.start(at); o.stop(at + 0.2);
    };
    const id = window.setInterval(() => { const n = ac.currentTime; thump(n, 90); thump(n + 0.14, 70); }, 60000 / bpm);
    return () => window.clearInterval(id);
  }, [muted, mode, bpm]);

  useEffect(() => () => { if (typeof window !== "undefined") window.speechSynthesis?.cancel(); }, []);
  useEffect(() => { if (typeof window !== "undefined") window.speechSynthesis?.cancel(); setSpeaking("idle"); }, [week, lang]);

  function speak() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) { toast.error(tr("La lecture vocale n'est pas disponible sur ce navigateur.")); return; }
    const synth = window.speechSynthesis;
    if (speaking === "playing") { synth.pause(); setSpeaking("paused"); return; }
    if (speaking === "paused") { synth.resume(); setSpeaking("playing"); return; }
    synth.cancel();
    const en = getLang() === "en";
    const u = new SpeechSynthesisUtterance(en ? englishWeekScript(data) : `Semaine ${data.week}. Bébé a environ la taille d'${data.sizeComparison}. ${data.audioScriptFr}`);
    u.lang = speechLang();
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(en ? "en" : "fr"));
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.onend = () => setSpeaking("idle");
    u.onerror = () => setSpeaking("idle");
    synth.speak(u);
    setSpeaking("playing");
  }
  function replay() { if (typeof window !== "undefined") window.speechSynthesis?.cancel(); setSpeaking("idle"); setTimeout(speak, 50); }

  const showVideo = !!customUrl && !videoFailed;
  return (
    <section className={`card-soft overflow-hidden ${className ?? ""}`}>
      <div className="p-5 pb-3">
        <p className="text-xs tracking-widest text-muted-foreground">{tr("DÉVELOPPEMENT FŒTAL")}</p>
        <h2 className="mt-1 text-lg">{tr("Une fenêtre sur bébé")} · {tr("Semaine")} {localize(week)}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {localize(getLang() === "en" ? `Size of ${englishSize(data.week)}` : `Taille d'${data.sizeComparison}`)}{localize(data.lengthCm ? ` · ~${data.lengthCm} cm` : "")}{localize(data.weightG ? ` · ~${data.weightG} g` : "")} {tr("· T")}{localize(data.trimester)}
        </p>
      </div>
      {showVideo ? (
        <video key={customUrl} src={customUrl} controls playsInline loop className="aspect-video w-full bg-muted object-contain" onError={() => { setVideoFailed(true); toast.error(tr("Vidéo indisponible : retour à l'animation.")); }} />
      ) : (
        <div className="relative">
          <canvas ref={canvas} width={640} height={360} className="aspect-video w-full" aria-label={localize(`Animation de bébé à la semaine ${week}`)} />
          {mode === "heart" && (
            <span className="absolute right-3 top-3 rounded-full bg-background/80 px-3 py-1 text-xs font-bold tabular-nums">
              {localize(bpm ? `♥ ${bpm} bpm` : tr("Cœur pas encore actif"))}
            </span>
          )}
        </div>
      )}
      <div className="space-y-3 p-5">
        <div className="flex flex-wrap gap-2">
          {MODES.map(([m, label]) => (
            <Button key={m} size="sm" variant={!showVideo && mode === m ? "default" : "soft"} onClick={() => { setMode(m); setCustomUrl(""); setVideoFailed(false); }}>{tr(label)}</Button>
          ))}
          <Button size="sm" variant={showVideo ? "default" : "ghost"} onClick={() => { setDraft(customUrl); setEditUrl(!editUrl); }}>{tr("URL personnalisée")}</Button>
          <Button size="sm" variant="outline" aria-label={localize(muted ? tr("Activer le son") : tr("Couper le son"))} onClick={() => setMuted(!muted)}>{muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}{localize(muted ? tr("Son coupé") : tr("Son actif"))}</Button>
        </div>
        {editUrl && (
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!draft.trim()) { setCustomUrl(""); setEditUrl(false); return; } try { const u = new URL(draft); if (!/^https?:$/.test(u.protocol)) throw new Error(); setVideoFailed(false); setCustomUrl(u.href); setEditUrl(false); } catch { toast.error(localize("Saisissez une URL vidéo valide (MP4/WebM)")); } }}>
            <Input type="url" aria-label={tr("URL de la vidéo")} placeholder={tr("https://…/video.mp4")} value={draft} onChange={(e) => setDraft(e.target.value)} />
            <Button type="submit">{tr("OK")}</Button>
          </form>
        )}
        <div className="rounded-2xl bg-muted p-4">
          <p className="text-sm font-bold">{tr("Écouter les détails de la semaine")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{localize(getLang() === "en" ? englishWeekScript(data) : data.audioScriptFr)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" onClick={speak}>{speaking === "playing" ? <Pause className="size-4" /> : <Play className="size-4" />}{localize(speaking === "playing" ? tr("Pause") : speaking === "paused" ? tr("Reprendre") : tr("Écouter"))}</Button>
            <Button size="sm" variant="outline" onClick={replay}><RotateCcw className="size-4" />{tr("Rejouer")}</Button>
          </div>
        </div>
        <WeekGrid value={week} onChange={setWeek} max={FETAL_WEEKS.length} current={currentWeek} />
      </div>
    </section>
  );
}
