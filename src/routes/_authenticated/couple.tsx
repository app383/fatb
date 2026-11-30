import { useLang, localize, tr } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";
import { CoupleHub } from "@/components/couple/CoupleHub";
import { usePregnancy } from "@/hooks/use-profile";
export const Route = createFileRoute("/_authenticated/couple")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Espace couple — Maman & Bébé" },
      { name: "description", content: "Chrono contractions, guide papa, prénoms & amour" },
      { property: "og:title", content: "Espace couple" },
      { property: "og:description", content: "Chrono contractions, guide papa, prénoms & amour" },
    ],
  }),
  component: Page,
});
function Page() {
  useLang();
  const { momName, dadName } = usePregnancy();
  return (
    <div className="space-y-5">
      <PageHeader
        title={localize(`Espace Couple • ${momName} & ${dadName}`)}
        subtitle={tr("Chrono contractions, guide papa, prénoms & amour")}
      />
      <CoupleHub />
    </div>
  );
}
