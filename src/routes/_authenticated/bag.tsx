import { useLang } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { ChecklistPage } from "@/components/plan/ChecklistPage";

export const Route = createFileRoute("/_authenticated/bag")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Valise de Maternité & Jour J — Maman & Bébé" },
      {
        name: "description",
        content: "Préparez et suivez votre valise de maternité pour toute la famille.",
      },
      { property: "og:title", content: "Valise de Maternité & Jour J — Maman & Bébé" },
      {
        property: "og:description",
        content: "Préparez et suivez votre valise de maternité pour toute la famille.",
      },
    ],
  }),
  component: Page,
});

function Page() {
  useLang();
  return <ChecklistPage bag />;
}
