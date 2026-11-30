import { Link } from 'react-router';
import { person, ui } from '../content';

const hasClips = ['/media/arrive.mp4', '/media/cross.mp4'].every((url) =>
  __MEDIA__.includes(url)
);
const arrivalPoster = ['/media/arrive.webp', '/media/cross.webp'].find((url) =>
  __MEDIA__.includes(url)
) ?? '/media/portrait-still.webp';
const finalPoster = __MEDIA__.includes('/media/cross.webp')
  ? '/media/cross.webp'
  : arrivalPoster;

export function FilmStill() {
  return <img className="film-still" src={finalPoster} alt="" loading="lazy" />;
}

export default function HeroSlot() {
  return (
    <section id="hero" className="frame film-layout hero" aria-labelledby="identity">
      <div className="hero-copy">
        <div className="hero-title">
          <p className="eyebrow">{person.eyebrow}</p>
          <h1 id="identity">{person.legalName}</h1>
          <p className="headline">
            {person.headline}<br />{person.subhead}
          </p>
        </div>
        <div className="hero-intro">
          <p className="support">{person.support}</p>
          <p className="seeking">{person.seeking}</p>
          <div className="actions">
            <a className="primary" href="#specimens">{ui.viewWork} ↓</a>
            <Link className="textlink" to="/cv">{ui.cv}</Link>
          </div>
        </div>
      </div>
      <div className="dock" data-dock="arrive">
      <div id="portrait-mount">
        <img src={arrivalPoster} alt={person.portraitAlt} fetchPriority="high" />
        {hasClips && (
          <>
            <img className="final-frame" src={finalPoster} alt="" />
            <video
              data-film="arrive"
              data-src="/media/arrive.mp4"
              muted playsInline preload="none" aria-hidden="true"
            />
            <video
              data-film="cross"
              data-src="/media/cross.mp4"
              poster={finalPoster}
              muted playsInline preload="none" aria-hidden="true"
            />
          </>
        )}
      </div>
      </div>
    </section>
  );
}
