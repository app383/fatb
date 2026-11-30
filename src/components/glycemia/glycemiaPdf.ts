import { tr } from "@/lib/i18n";
import { jsPDF } from "jspdf";
import type { Row } from "@/lib/db";
import { formatDate } from "@/lib/pregnancy";

export async function deliverPdf(doc: jsPDF, filename: string, share = false) {
  const file = new File([doc.output("blob")], filename, { type: "application/pdf" });
  if (share && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); } catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) throw error; }
  } else doc.save(filename);
}
export function pdfLines(doc: jsPDF, lines: string[], start = 25) {
  let y = start;
  doc.setFontSize(10);
  for (const line of lines) {
    const wrapped = doc.splitTextToSize(tr(line), 174) as string[];
    for (const text of wrapped) {
      if (y > 275) { doc.addPage(); y = 20; }
      doc.text(text, 18, y); y += 6;
    }
    y += 3;
  }
}
export async function exportGlycemiaPdf(records: Row<"glycemia_records">[], momName: string, dadName: string, week: number, share = false) {
  const doc = new jsPDF();
  doc.setFontSize(15); doc.text(tr("MAMAN & BÉBÉ — CARNET DE MATERNITÉ"), 18, 18);
  pdfLines(doc, ["Autosurveillance glycémique du diabète gestationnel", `Patiente : ${momName} | Accompagnant : ${dadName} | Semaine ${week}`, "Date | Moment | Glycémie (mg/dL) | Objectif | Observation", ...records.map(r => `${formatDate(r.entry_date)} | ${r.period} | ${r.glucose_mg_dl} | <= ${r.target_max_mg_dl} | ${r.glucose_mg_dl <= r.target_max_mg_dl ? "Conforme" : "Au-dessus de la cible"}\n${r.notes || ""}`), "Présentez ce carnet à votre équipe soignante. Les cibles sont à individualiser avec votre médecin."]);
  await deliverPdf(doc, "carnet-glycemie.pdf", share);
}
