import { renderToReadableStream, renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App';
import { specimens, origin, metadata, ui } from './content';
import { motionQuery } from './stage/Stage';
import { restoreLandingShell } from './lib/landing-reload';
// Run as soon as the film opens, even when the rest of the HTML is still streaming.
const filmStart = '<div class="film">';
const firstPaint = `<script>
  if (typeof WebGL2RenderingContext !== 'undefined' && matchMedia(${JSON.stringify(motionQuery)}).matches)
    document.currentScript.parentElement.dataset.stage = 'loading';
  document.currentScript.remove();
</script>`;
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
  const html = await new Response(stream).text();
  return path === '/' ? html.replace(filmStart, filmStart + firstPaint) : html;
}
