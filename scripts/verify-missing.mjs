import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync('src/content.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { ui, glyph, specimens, origin } = await import('data:text/javascript,' + encodeURIComponent(source));
const desktop = { width: 1440, height: 900 };
const laptop = { width: 1024, height: 768 };
const phone = { width: 390, height: 844 };
const read = file => readFileSync(join('dist', file), 'utf8');
const fallback = read('404.html');
assert.ok(!existsSync('dist/404/index.html'), 'a directory index would make /404/ a 200');
assert.doesNotMatch(read('sitemap.xml'), /\/404\b/);
assert.doesNotMatch(fallback, /class="landing"|rel="canonical"|property="og:url"|\/media\//);
// No résumé is published. /cv only forwards earlier links, so it is not indexed.
assert.ok(read('cv/index.html').includes('noindex') && read('cv/index.html').includes('url=/#experience'), '/cv');
assert.doesNotMatch(read('sitemap.xml'), /\/cv\b|signalor|allen/);
for (const path of ['/', ...specimens.map(s => '/work/' + s.slug)]) {
  const html = read(join(path, 'index.html'));
  assert.ok(html.includes('rel="canonical" href="' + origin + path + '"'), path + ' canonical');
  assert.ok(html.includes('<h1') && !html.includes('noindex'), path + ' prerender');
  assert.ok(read('sitemap.xml').includes('<loc>' + origin + path + '</loc>'), path + ' sitemap');
}

// Only real files and directory indexes succeed. Unknown paths keep their
// address and receive the same 404 response body, including nested URLs.
const files = new Map();
for (const entry of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  files.set(file.slice('dist'.length).replaceAll('\\', '/'), file);
}
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const file = files.get(path) ?? files.get(path.replace(/\/$/, '') + '/index.html');
  res.writeHead(file ? 200 : 404, {
    'Content-Type': file ? types[extname(file)] ?? 'application/octet-stream' : types['.html'],
  });
  res.end(file ? readFileSync(file) : fallback);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
let browser;

// Observe the actual arcs before the canvas is attached. Only count page
// callbacks, leaving the first-paint observer out of the idle measurement.
function instrument() {
  const raf = requestAnimationFrame.bind(window);
  const log = window.printLog = { frames: 0, dots: [], webgl: 0, headings: [] };
  window.requestAnimationFrame = callback => raf(time => { log.frames++; callback(time); });
  function firstPaint() {
    if (document.readyState !== 'loading') {
      const heading = document.querySelector('main h1')?.textContent ?? '';
      if (log.headings.at(-1) !== heading) log.headings.push(heading);
    }
    if (!document.querySelector('.missing-code[data-painted]')) raf(firstPaint);
  }
  raf(firstPaint);
  const canvas = HTMLCanvasElement.prototype, context = canvas.getContext;
  canvas.getContext = function (type, ...args) {
    if (type.includes('webgl')) log.webgl++;
    return context.call(this, type, ...args);
  };
  const proto = CanvasRenderingContext2D.prototype;
  const clear = proto.clearRect, arc = proto.arc;
  proto.clearRect = function (...args) {
    if (this.canvas.dataset.cell) {
      log.dots = [];
      log.last = performance.now();
    }
    return clear.apply(this, args);
  };
  proto.arc = function (x, y, ...args) {
    if (this.canvas.dataset.cell) log.dots.push([x, y, this.fillStyle]);
    return arc.call(this, x, y, ...args);
  };
  window.addEventListener('pointerout', event => {
    if (!event.relatedTarget) log.left = performance.now();
  }, true);
}

async function visit(path, options, check) {
  const page = await browser.newPage(options);
  const js = options.javaScriptEnabled !== false;
  const url = base + path;
  const errors = [], media = [];
  page.on('request', r => { if (new URL(r.url()).pathname.startsWith('/media/')) media.push(r.url()); });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => {
    if (msg.type() !== 'error') return;
    if (msg.location().url === url && /^Failed to load resource:.*404/.test(msg.text())) return;
    errors.push(msg.text());
  });
  if (js) {
    await page.addInitScript(instrument);
    // Keep the lazy case route pending across paints to expose a blank fallback.
    if (path.startsWith('/work/')) await page.route('**/assets/CasePage-*.js', async route => {
      await page.waitForTimeout(350);
      await route.continue();
    });
  }
  const response = await page.goto(url);
  assert.equal(response.status(), 404, path);
  assert.equal(await response.text(), fallback, path + ' body');
  await page.evaluate(() => document.fonts.ready);
  if (js) {
    await page.locator('.missing-code[data-painted]').waitFor();
    await page.waitForFunction(() => window.printLog.headings.length);
    assert.deepEqual(await page.evaluate(() => printLog.headings), [ui.missing], path + ' first paint');
  }
  assert.equal(page.url(), url);
  assert.equal(await page.title(), ui.missingTitle);
  assert.equal(await page.locator('meta[name=description]').getAttribute('content'), ui.missingBody);
  assert.equal(await page.locator('meta[name=robots][content=noindex]').count(), 1, path + ' noindex');
  assert.equal(await page.locator('link[rel=canonical],meta[property="og:url"],link[as=image],.landing').count(), 0);
  const link = page.locator('.missing a');
  assert.equal(await link.getAttribute('href'), '/#specimens');
  assert.equal(await link.innerText(), ui.viewWork + ' ' + glyph.forward);
  assert.equal(await page.locator('main h1').innerText(), ui.missing);
  assert.equal(await page.locator('.missing h1 + p').innerText(), ui.missingBody);
  assert.equal(await page.locator('.missing-code > span').textContent(), ui.code404);
  if (check) await check(page, options);
  if (js) assert.equal(await page.evaluate(() => printLog.webgl), 0);
  assert.deepEqual(media, [], path + ' media');
  assert.deepEqual(errors, [], path + ' errors');
  await page.close();
  console.log('PASS missing', path, options.viewport.width, js ? 'scripted' : 'no JS');
}

function layout() {
  const el = s => document.querySelector(s);
  const ground = el('.missing'), heading = el('main h1'), link = el('.missing a');
  const plain = el('.missing-code > span'), body = el('.missing h1 + p');
  const paper = 'rgb(233, 227, 208)', green = 'rgb(23, 82, 54)', lime = 'rgb(215, 242, 100)';
  const visible = node => node.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const boxes = [plain, heading, body, link].map(node => node.getBoundingClientRect());
  const bg = getComputedStyle(ground).backgroundColor;
  function luminance(color) {
    const channels = color.match(/\d+/g).map(n => Number(n)/255)
      .map(n => n <= .04045 ? n/12.92 : ((n+.055)/1.055)**2.4);
    return .2126*channels[0] + .7152*channels[1] + .0722*channels[2];
  }
  const rect = ground.getBoundingClientRect();
  const accents = [...document.querySelectorAll('body *')].filter(node => {
    const r = node.getBoundingClientRect(), css = getComputedStyle(node);
    return visible(node) && r.width && r.height && r.right > 0 && r.left < innerWidth &&
      r.bottom > 0 && r.top < innerHeight && (css.backgroundColor === lime ||
        (css.color === lime && [...node.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())));
  }).length;
  return {
    ground: bg === green && rect.left === 0 && rect.right === innerWidth && rect.bottom >= innerHeight &&
      Math.abs(rect.top - el('header').getBoundingClientRect().bottom) <= 1,
    fits: document.documentElement.scrollWidth <= innerWidth && boxes.every((b, i) =>
      b.width > 0 && b.height > 0 && b.left >= 0 && b.right <= innerWidth &&
      b.top >= (i ? boxes[i-1].bottom : rect.top) && b.bottom <= innerHeight),
    gap: boxes[1].top - boxes[0].bottom, aligned: Math.abs(boxes[0].left - boxes[1].left) <= 1,
    paper: [heading, body, link, plain].every(node => getComputedStyle(node).color === paper),
    readable: [heading, body, link].every(visible), plain: visible(plain),
    underline: getComputedStyle(link).textDecorationLine.includes('underline'),
    contrast: (luminance(getComputedStyle(body).color)+.05)/(luminance(bg)+.05),
    accents: accents + Number(!!el('.missing-code canvas')),
  };
}

async function checkLayout(page, scripted) {
  const info = await page.evaluate(layout);
  assert.ok(info.ground && info.fits && info.aligned && info.gap >= 24, 'layout ' + JSON.stringify(info));
  assert.ok(info.readable && info.paper && info.underline && info.contrast >= 4.5, 'type ' + JSON.stringify(info));
  assert.equal(info.plain, !scripted, 'plain code visibility');
  assert.ok(info.accents <= 4, 'too many lime elements');
  await page.keyboard.press('Tab');
  await page.locator('.missing a').focus();
  assert.ok(await page.locator('.missing a').evaluate(a => a.matches(':focus-visible') &&
    parseFloat(getComputedStyle(a).outlineWidth) > 0), 'link focus');
  console.log('PASS missing layout, contrast, accents', info.gap, info.contrast.toFixed(2), info.accents);
}

function checkInk(canvas) {
  const plain = document.querySelector('.missing-code > span').getBoundingClientRect();
  const box = canvas.getBoundingClientRect();
  const rgba = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  let wrong = 0, lit = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const alpha = rgba[i+3] / 255;
    if (!alpha) continue;
    lit++;
    // Allow a single rounding step for premultiplied antialiased edges.
    if (Math.max(Math.abs(rgba[i]-233), Math.abs(rgba[i+1]-227), Math.abs(rgba[i+2]-208)) * alpha > 1) wrong++;
  }
  return { lit, wrong, cell: Number(canvas.dataset.cell), hidden: canvas.getAttribute('aria-hidden'),
    error: Math.max(...['left','top','width','height'].map(k => Math.abs(plain[k] - box[k]))) };
}

