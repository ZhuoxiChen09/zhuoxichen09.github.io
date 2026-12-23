import { experience, proof, specimens } from '../content';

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
  pins: { opacity: string; interactive?: boolean; ring?: string; path: string; dash: string; x: string; y: string }[];
}

// Also serialized into the prerendered page. Keep this function self-contained.
export function restoreLandingShell(
  mode: 'opening' | 'prerender' | 'seed' | 'mount',
  contentShape?: { pins: number; roles: number; fronts: string[] }
) {
  function discard() {
    try {
      sessionStorage.removeItem('landing-position');
    } catch {
      /* Storage may be unavailable. Continue with a fresh mount. */
    }
    return undefined;
  }
  try {
    const navigation = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined;
    if (navigation?.type !== 'reload') return;
    const record = sessionStorage.getItem('landing-position');
    if (record === null) return;
    const saved: LandingPosition | null = JSON.parse(record);
    const film = document.querySelector<HTMLElement>('.film');
    const opening = film?.querySelector<HTMLElement>('.opening');
    const shelf = film?.querySelector<HTMLElement>('#specimens');
    const stage = shelf?.querySelector<HTMLElement>('.archive-stage');
    const ledger = film?.querySelector<HTMLElement>('#experience');
    const rows = mode === 'opening' ? undefined : ledger?.querySelectorAll<HTMLElement>('.ledger-row');
    const labels = film?.querySelectorAll<HTMLElement>('.proof-pins li');
    const groups = film?.querySelectorAll<SVGGElement>('.pin-leaders g');
    if (
      saved?.url !== location.href || saved.width !== innerWidth || saved.height !== innerHeight ||
      saved.reduced !== matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !Number.isFinite(saved.y) || saved.y < 0 ||
      !Number.isInteger(saved.role) || saved.role < 0 || saved.role >= (rows?.length ?? contentShape?.roles ?? 0) ||
      [saved.stage, saved.shelf, saved.docked].some(value => typeof value !== 'boolean') ||
      [saved.intro, saved.travel, saved.readout, saved.shade, saved.front].some(value => typeof value !== 'string') ||
      !Array.isArray(saved.pins) || saved.pins.length !== (labels?.length ?? contentShape?.pins) ||
      saved.pins.length !== (groups?.length ?? contentShape?.pins) ||
      saved.pins.some(pin => !pin || (pin.ring !== undefined && typeof pin.ring !== 'string') ||
        (pin.interactive !== undefined && typeof pin.interactive !== 'boolean') ||
        [pin.opacity, pin.path, pin.dash, pin.x, pin.y].some(value => typeof value !== 'string'))
    ) return discard();
    // A client-only entry must seed React before its first render. The mount
    // call below validates the same snapshot against the newly created DOM.
    if (!film && mode === 'seed' && contentShape?.fronts.includes(saved.front)) return saved;
    if (!film || !opening || !labels || !groups) return discard();
    const pins: {
      pin: LandingPosition['pins'][number]; label: HTMLElement;
      path: SVGPathElement; circles: NodeListOf<SVGCircleElement>;
    }[] = [];
    for (const [i, pin] of saved.pins.entries()) {
      const path = groups[i].querySelector('path');
      const circles = groups[i].querySelectorAll('circle');
      if (!path || !circles.length) return discard();
      pins.push({ pin, label: labels[i], path, circles });
    }
    const restoreOpening = () => {
      document.querySelector('.topbar')?.setAttribute('data-scrolled', 'true');
      film.dataset.stage = saved.stage ? 'on' : 'still';
      film.dataset.docked = String(saved.docked);
      film.dataset.resuming = 'true';
      film.style.setProperty('--intro-opacity', saved.intro);
      film.style.setProperty('--name-travel', saved.travel);
      film.style.setProperty('--readout-opacity', saved.readout);
      opening.style.setProperty('--sheet-shade', saved.shade);
      for (const { pin, label, path, circles } of pins) {
        label.style.setProperty('--pin-opacity', pin.opacity);
        // measurePins enables links above .3 reveal. Older saves have 1 - reveal
        // in the dash offset. Label opacity also includes the viewing angle.
        const interactive = pin.interactive ?? (pin.dash ? Number(pin.dash) < .7 : Number(pin.opacity) > .3);
        if (saved.stage && Number(pin.opacity) > 0 && interactive) label.style.pointerEvents = 'auto';
        if (pin.path) path.setAttribute('d', pin.path);
        path.style.strokeDashoffset = pin.dash;
        circles.forEach(circle => {
          circle.setAttribute('cx', pin.x);
          circle.setAttribute('cy', pin.y);
          // Only older snapshots shared the label opacity with the ring.
          circle.style.opacity = pin.ring ?? pin.opacity;
        });
      }
    };

    // The browser can restore scroll while the shelf and ledger are still in
    // transit. Validate against the build's content until those nodes arrive.
    if (mode === 'opening') {
      if (!contentShape?.fronts.includes(saved.front)) return discard();
      if (!saved.stage || saved.y > opening.offsetHeight - innerHeight) return;
      restoreOpening();
      window.scrollTo(0, saved.y);
      return saved;
    }
    if (!shelf || !stage || !ledger || !rows) return discard();
    const plate = document.getElementById('plate-' + saved.front);
    const cover = plate?.querySelector<HTMLImageElement>('.plate-cover img');
    const control = stage.querySelector<HTMLElement>('.archive-control');
    if (!plate || !cover || !control) return discard();
    if (mode === 'seed') return saved;

    // Resolve both sides of the swap before writing any part of the shell.
    let swapSheet: (() => void) | undefined;
    if (mode === 'prerender' && saved.shelf && stage.dataset.front !== saved.front) {
      const target = stage.querySelector('.specimen-sheet'), source = plate.querySelector('.specimen-sheet');
      const number = target?.querySelector('.sheet-number'), small = number?.querySelector('small');
      const copy = source?.cloneNode(true) as HTMLElement | undefined;
      const label = copy?.querySelector('small');
      if (!target || !number || !small || !copy || !label || !copy.querySelector('h3') || !copy.querySelector('.sheet-links'))
        return discard();
      // Some projects carry a result line and others do not. Keep the stamp
      // beside the number and swap everything below it together.
      swapSheet = () => {
        small.replaceWith(label);
        copy.querySelector('.sheet-number')?.remove();
        target.replaceChildren(number, ...Array.from(copy.childNodes));
      };
    }

    if (document.readyState !== 'complete') {
      // Chrome can apply its own saved offset *after* pageshow listeners
      // return. Keep this navigation manual until that traversal has ended.
      window.addEventListener('pageshow', () => {
        window.setTimeout(() => { history.scrollRestoration = 'auto'; }, 0);
      }, { once: true });
      history.scrollRestoration = 'manual';
    }
    restoreOpening();
    shelf.dataset.shelf = saved.shelf ? 'live' : 'still';
    if (saved.stage) {
      ledger.dataset.roleIndex = String(saved.role);
      rows.forEach((row, i) => { row.dataset.active = String(i === saved.role); });
    }
    swapSheet?.();
    if (saved.shelf) {
      stage.dataset.front = saved.front;
      control.style.backgroundImage = 'url("' + cover.src + '")';
    }
    window.scrollTo(0, saved.y);
    return saved;
  } catch {
    return discard();
  }
}

