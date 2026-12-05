import { renderToReadableStream, renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App';
import { specimens, origin, metadata, ui } from './content';
import { responsivePosters } from './components/HeroSlot';
import { modelKey } from './stage/model';
import { motionQuery } from './stage/query';
import { restoreLandingShell } from './lib/landing-reload';
// Run as soon as the film opens, even when the rest of the HTML is still streaming.
const filmStart = '<div class="film">';
const firstPaint = `<script>
  try { document.documentElement.dataset.model = localStorage.getItem(${JSON.stringify(modelKey)}) === 'character' ? 'character' : 'specimen'; }
  catch { document.documentElement.dataset.model = 'specimen'; }
  if (typeof WebGL2RenderingContext !== 'undefined' && matchMedia(${JSON.stringify(motionQuery)}).matches)
    document.currentScript.parentElement.dataset.stage = 'loading';
  const poster = ${JSON.stringify(responsivePosters)}.find(p => matchMedia(p.media).matches);
  if (poster) {
    const character = document.documentElement.dataset.model === 'character';
    const motion = document.currentScript.parentElement.dataset.stage === 'loading';
    const width = motion ? Math.min(540,poster.width) : (innerWidth<310 ? 216 : innerWidth<420 ? 270 : 324);
    const characterSrc = '/media/character/poster-'+width+'.webp';
    const src = character ? characterSrc : poster.src;
    document.currentScript.parentElement.style.setProperty('--first-portrait','url("'+characterSrc+'")');
    const preload = document.createElement('link');
    preload.rel='preload'; preload.as='image'; preload.fetchPriority='high'; preload.href=src;
    preload.media=poster.media;
    document.head.append(preload);
  }
  document.currentScript.remove();
</script>`;
export const reloadScript = `<script>
  if ((${restoreLandingShell.toString()})("prerender") && document.documentElement.dataset.model === "character") {
    const opening = document.querySelector(".opening").getBoundingClientRect();
    if (-opening.top >= .16 * (opening.height - innerHeight) && opening.bottom > 0)
      document.documentElement.dataset.resumeMeasure = "";
  }
</script>`;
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
