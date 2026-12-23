import { Link } from 'react-router';
import type { MouseEventHandler } from 'react';
import { glyph, ui, type Specimen } from '../content';
import { RollText } from './RollText';

export function poster(item: Specimen) {
  const supplied = '/media/' + item.media + '.webp';
  return __MEDIA__.includes(supplied)
    ? supplied
    : '/media/schematics/' + item.media + '.webp';
}

export default function SpecimenSheet({
  item,
  index,
  dir,
  onOpen,
  stamp = false,
}: {
  item: Specimen;
  index: number;
  dir?: number;
  onOpen?: MouseEventHandler<HTMLAnchorElement>;
  stamp?: boolean;
}) {
  const href = '/work/' + item.slug;
  const state = { plate: item.slug };
  return (
    <div className="specimen-sheet">
      <div className="sheet-number">
        {stamp && <div className="dock" data-dock="shelf" aria-hidden="true" />}
        <small>{ui.specimenNumber(index)}</small>
      </div>
      <h3>
        <Link to={href} state={state} onClick={onOpen}>
          {dir === undefined ? (
            item.title
          ) : (
            <RollText text={item.title} dir={dir} />
          )}
        </Link>
      </h3>
      <p className="sheet-question">{item.summary}</p>
      {item.result && (
        <p className="sheet-result">
          <strong>{item.result.value}</strong> {item.result.versus}
          <small>{item.result.note}</small>
        </p>
      )}
      <div className="sheet-links">
        {item.action && (
          <a className="sheet-action" href={item.action.href}>{item.action.label} {glyph.outbound}</a>
        )}
        <Link to={href} state={state} onClick={onOpen}>
          {ui.openCase}
        </Link>
        {item.repo && (
          <a href={item.repo} target="_blank" rel="noopener noreferrer">
            {ui.githubExternal}
          </a>
        )}
      </div>
    </div>
  );
}
