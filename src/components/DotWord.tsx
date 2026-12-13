import { useEffect, useRef } from 'react';
import { rasterWord } from '../lib/dotfont';
import { nextFrame, cancelFrame } from '../stage/clock';

export default function DotWord({word,letter=false}:{word:string;letter?:boolean}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const host = ref.current!;
    const film = host.closest<HTMLElement>('.film')!;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const events = new AbortController();
    const fine = matchMedia('(hover:hover) and (pointer:fine)');
    let raster:ReturnType<typeof rasterWord>;
    let heat = new Float32Array(0);
    let point:{x:number;y:number} | undefined;
    let active = false, frame = 0, last = 0, moved = 0, signature = '';
    function paint(now:number) {
      frame = 0;
      if (!raster || !ctx) return;
      const decay = Math.pow(.5,Math.max(0,now-last)/550);
      last = now;
      const {dots,cell} = raster;
      const reach = Math.max(26,cell*9);
      const light = dots.map(dot => point ? Math.max(0,1-Math.hypot(dot.x-point.x,dot.y-point.y)/reach) : 0);
      const nearest = light.map((strength,index)=>({strength,index})).filter(p=>p.strength>.48)
        .sort((a,b)=>b.strength-a.strength).slice(0,Math.floor(.06*dots.length));
      const lime = new Set(nearest.map(p=>p.index));
      host.toggleAttribute('data-lit',lime.size>0);
      ctx.clearRect(0,0,canvas.width,canvas.height);
      let cooling = false;
      dots.forEach((dot,i) => {
        const tail = Math.max(0,Math.min(1,(moved+900-now)/160));
        const h = Math.max(light[i],heat[i]*decay*tail);
        const fading = h-light[i]>.015;
        heat[i] = fading ? h : light[i];
        cooling ||= fading;
        const value = heat[i];
        const accent = lime.has(i);
        ctx.fillStyle = accent ? '#d7f264' : '#e9e3d0';
        ctx.globalAlpha = accent ? 1 : .85+.15*value;
        ctx.beginPath();
        ctx.arc(dot.x,dot.y,Math.min(cell*.56,dot.radius*(1+.34*value)),0,2*Math.PI);
        ctx.fill();
      });
      canvas.dataset.cell = String(cell);
      if (active) {
        host.style.removeProperty('background-image');
        if (!canvas.isConnected) host.append(canvas);
      } else {
        // The still layout keeps only a static impression in the DOM.
        host.style.backgroundImage = 'url('+canvas.toDataURL()+')';
        canvas.remove();
      }
      host.dataset.painted = '';
      if (cooling && active) frame = nextFrame(paint);
    }
    function reset() {
      if (events.signal.aborted || document.fonts.status!=='loaded') return;
      const rect = host.getBoundingClientRect(), css = getComputedStyle(host);
      active = film.dataset.stage==='on' && fine.matches;
      const key = [rect.width,rect.height,css.fontSize,devicePixelRatio,active].join('/');
      if (!rect.width || !rect.height || key===signature) return;
      signature = key;
      raster = rasterWord(word,css,rect.width,rect.height,letter);
      if (!raster?.dots.length) return;
      canvas.width = Math.ceil(rect.width*devicePixelRatio);
      canvas.height = Math.ceil(rect.height*devicePixelRatio);
      ctx!.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
      heat = new Float32Array(raster.dots.length);
      cancelFrame(frame);
      point = undefined;
      paint(performance.now());
    }
    function move(e?:PointerEvent) {
      if (!active) return;
      const rect = host.getBoundingClientRect();
      const next = e && e.pointerType!=='touch' && e.clientX>=rect.left && e.clientX<rect.right &&
        e.clientY>=rect.top && e.clientY<rect.bottom ? {x:e.clientX-rect.left,y:e.clientY-rect.top} : undefined;
      if (next?.x===point?.x && next?.y===point?.y) return;
      point = next;
      moved = performance.now();
      if (!frame) frame = nextFrame(paint);
    }
    const opts = {signal:events.signal};
    window.addEventListener('pointermove',move,opts);
    document.documentElement.addEventListener('pointerleave',()=>move(),opts);
    window.addEventListener('scroll',()=>move(),opts);
    fine.addEventListener('change',reset,opts);
    const resize = new ResizeObserver(reset);
    resize.observe(host);
    const mode = new MutationObserver(reset);
    mode.observe(film,{attributes:true,attributeFilter:['data-stage']});
    void document.fonts.ready.then(reset);
    return () => {
      events.abort(); resize.disconnect(); mode.disconnect(); cancelFrame(frame);
      canvas.remove(); delete host.dataset.painted; delete host.dataset.lit;
      host.style.removeProperty('background-image');
    };
  },[word,letter]);
  return <span ref={ref} className={letter ? 'letter-type' : 'name-type'} aria-hidden="true"><span>{word}</span></span>;
}
