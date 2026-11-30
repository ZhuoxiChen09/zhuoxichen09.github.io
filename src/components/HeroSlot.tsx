import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router';
import { person, ui } from '../content';

export default function HeroSlot() {
  const reduced = useReducedMotion();
  const animate = typeof window !== 'undefined' && !reduced;
  return (
    <section id="hero" className="frame hero" aria-labelledby="identity">
      <div className="hero-row">
        <motion.div
          initial={animate && { opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <p className="eyebrow">{person.eyebrow}</p>
          <h1 id="identity">{person.legalName}</h1>
          <p className="headline">
            {person.headline}
            <br />
            {person.subhead}
          </p>
        </motion.div>
        <motion.div
          className="hero-intro"
          initial={animate && { opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
        >
          <p className="support">{person.support}</p>
          <p className="seeking">{person.seeking}</p>
          <div className="actions">
            <a className="primary" href="#specimens">
              {ui.viewWork} ↓
            </a>
            <Link className="textlink" to="/cv">
              {ui.cv}
            </Link>
          </div>
        </motion.div>
      </div>
      {/* The personalized head mounts here in a separate implementation. */}
      <motion.div
        id="portrait-mount"
        data-portrait="pending"
        initial={animate && { opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, delay: 0.2 }}
      />
    </section>
  );
}
