import { motionQuery } from '../../stage/query';

export const inMotion = () => matchMedia(motionQuery).matches;
export function watchMotion(notify: () => void) {
  const query = matchMedia(motionQuery);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

const unit = (n: number) => Math.max(0, Math.min(1, n));

// Invert the x coordinate of cubic-bezier(.65,0,.35,1) before evaluating y.
function expand(x: number) {
  if (x <= 0 || x >= 1) return unit(x);
  let lo = 0, hi = 1;
  for (let i = 0; i < 16; i++) {
    const u = (lo + hi) / 2;
    const v = 1 - u;
    if (3 * u * v * (.65 * v + .35 * u) + u ** 3 < x) lo = u;
    else hi = u;
  }
  return lo * lo * (3 - 2 * lo);
}

function opening(pin: HTMLElement) {
  const screen = pin.querySelector<HTMLElement>('.case-screen')!;
  const space = pin.querySelector('h1 i')!;
  const cover = pin.querySelector('figure')!;
  const art = cover.querySelector('canvas')!;
  const band = cover.querySelector('figcaption')!;
  const first = space.previousElementSibling as HTMLElement;
  const rest = space.nextElementSibling as HTMLElement;
  let previous = -1;
  return (resized: boolean) => {
    const rect = pin.getBoundingClientRect();
    const w = screen.clientWidth, h = screen.clientHeight;
    const p = unit(-rect.top / Math.max(1, rect.height - h));
    if (p === previous && !resized) return;
    previous = p;
    const t = expand((p - .08) / .70);
    // The title as a whole is centred. Its gap can sit well to one side.
    const slot = space.getBoundingClientRect();
    const edge = slot.left - rect.left;
    const right = w - edge - slot.width;
    const width = slot.width + (w - slot.width) * t;
    const height = slot.height + (h - slot.height) * t;
    const scale = Math.min(1, width * 1.45 / Math.max(1, art.offsetWidth));
    const top = (h - height) / 2;
    const header = parseFloat(getComputedStyle(screen).getPropertyValue('--bar'));
    const shift = (header - band.offsetHeight) / 2 * t;
    first.style.translate = -edge * t + 'px';
    rest.style.translate = right * t + 'px';
    cover.style.translate = edge * (1 - t) + 'px ' + top + 'px';
    cover.style.width = width + 'px';
    cover.style.height = height + 'px';
    cover.style.borderRadius = 999 * (1 - t) + 'px';
    cover.style.setProperty('--rule-alpha', String(unit((.78 - p) / .14)));
    cover.style.setProperty('--art-scale', String(scale));
    cover.style.setProperty('--art-shift', shift + 'px');
    band.style.opacity = String(unit((t - .85) / .15));
  };
}

export function bindCase(article: HTMLElement, motion: boolean) {
  const pin = article.querySelector<HTMLElement>('.case-pin');
  const reveal = pin && opening(pin);
  let frame = 0, resized = true;
  function update() {
    frame = 0;
    reveal?.(resized);
    resized = false;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  function measure() {
    resized = true;
    schedule();
  }
  const layout = new ResizeObserver(measure);
  layout.observe(article);
  if (pin) layout.observe(pin.querySelector('h1 i')!);
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', measure);
  document.fonts.addEventListener('loadingdone', measure);
  // A fragment may already have been followed in the prerendered page.
  if (motion && location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target && article.contains(target)) target.scrollIntoView();
  }
  update();
  return () => {
    cancelAnimationFrame(frame);
    layout.disconnect();
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', measure);
    document.fonts.removeEventListener('loadingdone', measure);
  };
}
