import { Link } from 'react-router';
import { arrival, person, ui } from '../content';
import { portrait } from '../stage/sources';

function hideMissingPoster(image: HTMLImageElement) {
  const film = image.closest<HTMLElement>('.film');
  if (film) film.dataset.posterMissing = '';
}

function Portrait({hero = false}: {hero?: boolean}) {
  return <img src={portrait}
    srcSet={hero ? '/media/bust-fallback-340.webp 340w, /media/bust-fallback.webp 540w, /media/bust-fallback-680.webp 680w, /media/bust-fallback-1020.webp 1020w' : undefined}
    sizes={hero ? 'min(78vw, 340px)' : undefined}
    alt={person.portraitAlt} className={hero ? undefined : 'film-still'}
    loading={hero ? 'eager' : 'lazy'} fetchPriority={hero ? 'high' : undefined}
    ref={image => { if (image?.complete && !image.naturalWidth) hideMissingPoster(image); }}
    onError={event => hideMissingPoster(event.currentTarget)} />;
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
          <small data-heading="">{arrival.heading(0,true)}</small>
          <button data-replay="" type="button" aria-label={arrival.replayLabel}>{arrival.replay}</button>
        </div>
      </div>
    </div>
  );
}
