import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";
import { PregnantDashboard } from "@/components/pregnant/PregnantDashboard";
import { tr, useLang } from "@/lib/i18n";

const title = "Pregnant — Maman & Bébé";
const description = "Fatou's confirmed pregnancy: daily medications, appointments, care contacts, timeline, nutrition, and safety guidance.";

export const Route = createFileRoute("/_authenticated/pregnant")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PregnantPage,
});

function PregnantPage() {
  useLang();
  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-8 animate-rise">
      <PageHeader title={tr("Grossesse", "Pregnant")} subtitle={tr("Votre suivi confirmé, jour après jour", "Your confirmed care, day by day")} />
      <PregnantDashboard />
    </div>
  );
}
