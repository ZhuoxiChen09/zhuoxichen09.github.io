import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { arrival, modelCard, models, person, readout, ui } from '../content';
import { motionQuery } from '../stage/query';
import { REST } from '../stage/engine/look';
import { attachPick, useModel } from '../stage/model';
import { portrait } from '../stage/sources';
import DotWord from './DotWord';

function hideMissingPoster(image: HTMLImageElement) {
  const film = image.closest<HTMLElement>('.film');
  if (film) film.dataset.posterMissing = image.dataset.portrait;
}

const motion = `(${motionQuery} and (scripting: enabled))`;
const medium = '((min-width:1380px) and (min-height:914px))';
const large = '((min-width:1760px) and (min-height:1160px))';
const stillWidths = [216,270,324];
function posterPath(width: number, character=false) {
  if (character) return `/media/character/poster-${Math.min(540,width)}.webp`;
  if (width === 540) return portrait;
  return `/media/bust-${width < 540 ? 'still' : 'motion'}-${width}.webp`;
}

// Disjoint queries let the HTML preload exactly the same resource as the picture.
const posterQueries = [
  [900, `${motion} and ${large}`],
  [700, `${motion} and ${medium} and (not ${large})`],
  [540, `${motion} and (not ${medium})`],
  [324, `(not ${motion}) and (min-width:420px)`],
  [270, `(not ${motion}) and (310px <= width < 420px)`],
  [216, `(not ${motion}) and (256px <= width < 310px)`],
  [540, '(width < 256px)'],
] as const;
export const responsivePosters = posterQueries.map(([width,media]) => ({width,media,
  height:Math.round(width*700/540),src:posterPath(width)}));

// The static head serves unscripted visits. The pre-paint script preloads
// the saved model before the first dock appears on scripted visits.
export const heroPosters = responsivePosters.map(p => ({...p, media:`(${p.media}) and (scripting: none)`}));

function Portrait({hero = false}: {hero?: boolean}) {
  const model = useModel();
  const ref = useRef<HTMLImageElement>(null);
  const [stillWidth, setStillWidth] = useState<number>();
  const [loadedCharacter, setLoadedCharacter] = useState(false);
  useLayoutEffect(() => {
    const img = ref.current!;
    const film = img.closest<HTMLElement>('.film')!;
    const dock = img.closest<HTMLElement>('.dock')!;
    const select = () => setStillWidth(film.dataset.stage === 'still' ? dock.getBoundingClientRect().width : undefined);
    const resize = new ResizeObserver(select);
    resize.observe(dock);
    const mode = new MutationObserver(select);
    mode.observe(film,{attributes:true,attributeFilter:['data-stage']});
    select();
    if (img.complete && !img.naturalWidth && img.currentSrc) hideMissingPoster(img);
    return () => { resize.disconnect(); mode.disconnect(); };
  }, []);
  useLayoutEffect(() => {
    if (model==='character' && stillWidth) setLoadedCharacter(true);
  }, [model, stillWidth]);

  const native = stillWidths.includes(stillWidth ?? 0) ? stillWidth : undefined;
  const size = native ?? 540;
  const specimen = <img ref={ref} data-portrait="specimen" src={posterPath(size)} width={size} height={Math.round(size*700/540)}
    alt={person.portraitAlt} className={hero ? undefined : 'film-still'}
    loading="lazy" fetchPriority={hero ? 'high' : undefined}
    onError={event => hideMissingPoster(event.currentTarget)} />;
  // Keep loaded sources across switches. Each small still mark has a native
  // head crop so scaling the hero poster cannot erase its two-pixel cells.
  const smallWidth = [24,72,88,96].includes(stillWidth ?? 0) ? stillWidth : undefined;
  const characterSize = smallWidth ?? native ?? (typeof window !== 'undefined' && window.innerWidth<420
    ? (window.innerWidth<310 ? 216 : 270) : 324);
  const character = loadedCharacter && stillWidth ? <img data-portrait="character" src={posterPath(characterSize,true)}
    width={characterSize} height={smallWidth===72 || smallWidth===96 ? smallWidth : Math.round(characterSize*700/540)} alt={models.alt}
    className={hero ? undefined : 'film-still'} loading="lazy" onError={event => hideMissingPoster(event.currentTarget)} /> : null;
  return <>{hero ? <picture data-portrait="specimen">
    {native && <source srcSet={posterPath(native)} width={native} height={Math.round(native*700/540)} />}
    {responsivePosters.map(p => <source key={p.media} media={p.media} srcSet={p.src} width={p.width} height={p.height} />)}
    {specimen}
  </picture> : specimen}{character}</>;
}

