import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useLocation } from 'react-router';
import { models, nav, person, socials, ui } from '../content';
import { chooseModel, modelEvent, modelKey, useModel, type Model } from '../stage/model';

// The same dots move between a dither diamond and a solid pixel tile.
const dots = [[1,0,0,0],[3,0,1,0],[0,1,2,0],[2,1,0,1],[4,1,1,1],
  [1,2,2,1],[3,2,0,2],[0,3,1,2],[2,3,2,2],[4,3,0,3],[1,4,1,3],[3,4,2,3]];
function ModelSwitch() {
  const model=useModel();
  const group=useRef<HTMLDivElement>(null);
  const drag=useRef<{x:number; moved:boolean} | null>(null);
  const suppressClick=useRef(false);
  function select(next:Model) {
    if (!suppressClick.current) chooseModel(next);
    suppressClick.current=false;
  }
  return <div ref={group} className="model-switch" role="group" aria-label={models.label} data-selected={model}
    onPointerDown={e=>{
      if (!e.isPrimary || e.button!==0) return;
      drag.current={x:e.clientX,moved:false}; suppressClick.current=false;
    }}
    onPointerMove={e=>{
      if (!e.isPrimary || e.buttons!==1) { drag.current=null; return; }
      const gesture=drag.current, el=group.current;
      if (!gesture || !el || Math.abs(e.clientX-gesture.x)<4 && !gesture.moved) return;
      gesture.moved=true;
      el.setPointerCapture(e.pointerId);
      const r=el.getBoundingClientRect();
      el.style.setProperty('--model-mix',String(Math.max(0,Math.min(1,(e.clientX-r.x)/r.width))));
    }}
    onPointerCancel={()=>{drag.current=null; group.current?.style.removeProperty('--model-mix');}}
    onPointerUp={e=>{
      const el=group.current;
      if (el && drag.current?.moved) {
        const r=el.getBoundingClientRect();
        chooseModel(e.clientX>r.x+r.width/2 ? 'character' : 'specimen');
        el.style.removeProperty('--model-mix');
        suppressClick.current=true;
      }
      drag.current=null;
    }}>
    <span className="model-icon" aria-hidden="true">{dots.map(([x,y,u,v],i)=>
      <i key={i} style={{'--x':x,'--y':y,'--dx':u-x+1,'--dy':v-y,
        '--burst':i%2 ? 2 : -2} as CSSProperties}/>)}</span>
    {(['specimen','character'] as const).map(key=><button type="button" key={key} value={key}
      aria-pressed={model===key} onClick={e=>{if (!e.detail) suppressClick.current=false; select(key);}}>{models[key]}</button>)}
  </div>;
}
export default function Header() {
  useLayoutEffect(() => {
    function sync() {
      try { document.documentElement.dataset.model=localStorage.getItem(modelKey)==='character' ? 'character' : 'specimen'; }
      catch { document.documentElement.dataset.model ??= 'specimen'; }
      window.dispatchEvent(new Event(modelEvent));
    }
    sync();
    const changed=(e:StorageEvent)=>{if (e.key===modelKey || e.key===null) sync();};
    window.addEventListener('storage',changed);
    return ()=>window.removeEventListener('storage',changed);
  },[]);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 20);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  const toggle = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLElement>(null);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.key]);
  useEffect(() => {
    if (!open) return;
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        toggle.current?.focus();
      }
    }
    function outside(event: PointerEvent) {
      if (!bar.current?.contains(event.target as Node)) setOpen(false);
    }
    window.addEventListener('keydown', key, true);
    window.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('pointerdown', outside);
    };
  }, [open]);
  const links = nav.map((n) => (
    <Link key={n.href} to={n.href} onClick={() => setOpen(false)}>
      {n.label}
    </Link>
  ));
  return (
    <header
      className="topbar fixed"
      data-scrolled={scrolled}
      data-home={location.pathname === '/'}
      ref={bar}
    >
      <div className="frame bar-inner">
        <Link className="wordmark" to="/">
          {person.legalName} <small>{person.preferredName}</small>
        </Link>
        <nav
          className="wide-nav rounded-full"
          aria-label={nav.map((n) => n.label).join(' \u2022 ')}
        >
          {links.map((link, i) => (
            <Fragment key={nav[i].href}>
              {i > 0 && <span aria-hidden>{'\u2022'}</span>}
              {link}
            </Fragment>
          ))}
        </nav>
        <div className="header-tools">
          <ModelSwitch />
          <Link className="header-cv" to="/cv">{ui.cv}</Link>
        </div>
        <button
          className="menu-toggle"
          ref={toggle}
          aria-controls="mobile-nav"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {ui.menu}
        </button>
        <nav
          className="mobile-nav"
          id="mobile-nav"
          aria-label={ui.mainNav}
          inert={!open}
        >
          <ModelSwitch />
          {links}
          {socials.map((s) => (
            <a key={s.href} href={s.href}>
              {s.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
