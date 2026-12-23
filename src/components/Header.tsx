import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { nav, person, socials, ui } from '../content';
import { defaultModel, modelEvent, modelKey, storedModel } from '../stage/model';

export default function Header() {
  useLayoutEffect(() => {
    function sync() {
      document.documentElement.dataset.model = storedModel(modelKey, defaultModel);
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
  const links = nav.map((n) =>
    <Link key={n.href} to={n.href} onClick={() => setOpen(false)}>{n.label}</Link>);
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
