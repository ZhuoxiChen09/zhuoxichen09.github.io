import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import ts from 'typescript';
import {preview} from 'vite';

const content = ts.transpileModule(readFileSync('src/content.ts','utf8'),{
  compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022},
}).outputText;
const {arrival, specimens, ui} = await import('data:text/javascript,'+encodeURIComponent(content));
const names = [arrival.first,arrival.last];
const desktop = {width:1440,height:900};
const server = await preview({configFile:false,preview:{host:'127.0.0.1',port:0}});
const base = 'http://127.0.0.1:'+server.httpServer.address().port;
const browser = await chromium.launch();
const errors = [];

async function captions() {
  const page = await browser.newPage({viewport:desktop});
  page.on('pageerror',error=>errors.push(error.message));
  assert.equal(specimens.length,6);
  for (const [index,item] of specimens.entries()) {
    await page.goto(base+'/work/'+item.slug);
    await page.evaluate(()=>document.fonts.ready);
    await page.locator('.case-pin').evaluate(pin=>scrollTo(0,.8*(pin.offsetHeight-innerHeight)));
    await page.waitForFunction(()=>{
      const cover = document.querySelector('.case .cover-window')?.getBoundingClientRect();
      const band = document.querySelector('.case-screen figcaption');
      return cover && Math.abs(cover.top)<2 && Math.abs(cover.bottom-innerHeight)<2 &&
        band && getComputedStyle(band).opacity==='1';
    });
    const caption = await page.locator('.case-screen figcaption').textContent();
    assert.ok(caption.includes(item.evidence[0].join(': ')),item.slug+' separator: '+caption);
    assert.equal(caption,ui.coverCaption(index,item),item.slug);
  }
  console.log('PASS all six full-bleed evidence captions');
  await page.close();
}

// Count actual paint operations. A canvas is drawn off-DOM before its first
// append, so a selector inside clearRect would miss the initial impression.
function instrument() {
  sessionStorage.setItem('forward-pass','seen');
  localStorage.setItem('portrait-model','specimen');
  const draws = new WeakMap(), masks = new Map(), append = Element.prototype.append;
  const proto = CanvasRenderingContext2D.prototype, clear = proto.clearRect, arc = proto.arc;
  const fillText = proto.fillText;
  // A correctly sized canvas can still cut off the crossbar of the Z.
  proto.fillText = function(text,x,y,...args) {
    const metrics = this.measureText(text);
    masks.set(text,{top:y-metrics.actualBoundingBoxAscent,
      bottom:this.canvas.height-y-metrics.actualBoundingBoxDescent});
    return fillText.call(this,text,x,y,...args);
  };
  window.reveals = [];
  Element.prototype.append = function(...nodes) {
    if (this.matches('.letter-type') && nodes[0] instanceof HTMLCanvasElement) {
      const c = nodes[0];
      window.reveals.push({...masks.get(this.textContent),visible:getComputedStyle(this.firstElementChild).opacity==='1',
        ink:c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3 && v>=210)});
    }
    return append.apply(this,nodes);
  };
  proto.clearRect = function(...args) {
    draws.set(this.canvas,{frames:(draws.get(this.canvas)?.frames ?? 0)+1, dots:0, lime:0});
    return clear.apply(this,args);
  };
  proto.arc = function(...args) {
    const draw = draws.get(this.canvas);
    if (draw) {
      draw.dots++;
      if (this.fillStyle==='#d7f264') draw.lime++;
    }
    return arc.apply(this,args);
  };
  window.words = selector => [...document.querySelectorAll(selector+' canvas')].map(c=>({
    ...draws.get(c),cell:Number(c.dataset.cell),
  }));
}

async function landing(options) {
  const page = await browser.newPage(options);
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(instrument);
  return page;
}

