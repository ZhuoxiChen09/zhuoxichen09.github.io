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
import { withRoomFixture } from './verify-rooms.mjs';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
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

// Pin text sits on the green opening. Composite each label and qualifier
// at its computed opacity before testing the small text threshold.
function measureLabelContrast(labels) {
  const rgb = css => css.match(/\d+/g).slice(0,3).map(Number);
  const luminance = channels => channels.reduce((sum, value, i) => {
    const c = value / 255;
    const linear = c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
    return sum + linear * [.2126, .7152, .0722][i];
  }, 0);
  const ground = rgb(getComputedStyle(labels[0].closest('.opening')).backgroundColor);
  return Math.min(...labels.flatMap(label => {
    const opacity = Number(getComputedStyle(label).opacity);
    return ['.pin-label', 'small'].map(selector => {
      const text = rgb(getComputedStyle(label.querySelector(selector)).color);
      const visible = text.map((v,i) => Math.round(v * opacity + ground[i] * (1 - opacity)));
      return (luminance(visible) + .05) / (luminance(ground) + .05);
    });
  }));
}

async function frozen(browser, label, options) {
  const page = await browser.newPage(options);
  await page.addInitScript(() => {
    window.asideFlashes = [];
    const selectors = ['#aside','[data-dock=aside]'];
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        for (const selector of selectors) {
          if (node.matches?.(selector) || node.querySelector?.(selector)) window.asideFlashes.push(selector);
        }
      }
    }).observe(document, {childList:true, subtree:true});
  });
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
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
  for (const selector of ['#aside','[data-dock=aside]']) {
    check(await page.evaluate(s => !document.querySelector(s) && !window.asideFlashes.includes(s), selector),
      label + ': no ' + selector + ' before or after hydration');
  }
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
  for (const [width, height] of [[900,768], [1024,768], [1280,800], [1440,900], [1920,1080]]) {
    const page = await browser.newPage({ viewport: {width, height}, reducedMotion: 'no-preference' });
    await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
    await page.goto(base+'/?debug');
    await page.locator('.film[data-stage="on"]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => { const f=window.__stage.probe(); return f.intro===1 && !f.band.active; });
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
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  // Preparation normalizes the anatomical chin-to-crown span to one unit.
  // Select the front midline chin, nose tip, crown and a low chest vertex from the delivery mesh.
  const coordinate = (i,k) => info.bounds.min[k] + packed.readUInt16LE(16+i*12+2*k)*
    (info.bounds.max[k]-info.bounds.min[k])/65535;
  const landmarks = [-1,-1,-1,-1], scores = [-Infinity,-Infinity,-Infinity,-Infinity];
  for (let i=0; i<packed.readUInt32LE(4); i++) {
    const x=coordinate(i,0), y=coordinate(i,1), z=coordinate(i,2);
    const rank=[Math.abs(x)<.06 && y>-.25 && y<.03 ? -z : -Infinity,y,
      Math.abs(x)<.06 && Math.abs(y-info.crown+1)<.012 ? -z : -Infinity,-y];
    rank.forEach((v,k)=>{if (v>scores[k]) {scores[k]=v; landmarks[k]=i;}});
  }
  if (landmarks.includes(-1)) throw Error('Missing pose landmark in packed scan');
  await observePrint(page);
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype;
    const locate = proto.getUniformLocation, draw = proto.drawElements, triangle = proto.drawArrays, use = proto.useProgram;
    const probe = window.bustProbe = {openingPoses:[]};
    function sampleWake(gl, frames) {
      const previous = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
      const {buffer,w,h} = probe.field;
      const pixels = new Uint8Array(w*h*4);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,buffer);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      const observed = performance.now()-probe.sweepEnd;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,previous);
      let peak = 0;
      for (let i=0; i<pixels.length; i+=4) peak = Math.max(peak,pixels[i]);
      if (peak/255>=.5 || frames===2) probe.wake = {peak:peak/255,frames,observed};
    }
    addEventListener('pointermove',e => {
      if (probe.drawTimes && probe.sweepEnd===undefined && e.clientX===974) {
        probe.sweepEnd = e.timeStamp;
        probe.frames = 0;
        // The previous eleven inputs can already have raised the field.
        // Read the resident texture before waiting for another full mesh draw.
        if (probe.field) sampleWake(document.querySelector('.print-stage').getContext('webgl2'),0);
      }
    });
    proto.useProgram = function(program) {
      if (this.canvas.classList.contains('print-stage')) probe.active = program;
      return use.call(this,program);
    };
    proto.getUniformLocation = function(program, name) {
      const location = locate.call(this, program, name);
      if (this.canvas.classList.contains('print-stage') && location) {
        if (name === 'uView') probe.lit = program;
        if (name === 'uRect') probe.print = program;
        if (name === 'uHistory') probe.trail = program;
      }
      return location;
    };
    proto.drawElements = function(...args) {
      if (!probe.vao && this.canvas.classList.contains('print-stage') &&
          this.getParameter(this.CURRENT_PROGRAM) === probe.lit) {
        probe.vao = this.getParameter(this.VERTEX_ARRAY_BINDING);
        probe.scene = this.getParameter(this.DRAW_FRAMEBUFFER_BINDING);
        probe.depth = this.getParameter(this.DEPTH_BITS);
      }
      if (probe.record && this.canvas.classList.contains('print-stage')) {
        const yaw = this.getUniform(probe.active, locate.call(this,probe.active,'uTurn'));
        const pitch = this.getUniform(probe.active,locate.call(this,probe.active,'uPitch'));
        const roll=this.getUniform(probe.active,locate.call(this,probe.active,'uRoll'));
        const key = locate.call(this,probe.active,'uKey');
        const light = key && Array.from(this.getUniform(probe.active,key));
        probe.draws.push({lit:probe.active===probe.lit, yaw, pitch, roll, light, width:this.getParameter(this.VIEWPORT)[2]});
      }
      return draw.apply(this,args);
    };
    proto.drawArrays = function(...args) {
      if (probe.record && probe.active === probe.print && this.canvas.classList.contains('print-stage'))
        probe.scissor = this.isEnabled(this.SCISSOR_TEST);
      const trailDraw = probe.sweeping && probe.active === probe.trail && this.canvas.classList.contains('print-stage');
      const started = trailDraw ? performance.now() : 0;
      const result = triangle.apply(this,args);
      if (probe.openingPoses && probe.lit && this.canvas.classList.contains('print-stage') && probe.active===probe.print && !this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)) {
        const uniform=(p,key)=>this.getUniform(p,locate.call(this,p,key));
        const reveal=uniform(probe.print,'uIntro')<1, scan=uniform(probe.print,'uScan')>=0;
        const time = uniform(probe.print,'uTime')*1000;
        if (probe.holdEnd === undefined && probe.openingPoses.length && !reveal && !scan)
          probe.holdEnd = time;
        if (probe.holdEnd !== undefined && !probe.breathSix) {
          const elapsed = time-probe.holdEnd;
          const yaw = uniform(probe.lit,'uTurn');
          if (elapsed >= 2000) probe.breathTwo ??= {elapsed,yaw};
          if (elapsed >= 6000) probe.breathSix = {elapsed,yaw};
        }
        if (reveal || scan) probe.openingPoses.push({reveal,scan,
          angles:['uTurn','uPitch','uRoll'].map(key=>uniform(probe.lit,key))});
      }
      if (trailDraw) probe.drawTimes?.push(started);
      if (trailDraw && !probe.wake) {
        const [, ,w,h] = this.getParameter(this.VIEWPORT);
        probe.field = {w,h,buffer:this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)};
        if (started>probe.sweepEnd) sampleWake(this,++probe.frames);
      }
      return result;
    };
  });
  await page.goto(base+'/?debug', {waitUntil:'networkidle'});
  await page.locator('.film[data-source="mesh"][data-stage="on"]').waitFor();
  check(await page.evaluate(() => window.bustProbe.depth >= 16), 'lit target depth-tests the front surface against the back');
  const bytes = await page.evaluate(() => [...performance.getEntriesByType('navigation'),
    ...performance.getEntriesByType('resource')].reduce((sum,e) => sum + e.transferSize, 0));
  check(bytes >= bin.length && bytes <= 4_000_000, 'cold desktop first load: ' + bytes + ' transfer bytes');
  await printChecks(page,indices,landmarks);
  await page.locator('.opening').evaluate(el => scrollTo(0,(el.offsetHeight-innerHeight)*.61));
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.proof-readout')).opacity)>.99);
  const neutral=await page.evaluate(async()=>{
    const gl=document.querySelector('.print-stage').getContext('webgl2'), {lit}=window.bustProbe;
    const read=()=>['uTurn','uPitch','uRoll'].map(key=>gl.getUniform(lit,gl.getUniformLocation(lit,key)));
    const eye=window.__stage.probe().eyeY;
    const center=()=>dispatchEvent(new PointerEvent('pointermove',{clientX:innerWidth/2,clientY:eye,pointerType:'mouse'}));
    center();
    const start=performance.now();
    do { await window.nextPrint(); } while (document.timeline.currentTime-start<5000);
    const frames=[read()];
    center();
    for (let i=0;i<4;i++) {await window.nextPrint();frames.push(read());}
    return frames;
  });
  check(neutral.flat().every(v=>Math.abs(v)<=.002),'Measure stays front-on when its centred pointer wakes: '+JSON.stringify(neutral));
  const contrast = await page.locator('.proof-pins li').evaluateAll(measureLabelContrast);
  check(contrast >= 4.5, 'Measure: resting labels and qualifiers ' + contrast.toFixed(3) + ':1');
  const readoutClear = await page.evaluate(() => {
    const { keepOutPainted } = window.__stage.probe();
    const canvas = document.querySelector('.print-stage'), gl = canvas.getContext('webgl2');
    const rect = document.querySelector('.proof-readout').getBoundingClientRect();
    const x = Math.floor(rect.left), y = Math.floor(rect.top);
    const w = Math.ceil(rect.right)-x, h = Math.ceil(rect.bottom)-y;
    const pixels = new Uint8Array(w*h*4);
    gl.readPixels(x,canvas.height-y-h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    return keepOutPainted===0 && !pixels.some((v,i) => i%4===3 && v!==0);
  });
  check(readoutClear,'Measure: the evidence caption clears the printed chest');
  for (const x of [20,1420]) {
    await page.mouse.move(x,400);
    await page.waitForFunction(sign => {
      const {lit} = window.bustProbe, gl = document.querySelector('.print-stage').getContext('webgl2');
      return gl.getUniform(lit, gl.getUniformLocation(lit,'uTurn')) * sign > .15;
    }, x < 720 ? -1 : 1);
    const result = await pinProjection(page,indices);
    check(result.pixels < .1 && result.opacity < .001,
      'six pins during ' + (x<720?'left':'right') + ' turn: GPU error ' + result.pixels.toFixed(3) +
      'px, label opacity error ' + result.opacity.toFixed(5));
    check(result.markers && result.leaders<.001,'six lime ring-and-dot pairs, leader opacity error '+result.leaders.toFixed(5));
  }
  // Reuse the independent GPU corner projection with Character preferred on Measure.
  await page.getByRole('button',{name:'Character',exact:true}).click();
  await page.waitForFunction(()=>document.documentElement.dataset.model==='character' && document.querySelector('.film').dataset.print==='specimen');
  await rolledCorners(page,indices);
  await page.getByRole('button',{name:'Specimen',exact:true}).click();
  await page.evaluate(() => document.querySelector('.print-stage').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await page.locator('.film[data-stage="still"][data-source="still"]').waitFor();
  await page.waitForFunction(() => document.querySelector('#portrait-mount img').currentSrc.endsWith('bust-still-324.webp'));
  await checkStillBoxes(page, 'lost context', 1);
  check(await page.locator('#portrait-mount img').evaluate(img => getComputedStyle(img).opacity === '1'),
    'lost context: printed bust in flow');
  await page.close();

  for (const mode of ['reduced','phone','no WebGL2','invalid mesh','link failure','HTTP-decoded mesh']) {
    const page = await browser.newPage({viewport:{width:mode==='phone'?390:1440,height:900},
      reducedMotion:mode==='reduced'?'reduce':'no-preference'});
    await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
    if (mode === 'no WebGL2') await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        return type === 'webgl2' ? null : get.call(this,type,...args);
      };
    });
    if (mode === 'link failure') await page.addInitScript(() => {
      const proto = WebGL2RenderingContext.prototype, attach = proto.attachShader, query = proto.getProgramParameter;
      proto.attachShader = function(program, shader) {
        if (this.canvas.classList.contains('print-stage') && this.getShaderParameter(shader,this.SHADER_TYPE)===this.FRAGMENT_SHADER) {
          return;
        }
        return attach.call(this,program,shader);
      };
      proto.getProgramParameter = function(program,key) {
        const value = query.call(this,program,key);
        if (this.canvas.classList.contains('print-stage') && key===this.LINK_STATUS && !value)
          window.failedStageLink = true;
        return value;
      };
    });
    let requested = false;
    await page.route('**/bust.bin', route => {
      requested = true;
      return route.fulfill({body:mode==='HTTP-decoded mesh' || mode==='link failure' ? packed : Buffer.from('damaged')});
    });
    await page.goto(base,{waitUntil:'networkidle'});
    const live = mode === 'HTTP-decoded mesh';
    if (mode === 'link failure') await page.waitForFunction(() => window.failedStageLink &&
      !document.querySelector('.film').hasAttribute('data-mesh-progress'));
    await page.locator('.film[data-source="'+(live?'mesh':'still')+'"]').waitFor();
    check(requested === (live || mode==='invalid mesh' || mode==='link failure') &&
      await page.locator('#portrait-mount img').evaluate(el => el.complete && el.naturalWidth > 0),
      mode + ': ' + (live?'mesh rendered':'poster in flow'));
    await page.close();
  }
}


