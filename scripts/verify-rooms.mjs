// Browser-only fixture. These records are never imported into the site or prerender.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { availableParallelism } from 'node:os';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';

const runningRooms = import.meta.url === pathToFileURL(process.argv[1]).href;
const {values: roomOptions} = parseArgs({args:runningRooms ? process.argv.slice(2) : [], options:{layouts:{type:'boolean'}, shard:{type:'string'}}});
const partition = roomOptions.shard?.match(/^([1-9]\d*)\/([1-9]\d*)$/);
const shardIndex = Number(partition?.[1]) - 1;
const shardCount = Number(partition?.[2]);
if (roomOptions.shard !== undefined && (roomOptions.layouts || !partition || shardIndex >= shardCount))
  throw Error('Use --layouts or --shard N/TOTAL (1-based)');

// The shelf and print share a browser frame. During a visible/hidden screenshot
// pair, finish the current submission and defer the next one until both shots exist.
function installArchiveHold() {
  const request = window.requestAnimationFrame.bind(window);
  const cancel = window.cancelAnimationFrame.bind(window);
  const deferred = new Map();
  let holding = false;
  let animations = [];
  window.holdArchiveFrame = hold => {
    holding = hold;
    if (hold) {
      const archive = document.querySelector('.archive-stage');
      animations = (archive?.getAnimations({subtree:true}) ?? []).filter(a => a.playState === 'running');
      for (const animation of animations) animation.pause();
    } else {
      for (const animation of animations) animation.play();
      animations = [];
    }
  };
  window.requestAnimationFrame = callback => {
    const run = time => {
      if (holding) {
        deferred.set(id,request(run));
        return;
      }
      deferred.delete(id);
      callback.call(window,time);
    };
    const id = request(run);
    return id;
  };
  window.cancelAnimationFrame = id => {
    cancel(deferred.get(id) ?? id);
    deferred.delete(id);
  };
}

