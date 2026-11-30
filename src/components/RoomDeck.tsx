import { useState, type CSSProperties } from 'react';
import type { AsideRoom } from '../content';

export default function RoomDeck({ room }: { room: AsideRoom }) {
  const [index, setIndex] = useState(0);
  const count = room.items?.length ?? 0;
  if (!count) return <p>{room.empty}</p>;
  const active = Math.min(index, count - 1);
  const step = (delta: number) => setIndex(i => {
    const next = Math.min(i, count - 1) + delta;
    return room.id === 'pictures'
      ? Math.max(0, Math.min(next, count - 1))
      : (next + count) % count;
  });

  function pose(i: number): CSSProperties {
    const distance = (i - active + count) % count;
    const offset = room.id === 'pictures' ? i - active : distance > count / 2 ? distance - count : distance;
    const depth = Math.abs(offset);
    const focus = depth === 0;
    const picture = room.id === 'pictures';
    const scale = picture ? (focus ? 1 : 0.74) : (focus ? 1 : 0.86 * 0.94 ** (depth - 1));
    return {
      transform: `translateX(${offset * 83}%) translateY(${picture ? 0 : Math.min(depth, 2) * 3.9}%) rotate(${picture ? 0 : Math.sign(offset) * 7}deg) scale(${scale})`,
      clipPath: picture && !focus ? 'inset(0 12% round 6%)' : undefined,
      opacity: depth > 1 ? 0 : focus || picture ? 1 : 0.7,
      zIndex: focus ? 2 : 1,
    };
  }

  return (
    <div className="room-deck" onKeyDown={event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }}>
      <div className="room-cards" aria-live="polite">
        {room.id === 'pictures' && room.items?.map((photo, i) => (
          <figure key={i} aria-hidden={i !== active} style={pose(i)}>
            <img src={photo.src} alt="" loading="lazy" />
            {i === active && <figcaption>{photo.caption}</figcaption>}
          </figure>
        ))}
        {room.id === 'lines' && room.items?.map((quote, i) => (
          <blockquote key={i} aria-hidden={i !== active} style={pose(i)}>
            <p>{quote.text}</p><cite>{quote.source}</cite>
          </blockquote>
        ))}
        {room.id === 'notes' && room.items?.map((note, i) => {
          const depth = (i - active + count) % count;
          if (depth >= 5) return null;
          const side = depth % 2 ? 1 : -1;
          return <div className="room-note" key={i} aria-hidden={depth !== 0} style={{
            transform: `translateX(${side * depth * 7}%) rotate(${side * depth * 4}deg) scale(${1 - depth * .025})`,
            zIndex: 5 - depth,
          }}>
            {depth === 0 && <><h4>{note.title}</h4><p>{note.body}</p></>}
          </div>;
        })}
      </div>
      {count > 1 && <div className="method-tools">
        <button type="button" disabled={room.id === 'pictures' && active === 0} aria-label={'Previous in ' + room.title} onClick={() => step(-1)}>←</button>
        <button type="button" disabled={room.id === 'pictures' && active === count - 1} aria-label={'Next in ' + room.title} onClick={() => step(1)}>→</button>
      </div>}
    </div>
  );
}
