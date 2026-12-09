import assert from 'node:assert/strict';
import {preview} from 'vite';
import {chromium} from 'playwright';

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

const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:0}});
const base='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch();
try {
  for (const [width,height] of [[1440,900],[1024,768]]) for (const model of ['specimen','character']) {
    const page=await browser.newPage({viewport:{width,height}});
    await page.addInitScript(model=>localStorage.setItem('portrait-model',model),model);
    await page.goto(base);
    await page.locator('.film[data-print='+model+']').waitFor();
    await sealSettles(page,model);
    await page.close();
  }
} finally {
  await browser.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
