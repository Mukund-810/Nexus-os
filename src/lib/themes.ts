import type { ThemeId } from '../types';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  supporterOnly: boolean;
  swatch: {
    bg: string;
    card: string;
    accent: string;
    accentSecondary: string;
  };
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'midnight',
    name: 'Midnight Dark',
    description: 'Signature zinc & emerald dark theme.',
    supporterOnly: false,
    swatch: {
      bg: '#09090b',
      card: '#18181b',
      accent: '#10b981',
      accentSecondary: '#06b6d4',
    },
  },
  {
    id: 'obsidian',
    name: 'Obsidian OLED',
    description: 'True pitch-black contrast for OLED displays.',
    supporterOnly: true,
    swatch: {
      bg: '#000000',
      card: '#0d0d0d',
      accent: '#10b981',
      accentSecondary: '#34d399',
    },
  },
  {
    id: 'nordic',
    name: 'Nordic Frost',
    description: 'Deep slate-blue canvas with crisp cyan accents.',
    supporterOnly: true,
    swatch: {
      bg: '#0f172a',
      card: '#1e293b',
      accent: '#38bdf8',
      accentSecondary: '#0ea5e9',
    },
  },
  {
    id: 'amethyst',
    name: 'Royal Amethyst',
    description: 'Charcoal-violet surfaces with soft purple glow.',
    supporterOnly: true,
    swatch: {
      bg: '#120e1c',
      card: '#1b1529',
      accent: '#a855f7',
      accentSecondary: '#c084fc',
    },
  },
];

export const DEFAULT_THEME_ID: ThemeId = 'midnight';
export const THEME_STORAGE_KEY = 'nexus-os-theme';
