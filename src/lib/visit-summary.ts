import type { Row } from "@/lib/db";
import type { Lang } from "@/lib/i18n";

export type VisitRange = 14 | 30 | "all";
type Log = Row<"pregnancy_logs">;

export function filterLogsByRange(logs: Log[], range: VisitRange, today: string): Log[] {
  const sorted = [...logs].sort((a, b) => a.entry_date.localeCompare(b.entry_date));
  if (range === "all") return sorted;
  const start = new Date(`${today}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - (range - 1));
  const from = start.toISOString().slice(0, 10);
  return sorted.filter((l) => l.entry_date >= from && l.entry_date <= today);
}

export interface VisitSummaryData { name: string; partner: string; week: number; due: string; today: string; range: VisitRange; logs: Log[] }

export function visitStats(logs: Log[]) {
  const weights = logs.filter((l) => l.weight_kg > 0);
  const first = weights[0], last = weights[weights.length - 1];
  const water = logs.length ? logs.reduce((s, l) => s + (l.water_glasses || 0), 0) / logs.length : 0;
  const counts = new Map<string, number>();
  for (const l of logs) for (const s of l.symptoms.split(",").map((x) => x.trim()).filter(Boolean)) counts.set(s, (counts.get(s) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, n]) => `${s} (${n})`);
  return {
    latestBp: [...logs].reverse().find((l) => l.blood_pressure)?.blood_pressure ?? "",
    latestWeight: last?.weight_kg ?? 0,
    weightChange: first && last ? Math.round((last.weight_kg - first.weight_kg) * 10) / 10 : 0,
    avgWater: Math.round(water * 10) / 10,
    topSymptoms: top,
  };
}

export async function exportVisitSummary(d: VisitSummaryData, lang: Lang) {
  const t = (fr: string, en: string) => (lang === "fr" ? fr : en);
  const clean = (s: string) => s.replace(/[’]/g, "'").replace(/[–—]/g, "-").replace(/[^\x20-\x7E\xA0-\xFF]/g, "").trim();
  const logs = filterLogsByRange(d.logs, d.range, d.today);
  const st = visitStats(logs);
  const none = t("Non renseigné", "Not recorded");
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  let y = 18;
  const line = (txt: string, size = 10, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size);
    for (const l of doc.splitTextToSize(clean(txt), 174) as string[]) { if (y > 280) { doc.addPage(); y = 18; } doc.text(l, 18, y); y += size * 0.5; }
    y += 1.5;
  };
  line(t("Maman & Bébé - Synthèse pour la consultation", "Maman & Bébé - Visit summary"), 15, true);
  line(`${d.name} & ${d.partner} | ${t("Semaine", "Week")} ${d.week} | ${t("Terme", "Due")}: ${d.due}`);
  const period = d.range === "all" ? t("Toutes les entrées", "All entries") : t(`${d.range} derniers jours`, `Last ${d.range} days`);
  line(`${t("Rapport du", "Report date")}: ${d.today} | ${t("Période", "Period")}: ${period} | ${logs.length} ${t("entrées", "entries")}`);
  y += 2; line(t("APERÇU", "OVERVIEW"), 11, true);
  line(`${t("Dernière tension", "Latest blood pressure")}: ${st.latestBp ? `${st.latestBp} mmHg` : none}`);
  line(`${t("Dernier poids", "Latest weight")}: ${st.latestWeight ? `${st.latestWeight} kg (${st.weightChange >= 0 ? "+" : ""}${st.weightChange} kg)` : none}`);
  line(`${t("Hydratation moyenne", "Average hydration")}: ${st.avgWater} ${t("verres/jour", "glasses/day")}`);
  line(`${t("Symptômes fréquents", "Frequent symptoms")}: ${st.topSymptoms.join(", ") || none}`);
  y += 2; line(t("DÉTAIL PAR JOUR", "DAILY DETAILS"), 11, true);
  if (!logs.length) line(none);
  for (const l of [...logs].reverse()) {
    line(`${l.entry_date}  |  ${t("TA", "BP")}: ${l.blood_pressure || "-"}  |  ${t("Poids", "Weight")}: ${l.weight_kg > 0 ? `${l.weight_kg} kg` : "-"}  |  ${t("Eau", "Water")}: ${l.water_glasses}  |  ${t("Humeur", "Mood")}: ${l.mood || "-"}`, 9, true);
    if (l.symptoms) line(`${t("Symptômes", "Symptoms")}: ${l.symptoms}`, 9);
    if (l.notes) line(`${t("Notes", "Notes")}: ${l.notes}`, 9);
  }
  y += 3; line(t("OBSERVATIONS DU MÉDECIN / SAGE-FEMME", "DOCTOR / MIDWIFE NOTES"), 11, true);
  for (let i = 0; i < 6; i++) { if (y > 280) { doc.addPage(); y = 18; } doc.line(18, y + 4, 192, y + 4); y += 9; }
  y += 2; line(t("Document personnel confidentiel, généré sur l'appareil. Ce n'est pas un avis médical.", "Private personal document generated on-device. Not medical advice."), 8);
  doc.save(`visit-summary-${d.today}.pdf`);
}
