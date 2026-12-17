import { specimenVisit } from './specimen-visit.mjs';
import assert from 'node:assert/strict';
import {preview} from 'vite';
import {chromium} from 'playwright';
import {mkdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import ts from 'typescript';

const moduleText=ts.transpileModule(readFileSync('src/content.ts','utf8'),{
  compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022},
}).outputText;
const {person,arrival,modelCard,readout}=await import('data:text/javascript,'+encodeURIComponent(moduleText));
const captures=process.env.P12B_CAPTURES;
if (captures) mkdirSync(captures,{recursive:true});
async function shot(page,label) {
  if (captures) await page.screenshot({path:join(captures,label+'.png')});
}
function instrument() {
  const contexts=new Set(), draws=new WeakMap();
  window.heroContexts=()=>[...contexts].map(gl=>gl.canvas.className);
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args) {
    const result=get.call(this,type,...args);
    if (result && ['webgl','webgl2','experimental-webgl'].includes(type)) contexts.add(result);
    return result;
  };
  const proto=CanvasRenderingContext2D.prototype, clear=proto.clearRect, arc=proto.arc;
  proto.clearRect=function(...args) {
    draws.set(this.canvas,{frames:(draws.get(this.canvas)?.frames ?? 0)+1, dots:0, lime:0});
    return clear.apply(this,args);
  };
  proto.arc=function(...args) {
    const draw=draws.get(this.canvas);
    if (draw) { draw.dots++; if (this.fillStyle==='#d7f264') draw.lime++; }
    return arc.apply(this,args);
  };
  window.nameDraws=()=>[...document.querySelectorAll('.name-type canvas')].map(el=>({
    ...draws.get(el),cell:Number(el.dataset.cell),hidden:getComputedStyle(el.previousElementSibling).opacity==='0',
    painted:el.getContext('2d').getImageData(0,0,el.width,el.height).data.some((v,i)=>i%4===3 && v>=210),
  }));
  // Track every presented pair, including ticks between Playwright samples.
  window.pairs=[];
  window.writeTimes=[];
  const text=Object.getOwnPropertyDescriptor(Node.prototype,'textContent');
  Object.defineProperty(Node.prototype,'textContent',{...text,set(value){
    if (this instanceof HTMLElement && this.hasAttribute('data-probabilities'))
      window.writeTimes.push(performance.now());
    text.set.call(this,value);
  }});
  const observer=new MutationObserver(()=>{
    const text=document.querySelector('[data-probabilities]')?.textContent;
    if (text && text!==window.pairs.at(-1)) window.pairs.push(text);
  });
  observer.observe(document,{subtree:true,childList:true,characterData:true});
}

async function checkOutput(page) {
  const rows=await page.locator('[data-probabilities]').evaluate(el=>{
    const range=document.createRange(), lines=new Map();
    const text=el.firstChild;
    for (let i=0;i<text.length;i++) {
      const ch=text.data[i];
      if (ch==='\n') continue;
      range.setStart(text,i); range.setEnd(text,i+1);
      const {top}=range.getBoundingClientRect();
      lines.set(top,(lines.get(top)??'')+ch);
    }
    return [...lines.values()];
  });
  assert.equal(rows.length,2,'Output must occupy two rendered lines');
  assert.ok(rows.every(line=>!line.trimEnd().endsWith('·')),JSON.stringify(rows));
  assert.match(rows[0],/^p\(specimen\) \d\.\d\d$/);
  assert.match(rows[1],/^p\(character\) \d\.\d\d$/);
}

