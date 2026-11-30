import { useLang, localize, tr } from "@/lib/i18n";
import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Camera, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useInsertRow, useRows } from "@/lib/db";
import { uploadMedia, removeMedia } from "@/lib/storage";
import { toIsoDate } from "@/lib/pregnancy";
import { usePregnancy } from "@/hooks/use-profile";
export function BumpPhotoStudioCard() {
  useLang();
 const { week } = usePregnancy(); const camera = useRef<HTMLInputElement>(null); const gallery = useRef<HTMLInputElement>(null); const [file, setFile] = useState<File | null>(null); const [date, setDate] = useState(toIsoDate(new Date())); const [caption, setCaption] = useState(""); const [busy, setBusy] = useState(false); const insert = useInsertRow("journal_entries", "Photo ajoutée à votre album"); const { data: entries = [] } = useRows("journal_entries");
 async function save() { if (!file || busy) return; setBusy(true); let path: string | undefined; try { path = await uploadMedia(file, "journal"); await insert.mutateAsync({ title: `Photo de grossesse — Semaine ${week}`, reflection: caption.trim(), entry_date: date, week_number: week, photo_path: path, category: "GROSSESSE" }); setFile(null); setCaption(""); } catch { if (path) await removeMedia(path).catch(() => {}); toast.error(localize("Impossible d’enregistrer la photo")); } finally { setBusy(false); } }
 return <section className="card-soft p-5"><div className="flex items-center justify-between"><div><p className="text-xs tracking-widest text-muted-foreground">{tr("NOTRE BELLE HISTOIRE")}</p><h2 className="mt-1 text-xl">{tr("Mon album de grossesse")}</h2></div><span className="text-3xl">📸</span></div><p className="mt-2 text-sm text-muted-foreground">{tr("Semaine")}{" "}{localize(week)} · {localize(entries.filter(e => e.photo_path).length)} {tr("souvenirs précieux")}</p><div className="mt-4 flex flex-wrap gap-2"><Button variant="soft" onClick={() => camera.current?.click()}><Camera className="size-4"/>{tr("Prendre une photo")}</Button><Button variant="outline" onClick={() => gallery.current?.click()}><ImagePlus className="size-4"/>{tr("Galerie")}</Button><Button variant="ghost" asChild><Link to="/journal">{tr("Voir l’album")}</Link></Button></div><input ref={camera} hidden type="file" accept="image/*" capture="environment" onChange={e => { setFile(e.target.files?.[0] ?? null); e.target.value = ""; }}/><input ref={gallery} hidden type="file" accept="image/*" onChange={e => { setFile(e.target.files?.[0] ?? null); e.target.value = ""; }}/><Dialog open={!!file} onOpenChange={open => { if (!open && !busy) setFile(null); }}><DialogContent><DialogHeader><DialogTitle>{tr("Un nouveau souvenir")}</DialogTitle><DialogDescription>{localize(file?.name)}</DialogDescription></DialogHeader><form className="space-y-3" onSubmit={e => { e.preventDefault(); void save(); }}><Label htmlFor="photo-date">{tr("Date du souvenir")}</Label><Input id="photo-date" type="date" required value={date} onChange={e => setDate(e.target.value)}/><Label htmlFor="photo-caption">{tr("Légende détaillée")}</Label><Input id="photo-caption" value={caption} onChange={e => setCaption(e.target.value)} placeholder={tr("Ce que je veux garder de ce moment…")}/><Button disabled={busy}>{localize(busy ? "Enregistrement…" : "Enregistrer")}</Button></form></DialogContent></Dialog></section>;
}
