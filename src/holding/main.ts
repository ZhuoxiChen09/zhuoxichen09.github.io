export {};
const portrait = document.querySelector<HTMLImageElement>('.portrait img')!;
const canvas = document.querySelector<HTMLCanvasElement>('canvas')!;
const ctx = canvas.getContext('2d');
const animate = matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
const cell = 3.6;
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const clamp = (n: number) => Math.min(1, Math.max(0, n));
function smoothstep(low: number, high: number, n: number) {
  const t = clamp((n - low) / (high - low));
  return t * t * (3 - 2 * t);
}

type Dot = { x: number; y: number; dx: number; dy: number; delay: number; radius: number };
function prepareToneSource(context: CanvasRenderingContext2D) {
  const source = context.canvas;
  const { naturalWidth: width, naturalHeight: height } = portrait;
  source.width = width;
  source.height = height;
  context.drawImage(portrait, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  let printedHeight = height;
  for (let alpha = data.length - 1; alpha > 0; alpha -= 4) {
    if (data[alpha]) {
      printedHeight = Math.floor(alpha / (4 * width)) + 1;
      break;
    }
  }
  // Chest FFT: the poster repeats every 2 px along each axis (1.41 px diagonally). Filter before the 3.6 px sampling grid.
  source.height = printedHeight;
  context.filter = 'blur(1.8px)';
  context.drawImage(portrait, 0, 0);
  return source;
}

function print(context: CanvasRenderingContext2D, source: HTMLCanvasElement, intro: boolean) {
  const { width, height } = portrait.getBoundingClientRect();
  const cols = Math.ceil(width / cell), rows = Math.ceil(height / cell);
  // Sample the filtered tone once per cell before painting the dots at device resolution.
  canvas.width = cols;
  canvas.height = rows;
  context.imageSmoothingQuality = 'high';
  const scale = Math.max(width / source.width, height / source.height);
  const sw = width / scale, sh = height / scale;
  context.drawImage(source, (source.width - sw) / 2, source.height - sh,
    sw, sh, 0, 0, width / cell, height / cell);
  const pixels = context.getImageData(0, 0, cols, rows).data;
  const inks = new Map<string, Dot[]>();
  let seed = 2027;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const i = 4 * (row * cols + col);
      const luminance = (.30 * pixels[i] + .59 * pixels[i + 1] + .11 * pixels[i + 2]) / 255;
      const tone = clamp((luminance - .262) / .586);
      const jitter = (bayer[col % 4 + (row % 4) * 4] / 16 - .47) * .035;
      const x = (col + .5) * cell;
      const edge = smoothstep(0, width * .12, Math.min(x, width - x));
      const alpha = smoothstep(.025, .105, tone + jitter) * pixels[i + 3] / 255 * edge;
      if (alpha < .012) continue;
      const mix = smoothstep(.08, .17, tone);
      const ink = `rgba(${Math.round(13 + 220 * mix)},${Math.round(53 + 174 * mix)},${Math.round(35 + 173 * mix)},${alpha.toFixed(2)})`;
      let dots = inks.get(ink);
      if (!dots) inks.set(ink, dots = []);
      dots.push({ x, y: (row + .5) * cell, dx: 60 * random() - 30,
        dy: 40 + 180 * random(), delay: (1 - row / rows) * 800, radius: Math.sqrt(tone) * .58 * cell });
    }
  }
  const dpr = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  const start = performance.now();
  function draw(now: number) {
    const elapsed = intro ? now - start : 1600;
    context.clearRect(0, 0, width, height);
    for (const [ink, dots] of inks) {
      context.fillStyle = ink;
      context.beginPath();
      for (const dot of dots) {
        const t = clamp((elapsed - dot.delay) / 800);
        if (!t) continue;
        const travel = t === 1 ? 0 : Math.exp(-6 * t) * Math.cos(6 * t);
        const x = dot.x + travel * dot.dx, y = dot.y + travel * dot.dy;
        const radius = dot.radius * (1 - travel);
        context.moveTo(x + radius, y);
        context.arc(x, y, radius, 0, Math.PI * 2);
      }
      context.fill();
    }
    if (elapsed < 1600) frame = requestAnimationFrame(draw);
    else document.documentElement.classList.remove('printing');
  }
  document.documentElement.classList.toggle('printing', intro);
  draw(start);
  canvas.hidden = false;
}
let frame = 0;
try {
  const sampler = document.createElement('canvas').getContext('2d');
  if (ctx && sampler) {
    await portrait.decode();
    const source = prepareToneSource(sampler);
    print(ctx, source, animate.matches);
    const redraw = () => {
      cancelAnimationFrame(frame);
      print(ctx, source, false);
    };
    window.addEventListener('resize', redraw);
    animate.addEventListener('change', redraw);
  }
} catch {
  canvas.hidden = true;
} finally {
  document.documentElement.classList.remove('preparing');
}