async function posterEdges(page) {
  const poster = page.locator('#portrait-mount img');
  await poster.evaluate(img => img.decode());
  // Two mattes isolate the ink alpha from its color, including CSS compositing.
  const captures = [];
  for (const matte of ['black','white']) {
    await poster.evaluate((img,color) => img.parentElement.style.backgroundColor=color,matte);
    captures.push((await poster.screenshot()).toString('base64'));
  }
  await poster.evaluate(img => img.parentElement.style.removeProperty('background-color'));
  return page.evaluate(async captures => {
    const [black,white] = await Promise.all(captures.map(async data => {
      const image = new Image();
      image.src = 'data:image/png;base64,'+data;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width=image.width; canvas.height=image.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image,0,0);
      return ctx.getImageData(0,0,image.width,image.height);
    }));
    function mean(x0,x1,y0,y1) {
      let alpha=0, count=0;
      for (let y=Math.ceil(y0*black.height); y<y1*black.height; y++) {
        for (let x=Math.ceil(x0*black.width); x<x1*black.width; x++) {
          const i=4*(y*black.width+x);
          alpha += 1-(white.data[i]-black.data[i])/255;
          count++;
        }
      }
      return alpha/count;
    }
    // Compare the cut sides at chest height and the foot across its full width.
    const chest = mean(.35,.65,.80,.94);
    return {left:mean(0,.06,.80,.94)/chest, right:mean(.94,1,.80,.94)/chest,
      bottom:mean(0,1,.97,1)/mean(0,1,.35,.65)};
  },captures);
}

const look = ts.transpileModule(readFileSync('src/stage/engine/look.ts','utf8'), {
  compilerOptions: {module:ts.ModuleKind.ESNext},
}).outputText;
const {INKS} = await import('data:text/javascript,' + encodeURIComponent(look));

async function posterFiles(browser) {
  const page = await browser.newPage();
  for (const file of readdirSync('public/media').filter(name => /^bust-.*\.webp$/.test(name))) {
    // Highest supported base row measured on the uncropped mesh print.
    const cutRows = {216:261, 270:326, 324:392, 540:653, 700:847, 900:1090};
    const result = await page.evaluate(async ({data, inks, cutRows}) => {
      const img = new Image();
      img.src = 'data:image/webp;base64,' + data;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img,0,0);
      const pixels = ctx.getImageData(0,0,img.width,img.height).data;
      let opaque = 0, partial = 0, offInk = 0;
      for (let i=0; i<pixels.length; i+=4) {
        if (!pixels[i+3]) continue;
        if (pixels[i+3] !== 255) partial++;
        else opaque++;
        if (!inks.some(rgb => rgb.every((v,k) => v === pixels[i+k]))) offInk++;
      }
      const cut = cutRows[img.width];
      let belowCut = 0, bottomDots = 0;
      for (let x=0; x<img.width; x++) {
        for (let y=cut+1; y<img.height; y++) belowCut += Number(pixels[(y*img.width+x)*4+3]>0);
        if (x>.3*img.width && x<.7*img.width && pixels[(cut*img.width+x)*4+3]) bottomDots++;
      }
      return {opaque,partial,offInk,width:img.width,cut,belowCut,bottomDots};
    }, {data:readFileSync('public/media/'+file).toString('base64'), inks:Object.values(INKS), cutRows});
    check(result.cut && !result.belowCut && result.bottomDots>0 && result.bottomDots<.3*result.width,
      file+' ordered foot at the mesh cut: '+JSON.stringify(result));
    check(result.opaque>0 && !result.partial && !result.offInk, file+' decoded print: '+JSON.stringify(result));
  }
  await page.close();
}

async function checkStillBoxes(page, label, dpr) {
  for (const img of await page.locator('#portrait-mount img, img.film-still').all()) {
    await img.evaluate(el => el.scrollIntoView({block:'center'}));
    await img.evaluate(el => el.decode());
    const box = await img.evaluate(async el => {
      const file = new Image();
      file.src = el.currentSrc;
      await file.decode();
      const rect = el.getBoundingClientRect();
      return {css:[rect.width,rect.height], raster:[file.width,file.height],
        attributes:[Number(el.getAttribute('width')),Number(el.getAttribute('height'))], rendering:getComputedStyle(el).imageRendering,
        file:new URL(file.src).pathname, room:el.closest('[data-dock]').dataset.dock};
    });
    if (box.css[0]<200) {
      check(box.file==='/media/bust-fallback.webp', label+' '+box.room+' small portrait');
      continue;
    }
    check(box.css.every((v,i)=>v===box.raster[i] && v===box.attributes[i]) && box.rendering==='pixelated',
      label+' '+box.room+' native portrait: '+JSON.stringify(box));
    if (dpr===1) {
      const shot = (await img.screenshot()).toString('base64');
      const result = await img.evaluate(async (el,{shot,inks}) => {
        const image = new Image();
        image.src = 'data:image/png;base64,'+shot;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width=image.width; canvas.height=image.height;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(image,0,0);
        const x=Math.floor(image.width*.48), y=Math.floor(image.height*.25);
        const pixels=ctx.getImageData(x,y,Math.floor(.18*image.width),Math.floor(.19*image.height)).data;
        let off=0;
        for(let i=0;i<pixels.length;i+=4) {
          if (!inks.some(rgb=>rgb.every((v,k)=>v===pixels[i+k]))) off++;
        }
        return off/(pixels.length/4);
      },{shot,inks:Object.values(INKS)});
      check(result<=.01,label+' '+box.room+' off-ink face pixels: '+(100*result).toFixed(3)+'%');
    }
  }
}

async function heroPrint(page) {
  return page.locator('#portrait-mount img').evaluate(async img => {
    await img.decode();
    const file = new Image();
    file.src = img.currentSrc;
    await file.decode();
    const {x,y,width,height} = img.closest('.dock').getBoundingClientRect();
    return {box:{x,y,width,height}, pixels:[file.width,file.height], file:new URL(file.src).pathname,
      rendering:getComputedStyle(img).imageRendering};
  });
}

