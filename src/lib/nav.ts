import {
  Home, ListChecks, HeartPulse, NotebookPen, Receipt, CalendarHeart, BarChart3, Footprints,
  Baby, BookHeart, Map, GraduationCap, Luggage, Wallet, HeartHandshake, Sparkles, Settings, CalendarDays,
  type LucideIcon,
} from "lucide-react";

export interface NavItem { to: string; label: string; icon: LucideIcon; description?: string }

/** Bottom bar tabs, same order as the original MamanBottomBar. */
export const PRIMARY_NAV: NavItem[] = [
  { to: "/today", label: "Accueil", icon: Home },
  { to: "/checklist", label: "Plan", icon: ListChecks },
  { to: "/pregnant", label: "Grossesse", icon: HeartPulse },
  { to: "/log", label: "Journal", icon: NotebookPen },
  { to: "/expenses", label: "Dépenses", icon: Receipt },
];

/** Every other section, reachable from the "Tout" menu and the home quick actions. */
export const ALL_SECTIONS: NavItem[] = [
  { to: "/week", label: "Ma semaine", icon: CalendarDays, description: "Développement de bébé" },
  { to: "/agenda", label: "Rendez-vous", icon: CalendarHeart, description: "Agenda & annuaire de soins" },
  { to: "/stats", label: "Statistiques", icon: BarChart3, description: "Poids, eau, coups" },
  { to: "/kicks", label: "Coups de pied", icon: Footprints, description: "Compteur & contractions" },
  { to: "/baby", label: "Bébé", icon: Baby, description: "Tétées, couches, sommeil" },
  { to: "/journal", label: "Souvenirs", icon: BookHeart, description: "Albums & journal" },
  { to: "/roadmap", label: "Étapes bébé", icon: Map, description: "0–24 mois" },
  { to: "/knowledge", label: "Savoirs", icon: GraduationCap, description: "Articles & conseils" },
  { to: "/bag", label: "Valise", icon: Luggage, description: "Valise maternité" },
  { to: "/wallet", label: "Portefeuille", icon: Wallet, description: "Cartes santé & ID" },
  { to: "/newborn", label: "Guide nouveau-né", icon: Baby, description: "Premiers jours" },
  { to: "/couple", label: "Espace couple", icon: HeartHandshake, description: "Prénoms & mots doux" },
  { to: "/settings", label: "Réglages", icon: Settings, description: "Profil, thème, sécurité" },
];
