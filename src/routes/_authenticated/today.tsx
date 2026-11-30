import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, Download, Share2, CalendarHeart, ShieldCheck, Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { PhotoAlbumsCarousel } from "@/components/today/PhotoAlbumsCarousel";
import { AppointmentAddOn } from "@/components/today/AppointmentAddOn";
import { StackedWalletCard } from "@/components/today/StackedWalletCard";
import {
  PregnancyCountdownHeroCard,
  MonthlyPregnancyTracker,
  InteractiveAudioGrowthView,
  PregnancyMilestoneTimeline,
} from "@/components/today/PregnancyOverview";
import { BumpPhotoStudioCard } from "@/components/today/BumpPhotoStudioCard";
import { BumpPhotoJournal } from "@/components/fetal/BumpPhotoJournal";
import { NextFourLiveQueue } from "@/components/today/NextFourLiveQueue";
import { MedicalContactBook } from "@/components/contacts/MedicalContactBook";
import { MaternityEmergencyBanner } from "@/components/contacts/MaternityEmergencyBanner";
import { NotebookAndVoiceHub } from "@/components/journal/NotebookAndVoiceHub";
import { FetalDevelopmentVideoPlayer } from "@/components/today/FetalDevelopmentVideoPlayer";
import { GlycemiaTrackerDialog } from "@/components/glycemia/GlycemiaTrackerDialog";
import { exportCareDirectoryPdf } from "@/components/today/careDirectoryPdf";
import { usePregnancy } from "@/hooks/use-profile";
import { useRows, useUpdateRow } from "@/lib/db";
import { formatDateTime, toIsoDate } from "@/lib/pregnancy";
import { tr, useLang, localize, appLocale } from "@/lib/i18n";
const description =
  "Votre grossesse au quotidien : développement de bébé, prochaines étapes, rendez-vous et souvenirs.";
