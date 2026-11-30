import { tr, useLang } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";
import { Settings } from "@/components/settings/Settings";
export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Réglages — Maman & Bébé" },
      { name: "description", content: "Votre famille, vos préférences, en toute sérénité" },
      { property: "og:title", content: "Réglages — Maman & Bébé" },
      { property: "og:description", content: "Votre famille, vos préférences, en toute sérénité" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  useLang();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={tr("Réglages")} subtitle={tr("Votre famille, vos préférences, en toute sérénité")} />
      <Settings />
    </div>
  );
}
