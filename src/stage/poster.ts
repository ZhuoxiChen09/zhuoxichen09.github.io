import { camera } from './engine/camera';
import { REST, LIGHT, lightDirection } from './engine/look';
import { makePrint } from './print';
import { loadMesh } from './sources';

function printedEdge(canvas: HTMLCanvasElement) {
  const output = document.createElement('canvas');
  const {width, height} = canvas;
  output.width = width;
  output.height = height;
  const ctx = output.getContext('2d')!;
  ctx.drawImage(canvas, 0, 0);
  const image = ctx.getImageData(0, 0, width, height);
  const alpha = (x: number, y: number) => 4 * (y * width + x) + 3;
  let cut = height - 1, top = height;
  for (let x = 0; x < width; x++) {
    let bottom = height - 1;
    while (bottom >= 0 && !image.data[alpha(x, bottom)]) bottom--;
    if (bottom < 0) continue;
    if (bottom >= 24 && image.data[alpha(x, bottom - 24)]) cut = Math.min(cut, bottom);
    let y = 0;
    while (!image.data[alpha(x, y)]) y++;
    top = Math.min(top, y);
  }
  // The same rank4 screen as the print shader, in canvas row order.
  const bayer = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  for (let y = 0; y < height; y++) {
    const foot = (cut + 1 - y) / ((cut - top + 1) * .06);
    for (let x = 0; x < width; x++) {
      const side = Math.min(x + .5, width - x - .5) / (width * .08);
      const threshold = (bayer[(y % 4) * 4 + x % 4] + .5) / 16;
      if (threshold >= Math.min(Math.max(0, foot) ** .25, side * side)) image.data[alpha(x, y)] = 0;
    }
  }
  ctx.putImageData(image, 0, 0);
  return output;
}

// The packer serves the freshly prepared private mesh to this detached canvas.
export async function printPoster() {
  const data = await loadMesh(new AbortController().signal, () => {});
  const canvas = document.createElement('canvas');
  const print = makePrint(canvas,new ImageData(1,1));
  if (!print) throw new Error('Poster needs WebGL 2');
  try {
    print.useMesh(data);
    while (!print.poll()) await new Promise(requestAnimationFrame);
    const {centerY,height} = data.info.framing, headPx = innerHeight/height;
    const pose = {cx:innerWidth/2,eyeY:innerHeight/2+centerY*headPx,headPx,angle:0,clip:null};
    const rect = {x:0,y:0,w:innerWidth,h:innerHeight};
    print.render({...REST,chestYaw:0,view:camera(innerWidth,innerHeight,pose),pose,rect,keep:[],
      light:lightDirection(LIGHT.azimuth,LIGHT.elevation),cellCss:print.cellCss,dissolve:0,seal:0},0);
    const poster = printedEdge(canvas);
    const webp = poster.toDataURL('image/webp', 1);
    if (webp.startsWith('data:image/webp;base64,')) {
      const bytes = atob(webp.split(',')[1]);
      for (let offset = 12; offset + 8 <= bytes.length;) {
        if (bytes.slice(offset, offset + 4) === 'VP8L') return webp;
        const size = new DataView(Uint8Array.from(bytes.slice(offset + 4, offset + 8),
          ch => ch.charCodeAt(0)).buffer).getUint32(0, true);
        offset += 8 + size + (size % 2);
      }
    }
    return poster.toDataURL('image/png');
  } finally {
    print.dispose();
  }
}
