import { specimenVisit } from './specimen-visit.mjs';
import assert from 'node:assert/strict';
import { readdir, stat, readFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { withRoomFixture } from './verify-rooms.mjs';

const palette=['0d3523','175236','e9e3d0','d7f264'].map(s=>parseInt(s,16));
const alt='Pixel-printed cartoon portrait of Zhuoxi Chen';
const captures=process.env.CHARACTER_CAPTURES;
const record=async (page,name)=>{if (captures) await page.screenshot({path:join(captures,name+'.png')});};
const server=await preview({preview:{port:0,host:'127.0.0.1'}});
const base='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch();
const log=message=>console.log('PASS Character '+message);
const path='/media/character/';
const files=await readdir('dist'+path);
const manifest=JSON.parse(await readFile('dist/media/character.json','utf8'));
const animation=path+(manifest.turn?'turn':'idle')+'.webp';
async function checkFiles() {
  const lengths=await Promise.all([...files.map(f=>'dist'+path+f),'dist/media/character.json'].map(async f=>(await stat(f)).size));
  const bytes=lengths.reduce((a,b)=>a+b,0);
  assert.ok(bytes<=1_500_000 && Math.max(...lengths)<=6_000_000,'Character delivery budget: '+bytes);
  const page=await browser.newPage();
  for (const f of files) {
    const file=await readFile('dist'+path+f);
    assert.ok(file.includes(Buffer.from('VP8L')),'lossless WebP: '+f);
    const toneSheet=!f.startsWith('poster-');
    const result=await page.evaluate(async ({url,palette,toneSheet})=>{
      const im=new Image(); im.src=url; await im.decode();
      const can=document.createElement('canvas'); can.width=im.width; can.height=im.height;
      const ctx=can.getContext('2d');ctx.drawImage(im,0,0);
      const data=ctx.getImageData(0,0,im.width,im.height).data;
      let opaque=0,bad=0,sun=0,offGrid=0;
      const step=im.width<160 ? 2 : 4, colors=new Uint32Array(data.buffer);
      for(let p=0;p<data.length;p+=4) {
        if (!toneSheet) {
          const i=p/4, x=i%im.width, y=Math.floor(i/im.width);
          if ((x%step && colors[i]!==colors[i-1]) || (y%step && colors[i]!==colors[i-im.width])) offGrid++;
        }
        if (!data[p+3]) continue;
        const rgb=(data[p]<<16)+(data[p+1]<<8)+data[p+2];
        opaque++;
        const valid=toneSheet ? data[p]===data[p+1] && data[p]===data[p+2] : palette.includes(rgb);
        if (!valid || data[p+3]!==255) bad++;
        if (rgb===palette[3]) sun++;
      }
      return {opaque,bad,sun,offGrid};
    },{url:'data:image/webp;base64,'+file.toString('base64'),palette,toneSheet});
    assert.equal(result.offGrid,0,f+' stored print cell boundaries');
    assert.ok(result.opaque && !result.bad && result.sun/result.opaque<=.01,f+' decoded palette/alpha/sun '+JSON.stringify(result));
  }
  await page.close(); log('lossless delivery, binary alpha and four inks, '+bytes+' bytes');
}

async function walk(page, label) {
  if (!captures) return;
  await page.evaluate(async()=>{
    const wait=()=>new Promise(r=>setTimeout(r,100));
    const end=document.documentElement.scrollHeight-innerHeight, step=innerHeight*.75;
    for (let y=0;y<end;y+=step) {scrollTo(0,y); await wait();}
    scrollTo(0,end);
  });
  await page.waitForTimeout(500);
  await record(page,label+'-letter');
  for (const id of ['experience','education']) {
    await page.locator('#'+id).evaluate(el=>el.scrollIntoView({block:'center'}));
    await page.waitForTimeout(500);
    await record(page,label+'-'+id);
  }
  if (await page.locator('.film[data-stage=still]').count()) {
    for (const id of ['experience','education',...(await page.locator('#aside').count() ? ['aside'] : [])]) {
      await page.locator('#'+id).evaluate(el=>scrollTo(0,scrollY+el.getBoundingClientRect().top-innerHeight/2));
      await page.waitForTimeout(1200);
      await record(page,label+'-before-'+id);
    }
  }
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
  await page.evaluate(async()=>{
    for (let y=scrollY;y>0;y-=innerHeight*.75) {scrollTo(0,y); await new Promise(r=>setTimeout(r,100));}
    scrollTo(0,0);
  });
  await page.waitForTimeout(500);await record(page,label+'-arrive');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,label+' overflow');
}

