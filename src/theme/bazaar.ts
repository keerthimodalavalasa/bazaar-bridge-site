// Bazaar Bridge colours, type and corner sizes, on top of Meta's Astryx neutral theme.
// Change a value here, then run: npm run theme
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

export const colorModes = ['light'];

// Hindi has a font of its own, in base.css
const family = 'Host Grotesk';
const fallbacks = 'system-ui, sans-serif';

export const bazaarTheme = defineTheme({
  name: 'bazaar',
  extends: neutralTheme,
  typography: {
    scale: {base: 17, ratio: 1.2},
    body: {family, fallbacks},
    heading: {family, fallbacks},
  },
  tokens: {
    // Ink: every normal button. The bright colour of a page comes from the maker, in src/data/makers.ts
    '--color-accent': ['#111111', '#111111'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
    // Page and surfaces
    '--color-background-body': ['#FFFFFF', '#FFFFFF'],
    '--color-background-surface': ['#FFFFFF', '#FFFFFF'],
    '--color-background-card': ['#FFFFFF', '#FFFFFF'],
    '--color-background-muted': ['#EFEFEF', '#EFEFEF'],
    // Words
    '--color-text-primary': ['#111111', '#111111'],
    '--color-text-secondary': ['#555555', '#555555'],
    '--color-text-accent': ['#111111', '#111111'],
    // Large buttons are 48px high. Astryx starts at 36px
    '--size-element-lg': '48px',
    // Loss warning only
    '--color-error': ['#A00822', '#A00822'],
    '--color-error-muted': ['#FBE9EC', '#FBE9EC'],
    '--color-text-error': ['#A00822', '#A00822'],
  },
});
