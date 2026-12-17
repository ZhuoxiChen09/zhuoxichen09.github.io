import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {preview} from 'vite';
import {verifyDefault} from './verify-default.mjs';

// Reuse the room gate's exact visibility, clipping and text-fragment sampler
// without changing its CLI or its existing scroll tests.
const rooms = readFileSync('scripts/verify-rooms.mjs','utf8');
const boxes = rooms.slice(rooms.indexOf('function paintedBoxes('),rooms.indexOf("if (options === 'still')"));
assert.ok(boxes.includes('return boxes;'));

const server = await preview({preview:{host:'127.0.0.1',port:0}});
const base = 'http://127.0.0.1:'+server.httpServer.address().port;
const poster = '/media/character/poster-540.webp';
const browser = await chromium.launch();
const errors = [];
const desktop = {width:1440,height:900};

function observe(model) {
  localStorage.setItem('portrait-model',model);
  const contexts = new Set();
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type,...args) {
    const ctx = get.call(this,type,...args);
    if (ctx && type.startsWith('webgl')) contexts.add(ctx);
    return ctx;
  };
  const trace = window.trace = {frames:[],writes:[],start:0,end:0,events:[],particles:0};
  const proto = WebGL2RenderingContext.prototype;
  const instanced = proto.drawArraysInstanced;
  proto.drawArraysInstanced = function(mode,start,count,n) {
    if (this.canvas.matches('.print-stage') && mode===this.TRIANGLE_STRIP && count===4)
      trace.particles = n;
    return instanced.call(this,mode,start,count,n);
  };
  const write = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key,...args) {
    if (key==='forward-pass') trace.start=performance.now();
    return write.call(this,key,...args);
  };
  const pair = ()=>document.querySelector('[data-probabilities]').textContent.match(/\d\.\d\d/g).map(Number);
  const text = Object.getOwnPropertyDescriptor(Node.prototype,'textContent');
  Object.defineProperty(Node.prototype,'textContent',{...text,set(value) {
    text.set.call(this,value);
    if (this instanceof HTMLElement && this.hasAttribute('data-probabilities'))
      trace.writes.push([performance.now(),...pair()]);
  }});
  for (const event of ['keydown','wheel','click'])
    addEventListener(event,()=>trace.events.push(performance.now()),true);
  const raf = requestAnimationFrame.bind(window);
  window.requestAnimationFrame = fn => raf(t=>{
    fn(t);
    const state = window.__stage?.pass();
    if (!state || !trace.start || trace.end) return;
    if (state.done) {trace.end=performance.now(); trace.rest=window.sample();}
    trace.frames.push({...state,t,contexts:contexts.size,pair:pair(),
      heading:document.querySelector('[data-heading]').textContent});
  });
}

async function open(viewport=desktop,model='specimen',path='/?debug',options={}) {
  const page=await browser.newPage({viewport,...options});
  const requests=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>requests.push(new URL(request.url()).pathname));
  await page.addInitScript(observe,model);
  await page.addInitScript({content:'window.passBoxes='+boxes.trim()+';'});
  await page.addInitScript({content:'window.sample='+sample.toString()+';'});
  await page.goto(base+path);
  return {page,requests};
}
const flag = page=>page.evaluate(()=>sessionStorage.getItem('forward-pass'));
const live = page=>page.locator('.film[data-stage=on][data-source=mesh]').waitFor({timeout:8000});
const wait = (page,fn,arg)=>page.waitForFunction(fn,arg,{timeout:6500,polling:25});

