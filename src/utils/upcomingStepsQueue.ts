// "Prochaines 4 Étapes": merge built-in milestones with user appointments into one live queue.
import { tr } from "@/lib/i18n";

export type StepCategory = "fiv" | "sang" | "echo" | "procedure" | "rdv" | "traitement";
export const STEP_CATEGORIES: { id: StepCategory; label: string; icon: string }[] = [
  { id: "fiv", label: "Étape FIV / Grossesse", icon: "🌱" },
  { id: "sang", label: "Prise de sang", icon: "🩸" },
  { id: "echo", label: "Échographie", icon: "🩺" },
  { id: "procedure", label: "Procédure / Hôpital", icon: "🏥" },
  { id: "rdv", label: "Rendez-vous médecin", icon: "👩‍⚕️" },
  { id: "traitement", label: "Traitement", icon: "💊" },
];
export const stepIcon = (c: string) => STEP_CATEGORIES.find((x) => x.id === c)?.icon ?? "👩‍⚕️";

export interface QueueStep { id: string; title: string; subtitle: string; at: number; icon: string; source: "milestone" | "appointment" }
export const QUEUE_SIZE = 4;
export const DONE_KEY = "lovable_upcoming_steps_v1";

/** Milestone dates are days; they're placed at 09:00 local time. */
export function atNineAm(d: Date): number {
  const x = new Date(d);
  x.setHours(9, 0, 0, 0);
  return x.getTime();
}

export function buildQueue(steps: QueueStep[], doneIds: ReadonlySet<string>, now: number): QueueStep[] {
  return steps
    .filter((s) => s.at > now && !doneIds.has(s.id))
    .sort((a, b) => a.at - b.at)
    .slice(0, QUEUE_SIZE);
}

export function countdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

/** Compact remaining-time badge for the slim queue rows: "Dans 10 j" / "In 10 d". */
export function remainingBadge(c: { days: number; hours: number; minutes: number }) {
  if (c.days >= 1) return tr(`Dans ${c.days} j`, `In ${c.days} d`);
  if (c.hours >= 1) return tr(`Dans ${c.hours} h`, `In ${c.hours} h`);
  return tr(`Dans ${c.minutes} min`, `In ${c.minutes} min`);
}
