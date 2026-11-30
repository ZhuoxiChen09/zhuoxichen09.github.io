import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { proof, specimens, ui } from '../content';
import { FilmStill } from './HeroSlot';

// Where each leader lands on the figure, as a fraction of its width.
// Rows sit at one sixth, one half and five sixths of the figure's height:
// hairline, cheek, shoulder on each side.
const reach = [0.3, 0.27, 0.2, 0.3, 0.27, 0.2];

export default function Proof() {
  const sides = [proof.slice(0, 3), proof.slice(3, 6)];
  return (
    <section id="proof" aria-labelledby="proof-title">
      <div className="frame proof-frame">
        <h2 id="proof-title">{ui.proof}</h2>
        <div className="pin-plate">
          {sides.map((side, s) => (
            <ul key={s} className={'pins pins-' + (s ? 'right' : 'left')}>
              {side.map((p, i) => (
                <li
                  key={p.label}
                  className="pin"
                  style={{ '--reach': reach[s * 3 + i] } as CSSProperties}
                >
                  <Link
                    to={p.href}
                    aria-label={p.label + ' · ' + p.value + ' ' + p.qualifier}
                  >
                    <span className="pin-label">{p.label}</span>
                    <span className="pin-value">{p.value}</span>
                    <small>{p.qualifier}</small>
                  </Link>
                  <span className="leader" aria-hidden="true" />
                </li>
              ))}
            </ul>
          ))}
          <div className="dock" data-dock="measure">
            <FilmStill />
          </div>
        </div>
        <div className="proof-case">
          <Link to="/work/th-intensity">
            {specimens.find((s) => s.slug === 'th-intensity')?.title} →
          </Link>
        </div>
      </div>
    </section>
  );
}