async function once(viewport,model) {
  const {page,requests}=await open(viewport,model);
  const label=viewport.width+' '+model;
  await wait(page,()=>window.trace.end);
  const {frames,start,end,writes,rest}=await page.evaluate(()=>window.trace);
  const beats=frames.map(f=>f.beat).filter((v,i,a)=>v!==a[i-1]);
  assert.deepEqual(beats,['input','rush','conv','flatten','output','rest'],label);
  const headings=[...new Set(frames.slice(0,-1).map(f=>f.heading))];
  const expected=['Input · 16×21','Conv 1 · 3×3','Conv 2 · 3×3','Conv 3 · 3×3','Flatten','Output · Character'];
  const specimen=model==='specimen';
  if (specimen) expected.push('Output · Specimen');
  assert.deepEqual(headings,expected,label);
  assert.ok(start<=3000 && end-start>=(specimen?2600:2250)-1 && end-start<=2750,
    label+' wall clock '+JSON.stringify({start,end,duration:end-start}));
  assert.ok(frames.every((f,i)=>!f.skipped && (!i || f.time>=frames[i-1].time)),label+' chronology');
  assert.equal(await flag(page),'seen');
  assert.ok(frames.every(f=>f.contexts===1),label+' context count');
  assert.equal(new Set(frames.map(f=>f.t)).size,frames.length,label+' overlapping animation loops');
  for (const [,a,b] of writes) assert.equal(a+b,1,label+' write sum');
  for (let i=1;i<writes.length;i++) assert.ok(writes[i][0]-writes[i-1][0]>=99.9,label+' writes too fast');
  for (const f of frames) {
    assert.equal(f.pair[0]+f.pair[1],1,label+' frame sum');
    if (f.time<1.85) assert.equal(f.pair[0],Number(specimen),label+' initial readout');
    if (f.time>=1.85 && f.time<=2.25) assert.equal(f.pair[1],1,label+' cartoon readout');
  }
  if (specimen) {
    const transition=frames.filter(f=>f.time>2.25).map(f=>f.pair[0]);
    assert.ok(transition.some(x=>x>0 && x<1) && transition.every((x,i)=>!i || x>=transition[i-1]),
      label+' dissolve readout '+transition);
  }
  await wait(page,m=>document.querySelector('[data-probabilities]').textContent.includes('p('+m+') 1.00'),model);
  const media=requests.filter(url=>/^\/media\/(character|bust)/.test(url));
  assert.equal(media.filter(url=>url===poster).length,1,label+' poster '+media);
  if (specimen) {
    assert.ok(media.indexOf(poster)>media.indexOf('/media/bust.bin') && media.includes('/media/bust.bin'));
    assert.deepEqual(media.filter(url=>url.startsWith('/media/character')),[poster]);
  } else {
    assert.deepEqual(media.sort(),[poster,'/media/character.json','/media/character/idle.webp'].sort());
  }
  requests.length=0;
  if (viewport===desktop && specimen) await page.addInitScript(captureNormalRest);
  await page.reload();
  await live(page);
  assert.ok(await page.evaluate(()=>!trace.start && __stage.pass().done && !__stage.pass().time));
  if (specimen) assert.ok(!requests.includes(poster));
  console.log('PASS once, timeline, card, fetch, context and clock',label,Math.round(end-start)+'ms');
  return {page,automatic:rest};
}

// The CPU reference samples the decoded poster independently. Images and
// target rows are both stored top first. Round after each saturated ReLU.
async function compareMaps() {
  const img=new Image();
  img.src='/media/character/poster-540.webp';
  await img.decode();
  const c=document.createElement('canvas');
  c.width=img.width; c.height=img.height;
  const ctx=c.getContext('2d');
  ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(0,0,c.width,c.height).data;
  let w=64,h=84;
  let input=Array.from({length:w*h},(_,i)=>{
    const x=Math.floor((i%w+.5)*c.width/w), y=Math.floor((Math.floor(i/w)+.5)*c.height/h);
    const p=4*(y*c.width+x);
    return (.2126*pixels[p]+.7152*pixels[p+1]+.0722*pixels[p+2])*pixels[p+3]/255;
  });
  const filters=[
    [[-1,-2,-1,0,4,0,1,2,1],5],
    [[-1,0,1,-2,4,2,-1,0,1],6],
    [[0,-1,0,-1,7,-1,0,-1,0],4],
  ];
  const gpu=__stage.maps();
  return filters.map(([coeff,scale],i)=>{
    if (i) {
      w/=2; h/=2;
      input=Array.from({length:w*h},(_,j)=>{
        const a=4*w*Math.floor(j/w)+2*(j%w);
        return Math.max(input[a],input[a+1],input[a+2*w],input[a+2*w+1]);
      });
    }
    input=input.map((_,j)=>{
      let sum=0;
      for (let k=0;k<9;k++) {
        const x=Math.min(w-1,Math.max(0,j%w+k%3-1));
        const y=Math.min(h-1,Math.max(0,Math.floor(j/w)+Math.floor(k/3)-1));
        sum+=coeff[k]*input[y*w+x];
      }
      return Math.max(0,Math.min(255,Math.round(sum/scale)));
    });
    return Math.max(...input.map((v,k)=>Math.abs(v-gpu[i][k])));
  });
}

