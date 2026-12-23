import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const load = async file => import('data:text/javascript,'+encodeURIComponent(ts.transpileModule(readFileSync(file,'utf8'),{
  compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022},
}).outputText));
const pins = (await load('src/content.ts')).proof.length;
const {openingScroll} = await load('src/stage/scenes.ts');

const profiles = [
  {width:1440,height:900}, {width:1024,height:768},
  {width:390,height:844}, {width:1440,height:900,reduced:true},
  {width:1440,height:900,noGL:true},
];

function observe({stored,noGL}) {
  if (stored && !localStorage.getItem('portrait-model')) localStorage.setItem('portrait-model',stored);
  if (noGL) Object.defineProperty(window,'WebGL2RenderingContext',{value:undefined});
  const trace = window.visit = {prints:[],flips:[]};
  window.selection = () => ({
    model:document.documentElement.dataset.model,
    pressed:[...document.querySelectorAll('.model-switch [aria-pressed=true]')].map(b=>b.value),
  });
  // The parser has built the switch and dock, but deferred modules have not run.
  document.addEventListener('readystatechange',()=>{
    if (document.readyState!=='interactive') return;
    const mount = document.querySelector('#portrait-mount');
    const background = getComputedStyle(mount,'::before');
    trace.before = window.selection();
    trace.poster = background.content!=='none' && mount.getBoundingClientRect().height>0
      ? background.backgroundImage.match(/\/media\/character\/poster-\d+\.webp/)?.[0] ?? null : null;
    trace.bust = !!mount.querySelector('img[data-portrait=specimen]').getClientRects().length;
    new MutationObserver(records=>{
      for (const r of records) {
        const value = r.target.getAttribute(r.attributeName);
        if (r.attributeName==='data-print') {
          trace.prints.push({model:value,time:window.__stage?.pass().time});
        } else if (value!==r.oldValue) trace.flips.push(r.attributeName);
      }
    }).observe(document.documentElement,{subtree:true,attributeOldValue:true,
      attributeFilter:['aria-pressed','data-model','data-print']});
  });

  // Read the actual automatic end frame before Chromium clears its backbuffer.
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = fn=>raf(t=>{
    fn(t);
    const pass = window.__stage?.pass();
    if (pass?.done && pass.time && !trace.end)
      trace.end = {...pass,image:window.sample()};
  });
}

async function hero(page,base) {
  const requests = [];
  page.on('request',req=>{
    const path = new URL(req.url()).pathname;
    if (/^\/media\/(bust|character)/.test(path)) requests.push(path);
  });
  await page.goto(base+'/?debug');
  await page.waitForFunction(()=>document.querySelector('.film').dataset.stage==='still' ||
    (document.querySelector('.film').dataset.stage==='on' && window.__stage?.pass().done));
  await page.waitForFunction(()=>(document.querySelector('.film').dataset.stage==='still' || ['0.00','1.00'].includes(document.querySelector('.film').dataset.share)));
  const result = await page.evaluate(async ()=>{
    const film = document.querySelector('.film');
    const poster = [...film.querySelectorAll('#portrait-mount img')].find(el=>
      el.checkVisibility({opacityProperty:true,visibilityProperty:true}));
    if (poster) await poster.decode();
    return {...window.visit,after:window.selection(),stored:localStorage.getItem('portrait-model'),
      stage:film.dataset.stage,print:film.dataset.print ?? (poster && new URL(poster.currentSrc).pathname),
      seen:sessionStorage.getItem('forward-pass')};
  });
  return {...result,requests:requests.slice()};
}

