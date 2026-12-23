import { landmarks, type BustInfo } from './deform';

export const portrait = '/media/bust-fallback.webp';

export interface PrintSource {
  load(): Promise<HTMLImageElement | HTMLVideoElement | HTMLCanvasElement>;
}

export const still: PrintSource = {
  async load() {
    const image = new Image();
    // Reuse the size that the first screen already chose.
    image.src = document.querySelector<HTMLImageElement>('#portrait-mount picture img')?.currentSrc || portrait;
    await image.decode();
    return image;
  },
};


export async function loadMesh(signal: AbortSignal, progress: (received: number, total: number) => void) {
  const meta = await fetch('/media/bust.json', {signal});
  if (!meta.ok) throw new Error('Bust manifest unavailable');
  const info: BustInfo = await meta.json();
  const vector = (v: number[]) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  if (!landmarks.every(k => vector(info.anchors[k].p) && vector(info.anchors[k].n)) ||
      !vector(info.bounds.min) || !vector(info.bounds.max) ||
      !(info.nod?.length === 2 && info.nod.every(Number.isFinite)) || !Number.isFinite(info.eye) ||
      !Number.isFinite(info.crown) || !Number.isFinite(info.bottom) || !(info.crown > info.bottom) ||
      !Number.isFinite(info.framing.centerY) || !(info.framing.height > 0) ||
      !(info.yaw[0] < 0 && info.yaw[1] > 0) || !(info.bytes > 0 && info.bytes <= 1_800_000))
    throw new Error('Invalid bust manifest');
  const response = await fetch('/media/bust.bin', {signal});
  if (!response.ok || !response.body) throw new Error('Bust data unavailable');
  let received = 0;
  const stream = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      received += chunk.byteLength;
      progress(received, Number(response.headers.get('Content-Length')) || info.bytes);
      controller.enqueue(chunk);
    },
  }));
  const file = await new Response(stream).arrayBuffer();
  const magic = new Uint8Array(file, 0, 2);
  const buffer = magic[0] === 0x1f && magic[1] === 0x8b
    ? await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : file;
  const header = new DataView(buffer);
  const vertices = header.getUint32(4, true), indices = header.getUint32(8, true);
  if (header.getUint32(0) !== 0x50374231 || !vertices || !indices || indices % 3 ||
      buffer.byteLength !== 16 + 12 * vertices + 4 * indices) throw new Error('Invalid packed bust');
  const elements = new Uint32Array(buffer, 16 + 12 * vertices);
  if (elements.some(i => i >= vertices)) throw new Error('Invalid bust index');
  return {info, points: new Uint8Array(buffer, 16, vertices * 12), elements};
}

export type MeshData = Awaited<ReturnType<typeof loadMesh>>;

// The scan serves the lens, Measure and subsequent stage mounts in this visit.
let resident:Promise<MeshData> | undefined;
export function residentMesh(progress:(received:number,total:number)=>void) {
  return resident ??= loadMesh(new AbortController().signal,progress).catch(error=>{
    resident=undefined;
    throw error;
  });
}
