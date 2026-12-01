import { renderToReadableStream, renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App';
import { specimens, origin, metadata, ui } from './content';
import { restoreLandingShell } from './lib/landing-reload';
export const reloadScript = '<script>(' + restoreLandingShell.toString() + ')("prerender")</script>';
export const pages = [
  '/',
  '/work',
  ...specimens.map((s) => '/work/' + s.slug),
  '/cv',
];
export { origin, metadata };
export async function render(path: string) {
  if (path === '/work')
    return renderToString(<a href="/#specimens">{ui.allWork}</a>);
  const stream = await renderToReadableStream(
    <StaticRouter location={path}>
      <App />
    </StaticRouter>
  );
  await stream.allReady;
  return new Response(stream).text();
}