// Inspect the submitted print before the browser clears the drawing buffer.
function sample(checkText=false) {
  const canvas=document.querySelector('.print-stage'), gl=canvas.getContext('webgl2');
  const {width:w,height:h}=canvas;
  const bytes=new Uint8Array(w*h*4);
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
  const ink=new Uint32Array(bytes.buffer);
  let count=0,hash=0;
  const colors=new Set();
  for (let i=0;i<ink.length;i++) if (ink[i]) {
    count++;
    hash=Math.imul(hash^i^ink[i],16777619);
    if (colors.size<5) colors.add(ink[i]);
  }
  const result={count,hash,colors:[...colors]};
  if (!checkText) return result;
  const rect=canvas.getBoundingClientRect();
  const blocked=[];
  for (const box of passBoxes()) {
    let marked=false;
    for (let y=box.y;y<box.endY && !marked;y++) for (let x=box.x;x<box.endX;x++) {
      const row=h-1-Math.floor((y+.5-rect.top)*h/rect.height);
      const col=Math.floor((x+.5-rect.left)*w/rect.width);
      if (ink[row*w+col]) {marked=true;break;}
    }
    if (marked) blocked.push(box.label);
  }
  const lime=[...document.querySelectorAll('body *')].filter(el=>{
    const b=el.getBoundingClientRect();
    if (!b.width || !b.height || b.bottom<=0 || b.top>=innerHeight || b.right<=0 || b.left>=innerWidth ||
      !el.checkVisibility({opacityProperty:true,visibilityProperty:true})) return false;
    const css=getComputedStyle(el);
    return ['color','backgroundColor','borderTopColor','borderRightColor','borderBottomColor',
      'borderLeftColor','outlineColor','stroke','fill'].some(k=>css[k]==='rgb(215, 242, 100)');
  });
  // Reserve one accent for the print even on frames with no lime pixels.
  return {...result,blocked,lime:1+lime.length,particles:trace.particles};
}

async function freeze(page,time) {
  await page.evaluate(t=>__stage.seekPass(t),time);
  await wait(page,t=>__stage.pass().time===t,time);
}

// Tag source sites with six base-three digits on repeat draws. This gives
// each visible pixel an owner even when two projected squares overlap. The
// unmodified first draw supplies the actual ink to check for that owner.
function blockInks() {
  const gl=document.querySelector('.print-stage').getContext('webgl2');
  const draw=gl.drawArraysInstanced;
  let result;
  gl.drawArraysInstanced=function(...args) {
    draw.apply(this,args);
    if (args[0]!==gl.TRIANGLE_STRIP) return;
    const w=gl.drawingBufferWidth, h=gl.drawingBufferHeight;
    const pixels=new Uint8Array(w*h*4), ids=new Uint16Array(w*h);
    const read=()=>gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    read();
    const original=new Uint32Array(pixels.buffer.slice(0));
    const source=gl.getParameter(gl.TEXTURE_BINDING_2D), tags=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tags);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    for (let place=1;place<336;place*=3) {
      // 1..336 excludes all three constant codes (0, 364 and 728).
      const data=Uint8Array.from({length:336},(_,i)=>[0,110,180][Math.floor((i+1)/place)%3]);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,16,21,0,gl.RED,gl.UNSIGNED_BYTE,data);
      draw.apply(this,args);
      read();
      for (let i=0;i<ids.length;i++) if (original[i])
        ids[i]+=place*(pixels[4*i]===13 ? 0 : pixels[4*i]===23 ? 1 : 2);
    }
    gl.bindTexture(gl.TEXTURE_2D,source);
    gl.deleteTexture(tags);
    draw.apply(this,args);
    const inks=new Set(), sites=new Set();
    for (let i=0;i<ids.length;i++) if (original[i]) {
      sites.add(ids[i]);
      inks.add(ids[i]*2**32+original[i]);
    }
    result={sites:sites.size,inks:inks.size,valid:[...sites].every(id=>id>=1 && id<=336)};
  };
  try { __stage.probe(); } finally { gl.drawArraysInstanced=draw; }
  return result;
}

