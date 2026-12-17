// Exercise the production HTML and the three ways the case title reaches the screen.
import { specimenVisit } from './specimen-visit.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import ts from 'typescript';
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

// Exercise the same dispatch used by Actions with a no-op child process.
// Count actual invocations to catch both omitted and duplicated shards.
function checkShards() {
  const run = (...args) => execFileSync(process.execPath, args, {encoding:'utf8'});
  const shards = JSON.parse(run('scripts/verify.mjs','--list-shards'));
  assert.ok(shards.includes('pass'), 'missing pass shard');
  const dryRun = `
    import child from 'node:child_process';
    import {syncBuiltinESMExports} from 'node:module';
    child.spawnSync = (_,args) => {
      if (args.includes('scripts/verify-pass.mjs')) console.log('opening');
      return {status:0};
    };
    syncBuiltinESMExports();
    await import('./scripts/verify.mjs');
  `;
  const calls = shards.flatMap(shard =>
    run('--input-type=module','-e',dryRun,'scripts/verify.mjs','--shard',shard)
      .split(/\r?\n/).filter(line => line === 'opening').map(() => shard));
  assert.deepEqual(calls,['pass'],'verify-pass must run exactly once in its own shard');
  console.log('PASS opening checks in pass only');
}

function moduleURL(source) {
  const js = ts.transpileModule(source, {
    compilerOptions: {module:ts.ModuleKind.ESNext, target:ts.ScriptTarget.ES2022},
  }).outputText;
  return 'data:text/javascript,' + encodeURIComponent(js);
}

const {specimens, ui} = await import(moduleURL(readFileSync('src/content.ts','utf8')));

// Fonts rasterize differently on Windows and Linux. Compare both renders in
// the same browser. Reconstruct the pre-scale source for shallow Actions
// checkouts and verify its exact SHA-256 against debee1c before executing it.
async function checkTextures(page) {
  const original = readFileSync('src/lib/covers.ts','utf8').replaceAll('\r','')
    .replace(', scale = 1)', ')')
    .replace('Math.round(840 * scale)', '840')
    .replace('Math.round(560 * scale)', '560')
    .replace('  if (scale !== 1) ctx.scale(scale, scale);\n', '');
  assert.equal(createHash('sha256').update(original).digest('hex'),
    '8d5b0d2268bac0cdc5e712624f7705e10b4287d7d0bfaec73a7e299745c115a1','debee1c cover reference');
  const chunk = readdirSync('dist/assets').find(name => /^covers-.*\.js$/.test(name));
  assert.ok(chunk,'missing cover module');
  const hashes = await page.evaluate(async ({before, after, items}) => {
    const modules = await Promise.all([import(before), import(after)]);
    await Promise.all([document.fonts.load('400 47px "Newsreader Variable"'),
      document.fonts.load('500 28px "Geist Mono Variable"', '1234')]);
    const result = [];
    for (const item of items) {
      const pair = [];
      for (const {drawCover} of modules) {
        const canvas = document.createElement('canvas');
        drawCover(canvas, item);
        const bytes = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
        const hash = await crypto.subtle.digest('SHA-256', bytes);
        pair.push(Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join(''));
      }
      result.push(pair);
    }
    return result;
  }, {before:moduleURL(original), after:'/assets/'+chunk, items:specimens});
  hashes.forEach(([old, current], i) => {
    assert.equal(current,old,specimens[i].slug + ' default-scale cover pixels');
    console.log('PASS unchanged cover',specimens[i].slug,current);
  });
}

