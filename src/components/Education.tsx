import { education as e, ui } from '../content';
export default function Education() {
  return (
    <section id="education" className="split-section">
      <h2 className="section-label">{ui.education}</h2>
      <div className="education-copy">
        <p className="eyebrow">{e.dates}</p>
        <h3>{e.school}</h3>
        {e.degrees.map((d) => (
          <p key={d}>{d}</p>
        ))}
        <p>{e.honors}</p>
        <h4>{ui.certificates}</h4>
        <ul>
          {e.certificates.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <h4>{ui.languages}</h4>
        <p>{e.languages}</p>
      </div>
    </section>
  );
}
