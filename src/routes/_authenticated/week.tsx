import { createFileRoute } from "@tanstack/react-router";
import { WeekBrowser } from "@/components/week/WeekBrowser";
export const Route = createFileRoute("/_authenticated/week")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Ma semaine — Maman & Bébé" },
      {
        name: "description",
        content: "Développement, symptômes et conseils semaine après semaine.",
      },
      { property: "og:title", content: "Ma semaine — Maman & Bébé" },
      {
        property: "og:description",
        content: "Parcourez les semaines de grossesse et découvrez les progrès de bébé.",
      },
    ],
  }),
  component: WeekBrowser,
});
