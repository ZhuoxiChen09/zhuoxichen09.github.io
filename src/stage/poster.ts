import { camera } from './engine/camera';
import { REST, LIGHT, lightDirection } from './engine/look';
import { makePrint } from './print';
import { loadMesh } from './sources';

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
    const webp = canvas.toDataURL('image/webp', 1);
    if (webp.startsWith('data:image/webp;base64,')) {
      const bytes = atob(webp.split(',')[1]);
      for (let offset = 12; offset + 8 <= bytes.length;) {
        if (bytes.slice(offset, offset + 4) === 'VP8L') return webp;
        const size = new DataView(Uint8Array.from(bytes.slice(offset + 4, offset + 8),
          ch => ch.charCodeAt(0)).buffer).getUint32(0, true);
        offset += 8 + size + (size % 2);
      }
    }
    return canvas.toDataURL('image/png');
  } finally {
    print.dispose();
  }
}