async function firstPaint(browser) {
  for (const [width,height] of [[1024,768],[1440,900],[1920,1080]]) {
    const viewport = {width,height};
    const page = await browser.newPage({viewport});
    await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
    let moduleReleased = false;
    await page.route('**/assets/*.js', async route => {
      await new Promise(resolve => setTimeout(resolve,2000));
      moduleReleased = true;
      await route.continue();
    });
    await page.goto(base,{waitUntil:'commit'});
    const first = await heroPrint(page);
    const dockWidth = Math.min(.62*height,.41*width);
    const dockHeight = dockWidth*700/540;
    const expected = {x:(width-dockWidth)/2, y:.93*height-dockHeight, width:dockWidth, height:dockHeight};
    const near = (a,b) => Object.keys(a).every(key => Math.abs(a[key]-b[key])<=1);
    const ratio = first.pixels[0]/first.box.width;
    check(!moduleReleased && near(first.box,expected) && ratio>=.95 && ratio<=1.35 && first.rendering!=='pixelated',
      width+' pre-module motion dock and print: '+JSON.stringify(first));
    await page.locator('.film[data-stage=on]').waitFor();
    const live = await page.locator('[data-dock=arrive]').boundingBox();
    check(live && near(first.box,live),width+' first dock stays in place at stage on: '+JSON.stringify(live));
    await page.close();

    const stillRequests = [];
    for (let visit=1; visit<=3; visit++) {
      // Each new page has its own browser context and empty HTTP cache.
      const cold = await browser.newPage({viewport});
      await cold.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
      cold.on('request', req => {
        const path = new URL(req.url()).pathname;
        if (path.startsWith('/media/bust-still-') && path.endsWith('.webp')) stillRequests.push({visit,path});
      });
      await cold.goto(base,{waitUntil:'networkidle'});
      await cold.locator('.film[data-stage=on]').waitFor();
      await cold.close();
    }
    check(!stillRequests.length,width+' motion still requests over three cold loads: '+JSON.stringify(stillRequests));
  }

  const page = await browser.newPage({viewport:{width:1440,height:900},javaScriptEnabled:false});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await page.goto(base);
  const still = await heroPrint(page);
  check(still.file==='/media/bust-still-324.webp' && still.box.width===still.pixels[0] &&
    still.box.height===still.pixels[1] && still.rendering==='pixelated',
    '1440 without JavaScript: native still hero: '+JSON.stringify(still));
  await page.close();
}

async function stillPosters(browser) {
  for (const [width,height,dpr] of [[1440,900,1],[1024,768,1],[390,844,1],[375,667,1],[390,844,3],[390,844,2]]) {
    const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,
      reducedMotion:width>=900?'reduce':'no-preference'});
    await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base);
    await page.locator('.film[data-stage=still]').waitFor();
    await checkStillBoxes(page,width+' DPR '+dpr,dpr);
    await page.locator('#portrait-mount img').evaluate(el=>el.scrollIntoView({block:'center'}));
    if (dpr===1) {
      const ratios=await posterEdges(page);
      check(Object.values(ratios).every(v=>v>=0 && v<.25),width+' printed edges: '+JSON.stringify(ratios));
    }
    check(!errors.length && await preloadMatches(page),width+' still preload and page errors: '+errors);
    await page.close();
  }
  for (const [width,height] of [[1024,768],[1440,900],[1920,1080],[2560,1440]]) {
    for (const dpr of [1,2]) {
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr});
      await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
      let release;
      const paused=new Promise(resolve=>{release=resolve;});
      await page.route('**/bust.bin',async route=>{await paused;await route.abort();});
      try {
        await page.goto(base,{waitUntil:'domcontentloaded'});
        await page.locator('.film[data-stage=loading]').waitFor();
        const ratio=await page.locator('#portrait-mount img').evaluate(async img=>{
          const file=new Image();file.src=img.currentSrc;await file.decode();
          return file.width/img.getBoundingClientRect().width;
        });
        check(ratio>=.95 && ratio<=1.35 && await preloadMatches(page),
          width+' DPR '+dpr+' loading poster / CSS width: '+ratio);
      } finally {release();await page.close();}
    }
  }
}

function preloadMatches(page) {
  return page.evaluate(()=>{
    const links=[...document.querySelectorAll('link[rel=preload][as=image]')].filter(l=>matchMedia(l.media).matches);
    return links.length===1 && links[0].href===document.querySelector('#portrait-mount img').currentSrc;
  });
}

async function blockedPosters(browser, url = base) {
  const populated = url !== base;
  const docks = populated ? ['arrive','roles','study','aside','letter'] : ['arrive','roles','study','letter'];
  for (const mode of ['reduced', 'phone', 'no-webgl', 'lost-context']) {
    const page = await browser.newPage({
      viewport: mode === 'phone' ? {width:390,height:844} : {width:1440,height:900},
      reducedMotion:mode === 'reduced' ? 'reduce' : 'no-preference',
    });
    await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    if (mode === 'no-webgl') await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        return type === 'webgl2' ? null : get.call(this,type,...args);
      };
    });
    const selector = '#portrait-mount img, img.film-still';
    if (mode === 'lost-context') {
      await page.goto(url);
      await page.locator('.film[data-stage=on]').waitFor();
      await page.route('**/bust-*.webp*', route => route.abort());
      await page.evaluate(selector => {
        document.querySelector('.print-stage').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
        for (const img of document.querySelectorAll(selector)) {
          for (const source of img.closest('picture')?.querySelectorAll('source') ?? []) source.srcset += '?retry';
          img.src = '/media/bust-fallback.webp?retry';
        }
      }, selector);
    } else if (populated) {
      // The fixture is client-only. Block every poster before its first render.
      await page.route('**/bust-*.webp*', route => route.abort());
      await page.goto(url, {waitUntil:'networkidle'});
    } else {
      await page.route('**/bust-*.webp*', route => route.abort());
      // Hold hydration until the prerendered hero has genuinely failed.
      let resume;
      const paused = new Promise(resolve => { resume = resolve; });
      await page.route('**/assets/*.js', async route => { await paused; await route.continue(); });
      const navigation = page.goto(base);
      await page.waitForFunction(() => {
        const img = document.querySelector('#portrait-mount img');
        return img && img.complete && !img.naturalWidth;
      });
      resume();
      await navigation;
    }
    await page.locator('.film[data-stage=still]').waitFor();
    const images = page.locator(selector);
    const boxes = await images.evaluateAll(imgs => imgs.map(img => ({
      dock:img.closest('[data-dock]').dataset.dock,
      opacity:getComputedStyle(img).opacity, height:img.getBoundingClientRect().height,
    })));
    const named = await page.getByRole('img', {name:content.person.portraitAlt,exact:true}).and(images).count();
    const label = (populated ? 'aside-' : '') + mode;
    check(boxes.length === docks.length && named === boxes.length &&
      boxes.every((b,i) => b.dock === docks[i] && b.opacity === '0' && b.height > 0)
      && errors.length === 0, label + ' blocked poster: ' + JSON.stringify({boxes,named,errors}));
    if (process.env.STAGE_CAPTURES) await page.screenshot({path:process.env.STAGE_CAPTURES+'/poster-'+label+'.png'});
    await page.close();
  }
}

// The screen normally levels its roll while following a pointer. Exercise the two
// extreme corner poses with the full resting roll through the shipped pin projector.
async function rolledCorners(page,indices) {
  const {build}=await import('vite');
  const [bundle]=await build({configFile:false,logLevel:'silent',build:{
    lib:{entry:'src/stage/anchors.ts',formats:['es']},write:false}});
  const url='data:text/javascript;base64,'+Buffer.from(bundle.output[0].code).toString('base64');
  await page.evaluate(async url=>{
    const {measurePins}=await import(url);
    const project=measurePins(document.querySelector('.film'));
    const info=await (await fetch('/media/bust.json')).json();
    window.rollPins=(pose,view)=>project(0,pose.yaw,pose.pitch,pose.roll,pose.chestYaw,info,view);
  },url);
  for (const sign of [-1,1]) {
    const pose={yaw:sign*1.25,pitch:sign*.16,roll:.05,chestYaw:sign*1.25*.36};
    const {pixels}=await pinProjection(page,indices,[],pose);
    check(pixels<=1.5,'opposite corner '+[pose.yaw,pose.pitch,pose.roll]+' six-pin GPU error '+pixels.toFixed(4)+'px');
  }
}

async function pinProjection(page, indices, landmarks = [], corner) {
  return page.evaluate(({indices,landmarks,corner}) => {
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
      for (const key of ['uTurn','uPitch','uRoll','uChestTurn']) gl.uniform1f(gl.getUniformLocation(program,key),get(lit,key));
      gl.uniform2fv(gl.getUniformLocation(program,'uNod'),get(lit,'uNod'));
      gl.uniformMatrix4fv(gl.getUniformLocation(program,'uView'),false,get(lit,'uView'));
      if (corner) {
        const view={matrix:get(lit,'uView'),distance:get(lit,'uDistance'),width:viewport[0],height:viewport[1]};
        window.rollPins(corner,view);
        for (const [key,angle] of Object.entries({uTurn:corner.yaw,uPitch:corner.pitch,uRoll:corner.roll,uChestTurn:corner.chestYaw}))
          gl.uniform1f(gl.getUniformLocation(program,key),angle);
      }
      gl.bindVertexArray(vao);
      const buffer = gl.createBuffer();
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buffer);
      const capture = vertices => {
        const values = new Float32Array(vertices.length*10);
        gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,values.byteLength,gl.STREAM_READ);
        gl.enable(gl.RASTERIZER_DISCARD);
        gl.beginTransformFeedback(gl.POINTS);
        for (const i of vertices) gl.drawArrays(gl.POINTS,i,1);
        gl.endTransformFeedback();
        gl.disable(gl.RASTERIZER_DISCARD);
        gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,values);
        return values;
      };
      const values = capture(indices);
      let anatomy;
      if (landmarks.length) {
        const points = () => {
          const v=capture(landmarks);
          return landmarks.map((_,i)=>[(1+v[10*i]/v[10*i+3])*viewport[0]/2,(1-v[10*i+1]/v[10*i+3])*viewport[1]/2]);
        };
        const rest=points();
        const set=(name,value)=>gl.uniform1f(gl.getUniformLocation(program,name),value);
        set('uPitch',0); const level=points();
        set('uPitch',get(lit,'uPitch')); set('uRoll',0); const upright=points();
        set('uPitch',0); set('uTurn',0); set('uChestTurn',0); const front=points();
        anatomy={noseLift:level[0][1]-rest[0][1],crownLeft:upright[1][0]-rest[1][0],
          noseRight:rest[0][0]-front[0][0],height:rest[2][1]-rest[1][1],
          chestShift:Math.hypot(rest[3][0]-front[3][0],rest[3][1]-front[3][1])};
      }
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);
      gl.bindVertexArray(null);
      gl.useProgram(print);
      gl.deleteBuffer(buffer);
      gl.deleteShader(fs); gl.deleteProgram(program);
      const svg = document.querySelector('.pin-leaders').getBoundingClientRect();
      const labels = document.querySelectorAll('.proof-pins li');
      let pixels = 0, opacity = 0, leaders = 0;
      let markers = true;
      document.querySelectorAll('.pin-leaders g').forEach((group,i) => {
        const dot = group.querySelector('circle'), k = i*10, w = values[k+3];
        const x = (1+values[k]/w)*viewport[0]/2, y = (1-values[k+1]/w)*viewport[1]/2;
        const line = group.querySelector('path'), end = line.getPointAtLength(line.getTotalLength());
        const gpuX = canvas.x+x*canvas.width/viewport[0], gpuY = canvas.y+y*canvas.height/viewport[1];
        pixels = Math.max(pixels,Math.hypot(svg.x+end.x-gpuX, svg.y+end.y-gpuY));
        pixels = Math.max(pixels,Math.hypot(svg.x+dot.cx.baseVal.value-gpuX,svg.y+dot.cy.baseVal.value-gpuY));
        const eye = [-values[k+7], -values[k+8], get(lit,'uDistance')-values[k+9]];
        const n = values.subarray(k+4,k+7);
        const facing = eye.reduce((dot,v,j) => dot+v*n[j],0)/(Math.hypot(...eye)*Math.hypot(...n));
        const t = Math.min(1,Math.max(0,(facing-.08)/.32));
        const label = Math.max(.84, .42 + .58*t*t*(3-2*t));
        opacity = Math.max(opacity,Math.abs(Number(getComputedStyle(labels[i]).opacity)-label));
        leaders = Math.max(leaders,Math.abs(Number(getComputedStyle(line).opacity)-.55*t*t*(3-2*t)));
        const inner = group.querySelector('circle:last-child'), lime = 'rgb(215, 242, 100)';
        markers &&= [dot,inner].every(el => Math.abs(Number(getComputedStyle(el).opacity)-t*t*(3-2*t))<.001) &&
          dot.r.baseVal.value===5.5 && Math.abs(inner.r.baseVal.value-1.6)<.0001 &&
          getComputedStyle(dot).stroke===lime && parseFloat(getComputedStyle(dot).strokeWidth)===1.2 &&
          getComputedStyle(inner).fill===lime;
      });
      return {pixels,opacity,leaders,markers,anatomy};
    }, {indices,landmarks,corner});
}

