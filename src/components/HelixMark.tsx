import { useEffect, useRef } from 'react';

export default function HelixMark() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const section = canvas?.closest('section');
    const ctx = canvas?.getContext('2d');
    if (!canvas || !section || !ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const style = getComputedStyle(canvas);
    const color = (token: string) =>
      style.getPropertyValue('--color-' + token).trim();
    const ink = color('ink'),
      deep = color('ink-deep'),
      sun = color('sun'),
      paper = color('paper');
    let raf = 0,
      previous = NaN;
    const draw = () => {
      raf = 0;
      const rect = section.getBoundingClientRect();
      const progress = reduced.matches
        ? 0
        : Math.max(
            0,
            Math.min(1, (innerHeight - rect.top) / (innerHeight + rect.height))
          );
      const phase = progress * Math.PI * 2;
      const dpr = Math.min(devicePixelRatio, 2);
      if (previous === phase && canvas.width === Math.round(120 * dpr)) return;
      previous = phase;
      canvas.width = Math.round(120 * dpr);
      canvas.height = Math.round(280 * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, 120, 280);
      const x = (y: number, side: number) =>
        60 + side * 36 * Math.sin(((y - 10) * Math.PI) / 60 + phase);
      ctx.lineCap = 'round';
      for (let y = 12; y <= 268; y += 8) {
        ctx.beginPath();
        ctx.moveTo(x(y, 1), y);
        ctx.lineTo(x(y, -1), y);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.strokeStyle = sun;
        ctx.lineWidth = 1.65;
        ctx.stroke();
      }
      for (const side of [-1, 1]) {
        ctx.beginPath();
        for (let y = 8; y <= 272; y++) {
          if (y === 8) ctx.moveTo(x(y, side), y);
          else ctx.lineTo(x(y, side), y);
        }
        ctx.strokeStyle = side === 1 ? deep : ink;
        ctx.lineWidth = side === 1 ? 3 : 2;
        ctx.stroke();
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(section);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    reduced.addEventListener('change', schedule);
    draw();
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      reduced.removeEventListener('change', schedule);
    };
  }, []);
  return (
    <canvas
      ref={ref}
      className="helix-mark"
      width="120"
      height="280"
      aria-hidden="true"
    />
  );
}
