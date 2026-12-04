import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { glyph, specimens, ui } from '../content';
import { ordinary, useArchive } from '../lib/archive';
import NotFound from './NotFound';
import { Cover, mediaFor } from './Specimens';
import HelixMark from './HelixMark';
import MethodStack from './MethodStack';
import RegionPlate from './RegionPlate';
const SignalReadout = lazy(() => import('./SignalReadout'));
const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export default function CasePage() {
  const { slug } = useParams();
  return <Case key={slug} slug={slug} />;
}

function Case({ slug }: { slug?: string }) {
  const { close } = useArchive();
  // Capture the mount only. Hydrating an existing article must never start an entrance.
  const clientMount = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const [animateEntrance] = useState(clientMount);
  const index = specimens.findIndex((s) => s.slug === slug);
  const location = useLocation();
  useEffect(() => {
    if (index < 0) return;
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        close();
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [close, index]);
  if (index < 0) return <NotFound />;
  const item = specimens[index],
    next = specimens[(index + 1) % specimens.length];
  const hasHelix = slug === 'th-intensity' || slug === 'allen-cell-types';
  const methodList = (
    <ol>
      {item.method.map((text) => (
        <li key={text}>{text}</li>
      ))}
    </ol>
  );
  return (
    <article className={'frame case page' + (animateEntrance ? ' is-in' : '')}>
      <Link
        className="textlink"
        to="/#specimens"
        onClick={(e) => {
          if (ordinary(e)) {
            e.preventDefault();
            close();
          }
        }}
      >
        {glyph.back} {ui.allWork}
      </Link>
      <div className="case-title">
        <p className="eyebrow">
          {item.context} · {item.dates}
        </p>
        <h1 className="mask-rise">
          <span>{item.title}</span>
        </h1>
        <p className="rise">{item.question}</p>
        {slug === 'signalor-diagnostics' && (
          <Suspense fallback={null}><SignalReadout animateEntrance={animateEntrance} /></Suspense>
        )}
        <ul className="stack rise">
          {item.stack.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>
      <figure>
        <Cover item={item} detail />
        {!mediaFor(item).video && item.schematic && (
          <figcaption>{ui.schematic}</figcaption>
        )}
      </figure>
      <div className="case-body rise">
        <nav aria-label={ui.caseNav}>
          {ui.sections.map((s) => (
            <Link
              key={s}
              to={'#' + s.toLowerCase()}
              replace
              state={location.state}
            >
              {s}
            </Link>
          ))}
        </nav>
        <div className="reading">
          <section id="question">
            <h2>{ui.sections[0]}</h2>
            <p>{item.inquiry}</p>
          </section>
          <section id="method">
            <h2>{ui.sections[1]}</h2>
            {slug === 'midi-composer' ? (
              <MethodStack method={item.method} />
            ) : hasHelix ? (
              <div className="helix-method">
                <HelixMark />
                {methodList}
              </div>
            ) : (
              methodList
            )}
            {slug === 'th-intensity' && <RegionPlate item={item} />}
          </section>
          <section id="evidence">
            <h2>{ui.sections[2]}</h2>
            <dl>
              {item.evidence.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section id="limits">
            <h2>{ui.sections[3]}</h2>
            {item.limits.map((s) => (
              <p key={s}>{s}</p>
            ))}
          </section>
          <section id="source">
            <h2>{ui.source}</h2>
            <ul>
              {item.links.map((l) => (
                <li key={l.href}>
                  {l.href.startsWith('/') ? (
                    <Link to={l.href}>{l.label}</Link>
                  ) : (
                    <a href={l.href}>{l.label} {glyph.outbound}</a>
                  )}
                </li>
              ))}
            </ul>
            {item.audio && (
              <figure className="audio">
                <figcaption>{ui.audio}</figcaption>
                <audio
                  controls
                  preload="none"
                  src={item.audio}
                  aria-label={ui.audio}
                />
              </figure>
            )}
          </section>
        </div>
      </div>
      <footer className="case-footer">
        <Link to={'/work/' + next.slug}>
          <small className="eyebrow">{ui.nextCase}</small>
          {next.title} {glyph.forward}
        </Link>
        <Link to="/#contact">{ui.contact}</Link>
      </footer>
    </article>
  );
}
