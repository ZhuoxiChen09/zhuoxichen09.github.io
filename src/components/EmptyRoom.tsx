import { rooms, type AsideRoom } from '../content';

export default function EmptyRoom({ room }: { room: AsideRoom }) {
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
}