// Read text and ink on the same submission, while its GPU scissor is still active.
function captureCandidates(options) {
  function paintedBoxes(clip) {
    const bounds = clip ?? {left:0,top:0,right:innerWidth,bottom:innerHeight};
    const boxes = [];
    function add(element, rects, label) {
      if (element.closest('.topbar, .letter-word[aria-hidden="true"], script, style, template')) return;
      // Ancestor clipping only shrinks a rectangle. The extra pixel includes
      // both sides of the pixel-center rounding used below.
      if (!Array.from(rects).some(r => r.width && r.height && r.left < bounds.right+1 &&
          r.right > bounds.left-1 && r.top < bounds.bottom+1 && r.bottom > bounds.top-1)) return;
      if (getComputedStyle(element).visibility !== 'visible') return;
      let opacity = 1, left = 0, top = 0, right = innerWidth, bottom = innerHeight;
      for (let ancestor = element; ancestor; ancestor = ancestor.parentElement) {
        const style = getComputedStyle(ancestor);
        opacity *= Number(style.opacity);
        if (opacity <= .05 || style.display === 'none' || style.clipPath === 'inset(50%)' ||
            style.clip === 'rect(0px, 0px, 0px, 0px)') return;
        if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
        const rect = ancestor.getBoundingClientRect();
        const margin = parseFloat(style.overflowClipMargin) || 0;
        if (style.overflowX !== 'visible') {
          left = Math.max(left, rect.left - margin);
          right = Math.min(right, rect.right + margin);
        }
        if (style.overflowY !== 'visible') {
          top = Math.max(top, rect.top - margin);
          bottom = Math.min(bottom, rect.bottom + margin);
        }
      }
      // Include pixels whose centers lie inside the fragment.
      for (const rect of rects) {
        const x = Math.ceil(Math.max(left, rect.left) - .5);
        const y = Math.ceil(Math.max(top, rect.top) - .5);
        const endX = Math.ceil(Math.min(right, rect.right) - .5);
        const endY = Math.ceil(Math.min(bottom, rect.bottom) - .5);
        if (endX > x && endY > y) boxes.push({label, x, y, endX, endY});
      }
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent.trim() || !node.parentElement) continue;
      range.selectNodeContents(node);
      add(node.parentElement, range.getClientRects(), node.textContent.trim());
    }
    for (const link of document.querySelectorAll('a[href]'))
      add(link, link.getClientRects(), 'link ' + (link.textContent.trim() || link.getAttribute('aria-label')));
    return boxes;
  }

  if (options === 'still') {
    const portraits = [...document.querySelectorAll('img[data-portrait]')].filter(img => img.checkVisibility());
    const boxes = paintedBoxes();
    return portraits.flatMap(image => {
      const r = image.getBoundingClientRect();
      return boxes.filter(b => b.x < r.right && b.endX > r.left && b.y < r.bottom && b.endY > r.top)
        .map(b => ({dock:image.closest('.dock').dataset.dock, text:b.label}));
    });
  }

  function measure(gl) {
    const canvas = gl.canvas;
    const rect = canvas.getBoundingClientRect();
    let clip;
    if (gl.isEnabled(gl.SCISSOR_TEST)) {
      const [x,y,w,h] = gl.getParameter(gl.SCISSOR_BOX);
      const left = rect.left + x * rect.width / canvas.width;
      const top = rect.bottom - (y+h) * rect.height / canvas.height;
      const right = left + w * rect.width / canvas.width;
      const bottom = top + h * rect.height / canvas.height;
      clip = {left,top,right,bottom};
    }
    const boxes = paintedBoxes(clip).filter(b => !clip ||
      (b.x < clip.right && b.endX > clip.left && b.y < clip.bottom && b.endY > clip.top));
    if (!boxes.length) return [];
    const frozen = document.createElement('canvas');
    frozen.width = canvas.width;
    frozen.height = canvas.height;
    const ctx = frozen.getContext('2d', {willReadFrequently:true});
    ctx.drawImage(canvas, 0, 0);
    const ink = ctx.getImageData(0, 0, frozen.width, frozen.height).data;
    const {left,top,width:cssW,height:cssH} = rect, {width:w,height:h} = frozen;
    const candidates = [];
    for (const box of boxes) {
      let pixels = 0;
      for (let y = box.y; y < box.endY && pixels < 6; y++) {
        const row = Math.floor((y + .5 - top) * h / cssH);
        if (row < 0 || row >= h) continue;
        for (let x = box.x; x < box.endX && pixels < 6; x++) {
          const col = Math.floor((x + .5 - left) * w / cssW);
          if (col >= 0 && col < w && ink[4 * (row * w + col) + 3]) pixels++;
        }
      }
      if (pixels >= 6) candidates.push(box);
    }
    if (candidates.length) {
      frozen.className = canvas.className;
      frozen.style.cssText = canvas.style.cssText;
      frozen.dataset.frozenPrint = '';
      canvas.after(frozen);
      canvas.style.visibility = 'hidden';
      window.holdArchiveFrame(true);
    }
    return candidates;
  }

  const gl = document.querySelector('canvas.print-stage').getContext('webgl2');
  return new Promise((resolve, reject) => {
    const draw = gl.drawArrays;
    const started = performance.now();
    let previous;
    const timer = setTimeout(() => {
      gl.drawArrays = draw;
      const film = gl.canvas.closest('.film');
      reject(Error('No submitted print at scrollY=' + scrollY + ' / ' + innerWidth + '×' + innerHeight +
        ', model=' + document.documentElement.dataset.model + ', stage=' + film?.dataset.stage +
        ', shelf=' + document.querySelector('#specimens')?.dataset.shelf +
        ', contextLost=' + gl.isContextLost() + ', hidden=' + document.hidden));
    }, 10000);
    gl.drawArrays = function(...args) {
      draw.apply(this, args);
      if (this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)) return;
      try {
        const current = window.__stage.placement();
        if (!current || current.time === previous?.time) return;
        const settled = previous && current.css.every((v,i) => Math.abs(v-previous.css[i]) < .1);
        previous = current;
        const capped = performance.now() - started >= 1200;
        if (!settled && !capped) return;
        clearTimeout(timer);
        gl.drawArrays = draw;
        resolve({boxes:measure(this), capped});
      } catch (error) {
        clearTimeout(timer);
        gl.drawArrays = draw;
        reject(error);
      }
    };
    scrollTo({top:options.y,behavior:'instant'});
  });
}

