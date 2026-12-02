// Guard: nothing raw from materials/ may reach a deploy folder.
//
// Usage: node scripts/verify-public.mjs [dist] [dist-holding] ...
// It fails if a folder contains:
//  - a byte-for-byte copy of any file in materials/, except materials/kling/. Kling
//    clips are published on purpose; vite.config.ts stages only named ones.
//  - any raw 3D or scan format. The bust ships as public/media/bust.bin and bust.json
//    (P7), never as a mesh file.
// Run it after every build that may have seen materials/ (pages.yml and npm run verify).
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const RAW = new Set(['.glb', '.gltf', '.obj', '.mtl', '.ply', '.fbx', '.dae', '.usdz', '.stl', '.las', '.laz', '.e57', '.pts', '.xyz', '.blend', '.heic', '.dng']);
const PUBLISHED = 'materials/kling/';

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

const roots = process.argv.slice(2).length ? process.argv.slice(2) : ['dist'];
const problems = [];
let checked = 0;
for (const root of roots) {
  if (!existsSync(root)) { problems.push(root + ': folder not found (build first)'); continue; }
  for (const path of files(root)) {
    checked++;
    const name = posix(relative('.', path));
    if (RAW.has(extname(path).toLowerCase())) problems.push(name + ': raw 3D/scan/photo format must not be deployed');
    const match = raw.get(hash(path));
    if (match) problems.push(name + ': identical to private ' + match);
  }
}

if (problems.length) {
  console.error('FAIL verify-public: raw material would be published');
  for (const problem of problems) console.error('  ' + problem);
  process.exit(1);
}
console.log(`PASS verify-public: ${checked} deploy file(s) checked against ${raw.size} private file(s) in materials/`);
