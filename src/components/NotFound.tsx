import { Link } from 'react-router';
import { glyph, ui } from '../content';
export default function NotFound() {
  return (
    <section className="frame missing">
      <p className="eyebrow">{ui.code404}</p>
      <h1>{ui.missing}</h1>
      <p>{ui.missingBody}</p>
      <Link className="textlink" to="/#specimens">
        {ui.viewWork} {glyph.forward}
      </Link>
    </section>
  );
}
