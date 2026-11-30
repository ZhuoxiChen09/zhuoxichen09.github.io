import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { satisfies } from 'semver';

const read = (path) => readFileSync(path, 'utf8');
function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? sources(path) : [path];
  });
}
const files = sources('src').filter((p) => /\.(?:ts|tsx|css|js|jsx)$/.test(p));
const all = files.map(read).join('\n');
const css = read('src/index.css'),
  engine = read('src/engine/Archive.ts');
const component = (name) => read('src/components/' + name + '.tsx');
const hero = component('HeroSlot'),
  header = component('Header'),
  stage = component('Specimens');
const frame =
  hero.match(/<motion\.div\b[^>]*\bid="portrait-mount"[^>]*>/g) ?? [];
const range = JSON.parse(read('package.json')).dependencies.three;
function check(ok, message) {
  console.log((ok ? 'PASS ' : 'FAIL ') + message);
  if (!ok) process.exitCode = 1;
}
check(!!range && satisfies('0.187.0', range), 'package.json three ' + range);
const constants = {
  DIVE_AT: '1.15',
  DIVE_LEN: '1.0',
  CLOSE_END: '1.75',
  RING: '3.6',
  PULL: '0.34',
};
const missing = Object.entries(constants).filter(
  ([name, value]) =>
    !new RegExp(
      '\\b' + name + '\\s*=\\s*' + value.replace('.', '\\.') + '\\s*[;,]'
    ).test(engine)
);
check(
  !missing.length && /1\s*-\s*Math\.exp\(\s*-dt\s*\*\s*12\s*\)/.test(engine),
  'src/engine/Archive.ts ' +
    JSON.stringify(constants) +
    '; spring 12; missing ' +
    missing.map((x) => x[0]).join(',')
);
const legacy = all.match(/\bduration\s*:\s*440\b/g) ?? [];
check(!legacy.length, 'src/ duration: 440 matches ' + legacy.length);
check(
  frame.length === 1 &&
    /scale:\s*0\.98\b/.test(frame[0]) &&
    /duration:\s*0\.7\b/.test(frame[0]) &&
    (/#portrait-mount\s*{[^}]*border-radius:\s*36px/.test(css) ||
      /rounded-\[36px\]/.test(frame[0])),
  'HeroSlot.tsx + index.css frame 36px / scale 0.98 / 0.7s'
);
check(
  /<motion\.div\b[^>]*y:\s*15\b[^>]*duration:\s*0\.6\b[^>]*>\s*<p[^>]*>[\s\S]*?<\/p>\s*<h1\b/.test(
    hero
  ),
  'HeroSlot.tsx title y: 15 / 0.6s'
);
const reveals = ['Proof', 'Experience', 'Education', 'Contact'].filter((name) =>
  (component(name).match(/<motion\.\w+[^>]*>/g) ?? []).some(
    (tag) =>
      /whileInView=/.test(tag) &&
      /y:\s*20\b/.test(tag) &&
      /duration:\s*0\.5\b/.test(tag) &&
      /once:\s*true/.test(tag)
  )
);
check(
  reveals.length === 4,
  'src/components/ ' +
    reveals.length +
    ' qualifying section reveals: ' +
    reveals.join(', ')
);
check(
  /scrollY\s*>\s*20\b/.test(header) &&
    /\bfixed\b/.test(header) &&
    /rounded-full/.test(header),
  'Header.tsx scrollY > 20 / fixed / rounded-full'
);
check(
  frame.length === 1 &&
    /\/>$/.test(frame[0]) &&
    !/\bchildren=|dangerouslySetInnerHTML/.test(frame[0]),
  'HeroSlot.tsx self-closing #portrait-mount'
);
const forbidden =
  all.match(
    /(?:from\s*|import\s*\(?\s*)['"][^'"]*\bsound(?:\.[jt]s)?['"]|hero\.mp4|covers\.zip|r2\.dev/g
  ) ?? [];
check(
  !forbidden.length,
  'src/ forbidden sound imports and media URLs: ' + forbidden.length
);
check(
  /<canvas\b[^>]*ref={canvas}/.test(stage) &&
    /import\(['"]\.\.\/engine\/Archive['"]\)/.test(stage) &&
    /new Archive\(\s*canvas\.current/.test(stage) &&
    /new THREE\.WebGLRenderer\(\{\s*canvas\b/.test(engine) &&
    !/\.shelf\s*{[^}]*overflow-x:\s*auto/.test(css),
  'Specimens.tsx canvas → Archive.ts WebGLRenderer; index.css legacy shelf removed'
);
