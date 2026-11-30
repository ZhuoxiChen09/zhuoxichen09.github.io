import { useEffect, useRef, useState, type CSSProperties } from 'react';

interface Line {
  key: number;
  text: string;
  state: 'in' | 'out';
}

/** Text that rolls letter by letter like a counter when it changes. */
export function RollText({
  text,
  dir,
  className = '',
}: {
  text: string;
  dir: number;
  className?: string;
}) {
  const id = useRef(0);
  const [lines, setLines] = useState<Line[]>([{ key: 0, text, state: 'in' }]);

  useEffect(() => {
    setLines((prev) => {
      if (prev[prev.length - 1]?.text === text) return prev;
      id.current += 1;
      return [
        ...prev
          .filter((l) => l.state === 'in')
          .map((l) => ({ ...l, state: 'out' as const })),
        { key: id.current, text, state: 'in' },
      ];
    });
    const t = window.setTimeout(
      () => setLines((prev) => prev.filter((l) => l.state === 'in')),
      700
    );
    return () => window.clearTimeout(t);
  }, [text]);

  return (
    <span
      className={`roll ${className}`}
      style={{ '--dir': dir >= 0 ? 1 : -1 } as CSSProperties}
      aria-label={text}
    >
      {lines.map((l) => (
        <span key={l.key} className={l.state} aria-hidden>
          {[...l.text].map((ch, i) => (
            <span key={i} className="ch" style={{ '--i': i } as CSSProperties}>
              {ch === ' ' ? ' ' : ch}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
