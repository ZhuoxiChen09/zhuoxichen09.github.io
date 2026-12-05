import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { arrival, models, person, ui } from '../content';
import { motionQuery } from '../stage/query';
import { REST } from '../stage/engine/look';
import { useModel } from '../stage/model';
import { portrait } from '../stage/sources';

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
export const heroPosters = posterQueries.map(([width,media]) => ({width,media,
  height:Math.round(width*700/540),src:posterPath(width)}));

function Portrait({hero = false}: {hero?: boolean}) {
  const character = useModel()==='character';
  const ref = useRef<HTMLImageElement>(null);
  const [width, setWidth] = useState<number>();
  useLayoutEffect(() => {
    const img = ref.current!;
    const film = img.closest<HTMLElement>('.film')!;
    const select = () => {
      if (film.dataset.stage !== 'still') {
        setWidth(undefined);
        return;
      }
      const css = img.getBoundingClientRect().width;
      setWidth(stillWidths.includes(css) ? css : undefined);
    };
    // ResizeObserver delivers the initial size after the landing restores its shell.
    const resize = new ResizeObserver(select);
    resize.observe(img);
    const mode = new MutationObserver(select);
    mode.observe(film,{attributes:true,attributeFilter:['data-stage']});
    if (img.complete && !img.naturalWidth && img.loading !== 'lazy') hideMissingPoster(img);
    return () => { resize.disconnect(); mode.disconnect(); };
  }, []);
  const size = width ?? 540;
  const image = <img ref={ref} data-portrait={character ? 'character' : 'specimen'} src={posterPath(size,character)} width={size} height={Math.round(size*700/540)}
    alt={character ? models.alt : person.portraitAlt} className={hero ? undefined : 'film-still'}
    loading={hero ? 'eager' : 'lazy'} fetchPriority={hero ? 'high' : undefined}
    onError={event => hideMissingPoster(event.currentTarget)} />;
  if (!hero) return image;
  return <picture>
    {width && <source srcSet={posterPath(width,character)} width={width} height={Math.round(width*700/540)} />}
    {heroPosters.map(p => <source key={p.media} media={p.media} srcSet={character ? posterPath(p.width,true) : p.src} width={character ? Math.min(540,p.width) : p.width} height={character ? Math.round(Math.min(540,p.width)*700/540) : p.height} />)}
    {image}
  </picture>;
}

export function FilmStill() {
  return <Portrait />;
}

export default function HeroSlot() {
  return (
    <section id="hero" className="arrival" aria-labelledby="identity">
      <div className="definition">
        <strong>{arrival.word} <small>{arrival.part}</small></strong>
        <p>{arrival.gloss}</p>
      </div>
      <h1 id="identity" className="sr-only">{person.legalName}</h1>
      <div className="name-left">
        <p className="eyebrow">{person.eyebrow}</p>
        <span className="name-type" aria-hidden="true">{arrival.first}</span>
      </div>
      <div className="name-right">
        <span className="name-type" aria-hidden="true">{arrival.last}</span>
        <p className="headline"><em>{arrival.field}</em><br />{arrival.measurement}</p>
      </div>
      <div className="dock" data-dock="arrive">
        <div id="portrait-mount">
          <Portrait hero />
          {__MEDIA__.includes('/media/arrive.mp4') && <video data-film="arrive" data-src="/media/arrive.mp4" muted playsInline preload="none" aria-hidden="true" />}
          {__MEDIA__.includes('/media/cross.mp4') && <video data-film="cross" data-src="/media/cross.mp4" muted playsInline preload="none" aria-hidden="true" />}
        </div>
      </div>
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