async function inspectPass() {
  const {page}=await open(desktop,'specimen','/?debug&pass=.2');
  await live(page);
  const errors=await page.evaluate(compareMaps);
  assert.ok(errors.every(e=>e<=1),'activation errors '+errors);
  const palette=[[13,53,35],[23,82,54],[233,227,208],[215,242,100]]
    .map(([r,g,b])=>(r|(g<<8)|(b<<16)|0xff000000)>>>0);
  const times=[.2,.5,.7,.86,1.10,1.41,1.66,2.08,2.25,2.53];
  for (const t of times) {
    await freeze(page,t);
    const f=await page.evaluate(()=>{__stage.probe();return window.sample(true);});
    assert.deepEqual(f.blocked,[],'ink under copy at '+t);
    assert.ok(f.lime<=4,'lime at '+t+' = '+f.lime);
    assert.ok(f.count>0 && f.colors.every(c=>palette.includes(c)),'off-ink or empty at '+t);
    if (t===.2 || t===.5) {
      assert.equal(f.particles,336,'input particle count');
      const {sites,inks,valid}=await page.evaluate(blockInks);
      assert.ok(valid && sites>0 && sites===inks,'mixed inks at '+t+' '+inks+' for '+sites+' sites');
      if (t===.5) assert.ok(!f.colors.includes(palette[3]),'lime in flight');
    }
  }
  console.log('PASS input inks, 336 particles, clearance and lime at ten times, map errors',errors);
  await page.close();

  const character=(await open(desktop,'character','/?debug&pass=2.249')).page;
  await live(character);
  const last=await character.evaluate(()=>{__stage.probe();return window.sample();});
  await freeze(character,2.25);
  const rest=await character.evaluate(()=>{__stage.probe();return window.sample();});
  assert.ok(last.count>10000);
  assert.deepEqual(last,rest,'unfolded Character differs from live idle frame zero');
  console.log('PASS output matches the live Character',last.count);
  await character.close();
}

function hitTest() {
  const controls=[...document.querySelectorAll('.topbar a,.topbar button,.arrival-lede a,.model-output button,[data-replay]')]
    .filter(el=>el.getClientRects().length);
  return {count:controls.length,missed:controls.filter(el=>{
    const b=el.getBoundingClientRect();
    return !el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
  }).map(el=>el.textContent)};
}

async function usable() {
  for (const t of [.5,1.5]) {
    const {page}=await open(desktop,'specimen','/?debug&pass='+t);
    await live(page);
    const controls=await page.evaluate(hitTest);
    assert.ok(controls.count>=9);
    assert.deepEqual(controls.missed,[],'covered controls at '+t);
    assert.equal(await page.locator('[data-replay]').getAttribute('aria-label'),'Skip the opening');
    await page.locator('.arrival-lede a[href="/cv"]').click({timeout:1500});
    await page.waitForURL(base+'/cv',{timeout:1000});
    console.log('PASS controls and CV at',t,controls.count);
    await page.close();
  }
}

