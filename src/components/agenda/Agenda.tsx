import { useLang, localize, tr } from "@/lib/i18n";
import { useState, type FormEvent, type ReactNode } from "react";
import { CalendarDays, Check, Download, FileText, MapPin, Pencil, Phone, Plus, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRows, useInsertRow, useUpdateRow, useDeleteRow, type Row } from "@/lib/db";
import { usePregnancy } from "@/hooks/use-profile";
import { appointmentDate, CONTACT_TYPES, contactLabel, directoryPdf } from "./export-directory";

type Appointment = Row<"appointments">;
type Contact = Row<"medical_contacts">;
type Editor = { kind: "appointment"; row: Appointment | null } | { kind: "contact"; row: Contact | null };

function localDateTime(value: Date) {
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  useLang();
  return <label className="grid gap-2 text-sm font-medium">{localize(label)}{localize(children)}</label>;
}

function MapLink({ address }: { address: string }) {
  useLang();
  return (
    <a className="inline-flex min-h-11 items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noopener noreferrer">
      <MapPin className="size-4 shrink-0" aria-hidden="true" />{localize(address)}
    </a>
  );
}

export function Agenda() {
  useLang();
  const { week, due } = usePregnancy();
  const appointments = useRows("appointments", { orderBy: "scheduled_at", ascending: true });
  const contacts = useRows("medical_contacts", { orderBy: "name", ascending: true });
  const update = useUpdateRow("appointments");
  const deleteAppointment = useDeleteRow("appointments");
  const deleteContact = useDeleteRow("medical_contacts");
  const [tab, setTab] = useState("appointments");
  const [period, setPeriod] = useState("upcoming");
  const [contactType, setContactType] = useState("ALL");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deleting, setDeleting] = useState<{ kind: "appointment" | "contact"; id: string; name: string } | null>(null);
  const [exporting, setExporting] = useState(false);

  const visits = appointments.data ?? [];
  const directory = contacts.data ?? [];
  const now = Date.now();
  const upcoming = visits.filter((visit) => !visit.is_completed && new Date(visit.scheduled_at).getTime() >= now);
  const past = visits.filter((visit) => visit.is_completed || new Date(visit.scheduled_at).getTime() < now).reverse();
  const visibleVisits = period === "upcoming" ? upcoming : past;
  const visibleContacts = directory.filter((contact) => contactType === "ALL" || contact.type === contactType);
  const loading = appointments.isPending || contacts.isPending;
  const failed = appointments.isError || contacts.isError;
  const deletingPending = deleteAppointment.isPending || deleteContact.isPending;

  async function exportPdf(share: boolean) {
    setExporting(true);
    try {
      const document = directoryPdf(visits, directory, week, due);
      const filename = "Maman-et-Bebe-Carnet-de-soins.pdf";
      const file = new File([document.output("blob")], filename, { type: "application/pdf" });
      if (share && typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: "Annuaire médical & soins", files: [file] });
      } else {
        document.save(filename);
        toast.success(localize("PDF du carnet de suivi généré !"));
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error(localize("Échec de la génération du PDF"));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-5 pb-8">
      <PageHeader title={tr("Rendez-vous & Contacts Santé")} subtitle={tr("Suivi prénatal, médecins & répertoire")} icon={<CalendarDays />} />
      <section className="card-soft flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-accent p-3 text-primary"><FileText aria-hidden="true" className="size-5" /></div>
          <div><h2 className="text-base">{tr("Export PDF Rendez-vous")}</h2><p className="text-xs text-muted-foreground">{tr("Fiche prénatale A4 imprimable")}</p></div>
        </div>
        <div className="flex gap-2">
          <Button className="min-h-11" variant="soft" disabled={loading || failed || exporting} onClick={() => void exportPdf(false)}><Download className="size-4" aria-hidden="true" />{tr("PDF")}</Button>
          <Button className="min-h-11" variant="outline" aria-label={tr("Partager PDF")} disabled={loading || failed || exporting} onClick={() => void exportPdf(true)}><Share2 className="size-4" aria-hidden="true" /></Button>
        </div>
      </section>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid h-auto w-full grid-cols-2">
          <TabsTrigger className="min-h-11" value="appointments">{tr("Visites (")}{localize(visits.length)})</TabsTrigger>
          <TabsTrigger className="min-h-11" value="contacts">{tr("Contacts (")}{localize(directory.length)})</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{tr("Semaine")}{" "}{localize(week)} {tr("· Votre carnet de soins")}</p>
        <Button className="min-h-11" onClick={() => setEditor(tab === "appointments" ? { kind: "appointment", row: null } : { kind: "contact", row: null })}><Plus className="size-4" aria-hidden="true" />{localize(tab === "appointments" ? "Planifier une visite" : "Ajouter un contact")}</Button>
      </div>
      {localize(failed ? (
        <div role="alert" className="card-soft space-y-3 p-5"><p>{tr("Impossible de charger le carnet de soins.")}</p><Button variant="outline" onClick={() => { void appointments.refetch(); void contacts.refetch(); }}>{tr("Réessayer")}</Button></div>
      ) : loading ? (
        <div role="status" className="space-y-3" aria-label={tr("Chargement")}>{[0, 1, 2].map((index) => <div key={index} className="h-28 animate-pulse rounded-2xl bg-muted" />)}</div>
      ) : tab === "appointments" ? (
        <section className="space-y-3" aria-label={tr("Visites médicales")}>
          <Tabs value={period} onValueChange={setPeriod}><TabsList className="h-auto"><TabsTrigger className="min-h-11" value="upcoming">{tr("À venir (")}{localize(upcoming.length)})</TabsTrigger><TabsTrigger className="min-h-11" value="past">{tr("Passées / effectuées (")}{localize(past.length)})</TabsTrigger></TabsList></Tabs>
          {localize(!visibleVisits.length && <div className="card-soft p-6 text-center text-muted-foreground">{localize(period === "upcoming" ? "Aucune visite à venir. Planifiez votre prochain rendez-vous." : "Aucune visite passée ou effectuée.")}</div>)}
          {visibleVisits.map((visit) => (
            <article key={visit.id} className="card-soft space-y-3 p-4">
              <div className="flex items-start gap-3">
                <Button variant="soft" className={`min-h-11 min-w-11 shrink-0 ${visit.is_completed ? "bg-success-container text-success" : ""}`} aria-label={localize(visit.is_completed ? `Marquer ${visit.title} comme non effectuée` : `Marquer ${visit.title} comme effectuée`)} aria-pressed={visit.is_completed} disabled={update.isPending} onClick={() => update.mutate({ id: visit.id, values: { is_completed: !visit.is_completed } })}>{visit.is_completed ? <Check className="size-5" /> : <CalendarDays className="size-5" />}</Button>
                <div className="min-w-0 flex-1"><h2 className="break-words text-lg">{localize(visit.title)}</h2><p className="text-sm text-primary">{localize(appointmentDate(visit.scheduled_at))}</p><p className="mt-1 text-xs text-muted-foreground">{tr("Semaine suggérée :")}{" "}{localize(visit.week_suggested)}{localize(visit.is_completed ? " · Effectuée" : "")}</p></div>
              </div>
              {localize(visit.doctor_name && <p className="text-sm">{localize(visit.doctor_name)}</p>)}
              {localize(visit.location && <MapLink address={visit.location} />)}
              {localize(visit.notes && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{localize(visit.notes)}</p>)}
              <div className="flex justify-end gap-2">
                <Button variant="ghost" className="min-h-11 min-w-11" aria-label={localize(`Modifier la visite ${visit.title}`)} onClick={() => setEditor({ kind: "appointment", row: visit })}><Pencil className="size-4" /></Button>
                <Button variant="ghost" className="min-h-11 min-w-11" aria-label={localize(`Supprimer la visite ${visit.title}`)} onClick={() => setDeleting({ kind: "appointment", id: visit.id, name: visit.title })}><Trash2 className="size-4" /></Button>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="space-y-3" aria-label={tr("Contacts médicaux")}>
          <Field label={tr("Type de contact")}><select className="min-h-11 rounded-xl border border-border bg-card px-3 text-foreground" value={contactType} onChange={(event) => setContactType(event.target.value)}><option value="ALL">{tr("Tous les contacts")}</option>{CONTACT_TYPES.map(([value, label]) => <option key={value} value={value}>{localize(label)}</option>)}</select></Field>
          {localize(!visibleContacts.length && <div className="card-soft p-6 text-center text-muted-foreground">{tr("Aucun contact enregistré dans cette catégorie.")}</div>)}
          {visibleContacts.map((contact) => (
            <article key={contact.id} className="card-soft space-y-3 p-4">
              <div><span className="text-xs font-medium text-primary">{localize(contactLabel(contact.type))}</span><h2 className="break-words text-lg">{localize(contact.name)}</h2></div>
              {localize(contact.phone && <a href={`tel:${contact.phone.replace(/[^\d+*#,;]/g, "")}`} className="flex min-h-11 items-center gap-2 text-sm text-primary"><Phone className="size-4" aria-hidden="true" />{localize(contact.phone)}</a>)}
              {localize(contact.address && <MapLink address={contact.address} />)}
              {localize(contact.notes && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{localize(contact.notes)}</p>)}
              <div className="flex justify-end gap-2">
                <Button variant="ghost" className="min-h-11 min-w-11" aria-label={localize(`Modifier le contact ${contact.name}`)} onClick={() => setEditor({ kind: "contact", row: contact })}><Pencil className="size-4" /></Button>
                <Button variant="ghost" className="min-h-11 min-w-11" aria-label={localize(`Supprimer le contact ${contact.name}`)} onClick={() => setDeleting({ kind: "contact", id: contact.id, name: contact.name })}><Trash2 className="size-4" /></Button>
              </div>
            </article>
          ))}
        </section>
      ))}
      {localize(editor && <EditorDialog editor={editor} week={week} contacts={directory} onClose={() => setEditor(null)} />)}
      <Dialog open={deleting !== null} onOpenChange={(open) => { if (!open && !deletingPending) setDeleting(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{tr("Supprimer cette entrée ?")}</DialogTitle><DialogDescription>{localize(deleting?.name)} {tr("sera supprimé définitivement.")}</DialogDescription></DialogHeader>
          <div className="flex justify-end gap-2"><Button variant="outline" disabled={deletingPending} onClick={() => setDeleting(null)}>{tr("Annuler")}</Button><Button variant="alert" disabled={deletingPending} onClick={() => { if (!deleting) return; const mutation = deleting.kind === "appointment" ? deleteAppointment : deleteContact; mutation.mutate(deleting.id, { onSuccess: () => setDeleting(null) }); }}>{localize(deletingPending ? "Suppression…" : "Supprimer")}</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EditorDialog({ editor, week, contacts, onClose }: { editor: Editor; week: number; contacts: Contact[]; onClose: () => void }) {
  useLang();
  const appointment = editor.kind === "appointment" ? editor.row : null;
  const contact = editor.kind === "contact" ? editor.row : null;
  const [title, setTitle] = useState(appointment?.title ?? "");
  const [doctor, setDoctor] = useState(appointment?.doctor_name ?? "");
  const [location, setLocation] = useState(appointment?.location ?? "");
  const [notes, setNotes] = useState(appointment?.notes ?? contact?.notes ?? "");
  const [date, setDate] = useState(localDateTime(appointment ? new Date(appointment.scheduled_at) : new Date(Date.now() + 3 * 86_400_000)));
  const [suggestedWeek, setSuggestedWeek] = useState(String(appointment?.week_suggested ?? week));
  const [name, setName] = useState(contact?.name ?? "");
  const [type, setType] = useState(contact?.type ?? "DOCTOR");
  const [address, setAddress] = useState(contact?.address ?? "");
  const linkedDoctor = contacts.find((item) => item.type === "DOCTOR" && item.name.toLocaleLowerCase() === appointment?.doctor_name.toLocaleLowerCase());
  const [phone, setPhone] = useState(contact?.phone ?? linkedDoctor?.phone ?? "");
  const [saving, setSaving] = useState(false);
  const insertAppointment = useInsertRow("appointments");
  const updateAppointment = useUpdateRow("appointments");
  const insertContact = useInsertRow("medical_contacts");
  const updateContact = useUpdateRow("medical_contacts");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      if (editor.kind === "appointment") {
        const parsed = new Date(date);
        const parsedWeek = Number(suggestedWeek);
        if (!title.trim() || !Number.isFinite(parsed.getTime()) || !Number.isInteger(parsedWeek) || parsedWeek < 1 || parsedWeek > 42) {
          toast.error(localize("Vérifiez le titre, la date et la semaine suggérée."));
          return;
        }
        const values = { title: title.trim(), doctor_name: doctor.trim() || "Médecin référent", location: location.trim() || "Centre médical", notes: notes.trim(), scheduled_at: parsed.toISOString(), week_suggested: parsedWeek };
        if (appointment) await updateAppointment.mutateAsync({ id: appointment.id, values });
        else await insertAppointment.mutateAsync(values);
        // The Kotlin dialog also saves the preferred doctor to the directory.
        // Phone belongs to medical_contacts, not appointments.
        if (doctor.trim()) {
          const existing = contacts.find((item) => item.type === "DOCTOR" && item.name.trim().toLocaleLowerCase() === doctor.trim().toLocaleLowerCase());
          const doctorValues = { type: "DOCTOR", name: doctor.trim(), phone: phone.trim(), address: values.location, notes: values.notes };
          try {
            if (existing) await updateContact.mutateAsync({ id: existing.id, values: { ...doctorValues, phone: phone.trim() || existing.phone } });
            else await insertContact.mutateAsync(doctorValues);
          } catch {
            toast.warning(localize("Visite enregistrée, mais le contact médical n’a pas pu être enregistré."));
            onClose();
            return;
          }
        }
      } else {
        if (!name.trim()) return;
        const values = { type, name: name.trim(), phone: phone.trim(), address: address.trim(), notes: notes.trim() };
        if (contact) await updateContact.mutateAsync({ id: contact.id, values });
        else await insertContact.mutateAsync(values);
      }
      toast.success(localize("Enregistré"));
      onClose();
    } catch {
      // Shared mutation hooks display the storage error and retain the form.
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{localize(editor.kind === "appointment" ? appointment ? "Modifier la Visite Médicale" : "Planifier une Visite Médicale" : contact ? "Modifier le Contact Médical" : "Ajouter un Contact Médical")}</DialogTitle>
          <DialogDescription>{tr("Retrouvez ces informations dans votre carnet de soins.")}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(event) => void save(event)}>
          <fieldset disabled={saving} className="space-y-4">
            {editor.kind === "appointment" ? (
              <>
                <Field label={tr("Titre de la visite (ex. Échographie T2)")}><Input required value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
                <Field label={tr("Nom du médecin ou sage-femme")}><Input value={doctor} onChange={(event) => setDoctor(event.target.value)} /></Field>
                <Field label={tr("Téléphone du cabinet / clinique")}><Input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} /></Field>
                <Field label={tr("Clinique / Maternité / Lieu")}><Input value={location} onChange={(event) => setLocation(event.target.value)} /></Field>
                <Field label={tr("Date et heure")}><Input required type="datetime-local" value={date} onChange={(event) => setDate(event.target.value)} /></Field>
                <Field label={tr("Semaine suggérée")}><Input required type="number" min={1} max={42} step={1} value={suggestedWeek} onChange={(event) => setSuggestedWeek(event.target.value)} /></Field>
              </>
            ) : (
              <>
                <Field label={tr("Type de contact :")}><select className="min-h-11 rounded-xl border border-border bg-card px-3 text-foreground" value={type} onChange={(event) => setType(event.target.value)}>{localize(!CONTACT_TYPES.some(([value]) => value === type) && <option value={type}>{localize(type)}</option>)}{CONTACT_TYPES.map(([value, label]) => <option key={value} value={value}>{localize(label)}</option>)}</select></Field>
                <Field label={tr("Nom (ex. Dr Martin / Pharmacie Centrale)")}><Input required value={name} onChange={(event) => setName(event.target.value)} /></Field>
                <Field label={tr("Téléphone")}><Input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} /></Field>
                <Field label={tr("Adresse")}><Input value={address} onChange={(event) => setAddress(event.target.value)} /></Field>
              </>
            )}
            <Field label={localize(editor.kind === "appointment" ? "Notes / Questions à poser" : "Notes")}><Textarea value={notes} onChange={(event) => setNotes(event.target.value)} /></Field>
          </fieldset>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={saving} onClick={onClose}>{tr("Annuler")}</Button><Button type="submit" disabled={saving}>{localize(saving ? "Enregistrement…" : "Enregistrer")}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