// Read the submitted uniforms on animation frames. Repeated stationary events
// keep the pointer active even on low-frame-rate software renderers.
async function settle(page, x, y, yaw, pitch) {
  return page.evaluate(async ({x,y,yaw,pitch}) => {
    const gl = document.querySelector('.print-stage').getContext('webgl2'), {lit} = window.bustProbe;
    const angle = name => gl.getUniform(lit,gl.getUniformLocation(lit,name));
    for (let frames=1; frames<=90; frames++) {
      dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y,pointerType:'mouse'}));
      await new Promise(requestAnimationFrame);
      if (Math.abs(angle('uTurn')-yaw)<.0006 && Math.abs(angle('uPitch')-pitch)<.0006) return frames;
    }
    return 0;
  },{x,y,yaw,pitch});
}

// Sample after the default framebuffer draw, before Chromium discards it.
// Measurements use the production shader and the delivered canvas at DPR 1.
async function observePrint(page, frameStep = 0) {
  await page.addInitScript(step => {
    // For short transients, advance the page clock once per presented frame.
    // Software rendering can otherwise skip an entire 28px annulus between samples.
    window.usePrintFrameClock = increment => {
      const raf = requestAnimationFrame.bind(window);
      let time = performance.now(), previous = -1;
      performance.now = () => time;
      window.requestAnimationFrame = callback => raf(timestamp => {
        if (timestamp!==previous) { time+=increment; previous=timestamp; }
        callback(time);
      });
    };
    if (step) window.usePrintFrameClock(step);
    const proto = WebGL2RenderingContext.prototype;
    const draw = proto.drawArrays;
    let pending;
    window.nextPrint = () => new Promise(resolve => { pending = resolve; });
    proto.drawArrays = function(...args) {
      const result = draw.apply(this,args);
      if (pending && this.canvas.classList.contains('print-stage') && !this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)) {
        const resolve = pending;
        pending = undefined;
        resolve(this);
      }
      return result;
    };
    window.printPixels = gl => {
      const bytes = new Uint8Array(gl.canvas.width*gl.canvas.height*4);
      gl.readPixels(0,0,gl.canvas.width,gl.canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      return new Uint32Array(bytes.buffer);
    };
  }, frameStep);
}

async function storeCapture(name, data) {
  if (process.env.STAGE_CAPTURES && data) {
    const {writeFile} = await import('node:fs/promises');
    await writeFile(process.env.STAGE_CAPTURES+'/'+name+'.png',Buffer.from(data.split(',')[1],'base64'));
  }
}

async function dissolvePrint(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await observePrint(page);
  await page.goto(base+'/?debug');
  await page.locator('.film[data-stage=on]').waitFor();
  const samples=[];
  for (const p of [...new Set([.75,.8,.9,...Array.from({length:11},(_,i)=>.7+.03*i)])].sort((a,b)=>a-b)) {
    const result = await page.evaluate(async ({p,save}) => {
      const travel=document.querySelector('.opening').offsetHeight-innerHeight;
      scrollTo(0,Math.round(p*travel));
      await window.nextPrint();
      const gl=await window.nextPrint(), program=gl.getParameter(gl.CURRENT_PROGRAM);
      const pixels=window.printPixels(gl), w=gl.canvas.width, h=gl.canvas.height;
      const cell=Math.round(gl.getUniform(program,gl.getUniformLocation(program,'uCellPx')));
      const palette=new Set([0xffd0e3e9,0xff365217,0xff23350d,0xff64f2d7]);
      let ink=0,other=0,split=0;
      for (let y=0;y<h;y++) for(let x=0;x<w;x++) {
        const value=pixels[y*w+x];
        if (value) {
          if (!palette.has(value)) other++;
          if (!(x%cell) && !(y%cell)) ink++;
        }
        if (pixels[(y-y%cell)*w+x-x%cell]!==value) split++;
      }
      return {ink,other,split,cell,png:save && gl.canvas.toDataURL()};
    },{p,save:Math.abs(p-.8)<1e-6 && Boolean(process.env.STAGE_CAPTURES)});
    const {png,...stats}=result;
    await storeCapture('dissolve-08',png);
    samples.push({p:+p.toFixed(3),...stats});
  }
  check(samples[0].ink>10000 && samples.at(-1).ink===0 && samples.every((s,i)=>!i || s.ink<=samples[i-1].ink),
    'dissolve painted cells: '+samples.map(s=>s.p+'='+s.ink).join(', '));
  check(samples.every(s=>s.split===0 && s.other<=.01*s.ink*s.cell*s.cell),
    'dissolve split cells and off-palette pixels: '+samples.map(s=>[s.split,s.other].join('/')).join(', '));
  await page.close();
}

async function roleBands(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await observePrint(page,40);
  await page.goto(base+'/?debug');
  await page.locator('.film[data-stage=on]').waitFor();
  await page.locator('#experience').evaluate(el=>scrollTo(0,scrollY+el.getBoundingClientRect().top-70));
  await page.locator('.film[data-docked=true]').waitFor();
  for (const index of [1,2,3]) {
    const result = await page.evaluate(async ({index,save}) => {
      // Begin after any preceding pass has finished, on the actual dock.
      const getBand = () => window.__stage.probe().band;
      while (getBand().active) await window.nextPrint();
      const previous = getBand().serial;
      document.querySelectorAll('.ledger-row')[index].focus({preventScroll:true});
      let frames=0, activeFrames=0, entries=0, wasActive=false, png=null, state;
      do {
        const gl=await window.nextPrint();
        state=getBand();
        const program=gl.getParameter(gl.CURRENT_PROGRAM);
        const row=gl.getUniform(program,gl.getUniformLocation(program,'uScan'));
        const active=row>-10000;
        if (active && !wasActive) entries++;
        if (active) {
          const box=document.querySelector('[data-dock=roles]').getBoundingClientRect();
          if (row>=box.top && row<=box.bottom) {
            activeFrames++;
            if (save && !png && row>box.top+box.height*.3) png=gl.canvas.toDataURL();
          }
        }
        wasActive=active;
        frames++;
      } while (frames<90 && (state.serial===previous || state.active));
      return {started:state.serial-previous,entries,reason:state.reason,duration:state.duration,activeFrames,png};
    },{index,save:index===2 && Boolean(process.env.STAGE_CAPTURES)});
    const {png,...stats}=result;
    await storeCapture('experience',png);
    check(stats.started===1 && stats.entries===1 && stats.reason==='role' && stats.duration<=450 && stats.activeFrames>0,
      'Experience role '+index+' scan: '+JSON.stringify(stats));
  }
  await page.close();
}