// Every mark has a resting pose. The short Aside and the shelf-to-ledger
// hand-off can both share a viewport with the preceding room.
const printDocks=['arrive','shelf','roles','study','letter'];
async function settleDock(page,dock) {
  await page.evaluate(dock=>{
    let y=0;
    if (dock==='letter') y=document.documentElement.scrollHeight;
    else if (dock==='handoff') y=.70*(document.documentElement.scrollHeight-innerHeight);
    else if (dock==='measure') y=.4436*(document.querySelector('.opening').offsetHeight-innerHeight);
    else if (dock!=='arrive') {
      const anchor=document.querySelector('[data-dock="'+dock+'"]');
      y=scrollY+anchor.getBoundingClientRect().top-innerHeight*.22;
      if (dock==='roles') y=scrollY+document.querySelector('#experience').getBoundingClientRect().top+100;
    }
    scrollTo({top:y,behavior:'instant'});
  },dock);
  // Wait for the dock spring, model dissolve and fonts before reading a submitted frame.
  await page.evaluate(()=>document.fonts.ready);
  let prev;
  for(let attempt=0;attempt<40;attempt++) {
    await page.waitForTimeout(120);
    const rect=await page.evaluate(()=>{
      const gl=document.querySelector('.print-stage').getContext('webgl2');
      const p=gl.getParameter(gl.CURRENT_PROGRAM);
      if (!p || gl.getUniform(p,gl.getUniformLocation(p,'uDissolve'))!==0) return null;
      return Array.from(gl.getUniform(p,gl.getUniformLocation(p,'uRect')));
    });
    if (rect && prev && rect.every((v,i)=>Math.abs(v-prev[i])<.04)) return;
    prev=rect;
  }
  assert.fail('Dock did not settle: '+dock);
}

// Sample the first submitted frame after a scroll jump and the same stop
// again after settling. A timed fade or a spring on the clip would diverge.
async function roomStops(page, width, model, populated = false) {
  const stops = await page.evaluate(() => {
    const at = (selector, edge, fraction) =>
      scrollY + document.querySelector(selector).getBoundingClientRect()[edge] - fraction * innerHeight;
    const mark = document.querySelector('[data-dock=aside]')?.getBoundingClientRect();
    const bar = document.querySelector('.topbar').getBoundingClientRect().bottom;
    const letterHeight = document.querySelector('[data-dock=letter]').offsetHeight;
    return [
      ['shelf', 'stamp-out', at('.work-runway', 'bottom', 1.125)],
      ['roles', 'plate-in', at('[data-scene=roles]', 'top', .70)],
      ['roles', 'plate-out', at('[data-scene=study]', 'top', .76)],
      ['study', 'seal-in', at('[data-scene=study]', 'top', .515)],
      ['study', 'seal-out', at('[data-dock=study]', 'top', .12)],
      ...(mark ? [
        ['aside', 'mark-in', Math.max(at('[data-dock=study]', 'top', .038), at('[data-dock=aside]', 'top', .75))],
        ['aside', 'mark-out', scrollY + mark.top - bar + mark.height * .42],
      ] : []),
      ['letter', 'letter-in', at('#contact', 'bottom', 1) - letterHeight * .4],
    ];
  });
  assert.equal(stops.filter(([name]) => name === 'aside').length, populated ? 2 : 0);
  function frame({name, y}) {
    const canvas = document.querySelector('canvas.print-stage');
    const gl = canvas.getContext('webgl2');
    const draw = gl.drawArrays;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { gl.drawArrays = draw; reject(Error('No room frame')); }, 10000);
      gl.drawArrays = function(...args) {
        draw.apply(this, args);
        if (this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)) return;
        gl.drawArrays = draw;
        clearTimeout(timeout);
        try {
          const dock = document.querySelector('[data-dock=' + name + ']');
          const box = dock.getBoundingClientRect();
          const [x, y, w, h] = gl.getParameter(gl.SCISSOR_BOX);
          const bottom = gl.drawingBufferHeight - y;
          const error = Math.max(Math.abs(x-box.left), Math.abs(bottom-h-box.top),
            Math.abs(x+w-box.right), Math.abs(bottom-box.bottom));
          const pixels = new Uint8Array(w*h*4);
          gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          let opaque = 0;
          for (let i=3; i<pixels.length; i+=4) if (pixels[i]) opaque++;
          const p = gl.getParameter(gl.CURRENT_PROGRAM);
          resolve({clipped:gl.isEnabled(gl.SCISSOR_TEST) && canvas.parentElement === dock, error, opaque,
            dissolve:gl.getUniform(p,gl.getUniformLocation(p,'uDissolve'))});
        } catch (error) { reject(error); }
      };
      scrollTo({top:y, behavior:'instant'});
    });
  }
  for (const [name, label, y] of stops) {
    const first = await page.evaluate(frame, {name,y});
    await page.waitForTimeout(1200);
    const held = await page.evaluate(frame, {name,y});
    const detail = width + ' ' + model + ' ' + label + ' ' + JSON.stringify({first,held});
    assert.ok(first.clipped && held.clipped && Math.max(first.error,held.error) <= 1, detail);
    assert.ok(held.opaque > 0 && held.dissolve > .05 && held.dissolve < .95, detail);
    assert.ok(Math.abs(first.dissolve-held.dissolve) < .01, detail);
    await record(page, width + '-' + model + '-' + label);
  }
  await settleDock(page,'arrive');
  if (captures && width === 1024) {
    const face = await page.evaluate(() => {
      const {eyeY,headPx} = window.__stage.probe();
      return {x:Math.floor(window.__stage.placement().css[0]-headPx*.45), y:Math.max(0,Math.floor(eyeY-headPx*.42)),
        width:Math.ceil(headPx*.9),height:Math.ceil(headPx)};
    });
    await page.screenshot({clip:face, path:join(captures,width+'-'+model+'-face-detail.png')});
    for (const name of populated ? ['roles','aside'] : ['roles']) {
      await settleDock(page,name);
      const dock = page.locator('[data-dock='+name+']');
      await dock.screenshot({path:join(captures,width+'-'+model+'-'+name+'-detail.png')});
    }
    await settleDock(page,'arrive');
  }
  if (captures) {
    for (const name of ['shelf','study']) {
      await settleDock(page,name);
      const label = width+'-'+model+'-'+name;
      await record(page,label+'-room');
      await page.locator('[data-dock='+name+']').screenshot({path:join(captures,label+'-detail.png')});
    }
    await settleDock(page,'arrive');
  }
  log(width + ' ' + model + ' room clips follow the first frame and hold a partial print at rest');
}

