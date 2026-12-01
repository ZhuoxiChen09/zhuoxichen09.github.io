import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import '@fontsource-variable/newsreader/opsz.css';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './index.css';
import App from './App';
import { initialLanding } from './lib/landing-reload';
const root = document.getElementById('root')!;
const app = (
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
// Keep the prerendered portrait in place on a fresh visit. A restored shelf
// has a client-specific snapshot which must seed a fresh mount.
if (location.pathname === '/' && root.querySelector('.landing') && !initialLanding) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
