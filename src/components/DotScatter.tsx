import { useEffect, useRef } from 'react';
import { rasterWord } from '../lib/dotfont';
import { motionQuery } from '../stage/query';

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
    let size = '';

    function reset() {
      if (options.signal.aborted || document.fonts.status !== 'loaded') return;
      const { width, height } = host.getBoundingClientRect();
      const style = getComputedStyle(host);
      const key = [width, height, devicePixelRatio, motion.matches, style.fontFamily].join('/');
      if (!width || !height || size === key) return;
      const print = rasterWord(text, style, width, height, true);
      if (!print?.dots.length) return;
      size = key;
      canvas.width = Math.ceil(width * devicePixelRatio);
      canvas.height = Math.ceil(height * devicePixelRatio);
      canvas.dataset.cell = String(print.cell);
      ctx!.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      ctx!.fillStyle = style.color;
      for (const dot of print.dots) {
        ctx!.beginPath();
        ctx!.arc(dot.x, dot.y, dot.radius, 0, 2 * Math.PI);
        ctx!.fill();
      }
      if (motion.matches) {
        host.style.removeProperty('background-image');
        host.append(canvas);
      } else {
        host.style.backgroundImage = 'url(' + canvas.toDataURL() + ')';
        canvas.remove();
      }
      host.dataset.painted = '';
    }

    const resize = new ResizeObserver(reset);
    resize.observe(host);
    motion.addEventListener('change', reset, options);
    window.addEventListener('resize', reset, options);
    document.fonts.addEventListener('loadingdone', () => { size = ''; reset(); }, options);
    void document.fonts.ready.then(reset);
    return () => {
      events.abort();
      resize.disconnect();
      canvas.remove();
      host.style.removeProperty('background-image');
      delete host.dataset.painted;
    };
  }, [text]);

  return <p ref={code} className="missing-code"><span>{text}</span></p>;
}
