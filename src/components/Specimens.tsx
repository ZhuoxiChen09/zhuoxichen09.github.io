import {
  useContext,
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { ExternalLink } from 'lucide-react';
import { also, limits, specimens, ui, type Specimen } from '../content';
import { ordinary } from '../lib/archive';
import { ArchiveBridge } from '../App';
import type { Archive, Hover, Mode } from '../engine/Archive';
import { RollText } from './RollText';
import ArchiveCursor from './ArchiveCursor';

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
            item.slug === 'syllabus-tasks' && document.fonts.load('500 28px "Geist Mono Variable"', '1234'),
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
      if (visible && !reduce.matches && !document.hidden)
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
  const stage = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0),
    [dir, setDir] = useState(1);
  const [mode, setMode] = useState<Mode>('shelf');
  const [hover, setHover] = useState<{ kind: Hover; i: number }>({
    kind: 'none',
    i: -1,
  });
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    let disposed = false,
      archive: Archive | undefined;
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
          archive = new Archive(canvas.current, {
            index: (i, d) => {
              setActive(i);
              setDir(d);
            },
            hover: (kind, i) => setHover({ kind, i }),
            mode: (m, i) => {
              setMode(m);
              notify.current(m, i);
            },
          });
          engine.current = archive;
        } catch (error) {
          if (!disposed) {
            console.error('Archive renderer unavailable', error);
            setUnavailable(true);
          }
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(stage.current!);
    return () => {
      disposed = true;
      observer.disconnect();
      archive?.dispose();
      engine.current = null;
    };
  }, [engine]);
  const item = specimens[active];
  function key(e: KeyboardEvent) {
    const archive = engine.current;
    if (!archive || mode !== 'shelf') return;
    switch (e.key) {
      case 'ArrowLeft':
        archive.step(-1);
        break;
      case 'ArrowRight':
        archive.step(1);
        break;
      case 'Home':
        archive.select(0);
        break;
      case 'End':
        archive.select(specimens.length - 1);
        break;
      case 'Enter':
      case ' ':
        if (e.target !== canvas.current) return;
        archive.open();
        break;
      default:
        return;
    }
    e.preventDefault();
  }
  return (
    <section id="specimens">
      <div
        ref={stage}
        className="archive-stage"
        data-mode={mode}
        data-front={item.slug}
        onKeyDown={key}
      >
        <canvas
          className="archive-canvas"
          ref={canvas}
          tabIndex={0}
          aria-label={ui.work + ' \u00b7 ' + item.title}
        />
        <div
          className={'shelf-ui ' + (mode === 'shelf' ? '' : 'is-hidden')}
          inert={mode !== 'shelf'}
        >
          <div className="archive-bar">
            <h2>{ui.work}</h2>
            <div className="pager">
              <button
                aria-label={ui.prev}
                onClick={() => engine.current?.step(-1)}
              >
                {'\u2190'}
              </button>
              <button
                aria-label={ui.next}
                onClick={() => engine.current?.step(1)}
              >
                {'\u2192'}
              </button>
            </div>
          </div>
          <div className="archive-caption">
            <div className="caption-copy">
              {item.kind && <small className="eyebrow">{ui[item.kind]}</small>}
              <h3>
                <Link
                  to={'/work/' + item.slug}
                  onClick={(e) => {
                    if (ordinary(e) && engine.current) {
                      e.preventDefault();
                      engine.current.open();
                    }
                  }}
                >
                  <RollText text={item.title} dir={dir} />
                </Link>
              </h3>
              <p>
                <RollText text={item.question} dir={dir} />
              </p>
            </div>
            {item.repo && (
              <a
                className="archive-repo"
                href={item.repo}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={ui.github + ' \u00b7 ' + item.title}
              >
                {ui.github} <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>
        <div className="dock" data-dock="shelf" aria-hidden="true" />
        <ArchiveCursor
          canvas={canvas}
          kind={hover.kind}
          label={specimens[hover.i]?.title ?? ''}
        />
      </div>
      <nav
        className={
          unavailable ? 'archive-links' : 'archive-links accessible-index'
        }
        aria-label={ui.work}
      >
        {specimens.map((s) => (
          <Link key={s.slug} to={'/work/' + s.slug}>
            {s.title}
          </Link>
        ))}
      </nav>
      <div className="also">
        <h3>{ui.also}</h3>
        {also.map((a) => (
          <p key={a.href}>
            <a href={a.href}>{a.label} ↗</a> {a.note}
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
