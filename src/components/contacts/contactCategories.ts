import type { ContactCategory } from "@/utils/localOcrParser";
export const CONTACT_CATEGORIES: { id: ContactCategory; label: string; quick: string; emoji: string; type: string }[] = [
  { id: "gyneco", label: "Gynécologue / Obstétricien", quick: "+ Gynécologue", emoji: "👩‍⚕️", type: "GYNECO" },
  { id: "pediatre", label: "Pédiatre / Bébé", quick: "+ Pédiatre Bébé", emoji: "🧸", type: "PEDIATRE" },
  { id: "medecin", label: "Médecin Généraliste", quick: "+ Médecin", emoji: "🩺", type: "DOCTOR" },
  { id: "pharmacie", label: "Pharmacie", quick: "+ Pharmacie", emoji: "💊", type: "PHARMACY" },
  { id: "clinique", label: "Clinique / Maternité", quick: "+ Clinique / Maternité", emoji: "🏥", type: "CLINIC" },
  { id: "autre", label: "Autre / Urgences", quick: "+ Autre / Urgences", emoji: "🚑", type: "OTHER" },
];
export function categoryOfType(type: string): ContactCategory {
  if (type === "HOSPITAL") return "clinique";
  return CONTACT_CATEGORIES.find((c) => c.type === type)?.id ?? "autre";
}
export const typeOfCategory = (id: ContactCategory) => CONTACT_CATEGORIES.find((c) => c.id === id)!.type;
export const mapsUrl = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
export const telUrl = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
