// Bazaar Bridge colours, type and corner sizes, on top of Meta's Astryx neutral theme.
// Change a value here, then run: npm run theme
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

export const colorModes = ['light'];

// Anek has a Latin and a Devanagari file, in src/fonts. Other Indian scripts use the phone's own font.
export const bazaarTheme = defineTheme({
  name: 'bazaar',
  extends: neutralTheme,
  typography: {
    scale: {base: 17, ratio: 1.2},
    body: {
      family: 'Anek',
      fallbacks: 'system-ui, "Noto Sans Devanagari", sans-serif',
    },
    heading: {
      family: 'Anek',
      fallbacks: 'system-ui, "Noto Sans Devanagari", sans-serif',
    },
  },
  tokens: {
    // Mango leaf: every normal button on a light ground. On the dark ground it is raw mango, in base.css
    '--color-accent': ['#0E3B22', '#0E3B22'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
    // Page and surfaces
    '--color-background-body': ['#F7F9F7', '#F7F9F7'],
    '--color-background-surface': ['#FFFFFF', '#FFFFFF'],
    '--color-background-card': ['#FFFFFF', '#FFFFFF'],
    '--color-background-muted': ['#DFEAE2', '#DFEAE2'],
    // Words
    '--color-text-primary': ['#17231C', '#17231C'],
    '--color-text-secondary': ['#4C5C52', '#4C5C52'],
    '--color-text-accent': ['#0E3B22', '#0E3B22'],
    // Large buttons are 48px high. Astryx starts at 36px
    '--size-element-lg': '48px',
    // Loss warning only
    '--color-error': ['#A3231B', '#A3231B'],
    '--color-error-muted': ['#FCEBE9', '#FCEBE9'],
    '--color-text-error': ['#A3231B', '#A3231B'],
  },
});