async function readReference(page) {
  // Decode separately from the GPU texture so this works against an older build too.
  const bytes=await readFile('dist'+animation);
  await page.evaluate(async ({src,manifest})=>{
    const image=new Image(); image.src='data:image/webp;base64,'+src; await image.decode();
    const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    ctx.canvas.width=image.width; ctx.canvas.height=image.height; ctx.drawImage(image,0,0);
    window.characterReference={ctx,manifest};
  },{src:bytes.toString('base64'),manifest});
}

// This CPU reference integrates rectangles of source luminance by their exact
// overlap. Apply the screen in display-cell coordinates, independently of GLSL.
function comparePrint(palette) {
  const gl=document.querySelector('.print-stage').getContext('webgl2');
  let clip;
  const draw=gl.drawArrays;
  gl.drawArrays=function(...args) {
    draw.apply(this,args);
    if (!this.getParameter(this.DRAW_FRAMEBUFFER_BINDING))
      clip=this.isEnabled(this.SCISSOR_TEST) ? this.getParameter(this.SCISSOR_BOX) : null;
  };
  try { window.__stage.probe(); } finally { gl.drawArrays=draw; }
  const program=gl.getParameter(gl.CURRENT_PROGRAM);
  const uniform=k=>gl.getUniform(program,gl.getUniformLocation(program,k));
  if (!uniform('uCharacter')) throw Error('Expected a submitted Character frame');
  const tile=uniform('uTile'), [left,top,width,height]=uniform('uRect'), seal=uniform('uSeal');
  const keep=Array.from({length:uniform('uCount')},(_,i)=>uniform('uKeep['+i+']'));
  const {ctx,manifest:m}=window.characterReference;
  const fw=m.frame.width, fh=m.frame.height;
  const src=ctx.getImageData(tile[0]/tile[2]*fw,tile[1]/tile[3]*fh,fw,fh).data;
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  const bytes=new Uint8Array(w*h*4); gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
  const ranks=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  const blocks=new Map();
  let count=0,sun=0,offInk=0,referenceCount=0;
  const dock=gl.canvas.parentElement;
  const dockBox=dock.getBoundingClientRect();
  const cell=dock.hasAttribute('data-dock') && dockBox.width<160 ? 2 : 4;
  const sealRect=seal ? [dockBox.left,dockBox.top,dockBox.width,dockBox.height] : null;
  const half=cell/2;
  const ink32=new Uint32Array(bytes.buffer);
  const [clipX,clipY,clipW,clipH]=clip ?? [0,0,w,h];
  let offGrid=0, shortest=Infinity;
  const xStart=Math.max(0,clipX), xEnd=Math.min(w,clipX+clipW);
  for (let y=Math.max(0,clipY); y<Math.min(h,clipY+clipH); y++) {
    let start=xStart;
    for (let x=xStart;x<xEnd;x++) {
      const i=y*w+x;
      if (x>xStart && ink32[i]!==ink32[i-1]) {
        if (x%cell) offGrid++;
        // A scissor can cut a cell at either edge of the dock.
        if (start>xStart && ink32[i-1]) shortest=Math.min(shortest,x-start);
        start=x;
      }
      if (y>Math.max(0,clipY) && y%cell && ink32[i]!==ink32[i-w]) offGrid++;
    }
  }
  const head=m.headBox;
  const headFraction=head.height*height/(head.referenceWidth*700/540)/dockBox.height;
  for(let y=half;y<h;y+=cell) for(let x=half;x<w;x+=cell) {
    const index=4*(y*w+x), actual=bytes[index+3]!==0;
    const rgb=(bytes[index]<<16)+(bytes[index+1]<<8)+bytes[index+2];
    if (actual) {
      count++;
      if (bytes[index+3]!==255 || !palette.includes(rgb)) offInk++;
      if (rgb===palette[3]) sun++;
    }
    const u=(x-left)/width,v=(h-y-top)/height;
    const rank=(ranks[(Math.floor(y/cell)%4)*4+Math.floor(x/cell)%4]+.5)/16;
    let expected=null;
    if (u>=0 && v>=0 && u<1 && v<1 &&
      (!clip || (x>=clip[0] && y>=clip[1] && x<clip[0]+clip[2] && y<clip[1]+clip[3])) &&
      (!sealRect || Math.hypot((x-sealRect[0])/sealRect[2]-.5,(h-y-sealRect[1])/sealRect[3]-.5)<=1-seal*.5) &&
      !keep.some(([l,t,r,b])=>Math.hypot(Math.max(0,l-x-16,x-r-16),
        Math.max(0,t-(h-y)-16,(h-y)-b-16))<48*rank) &&
      rank<Math.min(u/.04,(1-u)/.04,(654-v*700)/24)) {
      const x0=(u-half/width)*fw,x1=(u+half/width)*fw,y0=(v-half/height)*fh,y1=(v+half/height)*fh;
      let coverage=0,sum=0;
      for(let sy=Math.max(0,Math.floor(y0));sy<Math.min(fh,Math.ceil(y1));sy++)
        for(let sx=Math.max(0,Math.floor(x0));sx<Math.min(fw,Math.ceil(x1));sx++) {
          const i=4*(sy*fw+sx);
          if (!src[i+3]) continue;
          const area=(Math.min(sx+1,x1)-Math.max(sx,x0))*(Math.min(sy+1,y1)-Math.max(sy,y0));
          coverage+=area;sum+=src[i]*area;
        }
      if (coverage>=(x1-x0)*(y1-y0)*.5) {
        const tone=sum/(255*coverage), level=Math.min(2,Math.pow(tone,.72)*2.45);
        expected=tone>.68 && rank<.07 ? 1 : (Math.floor(level)+Number(level%1>rank))/2;
        referenceCount++;
      }
    }
    if (!actual && expected===null) continue;
    const blockSize=8*cell;
    const key=Math.floor(y/blockSize)*Math.ceil(w/blockSize)+Math.floor(x/blockSize);
    const block=blocks.get(key) ?? {actual:0,expected:0,actualCount:0,expectedCount:0};
    block.actualCount+=Number(actual);block.expectedCount+=Number(expected!==null);
    block.actual+=actual ? (rgb===palette[0] ? 0 : rgb===palette[1] ? .5 : 1) : 0;
    block.expected+=expected ?? 0;
    blocks.set(key,block);
  }
  // Transparent cells have no ink tone. Average each print's foreground
  // independently, so empty space around fine marks cannot dilute the error.
  const errors=Array.from(blocks.values(),b=>
    Math.abs(b.actual/Math.max(1,b.actualCount)-b.expected/Math.max(1,b.expectedCount)));
  return {cell,submittedCell:uniform('uCellPx'),shortest,offGrid,headFraction,count,referenceCount,sun,offInk,blocks:errors.length,mean:errors.reduce((a,b)=>a+b,0)/errors.length,max:Math.max(...errors)};
}

