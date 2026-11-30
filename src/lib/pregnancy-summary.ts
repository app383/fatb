import type { Row } from "@/lib/db";
import type { Lang } from "@/lib/i18n";
import { PHASES } from "@/components/ivf/protocol";

export interface PregnancySummary {
  name: string; partner: string; week: number; due: string; transfer: string; days: number;
  appointments: Row<"appointments">[]; contacts: Row<"medical_contacts">[];
  logs: Row<"pregnancy_logs">[]; checklist: Row<"checklist_items">[];
  ivf: Row<"ivf_state"> | null; generatedAt: string;
}
export function pregnancySummaryLines(data: PregnancySummary, lang: Lang): string[] {
  const t = (fr: string, en: string) => lang === "fr" ? fr : en;
  const missing = t("Non renseigné", "Not recorded");
  const sorted = [...data.logs].sort((a, b) => b.logged_at.localeCompare(a.logged_at));
  const weight = sorted.find(row => row.weight_kg > 0), bp = sorted.find(row => row.blood_pressure);
  const bag = data.checklist.filter(row => /bag|valise|hospital|matern|BAG_/i.test(row.category));
  const phase = PHASES.find(row => row.number === data.ivf?.active_phase_number);
  return [
    t("Maman & Bébé - Synthèse de grossesse", "Maman & Bébé - Pregnancy summary"),
    `${t("Préparée le", "Prepared")}: ${data.generatedAt}`,
    `${data.name} & ${data.partner} | ${t("Semaine", "Week")} ${data.week}`,
    `${t("Terme", "Due date")}: ${data.due} | ${data.days} ${t("jours restants", "days remaining")}`,
    `${t("Transfert FIV", "IVF transfer")}: ${data.transfer}`,
    "", t("SUIVI SANTÉ", "HEALTH LOG"),
    `${t("Dernier poids", "Latest weight")}: ${weight ? `${weight.weight_kg} kg (${weight.entry_date})` : missing}`,
    `${t("Dernière tension", "Latest blood pressure")}: ${bp ? `${bp.blood_pressure} mmHg (${bp.entry_date})` : missing}`,
    `${t("Symptômes notés", "Recorded symptoms")}: ${sorted.find(row => row.symptoms)?.symptoms || missing}`,
    "", t("PROTOCOLE FIV ENREGISTRÉ (À CONFIRMER AVEC LA CLINIQUE)", "SAVED IVF PROTOCOL (CONFIRM WITH CLINIC)"),
    phase ? `${t("Phase", "Phase")} ${phase.number}: ${phase.medication.medicationName} - ${phase.medication.dosage}` : missing,
    `${t("Renouvellement", "Refill")}: ${data.ivf?.refill_enabled ? `${data.ivf.refill_date} - ${data.ivf.refill_note}` : missing}`,
    "", t("RENDEZ-VOUS À VENIR", "UPCOMING APPOINTMENTS"),
    ...data.appointments.filter(row => !row.is_completed && Date.parse(row.scheduled_at) >= Date.parse(data.generatedAt)).sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at)).map(row => `${row.scheduled_at.replace("T", " ").slice(0, 16)} - ${row.title} - ${row.doctor_name} - ${row.location}`),
    "", t("VALISE MATERNITÉ", "HOSPITAL BAG"),
    `${bag.filter(row => row.is_checked).length}/${bag.length} ${t("éléments prêts", "items ready")}`,
    ...bag.filter(row => !row.is_checked).map(row => `- ${row.title}`),
    "", t("CONTACTS SANTÉ", "HEALTH CONTACTS"),
    ...data.contacts.map(row => `${row.name} - ${row.clinic} - ${row.phone || row.secondary_phone || missing}`),
    "", t("Notes de consultation", "Visit notes"), "_________________________________________________", "_________________________________________________",
    t("Document personnel confidentiel. Vérifiez dates et traitements avec votre équipe médicale. Ce document n'est pas une prescription.", "Private personal document. Confirm dates and treatments with your medical team. This is not a prescription."),
  ];
}
export async function exportPregnancySummary(data: PregnancySummary, lang: Lang) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  doc.setFontSize(11);
  let y = 20;
  for (const raw of pregnancySummaryLines(data, lang)) {
    const clean = raw.replace(/[’]/g, "'").replace(/[–—]/g, "-").replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
    const wrapped = doc.splitTextToSize(clean, 174) as string[];
    for (const line of wrapped) {
      if (y > 275) { doc.addPage(); y = 20; }
      doc.text(line, 18, y); y += 5;
    }
    y += 2;
  }
  doc.save(`pregnancy-summary-${lang}.pdf`);
}