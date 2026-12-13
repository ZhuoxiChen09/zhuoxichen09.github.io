import { arrival, forwardPass } from '../content';
import { selectedModel, type Model } from './model';
import { enteredInMotion, motionQuery } from './query';

const key = 'forward-pass';
const skipFadeMs = 65;
let mounted = false;

function atTop() {
  return !location.hash && scrollY === 0 && !document.hidden && matchMedia(motionQuery).matches;
}

function beatAt(t: number) {
  if (t < .30) return 'input';
  if (t < .80) return 'rush';
  if (t < 1.50) return 'conv';
  if (t < 1.85) return 'flatten';
  return 'output';
}

function label(t: number) {
  if (t < .80) return forwardPass.input;
  if (t < 1.50) return forwardPass.conv(t < 1 ? 1 : t < 1.2 ? 2 : 3);
  if (t < 1.85) return forwardPass.flatten;
  return forwardPass.output(t < 2.25 ? 'character' : 'specimen');
}

export function passTimeline(button: HTMLButtonElement, query: URLSearchParams, resuming: boolean) {
  const debug = query.has('debug') ? query.get('pass') : null;
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const touchOnly = matchMedia('(pointer:coarse) and (not (any-pointer:fine))');
  let automatic = enteredInMotion && !touchOnly.matches && !mounted && !resuming && atTop() && navigation?.type !== 'back_forward' &&
    !!navigation && new URL(navigation.name).pathname === '/';
  mounted = true;
  try { automatic &&= debug !== null || sessionStorage.getItem(key) === null; }
  catch { automatic = false; }
  let manual = false, active = false, skipped = false;
  const cartoon = new Image();
  let decoded = false, failed = false;
  let began = 0, time = 0, skipAt = 0, lastTick = 0;
  let model: Model = selectedModel();
  let frozen = debug && Number.isFinite(+debug) ? Math.max(0,+debug) : undefined;
  const duration = () => model === 'character' ? 2.25 : 2.60;

  function finish() {
    if (active) {
      button.textContent = arrival.replay;
      button.setAttribute('aria-label',arrival.replayLabel);
    }
    active = automatic = manual = false;
  }

  function skip() {
    if (!active) { automatic = manual = false; return; }
    if (!skipped) { skipped = true; skipAt = performance.now(); }
  }

  return {
    skip,
    cancel() { skip(); finish(); },
    replay() {
      if (active) { skip(); return; }
      if (touchOnly.matches || document.hidden || !matchMedia(motionQuery).matches) return;
      frozen = undefined;
      manual = true;
    },
    get active() { return active; },
    get frozenRest() { return !active && !skipped && frozen!==undefined && time===duration(); },
    get waiting() { return !active && (automatic || manual); },
    eligible() {
      if (automatic && (!atTop() || touchOnly.matches || performance.now() > 3000)) automatic = false;
      return automatic || manual;
    },
    // Only ask for the map after the selected model and programs are ready.
    // On Character visits the prerender already loaded this exact image.
    poster() {
      if (!cartoon.src) {
        cartoon.src = '/media/character/poster-540.webp';
        void cartoon.decode().then(()=>{ decoded = true; },()=>{ failed = true; });
      }
      if (failed) finish();
      return decoded ? cartoon : undefined;
    },
    begin() {
      model = selectedModel();
      time = 0;
      skipped = false;
      lastTick = began = performance.now();
      active = true;
      try { sessionStorage.setItem(key,'seen'); } catch { /* Replay also works without storage. */ }
      button.textContent = forwardPass.skip;
      button.setAttribute('aria-label',forwardPass.skipLabel);
    },
    // Measure from navigation's monotonic clock even if the renderer misses frames.
    tick() {
      if (!active) return;
      const now = performance.now();
      if (!skipped) time = Math.min(duration(),frozen ?? (now-began)/1000);
      // A partial print costs another full composite before rest. If the
      // current cadence can't fit both in the dissolve, submit rest now.
      const canFade = 2*(now-lastTick) <= skipFadeMs;
      lastTick = now;
      const fade = skipped && canFade ? Math.max(0,1-(now-skipAt)/skipFadeMs) : 0;
      const done = skipped ? fade === 0 : time >= duration();
      const output = !skipped && !done && time>=1.85;
      const share = model==='character' ? 1 : output ? Math.min(1,(2.60-time)/.35) : 0;
      const flight = !skipped && !done && (!output || share>=.5);
      const frame = {time,model,manual,skipped,fade,done,output,share,flight,
        heading:done ? undefined : label(time)};
      if (done) finish();
      return frame;
    },
    snapshot: () => ({time,beat:active ? beatAt(time) : 'rest',skipped,done:!active}),
    seek(seconds: number) { frozen = Math.max(0,seconds); },
  };
}