async function checkStillPlacement(page,label) {
  const result=await page.evaluate(async()=>{
    const img=[...document.querySelectorAll('#portrait-mount img')].find(el=>el.offsetWidth);
    await img.decode();
    const b=img.getBoundingClientRect(), c=document.createElement('canvas');
    c.width=Math.round(b.width); c.height=Math.round(b.height);
    const ctx=c.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(img,0,0,c.width,c.height);
    const rgba=ctx.getImageData(0,0,c.width,c.height).data;
    const last=rgba.findLastIndex((value,i)=>i%4===3 && value>0);
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const ghost=rect('.arrival-ghost'), step=ghost.height/21;
    return {top:b.top,bottom:b.bottom,fold:innerHeight,
      name:rect('.name-left .name-type').left,eyebrow:rect('.name-left .eyebrow').left,
      base:b.top+Math.floor(last/(4*c.width))+1,foot:ghost.bottom,step,
      centered:Math.abs(ghost.left+ghost.width/2-b.left-b.width/2)<=1 && ghost.width<=b.width+2*step};
  });
  const detail=label+' '+JSON.stringify(result);
  assert.ok(result.top>=0 && result.bottom<=result.fold,'still fold '+detail);
  assert.ok(Math.abs(result.name-result.eyebrow)<=1,'still name '+detail);
  assert.ok(result.centered && result.foot<=result.base && result.base-result.foot<=result.step,'still ghost '+detail);
  console.log('PASS',detail);
}

async function checkMotionPlacement(page,label,model) {
  const crown=JSON.parse(readFileSync('public/media/bust.json','utf8')).crown;
  await page.goto(base+'/?debug');
  await page.waitForFunction(()=>window.__stage?.placement() && document.querySelector('.arrival-ghost canvas'));
  // Wait out the poster-to-print reveal without taking a full debug readback.
  const first=await page.evaluate(()=>window.__stage.placement().time);
  await page.waitForFunction(first=>window.__stage.placement()?.time>=first+1100,first);
  assert.equal(await page.locator('.film').getAttribute('data-print'),model);
  const result=await page.evaluate(crown=>{
    const [cx,eyeY,headPx]=window.__stage.placement().css;
    const ghost=document.querySelector('.arrival-ghost').getBoundingClientRect();
    const dock=document.querySelector('[data-dock=arrive]').getBoundingClientRect();
    return {floor:innerHeight,foot:ghost.bottom,top:ghost.top,crown:eyeY-crown*headPx,
      center:ghost.left+ghost.width/2,cx,step:ghost.height/21,min:dock.height/21};
  },crown);
  const {floor,foot,top,center,cx,step,min}=result;
  assert.ok(Math.abs(foot-floor)<=1 && top<=result.crown && Math.abs(center-cx)<=1 &&
    step>=min && step===Math.ceil(Math.max(min,(floor-result.crown)/21)),label+' ghost placement '+JSON.stringify(result));
  console.log('PASS',label,'motion ghost',result);
}

async function checkDissolves(page,label,model) {
  // Park before navigation. Deliver the stationary mouse to the new dock
  // as soon as it subscribes, including on Chromium without a native enter.
  const point=await page.locator('[data-dock=arrive]').evaluate(el=>{
    const b=el.getBoundingClientRect();
    return {x:b.left+b.width/2,y:b.top+b.height*.43};
  });
  await page.mouse.move(point.x,point.y);
  await page.addInitScript(({x,y})=>{
    window.lensFrames=[];
    window.addEventListener('stage-lens',event=>{
      const frame=event.detail;
      window.lensFrames.push(frame);
      // Stage publishes to the throttled card just after characterShare returns.
      queueMicrotask(()=>{
        const pair=document.querySelector('[data-probabilities]').textContent.match(/\d\.\d\d/g);
        frame.shown=Number(pair[Number(frame.character)]);
      });
    });
    function park() {
      if (!window.__stage) return requestAnimationFrame(park);
      const dock=document.querySelector('[data-dock=arrive]');
      const mouse={pointerType:'mouse',clientX:x,clientY:y};
      dock.dispatchEvent(new PointerEvent('pointerenter',mouse));
      dock.dispatchEvent(new PointerEvent('pointermove',{...mouse,bubbles:true}));
    }
    requestAnimationFrame(park);
  },point);
  await page.goto(base+'/?debug&lens');
  for (const pass of ['opening','return']) {
    if (pass==='return') {
      await page.evaluate(()=>scrollTo(0,1400));
      await page.waitForFunction(()=>scrollY===1400 && document.querySelector('.lens-ring').hidden &&
        document.querySelector('.film').dataset.print==='specimen');
      await page.waitForTimeout(500);
      await page.evaluate(()=>{window.lensFrames=[];scrollTo(0,0);});
    }
    // Wait for the fence for the last submission in the window as well.
    await page.waitForFunction(()=>window.lensFrames.some(f=>
      f.measurement && f.measurement.time>=window.lensFrames[0].time+2500));
    const frames=await page.evaluate(()=>window.lensFrames);
    const readings=frames.filter(f=>f.measurement).map(f=>f.measurement);
    const worst=Math.max(...readings.map(m=>Math.abs(m.measured-m.other)));
    const minimum=Math.min(...frames.map(f=>Math.min(f.shown,f.character ? f.value : 1-f.value)));
    const details=label+' '+pass+' '+JSON.stringify({count:readings.length,worst,minimum});
    assert.ok(readings.length>=2 && readings.at(-1).character===(model==='character'),details);
    if (pass==='opening') assert.ok(readings.some(m=>m.intro<1),'missed reveal '+details);
    assert.ok(worst<=.05 && readings.every(m=>m.measured<=.5 && m.measured>=0),details);
    assert.ok(minimum>=.5,'stale probability for the current print '+details);
    console.log('PASS',details);
  }
}

