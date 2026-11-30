import { Link } from 'react-router';
import { person, socials, ui } from '../content';
import { FilmStill } from './HeroSlot';
export default function Contact() {
  return (
    <section id="contact">
      <div className="frame film-layout">
        <div>
          <h2>{ui.contact}</h2>
          <p>{person.contact}</p>
          <div className="contact-links">
            {socials.map((s) => (
              <a href={s.href} key={s.href}>
                {s.label} ↗
              </a>
            ))}
            {person.email && (
              <a href={'mailto:' + person.email}>{person.email}</a>
            )}
            <Link to="/cv">{ui.cv}</Link>
            {__HAS_PDF__ && (
              <a href="/cv.pdf" download={ui.filename}>
                {ui.pdf} ↓
              </a>
            )}
          </div>
        </div>
        <div className="dock" data-dock="letter">
          <FilmStill />
        </div>
      </div>
    </section>
  );
}