export const landingShape = { pins: proof.length, roles: experience.length, fronts: specimens.map(s => s.slug) };
let firstLandingMount = typeof window !== 'undefined' && location.pathname === '/';
export let initialLanding = firstLandingMount
  ? restoreLandingShell('seed', landingShape)
  : undefined;

// React replaces the prerendered DOM. Revalidate against its new elements
// before applying the seed, and consume it only on the first client mount.
export let pendingLanding = initialLanding;
export function consumeLandingPosition() {
  // In a client-only load the first opportunity to validate the DOM is here.
  if (!firstLandingMount) return;
  firstLandingMount = false;
  pendingLanding = undefined;
  initialLanding = restoreLandingShell('mount');
  return initialLanding;
}

export function rememberLanding(root: HTMLElement) {
  // Media queries can stop matching once the document starts unloading.
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motion.matches;
  function preferenceChanged(event: MediaQueryListEvent) {
    reduced = event.matches;
  }
  motion.addEventListener('change', preferenceChanged);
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
      pins: [...root.querySelectorAll<SVGGElement>('.pin-leaders g')].map((group, i) => {
        const path = group.querySelector('path')!;
        const dot = group.querySelector('circle')!;
        return {
          opacity: pins[i].style.getPropertyValue('--pin-opacity'),
          interactive: pins[i].style.pointerEvents === 'auto',
          ring: dot.style.opacity,
          path: path.getAttribute('d') || '',
          dash: path.style.strokeDashoffset,
          x: dot.getAttribute('cx') || '0',
          y: dot.getAttribute('cy') || '0',
        };
      }),
      url: location.href,
      width: innerWidth,
      height: innerHeight,
      y: scrollY,
      reduced,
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
  return () => {
    window.removeEventListener('pagehide', save);
    motion.removeEventListener('change', preferenceChanged);
  };
}