// Arm the independent reference before reload. A busy runner can return from
// page.reload() after the first resting frame, when the head is breathing.
function captureNormalRest() {
  window.normalRest = new Promise(resolve => {
    const proto = WebGL2RenderingContext.prototype;
    const draw = proto.drawArrays;
    proto.drawArrays = function(...args) {
      const gl = this;
      draw.apply(this,args);
      if (!gl.canvas.matches('.print-stage')) return;
      if (gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)) return;
      const p=gl.getParameter(gl.CURRENT_PROGRAM);
      const uniform=k=>gl.getUniform(p,gl.getUniformLocation(p,k));
      if (uniform('uIntro')!==1 || uniform('uScan')>=0) return;
      proto.drawArrays=draw;
      resolve(window.sample());
    };
  });
}

async function skips(page,automatic) {
  const reference=await page.evaluate(()=>window.normalRest);
  assert.ok(reference.count>10000);
  assert.deepEqual(automatic,reference,'Specimen end differs from the normal rest print');
  for (const action of ['Skip','Escape','wheel']) {
    await page.evaluate(()=>{
      trace.end=trace.start=0;
      trace.events=[];
      document.querySelector('[data-replay]').click();
    });
    await wait(page,()=>trace.start && __stage.pass().beat==='rush');
    assert.equal(await page.locator('[data-replay]').textContent(),'Skip');
    if (action==='Skip') await page.locator('[data-replay]').click();
    if (action==='Escape') await page.keyboard.press('Escape');
    if (action==='wheel') await page.mouse.wheel(0,1);
    await wait(page,()=>trace.end);
    const result=await page.evaluate(()=>({elapsed:trace.end-trace.events.at(-1),image:trace.rest,state:__stage.pass()}));
    assert.ok(result.state.skipped && result.state.done && result.elapsed<=200,action+' '+JSON.stringify(result));
    assert.deepEqual(result.image,reference,action+' rest frame');
    assert.equal(await flag(page),'seen');
    assert.equal(await page.locator('[data-replay]').getAttribute('aria-label'),'Replay the opening');
    console.log('PASS Replay and',action,Math.round(result.elapsed)+'ms, identical rest print');
  }
}

async function never() {
  const check=async ({page,requests},label)=>{
    assert.equal(await flag(page),null,label+' flag');
    assert.ok(!await page.evaluate(()=>trace.start),label+' played');
    assert.ok(!requests.includes(poster),label+' fetched Character');
    console.log('PASS no pass, flag or poster',label);
  };
  for (const [viewport,options,label] of [
    [{width:390,height:844},{},'phone'],[desktop,{reducedMotion:'reduce'},'reduced'],
    [{width:1200,height:540},{},'short'],[desktop,{hasTouch:true},'touch'],
  ]) {
    const tab=await open(viewport,'specimen','/?debug',options);
    if (options.hasTouch) await live(tab.page);
    else await tab.page.locator('.film[data-stage=still]').waitFor();
    await check(tab,label);
    await tab.page.close();
  }
  const tab=await open(desktop,'specimen','/?debug#specimens');
  const {page}=tab;
  await live(page);
  await check(tab,'deep entry');
  const y=await page.evaluate(()=>{
    history.replaceState(history.state,'','/?debug');
    document.querySelector('#experience').scrollIntoView();
    return scrollY;
  });
  assert.ok(y>900);
  await page.reload();
  await live(page);
  await wait(page,y=>Math.abs(scrollY-y)<=2,y);
  await check(tab,'reload at Experience');
  await page.evaluate(()=>document.querySelector('a[href^="/work/"]').click());
  await page.waitForURL('**/work/*');
  await page.goBack();
  await live(page);
  await check(tab,'Back from a case');
  await page.close();
}

try {
  for (const viewport of [desktop,{width:1024,height:768}]) {
    for (const model of ['specimen','character']) {
      const {page,automatic}=await once(viewport,model);
      if (viewport===desktop && model==='specimen') await skips(page,automatic);
      await page.close();
    }
  }
  await never();
  await inspectPass();
  await usable();
  await verifyDefault(browser,base,sample);
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
