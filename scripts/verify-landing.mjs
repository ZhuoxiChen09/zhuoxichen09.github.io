// Browser check for the landing. Run after `npm run build`:
//   node scripts/verify-landing.mjs
// Needs Playwright with a Chromium build:
//   npm i -D playwright
//   npx playwright install chromium
// It serves dist/ with `vite preview`, then checks:
//  1. Frozen film: with reduced motion and at 390 px, the name, every proof value,
//     every specimen link, every role, education and contact are on the page.
//  2. No horizontal scroll at 1440, 1024 or 390.
//  3. Specimen round trip: open the front specimen and come back to the same front object.
//  4. /cv renders text and no canvas or video.
// Values come from src/content.ts, so the check follows the content.
import { preview } from 'vite';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync('src/content.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const content = await import('data:text/javascript,' + encodeURIComponent(source));

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.error('Playwright is missing. Run: npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}

const port = 4179;
const base = 'http://localhost:' + port;
const server = await preview({ preview: { port, strictPort: true } });
const stop = () => new Promise((resolve) => server.httpServer.close(resolve));

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(base + '/')).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('vite preview did not start on ' + base);
}

let failures = 0;
function check(ok, message) {
  console.log((ok ? 'PASS ' : 'FAIL ') + message);
  if (!ok) failures++;
}

