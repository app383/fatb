import { useLang } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { RoadmapPage } from "@/components/plan/RoadmapPage";

export const Route = createFileRoute("/_authenticated/roadmap")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Roadmap 24 Mois Bébé — Maman & Bébé" },
      {
        name: "description",
        content:
          "Découvrez les étapes du développement de bébé de 0 à 24 mois et validez ses jalons.",
      },
      { property: "og:title", content: "Roadmap 24 Mois Bébé — Maman & Bébé" },
      {
        property: "og:description",
        content:
          "Découvrez les étapes du développement de bébé de 0 à 24 mois et validez ses jalons.",
      },
    ],
  }),
  component: Page,
});

function Page() {
  useLang();
  return <RoadmapPage />;
}
