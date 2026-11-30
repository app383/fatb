import { createFileRoute } from "@tanstack/react-router";
import { MovementTimers } from "@/components/kicks/MovementTimers";

const title = "Chrono contractions — Maman & Bébé";
const description = "Chronomètre partagé des contractions avec durée, intervalles et historique, sans remplacer l'avis de votre maternité.";
export const Route = createFileRoute("/_authenticated/contraction-timer")({
  head: () => ({ meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <MovementTimers initialTab="contractions" />,
});