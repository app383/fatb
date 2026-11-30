import { appLocale, tr } from "@/lib/i18n";
import { jsPDF } from "jspdf";
import type { Row } from "@/lib/db";

export const CONTACT_TYPES = [
  ["GYNECO", "Gynécologue / Obstétricien"],
  ["PEDIATRE", "Pédiatre / Bébé"],
  ["DOCTOR", "Médecin"],
  ["PHARMACY", "Pharmacie"],
  ["CLINIC", "Clinique"],
  ["HOSPITAL", "Hôpital"],
  ["OTHER", "Autre / Urgences"],
] as const;

export function contactLabel(type: string) {
  return CONTACT_TYPES.find(([value]) => value === type)?.[1] ?? type;
}

export function appointmentDate(value: string) {
  return new Intl.DateTimeFormat(appLocale(), {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(value));
}

export function directoryPdf(
  appointments: Row<"appointments">[],
  contacts: Row<"medical_contacts">[],
  week: number,
  due: Date,
) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = 40;
  let y = margin;

  // Use jsPDF's neutral default ink; no palette-specific hardcoded colors.
  function line(text: string, bold = false, size = 10) {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(tr(text), width - margin * 2) as string[];
    for (const part of lines) {
      if (y > height - 60) {
        doc.addPage();
        y = margin;
      }
      doc.text(part, margin, y);
      y += size + 5;
    }
  }

  function section(title: string) {
    y += 12;
    line(title, true, 12);
    y += 5;
  }

  line("MAMAN & BÉBÉ", true, 18);
  line("ANNUAIRE MÉDICAL & SOINS", true, 14);
  line("Contacts médicaux, suivi clinique et rendez-vous prénataux");
  y += 10;
  line(`Âge gestationnel : Semaine ${week} sur 40`, true);
  line(`Date d'accouchement prévue : ${due.toLocaleDateString(appLocale(), { dateStyle: "long" })}`);
  line(`Généré le : ${new Date().toLocaleString(appLocale())}`);

  section("1. ANNUAIRE MÉDICAL & CONTACTS DE SOINS");
  if (!contacts.length) line("Aucun contact enregistré. Ajoutez vos praticiens, maternité et pharmacie dans Maman & Bébé.");
  for (const contact of contacts) {
    line(`${contactLabel(contact.type)} — ${contact.name}`, true);
    if (contact.phone) line(`Tél. : ${contact.phone}`);
    if (contact.address) line(`Adresse : ${contact.address}`);
    if (contact.notes) line(`Notes : ${contact.notes}`);
    y += 7;
  }

  section("2. SUIVI PRÉNATAL & RENDEZ-VOUS PROGRAMMÉS");
  if (!appointments.length) line("Aucun rendez-vous clinique enregistré.");
  for (const appointment of appointments) {
    line(appointment.title, true);
    line(appointment.is_completed ? "Effectué" : "À venir");
    line(`Date : ${appointmentDate(appointment.scheduled_at)}`);
    line(`Semaine suggérée : ${appointment.week_suggested}`);
    if (appointment.doctor_name) line(`Médecin : ${appointment.doctor_name}`);
    if (appointment.location) line(`Lieu : ${appointment.location}`);
    if (appointment.notes) line(`Notes : ${appointment.notes}`);
    y += 7;
  }

  section("3. NOTES DE CONSULTATION & OBSERVATIONS MÉDICALES");
  line("Observations manuscrites, tension artérielle, hauteur utérine, remarques d'échographie");
  for (let index = 0; index < 7; index++) {
    line("____________________________________________________________");
    y += 9;
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(tr("Maman & Bébé — Résumé médical prénatal confidentiel"), margin, height - 25);
    doc.text(`${page} / ${pages}`, width - margin, height - 25, { align: "right" });
  }
  return doc;
}