async function frozen(browser, label, options) {
  const page = await browser.newPage(options);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  const found = await page.evaluate(() => {
    const visible = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    const main = document.querySelector('main');
    return {
      text: main.innerText,
      links: [...main.querySelectorAll('a')].filter(visible).map((a) => a.getAttribute('href')),
      allLinks: [...main.querySelectorAll('a')].map((a) => a.getAttribute('href')),
      h1: [...document.querySelectorAll('h1')].map((h) => h.textContent),
      overflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
  // innerText reflects CSS text-transform, so compare case-insensitively.
  const text = found.text.toLowerCase();
  const has = (s) => text.includes(String(s).toLowerCase());
  check(found.h1.some((h) => h.includes(content.person.legalName)), `${label}: name in an h1`);
  const proofMissing = content.proof.filter((p) => !has(p.value) || !found.links.includes(p.href));
  check(!proofMissing.length, `${label}: six proof values shown as links` + (proofMissing.length ? ' · missing ' + proofMissing.map((p) => p.value).join(', ') : ''));
  const specMissing = content.specimens.filter((s) => !found.allLinks.includes('/work/' + s.slug));
  check(!specMissing.length, `${label}: six specimen links` + (specMissing.length ? ' · missing ' + specMissing.map((s) => s.slug).join(', ') : ''));
  const roleMissing = content.experience.filter((r) => !has(r.org) || !has(r.dates));
  check(!roleMissing.length, `${label}: every role with its dates` + (roleMissing.length ? ' · missing ' + roleMissing.map((r) => r.org).join(', ') : ''));
  check(has(content.education.school), `${label}: education`);
  check(content.socials.every((s) => found.links.includes(s.href)), `${label}: contact links`);
  check(found.overflow <= 0, `${label}: no horizontal scroll (${found.overflow}px)`);
  check(!errors.length, `${label}: no page errors` + (errors.length ? ' · ' + errors[0] : ''));
  await page.close();
}

async function arrivalGap(browser) {
  for (const [width, height] of [[900,768], [1024,768], [1280,800], [1440,900]]) {
    const page = await browser.newPage({ viewport: {width, height}, reducedMotion: 'no-preference' });
    await page.goto(base+'/?debug');
    await page.locator('.film[data-stage="on"]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    const gap = await page.evaluate(() => {
      const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
      const canvas = document.querySelector('.print-stage'), gl = canvas.getContext('webgl2');
      const left = rect('.name-left .name-type'), right = rect('.name-right .name-type');
      const dpr = canvas.width/canvas.clientWidth;
      const top = Math.floor(dpr*Math.min(left.top,right.top));
      const bottom = Math.ceil(dpr*Math.max(left.bottom,right.bottom));
      const pixels = new Uint8Array(canvas.width*(bottom-top)*4);
      window.__stage.probe();
      gl.readPixels(0,canvas.height-bottom,canvas.width,bottom-top,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      let first = Infinity, last = -Infinity;
      for (let i=3; i<pixels.length; i+=4) if (pixels[i]) {
        const x = ((i-3)/4)%canvas.width;
        first = Math.min(first,x); last = Math.max(last,x);
      }
      return Number.isFinite(first) ? Math.min(first/dpr-left.right,right.left-(last+1)/dpr) : -1;
    });
    check(gap >= 16, width + 'px: smallest name–figure gap ' + gap.toFixed(2) + 'px');
    await page.close();
  }
}

async function bustChecks(browser) {
  const bin = readFileSync('dist/media/bust.bin');
  const json = readFileSync('dist/media/bust.json');
  const info = JSON.parse(json);
  check(bin.length === info.bytes && bin.length <= 1_800_000 && json.length < 6_000_000,
    'processed bust and framing: ' + bin.length + ' + ' + json.length + ' bytes');
  const packed = gunzipSync(bin);
  const names = ['left-temple','left-cheek','left-collar','right-temple','right-cheek','right-collar'];
  // Locate the actual GPU vertices independently, within the half-step quantization error.
  const indices = names.map(name => {
    const encoded = info.anchors[name].p.map((v,k) => Math.round((v-info.bounds.min[k])*65535 /
      (info.bounds.max[k]-info.bounds.min[k])));
    for (let i = 0; i < packed.readUInt32LE(4); i++)
      if (encoded.every((v,k) => packed.readUInt16LE(16+i*12+k*2) === v)) return i;
    throw new Error('Anchor missing from the delivery mesh: ' + name);
  });
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype;
    const locate = proto.getUniformLocation, draw = proto.drawElements;
    const probe = window.bustProbe = {};
    proto.getUniformLocation = function(program, name) {
      const location = locate.call(this, program, name);
      if (this.canvas.classList.contains('print-stage') && location) {
        if (name === 'uView') probe.lit = program;
        if (name === 'uRect') probe.print = program;
      }
      return location;
    };
    proto.drawElements = function(...args) {
      if (!probe.vao && this.canvas.classList.contains('print-stage') &&
          this.getParameter(this.CURRENT_PROGRAM) === probe.lit) {
        probe.vao = this.getParameter(this.VERTEX_ARRAY_BINDING);
        probe.depth = this.getParameter(this.DEPTH_BITS);
      }
      return draw.apply(this,args);
    };
  });
  await page.goto(base, {waitUntil:'networkidle'});
  await page.locator('.film[data-source="mesh"][data-stage="on"]').waitFor();
  check(await page.evaluate(() => window.bustProbe.depth >= 16), 'lit target depth-tests the front surface against the back');
  const bytes = await page.evaluate(() => [...performance.getEntriesByType('navigation'),
    ...performance.getEntriesByType('resource')].reduce((sum,e) => sum + e.transferSize, 0));
  check(bytes >= bin.length && bytes <= 4_000_000, 'cold desktop first load: ' + bytes + ' transfer bytes');
  await page.locator('.opening').evaluate(el => scrollTo(0,(el.offsetHeight-innerHeight)*.61));
  for (const x of [20,1420]) {
    await page.mouse.move(x,400);
    await page.waitForFunction(sign => {
      const {lit} = window.bustProbe, gl = document.querySelector('.print-stage').getContext('webgl2');
      return gl.getUniform(lit, gl.getUniformLocation(lit,'uTurn')) * sign > .15;
    }, x < 720 ? -1 : 1);
    const result = await page.evaluate(indices => {
      const {lit,print,vao} = window.bustProbe;
      const gl = document.querySelector('.print-stage').getContext('webgl2');
      const get = (program,name) => gl.getUniform(program, gl.getUniformLocation(program,name));
      const viewport = get(print,'uViewport'), canvas = gl.canvas.getBoundingClientRect();
      // Transform feedback runs the shipped vertex shader on the live vertex array.
      // Read back the clip positions and normals without using the JS deform twin.
      const program = gl.createProgram();
      const vs = gl.getAttachedShaders(lit).find(s => gl.getShaderParameter(s,gl.SHADER_TYPE) === gl.VERTEX_SHADER);
      gl.attachShader(program,vs);
      const fs = gl.createShader(gl.FRAGMENT_SHADER);
      gl.shaderSource(fs,'#version 300 es\nprecision mediump float; out vec4 c; void main(){c=vec4(1.);}');
      gl.compileShader(fs);
      gl.attachShader(program,fs);
      gl.transformFeedbackVaryings(program,['gl_Position','normal','world'],gl.INTERLEAVED_ATTRIBS);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      for (const key of ['uMin','uExtent']) gl.uniform3fv(gl.getUniformLocation(program,key),get(lit,key));
      gl.uniform1f(gl.getUniformLocation(program,'uTurn'),get(lit,'uTurn'));
      gl.uniformMatrix4fv(gl.getUniformLocation(program,'uView'),false,get(lit,'uView'));
      gl.bindVertexArray(vao);
      const buffer = gl.createBuffer();
      const values = new Float32Array(indices.length*10);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buffer);
      gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,values.byteLength,gl.STREAM_READ);
      gl.enable(gl.RASTERIZER_DISCARD);
      gl.beginTransformFeedback(gl.POINTS);
      for (const i of indices) gl.drawArrays(gl.POINTS,i,1);
      gl.endTransformFeedback();
      gl.disable(gl.RASTERIZER_DISCARD);
      gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,values);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);
      gl.bindVertexArray(null);
      gl.useProgram(print);
      gl.deleteBuffer(buffer);
      gl.deleteShader(fs); gl.deleteProgram(program);
      const svg = document.querySelector('.pin-leaders').getBoundingClientRect();
      const labels = document.querySelectorAll('.proof-pins li');
      let pixels = 0, opacity = 0;
      document.querySelectorAll('.pin-leaders g').forEach((group,i) => {
        const dot = group.querySelector('circle'), k = i*10, w = values[k+3];
        const x = (1+values[k]/w)*viewport[0]/2, y = (1-values[k+1]/w)*viewport[1]/2;
        pixels = Math.max(pixels,Math.hypot(svg.x+dot.cx.baseVal.value-(canvas.x+x*canvas.width/viewport[0]),
          svg.y+dot.cy.baseVal.value-(canvas.y+y*canvas.height/viewport[1])));
        const eye = [-values[k+7], -values[k+8], get(lit,'uDistance')-values[k+9]];
        const n = values.subarray(k+4,k+7);
        const facing = eye.reduce((dot,v,j) => dot+v*n[j],0)/(Math.hypot(...eye)*Math.hypot(...n));
        const t = Math.min(1,Math.max(0,(facing-.08)/.32));
        opacity = Math.max(opacity,Math.abs(Number(getComputedStyle(labels[i]).opacity)-(.42+.58*t*t*(3-2*t))));
      });
      return {pixels,opacity};
    }, indices);
    check(result.pixels < .1 && result.opacity < .001,
      'six pins during ' + (x<720?'left':'right') + ' turn: GPU error ' + result.pixels.toFixed(3) +
      'px, label opacity error ' + result.opacity.toFixed(5));
  }
  await page.evaluate(() => document.querySelector('.print-stage').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await page.locator('.film[data-stage="still"][data-source="still"]').waitFor();
  check(await page.locator('#portrait-mount img').evaluate(img => img.naturalWidth > 0 &&
    img.src.endsWith('bust-fallback.webp') && getComputedStyle(img).opacity === '1'), 'lost context: printed bust in flow');
  await page.close();

  for (const mode of ['reduced','phone','no WebGL2','invalid mesh','HTTP-decoded mesh']) {
    const page = await browser.newPage({viewport:{width:mode==='phone'?390:1440,height:900},
      reducedMotion:mode==='reduced'?'reduce':'no-preference'});
    if (mode === 'no WebGL2') await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        return type === 'webgl2' ? null : get.call(this,type,...args);
      };
    });
    let requested = false;
    await page.route('**/bust.bin', route => {
      requested = true;
      return route.fulfill({body:mode==='HTTP-decoded mesh'?packed:Buffer.from('damaged')});
    });
    await page.goto(base,{waitUntil:'networkidle'});
    const live = mode === 'HTTP-decoded mesh';
    await page.locator('.film[data-source="'+(live?'mesh':'still')+'"]').waitFor();
    check(requested === (live || mode==='invalid mesh') &&
      await page.locator('#portrait-mount img').evaluate(el => el.complete && el.naturalWidth > 0),
      mode + ': ' + (live?'mesh rendered':'poster in flow'));
    await page.close();
  }
}

