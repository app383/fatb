import { tr } from "@/lib/i18n";
import { jsPDF } from "jspdf";
import type { Row } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/pregnancy";
import { deliverPdf, pdfLines } from "@/components/glycemia/glycemiaPdf";
export async function exportCareDirectoryPdf(contacts: Row<"medical_contacts">[], appointments: Row<"appointments">[], week: number, due: Date, share = false) {
 const doc = new jsPDF(); doc.setFontSize(16); doc.text(tr("Carnet de suivi — Maman & Bébé"), 18, 18);
 pdfLines(doc, [`Semaine ${week} | DPA : ${formatDate(due)}`, "RENDEZ-VOUS", ...appointments.map(a => `${a.title} — ${formatDateTime(a.scheduled_at)}\n${a.doctor_name || ""} | ${a.location || ""} | ${a.is_completed ? "Terminé" : "À venir"}\n${a.notes || ""}`), "ANNUAIRE DE SOINS", ...(contacts.length ? contacts.map(c => `${c.type} : ${c.name}\n${c.phone || ""} | ${c.address || ""}\n${c.notes || ""}`) : ["Aucun contact enregistré."])]);
 await deliverPdf(doc, "carnet-de-suivi.pdf", share);
}
