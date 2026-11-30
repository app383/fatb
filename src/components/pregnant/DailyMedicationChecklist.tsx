import { Check, Clock3, Pill, Syringe, TriangleAlert } from "lucide-react";
import { DAILY_MEDICATIONS } from "@/lib/content/pregnant-dashboard";
import { useDeleteRow, useInsertRow, useRows } from "@/lib/db";
import { formatDateLong, toIsoDate } from "@/lib/pregnancy";
import { tr, useLang } from "@/lib/i18n";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

export function DailyMedicationChecklist() {
  const lang = useLang() === "en" ? "EN" : "FR";
  const today = toIsoDate(new Date());
  const rows = useRows("medication_checkmarks", { orderBy: "created_at" });
  const insert = useInsertRow("medication_checkmarks");
  const remove = useDeleteRow("medication_checkmarks", "");
  const todaysRows = (rows.data ?? []).filter(row => row.check_date === today);
  const busy = insert.isPending || remove.isPending;

  function toggle(id: string) {
    const existing = todaysRows.find(row => row.medication_id === id);
    if (existing) remove.mutate(existing.id);
    else insert.mutate({ check_date: today, medication_id: id });
  }

  return (
    <section className="card-soft space-y-4 p-4 sm:p-5" aria-labelledby="daily-medication-title">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary"><Clock3 className="size-4" />{tr("Chaque jour", "Every day")}</p>
          <h2 id="daily-medication-title" className="mt-1 text-xl">{tr("Traitements quotidiens", "Daily Medications")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{tr("Jusqu'au sevrage des semaines 8–10", "Until Weeks 8–10 weaning")} · {formatDateLong(today)}</p>
        </div>
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">{todaysRows.length}/{DAILY_MEDICATIONS.length}</span>
      </div>

      <div className="space-y-2">
        {DAILY_MEDICATIONS.map(medication => {
          const checked = todaysRows.some(row => row.medication_id === medication.id);
          const Icon = medication.kind === "injection" ? Syringe : Pill;
          return (
            <label key={medication.id} htmlFor={`medication-${medication.id}`} className={`flex min-h-20 cursor-pointer items-start gap-3 rounded-2xl border p-3 transition ${checked ? "border-primary/30 bg-accent" : "border-border bg-background"}`}>
              <Checkbox id={`medication-${medication.id}`} className="mt-1 size-5" checked={checked} disabled={!rows.isSuccess || busy} onCheckedChange={() => toggle(medication.id)} />
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-primary"><Icon className="size-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-primary">{medication.time[lang]}</span>
                <span className={`mt-0.5 block text-sm font-semibold ${checked ? "text-muted-foreground line-through" : ""}`}>{medication.title[lang]}</span>
                <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{medication.detail[lang]}</span>
              </span>
              {checked && <Check className="mt-1 size-5 shrink-0 text-success" aria-label={tr("Pris", "Taken")} />}
            </label>
          );
        })}
      </div>

      {rows.isPending && <p role="status" className="text-sm text-muted-foreground">{tr("Chargement des prises…", "Loading checkmarks…")}</p>}
      {rows.isError && <div role="alert" className="text-sm text-alert">{tr("Impossible de charger les prises partagées.", "Unable to load shared checkmarks.")} <Button variant="ghost" size="sm" onClick={() => void rows.refetch()}>{tr("Réessayer", "Retry")}</Button></div>}
      <p className="text-xs text-muted-foreground">{tr("Les coches sont partagées avec votre partenaire et repartent à zéro chaque jour.", "Checkmarks are shared with your partner and reset each day.")}</p>

      <div className="flex items-start gap-3 rounded-2xl bg-alert-container p-4 text-alert">
        <TriangleAlert className="mt-0.5 size-5 shrink-0" />
        <p className="text-sm font-semibold leading-relaxed">{tr("N'arrêtez, ne sautez et ne modifiez jamais les doses avant que l'équipe du Dr Brauer donne les dates exactes de sevrage.", "Never stop, skip, or change doses until Dr. Brauer's team gives exact weaning dates.")}</p>
      </div>
    </section>
  );
}
