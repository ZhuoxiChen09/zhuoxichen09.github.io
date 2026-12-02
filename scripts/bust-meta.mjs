import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

const manifest = new URL('../public/media/bust.json', import.meta.url);
const info = JSON.parse(await readFile(manifest, 'utf8'));
const file = await readFile(new URL('bust.bin', manifest));
const packed = file[0] === 0x1f && file[1] === 0x8b ? gunzipSync(file) : file;
const count = packed.readUInt32LE(4);
const indices = packed.readUInt32LE(8);
if (packed.toString('ascii', 0, 4) !== 'P7B1' || !count || !indices || indices % 3 ||
    packed.length !== 16 + count * 12 + indices * 4) throw new Error('Invalid delivery mesh');

const { min, max } = info.bounds;
function coordinate(vertex, axis) {
  return min[axis] + packed.readUInt16LE(16 + vertex * 12 + axis * 2) * (max[axis] - min[axis]) / 65535;
}

let crown = -Infinity, bottom = Infinity, chin = Infinity;
let halfWidth = 0, headHalfWidth = 0, headHalfWidthAtEye = 0, neckZ = 0, neckCount = 0;
for (let i = 0; i < count; i++) {
  const x = Math.abs(coordinate(i, 0)), y = coordinate(i, 1), z = coordinate(i, 2);
  crown = Math.max(crown, y);
  bottom = Math.min(bottom, y);
  halfWidth = Math.max(halfWidth, x);
  if (x < .02 && z < 0 && y > -.6) chin = Math.min(chin, y);
  if (Math.abs(y) < .15) headHalfWidthAtEye = Math.max(headHalfWidthAtEye, x);
  if (Math.abs(y + .45) < .01) { neckZ += z; neckCount++; }
}
for (let i = 0; i < count; i++) {
  if (coordinate(i, 1) > chin) headHalfWidth = Math.max(headHalfWidth, Math.abs(coordinate(i, 0)));
}
if (!Number.isFinite(chin) || !neckCount || !headHalfWidthAtEye) throw new Error('Missing face measurements');
const measured = { crown, chin, bottom, eye: 0, halfWidth, headHalfWidth, headHalfWidthAtEye,
  nod: [-.45, neckZ / neckCount], yaw: [-1.25, 1.25] };

// Rasterize only triangles crossing the eye sockets. Selecting the nearest Z
// at each XY sample excludes folded lids, backfaces and the hair behind them.
function socketSurface() {
  const aperture = headHalfWidthAtEye;
  const triangles = [];
  const table = 16 + count*12;
  for (let k=0; k<indices; k+=3) {
    const vertices = [0,1,2].map(d=>packed.readUInt32LE(table+4*(k+d)));
    const a = vertices.map(i=>[coordinate(i,0),coordinate(i,1),coordinate(i,2)]);
    if (a.every(p=>p[2]>0) || a.every(p=>p[1]>aperture*.42) || a.every(p=>p[1]<-aperture*.42) ||
        a.every(p=>p[0]>aperture*.8) || a.every(p=>p[0]<-aperture*.8)) continue;
    const [p,q,r]=a, dx=q[0]-p[0], dy=q[1]-p[1], ex=r[0]-p[0], ey=r[1]-p[1];
    const det=dx*ey-dy*ex;
    if (Math.abs(det)<1e-12) continue;
    triangles.push({p,q,r,dx,dy,ex,ey,det});
  }
  return (x,y) => {
    let front=Infinity;
    for (const {p,q,r,dx,dy,ex,ey,det} of triangles) {
      const ox=x-p[0], oy=y-p[1];
      const u=(ey*ox-ex*oy)/det, v=(dx*oy-dy*ox)/det;
      if (u>=0 && v>=0 && u+v<=1) front=Math.min(front,p[2]+u*(q[2]-p[2])+v*(r[2]-p[2]));
    }
    return front;
  };
}

function findEyes() {
  const front=socketSurface();
  const half=headHalfWidthAtEye, grid=half/200, eye=info.eye ?? 0;
  return [-1,1].map(side=>{
    const outline=[], inside=[];
    for (let ix=30;ix<=124;ix++) {
      const x=side*ix*grid;
      const depths=Array.from({length:65},(_,i)=>front(x,eye+(i-32)*grid));
      const ridge=(lo,hi)=>{
        let best=lo;
        for(let i=lo+1;i<=hi;i++) if(depths[i]<depths[best]) best=i;
        return Number.isFinite(depths[best]) && best>lo && best<hi ? best : -1;
      };
      // The two forward lid ridges enclose the recessed surface. At the
      // corners they merge into cheek or brow and no longer bound a disc.
      const low=ridge(2,30), high=ridge(34,62);
      if(low<0 || high<0) { outline.push([x,eye]); continue; }
      outline.push([x,eye+(low-32)*grid],[x,eye+(high-32)*grid]);
      for(let i=low+1;i<high;i++) inside.push({x,y:eye+(i-32)*grid,z:depths[i]});
    }
    const candidates=inside.map(s=>({...s,clearance:Math.min(...outline.map(([x,y])=>Math.hypot(x-s.x,y-s.y)))}));
    const radius=Math.max(...candidates.map(s=>s.clearance));
    if(!Number.isFinite(radius) || radius<=grid) throw new Error('No bounded orbital socket');
    // Search the front surface for its deepest sample where the measured
    // iris fits, within one surface-sampling step of the largest fitted disc.
    const center=candidates.filter(s=>s.clearance>=radius-grid).sort((a,b)=>b.z-a.z)[0];
    const {x,y,z}=center, r=center.clearance;
    const dx=(front(x+grid,y)-front(x-grid,y))/(2*grid);
    const dy=(front(x,y+grid)-front(x,y-grid))/(2*grid);
    const len=Math.hypot(dx,dy,1);
    return {p:[x,y,z],n:[dx/len,dy/len,-1/len],r};
  });
}

measured.eyes = findEyes();

if (process.argv.includes('--check')) {
  for (const [key, expected] of Object.entries(measured)) {
    const actual = info[key];
    function close(a,b) {
      if (Array.isArray(b)) return Array.isArray(a) && a.length===b.length && b.every((v,i)=>close(a[i],v));
      if (typeof b==='object') return !!a && Object.keys(b).every(k=>close(a[k],b[k]));
      return Number.isFinite(a) && Math.abs(a-b)<=.0001;
    }
    const valid = close(actual,expected);
    if (!valid) throw new Error(key + ' in bust.json differs from the measured value ' + JSON.stringify(expected));
  }
  console.log('Verified bust framing against ' + count + ' delivery vertices.');
} else {
  await writeFile(manifest, JSON.stringify({ ...info, ...measured }, null, 2) + '\n');
}
