import { useEffect, useRef } from 'react';
import { rasterWord, type PaperDot } from '../lib/dotfont';
import { cancelFrame, nextFrame } from '../stage/clock';
import { motionQuery } from '../stage/query';

const reach = 90;
const omega = 9;
type Dot = PaperDot & { dx: number; dy: number; vx: number; vy: number };

// Cache the paper-to-lime ramp, scaled to the peak speed of a step
// across the whole radius.
const peak = reach * omega / Math.E;
const inks = Array.from({ length: 65 }, (_, i) => {
  const t = i / 64;
  return `rgb(${233 - 18 * t} ${227 + 15 * t} ${208 - 108 * t})`;
});

export default function DotScatter({ text }: { text: string }) {
  const code = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const host = code.current!;
    const motion = matchMedia(motionQuery + ' and (pointer: fine)');
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const events = new AbortController();
    const options = { signal: events.signal };
    let dots: Dot[] = [];
    let pointer: { x: number; y: number } | undefined;
    let frame = 0, last = 0, size = '';

    const paint = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const dot of dots) {
        const speed = Math.hypot(dot.vx, dot.vy);
        ctx.fillStyle = inks[Math.round(64 * Math.min(1, speed / peak))];
        ctx.beginPath();
        ctx.arc(dot.x + dot.dx, dot.y + dot.dy, dot.radius, 0, 2 * Math.PI);
        ctx.fill();
      }
    };

    function tick(now: number) {
      const dt = Math.max(0, Math.min(1 / 30, (now - last) / 1000));
      last = now;
      const decay = Math.exp(-omega * dt);
      let moving = false;
      for (const dot of dots) {
        // Project each affected home onto the circle. Using homes keeps
        // the boundary steady even when the pointer stops over a dot.
        let tx = 0, ty = 0;
        if (pointer) {
          const x = dot.x - pointer.x, y = dot.y - pointer.y;
          const distance = Math.hypot(x, y);
          if (distance < reach) {
            tx = distance ? x * (reach / distance - 1) : reach;
            ty = distance ? y * (reach / distance - 1) : 0;
          }
        }
        // Exact critical spring about the current target, in CSS pixels.
        const ex = dot.dx - tx, ey = dot.dy - ty;
        const bx = dot.vx + omega * ex, by = dot.vy + omega * ey;
        dot.dx = tx + (ex + bx * dt) * decay;
        dot.dy = ty + (ey + by * dt) * decay;
        dot.vx = (dot.vx - omega * bx * dt) * decay;
        dot.vy = (dot.vy - omega * by * dt) * decay;
        if (Math.hypot(dot.dx - tx, dot.dy - ty) < 0.5 && Math.hypot(dot.vx, dot.vy) < 4) {
          dot.dx = tx;
          dot.dy = ty;
          dot.vx = dot.vy = 0;
        } else moving = true;
      }
      paint();
      frame = moving ? nextFrame(tick) : 0;
    }

    function aim(event?: PointerEvent) {
      if (!motion.matches || !dots.length) return;
      let next;
      if (event && event.pointerType !== 'touch') {
        const box = host.getBoundingClientRect();
        const x = event.clientX - box.left, y = event.clientY - box.top;
        if (Math.hypot(Math.max(0, -x, x - box.width), Math.max(0, -y, y - box.height)) < reach)
          next = { x, y };
      }
      if (pointer?.x === next?.x && pointer?.y === next?.y) return;
      pointer = next;
      if (!frame) {
        last = performance.now();
        frame = nextFrame(tick);
      }
    }
    const release = () => aim();

    const reset = () => {
      if (options.signal.aborted || document.fonts.status !== 'loaded') return;
      const { width, height } = host.getBoundingClientRect();
      const style = getComputedStyle(host);
      const key = [width, height, innerWidth, innerHeight, devicePixelRatio, motion.matches, style.fontFamily].join('/');
      if (!width || !height || size === key) return;
      const print = rasterWord(text, style, width, height, true);
      if (!print?.dots.length) return;
      size = key;
      cancelFrame(frame);
      frame = 0;
      pointer = undefined;
      dots = print.dots.map(dot => ({ ...dot, dx: 0, dy: 0, vx: 0, vy: 0 }));
      canvas.width = Math.ceil(width * devicePixelRatio);
      canvas.height = Math.ceil(height * devicePixelRatio);
      canvas.dataset.cell = String(print.cell);
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      paint();
      if (motion.matches) {
        host.style.removeProperty('background-image');
        host.append(canvas);
      } else {
        host.style.backgroundImage = 'url(' + canvas.toDataURL() + ')';
        canvas.remove();
      }
      host.dataset.painted = '';
    };

    const resize = new ResizeObserver(reset);
    resize.observe(host);
    window.addEventListener('pointermove', aim, options);
    document.documentElement.addEventListener('pointerleave', release, options);
    window.addEventListener('pointercancel', release, options);
    window.addEventListener('blur', release, options);
    window.addEventListener('scroll', release, options);
    motion.addEventListener('change', reset, options);
    window.addEventListener('resize', reset, options);
    document.fonts.addEventListener('loadingdone', () => { size = ''; reset(); }, options);
    void document.fonts.ready.then(reset);
    return () => {
      events.abort();
      cancelFrame(frame);
      resize.disconnect();
      canvas.remove();
      host.style.removeProperty('background-image');
      delete host.dataset.painted;
    };
  }, [text]);

  return <p ref={code} className="missing-code"><span>{text}</span></p>;
}