async function compareLayers({visible, hidden, boxes}) {
  async function decode(data) {
    const img = new Image();
    img.src = 'data:image/png;base64,' + data;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    return new Uint32Array(ctx.getImageData(0, 0, img.width, img.height).data.buffer);
  }
  const [before, after] = await Promise.all([decode(visible), decode(hidden)]);
  const frozen = document.querySelector('[data-frozen-print]');
  const rect = frozen.getBoundingClientRect();
  const ink = frozen.getContext('2d').getImageData(0, 0, frozen.width, frozen.height).data;
  const {left,top,width:cssW,height:cssH} = rect, {width:w,height:h} = frozen;
  const stride = innerWidth;
  const hits = [];
  for (const box of boxes) {
    let pixels = 0;
    for (let y = box.y; y < box.endY; y++) {
      const row = Math.floor((y + .5 - top) * h / cssH);
      if (row < 0 || row >= h) continue;
      for (let x = box.x; x < box.endX; x++) {
        const col = Math.floor((x + .5 - left) * w / cssW);
        if (col < 0 || col >= w || !ink[4 * (row * w + col) + 3]) continue;
        if (before[y * stride + x] !== after[y * stride + x]) pixels++;
      }
    }
    if (pixels >= 6) hits.push({label:box.label, pixels});
  }
  return hits;
}

async function textClearance(page, y) {
  const {boxes,capped} = await page.evaluate(captureCandidates,{y});
  if (!boxes.length) return {hits:[],capped};
  try {
    const visible = await page.screenshot({scale:'css'});
    await page.locator('[data-frozen-print]').evaluate(el => { el.style.visibility = 'hidden'; });
    const hidden = await page.screenshot({scale:'css'});
    const hits = await page.evaluate(compareLayers, {
      visible:visible.toString('base64'), hidden:hidden.toString('base64'), boxes,
    });
    return {hits,capped};
  } finally {
    await page.evaluate(() => {
      document.querySelector('[data-frozen-print]').remove();
      document.querySelector('canvas.print-stage').style.removeProperty('visibility');
      window.holdArchiveFrame(false);
    });
  }
}

function scrollStops(populated) {
  const end = document.documentElement.scrollHeight - innerHeight;
  const rect = selector => document.querySelector(selector).getBoundingClientRect();
  const ranges = [[0, rect('.opening').bottom + scrollY + innerHeight * .1]];
  for (const selector of ['.work-runway', '#experience', '#education', ...(populated ? ['#aside'] : []), '#contact']) {
    const box = rect(selector);
    const boundary = scrollY + (selector === '.work-runway' ? box.bottom : box.top);
    ranges.push([boundary - innerHeight * 1.3, boundary + innerHeight * .35]);
  }
  const stops = new Set([0, end]);
  for (let tick = 0; tick <= 400; tick++) {
    const y = Math.round(end * tick / 400);
    if (tick % 4 === 0 || ranges.some(([start, finish]) => y >= start && y <= finish))
      stops.add(y);
  }
  // Explicit resting poses stay covered even when they fall between grid samples.
  stops.add(Math.round(.61 * (rect('.opening').height - innerHeight)));
  for (const dock of ['shelf', 'roles', 'study', ...(populated ? ['aside'] : [])]) {
    const anchor = rect('[data-dock="' + dock + '"]');
    const y = dock === 'roles' ? rect('#experience').top + 100 : anchor.top - innerHeight * .22;
    stops.add(Math.max(0, Math.min(end, Math.round(scrollY + y))));
  }
  // The default page covers the full journey. Repeat the whole boundary
  // region in both directions with the populated rooms.
  const start = populated ? scrollY + rect('#education').top - innerHeight * 1.3 : 0;
  return [...stops].filter(y => y >= start).sort((a, b) => a - b);
}

async function sweepPrint(browser, url, width, height, model, populated) {
  const page = await browser.newPage({viewport:{width,height}});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  try {
    await page.addInitScript(installArchiveHold);
    await page.goto(url + '?debug', {waitUntil:'networkidle'});
    await page.locator('.header-tools button[value=' + model + ']').evaluate(el => el.click());
    await page.locator('.film[data-print=' + model + ']').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await checkRoomState(page, populated);
    const stops = await page.evaluate(scrollStops, populated);
    console.log('Checking text clearance', width, height, model, stops.length, 'stops per direction');
    for (const path of [stops, [...stops].reverse()]) {
      let atCap = 0;
      for (const y of path) {
        const {hits,capped} = await textClearance(page,y);
        atCap += Number(capped);
        assert.deepEqual(hits, [], width + '×' + height + ' ' + model + ' at scrollY=' + y +
          ' (' + (100*y/stops.at(-1)).toFixed(2) + '%): ' + JSON.stringify(hits));
      }
      console.log('PASS text clearance', width, height, model, path === stops ? 'down' : 'up', stops.length, 'stops,', atCap, 'at the 1.2 s cap');
    }
  } finally {
    await page.close();
  }
}

