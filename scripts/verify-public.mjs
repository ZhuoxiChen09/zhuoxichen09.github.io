// Guard deploy artifacts and the public repository against private media.
//
// Usage: node scripts/verify-public.mjs [dist] [dist-holding] ...
// It fails if a folder contains:
//  - a byte-for-byte copy of any file in materials/, except materials/kling/. Kling
//    clips are published on purpose; vite.config.ts stages only named ones.
//  - any raw 3D or scan format. The bust ships as public/media/bust.bin and bust.json
//    (P7), never as a mesh file.
// Run it after every build that may have seen materials/ (pages.yml and npm run verify).
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { basename, extname, join, relative, resolve } from 'node:path';

const RAW = new Set(['.glb', '.gltf', '.obj', '.mtl', '.ply', '.fbx', '.dae', '.usdz', '.stl', '.las', '.laz', '.e57', '.pts', '.xyz', '.blend', '.heic', '.dng']);
const PUBLISHED = 'materials/kling/';
// SHA-256 of the removed stills, turn strip, review captures and old share image.
const PRIVATE_PHOTOS = new Set([
  '7d13acb2df6f7fd81b0b0f970ea7c36d4d57b18e1fe31bfbed39fc5aa7ed87e8',
  'e5d7d25af66878dfaf5ae046be63a22d244c2287da94c31517ca710bc2e6c228',
  '7acf389c675e185a4291eb83c0fc1275747451d0747cec7c313ed4260e4c59a9',
  '8470f9d7215a6931b7d81efad22b19a522085194fd8495d4821cd3c209d96157',
  'bf57860699b8a47adb919a7c0a74fc15adf9cabb58bc6cd63f61a17f83b53266',
  'd31867d62ef9b37d01d499bacd6e941a48a3749a5e4de43a131cfa519a1ed517',
  'd6d377a7a61cb79bd812c0fab1169841742fc8f9cd69bb85fa1485775b9f956f',
  'a2ca86ec7f6f5f6de1edaaf6e7b7460606c2f8c210cb46504c71fb6d947a645a',
  '2c08d1de615fd8de7c365464933be5965d3742ba80537b26cae0c6261a00c0d9',
]);
const retiredName = /^(?:portrait-(?:still|front|turn|tall|wide|macro)|share-home|phone-still|desktop-pointer)\./i;

const files = root => {
  const out = [];
  const walk = directory => {
    for (const entry of readdirSync(directory)) {
      const path = join(directory, entry);
      const stat = lstatSync(path);
      if (stat.isDirectory()) walk(path);
      else if (stat.isFile() && stat.size > 0) out.push(path);
    }
  };
  if (existsSync(root)) walk(root);
  return out;
};
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const posix = path => path.split('\\').join('/');

const raw = new Map();
for (const path of files('materials')) {
  const name = posix(path);
  if (name.startsWith(PUBLISHED) || name === 'materials/README.md') continue;
  raw.set(hash(path), name);
}

const requested = process.argv.slice(2);
const deployRoots = new Set((requested.length ? requested : ['dist']).map(root => resolve(root)));
const roots = new Set([...deployRoots, ...['public', 'holding', 'docs', 'dist', 'dist-holding']
  .filter(existsSync).map(root => resolve(root))]);
const problems = [];
let checked = 0;
for (const root of roots) {
  if (!existsSync(root)) { problems.push(root + ': folder not found (build first)'); continue; }
  for (const path of files(root)) {
    checked++;
    const name = posix(relative('.', path));
    const digest = hash(path);
    if (PRIVATE_PHOTOS.has(digest)) problems.push(name + ': matches a removed private photo (SHA-256)');
    if (!deployRoots.has(root)) continue;
    if (RAW.has(extname(path).toLowerCase())) problems.push(name + ': raw 3D/scan/photo format must not be deployed');
    const match = raw.get(digest);
    if (match) problems.push(name + ': identical to private ' + match);
  }
}

const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0');
for (const path of tracked) {
  if (retiredName.test(basename(path))) problems.push(path + ': retired photo filename is tracked');
}

const ghostPath = 'public/media/ghost.png';
const ghost = existsSync(ghostPath) ? readFileSync(ghostPath) : Buffer.alloc(0);
if (ghost.length < 33 || ghost.toString('hex', 0, 8) !== '89504e470d0a1a0a' ||
    ghost.readUInt32BE(8) !== 13 || ghost.toString('latin1', 12, 16) !== 'IHDR' ||
    ghost.readUInt32BE(16) !== 16 || ghost.readUInt32BE(20) !== 21) {
  problems.push(ghostPath + ': expected a 16x21 PNG');
}

if (problems.length) {
  console.error('FAIL verify-public: raw material would be published');
  for (const problem of problems) console.error('  ' + problem);
  process.exit(1);
}
console.log(`PASS verify-public: scanned ${checked} files, checked deploy roots against ${raw.size} private materials, verified tracked names and 16x21 ghost`);
