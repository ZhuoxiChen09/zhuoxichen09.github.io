import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { nav, person, socials, ui } from '../content';
export default function Header() {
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
  const reduce = useReducedMotion();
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
        <Link className="header-cv" to="/cv">
          {ui.cv}
        </Link>
        <button
          className="menu-toggle"
          ref={toggle}
          aria-controls="mobile-nav"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          Menu
        </button>
        <AnimatePresence>
          {open && (
            <motion.nav
              className="mobile-nav"
              id="mobile-nav"
              aria-label={ui.mainNav}
              initial={reduce ? false : { opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduce ? 0 : -20 }}
              transition={{ duration: reduce ? 0 : 0.25 }}
            >
              {links}
              {socials.map((s) => (
                <a key={s.href} href={s.href}>
                  {s.label}
                </a>
              ))}
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
