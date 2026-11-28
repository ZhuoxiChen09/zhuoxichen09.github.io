import { navigate } from 'astro:transitions/client';

type Project = 'imagej' | 'midi';
type WorkOrigin = { project: Project; rowTop?: number };
type FocusMark = { href: string; occurrence: number } | 'menu' | 'title';
type PageMemory = { origin?: WorkOrigin; focus?: FocusMark };

const memory = (): PageMemory => history.state?.portfolioNavigation ?? {};
function saveMemory(value: PageMemory) {
  history.replaceState({ ...history.state, portfolioNavigation: value }, '');
}

const projectOf = (value?: string): Project | undefined =>
  value === 'midi' || value === 'imagej' ? value : undefined;
const caseProject = () => projectOf(document.querySelector<HTMLElement>('#main[data-case]')?.dataset.case);
const rowFor = (project: Project) => document.getElementById('work-' + project);
const toggle = () => document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const panel = () => document.getElementById('mobile-navigation');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const desktopPointer = matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine)');
const mobile = matchMedia('(max-width: 767px)');

function motionEnabled() {
  if (reduced.matches) return false;
  try {
    const choice = localStorage.getItem('portfolio-motion');
    if (choice === 'paused' || choice === 'enabled') return choice === 'enabled';
  } catch { /* Private browsing can disable storage. */ }
  return desktopPointer.matches;
}

function syncMotion() {
  document.documentElement.toggleAttribute('data-navigation-motion', motionEnabled());
}

function setMenu(open: boolean, restoreFocus = false) {
  const button = toggle();
  const nav = panel();
  if (!button || !nav) return;
  button.setAttribute('aria-expanded', String(open));
  button.textContent = open ? 'Close' : 'Menu';
  nav.toggleAttribute('data-open', open);
  nav.inert = !open;
  if (restoreFocus) button.focus({ preventScroll: true });
}

function initializeMenu() {
  document.documentElement.toggleAttribute('data-menu-ready', !!toggle() && !!panel());
  syncMotion();
  setMenu(false);
}