async function loadingAndReplay(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await observePrint(page,50);
  await page.addInitScript(() => {
    // Split the real delivery file, keeping its headers and content. Hold the
    // second chunk until the loading readout has been inspected.
    const fetch = window.fetch.bind(window);
    window.fetch = async (...args) => {
      const response = await fetch(...args);
      if (!response.url.endsWith('/media/bust.bin')) return response;
      const bytes = new Uint8Array(await response.arrayBuffer()), cut = Math.round(bytes.length*.42);
      return new Response(new ReadableStream({start(controller) {
        controller.enqueue(bytes.slice(0,cut));
        window.finishMesh=()=>{controller.enqueue(bytes.slice(cut)); controller.close();};
      }}), {headers:response.headers});
    };
  });
  await page.goto(base+'/?debug&isolate=intro',{waitUntil:'domcontentloaded'});
  const readout = page.locator('[data-heading]');
  await page.waitForFunction(expected => document.querySelector('[data-heading]')?.textContent===expected,
    'Loading scan · 42%');
  check(await readout.isVisible() && await page.locator('.film[data-stage=loading]').count()===1,
    'streamed mesh readout before first render: '+await readout.innerText());
  if (process.env.STAGE_CAPTURES) await page.screenshot({path:process.env.STAGE_CAPTURES+'/loading.png'});
  const save = Boolean(process.env.STAGE_CAPTURES);
  await page.evaluate(save => {
    window.trackIntro = async () => {
      const samples=[], images=[];
      let previous=-1, band=false;
      for (let frames=0; frames<200; frames++) {
        const gl=await window.nextPrint(), p=gl.getParameter(gl.CURRENT_PROGRAM);
        const u=key=>gl.getUniform(p,gl.getUniformLocation(p,key));
        const progress=u('uIntro');
        if (progress===1 && !samples.length) continue;
        const pixels=window.printPixels(gl);
        let painted=0;
        for (const color of pixels) if (color) painted++;
        samples.push({progress,painted});
        for (const [i,point] of [.3/1.1,.7/1.1,1].entries())
          if (save && previous<point && progress>=point) images[i]=gl.canvas.toDataURL();
        previous=progress;
        if (progress===1) { band=u('uScan')>-10000; break; }
      }
      return {samples,images,band};
    };
    window.introResult=window.trackIntro();
    window.finishMesh();
  },save);
  const first = await page.evaluate(()=>window.introResult);
  for (const [i,png] of first.images.entries()) await storeCapture(['intro-03','intro-07','intro-done'][i],png);
  const replay = page.getByRole('button',{name:content.arrival.replayLabel});
  await page.locator('.arrival-lede a[href="/cv"]').focus();
  await page.keyboard.press('Tab');
  const focus = await replay.evaluate(el=>el.matches(':focus-visible'));
  if (process.env.STAGE_CAPTURES) await page.screenshot({path:process.env.STAGE_CAPTURES+'/replay-focus.png'});
  await page.evaluate(()=>{window.introResult=window.trackIntro();});
  await page.keyboard.press('Enter');
  const second=await page.evaluate(()=>window.introResult);
  for (const [i,run] of [first,second].entries()) {
    const {samples,band}=run, counts=samples.map(s=>s.painted), last=counts.at(-1);
    check(focus && band && counts.length>=3 && counts[0]<last*.05 && last>10000 &&
      counts.every((count,j)=>!j || count>=counts[j-1]),
      (i?'keyboard Replay':'mesh intro')+' painted cells on '+counts.length+' frames: '+counts.join(',')+'; band '+band);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('.film[data-stage=still]').waitFor();
  check(await replay.count()===0,'still layout has no accessible Replay button');
  await page.close();
}

async function printedBand(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await observePrint(page,100);
  await page.goto(base+'/?debug&isolate=scan');
  await page.locator('.film[data-stage=on]').waitFor();
  const result = await page.evaluate(async save => {
    let gl = await window.nextPrint();
    const program = gl.getParameter(gl.CURRENT_PROGRAM);
    const u = gl.getUniformLocation(program,'uScan');
    const rest = window.printPixels(gl);
    const rows = [];
    let png, outside = 0, line = 0, changed = 0, leaks = 0;
    for (let frame=0; u && frame<1800 && rows.length<2; frame++) {
      gl = await window.nextPrint();
      const row = gl.getUniform(program,u);
      if (row<260 || row>740) continue;
      const pixels = window.printPixels(gl);
      for (let i=0; i<pixels.length; i++) {
        const depth = row-(innerHeight-Math.floor(i/innerWidth)-.5);
        if (pixels[i]!==rest[i]) {
          if (depth<0 || depth>=36) outside++;
          else changed++;
        }
        if (depth>=0 && depth<1 && pixels[i]===0xff64f2d7) {
          if (rest[i]!==pixels[i]) line++;
          if (!rest[i]) leaks++;
        }
      }
      rows.push(row);
      if (save && !png) png=gl.canvas.toDataURL();
    }
    return {rows,changed,outside,line,leaks,png};
  },Boolean(process.env.STAGE_CAPTURES));
  const {png,...stats} = result;
  await storeCapture('scan-band',png);
  check(stats.rows[1]>stats.rows[0] && stats.changed>stats.line && !stats.outside && stats.line>0 && !stats.leaks,
    'scan band rows and composited cells: '+JSON.stringify(stats));
  await page.close();
}

async function ringPrint(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await observePrint(page,40);
  await page.goto(base+'/?debug&isolate=ring');
  await page.locator('.film[data-stage=on]').waitFor();
  const point = {x:720,y:495};
  await page.evaluate(async ({point,save}) => {
    const gl = await window.nextPrint(), rest = window.printPixels(gl);
    window.ringResult = (async () => {
      const samples = [];
      let png = null;
      for (let frames=0; frames<120 && samples.length<2; frames++) {
        await window.nextPrint();
        const program = gl.getParameter(gl.CURRENT_PROGRAM);
        const at = name => gl.getUniform(program,gl.getUniformLocation(program,name));
        if (!at('uRingCount')) continue;
        const radius = at('uRings[0]')[2], pixels = window.printPixels(gl);
        let inside = 0, outside = 0, sparks = 0, misplaced = 0, cells = 0;
        for (let i=0; i<pixels.length; i++) {
          const depth = radius-Math.hypot(i%innerWidth+.5-point.x,innerHeight-Math.floor(i/innerWidth)-.5-point.y);
          const band = depth>=0 && depth<28;
          cells += band;
          if (rest[i]===pixels[i]) continue;
          if (band) inside++; else outside++;
          if (pixels[i]===0xff64f2d7 && rest[i]!==0xff64f2d7) {
            sparks++;
            if (depth<0 || depth>3) misplaced++;
          }
        }
        if (inside && radius>28) {
          samples.push({radius,inside,outside,sparks,cells,misplaced});
          if (save && !png) png=gl.canvas.toDataURL();
        }
      }
      return {samples,png};
    })();
  },{point,save:Boolean(process.env.STAGE_CAPTURES)});
  await page.mouse.click(point.x,point.y);
  const {samples,png} = await page.evaluate(() => window.ringResult);
  await storeCapture('ring',png);
  check(samples.length===2 && samples[1].radius>samples[0].radius &&
    samples.every(s=>s.inside>0 && !s.outside && !s.misplaced && s.sparks>0 && s.sparks<=.02*s.cells),
    'click ring, consecutive printed annuli: '+JSON.stringify(samples));
  const limits = await page.evaluate(async () => {
    const hero=document.querySelector('#hero');
    const down=(pointerType,button=0,isPrimary=true) => hero.dispatchEvent(new PointerEvent('pointerdown',
      {bubbles:true,clientX:720,clientY:495,pointerType,button,isPrimary}));
    down('touch'); down('mouse',2); down('pen',0,false);
    hero.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:'Enter'}));
    const excluded=window.__stage.probe().ringSerial;
    for (let i=0;i<4;i++) down('pen');
    const gl=await window.nextPrint(), program=gl.getParameter(gl.CURRENT_PROGRAM);
    return {excluded,total:window.__stage.probe().ringSerial,
      count:gl.getUniform(program,gl.getUniformLocation(program,'uRingCount'))};
  });
  check(limits.excluded===1 && limits.total===5 && limits.count===3,'primary pen and three-ring limit: '+JSON.stringify(limits));
  const cv = page.locator('.arrival-lede a[href="/cv"]');
  const before = await page.evaluate(() => window.__stage.probe().ringSerial);
  await cv.hover();
  await page.mouse.down();
  const after = await page.evaluate(() => window.__stage.probe().ringSerial);
  await page.mouse.up();
  await page.waitForURL('**/cv');
  check(after===before && before===5,'CV opens with '+(after-before)+' new rings');
  await page.close();
}

async function wakePrint(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await observePrint(page);
  await page.goto(base+'/?debug&isolate=wake');
  await page.locator('.film[data-stage=on]').waitFor();
  await page.mouse.move(470,460);
  const captures = Boolean(process.env.STAGE_CAPTURES);
  await page.evaluate(async captures => {
    const gl = await window.nextPrint();
    const rest = window.printPixels(gl);
    const restPng = captures && gl.canvas.toDataURL();
    window.wakeComparison = new Promise(resolve => {
      const end = async event => {
        if (event.clientX!==974) return;
        removeEventListener('pointermove',end);
        const middle = await window.nextPrint(), first = window.printPixels(middle);
        const firstPng = captures && middle.canvas.toDataURL();
        const start = document.timeline.currentTime;
        let frames = 0;
        do { await window.nextPrint(); frames++; } while (document.timeline.currentTime-start < 3000);
        const healed = window.printPixels(gl), healedPng = captures && gl.canvas.toDataURL();
        let near = 0, nearChanged = 0, far = 0, farChanged = 0, finalChanged = 0;
        const {width,height} = gl.canvas;
        for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
          const k = y*width+x;
          const d = Math.hypot(Math.max(470-x,0,x-974),height-y-.5-460);
          if (d<=40) { near++; nearChanged += first[k]!==rest[k]; }
          if (d>160) { far++; farChanged += first[k]!==rest[k]; }
          finalChanged += healed[k]!==rest[k];
        }
        resolve({near:100*nearChanged/near,far:100*farChanged/far,healed:100*finalChanged/rest.length,
          frames,images:[restPng,firstPng,healedPng]});
      };
      addEventListener('pointermove',end);
    });
  },captures);
  const session = await page.context().newCDPSession(page);
  const start = Date.now();
  await Promise.all(Array.from({length:12},async (_,i) => {
    const at = (i+1)*200/12;
    await new Promise(resolve=>setTimeout(resolve,at));
    await session.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:470+(i+1)*42,y:460,timestamp:(start+at)/1000});
  }));
  const {images,...result} = await page.evaluate(() => window.wakeComparison);
  check(result.near>=25 && result.far<=2 && result.healed<=2,'printed 12-move wake (%): '+JSON.stringify(result));
  for (const [i,name] of ['rest','sweep','healed'].entries()) await storeCapture('wake-'+name,images[i]);
  await session.detach();
  await page.close();
}

