const clamp = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

// One beat per boundary: how far the figure leans while it crosses into a scene.
// Index k is the crossing into scene k.
const LEAN = [0, -2.5, 4, -3, 2, -2];
const LIFT = 36;
const PAD = 20;

type Shot = { x: number; y: number; w: number };

function scrubArrival(
  arrive: HTMLVideoElement,
  progress: number,
  reduced: MediaQueryList
) {
  if (reduced.matches) return;
  if (!Number.isFinite(arrive.duration) || arrive.seeking) return;
  if (Math.abs(arrive.currentTime - progress * arrive.duration) > 0.001) {
    arrive.currentTime = progress * arrive.duration;
  }
}

export function mountFilm(root: HTMLElement) {
  const scenes = Array.from(root.querySelectorAll<HTMLElement>('[data-scene]'));
  const docks = scenes.map((scene) => scene.querySelector<HTMLElement>('[data-dock]')!);
  const mount = root.querySelector<HTMLElement>('#portrait-mount')!;
  const arrive = mount.querySelector<HTMLVideoElement>('[data-film="arrive"]');
  const cross = mount.querySelector<HTMLVideoElement>('[data-film="cross"]');
  const copy = root.querySelector<HTMLElement>('.hero-copy')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 900px) and (min-height: 560px)');
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let frame = 0;
  let inView = false;
  let arrivalDecoded = false;
  let crossed = false;
  let playFailed = false;
  let base = 1;
  let ratio = 560 / 432;

  function pause() {
    arrive?.pause();
    cross?.pause();
  }

  // Where the figure stands for scene i, in viewport pixels.
  function shot(i: number, height: number, bar: number): Shot {
    const dock = docks[i].getBoundingClientRect();
    const w = dock.width;
    const h = w * ratio;
    const top = bar + PAD;
    const bottom = Math.max(top, height - PAD - h);
    const id = scenes[i].dataset.scene;
    if (id === 'roles' || id === 'study') {
      // The figure walks down its rail while the plates scroll up past it.
      const rail = docks[i].parentElement!.getBoundingClientRect();
      const p = clamp((height / 2 - rail.top) / Math.max(1, rail.height));
      return {
        x: dock.left + Math.sin(p * Math.PI * 6) * 10,
        y: lerp(top, bottom, p),
        w,
      };
    }
    // Proof pins and the contact links are drawn against the dock itself.
    if (id === 'measure' || id === 'letter') return { x: dock.left, y: dock.top, w };
    return { x: dock.left, y: Math.min(bottom, Math.max(top, dock.top)), w };
  }

  function stage(height: number, bounds: DOMRect[]) {
    const bar = parseFloat(getComputedStyle(root).getPropertyValue('--bar')) || 72;
    let { x, y, w } = shot(0, height, bar);
    let lean = 0;
    for (let k = 1; k < scenes.length; k++) {
      const t = smooth(clamp((height * 0.8 - bounds[k].top) / (height * 0.6)));
      if (t <= 0) break;
      const next = shot(k, height, bar);
      const arc = Math.sin(Math.PI * t);
      x = lerp(x, next.x, t);
      y = lerp(y, next.y, t) - arc * LIFT;
      w = lerp(w, next.w, t);
      lean += arc * LEAN[k];
    }
    mount.style.transform =
      `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ` +
      `scale(${(w / base).toFixed(4)}) rotate(${lean.toFixed(2)}deg)`;
  }

  function update() {
    frame = 0;
    if (document.hidden || !root.getClientRects().length) {
      pause();
      return;
    }
    const height = window.innerHeight;
    const bounds = scenes.map((scene) => scene.getBoundingClientRect());
    const index = bounds.reduce((last, rect, i) => rect.top <= height / 2 ? i : last, 0);
    const previous = root.dataset.activeScene;
    const scene = scenes[index].dataset.scene!;
    root.dataset.activeScene = scene;
    if (root.dataset.stage === 'on') stage(height, bounds);
    if (root.dataset.motion !== 'on' || !arrive || !cross) return;

    if (scene === 'measure' && previous === 'arrive') crossed = true;
    if (!inView) {
      pause();
      return;
    }
    if (scene === 'arrive') {
      pause();
      const travel = Math.max(1, bounds[0].height - copy.offsetHeight);
      // Seeking can briefly drop readyState to HAVE_METADATA between decoded frames.
      arrivalDecoded ||= arrive.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
      scrubArrival(arrive, clamp(-bounds[0].top / travel), reduced);
      mount.dataset.shot = arrivalDecoded ? 'arrive' : 'poster';
    } else if (scene === 'measure' && crossed && !cross.ended && !playFailed) {
      mount.dataset.shot = 'cross';
      if (cross.paused) {
        void cross.play().catch((error: DOMException) => {
          if (error.name !== 'AbortError') {
            playFailed = true;
            schedule();
          }
        });
      }
    } else {
      pause();
      mount.dataset.shot = cross.ended ? 'cross' : 'still';
    }
  }

  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(update);
  }

  function configure() {
    // The stage needs room and permission to move. It runs on the still alone;
    // the clips only add the arrival scrub and the crossing.
    const staged = !reduced.matches && desktop.matches;
    const enabled = staged &&
      copy.offsetHeight <= window.innerHeight + 1 &&
      arrive && cross && !arrive.error && !cross.error;
    root.dataset.stage = staged ? 'on' : 'still';
    root.dataset.motion = enabled ? 'on' : 'still';
    // A hidden landing (a case page is open) measures 0; keep the last size.
    const dock = docks[0].getBoundingClientRect();
    if (staged && dock.width > 0) {
      const still = mount.querySelector('img');
      if (still?.naturalWidth) ratio = still.naturalHeight / still.naturalWidth;
      base = Math.max(1, dock.width);
      mount.style.width = base + 'px';
      mount.style.height = base * ratio + 'px';
    } else if (!staged) {
      mount.style.removeProperty('transform');
      mount.style.removeProperty('width');
      mount.style.removeProperty('height');
    }
    if (enabled) {
      for (const clip of [arrive, cross]) {
        if (!clip.hasAttribute('src')) {
          clip.preload = 'auto';
          clip.src = clip.dataset.src!;
        }
      }
    } else {
      pause();
      delete mount.dataset.shot;
    }
    schedule();
  }

  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (!inView) pause();
    schedule();
  });
  visibility.observe(mount);
  const resize = new ResizeObserver(configure);
  resize.observe(root);
  resize.observe(copy);
  for (const clip of [arrive, cross]) clip?.addEventListener('error', configure, options);
  for (const event of ['loadeddata', 'seeked']) arrive?.addEventListener(event, schedule, options);
  cross?.addEventListener('ended', schedule, options);
  mount.querySelector('img')?.addEventListener('load', configure, options);
  for (const query of [reduced, desktop]) query.addEventListener('change', configure, options);
  window.addEventListener('scroll', schedule, { ...options, passive: true });
  window.addEventListener('resize', schedule, options);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else schedule();
  }, options);
  configure();
  return () => {
    listeners.abort();
    cancelAnimationFrame(frame);
    visibility.disconnect();
    resize.disconnect();
    pause();
  };
}