async function checkDockPrints(page,width,docks=printDocks) {
  await readReference(page);
  for (const dock of docks) {
    await settleDock(page,dock);
    const stats=await page.evaluate(comparePrint,palette);
    const label=width+' '+dock+' '+JSON.stringify(stats);
    assert.ok(stats.submittedCell===stats.cell && !stats.offGrid && stats.shortest===stats.cell,label+' displayed cell runs');
    if (stats.cell===2) assert.ok(stats.headFraction>=.7 && stats.headFraction<1,label+' head and shoulders');
    assert.ok(stats.count && stats.referenceCount && !stats.offInk && stats.sun<=stats.count*.01,label+' inks/alpha');
    assert.ok(stats.mean<=.08 && stats.max<=.2,label+' 8x8-cell tone error');
    log(label);
  }
  await settleDock(page,'arrive');
}

async function populatedPrints(url) {
  for (const [width,height] of [[1440,900],[1024,768]]) {
    const page = await browser.newPage({viewport:{width,height}});
    await page.addInitScript(specimenVisit);
    await page.goto(url+'?debug',{waitUntil:'networkidle'});
    await page.locator('#aside .photo-pile').waitFor();
    await page.locator('.film[data-print=specimen]').waitFor();
    await roomStops(page,width,'specimen',true);
    await page.getByRole('button',{name:'Cartoon',exact:true}).click();
    await page.locator('.film[data-print=character]').waitFor();
    await checkDockPrints(page,width,['aside']);
    await roomStops(page,width,'character',true);
    await page.close();
  }
}

