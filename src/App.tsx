import {
  createContext,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ArchiveContext } from './lib/archive';
import type { Archive, Mode } from './engine/Archive';
import { metadata, origin, specimens } from './content';
import { RouterView } from './router';
import Header from './components/Header';
import SkipLink from './components/SkipLink';

export const ArchiveBridge = createContext<{
  engine: RefObject<Archive | null>;
  onMode: (mode: Mode, index: number) => void;
} | null>(null);

export default function App() {
  const location = useLocation(),
    navigate = useNavigate();
  const engine = useRef<Archive | null>(null);
  const [phase, setPhase] = useState<Mode>('shelf'),
    [slug, setSlug] = useState('');
  const home = location.pathname === '/',
    casePath = '/work/' + slug;
  const fromArchive =
    !!slug && location.pathname === casePath && !!location.state?.sable;
  const transit = phase === 'opening' || phase === 'closing';
  const closing = useRef(false);
  function onMode(mode: Mode, index: number) {
    const item = specimens[index];
    setPhase(mode);
    setSlug(item.slug);
    if (mode === 'closing') closing.current = true;
    if (mode === 'detail')
      navigate('/work/' + item.slug, { state: { sable: true } });
    if (mode === 'shelf') {
      closing.current = false;
      navigate('/#specimens', { replace: true });
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLCanvasElement>('.archive-canvas')
          ?.focus({ preventScroll: true })
      );
    }
  }
  function close() {
    if (closing.current || phase === 'opening') return;
    if (fromArchive && engine.current?.mode === 'detail') {
      engine.current.close();
      return;
    }
    navigate('/#specimens');
  }
  const prev = useRef(location.key);
  useLayoutEffect(() => {
    const path = location.pathname.replace(/\/$/, '') || '/';
    const meta = metadata(path);
    document.title = meta.title;
    for (const [selector, value] of Object.entries({
      'meta[name="description"]': meta.description,
      'meta[property="og:title"]': meta.title,
      'meta[property="og:description"]': meta.description,
      'meta[property="og:url"]': origin + path,
    }))
      document.querySelector(selector)?.setAttribute('content', value);
    document
      .querySelector('link[rel="canonical"]')
      ?.setAttribute('href', origin + path);
    if (prev.current !== location.key)
      document
        .querySelector<HTMLElement>('#main')
        ?.focus({ preventScroll: true });
    prev.current = location.key;
    if (path === '/' && engine.current?.mode === 'detail')
      engine.current.close();
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
    if (!home && !fromArchive) {
      setPhase('shelf');
      setSlug('');
      closing.current = false;
    }
  }, [location.key, location.pathname, location.hash, home, fromArchive]);
  return (
    <ArchiveBridge.Provider value={{ engine, onMode }}>
      <ArchiveContext.Provider
        value={{ open: () => engine.current?.open(), close }}
      >
        <SkipLink />
        <Header />
        <main id="main" tabIndex={-1} data-archive-mode={phase}>
          {(home || fromArchive) && (
            <div className="landing" hidden={!home && !transit}>
              <RouterView path="/" />
            </div>
          )}
          {(transit || !home) && (
            <div
              className={transit ? 'case-underlay' : undefined}
              inert={transit}
            >
              <RouterView path={transit ? casePath : undefined} />
            </div>
          )}
        </main>
      </ArchiveContext.Provider>
    </ArchiveBridge.Provider>
  );
}