async function motion(page) {
  await checkLayout(page, true);
  assert.equal(await page.locator('canvas').count(), 1);
  const canvas = page.locator('.missing-code canvas');
  const ink = await canvas.evaluate(checkInk);
  assert.ok(ink.error <= 1 && ink.hidden === 'true' && ink.cell >= 4 && ink.lit && !ink.wrong, JSON.stringify(ink));
  const home = await page.evaluate(() => printLog.dots);
  assert.ok(home.length >= 60 && home.every(d => d[2] === '#e9e3d0'), 'paper dots');
  const box = await canvas.boundingBox();
  const x = box.width / 6, y = box.height / 2;
  const distance = ([a,b]) => Math.hypot(a-x, b-y);
  const offset = (dot,i) => Math.hypot(dot[0]-home[i][0], dot[1]-home[i][1]);
  assert.ok(home.some(d => distance(d) < 40), 'pointer must start over ink');
  await page.mouse.move(box.x+x, box.y+y);
  await page.waitForTimeout(400);
  const pushed = await page.evaluate(() => printLog.dots);
  assert.equal(pushed.length, home.length);
  const nearest = Math.min(...pushed.map(distance));
  assert.ok(nearest >= 40, 'hole radius ' + nearest);
  assert.ok(pushed.every((d,i) => distance(home[i]) <= 180 || offset(d,i) <= .5), 'distant movement');
  assert.ok(pushed.some((d,i) => offset(d,i) > 0 && parseInt(d[2].slice(3,5),16) > 227), 'moving ink');
  await page.mouse.move(-5, -5);
  await page.waitForTimeout(1200);
  const rest = await page.evaluate(() => printLog);
  const elapsed = rest.last - rest.left;
  assert.ok(elapsed > 0 && elapsed <= 1200, 'release to final paint ' + elapsed + ' ms');
  assert.equal(rest.dots.length, home.length);
  assert.ok(rest.dots.every((d,i) => offset(d,i) <= .5 && d[2] === '#e9e3d0'), 'unsettled ink');
  assert.equal((await canvas.evaluate(checkInk)).wrong, 0);
  await page.waitForTimeout(1000);
  assert.equal(await page.evaluate(() => printLog.frames), rest.frames, 'rAF after release');
  console.log('PASS missing push', home.length, 'dots, cell', ink.cell, 'nearest', nearest.toFixed(1),
    'home in', Math.round(elapsed), 'ms');
}

