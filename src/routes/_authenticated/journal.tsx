import { createFileRoute } from "@tanstack/react-router";
import { JournalScreen } from "@/components/journal/JournalScreen";
import { NotebookAndVoiceHub } from "@/components/journal/NotebookAndVoiceHub";

export const Route = createFileRoute("/_authenticated/journal")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Album Photo & Souvenirs — Maman & Bébé" },
      {
        name: "description",
        content: "Vos photos, vidéos et notes vocales, semaine après semaine.",
      },
      {
        property: "og:title",
        content: "Album Photo & Souvenirs — Maman & Bébé",
      },
      {
        property: "og:description",
        content: "Vos photos, vidéos et notes vocales, semaine après semaine.",
      },
    ],
  }),
  component: () => (
    <div className="space-y-5">
      <NotebookAndVoiceHub />
      <JournalScreen />
    </div>
  ),
});
