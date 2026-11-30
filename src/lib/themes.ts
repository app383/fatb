import type { LeatherThemeId, PaletteId } from '../types/app';

export interface PaletteOption {
  id: PaletteId;
  labelFr: string;
  labelEn: string;
  swatch: string;
  bgPreview: string;
}

export interface LeatherOption {
  id: LeatherThemeId;
  labelFr: string;
  labelEn: string;
  baseHex: string;
  gradientVar: string;
  stitchVar: string;
}

export const PALETTE_OPTIONS: PaletteOption[] = [
  { id: 'WARM_CREAM', labelFr: 'Crème Chaude', labelEn: 'Warm Cream', swatch: '#A17C5A', bgPreview: '#FAF7F2' },
  { id: 'LIGHT_CARAMEL', labelFr: 'Caramel Doux', labelEn: 'Light Caramel', swatch: '#B37B4E', bgPreview: '#F7EFE6' },
  { id: 'MINT_SAGE', labelFr: 'Sauge Menthe', labelEn: 'Mint Sage', swatch: '#5E9985', bgPreview: '#F1F8F5' },
  { id: 'SKY_BLUE', labelFr: 'Bleu Ciel', labelEn: 'Sky Blue', swatch: '#558BC0', bgPreview: '#F1F6FA' },
  { id: 'LAVENDER_MIST', labelFr: 'Brume Lavande', labelEn: 'Lavender Mist', swatch: '#8468AC', bgPreview: '#F5F2FA' },
  { id: 'PEACH_BLOSSOM', labelFr: 'Fleur de Pêche', labelEn: 'Peach Blossom', swatch: '#C97B5B', bgPreview: '#FAF3EE' },
  { id: 'LEMON_CHIFFON', labelFr: 'Citron Mousseline', labelEn: 'Lemon Chiffon', swatch: '#B0983E', bgPreview: '#FBF9EC' },
  { id: 'SOFT_LILAC', labelFr: 'Lilas Doux', labelEn: 'Soft Lilac', swatch: '#9B6B9B', bgPreview: '#F8F2F8' },
  { id: 'AQUA_BREEZE', labelFr: 'Brise Aqua', labelEn: 'Aqua Breeze', swatch: '#4B97A3', bgPreview: '#F0F8F9' },
  { id: 'SAND_BEIGE', labelFr: 'Beige Sable', labelEn: 'Sand Beige', swatch: '#94836F', bgPreview: '#F5F2EC' },
];

export const LEATHER_OPTIONS: LeatherOption[] = [
  {
    id: 'ivory',
    labelFr: 'Cuir Ivoire',
    labelEn: 'Ivory Leather',
    baseHex: '#FAF6F0',
    gradientVar: 'var(--leather-ivory-gradient)',
    stitchVar: 'var(--leather-ivory-stitch)',
  },
  {
    id: 'caramel',
    labelFr: 'Cuir Caramel',
    labelEn: 'Caramel Leather',
    baseHex: '#E8C39E',
    gradientVar: 'var(--leather-caramel-gradient)',
    stitchVar: 'var(--leather-caramel-stitch)',
  },
  {
    id: 'sky_blue',
    labelFr: 'Cuir Bleu Ciel',
    labelEn: 'Sky Blue Leather',
    baseHex: '#D6EAF8',
    gradientVar: 'var(--leather-sky_blue-gradient)',
    stitchVar: 'var(--leather-sky_blue-stitch)',
  },
  {
    id: 'sage_green',
    labelFr: 'Cuir Sauge',
    labelEn: 'Sage Green Leather',
    baseHex: '#D5E8D4',
    gradientVar: 'var(--leather-sage_green-gradient)',
    stitchVar: 'var(--leather-sage_green-stitch)',
  },
  {
    id: 'light_beige',
    labelFr: 'Cuir Beige Clair',
    labelEn: 'Light Beige Leather',
    baseHex: '#F2E8DC',
    gradientVar: 'var(--leather-light_beige-gradient)',
    stitchVar: 'var(--leather-light_beige-stitch)',
  },
  {
    id: 'light_brown',
    labelFr: 'Cuir Brun Doux',
    labelEn: 'Light Brown Leather',
    baseHex: '#DEC4AE',
    gradientVar: 'var(--leather-light_brown-gradient)',
    stitchVar: 'var(--leather-light_brown-stitch)',
  },
  {
    id: 'honey_cream',
    labelFr: 'Cuir Miel Crème',
    labelEn: 'Honey Cream Leather',
    baseHex: '#FCF3CF',
    gradientVar: 'var(--leather-honey_cream-gradient)',
    stitchVar: 'var(--leather-honey_cream-stitch)',
  },
  {
    id: 'soft_peach',
    labelFr: 'Cuir Pêche Doux',
    labelEn: 'Soft Peach Leather',
    baseHex: '#FADBD8',
    gradientVar: 'var(--leather-soft_peach-gradient)',
    stitchVar: 'var(--leather-soft_peach-stitch)',
  },
  {
    id: 'light_lavender',
    labelFr: 'Cuir Lavande',
    labelEn: 'Light Lavender Leather',
    baseHex: '#E8DAEF',
    gradientVar: 'var(--leather-light_lavender-gradient)',
    stitchVar: 'var(--leather-light_lavender-stitch)',
  },
  {
    id: 'champagne',
    labelFr: 'Cuir Champagne',
    labelEn: 'Champagne Leather',
    baseHex: '#F7EFE2',
    gradientVar: 'var(--leather-champagne-gradient)',
    stitchVar: 'var(--leather-champagne-stitch)',
  },
];

export function getLeatherStyle(themeId: LeatherThemeId): LeatherOption {
  return LEATHER_OPTIONS.find((item) => item.id === themeId) ?? LEATHER_OPTIONS[0];
}