async function shelfTitles(browser) {
  const page = await browser.newPage({ viewport: {width:1440, height:900}, reducedMotion:'no-preference' });
  await page.goto(base);
  await page.locator('.work-runway').evaluate(el => el.scrollIntoView());
  await page.locator('#specimens[data-shelf="live"] .archive-canvas').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
  const steps = await page.evaluate(async (count) => {
    const runway = document.querySelector('.work-runway');
    const stick = document.querySelector('.work-stick');
    const stage = document.querySelector('.archive-stage');
    const h3 = stage.querySelector('h3');
    const top = scrollY + runway.getBoundingClientRect().top - parseFloat(getComputedStyle(stick).top);
    const travel = runway.offsetHeight - stick.offsetHeight;
    const results = [];
    for (let i = 0; i < count; i++) {
      scrollTo(0, top + i * travel / (count - 1));
      await new Promise(resolve => setTimeout(resolve, 80));
      const clip = h3.getBoundingClientRect();
      const layers = [...h3.querySelectorAll('.roll > span')].filter(layer => {
        if (!layer.checkVisibility({opacityProperty:true, visibilityProperty:true}) || Number(getComputedStyle(layer).opacity) <= .1) return false;
        return [...layer.querySelectorAll('.ch')].some(letter => {
          const r = letter.getBoundingClientRect();
          return r.right > clip.left && r.left < clip.right && r.bottom > clip.top && r.top < clip.bottom;
        });
      });
      results.push({front:stage.dataset.front, layers:layers.length});
    }
    return results;
  }, content.specimens.length);
  steps.forEach(({front,layers}, i) =>
    check(layers <= 1, 'shelf title step ' + (i+1) + ': ' + layers + ' visible layers (' + front + ')'));
  const stage = page.locator('.archive-stage');
  const last = content.specimens.at(-1);
  await page.waitForFunction(slug => document.querySelector('.archive-stage').dataset.front === slug, last.slug);
  await stage.locator('h3').evaluate(async el => {
    await Promise.allSettled(el.getAnimations({subtree:true}).map(animation => animation.finished));
  });
  const title = (await stage.locator('h3').textContent()).replaceAll('\u00a0', ' ').trim();
  check(title === last.title, 'settled shelf title matches ' + last.slug + ': ' + title);
  await stage.locator('.sheet-links a').first().focus();
  await page.keyboard.press('Shift+Tab');
  const ring = await stage.locator('h3 a').evaluate(link => {
    const css = getComputedStyle(link);
    const extent = parseFloat(css.outlineOffset) + parseFloat(css.outlineWidth);
    const box = link.getBoundingClientRect();
    if (!link.matches(':focus-visible') || css.outlineStyle === 'none' || extent <= 0) return false;
    for (let parent = link.parentElement; parent; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      const r = parent.getBoundingClientRect();
      const margin = parseFloat(style.overflowClipMargin) || 0;
      if (style.overflowX !== 'visible' && (box.left - extent < r.left - margin || box.right + extent > r.right + margin)) return false;
      if (style.overflowY !== 'visible' && (box.top - extent < r.top - margin || box.bottom + extent > r.bottom + margin)) return false;
    }
    return box.left >= extent && box.top >= extent && box.right + extent <= innerWidth && box.bottom + extent <= innerHeight;
  });
  check(ring, 'shelf title: keyboard focus outline fits its visible area');
  await page.emulateMedia({reducedMotion:'reduce'});
  const plate = page.locator('#plate-' + last.slug + ' h3');
  check(await plate.innerText() === last.title && await plate.evaluate(el => !el.getAnimations({subtree:true}).length),
    'reduced-motion plate title is immediate');
  await page.close();
}

