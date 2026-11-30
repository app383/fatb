import { useLang, localize, tr, appLocale } from "@/lib/i18n";
import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Pencil, Plus, CalendarDays } from "lucide-react";
import { useRows, useInsertRow, useUpdateRow, type Row } from "@/lib/db";
import { usePregnancy } from "@/hooks/use-profile";
import { toIsoDate } from "@/lib/pregnancy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
const quickEvents = [
  ["🩺", "Consultation Suivi", "Dr. Laurent (Gynécologue)", "Cabinet Médical"],
  [
    "👶",
    "Échographie T2 / T3",
    "Dr. Mercier (Échographiste)",
    "Centre d'Imagerie",
  ],
  [
    "🩸",
    "Prise de Sang & Bilan",
    "Laboratoire d'Analyses",
    "Laboratoire Médical",
  ],
  ["🧪", "Test Glycémie / HGPO", "Laboratoire Maman", "Laboratoire Médical"],
  ["🧘", "Préparation Naissance", "Sage-femme Fatoumata", "Maternité Hôpital"],
  ["💉", "Consultation Anesthésie", "Dr. Anesthésiste", "Clinique Maternité"],
] as const;
type Appointment = Row<"appointments">;
function localTime(value: string) {
  const d = new Date(value);
  return `${toIsoDate(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
export function AppointmentAddOn() {
  useLang();
  const query = useRows("appointments", {
    orderBy: "scheduled_at",
    ascending: true,
  });
  const insert = useInsertRow("appointments", "Rendez-vous ajouté");
  const update = useUpdateRow("appointments", "Rendez-vous mis à jour");
  const { momName, dadName } = usePregnancy();
  const [day, setDay] = useState(toIsoDate(new Date()));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [form, setForm] = useState({
    title: "",
    doctor_name: "",
    location: "",
    notes: "",
    time: "",
  });
  const rows = query.data ?? [];
  const selected = rows.filter(
    (r) => r.scheduled_at && toIsoDate(new Date(r.scheduled_at)) === day,
  );
  const upcoming = rows
    .filter((r) => !r.is_completed && r.scheduled_at)
    .slice(0, 3);
  const busy = insert.isPending || update.isPending;
  function begin(
    row: Appointment | null = null,
    quick?: readonly [string, string, string, string],
  ) {
    setEditing(row);
    setForm({
      title: row?.title ?? quick?.[1] ?? "Consultation Prénatale",
      doctor_name:
        row?.doctor_name ?? quick?.[2] ?? "Dr. Laurent (Gynécologue)",
      location: row?.location ?? quick?.[3] ?? "Maternité / Clinique",
      notes: row?.notes ?? "",
      time: row?.scheduled_at ? localTime(row.scheduled_at) : `${day}T10:00`,
    });
    setOpen(true);
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    const { time, ...rest } = form;
    try {
      const values = {
        ...rest,
        title: rest.title.trim(),
        scheduled_at: new Date(time).toISOString(),
      };
      if (editing) await update.mutateAsync({ id: editing.id, values });
      else await insert.mutateAsync({ ...values, is_completed: false });
      setOpen(false);
    } catch {}
  }
  function renderRow(r: Appointment) {
    return (
      <div
        key={r.id}
        className="flex items-center gap-2 rounded-2xl bg-surface p-3"
      >
        <Button
          variant="soft"
          size="icon"
          className="size-11 shrink-0"
          aria-label={
            localize(r.is_completed ? "Marquer comme à venir" : "Marquer comme terminé")
          }
          disabled={update.isPending}
          onClick={() =>
            update.mutate({
              id: r.id,
              values: { is_completed: !r.is_completed },
            })
          }
        >
          {r.is_completed ? (
            <Check className="size-4" />
          ) : (
            <CalendarDays className="size-4" />
          )}
        </Button>
        <div className="min-w-0 flex-1">
          <p
            className={`text-sm font-semibold ${r.is_completed ? "text-muted-foreground line-through" : ""}`}
          >
            {localize(r.title)}
          </p>
          <p className="text-xs text-muted-foreground">
            {localize(r.scheduled_at &&
              new Date(r.scheduled_at).toLocaleString(appLocale(), {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              }))}
          </p>
          <p className="text-xs text-muted-foreground">
            {localize([r.doctor_name, r.location].filter(Boolean).join(" • "))}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={localize(`Modifier ${r.title}`)}
          onClick={() => begin(r)}
        >
          <Pencil className="size-4" />
        </Button>
      </div>
    );
  }
  return (
    <section className="card-soft space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg">{tr("Rendez-vous & Événements")}</h2>
          <p className="text-xs text-muted-foreground">{tr("Planning prénatal")}</p>
        </div>
        <Button variant="soft" className="min-h-11" onClick={() => begin()}>
          <Plus className="size-4" />
          {tr("Ajouter")}</Button>
      </div>
      <label className="block space-y-1 text-sm">
        <span>{tr("Date du planning")}</span>
        <Input
          type="date"
          value={day}
          onChange={(e) => {
            if (e.target.value) setDay(e.target.value);
          }}
        />
      </label>
      <p className="text-xs text-muted-foreground">
        {tr("Ajout rapide par catégorie :")}</p>
      <div className="flex flex-wrap gap-2">
        {quickEvents.map((q) => (
          <button
            key={q[1]}
            onClick={() => begin(null, q)}
            className="min-h-11 shrink-0 rounded-full bg-accent px-3 text-xs text-accent-foreground"
          >
            {localize(q[0])} {localize(q[1])}
          </button>
        ))}
      </div>
      {localize(query.isPending ? (
        <div className="h-24 animate-pulse rounded-2xl bg-muted" />
      ) : query.isError ? (
        <Button variant="soft" onClick={() => query.refetch()}>
          {tr("Chargement impossible — Réessayer")}</Button>
      ) : (
        <>
          <h3 className="text-sm">
            {tr("Prévu le")}{" "}{localize(new Date(`${day}T12:00`).toLocaleDateString(appLocale()))} :
          </h3>
          <div className="space-y-2">
            {selected.length ? (
              selected.map(renderRow)
            ) : (
              <div className="rounded-2xl bg-muted p-4 text-center">
                <p className="text-sm">{tr("📅 Aucun événement ce jour")}</p>
                <p className="text-xs text-muted-foreground">
                  {tr("Appuyez sur '+ Ajouter' pour planifier un rappel ou une visite.")}</p>
                <Button variant="ghost" onClick={() => begin()}>
                  {tr("+ Planifier")}</Button>
              </div>
            )}
          </div>
          {localize(!!upcoming.length && (
            <>
              <h3 className="text-sm">{tr("Prochains rendez-vous programmés :")}</h3>
              <div className="space-y-2">{upcoming.map(renderRow)}</div>
            </>
          ))}
        </>
      ))}
      <Link
        to="/agenda"
        className="flex min-h-11 items-center justify-center text-center text-sm text-primary"
      >
        {tr("Voir tout l'agenda médical et les contacts (")}{localize(rows.length)})
      </Link>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!busy) setOpen(v);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {localize(editing ? "Modifier le Rendez-vous" : "Planifier un Rendez-vous")}
            </DialogTitle>
            <DialogDescription>
              {tr("Agenda médical de")}{" "}{localize(momName)} & {localize(dadName)}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-3">
            {(
              [
                ["title", "Titre"],
                ["doctor_name", "Médecin"],
                ["location", "Lieu"],
                ["time", "Date et heure"],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="block space-y-1 text-sm">
                <span>{localize(label)}</span>
                <Input
                  required={k === "title" || k === "time"}
                  type={k === "time" ? "datetime-local" : "text"}
                  value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                />
              </label>
            ))}
            <label className="block space-y-1 text-sm">
              <span>{tr("Notes")}</span>
              <Textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </label>
            <Button
              type="submit"
              disabled={busy || !form.title.trim()}
              className="min-h-11 w-full"
            >
              {localize(busy ? "Enregistrement…" : "Enregistrer")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
