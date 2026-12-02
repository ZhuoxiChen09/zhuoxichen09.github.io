import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

const manifest = new URL('../public/media/bust.json', import.meta.url);
const info = JSON.parse(await readFile(manifest, 'utf8'));
const file = await readFile(new URL('bust.bin', manifest));
const packed = file[0] === 0x1f && file[1] === 0x8b ? gunzipSync(file) : file;
const count = packed.readUInt32LE(4);
const indices = packed.readUInt32LE(8);
if (packed.toString('ascii', 0, 4) !== 'P7B1' || !count || !indices || indices % 3 ||
    packed.length !== 16 + count * 12 + indices * 4) throw new Error('Invalid delivery mesh');

const { min, max } = info.bounds;
function coordinate(vertex, axis) {
  return min[axis] + packed.readUInt16LE(16 + vertex * 12 + axis * 2) * (max[axis] - min[axis]) / 65535;
}

let crown = -Infinity, bottom = Infinity, chin = Infinity;
let halfWidth = 0, headHalfWidth = 0, headHalfWidthAtEye = 0, neckZ = 0, neckCount = 0;
for (let i = 0; i < count; i++) {
  const x = Math.abs(coordinate(i, 0)), y = coordinate(i, 1), z = coordinate(i, 2);
  crown = Math.max(crown, y);
  bottom = Math.min(bottom, y);
  halfWidth = Math.max(halfWidth, x);
  if (x < .02 && z < 0 && y > -.6) chin = Math.min(chin, y);
  if (Math.abs(y) < .15) headHalfWidthAtEye = Math.max(headHalfWidthAtEye, x);
  if (Math.abs(y + .45) < .01) { neckZ += z; neckCount++; }
}
for (let i = 0; i < count; i++) {
  if (coordinate(i, 1) > chin) headHalfWidth = Math.max(headHalfWidth, Math.abs(coordinate(i, 0)));
}
if (!Number.isFinite(chin) || !neckCount || !headHalfWidthAtEye) throw new Error('Missing face measurements');
const measured = { crown, chin, bottom, eye: 0, halfWidth, headHalfWidth, headHalfWidthAtEye,
  nod: [-.45, neckZ / neckCount], yaw: [-1.25, 1.25] };

if (process.argv.includes('--check')) {
  for (const [key, expected] of Object.entries(measured)) {
    const actual = info[key];
    const close = (a, b) => Number.isFinite(a) && Math.abs(a - b) <= .0001;
    const valid = Array.isArray(expected)
      ? Array.isArray(actual) && actual.length === expected.length && expected.every((n, i) => close(actual[i], n))
      : close(actual, expected);
    if (!valid) throw new Error(key + ' in bust.json differs from the measured value ' + JSON.stringify(expected));
  }
  console.log('Verified bust framing against ' + count + ' delivery vertices.');
} else {
  await writeFile(manifest, JSON.stringify({ ...info, ...measured }, null, 2) + '\n');
}
