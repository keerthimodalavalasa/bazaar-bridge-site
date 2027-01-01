import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Theme} from '@astryxdesign/core/theme';

// Order matters: reset, components, our theme, our base, our motion.
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import './theme/bazaar.css';
import './styles/base.css';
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
