// Run after scripts/scan/prepare.py to produce the delivery mesh and posters.
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import { chromium } from 'playwright';

const input = 'materials/scan/';
const output = 'public/media/';
const ply = await readFile(input + 'head-clean.ply');
const end = ply.indexOf('end_header\n');
const header = ply.toString('ascii', 0, end);
const count = Number(header.match(/element vertex (\d+)/)?.[1]);
const triangles = Number(header.match(/element face (\d+)/)?.[1]);
const start = end + 'end_header\n'.length;
const faces = start + count * 27;
if (!count || triangles < 120000 || triangles > 180000 || faces + 13 * triangles !== ply.length)
  throw new Error('Unexpected prepared PLY layout or triangle count');

const min = [Infinity, Infinity, Infinity], max = min.map(() => -Infinity);
for (let i = 0; i < count; i++) {
  for (let k = 0; k < 3; k++) {
    const v = ply.readFloatLE(start + 27 * i + 4 * k);
    min[k] = Math.min(min[k], v);
    max[k] = Math.max(max[k], v);
  }
}
const extent = max.map((v, k) => v - min[k]);
function coordinate(i, k) {
  return (ply.readFloatLE(start + i * 27 + 4 * k) - min[k]) / extent[k];
}
function octNormal(at) {
  let x = ply.readFloatLE(at), y = ply.readFloatLE(at + 4);
  const z = ply.readFloatLE(at + 8);
  const length = Math.abs(x) + Math.abs(y) + Math.abs(z);
  x /= length;
  y /= length;
  return z < 0 ? [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)] : [x, y];
}
// Spread ten bits over thirty to interleave the axes of each triangle centroid.
function spread(v) {
  v = (v | v << 16) & 0x030000ff;
  v = (v | v << 8) & 0x0300f00f;
  v = (v | v << 4) & 0x030c30c3;
  return (v | v << 2) & 0x09249249;
}
const keys = new Uint32Array(triangles);
const index = (face, corner) => ply.readUInt32LE(faces + 13 * face + 1 + 4 * corner);
for (let f = 0; f < triangles; f++) {
  for (let k = 0; k < 3; k++) {
    const sum = coordinate(index(f, 0), k) + coordinate(index(f, 1), k) + coordinate(index(f, 2), k);
    keys[f] |= spread(Math.round(sum * 1023 / 3)) << k;
  }
}
const order = Uint32Array.from(keys, (_, i) => i).sort((a, b) => keys[a] - keys[b]);
// P7B1 header, interleaved 12-byte vertices, then little-endian u32 indices.
// Number vertices on first reference for locality in both gzip and the GPU cache.
const packed = Buffer.alloc(16 + count * 12 + triangles * 12);
packed.write('P7B1');
packed.writeUInt32LE(count, 4);
packed.writeUInt32LE(triangles * 3, 8);
const remap = new Int32Array(count).fill(-1);
let used = 0, cursor = 16 + 12 * count;
for (const face of order) {
  for (let corner = 0; corner < 3; corner++) {
    const i = index(face, corner);
    if (remap[i] === -1) {
      remap[i] = used++;
      const to = 16 + remap[i] * 12, from = start + 27 * i;
      for (let k = 0; k < 3; k++) packed.writeUInt16LE(Math.round(coordinate(i, k) * 65535), to + 2 * k);
      octNormal(from + 12).forEach((v, k) => packed.writeInt16LE(Math.round(v * 32767), to + 6 + 2 * k));
      ply.copy(packed, to + 10, from + 24, from + 26);
    }
    packed.writeUInt32LE(remap[i], cursor);
    cursor += 4;
  }
}
if (used !== count) throw new Error('Prepared mesh contains unreferenced vertices');
const bin = gzipSync(packed, { level: 9 });
if (bin.length > 1_800_000) throw new Error('Bust exceeds 1.8 MB');
const { anchors, framing } = JSON.parse(await readFile(input + 'anchors.json', 'utf8'));
const manifest = { bounds: { min, max }, anchors, framing, yaw: [-.5, .5], bytes: bin.length };

// Use the stage's actual print program for the static, transparent poster.
const bundle = await build({ configFile: false, logLevel: 'silent', build: {
  lib: { entry: 'src/stage/poster.ts', formats: ['es'] }, write: false, minify: false,
} });
const moduleURL = 'data:text/javascript;base64,' + Buffer.from(bundle[0].output[0].code).toString('base64');
const measurements = JSON.parse(await readFile(output + 'bust.json', 'utf8'));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 540, height: 700 } });
  await page.route('http://poster.local/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/media/bust.bin') return route.fulfill({body:bin,contentType:'application/octet-stream'});
    if (path === '/media/bust.json') return route.fulfill({json:{...measurements,...manifest}});
    return route.fulfill({body:'<!doctype html><title>Bust poster</title>',contentType:'text/html'});
  });
  await page.goto('http://poster.local/');
  // The holding page uses the approved 540px master. Poster-only runs add
  // native prints for the landing without writing that master or the mesh.
  const widths = process.argv.includes('--poster-only') ? [340,680,1020] : [540,340,680,1020];
  for (const width of widths) {
    await page.setViewportSize({width,height:Math.round(width*700/540)});
    const webp = await page.evaluate(async url => (await import(url)).printPoster(), moduleURL);
    if (!webp.startsWith('data:image/webp;base64,')) throw new Error('WebP encoding failed');
    const filename = width===540 ? 'bust-fallback.webp' : `bust-fallback-${width}.webp`;
    await writeFile(output + filename, Buffer.from(webp.split(',')[1], 'base64'));
  }
} finally {
  await browser.close();
}
if (!process.argv.includes('--poster-only')) {
  await writeFile(output + 'bust.bin', bin);
  await writeFile(output + 'bust.json', JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Packed ${used} vertices, ${triangles} triangles into ${bin.length} bytes`);
}
