import { useLang } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { KnowledgePage } from "@/components/plan/KnowledgePage";

export const Route = createFileRoute("/_authenticated/knowledge")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Base de Connaissances Cliniques — Maman & Bébé" },
      {
        name: "description",
        content: "Guides médicaux, calendrier vaccinal et préparation à la naissance.",
      },
      { property: "og:title", content: "Base de Connaissances Cliniques — Maman & Bébé" },
      {
        property: "og:description",
        content: "Guides médicaux, calendrier vaccinal et préparation à la naissance.",
      },
    ],
  }),
  component: Page,
});

function Page() {
  useLang();
  return <KnowledgePage />;
}
