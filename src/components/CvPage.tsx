import { Link } from 'react-router';
import { useEffect, useRef } from 'react';
import { origin, person, skills, socials, specimens, ui } from '../content';
import Experience from './Experience';
import Education from './Education';
export default function CvPage() {
  const article = useRef<HTMLElement>(null);
  useEffect(() => {
    const originals = new Map<HTMLAnchorElement, string>();
    function beforePrint() {
      for (const link of article.current?.querySelectorAll<HTMLAnchorElement>(
        'a[href^="/"]'
      ) ?? []) {
        const path = link.getAttribute('href');
        if (path) {
          originals.set(link, path);
          link.href = new URL(path, origin).href;
        }
      }
    }
    function afterPrint() {
      for (const [link, path] of originals) link.setAttribute('href', path);
      originals.clear();
    }
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', afterPrint);
    return () => {
      afterPrint();
      window.removeEventListener('beforeprint', beforePrint);
      window.removeEventListener('afterprint', afterPrint);
    };
  }, []);
  return (
    <article className="frame cv" ref={article}>
      <div className="print-actions">
        <button className="textlink" onClick={() => window.print()}>
          {ui.print}
        </button>
        {__HAS_PDF__ && (
          <a className="textlink" download={ui.filename} href="/cv.pdf">
            {ui.pdf}
          </a>
        )}
      </div>
      <h1>{person.fullName}</h1>
      <p>
        {person.affiliation} · {person.classYear} · {person.location}
      </p>
      <p>{person.seeking}</p>
      <div className="contact-links">
        {socials.map((s) => (
          <a key={s.href} href={s.href}>
            {s.label}
          </a>
        ))}
        {person.email && <a href={'mailto:' + person.email}>{person.email}</a>}
      </div>
      <Education />
      <Experience />
      <section>
        <h2>{ui.projects}</h2>
        {specimens.map((s) => (
          <div className="cv-project" key={s.slug}>
            <h3>
              <Link to={'/work/' + s.slug}>{s.title}</Link>
            </h3>
            <p>
              {s.evidence
                .map(([label, value]) => label + ' — ' + value)
                .join(' · ')}
            </p>
          </div>
        ))}
      </section>
      <section>
        <h2>{ui.skills}</h2>
        <ul>
          {skills.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>
    </article>
  );
}