function titleSnapshot() {
  const h1 = document.querySelector('.case h1');
  const slot = document.querySelector('.case .cover-window').getBoundingClientRect();
  const walker = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const lines = new Set(), overlap = [], clipped = [];
  let title = '';
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const el = node.parentElement;
    if (!el || el.closest('script,style,noscript,[hidden],.landing')) continue;
    const inTitle = h1.contains(node);
    if (!inTitle && !node.textContent.trim()) continue;
    range.selectNodeContents(node);
    const boxes = Array.from(range.getClientRects());
    let visible = true;
    for (let parent=el;parent;parent=parent.parentElement) {
      const css = getComputedStyle(parent);
      if (css.opacity === '0' || css.visibility !== 'visible' || css.display === 'none') visible=false;
      if (!inTitle) continue;
      if (css.opacity !== '1' || !visible) clipped.push(node.textContent);
      const clip = parent.getBoundingClientRect();
      for (const r of boxes) {
        if ((css.overflowX !== 'visible' && (r.left < clip.left-1 || r.right > clip.right+1)) ||
            (css.overflowY !== 'visible' && (r.top < clip.top-1 || r.bottom > clip.bottom+1)))
          clipped.push(node.textContent);
      }
    }
    if (!visible) continue;
    if (inTitle && node.textContent.trim()) {
      if (!boxes.length) clipped.push(node.textContent);
      title += ' ' + node.textContent.trim();
    }
    for (const r of boxes) {
      if (!r.width || !r.height) continue;
      if (inTitle) {
        lines.add(Math.round(r.y));
        if (r.left < 0 || r.right > innerWidth || r.top < document.querySelector('.topbar').getBoundingClientRect().bottom ||
            r.bottom > innerHeight) clipped.push(node.textContent);
      }
      if (r.right>slot.left && r.left<slot.right && r.top<slot.bottom && r.bottom>slot.top)
        overlap.push(node.textContent);
    }
  }
  return {title:title.trim(), count:lines.size, clipped, overlap, y:scrollY,
    em:parseFloat(getComputedStyle(h1).fontSize), width:slot.width, height:slot.height};
}

async function checkTitle(page, item) {
  const label = item.slug+' '+page.viewportSize().width;
  const result = await page.evaluate(titleSnapshot);
  assert.equal(result.y,0,label+' arrival at the top');
  // During a shelf trip the hidden landing remains mounted for the return.
  assert.equal(await page.locator('article.case h1').count(),1);
  assert.equal(await page.locator('h1:visible').count(),1);
  assert.equal(await page.locator('article.case h1').textContent(),item.title);
  assert.equal(result.title,item.title,label+' visible title');
  assert.deepEqual(result.clipped,[],label+' clipped title');
  assert.deepEqual(result.overlap,[],label+' text over the pill');
  assert.ok(result.count >= 1 && result.count <= 2,label+' title lines');
  assert.ok(Math.abs(result.width-2.2*result.em)<1 && Math.abs(result.height-result.em)<1,label+' pill size');
}