async function sweepStill(page, label, populated) {
  await page.evaluate(() => scrollTo(0,0));
  const stops = await page.evaluate(scrollStops, populated);
  for (const y of stops) {
    await page.evaluate(async y => {
      scrollTo({top:y,behavior:'instant'});
      await new Promise(requestAnimationFrame);
    },y);
    const hits = await page.evaluate(captureCandidates,'still');
    assert.deepEqual(hits,[],label+' still at '+y+': '+JSON.stringify(hits));
  }
  console.log('PASS still text clearance',label,stops.length,'stops down');
}

async function stillDocks(browser, url, width, height, dpr, model, populated) {
  const reducedMotion = width >= 900 ? 'reduce' : 'no-preference';
  const page = await browser.newPage({viewport:{width,height}, deviceScaleFactor:dpr, reducedMotion});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  const label = width+'×'+height+' DPR '+dpr+' '+model;
  const requested = [], displayed = new Set();
  page.on('request', request => {
    const file = new URL(request.url()).pathname;
    if (/^\/media\/(?:character\/poster-|bust-).*\.webp$/.test(file)) requested.push(file);
  });
  try {
    await page.addInitScript(model => localStorage.setItem('portrait-model',model),model);
    await page.goto(url);
    await page.locator('.film[data-stage=still]').waitFor();
    await page.locator('#portrait-mount img[data-portrait='+model+']').waitFor();
    await page.evaluate(() => document.fonts.ready);
    // These are the in-flow poster docks. Measure has proof links and the live
    // shelf stamp is replaced by the in-flow specimen sheets in the still layout.
    await checkRoomState(page, populated);
    for (const name of ['arrive','roles','study',...(populated ? ['aside'] : []),'letter']) {
      const dock = page.locator('[data-dock='+name+']');
      await dock.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
      const result = await dock.evaluate(async (el,model) => {
        const shown = el.querySelector('img[data-portrait='+model+']');
        await shown.decode();
        const r = el.getBoundingClientRect(), image = shown.getBoundingClientRect();
        const hidden = [...el.querySelectorAll('[data-portrait]')].filter(node => node.dataset.portrait !== model);
        return {file:new URL(shown.currentSrc).pathname, width:image.width, error:Math.max(...['top','right','bottom','left'].map(key => Math.abs(r[key]-image[key]))),
          hiddenHeight:Math.max(0,...hidden.map(node => node.getBoundingClientRect().height))};
      },model);
      displayed.add(result.file);
      assert.ok(result.width > 0 && result.error <= 1 && result.hiddenHeight === 0,label+' '+name+' '+JSON.stringify(result));
      assert.deepEqual(await page.evaluate(captureCandidates,'still'),[],label+' '+name+' text clearance');
    }
    if (dpr === 1 && (width === 390 || width === 1440)) await sweepStill(page,label,populated);
    assert.deepEqual(requested.slice().sort(),[...displayed].sort(),label+' cold selected posters');
    const other = model === 'specimen' ? 'character' : 'specimen';
    for (const selected of [other,model,other]) {
      await page.locator('.header-tools button[value='+selected+']').evaluate(button => button.click());
      await page.locator('#portrait-mount img[data-portrait='+selected+']').waitFor();
      for (const image of await page.locator('img[data-portrait='+selected+']:visible').all()) {
        await image.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
        displayed.add(await image.evaluate(async el => { await el.decode(); return new URL(el.currentSrc).pathname; }));
      }
    }
    assert.deepEqual(requested.slice().sort(),[...displayed].sort(),label+' switched poster requests');
    console.log('PASS still dock boxes and poster requests',label);
  } finally { await page.close(); }
}