async function measure(page,motion) {
  // Start with neither a pointer visit to the lens nor a preceding trip to Measure.
  await page.evaluate(()=>{const focusable=[...document.querySelectorAll('#hero a,#hero button')].filter(el=>el.checkVisibility()); focusable.at(-1).focus();});
  await page.evaluate(()=>{
    const a = document.querySelector('.proof-pins a');
    const from = document.querySelector('.film').dataset.print ??
      [...document.querySelectorAll('#portrait-mount img')].find(im=>im.getClientRects().length)?.dataset.portrait;
    a.addEventListener('focus',()=>requestAnimationFrame(()=>{
      const r = a.getBoundingClientRect(), style = getComputedStyle(a.parentElement);
      window.focused = {from,visible:a.matches(':focus-visible') && getComputedStyle(a).outlineStyle!=='none' &&
        Number(style.opacity)>.99, interactive:style.pointerEvents==='auto' &&
        a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
    }),{once:true});
  });
  await page.keyboard.press('Tab');
  await page.waitForFunction(()=>window.focused);
  const focused = await page.evaluate(()=>window.focused);
  if (motion) {
    await page.waitForFunction(()=>document.querySelector('.film').dataset.print==='specimen' &&
      [...document.querySelectorAll('.proof-pins li')].every(li=>Number(getComputedStyle(li).opacity)>.99));
  } else await page.locator('#proof').evaluate(el=>el.scrollIntoView({block:'center'}));
  const proof = await page.evaluate(()=>{
    const links = [...document.querySelectorAll('.proof-pins a[href]')].filter(a=>{
      const r = a.getBoundingClientRect();
      return a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
    const gl = document.querySelector('.print-stage')?.getContext('webgl2');
    const choice = document.documentElement.dataset.model;
    if (!gl) return {choice,links:links.length};
    const program = gl.getParameter(gl.CURRENT_PROGRAM);
    const uniform = name=>gl.getUniform(program,gl.getUniformLocation(program,name));
    return {choice,links:links.length,bust:!uniform('uCharacter') && !uniform('uImage') && !uniform('uDissolve'),
      leaders:document.querySelectorAll('.pin-leaders g path[d]').length};
  });
  await page.evaluate(()=>scrollTo(0,0));
  if (motion) await page.waitForFunction(()=>{
    const gl = document.querySelector('.print-stage').getContext('webgl2');
    const p = gl.getParameter(gl.CURRENT_PROGRAM);
    return document.querySelector('.film').dataset.print===document.documentElement.dataset.model &&
      gl.getUniform(p,gl.getUniformLocation(p,'uDissolve'))===0;
  });
  const returned = await page.evaluate(()=>document.querySelector('.film').dataset.print ??
    [...document.querySelectorAll('#portrait-mount img')].find(im=>im.getClientRects().length)?.dataset.portrait);
  return {focused,proof,returned};
}

// Scroll without visiting the lens or a proof link first. Hold the scan until
// Measure has actually painted, then follow every frame through the dissolve.
async function coldMeasure(browser,base,width,height) {
  const page = await browser.newPage({viewport:{width,height}});
  const hold = Promise.withResolvers();
  try {
    // The bust turns toward a pointer, and the pin on its far side then hides
    // its leader and ring. Keep a stray pointer event from changing the count.
    await page.addInitScript(()=>addEventListener('pointermove',e=>e.stopImmediatePropagation(),true));
    await page.goto(base+'/?debug');
    await page.waitForFunction(()=>window.__stage?.pass().done && document.querySelector('.film').dataset.print==='character');
    await page.route('**/bust.bin',async route=>{
      await hold.promise;
      await route.continue();
    });
    const scroll = () => page.evaluate(at=>{
      const labels = [...document.querySelectorAll('.proof-pins a')];
      const markers = [...document.querySelectorAll('.pin-leaders path,.pin-leaders circle')];
      const gl = document.querySelector('.print-stage').getContext('webgl2');
      window.proofFrames = [];
      function sample() {
        const program = gl.getParameter(gl.CURRENT_PROGRAM);
        const uniform = name=>gl.getUniform(program,gl.getUniformLocation(program,name));
        const whole = !uniform('uCharacter') && !uniform('uImage') && !uniform('uDissolve');
        const links = labels.filter(a=>{
          const r = a.getBoundingClientRect();
          return Number(getComputedStyle(a.parentElement).opacity)>.99 &&
            a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }).length;
        const visible = markers.filter(el=>el.checkVisibility({visibilityProperty:true,opacityProperty:true})).length;
        window.proofFrames.push({links,visible,whole});
        if (!whole) requestAnimationFrame(sample);
      }
      const opening = document.querySelector('.opening');
      scrollTo({top:at*(opening.offsetHeight-innerHeight),behavior:'instant'});
      requestAnimationFrame(sample);
    },openingScroll(.61));
    await Promise.all([page.waitForRequest('**/bust.bin'),scroll()]);
    await page.waitForFunction(()=>window.proofFrames.length>=2);
    hold.resolve();
    await page.waitForFunction(()=>window.proofFrames.at(-1).whole);
    const frames = await page.evaluate(()=>window.proofFrames);
    // Each reading has a leader, a ring and its centre dot.
    const mismatch = frames.find(f=>f.links!==pins || f.visible!==(f.whole ? pins*3 : 0));
    assert.equal(mismatch,undefined,
      width+' usable readings throughout the handoff, leaders and rings only on the whole bust');
    console.log('PASS',width,'cold Measure through the scan handoff',frames.length,'frames');
  } finally {
    hold.resolve();
    await page.close();
  }
}

// Hold the entry module so a later stage draw cannot repair a broken first frame.
async function reloadMeasure(browser,base,width,height,stored,variant = 'complete') {
  const legacyFade = variant === 'legacy fade';
  const page = await browser.newPage({viewport:{width,height}});
  const entry = Promise.withResolvers();
  try {
    if (stored) await page.addInitScript(model=>localStorage.setItem('portrait-model',model),stored);
    await page.goto(base+'/?debug');
    await page.waitForFunction(()=>window.__stage?.pass().done && document.querySelector('.film').dataset.stage==='on');
    const y = await page.evaluate(p=>{
      const top = Math.round(p*(document.querySelector('.opening').offsetHeight-innerHeight));
      scrollTo({top,behavior:'instant'});
      return top;
    },openingScroll(legacyFade ? .681 : .61));
    await page.waitForFunction(()=>document.querySelector('.film').dataset.print==='specimen' &&
      document.querySelector('.pin-leaders path').checkVisibility({visibilityProperty:true,opacityProperty:true}));
    if (legacyFade) {
      // At this fade the surface angle can dim a live link below .3 opacity.
      const hits = await page.locator('.proof-pins a').evaluateAll(links=>links.filter(a=>{
        const r = a.getBoundingClientRect();
        return a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }).length);
      assert.equal(hits,pins,width+' live Measure links during fade');
      await page.addInitScript(()=>{
        const saved = JSON.parse(sessionStorage.getItem('landing-position'));
        for (const pin of saved.pins) delete pin.interactive;
        sessionStorage.setItem('landing-position',JSON.stringify(saved));
      });
    }
    if (variant === 'streaming') {
      // Stop the parser after Measure. A fast local response can otherwise
      // hide a frame where native scroll has resumed but the shelf is absent.
      await page.route('**/pause-after-proof.js',async route=>{
        await entry.promise;
        await route.fulfill({contentType:'text/javascript',body:''});
      });
      await page.route(page.url(),async route=>{
        const response = await route.fetch();
        const html = await response.text();
        const cut = html.lastIndexOf('<',html.indexOf('id="specimens"'));
        await route.fulfill({response,body:html.slice(0,cut)+
          '<script src="/pause-after-proof.js"></script>'+html.slice(cut)});
      });
    }
    await page.route('**/assets/index-*.js',async route=>{
      await entry.promise;
      await route.continue();
    });
    await page.addInitScript(()=>{
      requestAnimationFrame(function firstFrame() {
        const links = [...document.querySelectorAll('.proof-pins a')];
        if (!links.length) return requestAnimationFrame(firstFrame);
        const visible = links.filter(a=>a.checkVisibility({visibilityProperty:true,opacityProperty:true})).length;
        const hits = links.filter(a=>{
          const r = a.getBoundingClientRect();
          return a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }).length;
        window.firstProof = {y:scrollY,model:document.documentElement.dataset.model,
          restoring:document.querySelector('.film').hasAttribute('data-resuming'),visible,hits};
      });
    });
    await page.reload({waitUntil:'commit'});
    await page.waitForFunction(()=>window.firstProof);
    const frame = await page.evaluate(()=>window.firstProof);
    if (variant === 'streaming')
      assert.equal(await page.locator('#specimens').count(),0,'parser paused before the shelf');
    entry.resolve();
    await page.waitForLoadState('domcontentloaded');
    assert.deepEqual(frame,{y,model:stored ?? 'character',restoring:true,visible:pins,hits:pins},
      width+' '+(stored ?? 'fresh')+' first restored Measure frame');
    console.log('PASS',width,'first restored Measure frame',JSON.stringify(frame),variant);
  } finally {
    entry.resolve();
    await page.close();
  }
}

// A client-side return mounts the ordinary idle print with no opening or
// poster reveal. Capture its very first draw, even on a slow renderer.
async function normalRest(page) {
  await page.locator('.print-controls button[value=character]').click();
  await page.locator('.wordmark').evaluate(()=>{history.pushState({},'','/work/rally-ml'); dispatchEvent(new PopStateEvent('popstate'));});
  await page.locator('.case').first().waitFor();
  await page.evaluate(()=>{
    const proto = WebGL2RenderingContext.prototype, draw = proto.drawArrays;
    proto.drawArrays = function(...args) {
      draw.apply(this,args);
      if (!this.canvas.matches('.print-stage') || this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)) return;
      const p = this.getParameter(this.CURRENT_PROGRAM);
      const uniform = name=>this.getUniform(p,this.getUniformLocation(p,name));
      if (!uniform('uCharacter')) return;
      proto.drawArrays = draw;
      window.rest = {tile:[...uniform('uTile')].slice(0,2),intro:uniform('uIntro'),
        dissolve:uniform('uDissolve'),image:window.sample()};
    };
  });
  await page.goBack();
  await page.waitForFunction(()=>window.rest);
  return page.evaluate(()=>window.rest);
}

async function blockedStorage(browser,base) {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  await page.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get(){ throw new DOMException('Blocked','SecurityError'); }});
  });
  await page.addInitScript(observe,{});
  await page.goto(base);
  await page.locator('.film[data-stage=still]').waitFor();
  const models = await page.evaluate(()=>[window.visit.before.model,window.selection().model]);
  assert.deepEqual(models,['character','character'],'blocked storage before and after hydration');
  await page.close();
}