async function checkNeighbors(page) {
  const samples=await page.locator('.arrival-ghost canvas').evaluate(async c=>{
    const ctx=c.getContext('2d'), counts=[];
    for (let frame=0;frame<25;frame++) {
      await new Promise(resolve=>setTimeout(resolve,200));
      const bytes=ctx.getImageData(0,0,16,21).data;
      const light=i=>bytes[i*4]===31;
      let lone=0;
      for (let i=0;i<336;i++) {
        if (!light(i) || light(i-16) || light(i+16)) continue;
        if (i%16>0 && light(i-1)) continue;
        if (i%16<15 && light(i+1)) continue;
        lone++;
      }
      counts.push(lone);
    }
    return counts;
  });
  assert.equal(samples.length,25);
  assert.ok(samples.every(n=>n===0),'lone ghost blocks '+samples);
}

function instrumentReads() {
  const gl=WebGL2RenderingContext.prototype, read=gl.readPixels;
  gl.readPixels=function(x,y,w,h,...rest) {
    window.capturingReads?.push([w,h]);
    return read.call(this,x,y,w,h,...rest);
  };
}

async function checkReadback(page,lens) {
  const calls=await page.evaluate(async()=>{
    window.capturingReads=[];
    await new Promise(resolve=>setTimeout(resolve,3000));
    const calls=window.capturingReads;
    delete window.capturingReads;
    return calls;
  });
  assert.ok(!new URL(page.url()).searchParams.has('debug'));
  if (!lens) assert.deepEqual(calls,[],'readback off the figure');
  else {
    const oversized=calls.find(([w,h])=>w>64 || h>64);
    assert.equal(oversized,undefined,'oversized lens read '+JSON.stringify(oversized));
    assert.ok(calls.length<=30,'more than 30 lens reads in 3 seconds');
  }
  console.log('PASS',lens?'lens':'rest',calls.length,'readbacks in 3 seconds',calls[0]??'');
}

async function checkStaticCard(browser) {
  const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:1440,height:900}});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await page.goto(base);
  assert.equal(await page.locator('.definition h2').innerText(),modelCard.title);
  assert.deepEqual(await page.locator('.model-card dt').allTextContents(),[modelCard.model,modelCard.training,modelCard.task,modelCard.output]);
  assert.deepEqual(await page.locator('.model-card dd').allInnerTexts(),[person.fullName,modelCard.trainingValue,arrival.gloss,readout.values(0)]);
  assert.deepEqual(await page.locator('.name-type').allInnerTexts(),[arrival.first,arrival.last]);
  assert.equal(await page.locator('.name-type[data-painted]').count(),0);
  await checkOutput(page);
  await page.close();
}

