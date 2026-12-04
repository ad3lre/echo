import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { maybeRedirectToPreferredShell } from './shell/uiShellPreference';
import { initDensity, initTheme } from './theme';
import './theme/theme.css';
import './theme/density.css';
import './styles.css';
import './server-panel/server-panel.css';
import './views/views.css';
import './shell/self-profile-popout.css';
import './voice/voice.css';

if (!maybeRedirectToPreferredShell('modern')) {
  initTheme();
  initDensity();

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