async function limeBudget(browser, width, height) {
  const page = await browser.newPage({viewport:{width,height}, reducedMotion:'no-preference'});
  await page.goto(base, {waitUntil:'networkidle'});
  const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  let maximum = 0;
  for (let step = 0; step < end + height; step += height) {
    const y = Math.min(step, end);
    await page.evaluate(y => scrollTo(0,y), y);
    await page.waitForTimeout(120);
    const matches = await page.evaluate(() => {
      const lime = 'rgb(215, 242, 100)';
      const found = [];
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight ||
          !el.checkVisibility({opacityProperty:true, visibilityProperty:true})) continue;
        const css = getComputedStyle(el);
        const properties = ['color','backgroundColor','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','outlineColor'];
        if (el instanceof SVGElement) properties.push('stroke','fill');
        if (!properties.some(key => css[key] === lime)) continue;
        const parent = el.closest('section[id], header');
        const name = (parent?.id ? '#' + parent.id + ' ' : '') + el.localName +
          (el.id ? '#' + el.id : '') + [...el.classList].map(c => '.' + c).join('');
        found.push(name);
      }
      return found;
    });
    maximum = Math.max(maximum, matches.length);
    if (matches.length > 4) check(false, width + 'px lime at y=' + y + ': ' + matches.length + ' [' + matches.join(', ') + ']');
  }
  check(maximum <= 4, width + 'px: maximum lime elements ' + maximum + ' (budget 4)');
  await page.close();
}