// Measure only painted pixels. A cell that is displaced across the silhouette counts
// if either render painted it. Net dark-ink coverage distinguishes a visible stroke
// from a rearrangement of isolated screen dots.
function installEffectSampler() {
  window.sampleEffect = (kind,save) => {
    const {changed,withEffects:a,withoutEffects:b,width,height,time,rings} = window.__stage.difference();
    let near=0,far=0,nearDiff=0,farDiff=0,lime=0,painted=0,allDiff=0,inkGain=0;
    const radius = rings[2];
    for (let i=0;i<changed.length;i++) {
      const k=4*i;
      if (!a[k+3] && !b[k+3]) continue;
      painted++; allDiff+=changed[i];
      const x=i%width+.5, y=height-Math.floor(i/width)-.5;
      const distance = kind==='wake' ? Math.hypot(Math.max(470-x,0,x-974),y-460)
        : radius-Math.hypot(x-1100,y-300);
      const inside = kind==='wake' ? distance<=40 : distance>=0 && distance<28;
      if (inside) {
        near++; nearDiff+=changed[i];
        inkGain+=Number(a[k]===13 || a[k]===23)-Number(b[k]===13 || b[k]===23);
        if (a[k]===215 && a[k+1]===242 && a[k+2]===100) lime++;
      } else if (kind==='ring' || distance>160) {
        far++; farDiff+=changed[i];
      }
    }
    return {near:100*nearDiff/Math.max(near,1),far:100*farDiff/Math.max(far,1),painted:near,
      lime:100*lime/Math.max(near,1),all:100*allDiff/Math.max(painted,1),
      inkGain:100*inkGain/Math.max(near,1),time,radius,
      png:save ? document.querySelector('.print-stage').toDataURL() : undefined};
  };
}

async function visitorEffects(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await observePrint(page);
  await page.addInitScript(installEffectSampler);
  await page.goto(base+'/?debug');
  await page.locator('.film[data-stage=on]').waitFor();
  await page.waitForFunction(() => {
    const f=window.__stage.probe();
    return f.intro===1 && !f.band.active;
  });
  const cdp = await page.context().newCDPSession(page);
  const save = Boolean(process.env.STAGE_CAPTURES);
  const settleAt = (x,y) => page.evaluate(async ({x,y}) => {
    const u=(x-720)/720, yaw=1.25*Math.sign(u)*Math.abs(u)**1.3;
    for (let frames=0;frames<180;frames++) {
      dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y,pointerType:'mouse'}));
      await window.nextPrint();
      const f=window.__stage.probe();
      if (Math.abs(f.yaw-yaw)<.001 && Math.abs(f.roll)<.001 && f.wakeMax<.01) return;
    }
    throw Error('Pointer and wake did not settle at '+[x,y]);
  },{x,y});
  await settleAt(470,460);
  await page.evaluate(save => {
    window.visitorWake = new Promise(resolve => {
      const end = async event => {
        if (event.clientX!==974) return;
        removeEventListener('pointermove',end);
        await window.nextPrint();
        const first=window.sampleEffect('wake',save), times=[];
        let last=first.time, now=last;
        do {
          await window.nextPrint();
          now=document.timeline.currentTime;
          times.push(now-last); last=now;
        } while (now-first.time<3000);
        const healed=window.sampleEffect('wake',false);
        times.sort((a,b)=>a-b);
        resolve({first,healed:healed.all,frames:times.length,medianMs:times[Math.floor(times.length/2)]});
      };
      addEventListener('pointermove',end);
    });
  },save);
  const start = Date.now();
  await Promise.all(Array.from({length:12},async (_,i) => {
    const at = (i+1)*200/12;
    await new Promise(resolve=>setTimeout(resolve,at));
    await cdp.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:470+(i+1)*42,y:460,timestamp:(start+at)/1000});
  }));
  const {first:{png,...wake},...decay}=await page.evaluate(()=>window.visitorWake);
  check(wake.painted>0 && wake.near>=25 && wake.far<=2 && decay.healed<=2 && wake.inkGain>=10,
    'visitor wake (%): '+JSON.stringify({...wake,...decay}));
  await storeCapture('visitor-wake',png);
  await settleAt(1100,300);
  await page.evaluate(async save => {
    // Full-frame GPU readback can take longer than the ring's trip across
    // the bust. Sample that same click and shader at 40 ms per drawn frame.
    window.usePrintFrameClock(40);
    await window.nextPrint();
    window.visitorRing = new Promise(resolve => {
      addEventListener('pointerdown', async () => {
        const frames=[]; let best, image;
        do {
          await window.nextPrint();
          const f=window.sampleEffect('ring',false);
          frames.push([f.time,f.radius,f.near,f.far,f.lime,f.inkGain,f.painted]);
          if (f.near>=20 && f.far<=2 && f.lime<=2 && (!best || f.painted*f.near>best.painted*best.near)) {
            best=f;
            if(save) image=document.querySelector('.print-stage').toDataURL();
          }
        } while (frames.length===1 || frames.at(-1)[1]!==undefined);
        resolve({best,frames,image});
      },{once:true});
    });
  },save);
  await page.mouse.click(1100,300);
  const {best,frames,image}=await page.evaluate(()=>window.visitorRing);
  check(best?.near>=20 && best.far<=2 && best.lime<=2 && best.inkGain>=10,
    'visitor ring (%): '+JSON.stringify(best)+' across '+JSON.stringify(frames));
  await storeCapture('visitor-ring',image);
  await cdp.detach();
  await page.close();

  const still = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  await still.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  const errors=[];
  still.on('pageerror',error=>errors.push(error.message));
  await still.goto(base+'/?debug',{waitUntil:'networkidle'});
  await still.mouse.move(470,460);
  await still.mouse.move(974,460,{steps:12});
  await still.mouse.click(1100,300);
  const canvases=await still.locator('canvas').count();
  check(canvases===0 && !errors.length,'reduced-motion wake and click: '+canvases+' canvases, errors '+JSON.stringify(errors));
  await still.close();
}

async function stoneSurface(page, pose) {
  const counts = await page.evaluate(() => {
    const gl = document.querySelector('.print-stage').getContext('webgl2');
    const previous = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,window.bustProbe.scene);
    const pixels = new Uint8Array(gl.canvas.width*gl.canvas.height*4);
    gl.readPixels(0,0,gl.canvas.width,gl.canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,previous);
    let marks = 0, covered = 0;
    for (let i=0; i<pixels.length; i+=4) {
      if (pixels[i+1] || pixels[i+2]) marks++;
      if (pixels[i+3]) covered++;
    }
    return {marks,covered};
  });
  check(counts.covered>0 && counts.marks===0,
    'lit scene at '+pose+': '+counts.marks+' texels with nonzero green or blue ('+counts.covered+' covered)');
}

// Observe the values submitted to the mesh and final composite on both routes.
// A microtask reads the heading after Stage finishes that same draw.
async function recordOpening(page) {
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype;
    const locate = proto.getUniformLocation, uniform = proto.uniform1f, draw = proto.drawArrays;
    const names = new WeakMap(), values = {};
    window.openingFrames = [];
    proto.getUniformLocation = function(program, name) {
      const location = locate.call(this, program, name);
      if (location && this.canvas.classList.contains('print-stage')) names.set(location, name);
      return location;
    };
    proto.uniform1f = function(location, value) {
      const name = names.get(location);
      if (name) values[name] = value;
      uniform.call(this, location, value);
    };
    proto.drawArrays = function(...args) {
      draw.apply(this, args);
      if (values.uTime === undefined || !this.canvas.classList.contains('print-stage') ||
          this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)) return;
      const frame = {time:values.uTime * 1000, hold:values.uIntro < 1 || values.uScan >= 0,
        yaw:values.uTurn, pitch:values.uPitch, roll:values.uRoll};
      queueMicrotask(() => {
        frame.heading = document.querySelector('[data-heading]').textContent;
        window.openingFrames.push(frame);
      });
    };
  });
}

async function parkedPointer(browser) {
  for (const [width,height] of [[1024,768],[1440,900]]) {
    const page = await browser.newPage({viewport:{width,height}});
    await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
    await page.goto(base+'/?debug');
    await page.locator('.film[data-source=mesh]').waitFor();
    const eye = await page.evaluate(() => Math.round(window.__stage.probe().eyeY));
    await page.mouse.move(0, eye);
    await recordOpening(page);
    // The entry module schedules hydration. Send the single event in the gap
    // between evaluating the module and mounting the landing's layout effect.
    await page.route('**/assets/index-*.js', async route => {
      const response = await route.fetch();
      await route.fulfill({response, body:await response.text() + `
        window.preMountMove = !document.querySelector('.film').hasAttribute('data-source');
        dispatchEvent(new PointerEvent('pointermove',{clientX:0,clientY:${eye},pointerType:'mouse'}));`});
    });
    for (const path of ['/', '/?debug']) {
      await page.goto(base+path);
      await page.reload();
      const preMount = await page.evaluate(() => window.preMountMove);
      for (const replay of [false,true]) {
        if (replay) await page.evaluate(eye => {
          window.openingFrames = [];
          document.querySelector('[data-replay]').click();
          dispatchEvent(new PointerEvent('pointermove',{clientX:0,clientY:eye,pointerType:'mouse'}));
        },eye);
        const frames = await page.evaluate(async () => {
          for (let i=0; i<1800; i++) {
            await new Promise(requestAnimationFrame);
            const end = window.openingFrames.find(f => !f.hold);
            if (end && window.openingFrames.at(-1).time-end.time >= 5000) break;
          }
          return window.openingFrames;
        });
        const end = frames.findIndex(f => !f.hold);
        if (end < 1) {
          check(false,width+' '+path+' missing intro hold or release');
          continue;
        }
        const release = frames[end].time;
        const follow = frames.slice(end).filter(f => f.time-release < 3400);
        const rest = frames.slice(end+follow.length);
        const reversal = follow.find((f,i) => f.yaw > (i ? follow[i-1].yaw : .62)+.0001 ||
          !f.heading.endsWith('following you'));
        const wrongReturn = rest.find((f,i) => !f.heading.endsWith('at rest') ||
          (Math.abs(f.yaw-.62) > .05 && f.yaw <= (i ? rest[i-1] : follow.at(-1)).yaw));
        const label = width+' '+path+(replay?' Replay':' reload')+' parked cursor';
        check(preMount && end>0 && !reversal &&
          follow.at(-1).yaw < -1.24 && rest.at(-1)?.time-release>=5000 && !wrongReturn && rest.at(-1).yaw > .55,
          label+' release '+Math.round(release)+' ms, last following yaw '+follow.at(-1).yaw+
          ', first bad frame '+JSON.stringify(reversal ?? wrongReturn ?? null));
        if (process.env.STAGE_CAPTURES) {
          const {writeFile} = await import('node:fs/promises');
          await writeFile(process.env.STAGE_CAPTURES+'/parked-'+width+(path==='/'?'-plain':'-debug')+(replay?'-replay':'-reload')+'.json',
            JSON.stringify(frames));
        }
      }
    }
    await page.close();
  }
}