async function checkNames(page,label) {
  const word=page.locator('.name-right .name-type');
  await word.hover();
  await page.waitForFunction(()=>window.nameDraws().some(d=>d.lime));
  const draws=await page.evaluate(()=>window.nameDraws());
  assert.equal(draws.length,2);
  assert.ok(draws.every(d=>d.cell>=4 && d.painted && d.hidden && d.dots>30));
  const dotContrast=await page.locator('.name-left canvas').evaluate(c=>{
    const bytes=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
      .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    let min=Infinity;
    const bg=[23,82,54];
    for(let i=0;i<bytes.length;i+=4) if(bytes[i+3]>=210) {
      const rgb=bg.map((v,k)=>v+(bytes[i+k]-v)*bytes[i+3]/255);
      min=Math.min(min,(lum(rgb)+.05)/(lum(bg)+.05));
    }
    return min;
  });
  assert.ok(Number.isFinite(dotContrast) && dotContrast>=3);
  const lime=draws.reduce((n,d)=>n+d.lime,0), dots=draws.reduce((n,d)=>n+d.dots,0);
  assert.ok(lime>0 && lime<=dots*.06);
  // Count the rule (a pseudo-element), DOM accents, the printed rim and
  // each canvas that actually deposited lime. Only on-screen, visible ink counts.
  const accents=await page.evaluate(()=>{
    const ink='rgb(215, 242, 100)';
    const visible=el=>{const r=el.getBoundingClientRect();return r.width && r.height && r.left<innerWidth &&
      r.right>0 && r.top<innerHeight && r.bottom>0 && el.checkVisibility({opacityProperty:true,visibilityProperty:true});};
    const nodes=[...document.querySelectorAll('header *,#hero *, .arrival-notes *')].filter(visible);
    const dom=nodes.filter(el=>{const css=getComputedStyle(el);return css.backgroundColor===ink ||
      (css.color===ink && [...el.childNodes].some(n=>n.nodeType===3 && n.textContent.trim()));});
    return dom.length+Number(getComputedStyle(document.querySelector('.definition'),'::before').backgroundColor===ink)+
      Number(visible(document.querySelector('.print-stage')))+window.nameDraws().filter(d=>d.lime).length;
  });
  assert.ok(accents<=4,label+' lime elements '+accents);
  await page.waitForTimeout(1000);
  const quiet=await page.evaluate(()=>window.nameDraws().map(d=>d.frames));
  await page.waitForTimeout(200);
  assert.deepEqual(await page.evaluate(()=>window.nameDraws().map(d=>d.frames)),quiet);
  await shot(page,label+'-chen');
  console.log('PASS',label,'name dots',dots,'lime',lime,'viewport accents',accents);
}

async function checkGhost(page) {
  const ghost=await page.locator('.arrival-ghost canvas').evaluate(c=>{
    const colors=new Set(new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer));
    const b=c.getBoundingClientRect(),dock=c.closest('.dock').getBoundingClientRect();
    return {size:[c.width,c.height],colors:[...colors].sort(),step:b.height/21,min:dock.height/21,filter:getComputedStyle(c).imageRendering};
  });
  assert.deepEqual(ghost.size,[16,21]);
  assert.deepEqual(ghost.colors,[0xff365217,0xff3e5c1f].sort());
  assert.ok(ghost.step>=ghost.min && ghost.filter==='pixelated');
  const contrast=await page.locator('.definition').evaluate(el=>{
    function y(rgb) { const c=rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
      return .2126*c[0]+.7152*c[1]+.0722*c[2]; }
    return Math.min(...[...el.querySelectorAll('h2,dt,dd,button')].map(node=>
      (y(getComputedStyle(node).color.match(/\d+/g).slice(0,3).map(Number))+.05)/(y([31,92,62])+.05)));
  });
  assert.ok(contrast>=4.5,'card contrast '+contrast);
  const overlap=await page.evaluate(()=>{
    const gl=document.querySelector('.print-stage').getContext('webgl2');
    const draw=gl.drawArrays;
    return new Promise(resolve=>{
      gl.drawArrays=function(...args) {
        draw.apply(this,args);
        if(this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)) return;
        gl.drawArrays=draw;
        let ink=0;
        const range=document.createRange();
        const labels=document.createTreeWalker(document.querySelector('.definition'),NodeFilter.SHOW_TEXT);
        while(labels.nextNode()) {
          if(!labels.currentNode.textContent.trim()) continue;
          range.selectNodeContents(labels.currentNode);
          for(const b of range.getClientRects()) {
            const left=Math.ceil(b.left-.5),top=Math.ceil(b.top-.5);
            const w=Math.ceil(b.right-.5)-left,h=Math.ceil(b.bottom-.5)-top;
            const bytes=new Uint8Array(w*h*4);
            gl.readPixels(left,innerHeight-top-h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
            for(let i=3;i<bytes.length;i+=4) if(bytes[i]) ink++;
          }
        }
        resolve(ink);
      };
    });
  });
  assert.equal(overlap,0,'portrait pixels inside model-card text');
}

