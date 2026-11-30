import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, Download, Bell, Footprints, Timer, BookOpen, CalendarHeart, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/app/PageHeader";
import { ToolsTour } from "@/components/tools/ToolsTour";
import { useToolReminders } from "@/hooks/use-tool-reminders";
import { useRows } from "@/lib/db";
import { useLang } from "@/lib/i18n";
import { toIsoDate, formatDate, formatDateTime, daysRemaining, gestationalWeek } from "@/lib/pregnancy";
import { exportPregnancySummary } from "@/lib/pregnancy-summary";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

const title = "Outils de grossesse — Maman & Bébé";
const description = "Compte à rebours, rappels de rendez-vous, suivi du poids et de la tension, compteurs et synthèse de grossesse PDF.";
export const Route = createFileRoute("/_authenticated/pregnancy-tools")({
  head: () => ({ meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: PregnancyTools,
});
function PregnancyTools() {
  const lang = useLang();
  const t = (fr: string, en: string) => lang === "fr" ? fr : en;
  const { pregnancy: p, appointments, ivf, now, reminders, preferences, ready, save, space } = useToolReminders();
  const contacts = useRows("medical_contacts", { orderBy: "name", ascending: true });
  const checklist = useRows("checklist_items");
  const logs = useRows("pregnancy_logs", { orderBy: "entry_date" });
  const qc = useQueryClient();
  const [tour, setTour] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [refillDate, setRefillDate] = useState("");
  const [refillBusy, setRefillBusy] = useState(false);
  const [permissionMessage, setPermissionMessage] = useState("");
  useEffect(() => { if (ready && !preferences.tourSeen) setTour(true); }, [ready, preferences.tourSeen]);
  const queries = [appointments, contacts, checklist, logs, ivf];
  const canExport = queries.every(query => query.isSuccess) && Boolean(p.profile);
  const week = gestationalWeek(p.transfer, p.embryoAge, new Date(now));
  const days = daysRemaining(p.due, new Date(now));
  async function exportPdf() {
    if (!canExport) return;
    setExporting(true);
    try { await exportPregnancySummary({ name: p.momName, partner: p.dadName, week, days, due: toIsoDate(p.due), transfer: toIsoDate(p.transfer), generatedAt: new Date().toISOString(), appointments: appointments.data ?? [], contacts: contacts.data ?? [], logs: logs.data ?? [], checklist: checklist.data ?? [], ivf: ivf.data ?? null }, lang); }
    catch { toast.error(t("Impossible de générer le PDF.", "Could not generate the PDF.")); }
    finally { setExporting(false); }
  }
  async function enableBrowser(value: boolean) {
    if (!value) { save({ browser: false }); setPermissionMessage(""); return; }
    if (!("Notification" in window)) { setPermissionMessage(t("Ce navigateur ne prend pas en charge les alertes. Les rappels restent disponibles ici.", "This browser does not support alerts. Reminders remain available here.")); return; }
    if (window.self !== window.top) { setPermissionMessage(t("Ouvrez l'application dans son propre onglet pour autoriser les alertes.", "Open the app in its own tab to allow alerts.")); return; }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setPermissionMessage(t("Alertes non autorisées. Vous pouvez changer ce choix dans les réglages du navigateur.", "Alerts not allowed. You can change this in your browser settings.")); return; }
      save({ browser: true }); setPermissionMessage(t("Alertes activées pendant que l'application est ouverte.", "Alerts enabled while the app is open."));
    } catch { setPermissionMessage(t("Alertes indisponibles sur cet appareil.", "Alerts unavailable on this device.")); }
  }
  return <div className="space-y-5 pb-8">
    <Button asChild variant="ghost" size="sm"><Link to="/today"><ArrowLeft className="size-4" />{t("Accueil", "Home")}</Link></Button>
    <PageHeader title={t("Outils de grossesse", "Pregnancy tools")} subtitle={t("Votre suivi, à votre rythme", "Your tracking, at your own pace")} action={<Button variant="outline" size="icon" disabled={!canExport || exporting} title={t("Synthèse de grossesse PDF", "Pregnancy summary PDF")} aria-label={t("Synthèse de grossesse PDF", "Pregnancy summary PDF")} onClick={() => void exportPdf()}><Download className="size-5" /></Button>} />
    <section className="border-y border-border py-5"><p className="text-sm text-primary">{t("Semaine", "Week")} {week}</p><h2 className="mt-2 text-3xl">{days} {t("jours avant la rencontre", "days until baby")}</h2><p className="mt-2 text-sm text-muted-foreground">{t("Terme prévu", "Expected due date")} · {formatDate(p.due)}</p><progress className="mt-4 h-2 w-full accent-primary" aria-label={t("Progression de grossesse", "Pregnancy progress")} max={280} value={Math.max(0, Math.min(280, 280 - days))} /></section>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {[{ to: "/health-tracking", icon: Activity, label: t("Poids & tension", "Weight & blood pressure") }, { to: "/kicks", icon: Footprints, label: t("Compteur de mouvements", "Kick counter") }, { to: "/contraction-timer", icon: Timer, label: t("Chrono contractions", "Contraction timer") }, { to: "/agenda", icon: CalendarHeart, label: t("Rendez-vous", "Appointments") }].map(item => <Button asChild variant="outline" className="h-auto min-h-14 justify-start whitespace-normal text-left" key={item.label}><Link to={item.to}><item.icon className="size-5 shrink-0 text-primary" />{item.label}</Link></Button>)}
    </div>
    <section className="space-y-3 border-t border-border pt-5"><div className="flex items-center gap-2"><Bell className="size-5 text-primary" /><h2 className="text-xl">{t("Vos rappels", "Your reminders")}</h2></div>
      {appointments.isPending && <p role="status">{t("Chargement…", "Loading…")}</p>}
      {(appointments.isError || ivf.isError) && <p role="alert" className="text-sm text-alert">{t("Certains rappels n'ont pas pu être chargés.", "Some reminders could not be loaded.")}</p>}
      {reminders.map(reminder => <article key={reminder.id} className="rounded-lg border border-border bg-card p-4"><h3 className="text-sm font-semibold">{reminder.title}</h3><p className="mt-1 break-words text-sm text-muted-foreground">{reminder.body}</p>{reminder.path === "/agenda" && <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(appointments.data?.find(row => reminder.id === `appointment:${row.id}:${row.scheduled_at}`)?.scheduled_at ?? new Date(now))}</p>}<Button asChild variant="ghost" size="sm" className="mt-2"><Link to={reminder.path}>{t("Ouvrir", "Open")}</Link></Button></article>)}
      {appointments.isSuccess && reminders.length === 0 && <p className="text-sm text-muted-foreground">{t("Aucun rappel actif pour le moment.", "No active reminders right now.")}</p>}
      <div className="divide-y divide-border">
        {([ ["appointments", t("Rendez-vous dans les 48 heures", "Appointments within 48 hours")], ["weekly", t("Nouvelle semaine de grossesse", "New pregnancy week")], ["refill", t("Renouvellement de traitement", "Medication refill")]] as const).map(([key, label]) => <label key={key} className="flex min-h-14 items-center justify-between gap-4 py-3 text-sm">{label}<Switch checked={preferences[key]} disabled={!ready} onCheckedChange={value => save({ [key]: value })} /></label>)}
        <label className="flex min-h-14 items-center justify-between gap-4 py-3 text-sm">{t("Alertes pendant que l'application est ouverte", "Alerts while the app is open")}<Switch checked={preferences.browser} disabled={!ready} onCheckedChange={value => void enableBrowser(value)} /></label>
      </div>
      {permissionMessage && <p role="status" className="text-sm text-muted-foreground">{permissionMessage}</p>}
      <p className="text-xs text-muted-foreground">{t("Les alertes de cet appareil n'incluent aucun détail médical. Les notifications lorsque l'application est fermée et les e-mails ne sont pas encore connectés.", "Device alerts do not include medical details. Notifications when the app is closed and emails are not connected yet.")}</p>
      {preferences.refill && <form className="space-y-3 border-t border-border pt-4" onSubmit={event => {
        event.preventDefault(); if (!refillDate || !space) return;
        setRefillBusy(true);
        void (async () => {
          try {
            const { error } = await supabase.from("ivf_state").upsert({ user_id: space.ownerId, refill_date: refillDate, refill_enabled: true }, { onConflict: "user_id" });
            if (error) throw error;
            await Promise.all([qc.invalidateQueries({ queryKey: ["ivf-state"] }), qc.invalidateQueries({ queryKey: ["tools-ivf"] })]);
            toast.success(t("Date de renouvellement enregistrée", "Refill date saved")); setRefillDate("");
          } catch { toast.error(t("Impossible d'enregistrer le renouvellement.", "Could not save the refill date.")); }
          finally { setRefillBusy(false); }
        })();
      }}><p className="text-sm">{t("Date enregistrée", "Saved date")}: {ivf.data?.refill_date || "—"}</p><label className="block space-y-2 text-sm">{t("Date du renouvellement", "Refill date")}<Input type="date" required value={refillDate} disabled={refillBusy} onChange={event => setRefillDate(event.target.value)} /></label><Button disabled={refillBusy || !ivf.isSuccess}>{t("Enregistrer la date", "Save date")}</Button></form>}
    </section>
    <section className="space-y-3 border-t border-border pt-5"><h2 className="text-xl">{t("Pour la consultation", "For your clinic visit")}</h2><Button variant="soft" className="h-auto min-h-12 whitespace-normal" onClick={() => void exportPdf()} disabled={!canExport || exporting}><Download className="size-4 shrink-0" />{exporting ? t("Préparation…", "Preparing…") : t("Télécharger la synthèse de grossesse", "Download pregnancy summary")}</Button>
      {queries.some(query => query.isError) && <Button variant="ghost" onClick={() => { for (const query of queries) void query.refetch(); }}>{t("Recharger les données pour le PDF", "Reload data for the PDF")}</Button>}
    </section>
    <Button variant="ghost" onClick={() => setTour(true)}><BookOpen className="size-4" />{t("Découvrir mon application", "Explore my app")}</Button>
    <ToolsTour open={tour} onClose={() => { setTour(false); save({ tourSeen: true }); }} />
  </div>;
}