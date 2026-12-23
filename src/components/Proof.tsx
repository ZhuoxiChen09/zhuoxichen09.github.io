import { Link } from 'react-router';
import { proof, ui } from '../content';

export default function Proof() {
  const longest = Math.max(...proof.flatMap(p => p.bars.map(bar => bar.percent)));
  return (
    <section id="proof" aria-labelledby="proof-title">
      <h2 id="proof-title" className="sr-only">{ui.proof}</h2>
      <svg className="pin-leaders" aria-hidden="true">
        {proof.map(p => <g key={p.label}>
          <path pathLength="1" /><circle r="5.5" /><circle r="1.6" />
        </g>)}
      </svg>
      <ol className="proof-pins">
        {proof.map(p => <li key={p.label}>
          <Link to={p.href} aria-label={[p.label+':', p.value, p.versus+'.', p.qualifier].join(' ')}>
            <span className="pin-label">{p.label}</span>
            <span className="pin-value">{p.value}</span>
            <span className="pin-versus">{p.versus}</span>
            <span className="pin-bars">
              {p.bars.map(bar => <span key={bar.label}>
                <span>{bar.label}</span>
                <i><b style={{width:100*bar.percent/longest+'%'}} /></i>
                <span>{bar.value}</span>
              </span>)}
            </span>
            <small>{p.qualifier}</small>
          </Link>
        </li>)}
      </ol>
    </section>
  );
}