function accents() {
  const ink = 'rgb(215, 242, 100)';
  function visible(el) {
    const r = el.getBoundingClientRect();
    return r.width>0 && r.height>0 && r.left<innerWidth && r.right>0 && r.top<innerHeight && r.bottom>0 &&
      el.checkVisibility({opacityProperty:true,visibilityProperty:true});
  }
  const dom = [...document.querySelectorAll('body *')].filter(visible).filter(el=>{
    const css = getComputedStyle(el);
    return css.backgroundColor===ink ||
      (css.color===ink && [...el.childNodes].some(n=>n.nodeType===3 && n.textContent.trim()));
  });
  const card = document.querySelector('.definition');
  return dom.length + Number(visible(card) && getComputedStyle(card,'::before').backgroundColor===ink) +
    Number(visible(document.querySelector('.print-stage'))) +
    window.words(':is(.name-type,.letter-type)').filter(d=>d.lime>0).length;
}

// The two original grid items share the live spring and font. The right
// column stretches, so measure the text advance separately from its column.
function geometry(names) {
  const mark = document.querySelector('.letter-word');
  const plain = mark.cloneNode(false);
  plain.style.visibility = 'hidden';
  for (const name of names) {
    const span = document.createElement('span');
    span.textContent = name;
    plain.append(span);
  }
  mark.after(plain);
  const css = getComputedStyle(mark);
  const part = Number(css.getPropertyValue('--part'));
  const offset = parseFloat(css.getPropertyValue('--name-offset'));
  const dock = document.querySelector('[data-dock=letter]').getBoundingClientRect();
  const dockTop = dock.top-mark.parentElement.getBoundingClientRect().top;
  const [first,last] = [...mark.querySelectorAll('canvas')].map(el=>el.getBoundingClientRect());
  const differences = [...plain.children].map((el,i)=>{
    const range = document.createRange();
    range.selectNodeContents(el);
    const a = el.getBoundingClientRect(), b = mark.children[i].getBoundingClientRect();
    const canvas = [first,last][i];
    return Math.max(...['left','top','width','height'].map(key=>Math.abs(a[key]-b[key])),
      Math.abs(canvas.left-a.left),Math.abs(canvas.top-a.top),Math.abs(canvas.height-a.height),
      Math.abs(canvas.width-range.getBoundingClientRect().width));
  });
  plain.remove();
  return {part,expected:2*offset*part,gap:parseFloat(css.columnGap),space:last.left-first.right,
    dockTop,clearance:[dock.left-first.right,last.left-dock.right],differences};
}

const frames = (page,selector) => page.evaluate(s=>window.words(s).map(w=>w.frames),selector);
const heading = page => page.locator('#letter-title').evaluate(el=>getComputedStyle(el).color);