export const Route = createFileRoute("/_authenticated/today")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Accueil — Maman & Bébé" },
      { name: "description", content: description },
      { property: "og:title", content: "Accueil — Maman & Bébé" },
      { property: "og:description", content: description },
    ],
  }),
  component: TodayPage,
});
const actions = [
  ["/expenses", "💶", "Dépenses & PDF", "Reçus et remboursements"],
  ["/wallet", "🪪", "Portefeuille ID", "Cartes & scan"],
  ["/pregnant", "🤰", "Grossesse", "Suivi confirmé & quotidien"],
  ["/bag", "🎒", "Valise Maternité", "Jour J & liste achats"],
  ["/newborn", "🤱", "Guide 1er Bébé", "Pas-à-pas première fois"],
  ["/checklist", "✅", "Mon plan", "Préparer l’arrivée"],
  ["/knowledge", "📚", "Savoirs", "Articles & conseils"],
  ["/roadmap", "🌱", "Étapes bébé", "Grandir ensemble"],
] as const;
function TodayPage() {
  useLang();
  const p = usePregnancy();
  const [date, setDate] = useState(toIsoDate(new Date()));
  const [glycemia, setGlycemia] = useState(false);
  const appointments = useRows("appointments", { orderBy: "scheduled_at", ascending: true });
  const contacts = useRows("medical_contacts");
  const logs = useRows("pregnancy_logs", { orderBy: "logged_at" });
  const kicks = useRows("kick_sessions");
  const toggle = useUpdateRow("appointments");
  const next = appointments.data?.find((a) => !a.is_completed);
  const latestWeight = logs.data?.find((l) => l.weight_kg !== null)?.weight_kg;
  async function exportCare(share: boolean) {
    if (appointments.isError || contacts.isError) {
      toast.error(localize("Impossible de charger le carnet de suivi"));
      return;
    }
    try {
      await exportCareDirectoryPdf(
        contacts.data ?? [],
        appointments.data ?? [],
        p.week,
        p.due,
        share,
      );
    } catch {
      toast.error(localize("Échec de la génération du PDF"));
    }
  }
  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-24 animate-rise">
      <MaternityEmergencyBanner />
      <PageHeader
        title={localize(`${tr("Bonjour", "Hello")} ${p.momName} ♡`)}
        subtitle={localize(new Date()
          .toLocaleDateString(appLocale(), { weekday: "long", day: "numeric", month: "long" })
          .toUpperCase())}
      />
      <Link to="/search" aria-label={tr("Recherche intelligente", "Smart search")} className="flex h-12 items-center gap-2 rounded-2xl border border-border bg-card px-4 text-sm text-muted-foreground transition-colors hover:border-primary/40">
        <Search className="size-4 text-primary" />
        {tr("Rechercher notes, contacts, médicaments…", "Search notes, contacts, medications…")}
      </Link>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="soft" size="sm">
          <Link to="/medication-safety"><ShieldCheck className="size-4" />{tr("Sécurité Médicaments & Santé", "Medication & Health Safety")}</Link>
        </Button>
        <a
          href="#carnet-contacts"
          className="rounded-full border border-border bg-card px-3 py-1.5 text-sm"
        >
          {tr("📇 Contacts santé")}
        </a>
        <a
          href="#carnet-notes"
          className="rounded-full border border-border bg-card px-3 py-1.5 text-sm"
        >
          {tr("📝 Notes & mémos")}
        </a>
      </div>
      <PregnancyCountdownHeroCard />
      <StackedWalletCard />
      <NextFourLiveQueue />
      <MedicalContactBook />
      <BumpPhotoStudioCard />
      <PhotoAlbumsCarousel />
      <MonthlyPregnancyTracker selectedDate={date} onDateSelected={setDate} />
      <AppointmentAddOn />
      <InteractiveAudioGrowthView />
      <PregnancyMilestoneTimeline />
      <section className="card-soft space-y-4 p-5">
        <div className="flex items-center gap-2">
          <CalendarHeart className="size-5 text-primary" />
          <h2 className="text-lg">{tr("Prochains rendez-vous médicaux")}</h2>
        </div>
        {localize(appointments.isLoading ? (
          <p role="status" className="animate-pulse-soft text-sm">
            {tr("Chargement…")}
          </p>
        ) : appointments.isError ? (
          <p role="alert" className="text-sm text-alert">
            {tr("Impossible de charger vos rendez-vous.")}</p>
        ) : next ? (
          <div className="rounded-2xl bg-muted p-4">
            <h3>{localize(next.title)}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {localize(formatDateTime(next.scheduled_at))}
              <br />
              {localize(next.doctor_name)} {localize(next.location)}
            </p>
            <label className="mt-3 flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={next.is_completed}
                disabled={toggle.isPending}
                onChange={(e) =>
                  toggle.mutate({ id: next.id, values: { is_completed: e.target.checked } })
                }
              />
              {tr("Marquer comme terminé")}</label>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            {tr("Aucun rendez-vous à venir. Planifiez votre prochaine consultation.")}</p>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" asChild>
            <Link to="/agenda">{tr("Voir l’agenda / Ajouter")}</Link>
          </Button>
          <Button
            variant="outline"
            disabled={appointments.isLoading || contacts.isLoading}
            onClick={() => void exportCare(false)}
          >
            <Download className="size-4" />
            {tr("Carnet PDF")}</Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={tr("Partager le carnet de suivi")}
            disabled={appointments.isLoading || contacts.isLoading}
            onClick={() => void exportCare(true)}
          >
            <Share2 className="size-4" />
          </Button>
        </div>
      </section>
      <section className="card-soft space-y-4 p-5">
        <p className="text-xs tracking-widest text-muted-foreground">{tr("LE VOYAGE D’AUJOURD’HUI")}</p>
        <h2 className="text-xl">
          {localize(p.isTwin ? "Nos bébés" : tr("Bébé"))} {tr("· Semaine")}{" "}{localize(p.week)} {tr("· Trimestre")}{" "}{localize(p.trimester)}
        </h2>
        <div className="grid grid-cols-3 gap-2">
          <Link to="/week" className="rounded-2xl bg-muted p-3 text-center">
            <span className="text-3xl">{localize(p.comparison.emoji)}</span>
            <p className="mt-2 text-xs">{localize(p.comparison.title)}</p>
            <p className="text-xs text-muted-foreground">~{localize(p.weekData.lengthCm)} {tr("cm")}</p>
          </Link>
          <Link to="/log" className="rounded-2xl bg-muted p-3 text-center">
            <span className="text-3xl">⚖️</span>
            <p className="mt-2 text-xs">
              {localize(latestWeight == null ? "Saisir mon poids" : `${latestWeight} kg`)}
            </p>
            <p className="text-xs text-muted-foreground">{tr("Poids maternel")}</p>
          </Link>
          <Link to="/kicks" className="rounded-2xl bg-muted p-3 text-center">
            <span className="text-3xl">🦶</span>
            <p className="mt-2 text-xs">{tr("10 Coups")}</p>
            <p className="text-xs text-muted-foreground">{tr("Objectif quotidien")}</p>
          </Link>
        </div>
        <Button asChild>
          <Link to="/week">{tr("Explorer ma semaine")}</Link>
        </Button>
        <p className="text-xs text-muted-foreground">
          {tr("Health Connect est disponible uniquement sur Android — saisie manuelle ici.")}
        </p>
        {localize(p.isTwin && <p className="rounded-xl bg-accent p-3 text-sm">{localize(p.weekData.twinAdvice)}</p>)}
      </section>
      <div className="grid gap-5 md:grid-cols-2 md:items-start">
        <FetalDevelopmentVideoPlayer />
        <BumpPhotoJournal />
      </div>
      <NotebookAndVoiceHub compact />
      <Link to="/couple" className="card-soft block p-5">
        <h2 className="text-lg">
          {tr("💑 Espace Couple ·")}{" "}{localize(p.momName)} & {localize(p.dadName)}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {tr("Chrono contractions 5-1-1 · Guide Papa")}{" "}{localize(p.dadName)} {tr("· Idées Prénoms")}</p>
      </Link>
      <section>
        <h2 className="mb-3 text-xl">{tr("À portée de main")}</h2>
        <div className="grid grid-cols-2 gap-3">
          {actions.map(([to, emoji, title, subtitle]) => (
            <Link
              key={to}
              to={to}
              className="card-soft min-h-28 p-4 transition-colors hover:bg-accent"
            >
              <span className="text-2xl">{localize(emoji)}</span>
              <h3 className="mt-2 text-sm">{localize(title)}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{localize(subtitle)}</p>
            </Link>
          ))}
          <button
            className="card-soft min-h-28 p-4 text-left hover:bg-accent"
            onClick={() => setGlycemia(true)}
          >
            <span className="text-2xl">🩸</span>
            <h3 className="mt-2 text-sm">{tr("Carnet Glycémie")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{tr("Télécharger PDF officiel")}</p>
          </button>
          <Link className="card-soft min-h-28 p-4 hover:bg-accent" to="/stats">
            <span className="text-2xl">📈</span>
            <h3 className="mt-2 text-sm">{tr("Statistiques")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{tr("Votre suivi en un regard")}</p>
          </Link>
        </div>
      </section>
      <section className="card-soft p-5">
        <h2 className="text-lg">{tr("Récemment enregistré")}</h2>
        <div className="mt-3 grid grid-cols-3 gap-3 text-center text-xs">
          <Link to="/log" className="rounded-xl bg-muted p-3">
            ⚖️<p className="mt-2">{localize(latestWeight == null ? "Aucun poids" : `${latestWeight} kg`)}</p>
          </Link>
          <Link to="/kicks" className="rounded-xl bg-muted p-3">
            🦶<p className="mt-2">{localize(kicks.data?.length ?? 0)} {tr("séances")}</p>
          </Link>
          <Link to="/baby" className="rounded-xl bg-muted p-3">
            🍼<p className="mt-2">{tr("Soins Bébé")}</p>
          </Link>
        </div>
      </section>
      <GlycemiaTrackerDialog open={glycemia} onOpenChange={setGlycemia} />
    </div>
  );
}
