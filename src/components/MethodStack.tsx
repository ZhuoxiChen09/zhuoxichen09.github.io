import { useId, useState } from 'react';
import type { Specimen } from '../content';

const labels = [
  'Composer identification',
  'Next-sequence prediction',
  'Audio tagging',
];

export default function MethodStack({
  method,
}: {
  method: Specimen['method'];
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return (
    <div
      className="method-stack"
      data-state={expanded ? 'exploded' : 'assembled'}
    >
      <div className="method-tools">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Assemble stack' : 'Explode stack'}
        </button>
      </div>
      <ol className="task-layers" id={id}>
        {method.map((description, i) => (
          <li className="task-tile" key={description}>
            <div className="task-label">
              <small>Task {i + 1}</small>
              <strong>{labels[i]}</strong>
            </div>
            <div className="task-detail">
              {expanded && (
                <svg
                  viewBox="0 0 48 16"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <line
                    x1="0"
                    y1="8"
                    x2="48"
                    y2="8"
                    vectorEffect="non-scaling-stroke"
                  />
                  <circle cx="4" cy="8" r="2.5" />
                </svg>
              )}
              <p>{description}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
