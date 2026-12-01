import { useRef, useState } from 'react';
import { glyph, rooms, type AsideRoom } from '../content';

type Pictures = Extract<AsideRoom, { id: 'pictures' }>;

function PhotoStack({ items }: { items: NonNullable<Pictures['items']> }) {
  const [index, setIndex] = useState(0);
  const top = useRef<HTMLImageElement>(null);
  const moving = useRef(false);
  const pos = index % items.length;
  const photo = items[pos];
  async function turn(dir: number) {
    if (moving.current || items.length < 2) return;
    moving.current = true;
    if (
      top.current &&
      matchMedia('(prefers-reduced-motion:no-preference)').matches
    ) {
      const thrown = top.current.animate(
        [
          { transform: 'none' },
          {
            transform:
              'translateX(' + dir * 70 + '%) rotate(' + dir * 9 + 'deg)',
            opacity: 0,
          },
        ],
        { duration: 720, easing: 'cubic-bezier(.45,0,.25,1)' }
      );
      await thrown.finished.catch(() => {});
    }
    setIndex((i) => (i + dir + items.length) % items.length);
    moving.current = false;
  }
  return (
    <div className="photo-stack">
      <button
        type="button"
        className="photo-pile"
        disabled={items.length === 1}
        aria-label={rooms.nextPhoto}
        onClick={() => void turn(1)}
      >
        {items.length > 1 && (
          <img
            aria-hidden="true"
            alt=""
            src={items[(pos + 1) % items.length].src}
          />
        )}
        <img
          ref={top}
          src={photo.src}
          alt={photo.alt ?? photo.caption}
          style={{ objectPosition: photo.focus }}
        />
      </button>
      <p aria-live="polite">{photo.caption}</p>
      <div className="photo-controls">
        <span>{rooms.count(pos, items.length)}</span>
        <button
          type="button"
          disabled={items.length < 2}
          aria-label={rooms.previousPhoto}
          onClick={() => void turn(-1)}
        >
          {glyph.back}
        </button>
        <button
          type="button"
          disabled={items.length < 2}
          aria-label={rooms.nextPhoto}
          onClick={() => void turn(1)}
        >
          {glyph.forward}
        </button>
      </div>
    </div>
  );
}
export default function RoomDeck({ room }: { room: AsideRoom }) {
  if (!room.items?.length)
    return (
      <div className="empty-room">
        {room.id === 'pictures' && (
          <div className="blank-prints" aria-hidden="true">
            <i />
            <i />
            <i>{rooms.unfiled}</i>
          </div>
        )}
        {room.id === 'notes' && (
          <div className="blank-note" aria-hidden="true" />
        )}
        {room.id === 'lines' && (
          <div className="blank-lines" aria-hidden="true">
            <i />
            <i />
          </div>
        )}
        <p>{room.empty}</p>
      </div>
    );
  if (room.id === 'pictures') return <PhotoStack items={room.items} />;
  if (room.id === 'notes')
    return (
      <div className="note-list">
        {room.items.map((n, i) => (
          <details key={i}>
            <summary>
              <strong>{n.title}</strong> <time>{n.date}</time>
              <span>{n.dek}</span>
            </summary>
            <article>{n.body}</article>
          </details>
        ))}
      </div>
    );
  return (
    <div className="quote-list">
      {room.items.map((q, i) => (
        <blockquote key={i}>
          <p>{q.text}</p>
          <cite>{q.href ? <a href={q.href}>{q.source}</a> : q.source}</cite>
        </blockquote>
      ))}
    </div>
  );
}
