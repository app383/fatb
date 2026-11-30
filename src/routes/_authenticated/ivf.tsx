import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/ivf")({
  head: () => ({
    meta: [
      { title: "Étapes FIV archivées — Maman & Bébé" },
      { name: "description", content: "L'ancien parcours FIV est conservé dans les Réglages protégés par PIN." },
      { property: "og:title", content: "Étapes FIV archivées — Maman & Bébé" },
      { property: "og:description", content: "L'ancien parcours FIV est conservé dans les Réglages protégés par PIN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/settings" });
  },
});
