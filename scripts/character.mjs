// Run on the owner's PC: FFMPEG=/path/to/ffmpeg node scripts/character.mjs
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { createServer } from 'vite';

const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const media = 'public/media/character';
const width = 540, height = 700, cell = 4, fps = 12;
const frame = {width:192, height:249}; // Continuous tone samples, independent of the display grid.
const columns = 8;
const ranks = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const loader = await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false}});
const {INKS} = await loader.ssrLoadModule('/src/stage/engine/look.ts');
const {smallHeadRect} = await loader.ssrLoadModule('/src/stage/engine/layout.ts');
const headBox={x:76,y:60,width:380,height:414,referenceWidth:540};
await loader.close();
const inks = [INKS.deep, INKS.ink, INKS.paper, INKS.sun];
const files = new Map();
function ff(args, input) {
  const r = spawnSync(ffmpeg,['-hide_banner','-loglevel','error',...args],
    {input,maxBuffer:256*1024*1024,windowsHide:true});
  if (r.error || r.status !== 0) throw r.error ?? new Error(r.stderr.toString());
  return r.stdout;
}
function encode(name, rgba, w, h) {
  const size = w+'x'+h;
  const webp = ff(['-f','rawvideo','-pix_fmt','rgba','-s',size,'-i','pipe:0','-frames:v','1',
    '-c:v','libwebp','-lossless','1','-compression_level','6','-f','webp','pipe:1'],rgba);
  // Check the encoded result, including alpha; transparent RGB is immaterial.
  const decoded = ff(['-i','pipe:0','-f','rawvideo','-pix_fmt','rgba','pipe:1'],webp);
  if (decoded.length !== rgba.length) throw Error('Unexpected decoded size: '+name);
  for (let i=0; i<rgba.length; i+=4) {
    if (decoded[i+3]!==rgba[i+3] || (rgba[i+3] && decoded.readUInt32LE(i)!==rgba.readUInt32LE(i)))
      throw Error('Non-lossless Character file: '+name);
  }
  files.set(name,webp);
}
// Flood only chroma connected to the outside. Dark eyes and enclosed strands
// are foreground even when a compressed pixel resembles the backdrop.
function matte(rgb,blue) {
  const mask = new Uint8Array(width*height), queue = new Int32Array(mask.length);
  let head=0, tail=0;
  function visit(i) {
    if (mask[i]) return;
    const p=3*i, r=rgb[p], g=rgb[p+1], b=rgb[p+2];
    if (blue ? b>r+45 && b>g+40 : b-g>1 && r-g>30 && g<32) {
      mask[i]=1;
      queue[tail++]=i;
    } else mask[i]=2;
  }
  for (let x=0;x<width;x++) { visit(x); visit(mask.length-width+x); }
  for (let i=0;i<mask.length;i+=width) { visit(i); visit(i+width-1); }
  while (head<tail) {
    const i=queue[head++], x=i%width;
    if (x) visit(i-1);
    if (x+1<width) visit(i+1);
    if (i>=width) visit(i-width);
    if (i+width<mask.length) visit(i+width);
  }
  return mask;
}
function screenInk(tone,rank) {
  if (tone>.68 && rank<.07) return 3;
  const level=Math.min(2,Math.pow(tone,.72)*2.45);
  return Math.floor(level)+Number(level%1>rank);
}
function raster(rgb,mask,w,h,poster) {
  const out=Buffer.alloc(w*h*4);
  let opaque=0, suns=0;
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const left=Math.floor(x*width/w), right=Math.floor((x+1)*width/w);
    const top=Math.floor(y*height/h), bottom=Math.floor((y+1)*height/h);
    let n=0, light=0;
    for (let sy=top;sy<bottom;sy++) for (let sx=left;sx<right;sx++) {
      const i=sy*width+sx;
      if (mask[i]===1) continue;
      n++;
      light+=.2126*rgb[3*i]+.7152*rgb[3*i+1]+.0722*rgb[3*i+2];
    }
    if (!n || n<(right-left)*(bottom-top)*.5) continue;
    const tone=light/(n*255);
    if (!poster) {
      const value=Math.round(255*tone);
      out.set([value,value,value,255],(y*w+x)*4);
      continue;
    }
    const rank=(ranks[(y%4)*4+x%4]+.5)/16;
    const side=Math.min(x+.5,w-x-.5)/(.04*w);
    const foot=(654-(top+bottom)/2)/24;
    if (rank>=Math.min(side,foot)) continue;
    const ink=screenInk(tone,rank);
    out.set(inks[ink],(y*w+x)*4);
    out[(y*w+x)*4+3]=255;
    if (ink===3) suns++;
    opaque++;
  }
  if (poster && (!opaque || suns/opaque>.01)) throw Error('Character sun/coverage outside budget');
  return out;
}
function poster(rgb, mask, w) {
  const h=Math.round(w*height/width), cw=Math.ceil(w/cell), ch=Math.ceil(h/cell);
  const grid=raster(rgb,mask,cw,ch,true), out=Buffer.alloc(w*h*4);
  for (let y=0;y<h;y++) for (let x=0;x<w;x++)
    out.writeUInt32LE(grid.readUInt32LE(4*(Math.floor(y/cell)*cw+Math.floor(x/cell))),4*(y*w+x));
  encode('poster-'+w+'.webp',out,w,h);
}
// Screen a native still mark from the same continuous-tone tile used by the GPU.
function smallPoster(source,w,h) {
  const rect=smallHeadRect({x:0,y:0,w,h},headBox), step=2;
  const out=Buffer.alloc(w*h*4);
  for (let y=0;y<h;y+=step) for (let x=0;x<w;x+=step) {
    const x0=(x-rect.x)*frame.width/rect.w, x1=(x+step-rect.x)*frame.width/rect.w;
    const y0=(y-rect.y)*frame.height/rect.h, y1=(y+step-rect.y)*frame.height/rect.h;
    let weight=0, light=0;
    for (let sy=Math.max(0,Math.floor(y0));sy<Math.min(frame.height,Math.ceil(y1));sy++) {
      for (let sx=Math.max(0,Math.floor(x0));sx<Math.min(frame.width,Math.ceil(x1));sx++) {
        const i=4*(sy*frame.width+sx);
        if (!source[i+3]) continue;
        const area=(Math.min(sx+1,x1)-Math.max(sx,x0))*(Math.min(sy+1,y1)-Math.max(sy,y0));
        weight+=area; light+=source[i]*area;
      }
    }
    if (weight < .5*(x1-x0)*(y1-y0)) continue;
    const rank=(ranks[(y/step%4)*4+(x/step%4)]+.5)/16;
    const u=(x+step/2-rect.x)/rect.w, v=(y+step/2-rect.y)/rect.h;
    if (rank>=Math.min(u/.04,(1-u)/.04,(654-v*700)/24)) continue;
    const ink=screenInk(light/(weight*255),rank);
    for (let row=y;row<Math.min(h,y+step);row++) for (let col=x;col<Math.min(w,x+step);col++) {
      const i=4*(row*w+col);
      out.set(inks[ink],i); out[i+3]=255;
    }
  }
  encode('poster-'+w+'.webp',out,w,h);
}