async function statueMotion(page,eye) {
  await settle(page,1440,eye,1.25,0);
  const opening = await page.evaluate(() => {
    const samples=window.bustProbe.openingPoses;
    window.bustProbe.openingPoses=[];
    return samples;
  });
  const replay = await page.evaluate(async () => {
    const gl=document.querySelector('.print-stage').getContext('webgl2'), {lit}=window.bustProbe;
    document.querySelector('[data-replay]').click();
    dispatchEvent(new PointerEvent('pointermove',{clientX:0,clientY:300,pointerType:'mouse'}));
    let leftRest=false;
    for (let frames=0; frames<360; frames++) {
      await window.nextPrint();
      if (gl.getUniform(lit,gl.getUniformLocation(lit,'uTurn'))<.20) {leftRest=true;break;}
    }
    const samples=window.bustProbe.openingPoses;
    delete window.bustProbe.openingPoses;
    return {samples,leftRest};
  });
  for (const [name,samples] of [['first reveal',opening],['Replay with pointer input',replay.samples]]) {
    const count=samples.filter(f=>f.reveal).length;
    const errors=samples.filter(f=>f.angles.some((v,i)=>Math.abs(v-[.62,.03,.05][i])>.002));
    check(count>0 && samples.some(f=>f.scan) && !errors.length,
      name+': '+count+' reveal frames, '+(samples.length-count)+' band frames, '+errors.length+' moved');
  }
  check(replay.leftRest,'recorded input turns the head after Replay and its scan band');
  await settle(page,0,eye,-1.25,0);
  const idle=await page.evaluate(async eye=>{
    const gl=document.querySelector('.print-stage').getContext('webgl2'), {lit}=window.bustProbe;
    const locations=['uTurn','uPitch','uRoll'].map(key=>gl.getUniformLocation(lit,key));
    dispatchEvent(new PointerEvent('pointermove',{clientX:0,clientY:eye,pointerType:'mouse'}));
    const start=performance.now();
    let frames=0,settled=0,early=0,error=0,observed=0;
    do {
      await window.nextPrint();
      const elapsed=document.timeline.currentTime-start;
      const angles=locations.map(location=>gl.getUniform(lit,location));
      if (elapsed<3400) {
        if (Math.abs(angles[0]+1.25)>.002) early++;
        continue;
      }
      frames++;
      const sine=Math.sin((elapsed-3400)*2*Math.PI/22000);
      const target=[.62+.05*sine,.03+.012*sine,.05];
      const difference=Math.max(...angles.map((v,i)=>Math.abs(v-target[i])));
      if (!settled && difference<=.002) settled=frames;
      if (settled) { error=Math.max(error,difference); observed++; }
    } while (document.timeline.currentTime-start<9400);
    return {settled,frames,early,observed,error};
  },eye);
  check(!idle.early && idle.settled>0 && idle.observed>=2 && idle.error<=.002,
    'return after 3.4 s and follow the 22 s breath: '+JSON.stringify(idle));
}

async function printChecks(page,indices,landmarks) {
  await page.waitForFunction(() => {
    const gl = document.querySelector('.print-stage').getContext('webgl2'), p = window.bustProbe.print;
    return gl.getUniform(p,gl.getUniformLocation(p,'uIntro'))===1 && gl.getUniform(p,gl.getUniformLocation(p,'uScan'))<0;
  });
  const eye = await page.evaluate(() => window.__stage.probe().eyeY);
  const inspect = () => page.evaluate(() => {
    const record = window.bustProbe;
    record.draws = [];
    record.record = true;
    const stats = window.__stage.probe();
    record.record = false;
    const gl = document.querySelector('.print-stage').getContext('webgl2');
    // This page runs at DPR 1. Sample the final composited alpha independently
    // of the layout cache or any rectangles passed to the renderer.
    function painted(x,y,w,h) {
      const data = new Uint8Array(w*h*4);
      gl.readPixels(x,gl.canvas.height-y-h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
      let count = 0;
      for (let i=3; i<data.length; i+=4) if (data[i]) count++;
      return count;
    }
    function inside(selector, pad) {
      const r = document.querySelector(selector).getBoundingClientRect();
      const x = Math.ceil(r.left-pad-.5), y = Math.ceil(r.top-pad-.5);
      return painted(x,y,Math.ceil(r.right+pad-.5)-x,Math.ceil(r.bottom+pad-.5)-y);
    }
    const size = Math.round(.84*stats.headPx);
    const face = new Uint8Array(size*size*4);
    const centerY = stats.faceCenter.y;
    gl.readPixels(Math.round(innerWidth/2-size/2), Math.round(innerHeight-centerY-size/2),size,size,gl.RGBA,gl.UNSIGNED_BYTE,face);
    const count = [0,0], sum = [0,0];
    for (let i=0; i<face.length; i+=4) if (face[i+3]) {
      const half = (i/4)%size < size/2 ? 0 : 1;
      count[half]++; sum[half] += .2126*face[i]+.7152*face[i+1]+.0722*face[i+2];
    }
    const tone = sum.map((v,i) => v/count[i]);
    const dial = document.querySelector('.heading-dial'), matrix = new DOMMatrix(getComputedStyle(dial.querySelector('.heading-needle')).transform);
    const needle = Math.round(Math.atan2(matrix.b,matrix.a)*180/Math.PI);
    const ticks = Array.from(dial.querySelectorAll('.dial-tick'),tick=>{ const t=getComputedStyle(tick).transform, m=new DOMMatrix(t==='none'?undefined:t); return Math.round(Math.atan2(m.b,m.a)*180/Math.PI); });
    const indicator=dial.querySelector('.nod-indicator');
    const nod=indicator ? new DOMMatrix(getComputedStyle(indicator).transform).m42 : null;
    return {stats, breathElapsed:gl.getUniform(record.print,gl.getUniformLocation(record.print,'uTime'))*1000-record.holdEnd, tone, needle,ticks,nod,heading:document.querySelector('[data-heading]').textContent,dialHidden:dial.getAttribute('aria-hidden')==='true', scissor:record.scissor, draws:record.draws,
      chest:painted(Math.floor(gl.canvas.width/2),Math.ceil(innerHeight*.97),1,Math.floor(innerHeight*.03)),
      copy:inside('.arrival-lede',16)+inside('.figure-caption',16),
      names:inside('.name-left',0)+inside('.name-right',0)};
  });
  const breath = await page.evaluate(async () => {
    const probe = window.bustProbe;
    for (let i=0; i<1800 && !probe.breathSix; i++) await window.nextPrint();
    return [probe.breathTwo,probe.breathSix];
  });
  const deadlines = [2000,6000];
  const followsBreath = breath.every((frame,i) => frame && frame.elapsed >= deadlines[i] &&
    Math.abs(frame.yaw - (.62 + .05*Math.sin(frame.elapsed*2*Math.PI/22000))) <= .002);
  const onTime = followsBreath && breath.every((frame,i) => frame.elapsed - deadlines[i] <= 50);
  check(followsBreath && breath[1].elapsed > breath[0].elapsed && (!onTime || breath[1].yaw-breath[0].yaw >= .02),
    'untouched yaw at +2s and +6s: '+JSON.stringify(breath));
  const rest = await inspect();
  const sine = Math.sin(rest.breathElapsed*2*Math.PI/22000);
  const atRest = f => Math.max(Math.abs(f.yaw-(.62+.05*sine)),
    Math.abs(f.pitch-(.03+.012*sine)),Math.abs(f.roll-.05))<=.002;
  check(atRest(rest.stats),'before the first move, rendered yaw/pitch/roll: '+[rest.stats.yaw,rest.stats.pitch,rest.stats.roll]);
  check(rest.dialHidden && rest.needle===Math.round(rest.stats.yaw*180/Math.PI) && rest.nod===-2 && rest.nod===-Math.round(rest.stats.pitch/.16*8) && rest.ticks.join(',')==='-72,0,72' &&
    rest.heading===content.arrival.heading(rest.needle,true),'rest dial: '+[rest.needle,rest.nod,rest.ticks,rest.heading]);
  const {pixels,anatomy}=await pinProjection(page,indices,landmarks);
  check(rest.draws.length===2 && rest.draws.every(d=>Math.abs(d.roll-.05)<.002) && pixels<=1.5,
    'six pins at rest roll against the GPU, both sides: '+pixels.toFixed(4)+'px; pass rolls '+rest.draws.map(d=>d.roll));
  check(anatomy.noseRight>0 && anatomy.noseLift>0 && anatomy.crownLeft>0 && anatomy.chestShift<.01,
    'projected statue pose (CSS px): '+JSON.stringify(anatomy));
  const {faceBox:f, headPx, cells} = rest.stats;
  check(f.cover>0 && f.other<=1,'face print purity and distribution (%): '+JSON.stringify(f));
  check(f.paper>=45 && f.paper<=72 && f.deep>=2 && f.sun<=3,'face paper, deep and sun are in range');
  check(anatomy.height>=500 && anatomy.height<=540 && headPx>=500 && headPx<=540 && cells[0]===1440 && cells[1]===900,
    'projected chin to crown '+anatomy.height.toFixed(2)+' CSS px, hero scale '+headPx+', scene '+cells.join(' × ')+' cells');
  check(rest.chest>0 && rest.scissor===false,'unclipped hero: '+rest.chest+' bottom-column pixels, scissor '+rest.scissor);
  check(rest.copy===0 && rest.stats.keepOutPainted===0,'lede, actions and caption: '+rest.copy+' painted pixels inside padding');
  for (const target of ['rest',-.8,.8]) {
    let settled = atRest(rest.stats);
    if (target!=='rest') {
      const x=Math.round(720*(1+Math.sign(target)*(Math.abs(target)/1.25)**(1/1.3)));
      const yaw=1.25*Math.sign(x-720)*(Math.abs(x-720)/720)**1.3;
      settled=await settle(page,x,eye,yaw,0)>0;
    }
    await stoneSurface(page,target);
    const band = await page.evaluate(() => {
      const {faceBox} = window.__stage.probe();
      const gl = document.querySelector('.print-stage').getContext('webgl2');
      const {width:w,height:h} = gl.canvas, pixels = new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      let painted = 0, lime = 0;
      // Rightmost six cells on each occupied row, from hair to shoulder.
      for (let row=0; row<h; row++) {
        let x = w-1;
        while (x>=0 && !pixels[(row*w+x)*4+3]) x--;
        for (let i=x; i>=Math.max(0,x-5); i--) {
          const k = (row*w+i)*4;
          if (!pixels[k+3]) continue;
          painted++;
          if (pixels[k]===215 && pixels[k+1]===242 && pixels[k+2]===100) lime++;
        }
      }
      return {pct:100*lime/painted,face:faceBox.sun,other:faceBox.other};
    });
    check(settled && band.pct>=5 && band.face<=3 && band.other<=1,'rim band at '+target+': '+JSON.stringify(band));
    if (process.env.STAGE_CAPTURES && target==='rest') {
      await page.screenshot({path:process.env.STAGE_CAPTURES+'/rest.png'});
      await page.screenshot({path:process.env.STAGE_CAPTURES+'/stone-rest.png',clip:{x:650,y:345,width:310,height:225}});
      await page.screenshot({path:process.env.STAGE_CAPTURES+'/rim.png',clip:{x:705,y:100,width:310,height:700}});
    }
  }
  await rolledCorners(page,indices);
  const lampTones = [];
  const nodOffsets = [];
  for (const [x,y] of [[0,0],[1440,900],[0,900],[1440,0]]) {
    const yaw = x ? 1.25 : -1.25, pitch = y ? .16 : -.16;
    const frames = await settle(page,x,y,yaw,-pitch);
    const side = await inspect();
    nodOffsets.push({y,offset:side.nod});
    check(side.needle===Math.round(side.draws.find(pass=>pass.lit).yaw*180/Math.PI) && side.nod===Math.sign(pitch)*8,
      'dial at '+[yaw,pitch]+': needle '+side.needle+' degrees, nod '+side.nod+'px');
    const pins = await pinProjection(page,indices);
    check(frames>0 && Math.abs(side.stats.yaw-yaw)<.0006 && Math.abs(side.stats.pitch+pitch)<.0006,
      'corner '+[x,y]+' reached '+[side.stats.yaw,side.stats.pitch]+' in '+frames+' frames');
    check(pins.pixels<=1.5,'six projected pins at '+[yaw,pitch]+': '+pins.pixels.toFixed(4)+'px');
    if (process.env.STAGE_CAPTURES) await page.screenshot({path:process.env.STAGE_CAPTURES+'/turn-'+x+'-nod-'+y+'.png'});
    check(side.names===0,'name boxes at pointer x='+x+': '+side.names+' painted pixels');
    const [shadow,lit] = side.draws;
    const [lx,ly,lz] = lit.light ?? [];
    const az = Math.atan2(lx,lz), el = Math.asin(ly);
    check(lit.light && JSON.stringify(lit.light)===JSON.stringify(shadow.light) &&
      Math.abs(az-(-.8+(x?.45:-.45)))<.005 && Math.abs(el-(.5+(y?-.25:.25)))<.005,
      'key direction in both passes: '+[az,el].map(v=>v.toFixed(3))+' at '+[x,y]);
    if (y===0) lampTones.push(side.tone);
    check(side.draws.length===2 && !shadow.lit && shadow.width===2048 && lit.lit && lit.yaw===shadow.yaw && lit.pitch===shadow.pitch && lit.roll===shadow.roll,
      'shadow and scene drew the same pose at x='+x+' · '+JSON.stringify(side.draws));
  }
  if (process.env.STAGE_CAPTURES) {
    await settle(page,0,eye,-1.25,0);
    await page.screenshot({path:process.env.STAGE_CAPTURES+'/stone-minus72.png',clip:{x:460,y:340,width:315,height:230}});
  }
  check(nodOffsets.every(({y,offset})=>y<eye ? offset<0 : offset>0),
    'nod above and below eye: '+JSON.stringify(nodOffsets));
  check(lampTones.length===2 && (lampTones[0][0]-lampTones[0][1])*(lampTones[1][0]-lampTones[1][1])<0,
    'lamp face halves, far left and far right: '+JSON.stringify(lampTones));
  await statueMotion(page,eye);
  await page.mouse.move(470,460);
  // Capture the resident field even if no draw fits inside the sweep.
  await page.evaluate(() => { window.bustProbe.sweeping = true; });
  await page.waitForTimeout(2500);
  // Send timestamped physical input independently of the renderer's frame
  // rate. A software GPU may deliver several samples in one pointer event.
  const input = await page.context().newCDPSession(page);
  await page.evaluate(() => { window.bustProbe.drawTimes = []; });
  const start = Date.now();
  await Promise.all(Array.from({length:12},async (_,i) => {
    const at = (i+1)*200/12;
    await new Promise(resolve => setTimeout(resolve,at));
    await input.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:470+(i+1)*42,y:460,timestamp:(start+at)/1000});
  }));
  await page.waitForFunction(() => window.bustProbe.wake);
  const wake = await page.evaluate(async () => {
    const probe = window.bustProbe;
    const gl = document.querySelector('.print-stage').getContext('webgl2');
    const clock = gl.getUniformLocation(probe.print,'uTime');
    const deadline = probe.sweepEnd + 2500;
    let frameTime;
    do {
      await window.nextPrint();
      frameTime = gl.getUniform(probe.print,clock)*1000;
    } while (frameTime < deadline);
    probe.sweeping = false;
    const intervals = probe.drawTimes.slice(1).map((time,i) => time-probe.drawTimes[i]).sort((a,b) => a-b);
    const middle = Math.floor(intervals.length/2);
    const medianFrameMs = intervals.length%2 ? intervals[middle] : (intervals[middle-1]+intervals[middle])/2;
    return {...probe.wake,medianFrameMs,deadline,frameTime,healed:window.__stage.probe().wakeMax};
  });
  await input.detach();
  check(wake.peak>=.5 && wake.frames<=2 && wake.healed<=.05 && Number.isFinite(wake.medianFrameMs)
      && (wake.medianFrameMs>33 || wake.observed<=100),
    '12-move wake: '+JSON.stringify(wake));
}

