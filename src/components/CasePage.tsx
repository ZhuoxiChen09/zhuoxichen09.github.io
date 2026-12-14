import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { glyph, specimens, ui } from '../content';
import { ordinary, useArchive } from '../lib/archive';
import NotFound from './NotFound';
import { CaseCover } from './case/CaseCover';
import { bindCase, watchMotion, inMotion } from './case/scroll';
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
  const article = useRef<HTMLElement>(null);
  const motion = useSyncExternalStore(watchMotion, inMotion, serverSnapshot);
  useLayoutEffect(() => {
    if (article.current) return bindCase(article.current, motion);
  }, [motion]);
  useEffect(() => {
    // Announce the destination only once the shelf preview is no longer inert.
    if (animateEntrance && !location.hash && !article.current?.closest('[inert]') &&
        document.activeElement === document.body)
      article.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, [animateEntrance, location.key, location.hash]);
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
  const split = item.title.indexOf(' ');
  const context = <p className="eyebrow">{item.context} · {item.dates}</p>;
  const title = (
    <h1 className="mask-rise" tabIndex={-1} aria-label={item.title}>
      <span>
        <span>{item.title.slice(0, split)}</span>{' '}
        <i aria-hidden="true" />
        <span>{item.title.slice(split + 1)}</span>
      </span>
    </h1>
  );
  const cover = <CaseCover item={item} index={index} motion={motion} />;
  const methodList = (
    <ol>
      {item.method.map((text) => (
        <li key={text}>{text}</li>
      ))}
    </ol>
  );
  return (
    <article ref={article} className={'frame case page' + (animateEntrance ? ' is-in' : '')}
      data-motion={motion || undefined}>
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
      {motion && (
        <div key="title" className="case-title case-pin">
          {context}
          <div className="case-screen">
            {title}
            {cover}
          </div>
        </div>
      )}
      <div key={motion ? 'lede' : 'title'} className={motion ? 'case-lede' : 'case-title'}>
        {!motion && <>{context}{title}</>}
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
      {!motion && cover}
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
          <div className="evidence-rail" aria-hidden="true"><i /></div>
          <section id="question">
            <h2><i aria-hidden="true" />{ui.sections[0]}</h2>
            <p className="inquiry">{item.inquiry.split(/(\s+)/).map((part, i) =>
              i % 2 ? part : <span key={i}>{part}</span>
            )}</p>
          </section>
          <section id="method">
            <h2><i aria-hidden="true" />{ui.sections[1]}</h2>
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
            <h2><i aria-hidden="true" />{ui.sections[2]}</h2>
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
            <h2><i aria-hidden="true" />{ui.sections[3]}</h2>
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
