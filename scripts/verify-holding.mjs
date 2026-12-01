import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import ts from 'typescript';
import { chromium } from 'playwright';

execSync('npm run build:holding', { stdio: 'inherit' });
const source = ts.transpileModule(await readFile('src/content.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { socials, person, holding } = await import('data:text/javascript,' + encodeURIComponent(source));

// Serve only the artifact, with the same 404 body and status as Pages.
const root = 'dist-holding';
const files = new Map((await readdir(root, { recursive: true })).map(file =>
  ['/' + file.replaceAll('\\', '/'), join(root, file)]));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const file = files.get(path === '/' ? '/index.html' : path);
  const body = file ?? files.get('/404.html');
  try {
    res.writeHead(file ? 200 : 404, { 'Content-Type': types[extname(body)] ?? 'application/octet-stream' });
    res.end(await readFile(body));
  } catch (error) { res.destroy(error); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch();
  const viewports = [
    [900, 700], [1024, 768], [1280, 800], [1440, 900], [1920, 1080],
    [390, 844], [1440, 900, true],
  ];
  for (const [width, height, reduced = false] of viewports) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const errors = [], requests = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', err => errors.push(err.message));
    page.on('request', req => requests.push(req.url()));
    await page.addInitScript(reduced => {
      const frame = requestAnimationFrame.bind(window);
      window.framesRun = 0;
      window.requestAnimationFrame = callback => frame(time => { window.framesRun++; callback(time); });
      if (reduced) {
        // Sample the first frame in which the page content can paint.
        function firstPaint() {
          const canvas = document.querySelector('canvas');
          if (!canvas || getComputedStyle(document.querySelector('main')).visibility === 'hidden') return frame(firstPaint);
          window.firstPrint = canvas.hidden ? null : canvas.toDataURL();
        }
        frame(firstPaint);
      }
    }, reduced);
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2500);
    const start = await page.evaluate(() => window.framesRun);
    await page.waitForTimeout(1000);
    assert.equal(await page.evaluate(() => window.framesRun), start, 'rAF still running');
    assert.ok((await page.locator('h1').textContent()).includes(person.legalName));
    assert.equal(await page.title(), holding.title);
    assert.deepEqual(await page.locator('a').evaluateAll(links => links.map(a => a.href)), socials.map(s => s.href));
    for (const { label } of socials) assert.equal(await page.getByRole('link', { name: label, exact: true }).count(), 1);
    assert.deepEqual(requests.filter(url => /(?:three|react|archive)/i.test(new URL(url).pathname)), []);
    const state = await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      const box = canvas.getBoundingClientRect();
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      return {
        printed: pixels.some((c, i) => i % 4 === 3 && c > 128),
        firstMatches: window.firstPrint === canvas.toDataURL(),
        bytes: [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
          .reduce((sum, item) => sum + item.transferSize, 0),
        gap: Math.min(box.left - document.querySelector('.first').getBoundingClientRect().right,
          document.querySelector('.last').getBoundingClientRect().left - box.right),
        overflowX: document.documentElement.scrollWidth - innerWidth,
        overflowY: document.documentElement.scrollHeight - innerHeight,
      };
    });
    assert.ok(state.printed);
    assert.ok(state.bytes > 0 && state.bytes <= 450_000, 'transfer bytes: ' + state.bytes);
    assert.equal(state.overflowX, 0);
    if (width >= 900) {
      assert.ok(state.gap >= 16, 'name clearance: ' + state.gap);
      assert.equal(state.overflowY, 0);
    }
    if (reduced) {
      assert.equal(start, 0);
      assert.ok(state.firstMatches, 'first reduced-motion frame must match the finished print');
    }
    assert.deepEqual(errors, []);
    console.log(`PASS holding ${width}×${height}${reduced ? ' reduced' : ''}: ${state.bytes} bytes, zero settled frames`);
    await page.close();
  }
  const page = await browser.newPage();
  const fallback = await readFile(join(root, '404.html'), 'utf8');
  assert.equal(fallback, await readFile(join(root, 'index.html'), 'utf8'));
  for (const path of ['/work/midi-composer', '/cv']) {
    const response = await page.goto(base + path);
    assert.equal(response.status(), 404);
    assert.equal(await response.text(), fallback);
    assert.equal(await page.locator('.notice').innerText(), holding.notice);
    await page.locator('canvas:not([hidden])').waitFor();
    console.log('PASS holding 404 ' + path);
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
