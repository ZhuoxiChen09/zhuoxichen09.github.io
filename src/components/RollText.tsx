import { useLayoutEffect, useRef, type CSSProperties } from 'react';

/** Only the current title occupies the clip, even during rapid shelf changes. */
export function RollText({ text, dir }: { text: string; dir: number }) {
  const layer = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const current = layer.current;
    return () => {
      current?.getAnimations({ subtree: true }).forEach(animation => animation.finish());
    };
  }, [text]);
  return (
    <span className="roll" style={{ '--dir': dir >= 0 ? 1 : -1 } as CSSProperties} aria-label={text}>
      <span key={text} ref={layer} className="in" aria-hidden="true">
        {[...text].map((ch, i) => (
          <span key={i} className="ch" style={{ '--i': i } as CSSProperties}>
            {ch === ' ' ? ' ' : ch}
          </span>
        ))}
      </span>
    </span>
  );
}