async function checkLens(page,model,requests,label) {
  const opposite=model==='specimen' ? /\/media\/character/ : /\/media\/bust(?:[.-])/;
  assert.deepEqual(requests.filter(p=>opposite.test(p)),[]);
  const point=await page.locator('[data-dock=arrive]').evaluate(el=>{
    const b=el.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height*.43};
  });
  await page.mouse.move(point.x,point.y);
  await page.waitForFunction(()=>!document.querySelector('.lens-ring').hidden);
  await page.waitForFunction(()=>!document.querySelector('[data-probabilities]').textContent.includes('1.00'));
  // Finish recording application reads before the pixel oracle reads its own references.
  if (label==='1440-specimen') await checkReadback(page,true);
  await checkOutput(page);
  // Composite both reference prints from the very same pose, idle frame and
  // wake textures. Compare every fragment on each side of the real circle.
  const stats=await page.evaluate(()=>{
    const gl=document.querySelector('.print-stage').getContext('webgl2');
    const fullRadius=document.querySelector('[data-dock=arrive]').offsetWidth*.13;
    return new Promise((resolve,reject)=>{
      const draw=gl.drawArrays;
      let parkedSince, parkedFrames=0;
      const timeout=setTimeout(()=>{gl.drawArrays=draw;reject(Error('Lens did not settle on the face'));},8000);
      gl.drawArrays=function(...args) {
        draw.apply(this,args);
        if (this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)) return;
        const p=gl.getParameter(gl.CURRENT_PROGRAM),loc=k=>gl.getUniformLocation(p,k), val=k=>gl.getUniform(p,loc(k));
        const [x,y,r]=val('uLens'), w=gl.canvas.width,h=gl.canvas.height;
        if (Math.abs(r-fullRadius)>.5) {
          parkedSince=undefined; parkedFrames=0; return;
        }
        parkedSince??=performance.now();
        if (++parkedFrames<3 || performance.now()-parkedSince<250) return;
        clearTimeout(timeout);
        gl.drawArrays=draw;
        const pixels=()=>{
          const bytes=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
          return new Uint32Array(bytes.buffer);
        };
        const actual=pixels(), chosen=val('uCharacter'), step=val('uCellPx'),alt=val('uAltStep');
        gl.uniform3f(loc('uLens'),0,0,0); draw.apply(gl,args); const outside=pixels();
        gl.uniform1i(loc('uCharacter'),!chosen); gl.uniform1f(loc('uCellPx'),alt);
        draw.apply(gl,args); const inside=pixels();
        gl.uniform1i(loc('uCharacter'),chosen);gl.uniform1f(loc('uCellPx'),step);
        gl.uniform3f(loc('uLens'),x,y,r); draw.apply(gl,args);
        let wrong=0,swapped=0,both=0,interior=0;
        const dpr=val('uDpr');
        for(let i=0;i<w*h;i++) {
          const inLens=Math.hypot((i%w+.5)/dpr-x,(h-Math.floor(i/w)-.5)/dpr-y)<r;
          if(actual[i] !== (inLens ? inside[i] : outside[i])) wrong++;
          if(inLens && inside[i]!==outside[i]) swapped++;
          if(actual[i]) {both++;if(inLens)interior++;}
        }
        // Stage publishes the sampled share after its draw call returns.
        queueMicrotask(()=>{
          const other=Number(document.querySelector('[data-probabilities]').textContent.match(chosen ?
            /p\(specimen\) ([\d.]+)/ : /p\(character\) ([\d.]+)/)[1]);
          resolve({wrong,swapped,share:interior/both,readout:other});
        });
      };
    });
  });
  assert.ok(stats.wrong<=2 && stats.swapped>100 && stats.share>0,JSON.stringify(stats));
  // The DOM samples at most ten times per second and rounds to hundredths.
  assert.ok(Math.abs(stats.share-stats.readout)<=.015,JSON.stringify(stats));
  await shot(page,label+'-lens');
  await page.mouse.move(15,20);
  await page.waitForFunction(()=>document.querySelector('.lens-ring').hidden);
  await page.mouse.move(point.x,point.y);
  await page.waitForFunction(()=>!document.querySelector('.lens-ring').hidden);
  const extra=requests.filter(p=>opposite.test(p));
  assert.deepEqual(extra.slice().sort(),(model==='specimen' ? ['/media/character.json','/media/character/idle.webp'] :
    ['/media/bust.bin','/media/bust.json']).sort());
  console.log('PASS',label,'lens pixels and alternate-model bytes',stats,extra.reduce((n,p)=>n+statSync('dist'+p).size,0));
  assert.deepEqual(await page.evaluate(()=>window.heroContexts()),['print-stage']);
  await page.mouse.move(15,20);
}

