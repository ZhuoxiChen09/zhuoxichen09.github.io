import { renderToReadableStream, renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App';
import { specimens, origin, metadata, ui } from './content';
import { responsivePosters } from './components/HeroSlot';
import { defaultModel, modelKey, storedModel } from './stage/model';
import { motionQuery } from './stage/query';
import { openingScroll } from './stage/scenes';
import { landingShape, restoreLandingShell } from './lib/landing-reload';
// Run as soon as the film opens, even when the rest of the HTML is still streaming.
const filmStart = '<div class="film">';
const firstPaint = `<script>
  document.documentElement.dataset.model = (${storedModel.toString()})(${JSON.stringify(modelKey)}, ${JSON.stringify(defaultModel)});
  const character = document.documentElement.dataset.model === 'character';
  if (typeof WebGL2RenderingContext !== 'undefined' && matchMedia(${JSON.stringify(motionQuery)}).matches)
    document.currentScript.parentElement.dataset.stage = 'loading';
  const poster = ${JSON.stringify(responsivePosters)}.find(p => matchMedia(p.media).matches);
  if (poster) {
    const motion = document.currentScript.parentElement.dataset.stage === 'loading';
    const width = motion ? 540 : (innerWidth<310 ? 216 : innerWidth<420 ? 270 : 324);
    const characterSrc = '/media/character/poster-'+width+'.webp';
    const src = character ? characterSrc : poster.src;
    document.currentScript.parentElement.style.setProperty('--first-portrait','url("'+characterSrc+'")');
    const preload = document.createElement('link');
    preload.rel='preload'; preload.as='image'; preload.fetchPriority='high'; preload.href=src;
    preload.media=poster.media;
    document.head.append(preload);
  }
  const resumeLanding = mode => {
    const shape = mode === 'opening' ? ${JSON.stringify(landingShape)} : undefined;
    if ((${restoreLandingShell.toString()})(mode, shape) && character) {
      const opening = document.querySelector('.opening').getBoundingClientRect();
      if (-opening.top >= ${openingScroll(.16)} * (opening.height - innerHeight) && opening.bottom > 0)
        document.documentElement.dataset.resumeMeasure = '';
    }
  };
  if (document.currentScript.parentElement.dataset.stage === 'loading' && performance.getEntriesByType('navigation')[0]?.type === 'reload') {
    const film = document.currentScript.parentElement;
    const observer = new MutationObserver(() => {
      if (!film.querySelector('.proof-pins li:nth-child(${landingShape.pins})')) return;
      observer.disconnect();
      resumeLanding('opening');
    });
    observer.observe(film, {childList:true, subtree:true});
  }
  document.currentScript.remove();
</script>`;
// Once the rest of the document arrives, validate and restore the entire shell.
export const reloadScript = `<script>resumeLanding('prerender')</script>`;
export const pages = [
  '/',
  '/work',
  ...specimens.map((s) => '/work/' + s.slug),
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