async function overflow(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  let worst = 0;
  for (let y = 0; y < total; y += height) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.waitForTimeout(60);
    worst = Math.max(worst, await page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  }
  check(worst <= 0, `${width}px: no horizontal scroll anywhere (${worst}px)`);
  await page.close();
}

// The pinned index slides under a resting cursor while the reader scrolls.
// Hovering may preview a project but must never move the page.
async function hoverHoldsScroll(browser) {
  const label = 'index hover';
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.locator('#specimens').evaluate(el => el.scrollIntoView());
  await page.waitForSelector('#specimens[data-shelf="live"] .archive-canvas');
  await page.waitForTimeout(800);
  const before = await page.evaluate(() => scrollY);
  const last = content.specimens.length - 1;
  await page.locator('.work-index a').nth(last).hover();
  await page.waitForTimeout(900);
  const after = await page.evaluate(() => scrollY);
  const front = await page.getAttribute('.archive-stage', 'data-front');
  check(Math.abs(after - before) <= 2, label + ': page stayed put (' + before + ' → ' + after + ')');
  check(front === content.specimens[last].slug, label + ': previewed ' + front);
  await page.close();
}

async function asidePrint(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const locate = gl.getUniformLocation;
    const write = gl.uniform4f;
    const rectangles = new WeakSet();
    gl.getUniformLocation = function(program, name) {
      const location = locate.call(this, program, name);
      if (name === 'uRect' && location && this.canvas.classList.contains('print-stage')) rectangles.add(location);
      return location;
    };
    gl.uniform4f = function(location, x, y, w, h) {
      if (rectangles.has(location)) window.printRect = {x,y,w,h};
      return write.call(this,location,x,y,w,h);
    };
  });
  await page.goto(base, {waitUntil:'networkidle'});
  await page.locator('#aside').evaluate(el => el.scrollIntoView());
  await page.waitForTimeout(1100);
  const bounds = await page.evaluate(() => {
    const box = s => document.querySelector(s).getBoundingClientRect();
    const dock = box('[data-dock="aside"]');
    const print = window.printRect;
    return {
      error: Math.max(Math.abs(dock.x-print.x),Math.abs(dock.y-print.y),Math.abs(dock.width-print.w),Math.abs(dock.height-print.h)),
      header: print.y-box('.topbar').bottom, heading: box('#aside h2').left-print.x-print.w,
    };
  });
  check(bounds.error < 2 && bounds.header >= 0 && bounds.heading >= 0,
    'Aside print: dock error ' + bounds.error.toFixed(2) + 'px, header clearance ' + bounds.header.toFixed(2) +
    'px, heading clearance ' + bounds.heading.toFixed(2) + 'px');
  await page.close();
}

