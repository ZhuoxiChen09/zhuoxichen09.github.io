import { arrival } from '../content';
import { letterPlayback } from './letter';
import { makePrint } from './print';
import { still } from './sources';
import { measurePins } from './anchors';
import { dockPose, progress, beat, mix, type Pose } from './scenes';
import { nextFrame, cancelFrame } from './clock';

export function mountStage(root: HTMLElement, resuming = false) {
  const canvas = root.querySelector<HTMLCanvasElement>('.print-stage')!;
  const sections = Array.from(
    root.querySelectorAll<HTMLElement>('[data-scene]')
  );
  const opening = root.querySelector<HTMLElement>('.opening')!;
  const heroDock = opening.querySelector<HTMLElement>('[data-dock=arrive]')!;
  const docks = sections.map(
    (s) => s.querySelector<HTMLElement>('[data-dock]') ?? heroDock
  );
  const syncPins = measurePins(root);
  const readout = root.querySelector<HTMLElement>('[data-heading]')!;
  const needle = root.querySelector<HTMLElement>('.heading-needle')!;
  const motion = matchMedia(
    '(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)'
  );
  const events = new AbortController();
  const opts = { signal: events.signal };
  let print: ReturnType<typeof makePrint>,
    generation = 0,
    frame = 0;
  let last = 0,
    yaw = 0,
    velocity = 0,
    wake = 0,
    lastMove = -Infinity;
  const pointer = [-1000, -1000];
  const ledger = root.querySelector<HTMLElement>('#experience')!;
  const aside = root.querySelector<HTMLElement>('#aside')!;
  const asideMark = aside.querySelector<HTMLElement>('[data-dock=aside]')!;
  let previousRole = -1,
    roleChange = -1000,
    roleYaw = 0;
  let lastDock: Pose | undefined;
  const letter = root.querySelector<HTMLElement>('#contact')!;
  const ending = letterPlayback(letter);
  let part = 0,
    partVelocity = 0;

  function draw(time: number) {
    frame = 0;
    if (!print || document.hidden || !root.getClientRects().length) {
      ending.pause();
      return;
    }
    const dt = Math.min(0.05, (time - last) / 1000);
    last = time;
    const idle = time - lastMove > 3400;
    const target = idle
      ? Math.sin(time / 3600) * 0.48
      : (pointer[0] / innerWidth) * 2 - 1;
    const delta = yaw - target,
      spring = velocity + 4.6 * delta,
      decay = Math.exp(-4.6 * dt);
    yaw = target + (delta + spring * dt) * decay;
    velocity = (velocity - 4.6 * spring * dt) * decay;
    wake *= Math.pow(0.5, dt / 0.55);
    const bounds = sections.map((s) => s.getBoundingClientRect());
    const letterBeat = beat(
      innerHeight * 0.9 - bounds[5].top,
      0,
      innerHeight * 0.85
    );
    // Integrate the 60/18/0.6 wordmark spring in bounded substeps.
    for (let remaining = dt; remaining > 0; ) {
      const step = Math.min(remaining, 1 / 120);
      partVelocity +=
        ((60 * (letterBeat - part) - 18 * partVelocity) / 0.6) * step;
      part += partVelocity * step;
      remaining -= step;
    }
    letter.style.setProperty('--part', String(part));
    print.setSource(ending.source(letterBeat > 0.65));
    const openingRect = opening.getBoundingClientRect();
    const p = progress(openingRect);
    const seam = beat(p, 0.7, 1);
    const docked = bounds[2].top <= innerHeight * 0.1;
    const dissolve = docked
      ? 1 - beat(innerHeight * 0.1 - bounds[2].top, 0, innerHeight * 0.06)
      : seam;
    const pose = docked
      ? dockPose(docks, bounds)
      : dockPose([heroDock], [openingRect]);
    const shrink = 0.06 * dissolve;
    pose.x += (pose.w * shrink) / 2;
    pose.y += (pose.h * shrink) / 2;
    pose.w *= 1 - shrink;
    pose.h *= 1 - shrink;
    root.dataset.docked = String(docked);
    opening.style.setProperty('--sheet-shade', String(0.35 * seam));
    const exit = beat(p, 0.08, 0.28);
    const turn = yaw * (1 - exit);
    root.style.setProperty('--intro-opacity', String(1 - exit));
    root.style.setProperty('--intro-hit', exit < 0.9 ? 'auto' : 'none');
    root.style.setProperty('--name-travel', exit * innerWidth * 0.15 + 'px');
    root.style.setProperty(
      '--readout-opacity',
      String(beat(p, 0.43, 0.6) * (1 - beat(p, 0.65, 0.7)))
    );
    syncPins(p, pose, turn);
    const inLedger =
      bounds[3].top < innerHeight * 0.65 && bounds[4].top > innerHeight * 0.45;
    const index = Number(ledger.dataset.roleIndex);
    if (inLedger && index !== previousRole) {
      previousRole = index;
      roleChange = time;
    }
    roleYaw = mix(
      roleYaw,
      inLedger ? (index % 2 ? 1 : -1) / 7 : 0,
      1 - Math.exp(-dt * 4.6)
    );
    const asideRect = aside.getBoundingClientRect();
    const mark = asideMark.getBoundingClientRect();
    // The short Aside can share a viewport with Letter. Hold the print on its
    // mark until that mark scrolls away, even when Letter is already visible.
    const asideWeight =
      beat(innerHeight * 0.68 - asideRect.top, 0, innerHeight * 0.25) *
      (1 - beat(-mark.bottom, 0, innerHeight * 0.4));
    if (asideWeight > 0) {
      pose.x = mix(pose.x, mark.left, asideWeight);
      pose.y = mix(pose.y, mark.top, asideWeight);
      pose.w = mix(pose.w, mark.width, asideWeight);
      pose.h = mix(pose.h, mark.height, asideWeight);
    }
    if (
      docked &&
      lastDock &&
      Math.abs(lastDock.y - pose.y) < innerHeight * 0.6
    ) {
      const position = 1 - Math.exp(-dt * 14);
      for (const k of ['x', 'y', 'w', 'h'] as const)
        pose[k] = mix(lastDock[k], pose[k], position);
      pose.angle = mix(lastDock.angle, pose.angle, 1 - Math.exp(-dt * 9));
    }
    lastDock = docked ? { ...pose } : undefined;
    const coarsen = inLedger
      ? Math.max(0, 1 - (time - roleChange) / 250) * 0.4
      : 0;
    const cell =
      Math.min(3.6, Math.max(1.1, pose.w / 36)) * (1 + 3 * dissolve + coarsen);
    const seal =
      beat(innerHeight * 0.8 - bounds[4].top, 0, innerHeight * 0.6) *
      (1 - asideWeight) *
      (1 - beat(innerHeight * 0.8 - bounds[5].top, 0, innerHeight * 0.6));
    print.draw(pose, turn + roleYaw, pointer, wake, dissolve, cell, seal);
    const degrees = Math.round(yaw * 35);
    needle.style.transform = 'rotate(' + degrees + 'deg)';
    const heading = arrival.heading(degrees, idle);
    if (readout.textContent !== heading) readout.textContent = heading;
    frame = nextFrame(draw);
  }
  function schedule() {
    if (print && !frame && !document.hidden) frame = nextFrame(draw);
  }
  function stop() {
    generation++;
    ending.source(false);
    cancelFrame(frame);
    frame = 0;
    delete root.dataset.resuming;
    root.dataset.stage = 'still';
    root
      .querySelectorAll<HTMLElement>('.proof-pins li')
      .forEach((li) => li.style.removeProperty('pointer-events'));
    print?.dispose();
    print = undefined;
  }
  async function configure() {
    if (!resuming) stop();
    resuming = false;
    if (!motion.matches) return;
    const token = generation;
    try {
      const source = await still.load();
      if (generation !== token) return;
      print = makePrint(canvas, source);
      if (!print) { stop(); return; }
      root.dataset.stage = 'on';
      delete root.dataset.resuming;
      draw(performance.now());
    } catch {
      stop();
    }
  }
  opening.addEventListener(
    'focusin',
    (e) => {
      if (!print || !(e.target instanceof HTMLElement)) return;
      const rect = opening.getBoundingClientRect();
      const p = progress(rect);
      const proof = !!e.target.closest('#proof');
      if ((proof && (p < 0.6 || p > 0.65)) || (!proof && p > 0.08))
        window.scrollTo(
          0,
          scrollY + rect.top + (proof ? 0.61 : 0) * (rect.height - innerHeight)
        );
    },
    opts
  );
  window.addEventListener(
    'pointermove',
    (e) => {
      pointer[0] = e.clientX;
      pointer[1] = e.clientY;
      wake = 1;
      lastMove = performance.now();
    },
    opts
  );
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      stop();
    },
    opts
  );
  canvas.addEventListener('webglcontextrestored', configure, opts);
  motion.addEventListener('change', configure, opts);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) ending.pause();
      else schedule();
    },
    opts
  );
  const resize = new ResizeObserver(schedule);
  resize.observe(root);
  void configure();
  return () => {
    events.abort();
    resize.disconnect();
    stop();
  };
}
