import { speechLang } from "@/lib/i18n";
// Notebook categories and browser speech/recording helpers (client-only, SSR-safe).
export const NOTE_CATEGORIES = [
  { id: "questions", label: "Questions Médecin", emoji: "❓" },
  { id: "symptomes", label: "Symptômes & Ressenti", emoji: "🌡️" },
  { id: "prenoms", label: "Idées Prénoms", emoji: "✨" },
  { id: "valise", label: "Liste Valise / Achats", emoji: "🧳" },
  { id: "souvenirs", label: "Souvenirs & Lettres Bébé", emoji: "💌" },
  { id: "memos", label: "Mémos Vocaux", emoji: "🎙️" },
] as const;
export type NoteCategory = (typeof NOTE_CATEGORIES)[number]["id"];

type SR = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
export function createRecognizer(): SR | null {
  if (typeof window === "undefined") return null;
  const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  const C = W.SpeechRecognition ?? W.webkitSpeechRecognition;
  if (!C) return null;
  const r = new C();
  r.lang = speechLang();
  r.continuous = true;
  r.interimResults = true;
  return r;
}
export function pickAudioMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
}
export const fmtDuration = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
