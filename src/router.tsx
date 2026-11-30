import { useLayoutEffect, useRef } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import CasePage from './components/CasePage';
import CvPage from './components/CvPage';
import NotFound from './components/NotFound';
import HeroSlot, { FilmStill } from './components/HeroSlot';
import Proof from './components/Proof';
import Specimens from './components/Specimens';
import Experience from './components/Experience';
import Education from './components/Education';
import Aside from './components/Aside';
import Contact from './components/Contact';
import { mountFilm } from './engine/Film';

function Shelf() {
  return <div className="frame"><Specimens /></div>;
}
function Roles() {
  return (
    <div className="frame film-layout plates">
      <Experience />
      <FilmStill />
    </div>
  );
}
function Study() {
  return (
    <div className="frame">
      <div className="film-layout plates">
        <Education />
        <FilmStill />
      </div>
      <Aside />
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
  useLayoutEffect(() => mountFilm(film.current!), []);
  return (
    <div className="film" ref={film}>
      {scenes.map(({ id, View }) => (
        <div key={id} data-scene={id}><View /></div>
      ))}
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
