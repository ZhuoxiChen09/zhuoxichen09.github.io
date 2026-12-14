import { motion, useReducedMotion } from 'motion/react';
import { methodUI, specimens } from '../content';

const signal = specimens.find((item) => item.slug === 'signalor-diagnostics')!;
const [coverage, access, output] = signal.evidence;
const readings = [
  [methodUI.topics, coverage[1].replace(/ Kafka topics$/, '')],
  [methodUI.access, access[1].replace(/ sampling$/, '').toLowerCase()],
  [methodUI.output, output[1].toLowerCase()],
];

export default function SignalReadout({ animateEntrance }: { animateEntrance: boolean }) {
  const reduced = useReducedMotion();
  const enter = animateEntrance && !reduced;
  return (
    <dl className="signal-readout" aria-label={signal.title}>
      {readings.map(([label, value], i) => (
        <motion.div
          key={label}
          initial={enter && { opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{
            duration: enter ? 0.32 : 0,
            delay: enter ? 0.08 * i : 0,
          }}
        >
          <dt>{label}</dt>
          <dd>{value}</dd>
        </motion.div>
      ))}
    </dl>
  );
}
