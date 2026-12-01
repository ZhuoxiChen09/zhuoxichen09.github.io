import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { satisfies } from 'semver';
import ts from 'typescript';

const read = (path) => readFileSync(path, 'utf8');
function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? sources(path) : [path];
  });
}
const files = sources('src');
const all = files.map(read).join('\n');
const css = read('src/index.css'),
  engine = read('src/engine/Archive.ts');
const component = (name) => read('src/components/' + name + '.tsx');
const hero = component('HeroSlot'),
  header = component('Header'),
  stage = component('Specimens');
const router = read('src/router.tsx');
const film = read('src/stage/Stage.ts');
const manifest = read('package.json');
const range = JSON.parse(manifest).dependencies.three;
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
const registry = router.match(/const scenes\s*=\s*\[([^\]]+)\]/)?.[1] ?? '';
const ids = Array.from(registry.matchAll(/\bid:\s*'([^']+)'/g), (m) => m[1]);
check(ids.join(',') === 'arrive,measure,shelf,roles,study,letter' && /scenes\.map\(/.test(router),
  'Landing renders six ordered scenes from the registry');

const glyphs = [];
for (const path of sources('src/components').filter(path => path.endsWith('.tsx'))) {
  const tree = ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true);
  function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isImportEqualsDeclaration(node)) return;
    if (ts.isJsxText(node) || ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node) || ts.isRegularExpressionLiteral(node)) {
      if (/[←→↗↓]/u.test(node.getText(tree))) {
        const {line} = tree.getLineAndCharacterOfPosition(node.getStart(tree));
        glyphs.push(path + ':' + (line + 1));
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
}
check(!glyphs.length, 'Component arrow glyphs outside content.ts: ' + (glyphs.join(', ') || '0'));

const tree = ts.createSourceFile('HeroSlot.tsx', hero, ts.ScriptTarget.Latest, true);
function contains(node, matches) {
  return matches(node) || !!ts.forEachChild(node, (child) => contains(child, matches) || undefined);
}
check(contains(tree, (node) => ts.isJsxElement(node) &&
  /\bid="portrait-mount"/.test(node.openingElement.getText()) &&
  contains(node, (child) => (ts.isJsxSelfClosingElement(child) || ts.isJsxOpeningElement(child)) &&
    child.tagName.getText() === 'video' && /\bdata-film="arrive"/.test(child.attributes.getText()))),
  'Arrival video belongs to #portrait-mount');

// P1 uses the still texture. The clip hooks stay inert until the identity phase.
check(/<canvas className="print-stage" aria-hidden="true"/.test(router) &&
  /prefers-reduced-motion: no-preference/.test(film) &&
  /if \(!motion.matches\) return/.test(film) && /webglcontextlost/.test(film) &&
  /await still.load\(\)/.test(film) && !/\.currentTime\s*=(?!=)/.test(all),
  'One accessible stage prints the still with a motion guard and a context-loss fallback');
check(!/gsap|lenis/i.test(all + manifest), 'src/ and package.json animation dependency boundary');
check(
  /scrollY\s*>\s*20\b/.test(header) &&
    /\bfixed\b/.test(header) &&
    /rounded-full/.test(header),
  'Header.tsx scrollY > 20 / fixed / rounded-full'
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
