import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router';
import { person, socials, ui } from '../content';
export default function Contact() {
  const reduced = useReducedMotion();
  const enter = typeof window !== 'undefined' && !reduced;
  return (
    <section id="contact">
      <motion.div
        initial={enter && { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="frame split-section"
      >
        <h2 className="section-label">{ui.contact}</h2>
        <div>
          <p>{person.contact}</p>
          <div className="contact-links">
            {socials.map((s) => (
              <a href={s.href} key={s.href}>
                {s.label} ↗
              </a>
            ))}
            {person.email && (
              <a href={'mailto:' + person.email}>{person.email}</a>
            )}
            <Link to="/cv">{ui.cv}</Link>
            {__HAS_PDF__ && (
              <a href="/cv.pdf" download={ui.filename}>
                {ui.pdf} ↓
              </a>
            )}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
