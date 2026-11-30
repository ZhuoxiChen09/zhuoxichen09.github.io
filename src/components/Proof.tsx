import { Link } from 'react-router';
import { proof, specimens, ui } from '../content';
import { FilmStill } from './HeroSlot';

export default function Proof() {
  return (
    <section id="proof" aria-labelledby="proof-title">
      <div className="frame film-layout">
        <div>
          <h2 id="proof-title">{ui.proof}</h2>
          <dl className="metrics">
            {proof.map((p) => (
              <div key={p.label} className="metric">
                <dt>{p.label}</dt>
                <dd>
                  <Link to={p.href} aria-label={p.label + ' · ' + p.value + ' ' + p.qualifier}>
                    {p.value}
                  </Link>
                  <small>{p.qualifier}</small>
                </dd>
              </div>
            ))}
          </dl>
          <div className="proof-case">
            <Link to="/work/th-intensity">
              {specimens.find((s) => s.slug === 'th-intensity')?.title} →
            </Link>
          </div>
        </div>
        <FilmStill />
      </div>
    </section>
  );
}
