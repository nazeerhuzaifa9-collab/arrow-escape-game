import { ArrowColorMode, ThemeId } from './types';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  isDark: boolean;
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  danger: string;
  dangerSoft: string;
  hint: string;
  hintSoft: string;
  success: string;
  gridDot: string;
  arrowPrimary: string;
  arrowHover: string;
  /** Rich, distinct, high-contrast colors for colorful default arrows */
  chromatic: string[];
  swatch: [string, string, string];
}

export const THEMES: ThemePalette[] = [
  {
    id: 'ink-paper',
    name: 'Prism Paper',
    isDark: false,
    bg: '#F3F6FB',
    surface: '#FFFFFF',
    surface2: '#EDF1F8',
    border: '#DCE3EF',
    text: '#141D38',
    textMuted: '#5A657E',
    accent: '#2563EB',
    accentText: '#FFFFFF',
    accentSoft: '#EBF2FF',
    danger: '#E11D48',
    dangerSoft: '#FFE4E8',
    hint: '#D97706',
    hintSoft: '#FEF3C7',
    success: '#0D9488',
    gridDot: '#CFD8E6',
    arrowPrimary: '#141D38',
    arrowHover: '#2563EB',
    chromatic: [
      '#2563EB', // Royal Cobalt
      '#F43F5E', // Vivid Coral Rose
      '#0D9488', // Crisp Teal
      '#F59E0B', // Warm Amber
      '#7C3AED', // Electric Violet
      '#0284C7', // Cerulean Sky
      '#EA580C', // Tangerine
      '#16A34A', // Emerald
    ],
    swatch: ['#FFFFFF', '#2563EB', '#F43F5E'],
  },
  {
    id: 'azure-blueprint',
    name: 'Azure Grid',
    isDark: false,
    bg: '#EDF4FC',
    surface: '#FFFFFF',
    surface2: '#E2ECF8',
    border: '#CEE0F3',
    text: '#0F2942',
    textMuted: '#4A6B8B',
    accent: '#0284C7',
    accentText: '#FFFFFF',
    accentSoft: '#E0F2FE',
    danger: '#E11D48',
    dangerSoft: '#FFE4E6',
    hint: '#D97706',
    hintSoft: '#FEF3C7',
    success: '#059669',
    gridDot: '#BCD4EE',
    arrowPrimary: '#1D4ED8',
    arrowHover: '#0284C7',
    chromatic: [
      '#1D4ED8',
      '#0284C7',
      '#0D9488',
      '#6366F1',
      '#F97316',
      '#E11D48',
      '#059669',
      '#0369A1',
    ],
    swatch: ['#EDF4FC', '#1D4ED8', '#0284C7'],
  },
  {
    id: 'botanical-sage',
    name: 'Sage Garden',
    isDark: false,
    bg: '#F0F6F2',
    surface: '#FFFFFF',
    surface2: '#E3EEE6',
    border: '#CEE0D3',
    text: '#163325',
    textMuted: '#4B6B5B',
    accent: '#1F7A54',
    accentText: '#FFFFFF',
    accentSoft: '#E1F4EC',
    danger: '#C84B31',
    dangerSoft: '#FBEAE6',
    hint: '#B45309',
    hintSoft: '#FEF3C7',
    success: '#15803D',
    gridDot: '#C2D6C8',
    arrowPrimary: '#1B4332',
    arrowHover: '#2D6A4F',
    chromatic: [
      '#1F7A54',
      '#E05A47',
      '#0D9488',
      '#D97706',
      '#3B82F6',
      '#9333EA',
      '#15803D',
      '#C2410C',
    ],
    swatch: ['#F0F6F2', '#1F7A54', '#E05A47'],
  },
  {
    id: 'sunset-coral',
    name: 'Sunset Pop',
    isDark: false,
    bg: '#FDF4F2',
    surface: '#FFFFFF',
    surface2: '#F6E8E5',
    border: '#E9D2CE',
    text: '#281C2E',
    textMuted: '#6D5B69',
    accent: '#E14D43',
    accentText: '#FFFFFF',
    accentSoft: '#FEECEB',
    danger: '#BE123C',
    dangerSoft: '#FFE4E6',
    hint: '#B45309',
    hintSoft: '#FEF3C7',
    success: '#0D9488',
    gridDot: '#E3C8C3',
    arrowPrimary: '#281C2E',
    arrowHover: '#E14D43',
    chromatic: [
      '#E14D43',
      '#F59E0B',
      '#7C3AED',
      '#0D9488',
      '#DB2777',
      '#2563EB',
      '#EA580C',
      '#4F46E5',
    ],
    swatch: ['#FDF4F2', '#E14D43', '#F59E0B'],
  },
  {
    id: 'nordic-slate',
    name: 'Nordic Studio',
    isDark: false,
    bg: '#EFF2F6',
    surface: '#FFFFFF',
    surface2: '#E5EAF0',
    border: '#D4DCE5',
    text: '#1E293B',
    textMuted: '#56657A',
    accent: '#0F766E',
    accentText: '#FFFFFF',
    accentSoft: '#E2F6F4',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
    hint: '#D97706',
    hintSoft: '#FEF3C7',
    success: '#0D9488',
    gridDot: '#C8D2DF',
    arrowPrimary: '#334155',
    arrowHover: '#0F766E',
    chromatic: [
      '#0F766E',
      '#2563EB',
      '#E11D48',
      '#D97706',
      '#4F46E5',
      '#0891B2',
      '#EA580C',
      '#475569',
    ],
    swatch: ['#EFF2F6', '#0F766E', '#2563EB'],
  },
  {
    id: 'midnight-ink',
    name: 'Midnight Glow',
    isDark: true,
    bg: '#0E1525',
    surface: '#162036',
    surface2: '#1E2B47',
    border: '#2B3B5E',
    text: '#F1F5F9',
    textMuted: '#94A3B8',
    accent: '#38BDF8',
    accentText: '#082F49',
    accentSoft: '#0C2B42',
    danger: '#FB7185',
    dangerSoft: '#3A1A26',
    hint: '#FBBF24',
    hintSoft: '#3B2F12',
    success: '#2DD4BF',
    gridDot: '#2A3A5C',
    arrowPrimary: '#F1F5F9',
    arrowHover: '#38BDF8',
    chromatic: [
      '#38BDF8',
      '#FB7185',
      '#34D399',
      '#FBBF24',
      '#A78BFA',
      '#FB923C',
      '#2DD4BF',
      '#60A5FA',
    ],
    swatch: ['#0E1525', '#38BDF8', '#FB7185'],
  },
];

export function getTheme(id: ThemeId): ThemePalette {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function getArrowColor(
  theme: ThemePalette,
  colorMode: ArrowColorMode,
  colorIndex: number
): string {
  if (colorMode === 'classic') return theme.arrowPrimary;
  return theme.chromatic[Math.abs(colorIndex) % theme.chromatic.length];
}
