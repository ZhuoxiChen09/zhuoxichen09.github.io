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

function sectionGuide(article: HTMLElement, motion: boolean) {
  const titles = Array.from(article.querySelectorAll<HTMLElement>('.reading section > h2'));
  const links = article.querySelectorAll('.case-body nav a');
  const dots = article.querySelectorAll('.reading h2 i');
  const line = article.querySelector<HTMLElement>('.evidence-rail i')!;
  let current = -1;
  return () => {
    const head = innerHeight * .6;
    const levels = titles.map(title => {
      const rect = title.getBoundingClientRect();
      return rect.top + rect.height / 2;
    });
    const active = levels.filter(y => y <= head).length - 1;
    if (motion) {
      const end = levels[dots.length - 1];
      line.style.height = Math.max(0, Math.min(head, end) - levels[0]) + 'px';
      dots.forEach((dot, i) => dot.classList.toggle('passed', i <= active));
    }
    if (active !== current) {
      links[current]?.removeAttribute('aria-current');
      links[active]?.setAttribute('aria-current', 'location');
      current = active;
    }
  };
}

function readAlong(article: HTMLElement) {
  const text = article.querySelector<HTMLElement>('.inquiry')!;
  const words = Array.from(text.querySelectorAll('span'));
  const stops: number[] = [];
  article.setAttribute('data-reading', '');
  return (resized: boolean) => {
    const top = text.getBoundingClientRect().top;
    if (resized) {
      // Distribute groups of three across each actual line of type. This
      // keeps the words in order when the font loads or the measure changes.
      const boxes = words.map(word => word.getBoundingClientRect());
      for (let start = 0; start < boxes.length;) {
        const row = boxes[start];
        let end = start + 1;
        while (end < boxes.length && Math.abs(boxes[end].top - row.top) < 1) end++;
        const groups = Math.ceil((end - start) / 3);
        for (let i = start; i < end; i++) {
          const group = Math.floor((i - start) / 3);
          stops[i] = row.top - top + row.height * (group + .5) / groups;
        }
        start = end;
      }
    }
    const cursor = innerHeight * .55 - top;
    words.forEach((word, i) => {
      const distance = cursor - stops[i];
      if (Math.abs(distance) > 1 || resized) word.classList.toggle('read', distance >= 0);
    });
  };
}

export function bindCase(article: HTMLElement, motion: boolean) {
  const pin = article.querySelector<HTMLElement>('.case-pin');
  const reveal = pin && opening(pin);
  const guide = sectionGuide(article, motion);
  const read = motion && readAlong(article);
  let frame = 0, resized = true;
  function update() {
    frame = 0;
    if (read) read(resized);
    guide();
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
  for (const section of article.querySelectorAll('.reading section')) layout.observe(section);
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
    article.removeAttribute('data-reading');
    article.querySelector('.case-body nav [aria-current]')?.removeAttribute('aria-current');
    article.querySelector<HTMLElement>('.evidence-rail i')?.style.removeProperty('height');
    layout.disconnect();
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', measure);
    document.fonts.removeEventListener('loadingdone', measure);
  };
}