function focusTarget(target: HTMLElement | null) {
  if (!target) return;
  if (!target.matches('a[href],button,[tabindex]')) target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

function sectionHeading(hash: string) {
  const section = document.getElementById(hash.slice(1));
  return section?.querySelector<HTMLElement>('h1, h2') ?? section;
}

function markLink(link: HTMLAnchorElement): FocusMark {
  if (panel()?.contains(link)) return 'menu';
  const matches = [...document.links].filter(anchor => anchor.href === link.href);
  return { href: link.href, occurrence: matches.indexOf(link) };
}

function restoreFocus(mark?: FocusMark) {
  if (mark === 'menu' && toggle()?.offsetParent) {
    focusTarget(toggle());
  } else if (mark && typeof mark === 'object') {
    const links = [...document.links].filter(anchor => anchor.href === mark.href);
    const link = links[mark.occurrence];
    const paleProject = projectOf(link?.closest('.portrait-index') ? link.dataset.caseLink : undefined);
    if (paleProject && link.closest('[inert]')) returnToWork(paleProject);
    else if (link?.getClientRects().length) focusTarget(link);
    else focusTarget(sectionHeading(location.hash) ?? document.querySelector('#main h1'));
  } else {
    focusTarget(mark !== 'title' && location.hash
      ? sectionHeading(location.hash)
      : document.querySelector('#main h1'));
  }
}

function returnToWork(project: Project, origin?: WorkOrigin) {
  const row = rowFor(project);
  if (!row) return;
  if (origin?.rowTop !== undefined) {
    // Preserve the row's position even if the visitor resized the case page.
    window.scrollBy({ top: row.getBoundingClientRect().top - origin.rowTop, behavior: 'instant' });
    const bounds = row.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= innerHeight) {
      row.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  } else {
    row.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  row.setAttribute('data-work-return', '');
  row.addEventListener('blur', () => row.removeAttribute('data-work-return'), { once: true });
  focusTarget(row);
  if (row instanceof HTMLAnchorElement) saveMemory({ focus: markLink(row) });
}

// The browser has already selected the destination history entry on popstate.
// Write to the departing entry only on a fresh navigation, never on a traversal.
type Arrival = { traverse: boolean; origin?: WorkOrigin; returnProject?: Project };
let arrival: Arrival | undefined;
let lastNamedImage: HTMLElement | null = null;
let displayedPath = location.pathname;
let mountIncomingPortrait: (() => void) | undefined;
document.addEventListener('astro:before-preparation', (event) => {
  if (!mountIncomingPortrait) {
    const load = event.loader;
    event.loader = async () => {
      await load();
      if (event.signal.aborted || !event.newDocument.querySelector('[data-portrait]')) return;
      try {
        mountIncomingPortrait = (await import('./portrait')).mountPortrait;
      } catch { /* The home document and its static poster also work without the animation module. */ }
    };
  }
  lastNamedImage?.style.removeProperty('view-transition-name');
  lastNamedImage = null;
  const link = event.sourceElement?.closest<HTMLAnchorElement>('a[data-case-link]');
  const project = projectOf(link?.dataset.caseLink);
  if (!project || !motionEnabled() || event.navigationType === 'traverse') return;
  const image = link?.querySelector<HTMLElement>(`[data-project-thumb="${project}"]`);
  if (image) {
    image.style.viewTransitionName = 'project-art';
    lastNamedImage = image;
  }
});

document.addEventListener('astro:before-swap', (event) => {
  // The router restores history or follows #work immediately after swap().
  // Mount first so it measures the actual portrait (including pause/GPU fallback)
  // and the final mobile masthead height before choosing a scroll position.
  const swap = event.swap;
  event.swap = () => {
    swap();
    initializeMenu();
    if (document.querySelector('[data-portrait]')) mountIncomingPortrait?.();
  };
  const traverse = event.navigationType === 'traverse';
  const link = event.sourceElement?.closest<HTMLAnchorElement>('a');
  const current = caseProject();
  const project = projectOf(link?.dataset.caseLink);
  let origin = current ? memory().origin : undefined;
  if (!current && project && link) {
    origin = { project };
    if (link === rowFor(project)) origin.rowTop = link.getBoundingClientRect().top;
  }
  arrival = {
    traverse,
    origin,
    returnProject: link?.hasAttribute('data-back-work') ? origin?.project ?? current : undefined,
  };
  if (!traverse && link) saveMemory({ ...memory(), focus: markLink(link) });
  const image = project && lastNamedImage && motionEnabled()
    ? event.newDocument.querySelector<HTMLElement>(`[data-project-figure="${project}"]`)
    : null;
  if (image) {
    image.style.viewTransitionName = 'project-art';
    lastNamedImage = image;
  } else {
    // The native API rejects ready when an otherwise valid swap skips animation.
    void event.viewTransition.ready.catch(() => {});
    event.viewTransition.skipTransition();
  }
});

document.addEventListener('astro:after-swap', () => {
  displayedPath = location.pathname;
  const navigation = arrival;
  arrival = undefined;
  if (!navigation) return;
  if (navigation.traverse) {
    // Astro has already restored the entry's own scroll offset.
    // Let the portrait update which preview links are reachable at this offset.
    queueMicrotask(() => restoreFocus(memory().focus));
  } else if (navigation.returnProject) {
    returnToWork(navigation.returnProject, navigation.origin);
  } else if (caseProject()) {
    saveMemory({ origin: navigation.origin, focus: 'title' });
    restoreFocus('title');
  } else if (location.hash) {
    focusTarget(sectionHeading(location.hash));
  } else {
    restoreFocus('title');
  }
});

document.addEventListener('click', (event) => {
  if (event.defaultPrevented || !(event.target instanceof Element) || event.button !== 0 ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target.closest('[data-menu-toggle]')) {
    setMenu(toggle()?.getAttribute('aria-expanded') !== 'true');
    return;
  }
  const link = event.target.closest<HTMLAnchorElement>('a[href]');
  if (link && panel()?.contains(link)) setMenu(false);
  else if (toggle()?.getAttribute('aria-expanded') === 'true' && !panel()?.contains(event.target)) {
    setMenu(false);
  }
  if (!link || !link.closest('nav') || link.target || link.hasAttribute('download')) return;
  const to = new URL(link.href);
  // Fragment navigation skips the swap lifecycle. Carry the original Work row
  // across case-section links as well as full case-to-case transitions.
  if (to.origin === location.origin && to.pathname === location.pathname &&
      to.search === location.search && to.hash) {
    event.preventDefault();
    const origin = memory().origin;
    saveMemory({ ...memory(), focus: markLink(link) });
    void navigate(to.href, { sourceElement: link, state: { portfolioNavigation: { origin } } })
      .then(() => {
        if (location.href === to.href) focusTarget(sectionHeading(to.hash));
      });
  }
}, { capture: true });

window.addEventListener('popstate', () => {
  if (location.pathname === displayedPath) {
    requestAnimationFrame(() => restoreFocus(memory().focus));
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && toggle()?.getAttribute('aria-expanded') === 'true') {
    event.preventDefault();
    setMenu(false, true);
  }
});
document.addEventListener('focusin', (event) => {
  if (event.target instanceof Element && toggle()?.getAttribute('aria-expanded') === 'true' &&
      event.target !== toggle() && !panel()?.contains(event.target)) setMenu(false);
});
mobile.addEventListener('change', () => setMenu(false));
desktopPointer.addEventListener('change', syncMotion);
reduced.addEventListener('change', syncMotion);
window.addEventListener('portfolio:motion', syncMotion);
window.addEventListener('storage', (event) => {
  if (!event.key || event.key === 'portfolio-motion') syncMotion();
});
initializeMenu();
if (location.hash && !memory().focus) focusTarget(sectionHeading(location.hash));
