import {
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';
import { ArchiveBridge, ArchiveContext } from './lib/archive';
import type { Archive, Mode } from './engine/Archive';
import { metadata, origin, specimens } from './content';
import { RouterView } from './router';
import Header from './components/Header';
import SkipLink from './components/SkipLink';

import { initialLanding } from './lib/landing-reload';

export default function App() {
  const initialVisit = useRef(true);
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
  const runwayY = useRef(0);
  const departedPlate = useRef('');
  const proofReturn = useRef<{ key: string; index: number; y: number } | null>(null);
  const navigationType = useNavigationType();
  function onMode(mode: Mode, index: number) {
    const item = specimens[index];
    if (mode === 'opening') runwayY.current = window.scrollY;
    setPhase(mode);
    setSlug(item.slug);
    if (mode === 'closing') closing.current = true;
    if (mode === 'detail')
      navigate('/work/' + item.slug, {
        state: { sable: true, runwayY: runwayY.current },
      });
    if (mode === 'shelf') {
      closing.current = false;
      navigate('/#specimens', {
        replace: true,
        state: { runwayY: runwayY.current, focusShelf: true },
      });
    }
  }
  function close() {
    if (closing.current || phase === 'opening') return;
    if (fromArchive && engine.current?.mode === 'detail') {
      engine.current.close();
      return;
    }
    const plate = specimens.find((s) => s.slug === location.state?.plate);
    navigate(plate ? '/#plate-' + plate.slug : '/#specimens', {
      state: location.state?.sable
        ? { runwayY: location.state.runwayY }
        : undefined,
    });
  }
  useLayoutEffect(() => {
    // Back can arrive between the history update and the case's React commit.
    const returnFromCase = () => {
      if (window.location.pathname === '/' && engine.current?.mode === 'detail') {
        engine.current.close();
        window.scrollTo(0, runwayY.current);
      }
    };
    window.addEventListener('popstate', returnFromCase);
    return () => window.removeEventListener('popstate', returnFromCase);
  }, []);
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
    const fragment = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    const pin = home && navigationType === 'POP' && proofReturn.current?.key === location.key
      ? proofReturn.current : null;
    // A lazy case supplies its own heading when ready. Focusing its empty
    // main first makes NVDA announce a blank document.
    const openingCase = !location.hash && specimens.some(s => path === '/work/' + s.slug);
    if (prev.current !== location.key && !pin && !openingCase) {
      // Put the next Tab at the destination, including links from the 404.
      const heading = fragment?.querySelector<HTMLElement>('h2, .plate-cover');
      if (heading?.matches('h2')) heading.tabIndex = -1;
      const target = home && location.state?.focusShelf
        ? document.querySelector<HTMLElement>('.archive-control')
        : heading;
      (target || document.getElementById('main'))?.focus({ preventScroll: true });
    }
    prev.current = location.key;
    if (!home && location.state?.plate)
      departedPlate.current = location.state.plate;
    const returning = path === '/' && engine.current?.mode === 'detail';
    if (returning) engine.current?.close();
    if (initialVisit.current && home && initialLanding) window.scrollTo(0, initialLanding.y);
    else if (path === '/' && (returning || Number.isFinite(location.state?.runwayY)))
      window.scrollTo(0, returning ? runwayY.current : location.state.runwayY);
    else if (pin) {
      proofReturn.current = null;
      const link = document.querySelectorAll<HTMLAnchorElement>('.proof-pins a')[pin.index];
      // Browser history restores an old fragment (e.g. #main) after popstate.
      // Restore the pin once that task has finished.
      window.setTimeout(() => {
        if (!link?.isConnected) return;
        link.focus({ preventScroll: true });
        window.scrollTo(0, pin.y);
      }, 0);
    } else if (fragment) fragment.scrollIntoView();
    else if (home && navigationType === 'POP' && departedPlate.current)
      document
        .getElementById('plate-' + departedPlate.current)
        ?.scrollIntoView();
    else window.scrollTo(0, 0);
    initialVisit.current = false;
    if (home) departedPlate.current = '';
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
        <main id="main" tabIndex={-1} data-archive-mode={phase}
          onClickCapture={e => {
            // Two pins share the same case. Keep the exact keyboard origin for Back.
            if (e.detail || !(e.target instanceof Element)) return;
            const pin = e.target.closest<HTMLAnchorElement>('.proof-pins a');
            if (!pin) return;
            const pins = e.currentTarget.querySelectorAll<HTMLAnchorElement>('.proof-pins a');
            proofReturn.current = { key: location.key, index: Array.from(pins).indexOf(pin), y: scrollY };
          }}>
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
