import { useLang, localize, tr } from "@/lib/i18n";
import { useState } from "react";
import { Download, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRows, useInsertRow, useDeleteRow } from "@/lib/db";
import { usePregnancy } from "@/hooks/use-profile";
import { formatDate, toIsoDate } from "@/lib/pregnancy";
import { exportGlycemiaPdf } from "./glycemiaPdf";
const periods = ["À jeun (matin)", "Post-Petit-Déjeuner", "Avant Déjeuner", "Post-Déjeuner", "Avant Dîner", "Post-Dîner", "Au Coucher"];
export function GlycemiaTrackerDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  useLang();
 const { data: records = [], isLoading, isError } = useRows("glycemia_records", { orderBy: "logged_at" });
 const insert = useInsertRow("glycemia_records", "Relevé enregistré"); const remove = useDeleteRow("glycemia_records");
 const { momName, dadName, week } = usePregnancy();
 const [value, setValue] = useState(""); const [period, setPeriod] = useState(periods[0]!); const [notes, setNotes] = useState(""); const [date, setDate] = useState(toIsoDate(new Date()));
 const exportPdf = async (share: boolean) => { try { await exportGlycemiaPdf(records, momName, dadName, week, share); } catch { toast.error(localize("Échec de la génération du PDF")); } };
 return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{tr("Suivi de glycémie")}</DialogTitle><DialogDescription>{tr("Autosurveillance du diabète gestationnel")}</DialogDescription></DialogHeader>
 <div className="flex flex-wrap gap-2"><Button variant="soft" onClick={() => void exportPdf(false)}><Download className="size-4"/>{tr("Exporter PDF")}</Button><Button variant="outline" onClick={() => void exportPdf(true)}><Share2 className="size-4"/>{tr("Partager")}</Button></div>
 <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">{tr("Repères : à jeun ≤ 95 mg/dL ; 2 h après un repas ≤ 120 mg/dL. Suivez les objectifs de votre équipe soignante.")}</p>
 <form className="space-y-3 rounded-2xl border border-border p-4" onSubmit={e => { e.preventDefault(); const raw = Number(value.replace(",", ".")); const mg = raw >= .1 && raw <= 3 ? raw * 100 : raw; if (!Number.isFinite(mg) || mg <= 0) { toast.error(localize("Saisissez une valeur valide")); return; } insert.mutate({ entry_date: date, period, glucose_mg_dl: mg, target_max_mg_dl: period.toLowerCase().includes("jeun") ? 95 : 120, notes: notes.trim(), logged_at: new Date().toISOString() }, { onSuccess: () => { setValue(""); setNotes(""); } }); }}>
 <h3>{tr("Nouveau relevé de glycémie")}</h3><Label htmlFor="glucose-date">{tr("Date")}</Label><Input id="glucose-date" type="date" required value={date} onChange={e => setDate(e.target.value)}/><Label htmlFor="glucose-value">{tr("Valeur (mg/dL ou g/L)")}</Label><Input id="glucose-value" inputMode="decimal" placeholder={tr("Ex : 92 ou 0,92")} required value={value} onChange={e => setValue(e.target.value)}/><Label htmlFor="glucose-period">{tr("Moment")}</Label><select id="glucose-period" className="min-h-11 w-full rounded-xl border border-border bg-background px-3" value={period} onChange={e => setPeriod(e.target.value)}>{periods.map(p => <option key={p} value={p}>{localize(p)}</option>)}</select><Label htmlFor="glucose-notes">{tr("Repas ou remarque")}</Label><Input id="glucose-notes" value={notes} onChange={e => setNotes(e.target.value)}/><Button type="submit" disabled={insert.isPending}>{tr("Enregistrer")}</Button></form>
 {localize(isLoading ? <p role="status">{tr("Chargement…")}</p> : isError ? <p role="alert">{tr("Impossible de charger les relevés.")}</p> : records.length === 0 ? <p className="text-muted-foreground">{tr("Aucun relevé. Ajoutez votre première mesure.")}</p> : records.map(r => <article className="flex items-center gap-3 border-b border-border py-3" key={r.id}><div className="flex-1"><p className="font-semibold">{localize(r.period)} · {localize(r.glucose_mg_dl)} {tr("mg/dL")}</p><p className="text-xs text-muted-foreground">{localize(formatDate(r.entry_date))} · {localize(r.notes)}</p><p className={r.glucose_mg_dl <= r.target_max_mg_dl ? "text-success text-xs" : "text-alert text-xs"}>{localize(r.glucose_mg_dl <= r.target_max_mg_dl ? "Conforme" : "Au-dessus de la cible")} {tr("· cible")}{" "}{localize(r.target_max_mg_dl)}</p></div><Button variant="ghost" size="icon" aria-label={tr("Supprimer le relevé")} disabled={remove.isPending} onClick={() => { if (window.confirm(localize("Supprimer ce relevé ?"))) remove.mutate(r.id); }}><Trash2 className="size-4"/></Button></article>))}
 <Button variant="outline" onClick={() => onOpenChange(false)}>{tr("Fermer")}</Button></DialogContent></Dialog>;
}
