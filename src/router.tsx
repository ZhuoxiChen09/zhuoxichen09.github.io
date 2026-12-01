import { useLayoutEffect, useRef } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import CasePage from './components/CasePage';
import CvPage from './components/CvPage';
import NotFound from './components/NotFound';
import HeroSlot, { ArrivalNotes, FilmStill } from './components/HeroSlot';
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
import { mountStage } from './stage/Stage';

function Shelf() {
  return <div className="frame"><Specimens /></div>;
}
// Roles and Study are one passage: text on the left, a rail on the right
// that the figure travels down as the plates scroll past.
function Rail({ scene }: { scene: 'roles' | 'study' }) {
  return (
    <div className="rail">
      <div className="dock" data-dock={scene}>
        <FilmStill />
      </div>
    </div>
  );
}
function Roles() {
  return (
    <div className="frame film-layout plates">
      <Experience />
      <Rail scene="roles" />
    </div>
  );
}
function Study() {
  return (
    <div className="frame film-layout plates">
      <div className="study-copy">
        <Education />
        <Aside />
      </div>
      <Rail scene="study" />
    </div>
  );
}

const scenes = [
  { id: 'arrive', View: HeroSlot },
  { id: 'measure', View: Proof },
  { id: 'shelf', View: Shelf },
  { id: 'roles', View: Roles },
  { id: 'study', View: Study },
  { id: 'letter', View: Contact },
] as const;

function Landing() {
  const film = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => mountStage(film.current!), []);
  const blocks = scenes.map(({ id, View }) => <div key={id} data-scene={id}><View /></div>);
  return (
    <div className="film" ref={film}>
      <canvas className="print-stage" aria-hidden="true" />
      <div className="opening"><div className="opening-pin">{blocks.slice(0,2)}<ArrivalNotes /></div></div>
      {blocks.slice(2)}
    </div>
  );
}
export function RouterView({ path }: { path?: string }) {
  return (
    <Routes location={path}>
      <Route path="/" element={<Landing />} />
      <Route path="/work" element={<Navigate to="/#specimens" replace />} />
      <Route path="/work/:slug" element={<CasePage />} />
      <Route path="/cv" element={<CvPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