async function motion(viewport) {
  const page = await landing({viewport});
  const label = viewport.width;
  let release;
  const fonts = new Promise(resolve=>{release=resolve;});
  await page.route('**/newsreader-latin-regular*.woff2',async route=>{await fonts;await route.continue();});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('.film[data-stage=on]').waitFor();
  const spans = page.locator('.letter-type > span');
  const fallback = await spans.evaluateAll(els=>els.map(el=>getComputedStyle(el).opacity));
  release();
  assert.deepEqual(fallback,['1','1'],label+' plain while fonts load');
  await page.locator('.film[data-stage=on] .letter-type canvas').last().waitFor();
  const initial = await frames(page,'.letter-type');
  assert.equal(initial.length,2);
  const reveals = await page.evaluate(()=>window.reveals);
  assert.equal(reveals.length,2);
  assert.ok(reveals.every(r=>r.visible && r.ink),label+' visible through first paint');
  assert.ok(reveals.every(r=>r.top>=0 && r.bottom>=0),label+' clipped glyphs '+JSON.stringify(reveals));
  await page.locator('.name-right .name-type').hover();
  await page.waitForFunction(()=>window.words('.name-type').some(d=>d.lime));
  assert.deepEqual(await frames(page,'.letter-type'),initial,label+' hero repainted Letter');
  await page.mouse.move(5,5);
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight-innerHeight*1.475));
  await page.waitForFunction(()=>Number(document.querySelector('#contact').style.getPropertyValue('--part'))>.35);
  const mid = await page.evaluate(geometry,names);
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
  await page.waitForFunction(()=>Number(document.querySelector('#contact').style.getPropertyValue('--part'))>.999);
  const rest = await page.evaluate(geometry,names);
  assert.ok(mid.part<.65 && rest.dockTop<mid.dockTop && rest.gap>mid.gap,label+' parting and rise');
  for (const g of [mid,rest]) {
    assert.ok(g.differences.every(px=>px<=1),label+' plain boxes '+g.differences);
    assert.ok(Math.abs(g.gap-g.expected)<=1 && Math.abs(g.space-g.gap)<=1,label+' spring '+JSON.stringify(g));
  }
  assert.ok(rest.clearance.every(px=>px>=-1),label+' dock clearance '+rest.clearance);
  assert.deepEqual(await frames(page,'.letter-type'),initial,label+' scroll repainted Letter');
  assert.deepEqual(await spans.evaluateAll(els=>els.map(el=>getComputedStyle(el).opacity)),
    ['0','0'],label+' hide only the painted spans');
  const hero = await frames(page,'.name-type');
  assert.equal(hero.length,2);
  assert.equal(await heading(page),'rgb(215, 242, 100)');
  await page.locator('.letter-type').last().hover();
  await page.waitForFunction(()=>window.words('.letter-type')[1].lime>0);
  const draws = await page.evaluate(()=>window.words('.letter-type'));
  assert.ok(draws.every(d=>d.dots>=30 && d.cell>=4),label+' raster '+JSON.stringify(draws));
  const [first,chen] = draws;
  assert.ok(!first.lime && chen.lime>=.01*chen.dots && chen.lime<=.06*chen.dots,label+' nearest lime '+chen.lime);
  assert.equal(await heading(page),'rgb(233, 227, 208)',label+' Contact while lit');
  const lime = await page.evaluate(accents);
  assert.ok(lime<=4,label+' viewport lime '+lime);
  await page.waitForTimeout(1000);
  const both = ':is(.letter-type,.name-type)';
  const quiet = await frames(page,both);
  await page.waitForTimeout(200);
  assert.deepEqual(await frames(page,both),quiet,label+' parked pointer repainted words');
  assert.deepEqual(await frames(page,'.name-type'),hero,label+' Letter repainted hero');
  await page.mouse.move(5,5);
  await page.waitForFunction(()=>window.words('.letter-type').every(d=>!d.lime));
  assert.equal(await heading(page),'rgb(215, 242, 100)',label+' Contact after leaving');
  console.log('PASS Letter',label,draws,'accents',lime,'box errors',rest.differences,'gaps',mid.gap,rest.gap);
  await page.close();
}

async function still(viewport,reducedMotion) {
  const page = await landing({viewport,reducedMotion});
  await page.goto(base);
  await page.locator('.film[data-stage=still] .letter-type[data-painted]').last().waitFor();
  await page.locator('#contact').scrollIntoViewIfNeeded();
  const impressions = await page.locator('.letter-type').evaluateAll(els=>els.map(el=>
    getComputedStyle(el).backgroundImage.includes('image/png') && getComputedStyle(el.firstElementChild).opacity==='0'));
  assert.deepEqual(impressions,[true,true],'static impressions '+viewport.width);
  assert.equal(await page.locator('.letter-word canvas').count(),0);
  console.log('PASS static Letter',viewport.width,viewport.height);
  await page.close();
}

async function noScript() {
  const page = await browser.newPage({viewport:desktop,javaScriptEnabled:false});
  await page.goto(base);
  const words = page.locator('.letter-word > span');
  assert.deepEqual(await words.allInnerTexts(),names);
  const visible = await words.evaluateAll(els=>els.map(el=>(el.querySelector('.letter-type > span') ?? el)
    .checkVisibility({opacityProperty:true,visibilityProperty:true})));
  assert.deepEqual(visible,[true,true],'visible Letter without JavaScript');
  assert.equal(await page.locator('.letter-word canvas').count(),0);
  console.log('PASS no-script Letter');
  await page.close();
}

try {
  await captions();
  await motion(desktop);
  await motion({width:1024,height:768});
  await still({width:390,height:844},'no-preference');
  await still(desktop,'reduce');
  await still({width:1200,height:540},'no-preference');
  await noScript();
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