async function sealSettles(page, model) {
  const result=await page.evaluate(async model=>{
    const seal=document.querySelector('[data-dock=study]');
    const canvas=document.querySelector('.print-stage'), gl=canvas.getContext('webgl2');
    const size=96, bytes=new Uint8Array(size*size*4);
    const draw=gl.drawArrays;
    let lastChange=0, old, painted=0, frames=0;
    return new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{gl.drawArrays=draw; reject(Error('No Education seal frames'));},8000);
      const start=performance.now();
      gl.drawArrays=function(...args) {
        draw.apply(this,args);
        if (this.getParameter(this.DRAW_FRAMEBUFFER_BINDING) || canvas.parentElement!==seal ||
          canvas.closest('.film').dataset.print!==model) return;
        const b=seal.getBoundingClientRect();
        gl.readPixels(Math.round(b.left),Math.round(innerHeight-b.bottom),size,size,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
        let hash=1;
        painted=0;
        for (const color of new Uint32Array(bytes.buffer)) {
          hash=(Math.imul(hash,31)+color)|0;
          if (color) painted++;
        }
        const elapsed=performance.now()-start;
        if (hash!==old) { old=hash; lastChange=elapsed; }
        frames++;
        if (elapsed>=2200) {
          gl.drawArrays=draw; clearTimeout(timeout);
          resolve({lastChange,painted,frames});
        }
      };
      location.hash='#education';
      seal.scrollIntoView({block:'center',behavior:'instant'});
    });
  },model);
  assert.ok(result.frames>=3 && result.painted>1000 && result.lastChange<=1200,
    model+' Education seal '+JSON.stringify(result));
  console.log('PASS',page.viewportSize().width,model,'seal settled in',Math.ceil(result.lastChange),'ms');
}

