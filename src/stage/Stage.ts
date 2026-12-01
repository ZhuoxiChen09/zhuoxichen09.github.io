import { arrival } from '../content';
import { makePrint } from './print';
import { still } from './sources';
import { measurePins } from './anchors';
import { dockPose, progress, beat } from './scenes';
import { nextFrame, cancelFrame } from './clock';

export function mountStage(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('.print-stage')!;
  const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-scene]'));
  const opening = root.querySelector<HTMLElement>('.opening')!;
  const heroDock = opening.querySelector<HTMLElement>('[data-dock=arrive]')!;
  const docks = sections.map(s => s.querySelector<HTMLElement>('[data-dock]') ?? heroDock);
  const syncPins = measurePins(root);
  const readout = root.querySelector<HTMLElement>('[data-heading]')!;
  const needle = root.querySelector<HTMLElement>('.heading-needle')!;
  const motion = matchMedia('(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)');
  const events = new AbortController();
  const opts = { signal: events.signal };
  let print: ReturnType<typeof makePrint>, generation = 0, frame = 0;
  let last = 0, yaw = 0, velocity = 0, wake = 0, lastMove = -Infinity;
  const pointer = [-1000,-1000];

  function draw(time: number) {
    frame = 0;
    if (!print || document.hidden || !root.getClientRects().length) return;
    const dt = Math.min(.05,(time-last)/1000);
    last = time;
    const idle = time-lastMove > 3400;
    const target = idle ? Math.sin(time/3600)*.48 : pointer[0]/innerWidth*2-1;
    const delta = yaw-target, spring = velocity+4.6*delta, decay = Math.exp(-4.6*dt);
    yaw = target+(delta+spring*dt)*decay;
    velocity = (velocity-4.6*spring*dt)*decay;
    wake *= Math.pow(.5,dt/.55);
    const bounds = sections.map(s => s.getBoundingClientRect());
    const openingRect = opening.getBoundingClientRect();
    const p = progress(openingRect);
    const seam = beat(p,.70,1);
    const docked = bounds[2].top <= innerHeight*.10;
    const dissolve = docked ? 1-beat(innerHeight*.10-bounds[2].top,0,innerHeight*.06) : seam;
    const pose = docked ? dockPose(docks,bounds) : dockPose([heroDock],[openingRect]);
    const shrink = .06*dissolve;
    pose.x += pose.w*shrink/2; pose.y += pose.h*shrink/2;
    pose.w *= 1-shrink; pose.h *= 1-shrink;
    root.dataset.docked = String(docked);
    opening.style.setProperty('--sheet-shade', String(.35*seam));
    const exit = beat(p,.08,.28);
    const turn = yaw*(1-exit);
    root.style.setProperty('--intro-opacity', String(1-exit));
    root.style.setProperty('--intro-hit', exit < .9 ? 'auto' : 'none');
    root.style.setProperty('--name-travel', exit * innerWidth*.15 + 'px');
    root.style.setProperty('--readout-opacity', String(beat(p,.43,.60)*(1-beat(p,.65,.70))));
    syncPins(p,pose,turn);
    print.draw(pose,turn,pointer,wake,dissolve,3.6*(1+3*dissolve));
    const degrees = Math.round(yaw*35);
    needle.style.transform = 'rotate('+degrees+'deg)';
    const heading = arrival.heading(degrees,idle);
    if (readout.textContent!==heading) readout.textContent=heading;
    frame = nextFrame(draw);
  }
  function schedule() { if (print && !frame && !document.hidden) frame=nextFrame(draw); }
  function stop() {
    generation++;
    cancelFrame(frame); frame=0;
    root.dataset.stage='still';
    root.querySelectorAll<HTMLElement>('.proof-pins li').forEach(li => li.style.removeProperty('pointer-events'));
    print?.dispose(); print=undefined;
  }
  async function configure() {
    stop();
    if (!motion.matches) return;
    const token = generation;
    try {
      const source = await still.load();
      if (generation!==token) return;
      print=makePrint(canvas,source);
      if (!print) return;
      root.dataset.stage='on'; schedule();
    } catch { stop(); }
  }
  opening.addEventListener('focusin',e=>{
    if (!print || !(e.target instanceof HTMLElement)) return;
    const rect=opening.getBoundingClientRect();
    const p=progress(rect);
    const proof=!!e.target.closest('#proof');
    if ((proof && (p<.60 || p>.65)) || (!proof && p>.08))
      window.scrollTo(0,scrollY+rect.top+(proof ? .61 : 0)*(rect.height-innerHeight));
  },opts);
  window.addEventListener('pointermove',e=>{
    pointer[0]=e.clientX; pointer[1]=e.clientY; wake=1; lastMove=performance.now();
  },opts);
  canvas.addEventListener('webglcontextlost',e=>{ e.preventDefault(); stop(); },opts);
  canvas.addEventListener('webglcontextrestored',configure,opts);
  motion.addEventListener('change',configure,opts);
  document.addEventListener('visibilitychange',schedule,opts);
  const resize=new ResizeObserver(schedule);
  resize.observe(root);
  void configure();
  return ()=>{ events.abort(); resize.disconnect(); stop(); };
}
