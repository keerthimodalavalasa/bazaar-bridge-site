// Bazaar Bridge colours, type and corner sizes, on top of Meta's Astryx neutral theme.
// Change a value here, then run: npm run theme
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

export const colorModes = ['light'];

// Hindi and other Indian scripts use the phone's own font: Anek Devanagari alone is about 250 KB.
export const bazaarTheme = defineTheme({
  name: 'bazaar',
  extends: neutralTheme,
  typography: {
    scale: {base: 17, ratio: 1.2},
    body: {
      family: 'Anek Latin Variable',
      fallbacks: 'system-ui, "Noto Sans Devanagari", sans-serif',
    },
    heading: {
      family: 'Anek Latin Variable',
      fallbacks: 'system-ui, "Noto Sans Devanagari", sans-serif',
    },
  },
  tokens: {
    // Kaccha aam green: the brand colour and every normal button
    '--color-accent': ['#1E6B3C', '#1E6B3C'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
    // Page and surfaces
    '--color-background-body': ['#F7F9F7', '#F7F9F7'],
    '--color-background-surface': ['#FFFFFF', '#FFFFFF'],
    '--color-background-card': ['#FFFFFF', '#FFFFFF'],
    '--color-background-muted': ['#DFEAE2', '#DFEAE2'],
    // Words
    '--color-text-primary': ['#17231C', '#17231C'],
    '--color-text-secondary': ['#4C5C52', '#4C5C52'],
    '--color-text-accent': ['#1E6B3C', '#1E6B3C'],
    // Large buttons are 48px high. Astryx starts at 36px
    '--size-element-lg': '48px',
    // Loss warning only
    '--color-error': ['#A3231B', '#A3231B'],
    '--color-error-muted': ['#FCEBE9', '#FCEBE9'],
    '--color-text-error': ['#A3231B', '#A3231B'],
  },
});
