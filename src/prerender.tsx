import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App';
import { specimens, origin, metadata, ui } from './content';
import { readLandingPosition, restoreLandingShell } from './lib/landing-reload';
export const reloadScript = '<script>(' + restoreLandingShell.toString() + ')((' + readLandingPosition.toString() + ')(), true)</script>';
export const pages = [
  '/',
  '/work',
  ...specimens.map((s) => '/work/' + s.slug),
  '/cv',
];
export { origin, metadata };
export function render(path: string) {
  if (path === '/work')
    return renderToString(<a href="/#specimens">{ui.allWork}</a>);
  return renderToString(
    <StaticRouter location={path}>
      <App />
    </StaticRouter>
  );
}