async function picks(page,count,motion,label) {
  await page.evaluate(()=>{
    let state=91;window.drawnChoices=[];
    const original=crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues=bytes=>{
      if (!(bytes instanceof Uint8Array) || bytes.length!==1) return original(bytes);
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      bytes[0]=state>>>24;
      window.drawnChoices.push(bytes[0]<128?'specimen':'character');
      return bytes;
    };
  });
  const button=page.getByRole('button',{name:readout.pick,exact:true});
  const outcomes=new Set(), drawn=new Set();
  for(let i=0;i<count || (captures && outcomes.size<2);i++) {
    assert.ok(i<32,'missing pick outcome');
    const previous=await page.locator('html').getAttribute('data-model');
    await button.evaluate(b=>{
      window.pickStart=window.pairs.length;
      document.addEventListener('click',()=>{window.pickDisabled=b.disabled;},{once:true});
    });
    await button.click();
    const run=await page.evaluate(()=>({disabled:window.pickDisabled,start:window.pickStart}));
    assert.equal(run.disabled,motion);
    if(motion && i===0) {
      await page.waitForFunction(n=>window.pairs.length>=n+2,run.start);
      await shot(page,label+'-inference');
    }
    await page.waitForFunction(i=>window.drawnChoices.length===i+1 && !document.querySelector('.model-output button').disabled,i);
    const picked=await page.evaluate(()=>window.drawnChoices.at(-1));
    const changed=picked!==previous;
    assert.equal(await page.locator('html').getAttribute('data-model'),picked);
    assert.equal(await page.evaluate(()=>localStorage.getItem('portrait-model')),picked);
    assert.equal(await page.locator('.model-output [aria-live]').textContent(),readout.announce(picked,changed));
    await page.waitForFunction(expected=>document.querySelector('[data-probabilities]').textContent===expected,readout.values(picked==='character'?100:0));
    if(!outcomes.has(changed)) await shot(page,label+(changed?'-picked':'-kept'));
    outcomes.add(changed);drawn.add(picked);
  }
  if(count===20) assert.ok(outcomes.size===2 && drawn.size===2);
  const samples=await page.evaluate(()=>window.pairs);
  assert.ok(samples.every(s=>{
    const m=/^p\(specimen\) (\d\.\d\d)\np\(character\) (\d\.\d\d)$/.exec(s);
    return m && Math.round(Number(m[1])*100)+Math.round(Number(m[2])*100)===100;
  }));
  const times=await page.evaluate(()=>window.writeTimes);
  assert.ok(times.every((t,i)=>i<10 || t-times[i-10]>=999),'more than ten readout writes per second');
}

async function scrollPass(page,model) {
  if(!captures) return;
  await page.locator('.header-tools button[value='+model+']').evaluate(b=>b.click());
  const sections=await page.locator('[data-scene]').all();
  for (const section of [...sections,...sections.reverse()]) {
    await section.evaluate(el=>el.scrollIntoView({behavior:'instant'}));await page.waitForTimeout(140);
  }
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
}

async function stillHero(options,model,label) {
  const page=await browser.newPage(options);
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await page.addInitScript(instrument);
  await page.addInitScript(model=>localStorage.setItem('portrait-model',model),model);
  await page.goto(base);
  await page.locator('.film[data-stage=still]').waitFor();
  await page.locator('.name-type[data-painted]').first().waitFor();
  assert.equal(await page.locator('.name-type canvas,.arrival-ghost canvas').count(),0);
  const impression=await page.locator('.name-type').evaluateAll(nodes=>nodes.every(el=>
    getComputedStyle(el).backgroundImage.includes('image/png') && getComputedStyle(el.firstElementChild).opacity==='0'));
  assert.ok(impression);
  await checkStillPlacement(page,label);
  await checkOutput(page);
  assert.equal(await page.locator('[data-probabilities]').textContent(),readout.values(model==='character'?100:0));
  await shot(page,label+'-still');
  await page.locator('.name-right .name-type').hover();await shot(page,label+'-chen');
  const dock=page.locator('[data-dock=arrive]');
  await dock.scrollIntoViewIfNeeded();
  const b=await dock.boundingBox();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
  const isolate=await page.locator('.arrival-ghost').screenshot({style:'#portrait-mount { visibility:hidden !important; }'});
  const staticTones=await page.evaluate(async png=>{
    const image=new Image();image.src='data:image/png;base64,'+png;await image.decode();
    const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
    const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
    const colors=new Uint32Array(ctx.getImageData(0,0,c.width,c.height).data.buffer);
    return [...new Set(colors)].sort();
  },isolate.toString('base64'));
  assert.deepEqual(staticTones,[0xff365217,0xff3e5c1f].sort(),label+' static ghost tones');
  assert.ok(await page.locator('.lens-ring').isHidden());
  assert.deepEqual(await page.evaluate(()=>window.heroContexts()),[]);
  await picks(page,3,false,label);
  await scrollPass(page,model);
  await page.close();
}

