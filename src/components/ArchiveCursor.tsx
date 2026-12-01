import { useEffect, useRef, type RefObject } from 'react';
import { ui } from '../content';
import type { Hover } from '../engine/Archive';
export default function ArchiveCursor({
  canvas,
  kind,
  label,
}: {
  canvas: RefObject<HTMLCanvasElement | null>;
  kind: Hover;
  label: string;
}) {
  const cursor = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = canvas.current,
      node = cursor.current;
    if (!el || !node) return;
    function move(e: PointerEvent) {
      if (!node) return;
      node.style.left = e.clientX + 'px';
      node.style.top = e.clientY + 'px';
      node.hidden = false;
    }
    function leave() {
      if (node) node.hidden = true;
    }
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [canvas]);
  return (
    <span
      ref={cursor}
      hidden
      aria-hidden
      className="archive-cursor"
      data-kind={kind}
    >
      {kind === 'open' ? ui.open : kind === 'pick' ? label : ''}
    </span>
  );
}
