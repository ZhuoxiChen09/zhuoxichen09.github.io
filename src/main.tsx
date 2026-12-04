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
// Keep prerendered cases readable while their lazy route loads. A restored
// landing still needs a fresh mount seeded from its client-specific snapshot.
const freshLanding = location.pathname === '/' && root.querySelector('.landing') && !initialLanding;
const prerenderedCase = location.pathname.startsWith('/work/') && root.querySelector('article.case');
if (freshLanding || prerenderedCase) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