async function checkProofFocus(page, width) {
  // With the mesh already resident, Tab must not leave focus on a hidden
  // link for the duration of the Character-to-Specimen dissolve.
  await page.locator('[data-replay]').focus();
  await page.evaluate(() => {
    const link = document.querySelector('.proof-pins a');
    link.addEventListener('focus', () => {
      requestAnimationFrame(() => {
        const style = getComputedStyle(link.parentElement);
        window.proofFocus = {
          visible: link.matches(':focus-visible') && getComputedStyle(link).outlineStyle !== 'none',
          opacity: Number(style.opacity),
          interactive: style.pointerEvents === 'auto',
          print: document.querySelector('.film').dataset.print,
        };
      });
    }, {once:true});
  });
  await page.keyboard.press('Tab');
  await page.waitForFunction(() => window.proofFocus);
  const frame = await page.evaluate(() => window.proofFocus);
  assert.ok(frame.visible && frame.opacity > .99 && frame.interactive && frame.print === 'specimen',
    'first focused proof frame: ' + JSON.stringify(frame));
  log(width + ' first focused proof frame ' + JSON.stringify(frame));
  await page.keyboard.press('Shift+Tab');
  await page.locator('.film[data-print=character]').waitFor();
  await page.waitForTimeout(500);
}

async function motion(width,height,dpr=1) {
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr});
  await page.addInitScript(specimenVisit);
  const requests=[], specimenPosters=[];
  page.on('request',r=>{const p=new URL(r.url()).pathname;if(p.startsWith('/media/character')) requests.push(p);
    if (/^\/media\/bust-[^/]+\.webp$/.test(p)) specimenPosters.push(p);});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    const proto=WebGL2RenderingContext.prototype,draw=proto.drawArrays;
    proto.drawArrays=function(...args){
      const result=draw.apply(this,args);
      if (window.firstPose || !this.canvas.matches('.print-stage') || this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)) return result;
      const p=this.getParameter(this.CURRENT_PROGRAM), loc=this.getUniformLocation(p,'uIntro');
      if (loc && this.getUniform(p,loc)===0) {
        const rect=this.getUniform(p,this.getUniformLocation(p,'uRect'));
        const box=document.querySelector('[data-dock=arrive]').getBoundingClientRect();
        window.firstPose={rect:[...rect],box:[box.x,box.y,box.width,box.height]};
      }
      return result;
    };
  });
  await page.goto(base+'/?debug',{waitUntil:'networkidle'});
  await checkReveal(page,'Specimen');
  await page.locator('.film[data-print=specimen]').waitFor();
  if (dpr===1) {
    await walk(page,width+'-specimen');
    await roomStops(page,width,'specimen');
  }
  assert.deepEqual(requests,[],'Character requested under the pinned Specimen');
  const character=page.getByRole('button',{name:'Cartoon',exact:true});
  const specimen=page.getByRole('button',{name:'Scan',exact:true});
  await character.focus();await page.keyboard.press('Space');
  assert.equal(await character.getAttribute('aria-pressed'),'true','keyboard did not select Character');
  assert.equal(await specimen.getAttribute('aria-pressed'),'false','Specimen still pressed');
  await page.locator('.film[data-print=character]').waitFor();
  await page.waitForTimeout(700);
  const result=await page.evaluate(palette=>{
    const canvas=document.querySelector('.print-stage'), gl=canvas.getContext('webgl2');
    window.__stage.probe();
    const {width:w,height:h}=canvas, bytes=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    const stride=4*w/canvas.clientWidth, colors=new Uint32Array(bytes.buffer);
    let opaque=0,bad=0,sun=0,broken=0,runs=0,shortest=Infinity;
    for (let y=0;y<h;y++) {
      let start=0;
      for (let x=0;x<w;x++) {
        const i=y*w+x, p=4*i, rgb=(bytes[p]<<16)+(bytes[p+1]<<8)+bytes[p+2];
        if (bytes[p+3]) {
          opaque++; if (!palette.includes(rgb) || bytes[p+3]!==255) bad++;
          if (palette[3]===rgb) sun++;
        }
        if (x && colors[i]!==colors[i-1]) {
          if (colors[i-1]) {shortest=Math.min(shortest,x-start);runs++;}
          if (x%stride) broken++;
          start=x;
        }
        if (y && y%stride && colors[i]!==colors[i-w]) broken++;
      }
    }
    const program=gl.getParameter(gl.CURRENT_PROGRAM);
    return {opaque,bad,sun,broken,runs,shortest,stride,character:gl.getUniform(program,gl.getUniformLocation(program,'uCharacter'))};
  },palette);
  assert.ok(result.character && result.opaque>5000 && !result.bad,'composite palette/alpha: '+JSON.stringify(result));
  assert.ok(result.sun/result.opaque<=.01,'composite sun: '+JSON.stringify(result));
  assert.ok(result.runs>100 && !result.broken && result.shortest===result.stride,'four-CSS-pixel run lengths: '+JSON.stringify(result));
  const [axis,eye]=await page.evaluate(()=>window.__stage.placement().css);
  const face=await page.screenshot({clip:{x:Math.floor(axis/4)*4-64,y:Math.floor(eye/4)*4,width:128,height:64}});
  const display=await page.evaluate(async ({shot,palette,dpr})=>{
    const image=new Image();image.src='data:image/png;base64,'+shot;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(0,0,image.width,image.height).data;
    let off=0,broken=0,edges=0;
    for(let y=0;y<image.height;y++) for(let x=0;x<image.width;x++) {
      const i=4*(y*image.width+x);
      if(!palette.includes((pixels[i]<<16)+(pixels[i+1]<<8)+pixels[i+2])) off++;
      if(x && pixels[i]!==pixels[i-4]) {edges++; if(x%(4*dpr)) broken++;}
      if(y && pixels[i]!==pixels[i-4*image.width] && y%(4*dpr)) broken++;
    }
    return {off,broken,edges};
  },{shot:face.toString('base64'),palette,dpr});
  assert.ok(display.edges && !display.off && !display.broken,'displayed face grid: '+JSON.stringify(display));
  log(width+' DPR '+dpr+' composite '+JSON.stringify(result));
  if (dpr===1) await checkProofFocus(page,width);

  // Sample the same frame submission as the pins; a jump can cross both
  // the handoff and the first reveal threshold in a single scroll event.
  await page.evaluate(()=>{
    const gl=document.querySelector('.print-stage').getContext('webgl2');
    window.handoff=[];
    function sample(){
      const program=gl.getParameter(gl.CURRENT_PROGRAM);
      if(program && gl.getUniformLocation(program,'uCharacter')) {
        const opacity=Number(getComputedStyle(document.querySelector('.proof-pins li')).opacity);
        window.handoff.push({opacity,character:gl.getUniform(program,gl.getUniformLocation(program,'uCharacter')),
          dissolve:gl.getUniform(program,gl.getUniformLocation(program,'uDissolve'))});
      }
      if (!window.handoff.some(v=>v.opacity>.3)) requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
    const opening=document.querySelector('.opening');scrollTo(0,(opening.offsetHeight-innerHeight)*.4);
  });
  await page.waitForFunction(()=>window.handoff.some(v=>v.opacity>.3));
  const samples=await page.evaluate(()=>window.handoff);
  assert.ok(samples.every(f=>!f.opacity || (!f.character && !f.dissolve)),'pin appeared before the Specimen was whole: '+JSON.stringify(samples));
  await record(page,width+'-dpr'+dpr+'-character-measure');
  await page.evaluate(()=>scrollTo(0,0));
  await page.locator('.film[data-print=character]').waitFor();
  if (dpr===1) { await checkDockPrints(page,width); await walk(page,width+'-character'); await roomStops(page,width,'character'); }
  await specimen.focus();await page.keyboard.press('Enter');
  await page.locator('.film[data-print=specimen]').waitFor();
  await page.waitForTimeout(500);
  if (captures && width===1440 && dpr===1) {
    // Capture the submitted partial print before Chromium clears its backbuffer.
    await page.evaluate(()=>{
      const canvas=document.querySelector('.print-stage'),gl=canvas.getContext('webgl2');
      const draw=gl.drawArrays.bind(gl);
      gl.drawArrays=(...args)=>{
        draw(...args);
        const p=gl.getParameter(gl.CURRENT_PROGRAM),u=gl.getUniformLocation(p,'uDissolve');
        if(u && !gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) && gl.getUniform(p,u)>.08 && gl.getUniform(p,u)<.92){
          window.dissolving=canvas.toDataURL();gl.drawArrays=draw;
        }
      };
    });
  }
  await character.focus();await page.keyboard.press('Enter');
  await page.locator('.film[data-print=character]').waitFor();await page.waitForTimeout(500);
  if (captures && width===1440 && dpr===1) {
    const {writeFile}=await import('node:fs/promises');
    await page.waitForFunction(()=>!!window.dissolving);
    await writeFile(join(captures,'switch-print.png'),Buffer.from((await page.evaluate(()=>window.dissolving)).split(',')[1],'base64'));
    await page.evaluate(async()=>{
      const canvas=document.querySelector('.print-stage'), image=new Image();
      image.src=window.dissolving; await image.decode(); image.className=canvas.className;
      canvas.after(image);canvas.style.visibility='hidden';
    });
    await record(page,'switch-mid-dissolve');
    await page.evaluate(()=>{
      const canvas=document.querySelector('canvas.print-stage');document.querySelector('img.print-stage').remove();canvas.style.removeProperty('visibility');
    });
  }
  if (width===1024 && dpr===2) {
    // Exercise both buttons while the dissolve is running, under preview's normal cache headers.
    await page.evaluate(async () => {
      const buttons = document.querySelector('.print-controls .model-switch');
      for (let i=0;i<40;i++) {
        buttons.querySelector(i%2 ? '[value=character]' : '[value=specimen]').click();
        await new Promise(resolve => setTimeout(resolve,60+(i*73)%201));
      }
    });
    assert.equal(new Set(specimenPosters).size,specimenPosters.length,'Specimen poster requested twice: '+specimenPosters);
  }
  assert.ok(requests.includes('/media/character.json') && requests.includes(animation),'selected files missing');
  assert.equal(new Set(requests).size,requests.length,'Character file requested twice: '+requests);
  if (width===1440 && dpr===1) await firstPaint(page);
  assert.deepEqual(errors,[]);await page.close();log(width+' keyboard, Measure, reverse handoff and lazy requests');
}

