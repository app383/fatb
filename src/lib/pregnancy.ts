import { appLocale } from "@/lib/i18n";
// Pregnancy timeline engine, ported from PregnancyViewModel.kt / FirestoreMappers.kt.
// All day math is done at local noon to avoid DST off-by-one errors.

export const DAY_MS = 86_400_000;
export const DEFAULT_TRANSFER_DATE = "2026-11-18";
export const DEFAULT_EMBRYO_AGE = 5;

export function parseLocalDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0);
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function noon(date: Date): Date {
  const n = new Date(date);
  n.setHours(12, 0, 0, 0);
  return n;
}

export function daysBetween(from: Date, to: Date): number {
  return Math.round((noon(to).getTime() - noon(from).getTime()) / DAY_MS);
}

export function clampEmbryoAge(age: number): number {
  return Math.min(7, Math.max(1, Math.round(age)));
}

/** Due date = transfer + (266 - embryo age) days (280 days from LMP, transfer at day 14 + embryo age). */
export function dueDateFromTransfer(transfer: Date, embryoAgeDays: number): Date {
  return new Date(noon(transfer).getTime() + (266 - clampEmbryoAge(embryoAgeDays)) * DAY_MS);
}

/** Inverse: infer the transfer date from a manually chosen due date. */
export function transferFromDueDate(due: Date, embryoAgeDays: number): Date {
  return new Date(noon(due).getTime() - (266 - clampEmbryoAge(embryoAgeDays)) * DAY_MS);
}

export function gestationalDaysElapsed(transfer: Date, embryoAgeDays: number, today = new Date()): number {
  return daysBetween(transfer, today) + 14 + clampEmbryoAge(embryoAgeDays);
}

export function gestationalWeek(transfer: Date, embryoAgeDays: number, today = new Date()): number {
  const days = Math.max(0, gestationalDaysElapsed(transfer, embryoAgeDays, today));
  return Math.min(42, Math.max(1, Math.floor(days / 7) + 1));
}

export function gestationalAgeLabel(transfer: Date, today = new Date()): string {
  const since = daysBetween(transfer, today);
  if (since < 0) return `Transfert dans ${-since} j`;
  return `Jour ${since + 1}`;
}

export function daysRemaining(due: Date, today = new Date()): number {
  return Math.max(0, daysBetween(today, due));
}

export function trimesterForWeek(week: number): 1 | 2 | 3 {
  if (week <= 13) return 1;
  if (week <= 27) return 2;
  return 3;
}

export interface UpcomingMilestone {
  id: string;
  title: string;
  subtitle: string;
  targetDay: number;
  date: Date;
  daysRemaining: number;
  emoji: string;
}

export function upcomingMilestones(due: Date, embryoAge: number, today = new Date(), count = 3): UpcomingMilestone[] {
  const lmp = new Date(noon(due).getTime() - 280 * DAY_MS);
  const currentDay = daysBetween(lmp, today);
  const e = clampEmbryoAge(embryoAge);
  const catalog: [string, string, string, number, string][] = [
    ["ms_transfer", `Transfert d'Embryon Congelé (TEC J${e})`, "Blastocyste euploïde masculin (18 nov.)", 14 + e, "🎯"],
    ["ms_j2_blood", "20 nov. (J2 post-TEC) : Prise de sang de contrôle post-transfert", "Suivi hormonal précoce", 14 + e + 2, "🩸"],
    ["ms_implant", "Nidation complète", "L'embryon s'ancre dans l'endomètre", 22, "🌱"],
    ["ms_bhcg", "Prise de sang Bêta-hCG", "Confirmation hormonale officielle", 28, "🩸"],
    ["ms_sac", "Première écho précoce (sac)", "Localisation et vésicule vitelline", 36, "🩺"],
    ["ms_heart", "Premiers battements du cœur !", "Activité cardiaque visible à l'écho", 45, "💓"],
    ["ms_fetus", "Stade fœtal atteint", "Développement des membres et organes", 70, "👶"],
    ["ms_t1", "Échographie T1 & Clarté Nucale", "Dépistage officiel 1er trimestre", 84, "🏥"],
    ["ms_t2_start", "Début du 2e Trimestre", "Regain d'énergie & fin des nausées", 105, "✨"],
    ["ms_kicks", "Premiers mouvements ressentis", "Petites bulles dans le bas-ventre", 126, "🦋"],
    ["ms_t2_morpho", "Échographie Morphologique T2", "Bilan complet de croissance & sexe", 154, "🩻"],
    ["ms_viability", "Seuil de viabilité & Test HGPO", "Bébé réagit à votre voix !", 168, "🎶"],
    ["ms_t3_start", "Début du 3e Trimestre", "Dernière ligne droite avant bébé", 196, "🛏️"],
    ["ms_t3_echo", "Échographie de Croissance T3", "Présentation et estimation de poids", 224, "📏"],
    ["ms_bag", "Valise de Maternité prête", "Dossier médical et affaires bouclées", 245, "🧳"],
    ["ms_term", "Bébé considéré à terme !", "Prêt pour le grand jour à tout moment", 259, "🎉"],
    ["ms_dpa", "Date Prévue d'Accouchement (DPA)", "Terme théorique à 40 SA", 280, "🤱"],
  ];
  return catalog
    .filter(([, , , day]) => day > currentDay)
    .slice(0, count)
    .map(([id, title, subtitle, day, emoji]) => {
      const date = new Date(lmp.getTime() + day * DAY_MS);
      return { id, title, subtitle, targetDay: day, date, daysRemaining: Math.max(0, daysBetween(today, date)), emoji };
    });
}

const frDate = () => new Intl.DateTimeFormat(appLocale(), { day: "2-digit", month: "short", year: "numeric" });
const frDateLong = () => new Intl.DateTimeFormat(appLocale(), { day: "numeric", month: "long", year: "numeric" });
const frTime = () => new Intl.DateTimeFormat(appLocale(), { hour: "2-digit", minute: "2-digit" });
const frDateTime = () => new Intl.DateTimeFormat(appLocale(), { weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export const formatDate = (d: Date | string) => frDate().format(typeof d === "string" ? (d.length === 10 ? parseLocalDate(d) : new Date(d)) : d);
export const formatDateLong = (d: Date | string) => frDateLong().format(typeof d === "string" ? (d.length === 10 ? parseLocalDate(d) : new Date(d)) : d);
export const formatTime = (d: Date | string) => frTime().format(typeof d === "string" ? new Date(d) : d);
export const formatDateTime = (d: Date | string) => frDateTime().format(typeof d === "string" ? new Date(d) : d);

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
