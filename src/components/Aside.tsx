import { motion, useReducedMotion } from 'motion/react';
import { aside, ui } from '../content';
import RoomDeck from './RoomDeck';
import AsideHalftone from './AsideHalftone';

export default function Aside() {
  const reduced = useReducedMotion();
  const enter = typeof window !== 'undefined' && !reduced;
  return (
    <section id="aside" className="split-section">
      <AsideHalftone />
      <h2 className="section-label">{ui.aside}</h2>
      <motion.div
        initial={enter && { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
      >
        <p className="aside-lede">{aside.lede}</p>
        <div className="aside-rooms">
          {aside.rooms.map((room) => (
            <article key={room.id} id={room.id}>
              <h3>{room.title}</h3>
              <RoomDeck room={room} />
            </article>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