async function still(page) {
  await checkLayout(page, true);
  assert.equal(await page.locator('canvas').count(), 0);
  const code = page.locator('.missing-code');
  assert.match(await code.evaluate(el => getComputedStyle(el).backgroundImage), /data:image\/png/);
  const painted = await code.evaluate(async el => {
    const image = new Image();
    image.src = getComputedStyle(el).backgroundImage.split('"')[1];
    await image.decode();
    const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d');
    ctx.drawImage(image, 0, 0);
    return ctx.getImageData(0, 0, image.width, image.height).data.some((v,i) => i % 4 === 3 && v > 128);
  });
  assert.ok(painted, 'empty static impression');
  const before = await code.screenshot();
  await code.hover();
  await page.waitForTimeout(400);
  assert.ok(before.equals(await code.screenshot()), 'still pixels changed');
  assert.equal(await page.evaluate(() => printLog.frames), 0, 'still rAF');
}

try {
  browser = await chromium.launch();
  for (const path of ['/nope', '/work/nope', '/work/nope/']) {
    await visit(path, { viewport: desktop, javaScriptEnabled: false }, page => checkLayout(page, false));
    await visit(path, { viewport: desktop }, path === '/nope' ? motion : undefined);
  }
  await visit('/404/', { viewport: desktop });
  await visit('/nope', { viewport: laptop }, motion);
  await visit('/nope', { viewport: phone }, still);
  await visit('/nope', { viewport: desktop, reducedMotion: 'reduce' }, still);
  await visit('/nope', { viewport: desktop, hasTouch: true }, still);
  const work = await browser.newPage({ javaScriptEnabled: false });
  await work.goto(base + '/work');
  await work.waitForURL(base + '/#specimens');
  console.log('PASS /work redirects to selected work');
} finally {
  await browser?.close();
  server.close();
}