export function FilmStill() {
  return <Portrait />;
}

export default function HeroSlot() {
  const output = useRef<HTMLElement>(null);
  useLayoutEffect(() => attachPick(output.current!), []);
  return (
    <section id="hero" className="arrival" aria-labelledby="identity">
      <div className="definition">
        <h2>{modelCard.title}</h2>
        <dl className="model-card">
          <dt>{modelCard.model}</dt><dd>{person.fullName}</dd>
          <dt>{modelCard.training}</dt><dd>{modelCard.trainingValue}</dd>
          <dt>{modelCard.task}</dt><dd>{arrival.gloss}</dd>
          <dt>{modelCard.output}</dt><dd className="model-output" ref={output}>
            <span data-probabilities="">{readout.values(0)}</span>
            <span className="pick-control" tabIndex={-1}>
              <button type="button" disabled>{readout.pick}</button>
            </span>
            <span className="sr-only" aria-live="polite" aria-atomic="true" />
          </dd>
        </dl>
      </div>
      <h1 id="identity" className="sr-only">{person.legalName}</h1>
      <div className="name-left">
        <p className="eyebrow">{person.eyebrow}</p>
        <DotWord word={arrival.first} />
      </div>
      <div className="name-right">
        <DotWord word={arrival.last} />
        <p className="headline"><em>{arrival.field}</em><br />{arrival.measurement}</p>
      </div>
      <div className="dock" data-dock="arrive">
        <div className="arrival-ghost" aria-hidden="true">
          <svg width="0" height="0" focusable="false"><defs>
            <filter id="ghost-tones" colorInterpolationFilters="sRGB">
              <feComponentTransfer>
                <feFuncR type="discrete" tableValues=".091 .122" />
                <feFuncG type="discrete" tableValues=".322 .361" />
                <feFuncB type="discrete" tableValues=".212 .244" />
              </feComponentTransfer>
            </filter>
          </defs></svg>
          <img src="/media/ghost.png" alt="" width="16" height="21" loading="lazy" />
        </div>
        <div id="portrait-mount">
          <Portrait hero />
          {__MEDIA__.includes('/media/arrive.mp4') && <video data-film="arrive" data-src="/media/arrive.mp4" muted playsInline preload="none" aria-hidden="true" />}
          {__MEDIA__.includes('/media/cross.mp4') && <video data-film="cross" data-src="/media/cross.mp4" muted playsInline preload="none" aria-hidden="true" />}
        </div>
      </div>
      <i className="lens-ring" aria-hidden="true" hidden />
    </section>
  );
}

export function ArrivalNotes() {
  return (
    <div className="arrival arrival-notes">
      <div className="arrival-lede">
        <p>{person.support}</p><p className="seeking">{person.seeking}</p>
        <div className="actions">
          <a className="primary" href="#specimens">{arrival.workLink}</a>
          <Link className="textlink" to="/cv">{ui.cv}</Link>
        </div>
      </div>
      <div className="figure-caption">
        <p>{arrival.caption}</p><small>{arrival.source}</small>
        <div className="heading-dial" aria-hidden="true">
          <i className="dial-tick limit-left" /><i className="dial-tick" /><i className="dial-tick limit-right" />
          <i className="heading-needle" /><i className="nod-indicator" />
        </div>
        <div className="print-controls">
          <small data-heading="">{arrival.heading(Math.round(REST.yaw*180/Math.PI),true)}</small>
          <small className="character-loading">{models.idle}</small>
          <button data-replay="" type="button" aria-label={arrival.replayLabel}>{arrival.replay}</button>
        </div>
      </div>
    </div>
  );
}