function sequence(name) {
  const path='materials/kling/character-'+name+'.mp4';
  // The measured source crown and chin are y=83 and 627. This framing
  // places them at y=60 and 474 in the master, matching the printed scan.
  const filter='fps='+fps+':round=up,scale=808:1108,crop=708:918:50:5,scale=540:700:flags=area';
  const raw=ff(['-i',path,'-an','-vf',filter,'-pix_fmt','rgb24','-f','rawvideo','pipe:1']);
  const stride=width*height*3, count=raw.length/stride;
  if (!Number.isInteger(count) || count<2) throw Error('Empty or incomplete '+name+' sequence');
  const sheetWidth=columns*frame.width, sheetHeight=Math.ceil(count/columns)*frame.height;
  const sheet=Buffer.alloc(sheetWidth*sheetHeight*4);
  let previous, minIoU=1;
  for (let i=0;i<count;i++) {
    const rgb=raw.subarray(i*stride,(i+1)*stride), mask=matte(rgb,name==='turn');
    if (previous) {
      let intersection=0, union=0;
      for (let k=0;k<width*654;k++) {
        const a=mask[k]!==1, b=previous[k]!==1;
        if (a && b) intersection++;
        if (a || b) union++;
      }
      minIoU=Math.min(minIoU,intersection/union);
    }
    previous=mask;
    const cells=raster(rgb,mask,frame.width,frame.height,false);
    for (let row=0;row<frame.height;row++) {
      const dest=(Math.floor(i/columns)*frame.height+row)*sheetWidth+(i%columns)*frame.width;
      cells.copy(sheet,4*dest,4*frame.width*row,4*frame.width*(row+1));
    }
    if (name==='idle' && i===0) {
      for (const w of [216,270,324,540]) poster(rgb,mask,w);
      for (const [w,h] of [[24,31],[72,72],[88,114],[96,96]]) smallPoster(cells,w,h);
    }
  }
  console.log(name+': '+count+' frames, minimum consecutive head-and-shoulder IoU '+minIoU.toFixed(5));
  if (minIoU<.97) throw Error(name+' masks failed stability');
  encode(name+'.webp',sheet,sheetWidth,sheetHeight);
  return count;
}
const count=sequence('idle');
const turn=existsSync('materials/kling/character-turn.mp4');
const manifest={encoding:"luminance-alpha",frame,cell,columns,frameCount:count,fps,loop:'ping-pong',loopFrames:2*(count-1),
  headBox,turn};
if (turn) {
  const length=sequence('turn');
  manifest.turnYaw=Array.from({length},(_,i)=>-35+70*i/(length-1));
}
const json=JSON.stringify(manifest,null,2)+'\n';
const bytes=[...files.values()].reduce((sum,b)=>sum+b.length,Buffer.byteLength(json));
if (bytes>1_500_000) throw Error('Character exceeds 1.5 MB: '+bytes);
mkdirSync(media,{recursive:true});
for (const [name,buf] of files) writeFileSync(media+'/'+name,buf);
if (!turn && existsSync(media+'/turn.webp')) unlinkSync(media+'/turn.webp');
writeFileSync(media+'.json',json);
console.log(bytes+' bytes, '+manifest.loopFrames/fps+' seconds per idle loop');