async function checkReveal(page,label) {
  await page.waitForFunction(()=>!!window.firstPose);
  const {rect,box}=await page.evaluate(()=>window.firstPose);
  const tolerance=.02*box[3];
  assert.ok(rect.every((v,i)=>Math.abs(v-box[i])<=tolerance),label+' reveal outside poster box: '+JSON.stringify({rect,box}));
}

async function firstPaint(page) {
  let resume;
  const held=new Promise(r=>{resume=r;});
  await page.route('**/assets/*.js',async route=>{await held;await route.continue();});
  try {
    await page.reload({waitUntil:'commit'});
    const dock=page.locator('#portrait-mount');
    await dock.waitFor(); await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator('html').getAttribute('data-model'),'character','saved model missing before module');
    const load=await dock.evaluate(async el=>{
      const source=getComputedStyle(el,'::before').backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
      if (!source) return false;
      const img=new Image();img.src=source;await img.decode();return true;
    });
    assert.ok(load,'no pre-paint Character image');
    const actual=await dock.screenshot();
    await record(page,'reload-character-first-paint');
    // Independently force the known Character source as a reference image.
    await dock.evaluate(el=>el.style.setProperty('--first-portrait','url("/media/character/poster-540.webp")','important'));
    const expected=await dock.screenshot();
    assert.ok(actual.equals(expected),'first rendered dock differs from Character-only reference');
  } finally {resume();}
  await page.locator('.film[data-print=character]').waitFor();
  await checkReveal(page,'Character');
  assert.equal(await page.getByRole('button',{name:'Cartoon',exact:true}).getAttribute('aria-pressed'),'true');
  log('first painted dock equals the Character-only reference with application JavaScript held');
}

