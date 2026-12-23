import { lazy, Suspense, useLayoutEffect, useRef } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import NotFound from './components/NotFound';
import HeroSlot from './components/HeroSlot';
import Proof from './components/Proof';
import Specimens from './components/Specimens';
import Experience from './components/Experience';
import Education from './components/Education';
import Aside from './components/Aside';
import Contact from './components/Contact';
import './stage/stage.css';
import './stage/measure.css';
import './stage/sheet.css';
import './stage/shelf.css';
import './stage/rooms.css';
import './stage/letter.css';
import { moved } from './content';
import { motionQuery, printContext } from './stage/query';
import { consumeLandingPosition, rememberLanding } from './lib/landing-reload';
const CasePage = lazy(() => import('./components/CasePage'));

function Shelf() {
  return <div className="frame"><Specimens /></div>;
}
function Roles() { return <Experience />; }
function Study() {
  return <div className="frame study-rooms"><Education plate /><Aside /></div>;
}

const scenes = [
  { id: 'arrive', View: HeroSlot },
  { id: 'measure', View: Proof },
  { id: 'shelf', View: Shelf },
  { id: 'roles', View: Roles },
  { id: 'study', View: Study },
  { id: 'letter', View: Contact },
] as const;

// Chromium can report a parked cursor before hydration or during the engine download.
function capturePointer(initial?: PointerEvent, untilLoad = false) {
  let last = initial;
  const events = new AbortController();
  const stop = () => { events.abort(); return last; };
  window.addEventListener('pointermove', event => { last = event; }, { signal: events.signal });
  if (untilLoad) window.addEventListener('load', stop, { signal: events.signal, once: true });
  return stop;
}

let beforeMount = typeof window !== 'undefined' && location.pathname === '/' &&
  document.readyState !== 'complete' && matchMedia(motionQuery).matches &&
  typeof WebGL2RenderingContext !== 'undefined' ? capturePointer(undefined, true) : undefined;

function loadLandingStage(root: HTMLElement, resuming: boolean) {
  const canvas = root.querySelector<HTMLCanvasElement>('.print-stage')!;
  const opening = root.querySelector<HTMLElement>('.opening')!;
  const motion = matchMedia(motionQuery);
  let generation = 0;
  let stopEngine: (() => void) | undefined;
  let takePointer = beforeMount;
  beforeMount = undefined;

  function showStill() {
    resuming = false;
    delete root.dataset.resuming;
    root.dataset.stage = 'still';
    root.dataset.source = 'still';
    canvas.remove();
  }

  async function configure() {
    const token = ++generation;
    const pointer = takePointer?.();
    takePointer = undefined;
    try {
      if (!motion.matches || typeof WebGL2RenderingContext === 'undefined' || !printContext(canvas)) {
        showStill();
        return;
      }
      if (!canvas.parentElement) root.insertBefore(canvas, opening);
      if (!resuming) root.dataset.stage = 'loading';
      takePointer = capturePointer(pointer);
      const { mountStage } = await import('./stage/Stage');
      if (generation !== token) return;
      stopEngine = mountStage(root, resuming, takePointer());
      takePointer = undefined;
      // From here the engine owns preference changes and context restoration.
      motion.removeEventListener('change', configure);
    } catch {
      if (generation === token) {
        takePointer?.();
        takePointer = undefined;
        showStill();
      }
    }
  }

  motion.addEventListener('change', configure);
  void configure();
  return () => {
    generation++;
    motion.removeEventListener('change', configure);
    takePointer?.();
    stopEngine?.();
    if (!canvas.parentElement) root.insertBefore(canvas, opening);
  };
}

function Landing() {
  const film = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = film.current!;
    const restored = consumeLandingPosition();
    const forget = rememberLanding(root);
    const stop = loadLandingStage(root, !!restored?.stage);
    return () => { forget(); stop(); };
  }, []);
  const blocks = scenes.map(({ id, View }) => <div key={id} data-scene={id}><View /></div>);
  return (
    <div className="film" ref={film}>
      <canvas className="print-stage" aria-hidden="true" />
      <div className="opening"><div className="opening-pin">{blocks.slice(0,2)}</div></div>
      {blocks.slice(2)}
    </div>
  );
}
export function RouterView({ path }: { path?: string }) {
  return (
    <Routes location={path}>
      <Route path="/" element={<Landing />} />
      {Object.entries(moved).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
      <Route path="/work" element={<Navigate to="/#specimens" replace />} />
      <Route path="/work/:slug" element={<Suspense fallback={null}><CasePage /></Suspense>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
