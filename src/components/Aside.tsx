import { aside, ui } from '../content';
import RoomDeck from './RoomDeck';
import { FilmStill } from './HeroSlot';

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
            <RoomDeck room={room} />
          </article>
        ))}
      </div>
    </section>
  );
}
