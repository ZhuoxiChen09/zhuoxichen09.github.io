import { useEffect, useId, useRef, useState } from 'react';
import type { Specimen } from '../content';

const outline =
  'M160 32 C136 16 106 20 81 32 C48 46 23 76 26 111 C29 143 53 161 85 167 C109 172 113 191 139 184 Q154 181 160 170 Q166 181 181 184 C207 191 211 172 235 167 C267 161 291 143 294 111 C297 76 272 46 239 32 C214 20 184 16 160 32 Z';
const regions = [
  {
    label: 'Calibrate',
    x: 92,
    y: 81,
    path: 'M-24 2 Q-20 -16 -3 -20 Q18 -22 24 -6 Q23 10 5 17 Q-16 23 -24 2Z',
  },
  {
    label: 'Place',
    x: 226,
    y: 81,
    path: 'M-23 -8 Q-12 -22 8 -18 Q24 -11 26 5 Q18 23 0 18 Q-20 14 -23 -8Z',
  },
  {
    label: 'Adjust',
    x: 118,
    y: 137,
    path: 'M-22 -4 Q-13 -17 5 -14 Q23 -11 24 5 Q13 18 -5 14 Q-22 12 -22 -4Z',
  },
  {
    label: 'Export',
    x: 202,
    y: 137,
    path: 'M-23 4 Q-18 -11 -1 -14 Q16 -18 23 -5 Q22 12 3 15 Q-12 17 -23 4Z',
  },
];
type View = 'plate' | 'isolate' | 'section';

export default function RegionPlate({ item }: { item: Specimen }) {
  const [choice, setChoice] = useState<number | null>(null),
    [view, setView] = useState<View>('plate'),
    [note, setNote] = useState(false);
  const pins = useRef<(HTMLButtonElement | null)[]>([]);
  const noteId = useId(),
    pattern = useId();
  const notes = [
    item.method[0],
    item.inquiry,
    item.method[1],
    item.method[2],
  ];
  useEffect(() => {
    if (!note || choice === null) return;
    function dismiss(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setNote(false);
      pins.current[choice!]?.focus();
    }
    window.addEventListener('keydown', dismiss, true);
    return () => window.removeEventListener('keydown', dismiss, true);
  }, [note, choice]);
  function reset() {
    setChoice(null);
    setNote(false);
    setView('plate');
  }
  const zoom = view === 'section' && choice !== null;
  return (
    <figure className="region-plate" aria-label="Four regions of interest">
      <div className="region-drawing" data-view={view}>
        <svg viewBox="0 0 320 208" aria-hidden="true">
          <defs>
            <pattern
              id={pattern}
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(28)"
            >
              <path d="M0 0V5" stroke="currentColor" strokeWidth=".8" />
            </pattern>
          </defs>
          {!zoom && (
            <g className="slice-outline">
              <path d={outline} />
              <path
                d={outline}
                transform="translate(160 103) scale(.91 .84) translate(-160 -103)"
              />
              <path d="M160 34Q154 62 160 105T160 167" strokeDasharray="2 4" />
            </g>
          )}
          {regions.map(
            (r, i) =>
              (view === 'plate' || i === choice) && (
                <g
                  key={r.label}
                  className="roi"
                  data-selected={i === choice}
                  transform={
                    zoom
                      ? 'translate(160 104) scale(3.2)'
                      : 'translate(' + r.x + ' ' + r.y + ')'
                  }
                >
                  <path d={r.path} />
                  <path
                    d={r.path}
                    fill={'url(#' + pattern + ')'}
                    stroke="none"
                  />
                </g>
              )
          )}
        </svg>
        {regions.map(
          (r, i) =>
            (view === 'plate' || choice === i) && (
              <button
                key={r.label}
                ref={(el) => {
                  pins.current[i] = el;
                }}
                type="button"
                className="region-pin"
                style={{
                  left: (zoom ? 50 : (r.x / 320) * 100) + '%',
                  top: (zoom ? 50 : (r.y / 208) * 100) + '%',
                }}
                aria-label={'Region ' + (i + 1) + ' · ' + r.label}
                title={r.label}
                aria-controls={noteId}
                aria-expanded={note && choice === i}
                onClick={() => {
                  setNote(i === choice ? !note : true);
                  setChoice(i);
                }}
              >
                {i + 1}
              </button>
            )
        )}
      </div>
      <div className="method-tools">
        {(['isolate', 'section'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            disabled={choice === null}
            aria-pressed={view === mode}
            onClick={() => setView(view === mode ? 'plate' : mode)}
          >
            {mode === 'isolate' ? 'Isolate' : 'Section'}
          </button>
        ))}
        <button type="button" onClick={reset}>
          Reset
        </button>
      </div>
      <figcaption id={noteId} aria-live="polite">
        {note && choice !== null ? notes[choice] : 'Select a region to read its method note.'}
      </figcaption>
    </figure>
  );
}
