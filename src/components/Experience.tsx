import { Link, useLocation } from 'react-router';
import SignalReadout from './SignalReadout';
import { experience, ui } from '../content';
export default function Experience() {
  const landing = useLocation().pathname === '/';
  return (
    <section id="experience" className="split-section">
      <h2>{ui.experience}</h2>
      <div>
        {experience.map((r) => (
          <article className="role" key={r.org}>
            <p className="eyebrow">{r.dates}</p>
            <h3>{r.org}</h3>
            <p className="job-title">{r.title}</p>
            {landing && r.org === 'Signalor' && <SignalReadout />}
            {r.bullets.length > 0 && (
              <ul>
                {r.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
            {r.link && (
              <Link className="textlink" to={r.link.href}>
                {r.link.label} ↗
              </Link>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