async function restoredLanding(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(() => {
    window.landingFrames = [];
    function sample() {
      const film = document.querySelector('.film');
      const shelf = document.querySelector('.archive-stage');
      if (shelf && film) window.landingFrames.push({
        y: scrollY, front: shelf.dataset.front, stage: film.dataset.stage, docked: film.dataset.docked,
        pin: Number(getComputedStyle(document.querySelector('.proof-pins li')).opacity),
        opening: document.querySelector('.opening').getBoundingClientRect().bottom > 0,
      });
      if (window.landingFrames.length < 120) requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  await page.goto(base, {waitUntil:'networkidle'});
  for (const scene of ['measure','shelf','experience']) {
    const y = await page.evaluate(scene => {
      if (scene === 'measure') {
        const opening = document.querySelector('.opening');
        return Math.round((opening.offsetHeight - innerHeight) * .61);
      }
      const selector = scene === 'shelf' ? '.work-runway' : '#experience';
      const r = document.querySelector(selector).getBoundingClientRect();
      const stick = document.querySelector('.work-stick');
      const offset = scene === 'shelf' ? .62 * (r.height - stick.offsetHeight) - parseFloat(getComputedStyle(stick).top) : r.height * .4;
      return Math.round(scrollY + r.top + offset);
    }, scene);
    await page.evaluate(y => scrollTo(0, y), y);
    await page.waitForTimeout(1200);
    const front = await page.locator('.archive-stage').getAttribute('data-front');
    const pin = await page.locator('.proof-pins li').first().evaluate(el => Number(getComputedStyle(el).opacity));
    await page.reload({waitUntil:'networkidle'});
    await page.waitForFunction(() => window.landingFrames.length >= 10);
    const frames = await page.evaluate(() => window.landingFrames);
    const opening = scene === 'measure';
    const bad = frames.find(f => Math.abs(f.y-y) > 2 || f.opening !== opening || f.stage !== 'on' ||
      f.docked !== String(!opening) || Math.abs(f.pin - pin) > .01 || (scene === 'shelf' && f.front !== front));
    check(!bad, 'reload ' + scene + ': first frame at ' + frames[0].y + 'px; ' +
      (bad ? 'unexpected ' + JSON.stringify(bad) : 'stage, pins and shelf restored'));
  }
  await page.close();
}

async function invalidReload(browser, malformed) {
  const label = malformed ? 'malformed JSON' : 'wrong pin count';
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base, {waitUntil:'networkidle'});
  await page.locator('.film[data-stage="on"]').waitFor();
  await page.evaluate(malformed => {
    // Obtain the current saved shape from the real writer, then replace its
    // pagehide write with the corrupt record on this reload only.
    scrollTo(0, 100);
    dispatchEvent(new PageTransitionEvent('pagehide'));
    const saved = JSON.parse(sessionStorage.getItem('landing-position'));
    saved.pins.push(saved.pins[0]);
    scrollTo(0, 0);
    addEventListener('pagehide', () => sessionStorage.setItem('landing-position',
      malformed ? '{' : JSON.stringify(saved)), {once:true});
  }, malformed);
  await page.reload({waitUntil:'networkidle'});
  const healthy = await page.waitForFunction(() => {
    const canvas = document.querySelector('.film[data-stage="on"]:not([data-resuming]) .print-stage');
    const name = document.querySelectorAll('.name-type');
    const visible = el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.left >= 0 && r.top >= 0 &&
        r.right <= innerWidth && r.bottom <= innerHeight &&
        el.checkVisibility({opacityProperty:true, visibilityProperty:true});
    };
    // The stage writes the dial transform on each print frame.
    return canvas && visible(canvas) && document.querySelector('.heading-needle').style.transform &&
      document.querySelector('#portrait-mount img')?.naturalWidth > 0 &&
      name.length === 2 && [...name].every(visible);
  }, undefined, {timeout:5000}).then(() => true, () => false);
  check(!errors.length && healthy && await page.evaluate(() => sessionStorage.getItem('landing-position') === null),
    'reload ' + label + ': discarded record, running portrait stage and visible name' +
    (errors.length ? ' · ' + errors.join(' / ') : ''));
  await page.close();
}

async function reducedReload(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(base, {waitUntil:'networkidle'});
  await page.locator('.film[data-stage="on"]').waitFor();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('.film[data-stage="still"]').waitFor();
  const y = await page.locator('#experience').evaluate(el => {
    el.scrollIntoView();
    return scrollY;
  });
  // An unloading document can stop matching media queries before pagehide.
  // Reproduce that timing without changing the next document's preference.
  await page.evaluate(() => {
    addEventListener('pagehide', () => {
      const match = window.matchMedia.bind(window);
      window.matchMedia = query => match(query.includes('prefers-reduced-motion') ? 'not all' : query);
    }, {capture:true, once:true});
  });
  await page.reload({waitUntil:'networkidle'});
  const restored = await page.evaluate(() => ({
    reduced: JSON.parse(sessionStorage.getItem('landing-position'))?.reduced,
    stage: document.querySelector('.film').dataset.stage,
    y: scrollY,
  }));
  check(restored.reduced === true && restored.stage === 'still' && Math.abs(restored.y-y) <= 2,
    'reload reduced motion: saved active preference and restored still position (' + y + ' → ' + restored.y + ')');
  await page.close();
}

async function clientOnlyReload(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.route(base + '/', async route => {
    const response = await route.fetch();
    const head = (await response.text()).split('<body>')[0];
    await route.fulfill({response, body:head + '<body><div id="root"></div></body></html>'});
  });
  await page.addInitScript(() => {
    const first = new MutationObserver(() => {
      const title = document.querySelector('.archive-stage h3 a');
      const caption = document.querySelector('.ledger-rail figcaption');
      if (title && caption) {
        window.firstLandingState = {href:title.getAttribute('href'), caption:caption.textContent};
        first.disconnect();
      }
    });
    first.observe(document, {subtree:true, childList:true});
  });
  await page.goto(base, {waitUntil:'networkidle'});
  await page.locator('#specimens[data-shelf="live"] .work-runway').evaluate((el, count) => {
    const stick = el.querySelector('.work-stick');
    scrollTo(0, scrollY + el.getBoundingClientRect().top - parseFloat(getComputedStyle(stick).top) +
      (el.offsetHeight - stick.offsetHeight) / (count - 1));
  }, content.specimens.length);
  const second = content.specimens[1];
  await page.waitForFunction(slug => document.querySelector('.archive-stage').dataset.front === slug, second.slug);
  await page.locator('.ledger-row').nth(1).evaluate(el => el.focus({preventScroll:true}));
  const caption = content.rooms.plate(1, content.experience.length, content.experience[1].org);
  await page.waitForFunction(text => document.querySelector('.ledger-rail figcaption').textContent === text, caption);
  await page.reload({waitUntil:'networkidle'});
  const first = await page.evaluate(() => window.firstLandingState);
  check(first?.href === '/work/' + second.slug && first.caption === caption,
    'client-only reload: first React title and ledger caption match the saved state · ' + JSON.stringify(first));
  await page.close();
}

async function roundTrip(browser, reducedMotion) {
  const label = 'round trip (' + reducedMotion + ')';
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion });
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  const shelf = page.locator('#specimens');
  await shelf.evaluate(el => el.scrollIntoView());
  if (reducedMotion === 'reduce') {
    const item = content.specimens[1];
    check(await page.locator('.archive-canvas').count() === 0, label + ': poster plates without WebGL');
    const index = shelf.locator('.work-index a');
    const hrefs = await index.evaluateAll(links => links.map(link => link.getAttribute('href')));
    check(content.specimens.every((specimen, i) => hrefs[i] === '#plate-' + specimen.slug),
      label + ': still index links to all six plates');
    await index.nth(1).click();
    await page.waitForURL('**/#plate-' + item.slug);
    await page.locator('#plate-' + item.slug + ' .plate-cover').click();
    await page.waitForURL('**/work/' + item.slug);
    await page.locator('article.case.is-in h1').waitFor();
    await page.keyboard.press('Escape');
    await page.waitForURL('**/#plate-' + item.slug);
    const plate = page.locator('#plate-' + item.slug);
    await plate.waitFor({state:'visible'});
    check(await plate.evaluate(el=>Math.abs(el.getBoundingClientRect().top-parseFloat(getComputedStyle(el).scrollMarginTop))<3), label + ': returned to the same poster plate');
    return page.close();
  }
  await page.waitForSelector('#specimens[data-shelf="live"] .archive-canvas');
  await page.waitForTimeout(800);
  await page.locator('.archive-control').focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(900);
  const front = await page.getAttribute('.archive-stage', 'data-front');
  check(front === content.specimens[1].slug, label + ': arrow selected the second project');
  const runwayY = await page.evaluate(() => scrollY);
  await page.keyboard.press('Enter');
  try {
    await page.waitForURL(/\/work\//, { timeout: 8000 });
  } catch {
    check(false, label + ': Enter did not open a case');
    return page.close();
  }
  const opened = new URL(page.url()).pathname;
  await page.waitForTimeout(1200);
  await page.keyboard.press('Escape');
  await page.waitForURL((u) => !/\/work\//.test(u.toString()), { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(2000);
  const back = await page.getAttribute('.archive-stage', 'data-front');
  check(await page.locator('.archive-control').evaluate(el => el === document.activeElement),
    label + ': Escape returned keyboard focus to the shelf');
  const returnedY = await page.evaluate(() => scrollY);
  check(Math.abs(returnedY-runwayY) <= 2, label + ': restored runway scroll (' + runwayY + ' → ' + returnedY + ')');
  check(opened === '/work/' + front && back === front, `${label}: opened ${opened}, returned to ${back}`);
  await page.close();
}

let browser;
try {
  await waitForServer();
  browser = await chromium.launch();
  await bustChecks(browser);
  await invalidReload(browser, false);
  await invalidReload(browser, true);
  await reducedReload(browser);
  await clientOnlyReload(browser);
  await frozen(browser, 'reduced motion 1440', { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await frozen(browser, 'phone 390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await frozen(browser, 'desktop 1440', { viewport: { width: 1440, height: 900 } });
  for (const [w, h] of [[1440, 900], [1024, 768], [390, 844]]) await overflow(browser, w, h);
  await arrivalGap(browser);
  await shelfTitles(browser);
  await limeBudget(browser, 1440, 900);
  await limeBudget(browser, 390, 844);
  await asidePrint(browser);
  await restoredLanding(browser);
  await hoverHoldsScroll(browser);
  await roundTrip(browser, 'no-preference');
  await roundTrip(browser, 'reduce');
  const cv = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await cv.goto(base + '/cv', { waitUntil: 'networkidle' });
  const cvState = await cv.evaluate(() => ({
    text: document.querySelector('main')?.innerText.length ?? 0,
    media: document.querySelectorAll('canvas, video').length,
  }));
  check(cvState.text > 1000 && cvState.media === 0, `/cv: ${cvState.text} chars, ${cvState.media} canvas/video`);
  if (existsSync('dist/cv.pdf')) {
    const [download] = await Promise.all([
      cv.waitForEvent('download'),
      cv.locator('.cv a[download]').click(),
    ]);
    check(download.suggestedFilename() === 'Zhuoxi-Chen-CV.pdf' && !(await download.failure()),
      '/cv: downloads Zhuoxi-Chen-CV.pdf');
  }
  await cv.emulateMedia({ media: 'print' });
  const printInk = await cv.locator('.cv *').evaluateAll(elements => elements
    .filter(el => el.checkVisibility() && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
    .map(el => getComputedStyle(el).color));
  check(printInk.length > 0 && printInk.every(color => color === 'rgb(0, 0, 0)'), '/cv: all printed text uses black ink');
} finally {
  await browser?.close();
  await stop();
}
console.log(failures ? `\n${failures} check(s) failed` : '\nAll landing checks passed');
process.exit(failures ? 1 : 0);
