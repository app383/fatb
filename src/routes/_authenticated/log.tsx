import { useLang, tr, localize } from "@/lib/i18n";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useRows, useInsertRow, useUpdateRow, useDeleteRow, type Row } from "@/lib/db";
import { usePregnancy, useUpdateProfile, dueDateUpdate } from "@/hooks/use-profile";
import { toIsoDate, formatDate } from "@/lib/pregnancy";
import { exportVisitSummary, type VisitRange } from "@/lib/visit-summary";
import { JournalCareGuides } from "@/components/journal/JournalCareGuides";

export const Route = createFileRoute("/_authenticated/log")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Journal de santé — Maman & Bébé" },
      {
        name: "description",
        content: "Votre suivi quotidien et vos fiches FIV, traitements et nutrition : hydratation, humeur, poids et symptômes.",
      },
      { property: "og:title", content: "Journal de santé — Maman & Bébé" },
      { property: "og:description", content: "Votre suivi quotidien et vos fiches de référence FIV, traitements et nutrition." },
    ],
  }),
  component: Page,
});
const moods = [
  ["Radieuse", "🌟"],
  ["Calme", "🌸"],
  ["Fatiguée", "🥱"],
  ["Émotive", "🥹"],
  ["Nauséeuse", "🤢"],
  ["Anxieuse", "💭"],
] as const;
const symptoms = [
  "Fatigue légère",
  "Nausées matinales",
  "Brûlures d'estomac",
  "Contractions de Braxton Hicks",
  "Mal de dos",
  "Pieds gonflés",
  "Insomnie",
  "Fatigue",
  "Envies fréquentes d'uriner",
  "Maux de tête",
  "Crampes aux jambes",
  "Envies alimentaires",
];
function Page() {
  useLang();
  const rows = useRows("pregnancy_logs", { orderBy: "entry_date" });
  const pregnancy = usePregnancy();
  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title={tr("Journal de santé")}
        subtitle={tr("Un moment pour prendre soin de vous")}
        action={
          <Button variant="soft" asChild>
            <Link to="/settings">{tr("Langue")}</Link>
          </Button>
        }
      />
      <section className="card-soft space-y-3 p-5">
        <p className="text-sm text-muted-foreground">{tr("🗓️ Compte à rebours de grossesse")}</p>
        <h2 className="text-2xl">{localize(Math.max(0, pregnancy.daysRemaining))} {tr("jours restants")}</h2>
        <p className="text-sm text-muted-foreground">
          {tr("Semaine")}{" "}{localize(pregnancy.week)} {tr("• Terme :")}{" "}{localize(formatDate(pregnancy.due))}
        </p>
        <DueDate />
      </section>
      <VisitSummary logs={rows.data ?? []} disabled={!rows.isSuccess} />
      <JournalCareGuides />
      <p className="text-xs text-muted-foreground">
        {tr("Health Connect est disponible uniquement sur Android — saisie manuelle ici.")}</p>
      {localize(rows.isPending ? (
        <div className="h-48 animate-pulse rounded-3xl bg-muted" aria-label={tr("Chargement")} />
      ) : rows.isError ? (
        <div role="alert" className="card-soft p-5">
          {tr("Impossible de charger le journal.")}{localize(" ")}
          <Button variant="soft" onClick={() => void rows.refetch()}>
            {tr("Réessayer")}</Button>
        </div>
      ) : (
        <LogEditor
          key={rows.data?.find((r) => r.entry_date === toIsoDate(new Date()))?.updated_at ?? "new"}
          logs={rows.data ?? []}
        />
      ))}
    </div>
  );
}
function VisitSummary({ logs, disabled }: { logs: Row<"pregnancy_logs">[]; disabled: boolean }) {
  const lang = useLang();
  const p = usePregnancy();
  const [range, setRange] = useState<VisitRange>(14);
  const [busy, setBusy] = useState(false);
  const opts: [VisitRange, string][] = [[14, tr("14 jours", "14 days")], [30, tr("30 jours", "30 days")], ["all", tr("Tout", "All")]];
  return (
    <section className="card-soft space-y-3 p-4">
      <p className="text-sm font-medium">{tr("📄 Synthèse pour la consultation", "📄 Visit summary")}</p>
      <div className="flex flex-wrap gap-2">
        {opts.map(([v, label]) => (
          <Button key={String(v)} size="sm" variant={range === v ? "default" : "soft"} onClick={() => setRange(v)}>{label}</Button>
        ))}
      </div>
      <Button className="w-full" disabled={disabled || busy} onClick={async () => {
        setBusy(true);
        try { await exportVisitSummary({ name: p.momName, partner: p.dadName, week: p.week, due: toIsoDate(p.due), today: toIsoDate(new Date()), range, logs }, lang); }
        finally { setBusy(false); }
      }}>{busy ? tr("Préparation…", "Preparing…") : tr("Télécharger le PDF", "Download PDF")}</Button>
    </section>
  );
}
function DueDate() {
  useLang();
  const { due, embryoAge } = usePregnancy();
  const update = useUpdateProfile("Date du terme mise à jour");
  return (
    <label className="block space-y-2 text-sm">
      {tr("Modifier la date du terme")}<Input
        aria-label={tr("Date du terme")}
        type="date"
        value={toIsoDate(due)}
        disabled={update.isPending}
        onChange={(e) => {
          if (e.target.value) update.mutate(dueDateUpdate(e.target.value, embryoAge));
        }}
      />
    </label>
  );
}
function LogEditor({ logs }: { logs: Row<"pregnancy_logs">[] }) {
  useLang();
  const today = toIsoDate(new Date());
  const initial = logs.find((r) => r.entry_date === today);
  const [date, setDate] = useState(today);
  const [editing, setEditing] = useState<string | null>(initial?.id ?? null);
  const [water, setWater] = useState(initial?.water_glasses ?? 0);
  const [weight, setWeight] = useState(String(initial?.weight_kg ?? 60));
  const [mood, setMood] = useState(initial?.mood ?? "Calme");
  const [selected, setSelected] = useState<string[]>(
    initial?.symptoms
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean) ?? [],
  );
  const [bp, setBp] = useState(initial?.blood_pressure ?? "118/76");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const insert = useInsertRow("pregnancy_logs", "Journal enregistré");
  const update = useUpdateRow("pregnancy_logs", "Journal mis à jour");
  const remove = useDeleteRow("pregnancy_logs", "Entrée supprimée");
  const busy = insert.isPending || update.isPending;
  function load(row?: Row<"pregnancy_logs">, entryDate = today) {
    setEditing(row?.id ?? null);
    setDate(row?.entry_date ?? entryDate);
    setWater(row?.water_glasses ?? 0);
    setWeight(String(row?.weight_kg ?? 60));
    setMood(row?.mood ?? "Calme");
    setSelected(
      row?.symptoms
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean) ?? [],
    );
    setBp(row?.blood_pressure ?? "118/76");
    setNotes(row?.notes ?? "");
  }
  return (
    <>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const values = {
            entry_date: date,
            water_glasses: water,
            weight_kg: Number(weight),
            mood,
            symptoms: selected.join(", "),
            blood_pressure: bp,
            notes,
          };
          if (editing) update.mutate({ id: editing, values });
          else insert.mutate({ ...values, logged_at: new Date().toISOString() });
        }}
      >
        <label className="block space-y-2 text-sm">
          {tr("Date du journal")}<Input
            type="date"
            required
            max={today}
            value={date}
            onChange={(e) => {
              const value = e.target.value;
              load(
                logs.find((r) => r.entry_date === value),
                value,
              );
            }}
          />
        </label>
        <section className="card-soft space-y-4 p-5">
          <h2 className="text-lg">{tr("💧 Hydratation")}</h2>
          <p className="text-sm text-muted-foreground">
            {localize(water)} {tr("/ 8 verres par jour (objectif 2 L)")}</p>
          <div className="flex items-center gap-5">
            <Button
              type="button"
              variant="soft"
              className="min-h-11 min-w-11"
              aria-label={tr("Retirer un verre")}
              disabled={water === 0}
              onClick={() => setWater((n) => Math.max(0, n - 1))}
            >
              −
            </Button>
            <strong className="text-3xl text-primary">{localize(water)}</strong>
            <Button
              type="button"
              variant="soft"
              className="min-h-11 min-w-11"
              aria-label={tr("Ajouter un verre")}
              onClick={() => setWater((n) => n + 1)}
            >
              +
            </Button>
          </div>
          <progress
            aria-label={tr("Objectif hydratation")}
            className="h-2 w-full accent-primary"
            max={8}
            value={Math.min(8, water)}
          />
        </section>
        <section className="card-soft space-y-3 p-5">
          <h2 className="text-lg">{tr("⚖️ Poids (kg)")}</h2>
          <p className="text-xs text-muted-foreground">{tr("Saisie manuelle")}</p>
          <Input
            aria-label={tr("Poids en kilogrammes")}
            type="number"
            min="1"
            max="500"
            step="0.1"
            required
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </section>
        <section className="card-soft space-y-3 p-5">
          <h2 className="text-lg">{tr("Humeur")}</h2>
          <div className="grid grid-cols-3 gap-2">
            {moods.map(([name, emoji]) => (
              <Button
                key={name}
                type="button"
                variant={mood === name ? "default" : "soft"}
                aria-pressed={mood === name}
                className="h-auto min-h-20 flex-col gap-1 px-1 text-xs"
                onClick={() => setMood(name)}
              >
                <span className="text-2xl">{localize(emoji)}</span>
                {localize(name)}
              </Button>
            ))}
          </div>
        </section>
        <section className="card-soft space-y-3 p-5">
          <h2 className="text-lg">{tr("Symptômes")}</h2>
          <div className="flex flex-wrap gap-2">
            {symptoms.map((s) => (
              <Button
                type="button"
                className="h-auto min-h-11 whitespace-normal text-left text-xs"
                key={s}
                variant={selected.includes(s) ? "default" : "soft"}
                aria-pressed={selected.includes(s)}
                onClick={() =>
                  setSelected((v) => (v.includes(s) ? v.filter((x) => x !== s) : [...v, s]))
                }
              >
                {localize(s)}
              </Button>
            ))}
          </div>
        </section>
        <section className="card-soft space-y-4 p-5">
          <h2 className="text-lg">{tr("Tension Artérielle & Notes du Journal")}</h2>
          <label className="block space-y-2 text-sm">
            {tr("Tension artérielle")}<Input
              placeholder={tr("118/76")}
              pattern="[0-9]{2,3}/[0-9]{2,3}"
              value={bp}
              onChange={(e) => setBp(e.target.value)}
            />
          </label>
          <label className="block space-y-2 text-sm">
            {tr("Notes du journal")}<Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
        </section>
        <Button className="min-h-11 w-full" type="submit" disabled={busy}>
          {localize(busy ? "Enregistrement…" : "Enregistrer le journal du jour")}
        </Button>
      </form>
      <section className="space-y-3">
        <h2 className="text-xl">{tr("Historique")}</h2>
        {logs.length === 0 && (
          <p className="card-soft p-5 text-sm text-muted-foreground">
            {tr("Votre journal commence ici. Enregistrez votre première journée.")}</p>
        )}
        {logs.map((row) => (
          <article key={row.id} className="card-soft space-y-2 p-4">
            <h3>
              {localize(formatDate(new Date(`${row.entry_date}T12:00:00`)))} · {localize(row.mood)}
            </h3>
            <p className="text-sm text-muted-foreground">
              {localize(row.water_glasses)} {tr("verres ·")}{" "}{localize(row.weight_kg)} {tr("kg")}{localize(row.blood_pressure && ` · ${row.blood_pressure}`)}
            </p>
            {localize(row.symptoms && <p className="text-sm">{localize(row.symptoms)}</p>)}
            {localize(row.notes && <p className="whitespace-pre-wrap text-sm">{localize(row.notes)}</p>)}
            <div className="flex gap-2">
              <Button
                variant="soft"
                className="min-h-11"
                onClick={() => {
                  load(row);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                {tr("Modifier")}</Button>
              <Button
                variant="ghost"
                className="min-h-11 text-destructive"
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm(localize("Supprimer cette entrée du journal ?")))
                    remove.mutate(row.id, {
                      onSuccess: () => {
                        if (editing === row.id) load();
                      },
                    });
                }}
              >
                {tr("Supprimer")}</Button>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}