async function shelfTitles(browser) {
  const page = await browser.newPage({ viewport: {width:1440, height:900}, reducedMotion:'no-preference' });
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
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
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await page.goto(base, {waitUntil:'networkidle'});
  const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  let maximum = 0, measureMaximum = 0;
  for (let step = 0; step < end + height; step += height) {
    const y = Math.min(step, end);
    await page.evaluate(y => scrollTo(0,y), y);
    await page.waitForTimeout(120);
    const result = await page.evaluate(() => {
      const lime = 'rgb(215, 242, 100)';
      const found = [];
      const markers = new Set();
      const opening = document.querySelector('.opening').getBoundingClientRect();
      const p = -opening.top/(opening.height-innerHeight);
      const canvas = document.querySelector('.film[data-stage=on] .print-stage');
      const bust = Number(!!canvas?.checkVisibility({opacityProperty:true,visibilityProperty:true}));
      const measure = bust && p>=.24 && p<.70;
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight ||
          !el.checkVisibility({opacityProperty:true, visibilityProperty:true})) continue;
        const css = getComputedStyle(el);
        const properties = ['color','backgroundColor','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','outlineColor'];
        if (el instanceof SVGElement) properties.push('stroke','fill');
        if (!properties.some(key => css[key] === lime)) continue;
        if (measure && el.matches('.pin-leaders > g > circle')) {
          markers.add(el.parentElement);
          continue;
        }
        const parent = el.closest('section[id], header');
        const name = (parent?.id ? '#' + parent.id + ' ' : '') + el.localName +
          (el.id ? '#' + el.id : '') + [...el.classList].map(c => '.' + c).join('');
        found.push(name);
      }
      return {found, markers:markers.size, bust};
    });
    const count = result.found.length+result.markers+result.bust;
    // The owner reserves the larger budget exclusively for the six paired
    // proof markers and the bust. Other accents retain the ordinary limit.
    if (result.markers && !result.found.length) {
      measureMaximum = Math.max(measureMaximum,count);
      if (result.markers>6 || count>7) check(false,'Measure accent budget at '+y+': '+count);
    } else {
      maximum = Math.max(maximum,count);
      if (count>4) check(false,width+'px lime at y='+y+': '+count+' · '+JSON.stringify(result));
    }
  }
  check(maximum <= 4, width + 'px: maximum lime elements ' + maximum + ' (budget 4)');
  if (measureMaximum) check(measureMaximum<=7,'Measure markers plus bust: '+measureMaximum+' (budget 7)');
  await page.close();
}

async function overflow(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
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
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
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

async function asidePrint(browser, fixtureUrl) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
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
  await page.goto(fixtureUrl, {waitUntil:'networkidle'});
  await page.locator('#aside .photo-pile').waitFor();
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
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await page.addInitScript(() => {
    window.landingFrames = [];
    function sample() {
      const film = document.querySelector('.film');
      const shelf = document.querySelector('.archive-stage');
      if (shelf && film) window.landingFrames.push({
        y: scrollY, front: shelf.dataset.front, stage: film.dataset.stage, docked: film.dataset.docked,
        pin: Number(getComputedStyle(document.querySelector('.proof-pins li')).opacity),
        rings: Array.from(document.querySelectorAll('.pin-leaders circle'), el => Number(getComputedStyle(el).opacity)),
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
    const rings = await page.locator('.pin-leaders circle').evaluateAll(els => els.map(el => Number(getComputedStyle(el).opacity)));
    await page.reload({waitUntil:'networkidle'});
    await page.waitForFunction(() => window.landingFrames.length >= 10);
    const frames = await page.evaluate(() => window.landingFrames);
    const opening = scene === 'measure';
    if (opening) check(rings.length === 12 && rings.every((v,i) => Math.abs(frames[0].rings[i] - v) < .001),
      'reload Measure: the rings keep their own opacity independently of the text floor');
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
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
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
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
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
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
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
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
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
  await parkedPointer(browser);
  await dissolvePrint(browser);
  await roleBands(browser);
  await loadingAndReplay(browser);
  await printedBand(browser);
  await ringPrint(browser);
  await wakePrint(browser);
  await visitorEffects(browser);
  await posterFiles(browser);
  await firstPaint(browser);
  await stillPosters(browser);
  await blockedPosters(browser);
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
  await withRoomFixture(async url => {
    await asidePrint(browser, url);
    await blockedPosters(browser, url);
  });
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
