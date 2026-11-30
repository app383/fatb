// Carnet de Contacts Santé: shared contacts with search, filters, on-device card scan and emergency pin.
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Phone, MapPin, Copy, Pencil, Trash2, Star, Plus, ChevronDown, MoreVertical, ScanLine, Camera, ImagePlus, FileText, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDeleteRow, useInsertRow, useRows, useUpdateRow, type Row } from "@/lib/db";
import { extractLocalText, parseBusinessCardData, type ContactCategory } from "@/utils/localOcrParser";
import { CONTACT_CATEGORIES, categoryOfType, mapsUrl, telUrl, typeOfCategory } from "./contactCategories";
import { useEmergencyPreview } from "./MaternityEmergencyBanner";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { tr, useLang, localize } from "@/lib/i18n";

type Contact = Row<"medical_contacts">;
const blank = (category: ContactCategory = "gyneco") => ({ category, name: "", clinic: "", phone: "", secondary_phone: "", email: "", address: "", website: "", notes: "", pinned: false });
type Form = ReturnType<typeof blank>;

export function MedicalContactBook() {
  useLang();
  const rows = useRows("medical_contacts", { orderBy: "name", ascending: true });
  const insert = useInsertRow("medical_contacts", tr("Contact enregistré"));
  const update = useUpdateRow("medical_contacts", tr("Contact mis à jour"));
  const remove = useDeleteRow("medical_contacts", tr("Contact supprimé"));
  const [preview, setPreview] = useEmergencyPreview();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<ContactCategory | "all">("all");
  const [open, setOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [form, setForm] = useState<Form>(blank());
  const [scan, setScan] = useState<number | null>(null);
  const cam = useRef<HTMLInputElement>(null);
  const gal = useRef<HTMLInputElement>(null);
  const pdf = useRef<HTMLInputElement>(null);

  const contacts = rows.data ?? [];
  const list = contacts.filter((c) => (filter === "all" || categoryOfType(c.type) === filter) && `${tr(c.name)} ${c.clinic} ${c.phone} ${c.address} ${c.notes}`.toLowerCase().includes(q.toLowerCase()));

  function start(category?: ContactCategory) { setEditing(null); setForm(blank(category)); setOpen(true); }
  function edit(c: Contact) {
    setEditing(c);
    setForm({ category: categoryOfType(c.type), name: c.name, clinic: c.clinic, phone: c.phone, secondary_phone: c.secondary_phone, email: c.email, address: c.address, website: c.website, notes: c.notes, pinned: c.pinned });
    setOpen(true);
  }
  async function scanFile(file: File) {
    setOpen(true);
    setScan(0);
    try {
      const text = await extractLocalText(file, (p) => setScan(p));
      const d = parseBusinessCardData(text);
      if (!text.trim()) throw new Error("Aucun texte lisible. Essayez une photo plus nette.");
      setForm((f) => ({ ...f, category: d.specialtyCategory, name: d.name || f.name, clinic: d.clinicOrPractice || f.clinic, phone: d.phone || f.phone, secondary_phone: d.secondaryPhone || f.secondary_phone, email: d.email || f.email, address: d.address || f.address, website: d.website || f.website }));
      toast.success(tr("Carte lue ! Vérifiez les informations."));
    } catch (e) {
      toast.error(localize(e instanceof Error ? e.message : tr("Lecture impossible")));
    } finally {
      setScan(null);
    }
  }
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) { if (!editing) setForm((x) => x); void scanFile(f); } };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { toast.error(tr("Indiquez un nom.")); return; }
    const values = { type: typeOfCategory(form.category), name: form.name.trim(), clinic: form.clinic.trim(), phone: form.phone.trim(), secondary_phone: form.secondary_phone.trim(), email: form.email.trim(), address: form.address.trim(), website: form.website.trim(), notes: form.notes.trim(), pinned: form.pinned };
    if (editing) await update.mutateAsync({ id: editing.id, values }); else await insert.mutateAsync(values);
    setOpen(false);
  }
  const copy = async (c: Contact) => { await navigator.clipboard.writeText([c.name, c.clinic, c.phone, c.email, c.address].filter(Boolean).join("\n")); toast.success(tr("Copié")); };

  return (
    <section id="carnet-contacts" className="card-soft scroll-mt-24 space-y-4 p-5">
      {localize(contacts.length > 0 && (
        <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label={tr("Rechercher un contact")} placeholder={tr("Rechercher…")} className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      ))}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-xs tracking-widest text-muted-foreground">{tr("CARNET DE CONTACTS SANTÉ")}</p>
        <button onClick={() => setPreview(!preview)} className={cn("rounded-full border px-3 py-1 text-xs", preview ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
          {tr("Épingler / Aperçu Urgence")}</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => start()}><Plus className="size-4" />{tr("Ajouter")}</Button>
        <Button size="sm" variant="soft" onClick={() => cam.current?.click()}><Camera className="size-4" />{tr("Caméra")}</Button>
        <Button size="sm" variant="soft" onClick={() => gal.current?.click()}><ImagePlus className="size-4" />{tr("Photo / Galerie")}</Button>
        <Button size="sm" variant="soft" onClick={() => pdf.current?.click()}><FileText className="size-4" />{tr("Document PDF")}</Button>
      </div>
      <input ref={cam} hidden type="file" accept="image/*" capture="environment" onChange={pick} />
      <input ref={gal} hidden type="file" accept="image/*" onChange={pick} />
      <input ref={pdf} hidden type="file" accept="application/pdf" onChange={pick} />
      {localize(contacts.length > 0 && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {[{ id: "all" as const, label: tr("Tous") }, ...CONTACT_CATEGORIES].map((c) => (
              <button key={c.id} onClick={() => setFilter(c.id)} className={cn("rounded-full border px-3 py-1 text-xs", filter === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background")}>{tr(c.label)}</button>
            ))}
          </div>
        </>
      ))}
      {localize(rows.isPending ? <p role="status" className="text-sm text-muted-foreground">{tr("Chargement…")}</p> : contacts.length === 0 ? (
        <div className="space-y-3 rounded-2xl border-2 border-dashed border-border p-4 text-center">
          <p className="text-sm text-muted-foreground">{tr("Ajoutez votre gynécologue, votre maternité et le pédiatre de bébé.")}</p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {CONTACT_CATEGORIES.map((c) => <button key={c.id} onClick={() => start(c.id)} className="rounded-xl border border-border bg-background p-3 text-sm hover:bg-accent">{localize(c.emoji)} {localize(c.quick)}</button>)}
          </div>
        </div>
      ) : list.length === 0 ? <p className="text-sm text-muted-foreground">{tr("Aucun contact ne correspond.")}</p> : (
        <ul aria-label={tr("Contacts")} className={cn("space-y-1.5 overflow-y-auto overscroll-contain pr-1 transition-[max-height] duration-300 ease-out", openId ? "max-h-[420px]" : "max-h-[180px]")}>
          {[...list].sort((x, y) => y.updated_at.localeCompare(x.updated_at)).map((c, i) => {
            const cat = CONTACT_CATEGORIES.find((x) => x.id === categoryOfType(c.type))!;
            const isOpen = openId === c.id;
            return (
              <li key={c.id} className="rounded-xl border border-border bg-background">
                <div className="flex h-14 items-center gap-2 px-2.5">
                  <button type="button" aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : c.id)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                    <span className="text-xl">{localize(cat.emoji)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5"><span className="truncate text-sm font-bold">{tr(c.name)}</span>{localize(i === 0 && <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">{tr("Récent", "Recent")}</span>)}</span>
                      <span className="block truncate text-xs text-muted-foreground">{tr(cat.label)}{localize(c.clinic ? ` · ${c.clinic}` : "")}</span>
                    </span>
                  </button>
                  {localize(c.phone && <a href={telUrl(c.phone)} aria-label={tr("Appeler")} className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground"><Phone className="size-4" /></a>)}
                  <button aria-label={localize(c.pinned ? tr("Retirer de l'urgence") : tr("Épingler en urgence"))} aria-pressed={c.pinned} onClick={() => update.mutate({ id: c.id, values: { pinned: !c.pinned } })} className="grid size-8 place-items-center">
                    <Star className={cn("size-4", c.pinned ? "fill-[#C9A15B] text-[#C9A15B]" : "text-muted-foreground")} />
                  </button>
                  <button type="button" aria-label={tr("Détails", "Details")} onClick={() => setOpenId(isOpen ? null : c.id)} className="grid size-7 place-items-center text-muted-foreground">
                    <ChevronDown className={cn("size-4 transition-transform", isOpen && "rotate-180")} />
                  </button>
                </div>
                {localize(isOpen && (
                  <div className="space-y-2 border-t border-border px-3 pb-3 pt-2">
                    {localize(c.phone && <p className="text-sm tabular-nums">{localize(c.phone)}</p>)}
                    {localize(c.address && <p className="text-xs text-muted-foreground">{localize(c.address)}</p>)}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {localize(c.phone && <Button size="sm" asChild><a href={telUrl(c.phone)}><Phone className="size-4" />{tr("Appeler")}</a></Button>)}
                      {localize(c.address && <Button size="sm" variant="soft" asChild><a href={mapsUrl(c.address)} target="_blank" rel="noreferrer"><MapPin className="size-4" />{tr("Itinéraire")}</a></Button>)}
                      <Button size="sm" variant="ghost" onClick={() => void copy(c)}><Copy className="size-4" />{tr("Copier")}</Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button size="sm" variant="ghost" aria-label={tr("Plus d'options", "More options")} className="ml-auto"><MoreVertical className="size-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => edit(c)}><Pencil className="size-4" />{tr("Modifier")}</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setOpenId(null); remove.mutate(c.id); }} className="text-destructive"><Trash2 className="size-4" />{tr("Supprimer")}</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                ))}
              </li>
            );
          })}
        </ul>
      ))}
      <h2 className="text-right text-lg">{tr("Médecins, maternité & soins bébé")}</h2>
      <Dialog open={open} onOpenChange={(v) => { if (scan === null) setOpen(v); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>{localize(editing ? tr("Modifier le contact") : tr("Nouveau contact santé"))}</DialogTitle><DialogDescription>{tr("Vérifiez les informations avant d'enregistrer.")}</DialogDescription></DialogHeader>
          {localize(scan !== null && <div role="status" className="space-y-1"><p className="text-sm"><ScanLine className="mr-1 inline size-4" />{tr("Lecture de la carte…")}{" "}{localize(scan)} %</p><progress max={100} value={scan} className="w-full" /></div>)}
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {CONTACT_CATEGORIES.map((c) => <button type="button" key={c.id} onClick={() => setForm({ ...form, category: c.id })} className={cn("rounded-xl border p-2 text-xs", form.category === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border")}>{localize(c.emoji)} {tr(c.label)}</button>)}
            </div>
            {([["name", "Nom"], ["clinic", "Cabinet / Clinique"], ["phone", "Téléphone"], ["secondary_phone", "Second téléphone"], ["email", "E-mail"], ["address", "Adresse"], ["website", "Site web"]] as const).map(([k, label]) => (
              <div key={k} className="space-y-1"><Label htmlFor={`c-${k}`}>{localize(label)}</Label><Input id={`c-${k}`} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></div>
            ))}
            <div className="space-y-1"><Label htmlFor="c-notes">{tr("Notes")}</Label><Textarea id="c-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} />{tr("Épingler en urgence")}</label>
            <Button type="submit" className="w-full" disabled={scan !== null || insert.isPending || update.isPending}>{tr("Enregistrer")}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
