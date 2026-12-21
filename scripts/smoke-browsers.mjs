// node scripts/smoke-browsers.mjs [base URL] after building and serving the site.
// Install the three Playwright browsers first. This is a manual launch check.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, firefox, webkit } from 'playwright';
import ts from 'typescript';

const base = new URL(process.argv[2] || 'http://localhost:4173/');
if (!base.pathname.endsWith('/')) base.pathname += '/';
const captures = process.env.SMOKE_CAPTURES || await mkdtemp(join(tmpdir(), 'site-smoke-'));
console.log('Screenshots:', captures);
const source = await readFile(new URL('../src/content.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { proof, specimens, ui, arrival } = await import('data:text/javascript,' + encodeURIComponent(js));
const midi = specimens.find(s => s.slug === 'midi-composer');
const routes = [
  { name: 'home', path: '' },
  { name: 'home-specimen', path: '', stored: 'specimen' },
  { name: 'midi', path: 'work/' + midi.slug },
  { name: 'cv', path: 'cv' },
  { name: 'missing', path: 'nope' },
];

async function landing(page, width, stored = null) {
  const model = stored ?? 'character';
  const film = page.locator('.film:is([data-stage=on], [data-stage=still])');
  await film.waitFor();
  const stage = await film.getAttribute('data-stage');
  if (width < 900) assert.equal(stage, 'still');
  assert.equal(await page.locator('html').getAttribute('data-model'), model, 'home portrait selection');
  if (stage === 'on') {
    await page.waitForFunction(label =>
      document.querySelector('[data-replay]')?.getAttribute('aria-label') === label, arrival.replayLabel);
    await page.locator('.print-stage').waitFor({ state: 'visible' });
    assert.equal(await film.getAttribute('data-print'), model, 'home print after opening');
  } else {
    const poster = page.locator(`#portrait-mount img[data-portrait="${model}"]`);
    await poster.waitFor({ state: 'visible' });
    await poster.evaluate(img => img.decode());
    assert.ok(await poster.evaluate(img => img.naturalWidth > 0 && getComputedStyle(img).opacity === '1'));
  }
  const pressed = await page.locator('.model-switch [aria-pressed=true]').evaluateAll(buttons => buttons.map(b => b.value));
  assert.deepEqual(pressed, [model, model], 'desktop and mobile portrait switches');
  assert.equal(await page.evaluate(() => localStorage.getItem('portrait-model')), stored, 'saved portrait choice');

  const hrefs = selector => page.locator(selector).evaluateAll(links => links.map(a => a.getAttribute('href')));
  const pins = await hrefs('#proof a[href]');
  const covers = await hrefs('.plate-cover[href]');
  assert.equal(pins.length, 6);
  assert.equal(covers.length, 6);
  assert.deepEqual(pins, proof.map(p => p.href));
  assert.deepEqual(covers, specimens.map(s => '/work/' + s.slug));

  // Check pixels on the actual composited page. A correctly sized WebGL
  // canvas alone cannot distinguish the live print from a blank surface.
  const image = await page.locator('[data-dock="arrive"]').screenshot();
  const ink = await page.evaluate(async png => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + png;
    await img.decode();
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.drawImage(img, 0, 0, 64, 80);
    const pixels = ctx.getImageData(0, 0, 64, 80).data;
    let paper = 0;
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > 150 && pixels[i + 1] > 150) paper++;
    return paper;
  }, image.toString('base64'));
  assert.ok(ink > 50 && ink < 64 * 80 - 50, 'blank portrait');
  await page.evaluate(() => scrollTo(0, 0));
  return stage;
}

const failures = [];
for (const engine of [chromium, firefox, webkit]) {
  const dir = join(captures, engine.name());
  await mkdir(dir, { recursive: true });
  let browser;
  try {
    browser = await engine.launch();
    console.log(engine.name(), browser.version());
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      for (const { name, path, stored } of routes) {
        const label = [engine.name(), width, name].join(' ');
        // Each visit gets an isolated context. Leave the first home visit untouched.
        const page = await browser.newPage({ viewport: { width, height } });
        if (stored) await page.addInitScript(model => localStorage.setItem('portrait-model', model), stored);
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        try {
          const response = await page.goto(new URL(path, base).href, { waitUntil: 'load' });
          assert.equal(response.status(), name === 'missing' ? 404 : 200);
          await page.locator('main h1').waitFor();
          await page.evaluate(() => document.fonts.ready);
          let stage = '';
          if (path === '') stage = await landing(page, width, stored);
          if (name === 'midi') {
            const title = await page.locator('article h1').textContent();
            assert.equal(title.replace(/\s+/g, ' ').trim(), midi.title);
            for (const name of [ui.sections[0], ui.sections[3]]) {
              const section = page.locator('#' + name.toLowerCase());
              assert.equal(await section.locator('h2').textContent(), name);
              assert.ok((await section.locator('p').first().textContent()).trim());
            }
          }
          await page.waitForLoadState('networkidle');
          assert.ok((await page.locator('main h1').textContent()).trim());
          if (stage) console.log(label, 'film:', stage);
        } catch (error) {
          errors.push(error.message);
        } finally {
          try {
            await page.screenshot({ path: join(dir, width + '-' + name + '.png') });
          } catch (error) {
            errors.push(error.message);
          }
          await page.close();
        }
        if (errors.length) failures.push({ label, errors });
        console.log(errors.length ? 'FAIL' : 'PASS', label);
      }
    }
  } catch (error) {
    failures.push({ engine: engine.name(), error: error.message });
  } finally {
    await browser?.close();
  }
}
assert.deepEqual(failures, []);
