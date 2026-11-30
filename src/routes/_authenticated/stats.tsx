import { createFileRoute } from "@tanstack/react-router";
import { PregnancyStats } from "@/components/stats/PregnancyStats";
export const Route = createFileRoute("/_authenticated/stats")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Statistiques — Maman & Bébé" },
      {
        name: "description",
        content: "Poids, hydratation, humeurs et mouvements de bébé : vos tendances.",
      },
      { property: "og:title", content: "Statistiques — Maman & Bébé" },
      {
        property: "og:description",
        content: "Votre grossesse en chiffres, à partir de vos données enregistrées.",
      },
    ],
  }),
  component: PregnancyStats,
});
