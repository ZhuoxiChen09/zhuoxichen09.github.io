import { useEffect, useRef } from 'react';
import { education as e, rooms, ui } from '../content';
import { FilmStill } from './HeroSlot';

export default function Education({ plate = false }: { plate?: boolean }) {
  const line = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!line.current) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        line.current!.dataset.drawn = 'true';
        observer.disconnect();
      }
    });
    observer.observe(line.current);
    return () => observer.disconnect();
  }, []);
  return (
    <section id="education" className={plate ? 'diploma' : 'split-section'}>
      <h2 className="section-label">{ui.education}</h2>
      {plate && (
        <div className="dock diploma-seal" data-dock="study">
          <FilmStill />
        </div>
      )}
      <div className="education-copy">
        <p className="eyebrow">{e.dates}</p>
        <h3>{e.school}</h3>
        {plate && (
          <div ref={line} className="degree-timeline" aria-hidden="true">
            <span>{rooms.start}</span>
            <i />
            <span>{rooms.finish}</span>
          </div>
        )}
        {e.degrees.map((d) => (
          <p key={d}>{d}</p>
        ))}
        <p>
          {e.honors}{' '}
          {plate && (
            <span className="honor-marks" aria-hidden="true">
              {Array.from({ length: 7 }, (_, i) => (
                <i key={i} />
              ))}
            </span>
          )}
        </p>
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
