import type { CSSProperties } from "react";
export const CARD_COLORS = [
  {
    id: "grad_caramel",
    label: "Caramel Doré",
    category: "Dégradés",
    colorHex: "#C68B59",
    endHex: "#8C5A32",
  },
  {
    id: "grad_ocean",
    label: "Océan Saphir",
    category: "Dégradés",
    colorHex: "#2B5876",
    endHex: "#4E4376",
  },
  {
    id: "grad_forest",
    label: "Forêt Émeraude",
    category: "Dégradés",
    colorHex: "#134E5E",
    endHex: "#3E8E7E",
  },
  {
    id: "grad_lavender",
    label: "Crépuscule Lavande",
    category: "Dégradés",
    colorHex: "#6D5BBA",
    endHex: "#8D58BF",
  },
  {
    id: "grad_sunset",
    label: "Pêche Caramel",
    category: "Dégradés",
    colorHex: "#C98A63",
    endHex: "#8E5443",
  },
  {
    id: "grad_lagoon",
    label: "Lagon Aqua",
    category: "Dégradés",
    colorHex: "#2C7A7B",
    endHex: "#3182CE",
  },
  {
    id: "grad_plum",
    label: "Prune Velours",
    category: "Dégradés",
    colorHex: "#5B3758",
    endHex: "#8E5479",
  },
  {
    id: "grad_slate",
    label: "Ardoise Chic",
    category: "Dégradés",
    colorHex: "#434343",
    endHex: "#606C88",
  },
  {
    id: "pas_caramel",
    label: "Caramel Doux",
    category: "Pastels",
    colorHex: "#D9B08C",
    endHex: "#C59872",
  },
  {
    id: "pas_sage",
    label: "Sauge Douce",
    category: "Pastels",
    colorHex: "#9BC1AE",
    endHex: "#7DA894",
  },
  {
    id: "pas_sky",
    label: "Bleu Brume",
    category: "Pastels",
    colorHex: "#9BB8D3",
    endHex: "#7D9EC0",
  },
  {
    id: "pas_lavender",
    label: "Lavande Douce",
    category: "Pastels",
    colorHex: "#B9A7D6",
    endHex: "#9E8AC2",
  },
  {
    id: "pas_peach",
    label: "Pêche Crème",
    category: "Pastels",
    colorHex: "#E6B89C",
    endHex: "#D19D7F",
  },
  {
    id: "pas_powder",
    label: "Rose Poudré",
    category: "Pastels",
    colorHex: "#D8A7B1",
    endHex: "#C08C98",
  },
  {
    id: "pas_mint",
    label: "Menthe Eau",
    category: "Pastels",
    colorHex: "#9AC8C2",
    endHex: "#7AB0AA",
  },
  {
    id: "pas_linen",
    label: "Lin Doré",
    category: "Pastels",
    colorHex: "#D6C29F",
    endHex: "#BEA781",
  },
  {
    id: "jew_emerald",
    label: "Émeraude",
    category: "Tons Précieux",
    colorHex: "#1E6B52",
    endHex: "#144D3B",
  },
  {
    id: "jew_sapphire",
    label: "Saphir",
    category: "Tons Précieux",
    colorHex: "#1F4E79",
    endHex: "#163858",
  },
  {
    id: "jew_amethyst",
    label: "Améthyste",
    category: "Tons Précieux",
    colorHex: "#5E3A73",
    endHex: "#432854",
  },
  {
    id: "jew_teal",
    label: "Sarcelle",
    category: "Tons Précieux",
    colorHex: "#00695C",
    endHex: "#004D40",
  },
  {
    id: "jew_plum",
    label: "Prune Royale",
    category: "Tons Précieux",
    colorHex: "#6D3B5E",
    endHex: "#4E2743",
  },
  {
    id: "jew_midnight",
    label: "Bleu Nuit",
    category: "Tons Précieux",
    colorHex: "#23395B",
    endHex: "#16253D",
  },
  {
    id: "neu_espresso",
    label: "Espresso",
    category: "Neutres",
    colorHex: "#5C4338",
    endHex: "#3F2D25",
  },
  {
    id: "neu_taupe",
    label: "Taupe Chaud",
    category: "Neutres",
    colorHex: "#8E7970",
    endHex: "#6E5B53",
  },
  {
    id: "neu_slate",
    label: "Ardoise",
    category: "Neutres",
    colorHex: "#4A5568",
    endHex: "#2D3748",
  },
  {
    id: "neu_graphite",
    label: "Graphite",
    category: "Neutres",
    colorHex: "#37474F",
    endHex: "#263238",
  },
  {
    id: "neu_sand",
    label: "Sable Chaud",
    category: "Neutres",
    colorHex: "#B59E84",
    endHex: "#947D64",
  },
  {
    id: "neu_champagne",
    label: "Champagne",
    category: "Neutres",
    colorHex: "#A9927D",
    endHex: "#88725E",
  },
];
export function cardGradientStyle(
  colorHex: string | null | undefined,
  endHex: string | null | undefined,
): CSSProperties {
  const valid = (v: string | null | undefined): v is string =>
    /^#[\da-f]{6}$/i.test(v ?? "");
  const start = valid(colorHex) ? colorHex : "#C68B59";
  const end = valid(endHex) ? endHex : start;
  const lum = (hex: string) =>
    [1, 3, 5]
      .map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      })
      .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0);
  return {
    background: `linear-gradient(135deg, ${start}, ${end})`,
    color: (lum(start) + lum(end)) / 2 > 0.3 ? "#211A17" : "#FFFFFF",
  };
}
