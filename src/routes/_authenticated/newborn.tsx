import { useLang } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { NewbornPage } from "@/components/plan/NewbornPage";

export const Route = createFileRoute("/_authenticated/newborn")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Guide Premier Bébé • Maman — Maman & Bébé" },
      { name: "description", content: "Étape par étape : de la naissance aux premières semaines." },
      { property: "og:title", content: "Guide Premier Bébé • Maman — Maman & Bébé" },
      {
        property: "og:description",
        content: "Étape par étape : de la naissance aux premières semaines.",
      },
    ],
  }),
  component: Page,
});

function Page() {
  useLang();
  return <NewbornPage />;
}
