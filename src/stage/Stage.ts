import { arrival } from '../content';
import { letterPlayback } from './letter';
import { makePrint } from './print';
import { loadMesh, portrait, still } from './sources';
import type { BustInfo } from './deform';
import { camera, type Placement } from './engine/camera';
import { box, dockedLayout, heroLayout, imageRect } from './engine/layout';
import { measurePins } from './anchors';
import { progress, beat } from './scenes';
import { nextFrame, cancelFrame } from './clock';

export function mountStage(root: HTMLElement, resuming = false) {
  const canvas = root.querySelector<HTMLCanvasElement>('.print-stage')!;
  const sections = Array.from(
    root.querySelectorAll<HTMLElement>('[data-scene]')
  );
  const opening = root.querySelector<HTMLElement>('.opening')!;
  const openingPin = opening.querySelector<HTMLElement>('.opening-pin')!;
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
  function recoverPoster(image: EventTarget | null) {
    if (image instanceof HTMLImageElement && image.getAttribute('src') === portrait) {
      // Preserve the alt text for assistive technology and the poster's layout box.
      image.style.opacity = '0';
    }
  }
  root.addEventListener('error', e => recoverPoster(e.target), { ...opts, capture: true });
  root.querySelectorAll<HTMLImageElement>('img').forEach(image => {
    if (image.complete && !image.naturalWidth) recoverPoster(image);
  });
  let print: ReturnType<typeof makePrint>,
    generation = 0,
    frame = 0;
  let mesh: BustInfo | undefined;
  let request: AbortController | undefined;
  let last = 0,
    yaw = 0,
    velocity = 0,
    lastMove = -Infinity;
  const pointer = [-1000, -1000];
  const ledger = root.querySelector<HTMLElement>('#experience')!;
  const aside = root.querySelector<HTMLElement>('#aside')!;
  const asideMark = aside.querySelector<HTMLElement>('[data-dock=aside]')!;
  let previousRole = -1,
    roleChange = -1000,
    roleYaw = 0,
    roleVelocity = 0;
  let lastDock: Placement | undefined;
  let measureLayout: ReturnType<typeof heroLayout> | undefined;
  let layout: ReturnType<NonNullable<typeof measureLayout>> | undefined;
  let layoutWidth = 0, layoutHeight = 0;
  function invalidate() { layout = undefined; schedule(); }
  const letter = root.querySelector<HTMLElement>('#contact')!;
  const ending = letterPlayback(letter);
  let part = 0,
    partVelocity = 0;

  function draw(time: number) {
    frame = 0;
    if (!print || !mesh || !measureLayout || document.hidden || !root.getClientRects().length) {
      ending.pause();
      return;
    }
    if (!print.poll()) { schedule(); return; }
    if (root.dataset.source !== 'mesh') {
      root.dataset.source = 'mesh';
      root.dataset.stage = 'on';
      delete root.dataset.resuming;
    }
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!layout || width !== layoutWidth || height !== layoutHeight) {
      layout = measureLayout(width,height);
      layoutWidth = width; layoutHeight = height;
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
    // Within the sticky opening, the canvas belongs between the name and
    // the SVG annotations. Return it to the fixed film layer for the docks.
    if (!docked && canvas.parentElement !== openingPin) openingPin.append(canvas);
    if (docked && canvas.parentElement !== root) root.insertBefore(canvas, opening);
    root.dataset.docked = String(docked);
    opening.style.setProperty('--sheet-shade', String(0.35 * seam));
    const exit = beat(p, 0.08, 0.28);
    // Arrive settles front-on. A small pointer-driven turn remains on Measure.
    const turn = yaw * (.5 * (1 - exit) + (idle ? 0 : .24) * beat(p, .28, .5)) * (1 - seam);
    root.style.setProperty('--intro-opacity', String(1 - exit));
    root.style.setProperty('--intro-hit', exit < 0.9 ? 'auto' : 'none');
    root.style.setProperty('--name-travel', exit * innerWidth * 0.15 + 'px');
    const readoutOpacity = beat(p, 0.43, 0.6) * (1 - beat(p, 0.65, 0.7));
    root.style.setProperty('--readout-opacity',String(readoutOpacity));
    const inLedger =
      bounds[3].top < innerHeight * 0.65 && bounds[4].top > innerHeight * 0.45;
    const index = Number(ledger.dataset.roleIndex);
    if (inLedger && index !== previousRole) {
      previousRole = index;
      roleChange = time;
    }
    const roleTarget = inLedger ? (index - 3) * Math.PI / 36 : 0;
    const roleDelta = roleYaw - roleTarget;
    const roleSpring = roleVelocity + 4.6 * roleDelta;
    roleYaw = roleTarget + (roleDelta + roleSpring * dt) * decay;
    roleVelocity = (roleVelocity - 4.6 * roleSpring * dt) * decay;
    const asideRect = aside.getBoundingClientRect();
    const mark = asideMark.getBoundingClientRect();
    // The short Aside can share a viewport with Letter. Hold the print on its
    // mark until that mark scrolls away, even when Letter is already visible.
    const asideWeight =
      beat(innerHeight * 0.68 - asideRect.top, 0, innerHeight * 0.25) *
      (1 - beat(-mark.bottom, 0, innerHeight * 0.4));
    const viewport = {x:0,y:0,w:width,h:height};
    const pose = docked
      ? dockedLayout(mesh,layout.hero,viewport,bounds,docks,{x:mark.x,y:mark.y,w:mark.width,h:mark.height},asideWeight,lastDock,dt)
      : {...layout.hero};
    lastDock = docked ? pose : undefined;
    pose.headPx *= 1-.06*dissolve;
    const coarsen = inLedger
      ? Math.max(0, 1 - (time - roleChange) / 250) * 0.4
      : 0;
    const cell =
      print.cellCss * (1 + 3 * dissolve + coarsen);
    const seal =
      beat(innerHeight * 0.8 - bounds[4].top, 0, innerHeight * 0.6) *
      (1 - asideWeight) *
      (1 - beat(innerHeight * 0.8 - bounds[5].top, 0, innerHeight * 0.6));
    const angle = Math.max(mesh.yaw[0], Math.min(mesh.yaw[1], turn + roleYaw));
    // Keep the existing milliradian turn steps for the dial, mesh and pins.
    const renderedYaw = Math.round(angle * 1000) / 1000;
    const view = camera(width,height,pose);
    syncPins(p, renderedYaw, mesh, view);
    const keep = [];
    if (!docked && (exit<1 || readoutOpacity>0)) {
      const region = box(openingPin);
      const copy = readoutOpacity>0 ? layout.proofCopy : layout.arrivalCopy;
      keep.push(...copy.map(r => ({...r,x:r.x+region.x,y:r.y+region.y})));
    }
    if (docked && bounds[5].top<height) {
      keep.push(...layout.contactCopy.map(r => ({...r,x:r.x+bounds[5].left,y:r.y+bounds[5].top})));
    }
    print.render({pose, view, rect:imageRect(pose,mesh), keep, yaw:renderedYaw, dissolve, cellCss:cell, seal},time);
    const degrees = Math.round(renderedYaw * 180 / Math.PI);
    needle.style.transform = 'rotate(' + degrees + 'deg)';
    const heading = arrival.heading(degrees, idle);
    if (readout.textContent !== heading) readout.textContent = heading;
    frame = nextFrame(renderFrame);
  }
  function renderFrame(time: number) {
    try { draw(time); } catch { stop(); }
  }
  function schedule() {
    if (print && mesh && !frame && !document.hidden) frame = nextFrame(renderFrame);
  }
  function stop() {
    generation++;
    request?.abort();
    mesh = undefined;
    measureLayout = undefined; layout = undefined; lastDock = undefined;
    if (canvas.parentElement === openingPin) root.insertBefore(canvas,opening);
    ending.source(false);
    cancelFrame(frame);
    frame = 0;
    delete root.dataset.resuming;
    root.dataset.stage = 'still';
    root.dataset.source = 'still';
    delete root.dataset.meshProgress;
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
      request = new AbortController();
      const data = await loadMesh(request.signal, (bytes, total) => {
        if (token === generation) root.dataset.meshProgress = String(Math.min(1, bytes / total));
      });
      if (generation !== token) return;
      print.useMesh(data);
      mesh = data.info;
      measureLayout = heroLayout(root,data);
      renderFrame(performance.now());
    } catch {
      if (generation === token) stop();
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
      lastMove = performance.now();
      if (e.pointerType !== 'touch') {
        const samples = e.getCoalescedEvents?.();
        for (const sample of samples?.length ? samples : [e])
          print?.move(sample.clientX,sample.clientY,sample.timeStamp);
      }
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
  window.addEventListener('resize', invalidate, opts);
  document.fonts.addEventListener('loadingdone', invalidate, opts);
  const resize = new ResizeObserver(invalidate);
  resize.observe(root);
  const debugWindow = window as Window & { __stage?: { probe(): unknown } };
  if (new URLSearchParams(location.search).has('debug'))
    debugWindow.__stage = { probe: () => ({...(print?.probe() ?? {ready:false}),
      silhouetteHalf:layout?.half, nameGap:layout?.gap}) };
  void configure();
  return () => {
    delete debugWindow.__stage;
    events.abort();
    resize.disconnect();
    stop();
  };
}
