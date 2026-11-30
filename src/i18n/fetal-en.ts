import type { FetalWeek } from "@/data/fetalDevelopmentWeeks";
import completeEnglish from "@/i18n/complete-en.json";
import { EN_SIZES } from "@/i18n/en";

export const englishSize = (week: number) => EN_SIZES[Math.min(42, Math.max(1, week)) - 1] ?? "";

const TRIMESTER_TIP: Record<1 | 2 | 3, string> = {
  1: "Organs are forming fast. Rest when you can, keep taking folic acid and your IVF medication as prescribed.",
  2: "Baby is growing and starting to hear your voice. Talk and sing to them, and keep moving gently.",
  3: "Baby is gaining weight and getting ready for birth. Rest, track kicks and keep your hospital bag ready.",
};

/** English weekly summary for the audio guide. */
export function englishWeekScript(w: FetalWeek): string {
  const parts = [`Week ${w.week}. Your baby is about the size of ${englishSize(w.week)}.`];
  if (w.lengthCm >= 1) parts.push(`About ${w.lengthCm} centimeters long${w.weightG >= 1 ? ` and ${w.weightG} grams` : ""}.`);
  if (w.heartRateBpm) parts.push(`The heart beats about ${w.heartRateBpm} times a minute.`);
  const scripts: Record<string, string> = completeEnglish;
  parts.push(scripts[w.audioScriptFr] ?? TRIMESTER_TIP[w.trimester]);
  return parts.join(" ");
}
