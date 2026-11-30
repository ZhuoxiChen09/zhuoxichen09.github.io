const clamp = (value: number) => Math.min(1, Math.max(0, value));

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
  const mount = root.querySelector<HTMLElement>('#portrait-mount')!;
  const arrive = mount.querySelector<HTMLVideoElement>('[data-film="arrive"]');
  const cross = mount.querySelector<HTMLVideoElement>('[data-film="cross"]');
  const copy = root.querySelector<HTMLElement>('.hero-copy')!;
  const aside = root.querySelector<HTMLElement>('#aside')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 900px) and (min-height: 560px)');
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let frame = 0;
  let inView = false;
  let arrivalDecoded = false;
  let crossed = false;
  let playFailed = false;

  function pause() {
    arrive?.pause();
    cross?.pause();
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
    if (root.dataset.motion !== 'on' || !arrive || !cross) return;

    const inAside = scene === 'study' && aside.getBoundingClientRect().top <= height / 2;
    const offstage = scene === 'shelf' || inAside;
    root.toggleAttribute('data-offstage', offstage);
    const plateProgress = clamp((height / 2 - bounds[index].top) / bounds[index].height);
    const drift = scene === 'roles' || scene === 'study' ? (plateProgress - 0.5) * 60 : 0;
    mount.style.setProperty('--drift', drift + 'px');

    if (scene === 'measure' && previous === 'arrive') crossed = true;
    if (!inView || offstage) {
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
    const enabled = !reduced.matches && desktop.matches &&
      copy.offsetHeight <= window.innerHeight + 1 &&
      arrive && cross && !arrive.error && !cross.error;
    root.dataset.motion = enabled ? 'on' : 'still';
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
      root.removeAttribute('data-offstage');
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