async function checkDrawRecovery(browser, url) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  try {
    await page.goto(url);
    await page.locator('.film[data-stage=on]').waitFor();
    const recovery = await page.evaluate(async () => {
      const gl = document.querySelector('.print-stage').getContext('webgl2');
      const film = document.querySelector('.film');
      const draw = gl.drawArrays;
      let fail = 1, errors = 0, recovered = false;
      gl.drawArrays = function(...args) {
        if (this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)) return draw.apply(this,args);
        if (fail > 0) { fail--; errors++; throw Error('Injected draw failure'); }
        const result = draw.apply(this,args);
        if (errors) recovered = true;
        return result;
      };
      const next = () => new Promise(requestAnimationFrame);
      const end = performance.now() + 15000;
      while (!recovered && film.dataset.stage === 'on' && performance.now() < end) await next();
      const transient = [recovered,film.dataset.stage];
      fail = Infinity;
      while (film.dataset.stage === 'on' && performance.now() < end) await next();
      gl.drawArrays = draw;
      return {transient, persistent:film.dataset.stage};
    });
    assert.deepEqual(recovery, {transient:[true,'on'], persistent:'still'});
    console.log('PASS transient draw recovery and persistent failure fallback');
  } finally { await page.close(); }
}

async function deepEntries(browser, url, width, height, model, populated, visits = 10) {
  const page = await browser.newPage({viewport:{width,height}});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await page.addInitScript(model => localStorage.setItem('portrait-model', model), model);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  try {
    for (const entry of populated ? ['#aside'] : ['#proof', '#specimens', '#experience', '#education', '#contact', 'runway']) {
      for (let visit = 1; visit <= visits; visit++) {
        await page.goto('about:blank');
        errors.length = 0;
        await page.goto(url + (entry === 'runway' ? '' : entry));
        if (populated) await checkRoomState(page, true);
        if (entry === 'runway') await page.locator('.work-runway').evaluate(el => scrollTo(0, scrollY + el.getBoundingClientRect().top));
        const state = await page.evaluate(async () => {
          const film = document.querySelector('.film'), shelf = document.querySelector('#specimens');
          const deadline = performance.now() + 15000;
          const next = () => new Promise(requestAnimationFrame);
          while (!(film.dataset.stage === 'on' && shelf.dataset.shelf === 'live') && performance.now() < deadline) await next();
          // The shelf reacts to the stage's first draw. Include subsequent frames in its new dock.
          for (let i = 0; i < 3; i++) await next();
          return [film.dataset.stage, shelf.dataset.shelf, document.documentElement.dataset.model];
        });
        assert.deepEqual({state, errors}, {state:['on','live',model], errors:[]},
          width+'×'+height+' '+model+' '+entry+' visit '+visit+': '+JSON.stringify({state,errors}));
      }
      console.log('PASS deep entry', width, height, model, entry, visits, 'visits');
    }
  } finally {
    await page.close();
  }
}

async function checkRoomState(page, populated) {
  if (populated) await page.locator('#aside .photo-pile').waitFor({state:'attached'});
  assert.equal(await page.locator('#aside').count(), Number(populated), 'Aside section');
  assert.equal(await page.locator('[data-dock=aside]').count(), Number(populated), 'Aside dock');
}

