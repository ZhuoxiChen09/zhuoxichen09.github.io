import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { glyph, experience, leadership, ui } from '../content';
import { pendingLanding } from '../lib/landing-reload';
import { FilmStill } from './HeroSlot';

function RoleDetails({ role }: { role: (typeof experience)[number] }) {
  return (
    <>
      <p className="job-title">{role.title}</p>
      {!!role.bullets.length && (
        <ul>
          {role.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      )}
      {role.link && (
        <Link className="textlink" to={role.link.href}>
          {role.link.label} {glyph.outbound}
        </Link>
      )}
    </>
  );
}

export default function Experience() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(() => pendingLanding?.role ?? 0);
  const selected = useRef(active);
  const activate = useCallback((i:number) => {
    if (selected.current === i) return;
    selected.current = i;
    setActive(i);
  }, []);
  useEffect(() => {
    if (!root.current) return;
    const rows = Array.from(
      root.current.querySelectorAll<HTMLElement>('.ledger-row')
    );
    const choose = () => {
      const focused = document.activeElement?.closest<HTMLElement>('.ledger-row');
      if (focused && rows.includes(focused)) { activate(rows.indexOf(focused)); return; }
      const line = innerHeight * 0.4;
      const distances = rows.map((el) => {
        const r = el.getBoundingClientRect();
        return Math.abs(r.top + Math.min(r.height * 0.5, 48) - line);
      });
      const next = distances.indexOf(Math.min(...distances));
      activate(next);
    };
    const motion = matchMedia('(prefers-reduced-motion:no-preference)');
    const reveal = new IntersectionObserver((entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        reveal.unobserve(entry.target);
        if (motion.matches)
          entry.target.animate(
            [{ transform: 'translateY(12px)' }, { transform: 'none' }],
            {
              duration: 450,
              delay: 35 * rows.indexOf(entry.target as HTMLElement),
              easing: 'ease-out',
            }
          );
      })
    );
    rows.forEach((r) => reveal.observe(r));
    window.addEventListener('scroll', choose, { passive: true });
    choose();
    return () => {
      reveal.disconnect();
      window.removeEventListener('scroll', choose);
    };
  }, [activate]);
  return (
    <section
      ref={root}
      id="experience"
      className="ledger-room frame"
      data-role-index={active}
    >
      <h2>{ui.experience}</h2>
      <div className="ledger-list">
        {experience.map((r, i) => (
          <article
            key={r.org}
            className="ledger-row role"
            tabIndex={0}
            data-active={active === i}
            onPointerEnter={() => activate(i)}
            onFocus={() => activate(i)}
          >
            <div className="ledger-meta">
              <span>{r.dates}</span>
            </div>
            <h3 aria-label={r.org}>
              <span className="org-name">{r.org}</span>
              <span className="org-letters" aria-hidden="true">
                {[...r.org].map((ch, j) => (
                  <span className="org-glyph" key={j}>
                    <i
                      data-letter={ch}
                      style={{ '--letter': j } as CSSProperties}
                    >
                      {ch}
                    </i>
                  </span>
                ))}
              </span>
            </h3>
            <RoleDetails role={r} />
          </article>
        ))}
        <section className="leadership" aria-labelledby="leadership-title">
          <h3 id="leadership-title">{ui.leadership}</h3>
          {leadership.map((r) => (
            <article key={r.org}>
              <h4>{r.org}</h4>
              <p className="leadership-role">{r.title} · {r.dates}</p>
              <p>{r.summary}</p>
            </article>
          ))}
        </section>
      </div>
      <aside className="ledger-rail">
        <figure>
          <div className="dock" data-dock="roles">
            <FilmStill />
          </div>
          <figcaption>
            {experience[active].org}
          </figcaption>
        </figure>
      </aside>
    </section>
  );
}
