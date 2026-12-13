export function clickRings() {
  const active: {x:number; y:number; start:number; distance:number}[] = [];
  const uniforms = new Float32Array(9);
  let serial = 0;
  return {
    start(x: number, y: number, width: number, height: number, now: number) {
      if (active.length === 3) active.shift();
      active.push({x,y,start:now,distance:Math.hypot(Math.max(x,width-x),Math.max(y,height-y))});
      serial++;
    },
    frame(now: number) {
      while (active.length && now-active[0].start >= 900) active.shift();
      for (const [i,ring] of active.entries()) {
        const t = Math.max(0,(now-ring.start)/900);
        uniforms.set([ring.x,ring.y,ring.distance*(1-(1-t)**2)],i*3);
      }
      return {uniforms,count:active.length};
    },
    reset() { active.length = 0; },
    get serial() { return serial; },
  };
}

export function scanBand() {
  let start = -Infinity, duration = 1200, serial = 0, reason = '';
  return {
    start(now: number, length: number, trigger: 'intro'|'idle'|'role'|'replay') {
      start = now; duration = length; reason = trigger; serial++;
    },
    introducing(now: number) { return reason==='intro' && now>=start && now-start<duration; },
    frame(now: number, top: number, bottom: number) {
      const progress = (now-start)/duration;
      return {active:progress>=0 && progress<1, row:top+(bottom-top)*Math.min(1,Math.max(0,progress)),
        duration, serial, reason};
    },
    reset() { start = -Infinity; },
  };
}
