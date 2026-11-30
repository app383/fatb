import { useLang } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { ChecklistPage } from "@/components/plan/ChecklistPage";

export const Route = createFileRoute("/_authenticated/checklist")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Essentiels & Valise — Maman & Bébé" },
      {
        name: "description",
        content: "Votre feuille de route grossesse RMA et 32BJ, vos essentiels, achats et checklists personnalisées.",
      },
      { property: "og:title", content: "Essentiels & Valise — Maman & Bébé" },
      {
        property: "og:description",
        content: "Votre feuille de route grossesse RMA et 32BJ, vos essentiels, achats et checklists personnalisées.",
      },
    ],
  }),
  component: Page,
});

function Page() {
  useLang();
  return <ChecklistPage />;
}
