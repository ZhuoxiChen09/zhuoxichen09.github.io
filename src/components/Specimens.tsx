import {
  useCallback,
  useContext,
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { Link } from 'react-router';
import SpecimenSheet, { poster } from './SpecimenSheet';
import { glyph, also, limits, specimens, ui, type Specimen } from '../content';
import { ArchiveBridge, ordinary } from '../lib/archive';
import type { Archive, Hover, Mode } from '../engine/Archive';
import ArchiveCursor from './ArchiveCursor';

import { pendingLanding } from '../lib/landing-reload';

export function mediaFor(item: Specimen) {
  const base = '/media/' + item.media;
  return {
    video: __MEDIA__.includes(base + '.mp4') ? base + '.mp4' : undefined,
    still: __MEDIA__.includes(base + '.webp') ? base + '.webp' : undefined,
  };
}
export function Cover({
  item,
  detail = false,
}: {
  item: Specimen;
  detail?: boolean;
}) {
  const surface = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    video = useRef<HTMLVideoElement>(null);
  const media = mediaFor(item);
  useEffect(() => {
    const root = surface.current,
      target = canvas.current;
    if (!root || !target) return;
    let cancelled = false;
    const artwork = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        artwork.disconnect();
        import('../lib/covers').then(async ({ drawCover }) => {
          await Promise.all([
            document.fonts.load('400 47px "Newsreader Variable"'),
            item.slug === 'syllabus-tasks' &&
              document.fonts.load('500 28px "Geist Mono Variable"', '1234'),
          ]);
          if (!cancelled) drawCover(target, item);
        });
      },
      { rootMargin: '200px' }
    );
    artwork.observe(root);
    const clip = video.current;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    function sync() {
      if (!clip) return;
      if (visible && innerWidth >= 900 && !reduce.matches && !document.hidden)
        void clip.play().catch(() => {});
      else clip.pause();
    }
    const playback = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    if (clip) {
      playback.observe(root);
      reduce.addEventListener('change', sync);
      document.addEventListener('visibilitychange', sync);
    }
    return () => {
      cancelled = true;
      artwork.disconnect();
      playback.disconnect();
      clip?.pause();
      reduce.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [item]);
  return (
    <div
      ref={surface}
      className="sleeve"
      data-cover={item.slug}
      data-detail={detail || undefined}
      style={{ backgroundColor: item.color[0], color: item.color[1] }}
    >
      <canvas ref={canvas} width="840" height="560" aria-hidden="true" />
      {media.still && <img src={media.still} alt="" loading="lazy" />}
      {media.video && (
        <video
          ref={video}
          src={media.video}
          muted
          playsInline
          loop
          preload="none"
          poster={media.still}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
export default function Specimens() {
  const { engine, onMode } = useContext(ArchiveBridge)!;
  const notify = useRef(onMode);
  useLayoutEffect(() => {
    notify.current = onMode;
  }, [onMode]);
  const runway = useRef<HTMLDivElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [enhanced, setEnhanced] = useState(() => !!pendingLanding?.shelf);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(() => enhanced ? Math.max(0, specimens.findIndex(s => s.slug === pendingLanding?.front)) : 0);
  const [dir, setDir] = useState(1);
  const [mode, setMode] = useState<Mode>('shelf');
  const [hover, setHover] = useState<{ kind: Hover; i: number }>({
    kind: 'none',
    i: -1,
  });
  const item = specimens[active];

  const choose = useCallback(
    (i: number) => {
      if (
        !runway.current ||
        !sticky.current ||
        !engine.current ||
        engine.current.mode !== 'shelf'
      )
        return;
      const rect = runway.current.getBoundingClientRect();
      const bar = parseFloat(getComputedStyle(sticky.current).top);
      const travel = rect.height - sticky.current.offsetHeight;
      window.scrollTo(
        0,
        scrollY + rect.top - bar + ((i + 0.5) / specimens.length) * travel
      );
      engine.current.select(i);
    },
    [engine]
  );

  useEffect(() => {
    const film = runway.current!.closest<HTMLElement>('.film')!;
    const sync = () => setEnhanced(film.dataset.stage === 'on');
    const observer = new MutationObserver(sync);
    observer.observe(film, {
      attributes: true,
      attributeFilter: ['data-stage'],
    });
    sync();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!enhanced || failed) return;
    let disposed = false,
      archive: Archive | undefined;
    const abort = new AbortController();
    const runwayIndex = () => {
      if (!runway.current) return 0;
      const rect = runway.current.getBoundingClientRect();
      const bar = parseFloat(getComputedStyle(sticky.current!).top);
      const p = Math.max(
        0,
        Math.min(
          1,
          (bar - rect.top) /
            Math.max(1, rect.height - sticky.current!.offsetHeight)
        )
      );
      return Math.round(p * (specimens.length - 1));
    };
    const sync = () => {
      if (archive?.mode === 'shelf' && runway.current?.getClientRects().length) archive.select(runwayIndex());
    };
    const observer = new IntersectionObserver(
      async (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        try {
          const [{ Archive }] = await Promise.all([
            import('../engine/Archive'),
            document.fonts.load('400 48px "Newsreader Variable"'),
            document.fonts.load('500 28px "Geist Mono Variable"', '1234'),
          ]);
          if (disposed || !canvas.current) return;
          const index = runwayIndex();
          setActive(index);
          archive = new Archive(canvas.current, {
            index: (i, d) => {
              setActive(i);
              setDir(d);
            },
            choose,
            hover: (kind, i) => setHover({ kind, i }),
            mode: (next, i) => {
              setMode(next);
              notify.current(next, i);
            },
          }, index);
          canvas.current.parentElement!.style.removeProperty('background-image');
          engine.current = archive;
          sync();
        } catch {
          if (!disposed) setFailed(true);
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(runway.current!);
    canvas.current?.addEventListener(
      'webglcontextlost',
      () => setFailed(true),
      { signal: abort.signal }
    );
    window.addEventListener('scroll', sync, {
      passive: true,
      signal: abort.signal,
    });
    window.addEventListener('resize', sync, { signal: abort.signal });
    return () => {
      disposed = true;
      abort.abort();
      observer.disconnect();
      archive?.dispose();
      engine.current = null;
    };
  }, [engine, enhanced, failed, choose]);

  function open(e: MouseEvent<HTMLAnchorElement>, i: number, fromIndex = false) {
    if (!ordinary(e) || !engine.current) return;
    e.preventDefault();
    if (fromIndex) choose(i);
    engine.current.openAt(i);
  }
  function key(e: KeyboardEvent) {
    if (!engine.current || mode !== 'shelf' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const next: Record<string, number> = {
      ArrowLeft: Math.max(0, active - 1),
      ArrowRight: Math.min(specimens.length - 1, active + 1),
      Home: 0,
      End: specimens.length - 1,
    };
    if (e.key in next) choose(next[e.key]);
    else if (e.key === 'Enter' || e.key === ' ') engine.current.open();
    else return;
    e.preventDefault();
  }
  const animated = enhanced && !failed;
  return (
    <section id="specimens" data-shelf={animated ? 'live' : 'still'}>
      <div className="work-runway" ref={runway}>
        <div className="work-stick" ref={sticky}>
          <div className="work-heading">
            <h2>{ui.work}</h2>
            <p>{ui.shelfIntro}</p>
          </div>
          <nav className="work-index" aria-label={ui.work}>
            {specimens.map((s, i) => {
              const label = (
                <>
                  <img
                    src={poster(s)}
                    width="64"
                    height="64"
                    alt=""
                    loading="lazy"
                  />
                  <span>
                    <small>{ui.indexNumber(i, s.evidence[0][1])}</small>
                    <strong>{s.title}</strong>
                  </span>
                </>
              );
              if (!animated) return <a key={s.slug} href={'#plate-' + s.slug}>{label}</a>;
              return (
                <Link
                  key={s.slug}
                  to={'/work/' + s.slug}
                  state={{ plate: s.slug }}
                  aria-current={active === i ? 'true' : undefined}
                  onPointerEnter={(e) => {
                    // Preview only. Scrolling here would move the page under a
                    // resting cursor as the pinned index slides past it.
                    if (e.pointerType === 'mouse')
                      engine.current?.select(i);
                  }}
                  onFocus={() => choose(i)}
                  onClick={(e) => open(e, i, true)}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <div
            className="archive-stage"
            data-mode={mode}
            data-front={item.slug}
          >
            <SpecimenSheet
              item={item}
              index={active}
              dir={dir}
              stamp
              onOpen={(e) => open(e, active)}
            />
            <Link
              className="archive-control"
              to={'/work/' + item.slug}
              state={{plate:item.slug}}
              onClick={e => {
                if (!engine.current || !ordinary(e)) return;
                e.preventDefault();
                if (e.detail===0) engine.current.open();
              }}
              aria-label={ui.work + ' · ' + item.title}
              tabIndex={animated ? 0 : -1}
              onKeyDown={key}
            >
              {animated && (
                <canvas
                  className="archive-canvas"
                  ref={canvas}
                  aria-hidden="true"
                />
              )}
            </Link>
            <div className="pager">
              <button
                aria-label={ui.prev}
                disabled={active === 0}
                onClick={() => choose(active - 1)}
              >
                {glyph.back}
              </button>
              <button
                aria-label={ui.next}
                disabled={active === specimens.length - 1}
                onClick={() => choose(active + 1)}
              >
                {glyph.forward}
              </button>
            </div>
            {animated && (
              <ArchiveCursor
                canvas={canvas}
                kind={hover.kind}
                label={specimens[hover.i]?.title ?? ''}
              />
            )}
          </div>
        </div>
      </div>
      <div className="work-plates">
        {specimens.map((s, i) => (
          <article id={'plate-' + s.slug} key={s.slug}>
            <Link
              className="plate-cover"
              to={'/work/' + s.slug}
              state={{ plate: s.slug }}
              aria-label={s.title}
            >
              <img
                src={poster(s)}
                alt=""
                width="1024"
                height="1024"
                loading="lazy"
              />
            </Link>
            <SpecimenSheet item={s} index={i} />
          </article>
        ))}
      </div>
      <div className="also">
        <h3>{ui.also}</h3>
        {also.map((a) => (
          <p key={a.href}>
            <a href={a.href}>{a.label} {glyph.outbound}</a> {a.note}
          </p>
        ))}
      </div>
      <aside className="limits-note">
        <h3>{ui.limitsHeading}</h3>
        <ul>
          {limits.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </aside>
    </section>
  );
}
