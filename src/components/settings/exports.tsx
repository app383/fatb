import { useLang, localize, tr, appLocale } from "@/lib/i18n";
import { useState } from "react";
import { jsPDF } from "jspdf";
import { supabase } from "@/integrations/supabase/client";
import { usePregnancy } from "@/hooks/use-profile";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
const tables = ["profiles", "pregnancy_logs", "kick_sessions", "baby_logs", "journal_entries", "appointments", "checklist_items", "medical_contacts", "expenses", "wallet_documents", "glycemia_records", "contractions", "baby_names", "couple_notes", "ivf_state"] as const;
type RecordData = Record<string, unknown>;
async function fetchArchive() {
 const archive: Record<string, RecordData[]> = {};
 for (const table of tables) {
   const records: RecordData[] = [];
   for (let offset = 0; ; offset += 500) {
     const result = await supabase.from(table).select("*").order(table === "profiles" || table === "ivf_state" ? "user_id" : "id").range(offset, offset + 499);
     if (result.error) throw result.error;
     const batch = result.data as unknown as RecordData[];
     records.push(...batch);
     if (batch.length < 500) break;
   }
   archive[table] = records;
 }
 return archive;
}
function download(blob: Blob, name: string) {
 const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
const value = (row: RecordData, key: string) => String(row[key] ?? "—");
export function ExportData() {
  useLang();
 const p = usePregnancy(); const [busy, setBusy] = useState(false); const [pdf, setPdf] = useState<File | null>(null);
 async function run(kind: "text" | "pdf") {
   setBusy(true);
   try {
     const archive = await fetchArchive();
     if (kind === "text") {
       const text = `Maman & Bébé — Archive complète\nExporté le ${new Date().toLocaleString(appLocale())}\nSemaine ${p.week}\n\n` + tables.map(table => `=== ${table} ===\n${JSON.stringify(archive[table], null, 2)}`).join("\n\n");
       download(new Blob([text], { type: "text/plain;charset=utf-8" }), `Maman_Bebe_Complete_Archive_Week_${p.week}.txt`);
     } else {
       const doc = new jsPDF(); let y = 20;
       function line(text: string, heading = false) {
         doc.setFont("helvetica", heading ? "bold" : "normal"); doc.setFontSize(heading ? 13 : 10);
         const lines = doc.splitTextToSize(tr(text), 175) as string[];
         for (const part of lines) { if (y > 272) { doc.addPage(); y = 20; } doc.text(part, 18, y); y += heading ? 8 : 6; }
         y += 3;
       }
       line("Maman & Bébé — Rapport de Grossesse", true);
       line(`Exporté le ${new Date().toLocaleString(appLocale())}`);
       line("1. Informations des Parents & Terme", true);
       line(`Maman : ${p.momName} | Papa : ${p.dadName}`);
       line(`Âge gestationnel : Semaine ${p.week} / 40 (${p.isTwin ? "Grossesse gémellaire" : "Bébé unique"})`);
       line(`Date prévue d'accouchement (DPA) : ${p.due.toLocaleDateString(appLocale(), { day: "2-digit", month: "long", year: "numeric" })}`);
       line(`Compte Cloud : ${p.profile?.email ?? ""}`);
       line("2. Résumé des Données Enregistrées", true);
       line(`Journaux quotidiens santé : ${archive["pregnancy_logs"]?.length ?? 0} entrée(s)`);
       line(`Séances de coups de bébé : ${archive["kick_sessions"]?.length ?? 0} séance(s)`);
       line(`Rendez-vous prénataux : ${archive["appointments"]?.length ?? 0} rendez-vous`);
       line(`Soins nouveau-né (tétées / sommeil / couches) : ${archive["baby_logs"]?.length ?? 0} entrée(s)`);
       const total = (archive["expenses"] ?? []).reduce((sum, row) => sum + Number(row["amount"] ?? 0), 0);
       line(`Total dépenses suivies : $${total.toFixed(2)}`);
       line("3. Rendez-vous Prénataux", true);
       const appointments = [...(archive["appointments"] ?? [])].sort((a, b) => value(b, "scheduled_at").localeCompare(value(a, "scheduled_at"))).slice(0, 12);
       if (!appointments.length) line("Aucun rendez-vous enregistré.");
       for (const a of appointments) { line(`${value(a, "title")} (${a["is_completed"] ? "Effectué" : "À venir"})`); line(`${new Date(value(a, "scheduled_at")).toLocaleDateString(appLocale())} | ${value(a, "doctor_name")} | ${value(a, "location")}`); }
       const logs = [...(archive["pregnancy_logs"] ?? [])].sort((a, b) => value(b, "logged_at").localeCompare(value(a, "logged_at"))).slice(0, 10);
       if (logs.length) { line("4. Derniers Relevés Santé", true); for (const log of logs) line(`${value(log, "entry_date")} : Poids ${value(log, "weight_kg")} kg | Eau ${value(log, "water_glasses")} v. | Humeur : ${value(log, "mood")}`); }
       for (let i = 1; i <= doc.getNumberOfPages(); i++) { doc.setPage(i); doc.setFontSize(8); doc.text(`Maman & Bébé — Rapport de suivi familial | Page ${i}`, 18, 287); }
       const file = new File([doc.output("blob")], `MamanBebe_Rapport_S${p.week}_${Date.now()}.pdf`, { type: "application/pdf" }); setPdf(file); download(file, file.name);
     }
     toast.success(localize("Export généré"));
   } catch (e) { toast.error(localize("Export impossible"), { description: localize(e instanceof Error ? e.message : "Veuillez réessayer.") }); } finally { setBusy(false); }
 }
 return <div className="flex flex-wrap gap-3"><Button variant="soft" disabled={busy} onClick={() => void run("text")}>{localize(busy ? "Préparation…" : "Exporter l’archive complète")}</Button><Button disabled={busy} onClick={() => void run("pdf")}>{tr("Exporter PDF")}</Button>{localize(pdf && typeof navigator !== "undefined" && typeof navigator.canShare === "function" && navigator.canShare({ files: [pdf] }) && <Button variant="outline" onClick={async () => { try { await navigator.share({ files: [pdf], title: "Maman & Bébé — Rapport de Grossesse PDF" }); } catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) toast.error(localize("Partage impossible")); } }}>{tr("Partager le PDF")}</Button>)}</div>;
}
