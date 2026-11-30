import { useLang, tr, localize, appLocale } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRows, useInsertRow, useDeleteRow, type Insert } from "@/lib/db";
import { usePregnancy } from "@/hooks/use-profile";
import { formatDuration, formatDateTime, toIsoDate } from "@/lib/pregnancy";
import illustration from "@/assets/illustration_baby_peaceful.webp";

export const Route = createFileRoute("/_authenticated/baby")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Journal de bébé — Maman & Bébé" },
      {
        name: "description",
        content: "Tétées, biberons, couches et sommeil : le carnet quotidien de bébé.",
      },
      { property: "og:title", content: "Journal de bébé — Maman & Bébé" },
      { property: "og:description", content: "Tous les petits rythmes de bébé, au même endroit." },
    ],
  }),
  component: Page,
});
const labels: Record<string, string> = {
  NURSING: "Allaitement",
  BOTTLE: "Biberon",
  DIAPER: "Couche",
  SLEEP: "Sommeil",
  PUMPING: "Tire-lait",
  MOM_SLEEP: "Sommeil de maman",
};
function Page() {
  useLang();
  const { momName, dadName } = usePregnancy();
  const rows = useRows("baby_logs", { orderBy: "logged_at" });
  const add = useInsertRow("baby_logs", "Activité enregistrée");
  const remove = useDeleteRow("baby_logs", "Activité supprimée");
  const [compact, setCompact] = useState(false);
  const [date, setDate] = useState(toIsoDate(new Date()));
  const [amount, setAmount] = useState(90);
  const [formula, setFormula] = useState(false);
  const [sleep, setSleep] = useState(60);
  const [pumping, setPumping] = useState("90");
  const [seconds, setSeconds] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [started, setStarted] = useState<number | null>(null);
  const [side, setSide] = useState("LEFT");
  useEffect(() => {
    if (started === null) return;
    const tick = () => setSeconds(elapsed + Math.floor((Date.now() - started) / 1000));
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [started, elapsed]);
  const logs = (rows.data ?? []).filter((r) => toIsoDate(new Date(r.logged_at)) === date);
  const nurseSeconds = logs
    .filter((r) => r.log_type === "NURSING")
    .reduce((n, r) => n + r.duration_seconds, 0);
  const bottleMl = logs.filter((r) => r.log_type === "BOTTLE").reduce((n, r) => n + r.amount_ml, 0);
  const diapers = logs.filter((r) => r.log_type === "DIAPER");
  const wet = diapers.filter((r) => /Wet|Both|Mouillée|Les deux/i.test(r.detail)).length;
  const dirty = diapers.filter((r) => /Dirty|Both|Selle|Les deux/i.test(r.detail)).length;
  const sleepMinutes = Math.floor(
    logs.filter((r) => r.log_type === "SLEEP").reduce((n, r) => n + r.duration_seconds, 0) / 60,
  );
  function save(values: Insert<"baby_logs">) {
    add.mutate({ ...values, logged_at: new Date().toISOString() });
  }
  function toggle(next: string) {
    const current =
      started === null ? seconds : elapsed + Math.floor((Date.now() - started) / 1000);
    setSeconds(current);
    setElapsed(current);
    if (started !== null && side === next) setStarted(null);
    else {
      setSide(next);
      setStarted(Date.now());
    }
  }
  const section = "card-soft space-y-4 p-5";
  return (
    <div className="space-y-5 pb-8">
      <PageHeader title={tr("Journal de bébé")} subtitle={tr("Les petits rythmes, les grands moments")} />
      <section className="soft-gradient flex items-center gap-4 rounded-3xl p-5">
        <img
          src={illustration}
          alt={tr("Nouveau-né")}
          className="h-20 w-20 shrink-0 rounded-full object-cover"
        />
        <div>
          <h2 className="text-xl text-primary">{tr("Carnet de Santé Bébé")}</h2>
          <p className="mt-1 text-sm">
            {tr("Parents :")}{" "}{localize(momName)} & {localize(dadName)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {tr("Alimentation, couches et suivi du rythme de bébé")}</p>
        </div>
      </section>
      <section className="card-soft flex items-center justify-between gap-3 p-4">
        <div>
          <h2 className="text-base">
            {localize(compact ? "Version Compacte (Pédiatre)" : "Version Standard (Outils)")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {localize(compact
              ? "Synthèse journalière pour la visite médicale"
              : "Chronomètres et curseurs d'allaitement")}
          </p>
        </div>
        <Button
          variant="soft"
          className="min-h-11"
          aria-pressed={compact}
          onClick={() => setCompact((v) => !v)}
        >
          {localize(compact ? "Compact ✓" : "Détaillé")}
        </Button>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl">{tr("Bilan du Jour pour Consultation")}</h2>
        <label className="block space-y-2 text-sm">
          {tr("Journée")}<Input
            type="date"
            required
            max={toIsoDate(new Date())}
            value={date}
            onChange={(e) => {
              if (e.target.value) setDate(e.target.value);
            }}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          {[
            ["🤱 Allaitement", `${Math.floor(nurseSeconds / 60)} min`],
            ["🍼 Biberons", `${bottleMl} ml`],
            ["💧 Couches", `${wet} mouillées · ${dirty} selles`],
            ["🌙 Sommeil", `${Math.floor(sleepMinutes / 60)} h ${sleepMinutes % 60} min`],
          ].map(([label, value]) => (
            <div key={label} className="card-soft space-y-2 p-4">
              <p className="text-xs text-muted-foreground">{localize(label)}</p>
              <p className="font-semibold text-primary">{localize(value)}</p>
            </div>
          ))}
        </div>
      </section>
      {compact ? (
        <section className={section}>
          <h2 className="text-lg">{tr("Ajout Rapide 1-Clic")}</h2>
          <p className="text-xs text-muted-foreground">
            {tr("Les ajouts sont enregistrés à l’heure actuelle.")}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={add.isPending}
              variant="soft"
              className="min-h-11"
              onClick={() => save({ log_type: "DIAPER", detail: "Mouillée 💧" })}
            >
              {tr("Mouillée 💧")}</Button>
            <Button
              disabled={add.isPending}
              variant="soft"
              className="min-h-11"
              onClick={() => save({ log_type: "DIAPER", detail: "Selle 💩" })}
            >
              {tr("Selle 💩")}</Button>
            <Button
              disabled={add.isPending}
              variant="soft"
              className="min-h-11"
              onClick={() => save({ log_type: "BOTTLE", detail: "Lait maternel", amount_ml: 90 })}
            >
              {tr("Biberon 90 ml")}</Button>
          </div>
        </section>
      ) : (
        <>
          <section className={section}>
            <h2 className="text-lg">{tr("🤱 Chronomètre d'Allaitement")}</h2>
            <p
              className="text-center font-display text-5xl tabular-nums text-primary"
              role="timer"
              aria-label={tr("Durée de la tétée")}
            >
              {localize(formatDuration(seconds))}
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                ["LEFT", "Sein gauche"],
                ["RIGHT", "Sein droit"],
                ["BOTH", "Les deux"],
              ].map(([value, label]) => (
                <Button
                  key={value}
                  className="min-h-11 flex-1"
                  variant={side === value && started !== null ? "default" : "soft"}
                  aria-pressed={side === value && started !== null}
                  onClick={() => toggle(value!)}
                >
                  {localize(side === value && started !== null ? "Ⅱ " : "▷ ")}
                  {localize(label)}
                </Button>
              ))}
            </div>
            <Button
              className="min-h-11 w-full"
              disabled={seconds < 1 || add.isPending}
              onClick={() => {
                const duration =
                  started === null ? seconds : elapsed + Math.floor((Date.now() - started) / 1000);
                setStarted(null);
                setElapsed(duration);
                setSeconds(duration);
                add.mutate(
                  {
                    log_type: "NURSING",
                    detail:
                      side === "LEFT"
                        ? "Sein gauche"
                        : side === "RIGHT"
                          ? "Sein droit"
                          : "Les deux",
                    duration_seconds: duration,
                    logged_at: new Date().toISOString(),
                  },
                  {
                    onSuccess: () => {
                      setSeconds(0);
                      setElapsed(0);
                    },
                  },
                );
              }}
            >
              {tr("Enregistrer la tétée (")}{localize(formatDuration(seconds))})
            </Button>
          </section>
          <section className={section}>
            <h2 className="text-lg">{tr("🍼 Prise de Biberon")}</h2>
            <p className="text-lg text-primary">
              {localize(amount)} {tr("ml (")}{localize((amount / 29.57).toLocaleString(appLocale(), { maximumFractionDigits: 1 }))}{localize(" ")}
              {tr("oz)")}</p>
            <div className="flex gap-2">
              {[false, true].map((value) => (
                <Button
                  key={String(value)}
                  variant={formula === value ? "default" : "soft"}
                  aria-pressed={formula === value}
                  className="min-h-11"
                  onClick={() => setFormula(value)}
                >
                  {localize(value ? "Lait infantile" : "Lait maternel")}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {[60, 90, 120, 150, 180].map((ml) => (
                <Button
                  key={ml}
                  variant={ml === amount ? "default" : "outline"}
                  className="min-h-11"
                  onClick={() => setAmount(ml)}
                >
                  {localize(ml)} {tr("ml")}</Button>
              ))}
            </div>
            <label className="block space-y-2 text-sm">
              {tr("Quantité (ml)")}<Input
                type="number"
                min={1}
                max={1000}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
              />
            </label>
            <Button
              className="min-h-11 w-full"
              disabled={add.isPending || amount <= 0 || amount > 1000}
              onClick={() =>
                save({
                  log_type: "BOTTLE",
                  detail: formula ? "Lait infantile" : "Lait maternel",
                  amount_ml: amount,
                })
              }
            >
              {tr("Enregistrer le biberon")}</Button>
          </section>
          <section className={section}>
            <h2 className="text-lg">{tr("Changement de Couche")}</h2>
            <div className="flex flex-wrap gap-2">
              {["Mouillée 💧", "Selle 💩", "Les deux 💧💩"].map((detail) => (
                <Button
                  key={detail}
                  variant="soft"
                  className="min-h-11"
                  disabled={add.isPending}
                  onClick={() => save({ log_type: "DIAPER", detail })}
                >
                  {localize(detail)}
                </Button>
              ))}
            </div>
          </section>
          <section className={section}>
            <h2 className="text-lg">{tr("🌙 Sommeil & Siestes")}</h2>
            <p className="text-xs text-muted-foreground">
              {tr("Health Connect est disponible uniquement sur Android — saisie manuelle ici.")}</p>
            <label className="block space-y-3 text-sm">
              {tr("Durée :")}{" "}{localize(sleep)} {tr("minutes (")}{localize((sleep / 60).toLocaleString(appLocale(), { maximumFractionDigits: 1 }))} {tr("heures)")}<input
                className="block min-h-11 w-full accent-primary"
                type="range"
                min={5}
                max={240}
                step={5}
                value={sleep}
                onChange={(e) => setSleep(Number(e.target.value))}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                className="min-h-11"
                disabled={add.isPending}
                onClick={() =>
                  save({
                    log_type: "SLEEP",
                    detail: "Sommeil de bébé",
                    duration_seconds: sleep * 60,
                  })
                }
              >
                {tr("Sommeil de bébé")}</Button>
              <Button
                variant="soft"
                className="min-h-11"
                disabled={add.isPending}
                onClick={() =>
                  save({
                    log_type: "MOM_SLEEP",
                    detail: "Sommeil de maman",
                    duration_seconds: sleep * 60,
                  })
                }
              >
                {tr("Sommeil de maman")}</Button>
            </div>
          </section>
          <form
            className={section}
            onSubmit={(e) => {
              e.preventDefault();
              save({ log_type: "PUMPING", detail: "Tire-lait", amount_ml: Number(pumping) });
            }}
          >
            <h2 className="text-lg">{tr("Tire-lait")}</h2>
            <label className="block space-y-2 text-sm">
              {tr("Quantité tirée (ml)")}<Input
                type="number"
                min={1}
                max={1000}
                required
                value={pumping}
                onChange={(e) => setPumping(e.target.value)}
              />
            </label>
            <Button type="submit" className="min-h-11 w-full" disabled={add.isPending}>
              {tr("Enregistrer")}</Button>
          </form>
        </>
      )}
      <section className="space-y-3">
        <h2 className="text-xl">{tr("Événements Chronologiques (")}{localize(logs.length)})</h2>
        {localize(rows.isPending ? (
          <div className="h-24 animate-pulse rounded-3xl bg-muted" aria-label={tr("Chargement")} />
        ) : rows.isError ? (
          <div role="alert" className={section}>
            {tr("Impossible de charger les activités.")}<Button variant="soft" onClick={() => void rows.refetch()}>
              {tr("Réessayer")}</Button>
          </div>
        ) : logs.length === 0 ? (
          <p className="card-soft p-5 text-sm text-muted-foreground">
            {tr("Aucun événement enregistré pour le moment. Appuyez sur un outil ci-dessus pour noter tétée, biberon ou couche !")}</p>
        ) : (
          logs.map((log) => (
            <article key={log.id} className="card-soft space-y-2 p-4">
              <p className="text-xs text-muted-foreground">
                {localize(formatDateTime(new Date(log.logged_at)))}
              </p>
              <h3>
                {localize(labels[log.log_type] ?? log.log_type)} — {localize(log.detail)}
              </h3>
              {log.duration_seconds > 0 && (
                <p className="text-sm">
                  {tr("Durée :")}{" "}{localize(Math.floor(log.duration_seconds / 60))}{tr("m")}{" "}{localize(log.duration_seconds % 60)}{tr("s")}</p>
              )}
              {localize(log.amount_ml > 0 && <p className="text-sm">{tr("Quantité :")}{" "}{localize(log.amount_ml)} {tr("ml")}</p>)}
              {localize(log.notes && <p className="whitespace-pre-wrap text-sm">{localize(log.notes)}</p>)}
              <Button
                variant="ghost"
                className="min-h-11 text-destructive"
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm(localize("Supprimer cette activité ?"))) remove.mutate(log.id);
                }}
              >
                {tr("Supprimer")}</Button>
            </article>
          ))
        ))}
      </section>
    </div>
  );
}
