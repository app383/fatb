import { createFileRoute } from "@tanstack/react-router";
import { Agenda } from "@/components/agenda/Agenda";

export const Route = createFileRoute("/_authenticated/agenda")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Rendez-vous & Contacts Santé — Maman & Bébé" },
      {
        name: "description",
        content: "Suivi prénatal, médecins, répertoire médical et carnet PDF.",
      },
      { property: "og:title", content: "Rendez-vous & Contacts Santé — Maman & Bébé" },
      {
        property: "og:description",
        content: "Suivi prénatal, médecins, répertoire médical et carnet PDF.",
      },
    ],
  }),
  component: Agenda,
});