export async function verifyDefault(browser,base,sample) {
  await blockedStorage(browser,base);
  for (const {width,height,reduced,noGL} of profiles) {
    const label = width+(reduced?' reduced':noGL?' no WebGL2':'');
    const motion = width>=900 && !reduced && !noGL;
    const poster = '/media/character/poster-'+(motion?540:width===390?270:324)+'.webp';
    const errors = [];
    const open = async stored=>{
      const page = await browser.newPage({viewport:{width,height},reducedMotion:reduced?'reduce':'no-preference'});
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript({content:'window.sample='+sample.toString()+';'});
      await page.addInitScript(observe,{stored,noGL});
      return page;
    };
    const page = await open();
    const first = await hero(page,base);
    const trip = await measure(page,motion);
    await page.close();
    const saved = await open('specimen');
    const second = await hero(saved,base);
    const reference = motion ? await normalRest(saved) : null;
    await saved.close();
    const selection = model=>({model,pressed:[model]});
    assert.deepEqual(first.before,selection('character'),label+' before hydration');
    assert.deepEqual([first.after,first.flips,first.stored,errors],
      [selection('character'),[],null,[]],label+' after hydration without flips or page errors');
    assert.deepEqual([first.poster,first.bust,first.requests.filter(p=>p.startsWith('/media/bust'))],
      [poster,false,[]],label+' first poster and no eager bust');
    assert.deepEqual([first.stage,first.print,first.prints.map(p=>p.model)],
      motion?['on','character',['character']]:['still',poster,[]],label+' uninterrupted hero');
    assert.deepEqual(trip.focused,{from:'character',visible:true,interactive:true},label+' first focused proof frame');
    assert.deepEqual(trip.proof,{choice:'character',links:pins,...(motion?{bust:true,leaders:pins}:{})},label+' Measure');
    assert.equal(trip.returned,'character',label+' return from Measure');
    // Compare the two starts directly. A saved Specimen alone would also
    // pass if the site ignored storage and always started on the scan.
    assert.deepEqual([first.before.model,second.before.model,second.poster,second.bust,second.after,second.stored],
      ['character','specimen',null,true,selection('specimen'),'specimen'],label+' saved Specimen overrides default');
    if (motion) {
      // Only the designed output beat can introduce the cartoon on Specimen.
      const start = visit=>[visit.prints[0]?.model,visit.print,
        visit.prints.every(p=>p.model===visit.before.model || p.time>=1.85)];
      assert.deepEqual([start(first),start(second)],
        [['character','character',true],['specimen','specimen',true]],label+' fresh and stored first prints');
      assert.deepEqual([first.seen,first.end?.time,first.end?.beat,first.end?.skipped],
        ['seen',2.25,'rest',false],label+' automatic Character ending');
      assert.deepEqual({...reference,hasInk:reference.image.count>10000},
        {tile:[0,0],intro:1,dissolve:0,image:first.end.image,hasInk:true},label+' automatic print vs normal idle frame zero');
    } else {
      const still = visit=>[visit.print.startsWith('/media/bust-'),visit.requests.some(p=>p.includes('/character')),visit.seen];
      assert.deepEqual([still(first),still(second)],
        [[false,true,null],[true,false,null]],label+' fresh and stored still posters without an opening');
    }
    console.log('PASS',label,'fresh Character, first focus, Measure and return, saved Specimen',
      motion?'2.25 s, matching rest pixels '+JSON.stringify(first.end.image):'still poster');
    if (motion) {
      await coldMeasure(browser,base,width,height);
      await reloadMeasure(browser,base,width,height);
      await reloadMeasure(browser,base,width,height,'specimen');
      await reloadMeasure(browser,base,width,height,'character','legacy fade');
      if (width === 1440) {
        await reloadMeasure(browser,base,width,height,undefined,'streaming');
        await reloadMeasure(browser,base,width,height,'specimen','streaming');
      }
    }
  }
}
