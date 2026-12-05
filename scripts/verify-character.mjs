import assert from 'node:assert/strict';
import { readdir, stat, readFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';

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
    const result=await page.evaluate(async ({url,palette})=>{
      const im=new Image(); im.src=url; await im.decode();
      const can=document.createElement('canvas'); can.width=im.width; can.height=im.height;
      const ctx=can.getContext('2d');ctx.drawImage(im,0,0);
      const data=ctx.getImageData(0,0,im.width,im.height).data;
      let opaque=0,bad=0,sun=0;
      for(let p=0;p<data.length;p+=4) {
        if (!data[p+3]) continue;
        const rgb=(data[p]<<16)+(data[p+1]<<8)+data[p+2];
        opaque++; if (!palette.includes(rgb) || data[p+3]!==255) bad++;
        if (rgb===palette[3]) sun++;
      }
      return {opaque,bad,sun};
    },{url:'data:image/webp;base64,'+file.toString('base64'),palette});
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
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
  await page.evaluate(async()=>{
    for (let y=scrollY;y>0;y-=innerHeight*.75) {scrollTo(0,y); await new Promise(r=>setTimeout(r,100));}
    scrollTo(0,0);
  });
  await page.waitForTimeout(500);await record(page,label+'-arrive');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,label+' overflow');
}

async function motion(width,height,dpr=1) {
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr});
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
  if (dpr===1) await walk(page,width+'-specimen');
  assert.deepEqual(requests,[],'Character requested under the default Specimen');
  const character=page.getByRole('button',{name:'Character',exact:true});
  const specimen=page.getByRole('button',{name:'Specimen',exact:true});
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
  assert.equal(await page.locator('[data-heading]').textContent(),manifest.turn?'Character · tracking':'Character · idle');
  const eye=await page.evaluate(()=>window.__stage.probe().eyeY);
  const face=await page.screenshot({clip:{x:width/2-64,y:Math.floor(eye/4)*4,width:128,height:64}});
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
    const opening=document.querySelector('.opening');scrollTo(0,(opening.offsetHeight-innerHeight)*.42);
  });
  await page.waitForFunction(()=>window.handoff.some(v=>v.opacity>.3));
  const samples=await page.evaluate(()=>window.handoff);
  assert.ok(samples.every(f=>!f.opacity || (!f.character && !f.dissolve)),'pin appeared before the Specimen was whole: '+JSON.stringify(samples));
  await record(page,width+'-dpr'+dpr+'-character-measure');
  await page.evaluate(()=>scrollTo(0,0));
  await page.locator('.film[data-print=character]').waitFor();
  if (dpr===1) await walk(page,width+'-character');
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
      const buttons = document.querySelector('.header-tools .model-switch');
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
  assert.equal(await page.getByRole('button',{name:'Character',exact:true}).getAttribute('aria-pressed'),'true');
  log('first painted dock equals the Character-only reference with application JavaScript held');
}

