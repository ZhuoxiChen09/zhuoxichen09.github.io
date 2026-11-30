import { Navigate, Route, Routes } from 'react-router';
import CasePage from './components/CasePage';
import CvPage from './components/CvPage';
import NotFound from './components/NotFound';
import HeroSlot from './components/HeroSlot';
import Proof from './components/Proof';
import Specimens from './components/Specimens';
import Experience from './components/Experience';
import Education from './components/Education';
import Contact from './components/Contact';
function Landing() {
  return (
    <>
      <div className="ink">
        <HeroSlot />
      </div>
      <Proof />
      <div className="frame landing-paper">
        <Specimens />
        <Experience />
        <Education />
      </div>
      <Contact />
    </>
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
