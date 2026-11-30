import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Pencil, Activity } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRows, useInsertRow, useUpdateRow, type Row } from "@/lib/db";
import { useLang } from "@/lib/i18n";
import { toIsoDate, formatDate } from "@/lib/pregnancy";
import { measurementPatch, pressureValues } from "@/lib/pregnancy-tools";

const title = "Poids & tension — Maman & Bébé";
const description = "Suivi partagé du poids et de la tension artérielle pendant la grossesse, historique et courbes.";
export const Route = createFileRoute("/_authenticated/health-tracking")({
  head: () => ({ meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: HealthTracking,
});
function HealthTracking() {
  const lang = useLang();
  const t = (fr: string, en: string) => lang === "fr" ? fr : en;
  const logs = useRows("pregnancy_logs", { orderBy: "entry_date" });
  const insert = useInsertRow("pregnancy_logs");
  const update = useUpdateRow("pregnancy_logs");
  const [date, setDate] = useState(toIsoDate(new Date()));
  const [weight, setWeight] = useState("");
  const [sys, setSys] = useState("");
  const [dia, setDia] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [chart, setChart] = useState("weight");
  const [error, setError] = useState("");
  const [online, setOnline] = useState(true);
  // Saving uses the same owner-scoped journal records; nothing is removed from the existing journal.
  const busy = insert.isPending || update.isPending;
  function load(row: Row<"pregnancy_logs">) {
    setEditing(row.id); setDate(row.entry_date); setWeight(row.weight_kg > 0 ? String(row.weight_kg) : "");
    const bp = pressureValues(row.blood_pressure); setSys(bp ? String(bp.systolic) : ""); setDia(bp ? String(bp.diastolic) : ""); setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const entries = (logs.data ?? []).filter(row => row.weight_kg > 0 || pressureValues(row.blood_pressure));
  const data = [...entries].reverse().map(row => ({ date: row.entry_date, weight: row.weight_kg > 0 ? row.weight_kg : null, systolic: pressureValues(row.blood_pressure)?.systolic ?? null, diastolic: pressureValues(row.blood_pressure)?.diastolic ?? null }));
  return <div className="space-y-5 pb-8">
    <Button variant="ghost" size="sm" asChild><Link to="/pregnancy-tools"><ArrowLeft className="size-4" />{t("Outils de grossesse", "Pregnancy tools")}</Link></Button>
    <PageHeader title={t("Poids & tension", "Weight & blood pressure")} icon={<Activity />} subtitle={t("Votre suivi partagé", "Your shared health log")} />
    <form className="space-y-4 border-y border-border py-5" onSubmit={event => {
      event.preventDefault(); setError("");
      if (!navigator.onLine) { setOnline(false); setError(t("Reconnectez-vous pour enregistrer. Vos mesures restent dans le formulaire.", "Reconnect to save. Your measurements remain in the form.")); return; }
      setOnline(true);
      try {
        const patch = measurementPatch(weight, sys, dia);
        const row = editing ? logs.data?.find(item => item.id === editing) : logs.data?.find(item => item.entry_date === date);
        const onSuccess = () => { toast.success(t("Mesures enregistrées", "Measurements saved")); setEditing(null); setWeight(""); setSys(""); setDia(""); };
        if (row) update.mutate({ id: row.id, values: patch }, { onSuccess });
        else insert.mutate({ ...patch, entry_date: date, logged_at: new Date().toISOString() }, { onSuccess });
      } catch { setError(t("Saisissez un poids valide ou une tension complète, avec la systolique supérieure à la diastolique.", "Enter a valid weight or complete blood pressure, with systolic above diastolic.")); }
    }}>
      <h2 className="text-lg">{editing ? t("Modifier les mesures", "Edit measurements") : t("Nouvelle mesure", "New measurement")}</h2>
      <label className="block space-y-2 text-sm">{t("Date", "Date")}<Input type="date" required max={toIsoDate(new Date())} value={date} disabled={busy || editing !== null} onChange={event => setDate(event.target.value)} /></label>
      <label className="block space-y-2 text-sm">{t("Poids (kg)", "Weight (kg)")}<Input type="number" min="0.1" max="500" step="0.1" inputMode="decimal" value={weight} disabled={busy} onChange={event => setWeight(event.target.value)} /></label>
      <div className="grid grid-cols-2 gap-3"><label className="block space-y-2 text-sm">{t("Systolique (mmHg)", "Systolic (mmHg)")}<Input type="number" min="10" max="300" inputMode="numeric" value={sys} disabled={busy} onChange={event => setSys(event.target.value)} /></label>
        <label className="block space-y-2 text-sm">{t("Diastolique (mmHg)", "Diastolic (mmHg)")}<Input type="number" min="10" max="200" inputMode="numeric" value={dia} disabled={busy} onChange={event => setDia(event.target.value)} /></label></div>
      {error && <p role="alert" className="text-sm text-alert">{error}</p>}
      {!online && <p className="text-xs text-muted-foreground">{t("La lecture des données déjà chargées reste disponible hors ligne.", "Previously loaded records remain available offline.")}</p>}
      <div className="flex flex-wrap gap-2"><Button type="submit" disabled={busy || !logs.isSuccess}>{busy ? t("Enregistrement…", "Saving…") : t("Enregistrer les mesures", "Save measurements")}</Button>
        {editing && <Button type="button" variant="ghost" disabled={busy} onClick={() => { setEditing(null); setWeight(""); setSys(""); setDia(""); }}>{t("Annuler", "Cancel")}</Button>}</div>
    </form>
    <p className="text-sm text-muted-foreground">{t("Ces courbes ne posent pas de diagnostic. Pour une mesure inhabituelle ou des symptômes inquiétants, contactez votre équipe médicale et suivez ses consignes.", "These charts do not diagnose conditions. For unusual readings or concerning symptoms, contact your medical team and follow its instructions.")}</p>
    <Tabs value={chart} onValueChange={setChart}><TabsList className="grid w-full grid-cols-2"><TabsTrigger value="weight">{t("Poids", "Weight")}</TabsTrigger><TabsTrigger value="pressure">{t("Tension", "Blood pressure")}</TabsTrigger></TabsList></Tabs>
    {data.length ? <div className="h-64 w-full min-w-0" role="img" aria-label={chart === "weight" ? t("Courbe du poids", "Weight chart") : t("Courbe de tension", "Blood pressure chart")}><ResponsiveContainer width="100%" height="100%"><LineChart data={data} margin={{ left: -20, right: 12 }}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="date" tickFormatter={formatDate} minTickGap={60} /><YAxis domain={["auto", "auto"]} /><Tooltip labelFormatter={value => formatDate(String(value))} /><Line dataKey="weight" hide={chart !== "weight"} name={t("Poids (kg)", "Weight (kg)")} stroke="var(--chart-1)" strokeWidth={2} connectNulls /><Line dataKey="systolic" hide={chart !== "pressure"} name={t("Systolique", "Systolic")} stroke="var(--chart-1)" strokeWidth={2} connectNulls /><Line dataKey="diastolic" hide={chart !== "pressure"} name={t("Diastolique", "Diastolic")} stroke="var(--chart-2)" strokeWidth={2} connectNulls /></LineChart></ResponsiveContainer></div> : <p className="py-6 text-center text-muted-foreground">{t("Aucune mesure enregistrée.", "No measurements saved.")}</p>}
    <section className="space-y-3"><h2 className="text-xl">{t("Historique", "History")}</h2>
      {logs.isPending && <p role="status">{t("Chargement…", "Loading…")}</p>}
      {logs.isError && <Button variant="outline" onClick={() => void logs.refetch()}>{t("Réessayer", "Retry")}</Button>}
      {entries.map(row => <article className="flex items-center gap-3 rounded-lg border border-border bg-card p-4" key={row.id}><div className="min-w-0 flex-1"><h3 className="text-sm font-semibold">{formatDate(row.entry_date)}</h3><p className="mt-1 text-sm">{row.weight_kg > 0 ? `${row.weight_kg} kg` : "—"}{row.blood_pressure ? ` · ${row.blood_pressure} mmHg` : ""}</p></div><Button size="icon" variant="ghost" aria-label={t("Modifier les mesures", "Edit measurements")} title={t("Modifier les mesures", "Edit measurements")} disabled={busy} onClick={() => load(row)}><Pencil className="size-4" /></Button></article>)}
    </section>
  </div>;
}