function position(y) {
  scrollTo(0,y);
  return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

function inspectCover() {
  const frame = document.querySelector('.case .cover-window');
  const art = frame.querySelector('canvas'), band = document.querySelector('.case-screen figcaption');
  const box = frame.getBoundingClientRect(), image = art.getBoundingClientRect(), caption = band.getBoundingClientRect();
  const header = document.querySelector('.topbar').getBoundingClientRect();
  const width = document.documentElement.clientWidth;
  return {
    error:Math.max(Math.abs(box.left),Math.abs(box.top),Math.abs(box.right-width),Math.abs(box.bottom-innerHeight)),
    inside:image.left>=-1 && image.top>=header.bottom-1 && image.right<=width+1 && image.bottom<=caption.top+1,
    aspect:image.width/image.height, pixels:art.width, needed:image.width*devicePixelRatio, cssWidth:image.width,
    fit:Math.min(width,(caption.top-header.bottom)*1.5),
    text:band.textContent, shown:getComputedStyle(band).opacity==='1' && caption.bottom<=innerHeight+1 && caption.width>=band.scrollWidth-1,
  };
}

async function checkOpening(page, item, index) {
  const label = item.slug+' '+page.viewportSize().width;
  await checkTitle(page,item);
  const run = await page.evaluate(() => document.querySelector('.case-pin').getBoundingClientRect().height-innerHeight);
  assert.ok(Math.abs(run-.8*page.viewportSize().height)<1,label+' pin length');
  for (let step=0;step<20;step++) {
    await page.evaluate(position,run*step/10);
    const overlaps = await page.evaluate(() => {
      const cover = document.querySelector('.cover-window').getBoundingClientRect();
      const walker = document.createTreeWalker(document.querySelector('.case-lede'),NodeFilter.SHOW_TEXT);
      const range = document.createRange(), touched = [];
      while (walker.nextNode()) {
        if (!walker.currentNode.textContent.trim()) continue;
        range.selectNodeContents(walker.currentNode);
        for (const b of range.getClientRects()) {
          if (Math.min(b.right,cover.right,innerWidth)>Math.max(b.left,cover.left,0) &&
              Math.min(b.bottom,cover.bottom,innerHeight)>Math.max(b.top,cover.top,0))
            touched.push(walker.currentNode.textContent);
        }
      }
      return touched;
    });
    assert.deepEqual(overlaps,[],label+' lede over cover at '+step/10);
    if (step===8) {
      const f = await page.evaluate(inspectCover);
      assert.ok(f.error<=2 && f.inside && Math.abs(f.aspect-1.5)<.001,label+' full bleed '+JSON.stringify(f));
      assert.ok(f.pixels>=f.needed-.01 && Math.abs(f.cssWidth-f.fit)<2,label+' artwork resolution');
      assert.ok(f.shown,label+' caption hidden or cut');
      assert.equal(f.text,ui.coverCaption(index,item),label+' caption');
    }
  }
}

function railSnapshot() {
  const headings = [...document.querySelectorAll('.reading section > h2')];
  const line = document.querySelector('.evidence-rail i');
  const rect = line.getBoundingClientRect();
  const levels = headings.map(h => {
    const r = h.getBoundingClientRect();
    return r.y + r.height/2;
  });
  const dots = headings.flatMap((h,i) => {
    const dot = h.querySelector('i');
    if (!dot || !dot.getClientRects().length) return [];
    const r = dot.getBoundingClientRect();
    return [{size:[r.width,r.height], error:Math.max(Math.abs(r.y+r.height/2-levels[i]),
      Math.abs(r.x+r.width/2-rect.x-.5)), fill:getComputedStyle(dot).backgroundColor}];
  });
  const lime = [...document.querySelectorAll('body *')].filter(el => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom<=0 || r.top>=innerHeight || r.right<=0 || r.left>=innerWidth ||
        !el.checkVisibility({opacityProperty:true, visibilityProperty:true})) return false;
    const css = getComputedStyle(el);
    return ['color','backgroundColor','borderTopColor','borderBottomColor','borderLeftColor',
      'borderRightColor','fill','stroke','outlineColor'].some(key=>css[key]==='rgb(215, 242, 100)');
  });
  const head = innerHeight*.6;
  return {head,levels,dots,width:rect.width,y:rect.y,end:rect.bottom,lime:lime.length,
    dash:getComputedStyle(line).backgroundImage,
    active:[...document.querySelectorAll('.case-body nav [aria-current="location"]')].map(a=>a.hash),
    expected:headings.filter((_,i)=>levels[i]<=head).slice(-1).map(h=>'#'+h.parentElement.id)};
}

async function checkGuide(page,motion) {
  const wide = page.viewportSize().width>=900;
  const points = await page.evaluate(() => {
    const levels = [...document.querySelectorAll('.reading h2')].map(h => {
      const r=h.getBoundingClientRect();
      return scrollY+r.y+r.height/2-innerHeight*.6;
    });
    return [levels[0]+5, (levels[0]+levels[1])/2, levels[1]+8, levels[2]+8, levels[3]+8];
  });
  for (const y of points) {
    await page.evaluate(position,y);
    const s = await page.evaluate(railSnapshot);
    assert.deepEqual(s.active,s.expected,'nav current location');
    assert.ok(s.lime<=4,'lime budget '+s.lime);
    assert.equal(s.dots.length,wide ? 4 : 0,'dot count');
    if (!wide) { assert.equal(s.width,0,'phone rail'); continue; }
    assert.equal(s.width,1);
    assert.match(s.dash,/repeating-linear-gradient.*7px.*14px/);
    const end = motion ? Math.min(s.levels[3],Math.max(s.levels[0],s.head)) : s.levels[3];
    assert.ok(Math.abs(s.end-end)<=2 && Math.abs(s.y-s.levels[0])<=2,'rail end '+JSON.stringify(s));
    s.dots.forEach((dot,i) => {
      assert.deepEqual(dot.size,[7,7]);
      assert.ok(dot.error<=1,'dot off heading '+i);
      const passed = !motion || s.levels[i]<=s.head;
      assert.equal(dot.fill, !passed ? 'rgb(233, 227, 208)' : i===3 ? 'rgb(215, 242, 100)' : 'rgb(23, 82, 54)',
        'dot fill '+i);
    });
  }
}

