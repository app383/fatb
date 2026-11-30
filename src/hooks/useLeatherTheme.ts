// Shared light pebbled-leather theme for the top header and bottom bar (device-local).
import { useCallback, useSyncExternalStore } from "react";

export type LeatherTheme = { id: string; name: string; gradient: string; baseColor: string; text: string; subtitle: string; stitch: string };
export const LEATHER_THEMES: LeatherTheme[] = [
  { id: "ivory", name: "Ivoire Crème", gradient: "var(--leather-ivory-gradient)", baseColor: "var(--leather-ivory-base)", text: "var(--leather-text)", subtitle: "var(--leather-subtitle)", stitch: "var(--leather-ivory-stitch)" },
  { id: "caramel", name: "Caramel Doux", gradient: "var(--leather-caramel-gradient)", baseColor: "var(--leather-caramel-base)", text: "var(--leather-text)", subtitle: "var(--leather-subtitle)", stitch: "var(--leather-caramel-stitch)" },
  { id: "sky_blue", name: "Bleu Ciel Poudré", gradient: "var(--leather-sky_blue-gradient)", baseColor: "var(--leather-sky_blue-base)", text: "var(--leather-text)", subtitle: "var(--leather-subtitle)", stitch: "var(--leather-sky_blue-stitch)" },
  { id: "sage_green", name: "Vert Sauge", gradient: "var(--leather-sage_green-gradient)", baseColor: "var(--leather-sage_green-base)", text: "var(--leather-text)", subtitle: "var(--leather-subtitle)", stitch: "var(--leather-sage_green-stitch)" },
  { id: "light_beige", name: "Beige Sable", gradient: "var(--leather-light_beige-gradient)", baseColor: "var(--leather-light_beige-base)", text: "var(--leather-text)", subtitle: "var(--leather-subtitle)", stitch: "var(--leather-light_beige-stitch)" },
  { id: "light_brown", name: "Noisette Clair", gradient: "var(--leather-light_brown-gradient)", baseColor: "var(--leather-light_brown-base)", text: "var(--leather-text)", subtitle: "var(--leather-subtitle)", stitch: "var(--leather-light_brown-stitch)" },
  { id: "honey_cream", name: "Miel Doux", gradient: "var(--leather-honey_cream-gradient)", baseColor: "var(--leather-honey_cream-base)", text: "var(--leather-text)", subtitle: "var(--leather-subtitle)", stitch: "var(--leather-honey_cream-stitch)" },
  { id: "soft_peach", name: "Pêche Douce", gradient: "var(--leather-soft_peach-gradient)", baseColor: "var(--leather-soft_peach-base)", text: "var(--leather-text)", subtitle: "var(--leather-subtitle)", stitch: "var(--leather-soft_peach-stitch)" },
  { id: "light_lavender", name: "Lavande Claire", gradient: "var(--leather-light_lavender-gradient)", baseColor: "var(--leather-light_lavender-base)", text: "var(--leather-text)", subtitle: "var(--leather-subtitle)", stitch: "var(--leather-light_lavender-stitch)" },
  { id: "champagne", name: "Champagne Doré", gradient: "var(--leather-champagne-gradient)", baseColor: "var(--leather-champagne-base)", text: "var(--leather-text)", subtitle: "var(--leather-subtitle)", stitch: "var(--leather-champagne-stitch)" },
];
const KEY = "lovable_header_leather_theme_v1";
const EVT = "leather-theme-changed";
const DEFAULT_ID = "ivory";

/** Fine pebbled grain (SVG noise) layered over the theme gradient. */
export const LEATHER_GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.2 0 0 0 0 0.12 0 0 0 0 0.06 0 0 0 0.16 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

export function findLeatherTheme(id: string | null | undefined): LeatherTheme {
  const theme = LEATHER_THEMES.find((t) => t.id === id) ?? LEATHER_THEMES[0];
  if (!theme) throw new Error("Missing leather themes");
  return theme;
}
function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", cb); };
}
let selected = DEFAULT_ID;
const read = () => { try { selected = localStorage.getItem(KEY) ?? selected; } catch { /* storage unavailable */ } return selected; };

export function useLeatherTheme() {
  const id = useSyncExternalStore(subscribe, read, () => DEFAULT_ID);
  const setTheme = useCallback((next: string) => {
    selected = findLeatherTheme(next).id;
    try { localStorage.setItem(KEY, selected); } catch { /* storage unavailable */ }
    window.dispatchEvent(new Event(EVT));
  }, []);
  const theme = findLeatherTheme(id);
  return { theme, setTheme, style: { background: theme.gradient, backgroundColor: theme.baseColor, color: theme.text, borderColor: theme.stitch } };
}
