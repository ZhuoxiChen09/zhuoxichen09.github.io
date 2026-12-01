interface LandingPosition {
  url: string;
  width: number;
  height: number;
  reduced: boolean;
  y: number;
  stage: boolean;
  shelf: boolean;
  front: string;
  docked: boolean;
  role: number;
  intro: string;
  travel: string;
  readout: string;
  shade: string;
  pins: { opacity: string; path: string; dash: string; x: string; y: string }[];
}

// These two functions also run at the end of the prerendered landing, before paint.
export function readLandingPosition(): LandingPosition | undefined {
  const navigation = performance.getEntriesByType('navigation')[0] as
    | PerformanceNavigationTiming
    | undefined;
  let saved: LandingPosition | null;
  try {
    saved = JSON.parse(sessionStorage.getItem('landing-position') || 'null');
  } catch {
    return;
  }
  if (
    navigation?.type === 'reload' &&
    saved?.url === location.href &&
    Array.isArray(saved.pins) &&
    saved.width === innerWidth &&
    saved.height === innerHeight &&
    Number.isFinite(saved.y) &&
    saved.reduced === matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return saved;
}

export function restoreLandingShell(
  saved?: LandingPosition,
  prerendered = false
) {
  const film = document.querySelector<HTMLElement>('.film');
  if (!saved || !film) return;
  history.scrollRestoration = 'manual';
  if (document.readyState === 'complete') history.scrollRestoration = 'auto';
  else
    window.addEventListener(
      'pageshow',
      () => {
        history.scrollRestoration = 'auto';
      },
      { once: true }
    );
  const shelf = film.querySelector<HTMLElement>('#specimens')!;
  const stage = shelf.querySelector<HTMLElement>('.archive-stage')!;
  const plate = document.getElementById('plate-' + saved.front);
  film.dataset.stage = saved.stage ? 'on' : 'still';
  film.dataset.docked = String(saved.docked);
  film.dataset.resuming = 'true';
  film.style.setProperty('--intro-opacity', saved.intro);
  film.style.setProperty('--name-travel', saved.travel);
  film.style.setProperty('--readout-opacity', saved.readout);
  film
    .querySelector<HTMLElement>('.opening')!
    .style.setProperty('--sheet-shade', saved.shade);
  const labels = film.querySelectorAll<HTMLElement>('.proof-pins li');
  const groups = film.querySelectorAll<SVGGElement>('.pin-leaders g');
  saved.pins.forEach((pin, i) => {
    labels[i].style.setProperty('--pin-opacity', pin.opacity);
    const path = groups[i].querySelector('path')!;
    path.setAttribute('d', pin.path);
    path.style.strokeDashoffset = pin.dash;
    groups[i].querySelectorAll('circle').forEach((circle) => {
      circle.setAttribute('cx', pin.x);
      circle.setAttribute('cy', pin.y);
      circle.style.opacity = pin.opacity;
    });
  });
  shelf.dataset.shelf = saved.shelf ? 'live' : 'still';
  if (saved.stage) {
    const ledger = film.querySelector<HTMLElement>('#experience')!;
    ledger.dataset.roleIndex = String(saved.role);
    ledger.querySelectorAll<HTMLElement>('.ledger-row').forEach((row, i) => {
      row.dataset.active = String(i === saved.role);
    });
  }
  if (
    prerendered &&
    saved.shelf &&
    plate &&
    stage.dataset.front !== saved.front
  ) {
    const target = stage.querySelector('.specimen-sheet')!;
    const source = plate.querySelector('.specimen-sheet')!;
    // Reuse the prerendered plate. Keep the live sheet's own portrait dock.
    target.querySelector('small')!.textContent =
      source.querySelector('small')!.textContent;
    for (const selector of ['h3', '.sheet-question', 'dl', '.sheet-links']) {
      target
        .querySelector(selector)!
        .replaceWith(source.querySelector(selector)!.cloneNode(true));
    }
    stage.dataset.front = saved.front;
  }
  if (saved.shelf && plate) {
    const img = plate.querySelector<HTMLImageElement>('.plate-cover img')!;
    stage.querySelector<HTMLElement>(
      '.archive-control'
    )!.style.backgroundImage = 'url("' + img.src + '")';
  }
  document
    .querySelector<HTMLElement>('.topbar')
    ?.setAttribute('data-scrolled', 'true');
  window.scrollTo(0, saved.y);
}

export const initialLanding =
  typeof window === 'undefined' ? undefined : readLandingPosition();

// Discard the reload seed after the first client mount. Subsequent in-app
// navigations use their own history entry and archive state.
export let pendingLanding = initialLanding;
export function consumeLandingPosition() {
  const saved = pendingLanding;
  pendingLanding = undefined;
  return saved;
}

export function rememberLanding(root: HTMLElement) {
  function save() {
    if (location.pathname !== '/' || !root.getClientRects().length) return;
    const pins = root.querySelectorAll<HTMLElement>('.proof-pins li');
    const saved: LandingPosition = {
      intro: root.style.getPropertyValue('--intro-opacity'),
      travel: root.style.getPropertyValue('--name-travel'),
      readout: root.style.getPropertyValue('--readout-opacity'),
      shade: root
        .querySelector<HTMLElement>('.opening')!
        .style.getPropertyValue('--sheet-shade'),
      pins:
        root.dataset.stage !== 'on' || root.dataset.docked === 'true'
          ? []
          : [...root.querySelectorAll<SVGGElement>('.pin-leaders g')].map(
              (group, i) => {
                const path = group.querySelector('path')!;
                const dot = group.querySelector('circle')!;
                return {
                  opacity: pins[i].style.getPropertyValue('--pin-opacity'),
                  path: path.getAttribute('d') || '',
                  dash: path.style.strokeDashoffset,
                  x: dot.getAttribute('cx') || '0',
                  y: dot.getAttribute('cy') || '0',
                };
              }
            ),
      url: location.href,
      width: innerWidth,
      height: innerHeight,
      y: scrollY,
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      stage: root.dataset.stage === 'on',
      docked: root.dataset.docked === 'true',
      shelf:
        root.querySelector<HTMLElement>('#specimens')?.dataset.shelf === 'live',
      front: root.querySelector<HTMLElement>('.archive-stage')!.dataset.front!,
      role: Number(
        root.querySelector<HTMLElement>('#experience')!.dataset.roleIndex
      ),
    };
    try {
      if (scrollY)
        sessionStorage.setItem('landing-position', JSON.stringify(saved));
      else sessionStorage.removeItem('landing-position');
    } catch {
      /* Native restoration remains available when storage is disabled. */
    }
  }
  window.addEventListener('pagehide', save);
  return () => window.removeEventListener('pagehide', save);
}