function wordSnapshot() {
  const text = document.querySelector('#question p');
  const words = [...text.querySelectorAll('span')];
  const luminance = css => css.match(/\d+/g).slice(0,3).reduce((l,v,i) => {
    const c=Number(v)/255;
    return l + [.2126,.7152,.0722][i] * (c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  },0);
  let ground = text;
  while (getComputedStyle(ground).backgroundColor==='rgba(0, 0, 0, 0)') ground=ground.parentElement;
  const paper = luminance(getComputedStyle(ground).backgroundColor);
  const tones = words.map(word => getComputedStyle(word).color);
  const contrast = Math.min(...tones.map(tone=>(paper+.05)/(luminance(tone)+.05)));
  return {text:text.textContent,tones:[...new Set(tones)],contrast,words:words.length,
    size:getComputedStyle(text).fontSize};
}
const deep = 'rgb(13, 53, 35)';
async function checkReading(page,item,motion) {
  const bounds = await page.locator('#question p').evaluate(el => {
    const r=el.getBoundingClientRect();
    return {start:scrollY+r.top-innerHeight*.55, height:r.height};
  });
  if (motion) {
    await page.evaluate(position,bounds.start-24);
    await page.waitForTimeout(180);
  }
  const before = await page.evaluate(wordSnapshot);
  assert.equal(before.text,item.inquiry,item.slug+' inquiry text');
  assert.equal(before.words,item.inquiry.split(/\s+/).length);
  assert.equal(before.size,page.viewportSize().width>=900?'28px':'22px');
  assert.ok(before.contrast>=4.5,'resting contrast '+before.contrast);
  if (motion) {
    assert.equal(before.tones.length,1);
    assert.notEqual(before.tones[0],deep,'reading starts light');
    await page.evaluate(position,bounds.start+bounds.height/2);
    await page.waitForTimeout(180);
    assert.deepEqual((await page.evaluate(wordSnapshot)).tones,[deep,before.tones[0]],'partial read');
    await page.evaluate(position,bounds.start+bounds.height+32);
    await page.waitForTimeout(180);
    assert.deepEqual((await page.evaluate(wordSnapshot)).tones,[deep],'finished reading');
  } else assert.deepEqual(before.tones,[deep],'full ink in still layout');
  return before.contrast;
}

async function checkStill(page, item) {
  const layout = await page.evaluate(() => {
    const article=document.querySelector('article.case');
    const title=article.querySelector('h1'), lede=article.querySelector('.case-title > .rise');
    const sleeve=article.querySelector(':scope > figure .sleeve');
    const rect=sleeve.getBoundingClientRect(), image=sleeve.querySelector('canvas').getBoundingClientRect();
    const body=article.querySelector('.case-body');
    return {pin:!!article.querySelector('.case-pin, .case-screen'), title:title.textContent,
      ordered:[title,lede,sleeve,body].every((el,i,nodes)=> !i ||
        (nodes[i-1].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)),
      aspect:image.width/image.height,
      inside:image.left>=rect.left-1 && image.right<=rect.right+1 && image.top>=rect.top-1 &&
        image.bottom<=rect.bottom+1 && rect.left>=0 && rect.right<=innerWidth};
  });
  assert.ok(layout.ordered && !layout.pin && layout.title===item.title,'still layout order');
  assert.ok(layout.inside && Math.abs(layout.aspect-1.5)<.001,'still cover cropped '+JSON.stringify(layout));
}

let videos = 0;
async function checkPlayback(page,motion) {
  const clips = page.locator('article.case video');
  const count = await clips.count();
  videos += count;
  if (!count) return;
  const paused = () => clips.evaluateAll(nodes => nodes.every(v=>v.paused));
  if (!motion) assert.ok(await paused(),'still video playing');
  await page.evaluate(position,0);
  await page.evaluate(() => {
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.ok(await paused(),'hidden video playing');
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.evaluate(position,1e6);
  await page.waitForTimeout(100);
  assert.ok(await clips.evaluateAll(nodes => nodes.every(v => v.getBoundingClientRect().bottom<=0)));
  assert.ok(await paused(),'off-screen video playing');
}

async function layouts(browser) {
  for (const [width,height,mode] of [[1440,900,'motion'],[1024,768,'motion'],[390,844,'phone'],
      [1440,900,'reduced'],[1440,900,'no-script']]) {
    const motion = mode==='motion';
    const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:width===1024?1.5:1,
      reducedMotion:mode==='reduced'?'reduce':'no-preference', javaScriptEnabled:mode!=='no-script'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    try {
      for (const [i,item] of specimens.entries()) {
        await page.goto(base+'/work/'+item.slug);
        await page.evaluate(()=>document.fonts.ready);
        if (motion) await page.locator('.case-screen').waitFor();
        assert.equal(await page.locator('.case [data-cover]').count(),1,'only one cover');
        if (motion) await checkOpening(page,item,i);
        else await checkStill(page,item);
        const contrast = await checkReading(page,item,motion);
        if (mode!=='no-script') await checkGuide(page,motion);
        else {
          const rail = await page.evaluate(railSnapshot);
          assert.equal(rail.dots.length,4);
          assert.ok(Math.abs(rail.end-rail.levels[3])<=2,'rail without JavaScript');
        }
        await checkPlayback(page,motion);
        assert.deepEqual(errors,[],item.slug+' scroll errors');
        console.log('PASS',mode,width,item.slug,'cover, lede, reading and rail, contrast',contrast.toFixed(3));
      }
    } finally { await page.close(); }
  }
  console.log('PASS video visibility, saw', videos, 'case videos');
}

async function shelfTrips(page) {
  await page.evaluate(() => {
    const remember = () => {
      window.departure={y:scrollY,slug:document.querySelector('.archive-stage').dataset.front};
    };
    document.addEventListener('keydown',e=>{if(e.key==='Enter') remember();},true);
    document.addEventListener('click',e=>{if(e.target.closest('.archive-stage .sheet-links')) remember();},true);
  });
  for (const action of ['Enter','click']) {
    if (action==='Enter') await shelfRise(page);
    else {
      await page.locator('.archive-stage .sheet-links a').first().click();
      await page.waitForURL('**/work/*');
      await page.locator('article.case.is-in h1').waitFor();
      await page.waitForFunction(()=>document.querySelector('article.case h1 span').getAnimations().length===0);
    }
    const departure = await page.evaluate(()=>window.departure);
    assert.equal(new URL(page.url()).pathname,'/work/'+departure.slug);
    await checkTitle(page,specimens.find(item=>item.slug===departure.slug));
    if (action==='Enter') await page.keyboard.press('Escape');
    else await page.locator('article.case > .textlink').click();
    await page.waitForURL('**/#specimens');
    await page.locator('.archive-stage[data-mode="shelf"]').waitFor();
    await page.waitForFunction(({slug,y})=>document.querySelector('.archive-stage').dataset.front===slug &&
      Math.abs(scrollY-y)<=2,departure);
    console.log('PASS shelf',action,action==='Enter'?'Escape':'All work',departure);
  }
}

let browser;
try {
  checkShards();
  browser = await chromium.launch();
  const home = await browser.newPage({viewport:{width:1440,height:900}});
  await home.addInitScript(specimenVisit);
  await home.goto(base);
  const paths = await home.locator('.plate-cover').evaluateAll(links => links.map(a => a.pathname));
  assert.ok(paths.length > 0 && paths.every(path => path.startsWith('/work/')));
  for (const path of paths) {
    await Promise.all([{width:390,height:844},{width:1440,height:900}].map(viewport => checkDirect(browser,path,viewport)));
  }
  await shelfTrips(home);
  await checkTextures(home);
  await home.close();
  await layouts(browser);
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
