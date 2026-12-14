import { aside, ui } from '../content';
import { lazy, Suspense } from 'react';
import { FilmStill } from './HeroSlot';
const RoomDeck = lazy(() => import('./RoomDeck'));

export default function Aside() {
  const visibleRooms = aside.rooms.filter(room => room.items?.length);
  if (!visibleRooms.length) return null;

  return (
    <section id="aside" className="aside-room">
      <header>
        <div className="dock" data-dock="aside">
          <FilmStill />
        </div>
        <h2>{ui.aside}</h2>
      </header>
      <p className="aside-lede">{aside.lede}</p>
      <div className="aside-rooms">
        {visibleRooms.map((room) => (
          <article key={room.id} id={room.id}>
            <h3>{room.title}</h3>
            <Suspense fallback={null}><RoomDeck room={room} /></Suspense>
          </article>
        ))}
      </div>
    </section>
  );
}
