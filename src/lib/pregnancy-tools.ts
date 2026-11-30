import type { Row, Update } from "@/lib/db";
import { daysRemaining, gestationalWeek } from "@/lib/pregnancy";
import type { Lang } from "@/lib/i18n";

export const REMINDER_WINDOW_MS = 48 * 60 * 60 * 1000;
export function appointmentsWithin48Hours(rows: Row<"appointments">[], now: number) {
  return rows.filter(row => {
    const time = Date.parse(row.scheduled_at);
    return !row.is_completed && time >= now && time <= now + REMINDER_WINDOW_MS;
  }).sort((a, b) => Date.parse(a.scheduled_at) - Date.parse(b.scheduled_at));
}

export function measurementPatch(weight: string, systolic: string, diastolic: string): Update<"pregnancy_logs"> {
  const patch: Update<"pregnancy_logs"> = {};
  if (weight.trim()) {
    const value = Number(weight.replace(",", "."));
    if (!Number.isFinite(value) || value <= 0 || value > 500) throw new Error("weight");
    patch.weight_kg = value;
  }
  if (systolic || diastolic) {
    const sys = Number(systolic), dia = Number(diastolic);
    if (!/^\d{2,3}$/.test(systolic) || !/^\d{2,3}$/.test(diastolic) || sys <= dia || sys > 300 || dia > 200) throw new Error("pressure");
    patch.blood_pressure = `${sys}/${dia}`;
  }
  if (!Object.keys(patch).length) throw new Error("empty");
  return patch;
}

export function pressureValues(raw: string): { systolic: number; diastolic: number } | null {
  const match = raw.match(/^(\d{2,3})\s*\/\s*(\d{2,3})$/);
  if (!match) return null;
  return { systolic: Number(match[1]), diastolic: Number(match[2]) };
}

export interface ReminderPreferences { appointments: boolean; weekly: boolean; refill: boolean; browser: boolean; tourSeen: boolean }
export const DEFAULT_REMINDERS: ReminderPreferences = { appointments: true, weekly: false, refill: false, browser: false, tourSeen: false };
export const reminderKey = (userId: string) => `mb_tools_preferences_v1:${userId}`;
export const deliveredKey = (userId: string, ownerId: string) => `mb_tools_alerts_v1:${userId}:${ownerId}`;
export function readReminderPreferences(userId: string): ReminderPreferences {
  try {
    const parsed = JSON.parse(localStorage.getItem(reminderKey(userId)) ?? "{}") as Record<string, unknown>;
    return Object.fromEntries(Object.entries(DEFAULT_REMINDERS).map(([key, value]) => [key, typeof parsed[key] === "boolean" ? parsed[key] : value])) as unknown as ReminderPreferences;
  } catch { return { ...DEFAULT_REMINDERS }; }
}
export function writeReminderPreferences(userId: string, value: ReminderPreferences) {
  localStorage.setItem(reminderKey(userId), JSON.stringify(value));
  window.dispatchEvent(new Event("mb-tools-preferences-changed"));
}

export interface ToolReminder { id: string; title: string; body: string; path: "/agenda" | "/week" | "/pregnant" }
export function toolReminders({ appointments, transfer, embryoAge, due, refill, preferences, lang, now }: {
  appointments: Row<"appointments">[]; transfer: Date; embryoAge: number; due: Date;
  refill: Pick<Row<"ivf_state">, "refill_enabled" | "refill_date" | "refill_note"> | null;
  preferences: ReminderPreferences; lang: Lang; now: number;
}): ToolReminder[] {
  const t = (fr: string, en: string) => lang === "fr" ? fr : en;
  const result: ToolReminder[] = [];
  if (preferences.appointments) for (const row of appointmentsWithin48Hours(appointments, now)) {
    result.push({ id: `appointment:${row.id}:${row.scheduled_at}`, title: t("Rendez-vous dans les 48 heures", "Appointment within 48 hours"), body: row.title, path: "/agenda" });
  }
  const today = new Date(now), week = gestationalWeek(transfer, embryoAge, today);
  if (preferences.weekly && today >= transfer && today <= due) result.push({ id: `week:${transfer.toISOString()}:${week}`, title: t(`Votre semaine ${week}`, `Your week ${week}`), body: t(`${daysRemaining(due, today)} jours avant la rencontre`, `${daysRemaining(due, today)} days until baby`), path: "/week" });
  // Old IVF dates may be free-text; only calendar-validated ISO dates trigger alerts.
  if (preferences.refill && refill?.refill_enabled && /^\d{4}-\d{2}-\d{2}$/.test(refill.refill_date)) {
    const date = new Date(`${refill.refill_date}T12:00:00`);
    const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    if (day === refill.refill_date && date.getTime() <= now + REMINDER_WINDOW_MS) result.push({ id: `refill:${refill.refill_date}`, title: t("Renouvellement à prévoir", "Refill due"), body: refill.refill_note || t("Vérifiez votre ordonnance avec la pharmacie.", "Check your prescription with the pharmacy."), path: "/pregnant" });
  }
  return result;
}