import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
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
const paintedFeatures = sources('src/stage').filter(file =>
  /uEyeSamples|uDiscs|uEyeNormals|iris|pupil|catchlight/i.test(read(file)));
check(paintedFeatures.length === 0, 'Stone eyes in src/stage: ' + (paintedFeatures.join(', ') || 'clear'));
const inputPass = read('src/stage/engine/forward.ts');
const ghostReferences = all.match(/\buGhost\b/g) ?? [];
check(/texture\(gl,\s*gl\.NEAREST\)/.test(inputPass) &&
  /sampler2D\s+uGhost\s*;/.test(inputPass) && /texelFetch\(\s*uGhost\s*,/.test(inputPass) &&
  ghostReferences.length === 3 && /uniform1i\(u\.uGhost,0\)/.test(inputPass) &&
  !/texture\w*\s*\(\s*uGhost\b/.test(all), 'ghost.png uses only unfiltered texelFetch in the opening');
const vendor = 'vendor/scrolltide/';
const gitPaths = args => execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean);
const tracked = gitPaths(['ls-files', '-z']);
const allowed = new Set([vendor + 'README.md', vendor + 'manifest.json']);
const forbiddenVendor = tracked.filter(path => path.startsWith(vendor) && !allowed.has(path));
check(!forbiddenVendor.length, 'Scrolltide tracked-file allowlist' +
  (forbiddenVendor.length ? ' · ' + forbiddenVendor.join(', ') : ''));

const licensedLines = new Set();
for (const file of readdirSync(vendor).filter(name => name.endsWith('.prompt.md'))) {
  for (const line of read(vendor + file).split(/\r?\n/)) {
    if (line.length >= 80) licensedLines.add(line);
  }
}
if (licensedLines.size) {
  const matches = [];
  const modified = new Set(gitPaths(['diff', '--name-only', '-z']));
  function inspect(bytes, path) {
    if (bytes.includes(0)) return;
    const index = bytes.toString('utf8').split(/\r?\n/).findIndex(line => licensedLines.has(line));
    if (index !== -1) matches.push(path + ':' + (index + 1));
  }
  for (const path of tracked.filter(path => !path.startsWith('vendor/'))) {
    if (lstatSync(path, { throwIfNoEntry: false })?.isFile()) inspect(readFileSync(path), path);
    // Also catch a staged copy that has since been edited or deleted in the working tree.
    if (modified.has(path)) inspect(execFileSync('git', ['show', ':' + path], { maxBuffer: 64 * 1024 * 1024 }), path + ' (index)');
  }
  check(!matches.length, 'Local Scrolltide prompt lines in tracked files: ' + (matches.join(', ') || '0'));
}
check(!!range && satisfies('0.187.0', range), 'package.json three ' + range);
const media = sources('public/media').map(path => ({ path, bytes: lstatSync(path).size }));
const totalBytes = media.reduce((sum, file) => sum + file.bytes, 0);
const oversized = media.filter(file => file.bytes > 6_000_000);
check(totalBytes <= 25_000_000, 'public/media total: ' + totalBytes + ' / 25000000 bytes');
check(!oversized.length, 'public/media files over 6000000 bytes: ' +
  (oversized.map(file => file.path + ' (' + file.bytes + ')').join(', ') || '0'));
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
  /export const motionQuery = '[^']*prefers-reduced-motion: no-preference/.test(read('src/stage/query.ts')) &&
  /import \{ motionQuery \} from '\.\/query'/.test(film) && /const motion = matchMedia\(motionQuery\)/.test(film) &&
  /if \(!motion.matches\) return/.test(film) && /webglcontextlost/.test(film) &&
  /await still.load\(\)/.test(film) && !/\.currentTime\s*=(?!=)/.test(all),
  'One accessible stage prints the still with a motion guard and a context-loss fallback');
// A seek must be dominated by a motion guard in its own function. A return
// inside an unrelated branch or callback cannot protect the assignment.
const program = ts.createProgram(files.filter(path => /\.[cm]?[jt]sx?$/.test(path)), {
  allowJs: true, noLib: true, noResolve: true, jsx: ts.JsxEmit.Preserve,
});
const symbols = program.getTypeChecker();
function initializer(node) {
  if (!ts.isIdentifier(node)) return;
  const decl = symbols.getSymbolAtLocation(node)?.valueDeclaration;
  if (decl && ts.isVariableDeclaration(decl) && (decl.parent.flags & ts.NodeFlags.Const)) return decl.initializer;
}
function motionQuery(node) {
  const expression = initializer(node) ?? node;
  if (!ts.isCallExpression(expression) || !['matchMedia','window.matchMedia'].includes(expression.expression.getText())) return;
  const arg = expression.arguments[0];
  if (arg && ts.isStringLiteralLike(arg)) return arg.text.replace(/\s+/g,'');
}
function skipsReducedMotion(node) {
  if (ts.isParenthesizedExpression(node)) return skipsReducedMotion(node.expression);
  const negated = ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken;
  const expression = negated ? node.operand : node;
  const matches = initializer(expression) ?? expression;
  if (!ts.isPropertyAccessExpression(matches) || matches.name.text !== 'matches') return false;
  const query = motionQuery(matches.expression);
  return negated
    ? !!query && query.split(',').every(part => part.split('and').includes('(prefers-reduced-motion:no-preference)'))
    : query === '(prefers-reduced-motion:reduce)';
}
function earlyReturn(statement) {
  if (!ts.isIfStatement(statement) || !skipsReducedMotion(statement.expression)) return false;
  const branch = statement.thenStatement;
  return ts.isReturnStatement(branch) ||
    (ts.isBlock(branch) && branch.statements.length === 1 && ts.isReturnStatement(branch.statements[0]));
}
function guardedSeek(node) {
  let guarded = false;
  for (let child = node; child.parent; child = child.parent) {
    const parent = child.parent;
    if (ts.isFunctionLike(parent)) return guarded;
    if (ts.isBlock(parent)) {
      const index = parent.statements.indexOf(child);
      if (index >= 0 && parent.statements.slice(0, index).some(earlyReturn)) guarded = true;
    }
  }
  return false;
}
const seeks = [];
for (const file of program.getSourceFiles()) {
  function visit(node) {
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
        ts.isPropertyAccessExpression(node.left) && node.left.name.text === 'currentTime') {
      const {line} = file.getLineAndCharacterOfPosition(node.getStart(file));
      seeks.push({site:file.fileName + ':' + (line + 1), guarded:guardedSeek(node)});
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
}
check(seeks.length === 0 || (seeks.length === 1 && seeks[0].guarded),
  'Scroll seek sites: ' + seeks.length + (seeks.length ? ' · ' + seeks.map(s => s.site + (s.guarded ? ' guarded' : ' UNGUARDED')).join(', ') : ' (still)'));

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
    /import\s*\{[^}]*\bWebGLRenderer\b[^}]*\}\s*from 'three'/.test(engine) &&
    /new WebGLRenderer\(\{\s*canvas\b/.test(engine) &&
    !/\.shelf\s*{[^}]*overflow-x:\s*auto/.test(css),
  'Specimens.tsx canvas → Archive.ts WebGLRenderer; index.css legacy shelf removed'
);
