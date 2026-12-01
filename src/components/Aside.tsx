import { aside, ui } from '../content';
import { lazy, Suspense } from 'react';
import EmptyRoom from './EmptyRoom';
import { FilmStill } from './HeroSlot';
const RoomDeck = lazy(() => import('./RoomDeck'));

export default function Aside() {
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
        {aside.rooms.map((room) => (
          <article key={room.id} id={room.id}>
            <h3>{room.title}</h3>
            {room.items?.length
              ? <Suspense fallback={null}><RoomDeck room={room} /></Suspense>
              : <EmptyRoom room={room} />}
          </article>
        ))}
      </div>
    </section>
  );
}
