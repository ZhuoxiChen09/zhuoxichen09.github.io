import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router';
import { proof, specimens, ui } from '../content';
export default function Proof() {
  const reduced = useReducedMotion();
  const enter = typeof window !== 'undefined' && !reduced;
  return (
    <section id="proof" aria-label={ui.proof}>
      <dl className="frame metrics">
        {proof.map((p, index) => (
          <motion.div
            initial={enter && { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
            key={p.label}
            className="metric"
          >
            <dt>
              {p.href.startsWith('/') ? (
                <Link to={p.href}>{p.label}</Link>
              ) : (
                <a href={p.href}>{p.label}</a>
              )}
            </dt>
            <dd>
              <span>{p.value}</span>
              <small>{p.qualifier}</small>
            </dd>
          </motion.div>
        ))}
      </dl>
      <div className="frame proof-case">
        <Link to="/work/th-intensity">
          {specimens.find((s) => s.slug === 'th-intensity')?.title} →
        </Link>
      </div>
    </section>
  );
}