const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:0}});
const base='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch();
try {
  await checkStaticCard(browser);
  for (const [width,height] of [[1440,900],[1024,768]]) for (const model of ['specimen','character']) {
    const page=await browser.newPage({viewport:{width,height}});
    await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
    const label=width+'-'+model;
    if (label==='1440-specimen') await page.addInitScript(instrumentReads);
    const requests=[];
    page.on('request',r=>requests.push(new URL(r.url()).pathname));
    await page.addInitScript(instrument);
    await page.addInitScript(model=>localStorage.setItem('portrait-model',model),model);
    let release;
    const fonts=new Promise(resolve=>{release=resolve;});
    await page.route('**/newsreader-latin-regular*.woff2',async route=>{await fonts;await route.continue();});
    await page.goto(base,{waitUntil:'domcontentloaded'});
    const fallback=await page.locator('.name-type > span').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).opacity));
    assert.deepEqual(fallback,['1','1']); release();
    await page.locator('.film[data-print='+model+']').waitFor();
    await page.locator('.name-type canvas').first().waitFor();
    await page.waitForTimeout(2300);
    await shot(page,label+'-rest');
    await checkOutput(page);
    if (label==='1440-specimen') {
      await page.mouse.move(15,20);
      await Promise.all([checkReadback(page,false),checkNeighbors(page)]);
    }
    assert.equal(await page.locator('[data-probabilities]').textContent(),readout.values(model==='character'?100:0));
    await checkNames(page,label);
    await checkGhost(page);
    await checkLens(page,model,requests,label);
    await picks(page,width===1440 && model==='specimen'?20:3,true,label);
    await page.locator('.header-tools button[value=character]').evaluate(b=>b.click());
    await page.evaluate(()=>scrollTo(0,.61*(document.querySelector('.opening').offsetHeight-innerHeight)));
    await page.locator('.film[data-print=specimen]').waitFor();
    await page.waitForFunction(()=>[...document.querySelectorAll('.proof-pins li a')].filter(a=>getComputedStyle(a).pointerEvents==='auto').length===6);
    assert.ok(await page.locator('.lens-ring').isHidden());
    await page.locator('.header-tools button[value='+model+']').evaluate(b=>b.click());
    await page.evaluate(()=>scrollTo(0,0));
    await page.locator('.film[data-print='+model+']').waitFor();
    await sealSettles(page,model);
    await scrollPass(page,model);
    await checkMotionPlacement(page,label,model);
    await checkDissolves(page,label,model);
    await page.close();
  }
  for(const model of ['specimen','character']) {
    await stillHero({viewport:{width:390,height:844},hasTouch:true,isMobile:true},model,'390-'+model);
    await stillHero({viewport:{width:1440,height:900},reducedMotion:'reduce'},model,'reduced-'+model);
    await stillHero({viewport:{width:1024,height:768},reducedMotion:'reduce'},model,'reduced-1024-'+model);
  }
  const touch=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true});
  await touch.addInitScript(specimenVisit);
  await touch.goto(base);await touch.locator('.film[data-stage=on]').waitFor();
  await touch.locator('[data-dock=arrive]').tap();
  assert.ok(await touch.locator('.lens-ring').isHidden());
  assert.equal(await touch.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.includes('/media/character')).length),0);
  await touch.close();
} finally {
  await browser.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
