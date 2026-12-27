import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Theme} from '@astryxdesign/core/theme';

// Order matters: font, reset, components, our theme, our motion.
import '@fontsource-variable/anek-latin/wght.css';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import './theme/bazaar.css';
import './styles/motion.css';

import {bazaarTheme} from './theme/bazaar.js';
import {Root} from './Root';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme theme={bazaarTheme} mode="light">
      <Root />
    </Theme>
  </StrictMode>,
);
