import { arrival } from '../content';
import { makePrint } from './print';
import { still } from './sources';
import { dockPose, progress } from './scenes';
import { nextFrame, cancelFrame } from './clock';

export function mountStage(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('.print-stage')!;
  const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-scene]'));
  const docks = sections.map(s => s.querySelector<HTMLElement>('[data-dock]')!);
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
    const pose = dockPose(docks,bounds);
    root.style.setProperty('--arrival-progress', String(progress(bounds[0])));
    print.draw(pose,yaw,pointer,wake);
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