async function still(width,height,dpr,reduce,noWebGL=false) {
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,reducedMotion:reduce?'reduce':'no-preference'});
  const requested=[];
  page.on('request',r=>{const url=new URL(r.url()).pathname; if(url.startsWith(path)) requested.push(url);});
  if(noWebGL) await page.addInitScript(()=>Object.defineProperty(window,'WebGL2RenderingContext',{value:undefined}));
  await page.goto(base);await page.locator('.film[data-stage=still]').waitFor();
  const label=noWebGL?'no-webgl':width+(reduce?'-reduced':'')+'-dpr'+dpr;
  if (dpr===1 && !noWebGL) await walk(page,label+'-specimen');
  if(width<740) await page.locator('.menu-toggle').click();
  const button=page.getByRole('button',{name:'Character',exact:true});
  await button.focus();await page.keyboard.press('Enter');
  if(width<740) await page.keyboard.press('Escape');
  await page.locator('#portrait-mount img[data-portrait=character]').waitFor();
  const displayed=new Set();
  for (const el of await page.locator('#portrait-mount img:visible,.film-still:visible').all()) {
    await el.evaluate(im=>im.scrollIntoView({block:'center'}));
    await el.evaluate(im=>im.decode());
    const box=await el.evaluate(im=>{
      const b=im.getBoundingClientRect();
      return {w:b.width,h:b.height,file:new URL(im.currentSrc).pathname,filter:getComputedStyle(im).imageRendering,alt:im.alt};
    });
    displayed.add(box.file);
    assert.equal(box.alt,alt,label+' portrait alt');
    if(box.w<200) continue;
    assert.equal(box.file,path+'poster-'+box.w+'.webp',label+' native width');
    assert.equal(box.h,Math.round(box.w*700/540),label+' native height');
    assert.equal(box.filter,'pixelated',label+' sampling');
    const shot=await el.screenshot();
    const bad=await page.evaluate(async ({shot,palette})=>{
      const im=new Image();im.src='data:image/png;base64,'+shot;await im.decode();
      const can=document.createElement('canvas');can.width=im.width;can.height=im.height;
      const ctx=can.getContext('2d');ctx.drawImage(im,0,0);
      const {data}=ctx.getImageData(im.width*.44,im.height*.27,im.width*.18,im.height*.14);
      let off=0,colors=new Set();
      for(let i=0;i<data.length;i+=4) {
        const rgb=(data[i]<<16)+(data[i+1]<<8)+data[i+2];colors.add(rgb);
        if(!palette.includes(rgb)) off++;
      }
      return colors.size<2 ? -1 : off;
    },{shot:shot.toString('base64'),palette});
    assert.equal(bad,0,label+' composited face off ink: '+box.file);
  }
  assert.equal(await page.evaluate(file=>performance.getEntriesByType('resource').some(r=>r.name.endsWith(file)),animation),false,'still loaded animation');
  assert.deepEqual(new Set(requested),displayed,label+' fetched a Character file it never shows');
  assert.equal(requested.length,displayed.size,label+' repeated still request: '+requested);
  if(dpr===1 && !noWebGL) await walk(page,label+'-character');
  if (width===390 && dpr===1 || width===1440 && reduce) {
    const cold=await browser.newPage({viewport:{width,height},reducedMotion:reduce?'reduce':'no-preference'});
    const fetched=[];
    await cold.addInitScript(()=>localStorage.setItem('portrait-model','character'));
    cold.on('request',r=>{
      const url=new URL(r.url()).pathname;
      if(url.startsWith(path) || /^\/media\/bust-.*\.webp$/.test(url)) fetched.push(url);
    });
    await cold.goto(base,{waitUntil:'networkidle'});
    for (const img of await cold.locator('img[data-portrait=character]').all()) {
      await img.evaluate(el=>el.scrollIntoView({block:'center'}));
      await img.evaluate(el=>el.decode());
    }
    assert.deepEqual(fetched.sort(),[...displayed].sort(),label+' cold saved poster requests');
    await cold.close();
  }
  await page.close();log(label+' still posters are native, pixelated, zero off-ink face pixels');
}
try {
  if (captures) await mkdir(captures,{recursive:true});
  await checkFiles();
  const staticPage=await browser.newPage({javaScriptEnabled:false});
  await staticPage.goto(base);
  assert.equal(await staticPage.locator('[data-heading]').textContent(),'Heading 036° · at rest','rest heading in prerender');
  assert.ok(!(await staticPage.getByRole('button',{name:'Character',exact:true}).count()),'switch visible without scripting');
  await staticPage.close();
  await motion(1440,900);await motion(1024,768);
  await motion(1024,768,2);await motion(1024,768,3);
  for (const options of [[1440,900,1,true],[390,844,1,false],[375,667,1,false],[390,844,2,false],[375,667,3,false],[1440,900,1,false,true]])
    await still(...options);
} finally {
  await browser.close();await new Promise(resolve=>server.httpServer.close(resolve));
}