async function still(url,width,height,dpr,reduce,noWebGL=false) {
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,reducedMotion:reduce?'reduce':'no-preference'});
  await page.addInitScript(specimenVisit);
  const requested=[];
  page.on('request',r=>{const url=new URL(r.url()).pathname; if(url.startsWith(path)) requested.push(url);});
  if(noWebGL) await page.addInitScript(()=>Object.defineProperty(window,'WebGL2RenderingContext',{value:undefined}));
  await page.goto(url);await page.locator('.film[data-stage=still]').waitFor();
  const label=(url===base?'':'aside-')+(noWebGL?'no-webgl':width+(reduce?'-reduced':'')+'-dpr'+dpr);
  if (dpr===1 && !noWebGL) await walk(page,label+'-specimen');
  const button=page.getByRole('button',{name:'Cartoon',exact:true});
  await button.focus();await page.keyboard.press('Enter');
  await page.locator('#portrait-mount img[data-portrait=character]').waitFor();
  assert.equal(await page.locator('#aside .film-still:visible').count(), Number(url!==base), label+' Aside poster');
  // Wait for fonts as a precaution against layout shifts while positioning the poster.
  await page.evaluate(()=>document.fonts.ready);
  const displayed=new Set();
  for (const el of await page.locator('#portrait-mount img:visible,.film-still:visible').all()) {
    await el.evaluate(im=>im.scrollIntoView({block:'center',behavior:'instant'}));
    await el.evaluate(async im=>{
      await im.decode();
      // Decode alone does not guarantee a painted frame after the switch.
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
    const measure=()=>el.evaluate(im=>{
      const b=im.getBoundingClientRect();
      return {w:b.width,h:b.height,file:new URL(im.currentSrc).pathname,filter:getComputedStyle(im).imageRendering,alt:im.alt,
        dock:im.closest('[data-dock]').dataset.dock,left:b.left,top:b.top,scrollX,scrollY};
    });
    const box=await measure();
    displayed.add(box.file);
    assert.equal(box.alt,alt,label+' portrait alt');
    if(box.w<160) {
      assert.equal(box.file,path+'poster-'+box.w+'.webp',label+' native small head print');
      assert.equal(box.filter,'pixelated',label+' small print sampling');
    }
    if(box.w<200) continue;
    assert.equal(box.file,path+'poster-'+box.w+'.webp',label+' native width');
    assert.equal(box.h,Math.round(box.w*700/540),label+' native height');
    assert.equal(box.filter,'pixelated',label+' sampling');
    const shot=(await el.screenshot()).toString('base64');
    const after=await measure();
    const sample=await page.evaluate(async ({shot,palette})=>{
      const im=new Image();im.src='data:image/png;base64,'+shot;await im.decode();
      const can=document.createElement('canvas');can.width=im.width;can.height=im.height;
      const ctx=can.getContext('2d');ctx.drawImage(im,0,0);
      const {data}=ctx.getImageData(im.width*.44,im.height*.27,im.width*.18,im.height*.14);
      let off=0,colors=new Set();
      for(let i=0;i<data.length;i+=4) {
        const rgb=(data[i]<<16)+(data[i+1]<<8)+data[i+2];colors.add(rgb);
        if(!palette.includes(rgb)) off++;
      }
      return {bad:colors.size<2 ? -1 : off,distinct:colors.size,
        unexpected:[...colors].filter(rgb=>!palette.includes(rgb)).slice(0,8).map(rgb=>rgb.toString(16).padStart(6,'0'))};
    },{shot,palette});
    if(sample.bad!==0) {
      // Keep the exact PNG in the verification log even if the assertion text is truncated.
      const chunks=shot.match(/.{1,2048}/g);
      chunks.forEach((chunk,i)=>console.error('portrait-png '+(i+1)+'/'+chunks.length+' '+chunk));
    }
    assert.equal(sample.bad,0,label+' composited face off ink: '+JSON.stringify({before:box,after,sample}));
  }
  assert.equal(await page.evaluate(file=>performance.getEntriesByType('resource').some(r=>r.name.endsWith(file)),animation),false,'still loaded animation');
  assert.deepEqual(new Set(requested),displayed,label+' fetched a Character file it never shows');
  assert.equal(requested.length,displayed.size,label+' repeated still request: '+requested);
  if(dpr===1 && !noWebGL) await walk(page,label+'-character');
  if (width===390 && dpr===1 || width===1440 && reduce) {
    const cold=await browser.newPage({viewport:{width,height},reducedMotion:reduce?'reduce':'no-preference'});
    await cold.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
    const fetched=[];
    await cold.addInitScript(()=>localStorage.setItem('portrait-model','character'));
    cold.on('request',r=>{
      const url=new URL(r.url()).pathname;
      if(url.startsWith(path) || /^\/media\/bust-.*\.webp$/.test(url)) fetched.push(url);
    });
    await cold.goto(url,{waitUntil:'networkidle'});
    for (const img of await cold.locator('img[data-portrait=character]').all()) {
      await img.evaluate(el=>el.scrollIntoView({block:'center'}));
      await img.evaluate(el=>el.decode());
    }
    assert.deepEqual(fetched.sort(),[...displayed].sort(),label+' cold saved poster requests');
    await cold.close();
  }
  await page.close();log(label+' still posters are native, pixelated, zero off-ink face pixels');
}
async function captureShelfEntry(model) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  try {
    await page.addInitScript(model=>localStorage.setItem('portrait-model',model),model);
    await page.goto(base+'/#specimens');
    await page.locator('.film[data-stage=on][data-print='+model+'] #specimens[data-shelf=live] .archive-canvas').waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(1200);
    await record(page,'1440-'+model+'-direct-specimens');
  } finally { await page.close(); }
}

try {
  if (captures) {
    await mkdir(captures,{recursive:true});
    for (const model of ['specimen','character']) await captureShelfEntry(model);
  }
  await checkFiles();
  const staticPage=await browser.newPage({javaScriptEnabled:false});
  await staticPage.addInitScript(()=>sessionStorage.setItem('forward-pass','seen'));
  await staticPage.goto(base);
  assert.ok(!(await staticPage.getByRole('button',{name:'Cartoon',exact:true}).count()),'switch visible without scripting');
  await staticPage.close();
  const profiles = [[1440,900,1,true],[390,844,1,false],[375,667,1,false],[390,844,2,false],[375,667,3,false],[1440,900,1,false,true]];
  await withRoomFixture(async url => {
    await populatedPrints(url);
    for (const options of profiles) await still(url,...options);
  });
  await motion(1440,900);await motion(1024,768);
  await motion(1024,768,2);await motion(1024,768,3);
  for (const options of profiles) await still(base,...options);
} finally {
  await browser.close();await new Promise(resolve=>server.httpServer.close(resolve));
}
