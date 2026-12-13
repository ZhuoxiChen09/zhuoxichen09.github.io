// Exercise the production HTML and the three ways the case title reaches the screen.
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({preview:{host:'127.0.0.1',port:0}});
const base = 'http://127.0.0.1:' + server.httpServer.address().port;

// These rectangles stay in document flow even when the body heading is below the fold.
function unreadableText() {
  const failures = [];
  const selectors = ['.case-title h1 span', '.case-title > p:not(.eyebrow)', '.case-title .stack li', '.case-body #question h2'];
  for (const selector of selectors) {
    const nodes = [...document.querySelectorAll(selector)];
    if (!nodes.length) failures.push(selector + ' missing');
    for (const node of nodes) {
      const rect = node.getBoundingClientRect();
      if (!node.textContent.trim() || rect.width <= 0 || rect.height <= 0 ||
          rect.left < -1 || rect.right > innerWidth + 1 || rect.top < -1 ||
          rect.bottom > document.documentElement.scrollHeight + 1) {
        failures.push(selector + ' outside document flow');
      }
      for (let el = node; el; el = el.parentElement) {
        const style = getComputedStyle(el);
        if (style.opacity !== '1' || style.visibility !== 'visible' ||
            ['absolute','fixed'].includes(style.position)) {
          failures.push(selector + ' hidden or out of flow at ' + el.className);
          break;
        }
        if (el === node || el === document.body || el === document.documentElement) continue;
        const clip = el.getBoundingClientRect();
        if ((style.overflowY !== 'visible' && (rect.top < clip.top - 1 || rect.bottom > clip.bottom + 1)) ||
            (style.overflowX !== 'visible' && (rect.left < clip.left - 1 || rect.right > clip.right + 1))) {
          failures.push(selector + ' clipped by ' + el.className);
          break;
        }
      }
    }
  }
  return failures;
}

function recordTitleFrames(fromShelf = false) {
  const frames = window.caseFrames = [];
  let destinationTitle;
  function record(time) {
    let clip = document.querySelector('article.case h1');
    // The shelf first renders an inert preview. The destination has its own title and transition.
    if (fromShelf && (!location.pathname.startsWith('/work/') || clip?.closest('[inert]'))) clip = null;
    const span = clip?.querySelector('span');
    if (fromShelf && span && span !== destinationTitle) {
      destinationTitle = span;
      frames.length = 0;
    }
    if (span || frames.length) {
      const rect = span?.getBoundingClientRect(), box = clip?.getBoundingClientRect();
      const readout = [...document.querySelectorAll('.signal-readout > div')];
      const metricsVisible = readout.every(el => getComputedStyle(el).opacity === '1');
      frames.push({time, metricsVisible, metrics:readout.length, inside: !!rect && rect.height > 0 && rect.width > 0 &&
        rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1 &&
        rect.left >= box.left - 1 && rect.right <= box.right + 1,
        transform: span ? getComputedStyle(span).transform : 'missing'});
      if (time - frames[0].time >= 1500 && (!fromShelf || (span && !span.getAnimations().length))) {
        window.caseFramesDone = true;
        return;
      }
    }
    requestAnimationFrame(record);
  }
  requestAnimationFrame(record);
}

async function checkDirect(browser, path, viewport) {
  const label = viewport.width + ' ' + path;
  const delayed = await browser.newPage({viewport});
  let requested = false, released = false;
  try {
    await delayed.route('**/assets/*.js', async route => {
      requested = true;
      await delay(5000);
      released = true;
      if (!delayed.isClosed()) await route.continue();
    });
    await delayed.goto(base + path, {waitUntil:'commit'});
    await delayed.locator('.case-body h2').first().waitFor({state:'attached'});
    await delayed.evaluate(() => document.fonts.ready);
    assert.ok(requested && !released, label + ' inspected before the delayed script');
    assert.deepEqual(await delayed.evaluate(unreadableText), [], label + ' before JavaScript');
    await delayed.waitForLoadState('load');
  } finally {
    await delayed.close();
  }

  const direct = await browser.newPage({viewport});
  const errors = [];
  direct.on('pageerror', error => errors.push(error.message));
  direct.on('console', msg => {
    if (msg.type() === 'error' || (msg.type() === 'warning' && /hydrat/i.test(msg.text()))) errors.push(msg.text());
  });
  try {
    await direct.addInitScript(recordTitleFrames);
    await direct.goto(base + path, {waitUntil:'commit'});
    await direct.waitForFunction(() => window.caseFramesDone);
    const frames = await direct.evaluate(() => window.caseFrames);
    const bad = frames.find(f => !f.inside || f.transform !== 'none' || !f.metricsVisible);
    assert.ok(frames.length >= 3 && !bad, label + ' direct text moved or disappeared: ' + JSON.stringify(bad));
    if (path === '/work/signalor-diagnostics') {
      assert.ok(frames.at(-1).metrics > 0, label + ' readout present');
    }
    assert.deepEqual(errors, [], label + ' browser errors');
    console.log('PASS ' + label + ' prerendered text and ' + frames.length + ' direct title frames');
  } finally {
    await direct.close();
  }
}

async function shelfRise(page) {
  const shelf = page.locator('#specimens');
  await shelf.evaluate(el => el.scrollIntoView());
  await page.locator('#specimens[data-shelf="live"] .archive-canvas').waitFor();
  const control = page.locator('.archive-control');
  await control.focus();
  await page.evaluate(recordTitleFrames, true);
  await control.press('Enter');
  await page.waitForURL('**/work/*');
  await page.waitForFunction(() => window.caseFramesDone);
  const frames = await page.evaluate(() => window.caseFrames);
  const moving = new Set(frames.map(f => f.transform).filter(t => t !== 'none' && t !== 'missing'));
  assert.ok(moving.size >= 3 && frames.at(-1).transform === 'none' && frames.at(-1).inside,
    'Shelf title had ' + moving.size + ' distinct transforms and ended at ' + JSON.stringify(frames.at(-1)));
  console.log('PASS shelf case rise, ' + moving.size + ' distinct transforms ending at none');
}

let browser;
try {
  browser = await chromium.launch();
  const home = await browser.newPage({viewport:{width:1440,height:900}});
  await home.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await home.goto(base);
  const paths = await home.locator('.plate-cover').evaluateAll(links => links.map(a => a.pathname));
  assert.ok(paths.length > 0 && paths.every(path => path.startsWith('/work/')));
  for (const path of paths) {
    await Promise.all([{width:390,height:844},{width:1440,height:900}].map(viewport => checkDirect(browser,path,viewport)));
  }
  await shelfRise(home);
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