function checkEmptyBuild() {
  for (const file of readdirSync('dist', {recursive:true, withFileTypes:true})) {
    if (!file.isFile()) continue;
    const path = join(file.parentPath, file.name);
    const body = readFileSync(path, 'utf8');
    assert.ok(!/will sit here/i.test(body), path + ': empty room copy');
    if (path.endsWith('.html')) {
      assert.ok(!/\bid=["']aside["']/.test(body), path + ': prerendered Aside section');
      assert.ok(!/data-dock=["']aside["']/.test(body), path + ': prerendered Aside dock');
    }
  }
  console.log('PASS no prerendered Aside or dock and no empty room copy in dist');
}

async function checkLandingPrint(browser, url, populated) {
  console.log('Checking', populated ? 'populated Aside fixture' : 'production landing');
  const profiles = ['specimen', 'character'].flatMap(model =>
    [[1440,900],[1024,768],[1920,1080]].map(([w,h]) => ({w,h,model})));
  // Each page owns two GPU contexts and a full-size drawing buffer.
  const slots = Math.min(3, Math.max(1, availableParallelism() - 1));
  if (!partition) {
    if (!populated) await checkDrawRecovery(browser,url);
    for (const [w,h] of [[390,844],[375,812],[1440,900]]) {
      for (const model of ['specimen','character'])
        await Promise.all([1,2,3].map(dpr => stillDocks(browser,url,w,h,dpr,model,populated)));
    }
    const entries = profiles.filter(({w}) => w !== 1920);
    for (let i=0; i<entries.length; i+=slots)
      await Promise.all(entries.slice(i,i+slots).map(({w,h,model}) => deepEntries(browser,url,w,h,model,populated)));
  }
  if (roomOptions.layouts) return;
  const selected = partition ? profiles.filter((_,i) => i % shardCount === shardIndex) : profiles;
  assert.ok(selected.length, 'Clearance shard must exercise at least one complete profile');
  for (let i=0; i<selected.length; i+=slots) {
    await Promise.all(selected.slice(i,i+slots).map(({w,h,model}) => sweepPrint(browser,url,w,h,model,populated)));
  }
}

const fixtures = [
  {
    id: 'pictures',
    title: 'Pictures',
    items: [
      {
        src: '/media/schematics/cover-midi.webp',
        alt: 'Fixture A',
        caption: 'First caption',
      },
      {
        src: '/media/schematics/cover-midi.webp',
        alt: 'Fixture B',
        caption: 'Second caption',
      },
    ],
  },
  {
    id: 'notes',
    title: 'Notes',
    items: [
      {
        title: 'Fixture note',
        date: '2026-01-01',
        dek: 'Short description',
        body: 'Full fixture article.',
      },
    ],
  },
  {
    id: 'lines',
    title: 'Lines',
    items: [
      {
        text: 'Fixture line.',
        source: 'Fixture source',
        href: '#fixture-source',
      },
    ],
  },
];
// Inject records into the browser module only. The normal router, Stage,
// decks and CSS run together, with no test switch in the site or its build.
export async function withRoomFixture(check) {
  const server = await createServer({
    server: {host:'127.0.0.1', port:0, hmr:false},
    plugins: [{
      name: 'test-rooms',
      transform(code, id, options) {
        if (options?.ssr || !id.endsWith('/src/content.ts')) return;
        return code + `
          for (const fixture of ${JSON.stringify(fixtures)}) {
            if (location.search === '?pictures-only' && fixture.id !== 'pictures') continue;
            aside.rooms.find(room => room.id === fixture.id).items = fixture.items;
          }
        `;
      },
    }],
  });
  try {
    await server.listen();
    await check(server.resolvedUrls.local[0]);
  } finally { await server.close(); }
}

async function checkDecks(browser, url) {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto(url + '?pictures-only');
  await checkRoomState(page, true);
  assert.deepEqual(await page.locator('#aside h3').allTextContents(), ['Pictures']);
  assert.equal(await page.locator('#notes, #lines, .empty-room, .blank-prints').count(), 0);
  await page.goto(url);
  await checkRoomState(page, true);
  assert.deepEqual(await page.locator('#aside h3').allTextContents(), ['Pictures','Notes','Lines']);
  await page.locator('.photo-pile').focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('.photo-stack p').innerText(), 'Second caption');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('.photo-stack p').innerText(), 'First caption');
  await page.getByRole('button', { name: 'Next photograph' }).last().click();
  assert.equal(
    await page.locator('.photo-stack p').innerText(),
    'Second caption'
  );
  assert.match(await page.locator('.photo-controls').innerText(), /02 \/ 02/);
  await page.getByRole('button', { name: 'Previous photograph' }).click();
  assert.equal(
    await page.locator('.photo-stack p').innerText(),
    'First caption'
  );
  await page.locator('summary').click();
  assert.equal(
    await page.locator('details[open] article').innerText(),
    'Full fixture article.'
  );
  assert.equal(
    await page.locator('blockquote cite a').getAttribute('href'),
    '#fixture-source'
  );
  console.log('Pictures, Notes and Lines populated fixture passed.');
  await page.close();
}

if (runningRooms) {
  const started = performance.now();
  checkEmptyBuild();
  const browser = await chromium.launch();
  try {
    await withRoomFixture(async url => {
      await checkDecks(browser, url);
      await checkLandingPrint(browser, url, true);
    });
    const built = await preview({preview:{host:'127.0.0.1',port:0}});
    try { await checkLandingPrint(browser, built.resolvedUrls.local[0], false); }
    finally { await new Promise(resolve => built.httpServer.close(resolve)); }
  } finally {
    await browser.close();
    console.log('verify-rooms elapsed:',((performance.now()-started)/1000).toFixed(1),'s');
  }
}
