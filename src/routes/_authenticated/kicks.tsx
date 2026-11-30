import { createFileRoute } from "@tanstack/react-router";
import { MovementTimers } from "@/components/kicks/MovementTimers";
export const Route = createFileRoute("/_authenticated/kicks")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Mouvements & contractions — Maman & Bébé" },
      {
        name: "description",
        content: "Comptez les mouvements de bébé et chronométrez les contractions.",
      },
      { property: "og:title", content: "Mouvements & contractions — Maman & Bébé" },
      {
        property: "og:description",
        content: "Chronomètres, intervalles, historique et repère obstétrical 5-1-1.",
      },
    ],
  }),
  component: MovementTimers,
});
