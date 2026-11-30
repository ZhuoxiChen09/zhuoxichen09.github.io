import { motion, useReducedMotion } from 'motion/react';
import { education as e, ui } from '../content';
export default function Education() {
  const reduced = useReducedMotion();
  const enter = typeof window !== 'undefined' && !reduced;
  return (
    <section id="education" className="split-section">
      <h2 className="section-label">{ui.education}</h2>
      <motion.div
        initial={enter && { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="education-copy"
      >
        <p className="eyebrow">{e.dates}</p>
        <h3>{e.school}</h3>
        {e.degrees.map((d) => (
          <p key={d}>{d}</p>
        ))}
        <p>{e.honors}</p>
        <h4>{ui.certificates}</h4>
        <ul>
          {e.certificates.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <h4>{ui.languages}</h4>
        <p>{e.languages}</p>
      </motion.div>
    </section>
  );
}
