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
