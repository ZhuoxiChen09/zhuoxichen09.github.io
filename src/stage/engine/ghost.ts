const cols = 16, rows = 21;
const dark = [23,82,54,255], light = [31,92,62,255];

// One canvas pixel per source pixel. CSS alone scales the finished blocks.
export function ghostPass(host: HTMLElement) {
  const image = host.querySelector('img')!;
  const surface = document.createElement('canvas');
  surface.width = cols;
  surface.height = rows;
  surface.setAttribute('aria-hidden','true');
  const ctx = surface.getContext('2d')!;
  const frame = ctx.createImageData(cols,rows);
  const tones = new Uint8Array(cols*rows);
  let source: ImageData | undefined;
  let last = -Infinity;

  return {
    draw(now: number) {
      if (now-last<180) return;
      if (!source) {
        if (!image.complete || image.naturalWidth!==cols || image.naturalHeight!==rows) return;
        ctx.drawImage(image,0,0);
        source = ctx.getImageData(0,0,cols,rows);
      }
      last = now;
      const beat = now/1000;
      for (let i=0; i<tones.length; i++) {
        const x = i%cols, y = Math.floor(i/cols);
        const wave = Math.sin(Math.hypot(x-7.5,y-9)*.82-beat*.65);
        const step = Math.sin(x*12.7+y*38.1+Math.floor(beat*.7)*2.7);
        tones[i] = Number(source.data[4*i]/255 + .13*wave + (step>=.985 ? .06 : 0) >= .5);
      }
      // Decide from the complete wave so both members of a pair survive.
      for (let i=0; i<tones.length; i++) {
        const x = i%cols;
        const neighbor = tones[i-cols] || tones[i+cols] ||
          (x>0 && tones[i-1]) || (x<cols-1 && tones[i+1]);
        frame.data.set(tones[i] && neighbor ? light : dark,4*i);
      }
      ctx.putImageData(frame,0,0);
      if (!surface.isConnected) host.append(surface);
    },
    dispose() { surface.remove(); },
  };
}
