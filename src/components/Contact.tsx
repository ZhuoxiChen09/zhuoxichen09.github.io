import { Link } from 'react-router';
import { glyph, arrival, letter, person, socials, ui } from '../content';
import DotWord from './DotWord';
import { FilmStill } from './HeroSlot';

const clip = '/media/contact.mp4';
const last = '/media/contact-last.webp';
const cut = '/media/contact-cut.webp';
const hasEnding = [clip, last, cut].every((url) => __MEDIA__.includes(url));

export default function Contact() {
  return (
    <section id="contact" className="letter" aria-labelledby="letter-title">
      <div className="letter-word" aria-hidden="true">
        <span><DotWord letter word={arrival.first} /></span>
        <span><DotWord letter word={arrival.last} /></span>
      </div>
      <div className="dock" data-dock="letter">
        <FilmStill />
      </div>
      {hasEnding && (
        <video
          hidden
          aria-hidden="true"
          muted
          playsInline
          preload="none"
          data-src={clip}
          data-last={last}
          data-cut={cut}
        />
      )}
      <div className="letter-copy">
        <h2 id="letter-title">{ui.contact}</h2>
        <p>{person.contact}</p>
        <nav className="contact-links" aria-label={ui.contact}>
          {socials.map((s) => (
            <a key={s.href} href={s.href}>
              {s.label} {glyph.outbound}
            </a>
          ))}
          <Link to="/cv">{ui.cv}</Link>
          {__HAS_PDF__ && (
            <a href="/cv.pdf" download={ui.filename}>
              {ui.pdf} {glyph.download}
            </a>
          )}
          {person.email && (
            <a href={'mailto:' + person.email}>{person.email}</a>
          )}
        </nav>
      </div>
      <p className="letter-caption">
        <span>{letter.caption}</span>
        <span>{letter.held}</span>
      </p>
    </section>
  );
}
