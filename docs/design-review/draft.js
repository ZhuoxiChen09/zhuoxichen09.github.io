// Local review prototype. The production router and WebGL engines belong to the build.
const cases = [
  {title:'MIDI & audio classification', question:'Can a model identify a composer from notes alone?', method:'Combine 280 handcrafted features with sequence models. Evaluate eight composers and ten audio tags.', evidence:'0.663 composer holdout accuracy and 0.637 tagging holdout mAP.', limits:'The data and checkpoints are absent from the public repository. Different tagging splits prevent a direct ensemble comparison.', repo:'midi-audio-music-classification', colors:['#174832','#e9e3d0']},
  {title:'Leadsheet to audio', question:'Can a melody become harmony, then sound?', method:'Train a Transformer on Nottingham and a harmonic-plus-noise synthesizer on a MAESTRO subset.', evidence:'About 58% top-1 chord accuracy and 91% top-5.', limits:'Laptop-scale training and 16 kHz audio. The demo has no published listening test.',repo:'leadsheet-to-audio',colors:['#c8cbb7','#204b39']},
  {title:'ImageJ TH intensity',question:'How can a lab measure the same four regions across slices?',method:'Calibrate a slice, place and adjust four regions of interest, then export area and intensity to CSV.',evidence:'A repeatable placement, adjustment and export procedure for the S. Leutgeb Lab.',limits:'Designed for one lab protocol. The cover is a schematic.',repo:'th-intensity-measurement',colors:['#2e4740','#e3dbc6']},
  {title:'Allen Cell Types',question:'How do electrical features separate neuronal types?',method:'Explore electrophysiological features from the Allen Cell Types dataset.',evidence:'The full case will identify the figures available in the public notebooks.',limits:'Exploratory analysis. The cover illustrates the subject and represents no measured result.',repo:'allen-cell-types-analysis',colors:['#d6cdb5','#304837']},
  {title:'Signalor diagnostics',question:'Did the pipeline advance while tenant records stayed isolated?',method:'Read-only TypeScript checks and PostgreSQL isolation sampling.',evidence:'Six Kafka topics. Diagnostics expose counts and reason codes.',limits:'Public role description only. Internal payloads, screenshots and source code are private.',colors:['#174832','#dfdcc2']},
  {title:'Syllabus tasks',question:'Can a syllabus become a ranked task list?',method:'Parse syllabus text or PDFs and rank tasks by due date and weight.',evidence:'Testable scoring and route contracts without a live API key.',limits:'Live parsing requires an API key. PDF fixtures are absent from the repository.',repo:'calendar_mvp',colors:['#c8cbb7','#204b39']}
];
const stage = document.querySelector('#stage');
const figure = stage.closest('figure');
const print = stage.querySelector('.print');
const canvas = document.querySelector('#turn');
const ctx = canvas.getContext('2d');
const previous = document.createElement('canvas');
previous.width = canvas.width;
previous.height = canvas.height;
const previousCtx = previous.getContext('2d');
const staticMode = matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse), (max-width: 740px)');
const compactPins = matchMedia('(max-width: 959px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const center = 6;
const fadeMs = 80;
const atlas = new Image();
let angle = 0, target = 0, frame = center, fadeStart = -Infinity, lastTime = 0, raf = 0;
let following = false;

// Endpoints sampled on the right temple and left jaw of each plate, in source pixels.
const templeX = [336,337,338,339,339,340,340,340,339,340,340,340,340];
const jawX = [118,118,118,119,119,119,119,119,119,120,121,122,123];
function placePins() {
  if (!figure.offsetWidth) return;
  const bounds = figure.getBoundingClientRect();
  const art = print.getBoundingClientRect();
  const scale = art.width / canvas.width;
  const fixed = staticMode.matches;
  const anchors = {
    midi: [fixed ? 332 : templeX[frame], fixed ? 202 : 183],
    roi: [fixed ? 123 : jawX[frame], fixed ? 333 : 310]
  };
  for (const [name, anchor] of Object.entries(anchors)) {
    const label = figure.querySelector('.pin.' + name).getBoundingClientRect();
    const group = figure.querySelector('[data-pin="' + name + '"]');
    const x = art.left - bounds.left + anchor[0] * scale;
    const y = art.top - bounds.top + anchor[1] * scale;
    const right = name === 'midi';
    const direction = right ? 1 : -1;
    const path = group.querySelector('path');
    if (compactPins.matches) {
      // A short tick only. A drop to the label row boxes the face.
      const tip = Math.max(8, Math.min(bounds.width - 8, x + direction * 22));
      path.setAttribute('d', 'M '+x+' '+y+' H '+tip);
    } else {
      const endX = (right ? label.left - 5 : label.right + 5) - bounds.left;
      const endY = label.top - bounds.top + label.height / 2;
      const elbow = x + direction * Math.min(20, Math.abs(endX - x) / 2);
      path.setAttribute('d', 'M '+x+' '+y+' H '+elbow+' L '+endX+' '+endY);
    }
    group.querySelector('circle').setAttribute('cx',x);
    group.querySelector('circle').setAttribute('cy',y);
  }
}
new ResizeObserver(placePins).observe(figure);
document.fonts.ready.then(placePins);

function paint(index) {
  ctx.drawImage(atlas, index * canvas.width, 0, canvas.width, canvas.height,
    0, 0, canvas.width, canvas.height);
}
function resetTurn() {
  cancelAnimationFrame(raf);
  raf = 0;
  angle = target = 0;
  frame = center;
  fadeStart = -Infinity;
  stage.dataset.frame = center;
  canvas.hidden = true;
  placePins();
}
function animate(now) {
  angle += (target - angle) * (1 - Math.exp(-(now-lastTime)/200));
  lastTime = now;
  if (Math.abs(target-angle) < .012) angle = target;
  const next = center + Math.round(angle / 3);
  if (next !== frame) {
    previousCtx.drawImage(canvas,0,0);
    frame = next;
    fadeStart = now;
    stage.dataset.frame = frame;
    placePins();
  }
  const weight = Math.min(1,(now-fadeStart)/fadeMs);
  if (weight < 1) ctx.drawImage(previous,0,0);
  ctx.globalAlpha = weight;
  paint(frame);
  ctx.globalAlpha = 1;
  raf = (weight < 1 || angle !== target) ? requestAnimationFrame(animate) : 0;
}
function wake() {
  if (!following || staticMode.matches || !atlas.complete || !atlas.naturalWidth) return;
  if (canvas.hidden) { paint(center); canvas.hidden = false; }
  if (!raf) { lastTime = performance.now(); raf = requestAnimationFrame(animate); }
}
atlas.addEventListener('load',wake);
function syncMotion() {
  following = false;
  resetTurn();
  if (!staticMode.matches && !atlas.getAttribute('src')) atlas.src='assets/portrait-turn.webp';
}
staticMode.addEventListener('change',syncMotion);
syncMotion();
stage.addEventListener('pointermove', event => {
  if (staticMode.matches || event.pointerType === 'touch') return;
  const box=stage.getBoundingClientRect();
  const offset=Math.max(-0.5,Math.min(0.5,(event.clientX-box.left)/box.width-0.5));
  target = Math.sign(offset)*Math.max(0,Math.abs(offset)-.04)/.46*18;
  following = true;
  wake();
});
stage.addEventListener('pointerleave',()=>{target=0;wake();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){following=false;resetTurn();}});

const shelf = document.querySelector('#shelf');
const reader = document.querySelector('#reader');
const copy = document.querySelector('#reader-copy');
function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}
// Each cover is an original schematic composed from the subject of the case.
function drawCover(canvas, index) {
  canvas.width = 600; canvas.height = 324;
  const ctx = canvas.getContext('2d');
  const [ground, ink] = cases[index].colors;
  ctx.fillStyle = ground; ctx.fillRect(0,0,600,324);
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 2;
  const stroke = (points) => {ctx.beginPath(); points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y)); ctx.stroke();};
  ctx.globalAlpha = .16;
  for(let x=44;x<580;x+=24) stroke([[x,22],[x,302]]);
  for(let y=35;y<305;y+=24) stroke([[32,y],[578,y]]);
  ctx.globalAlpha = 1;
  if (index === 0) {
    for(let i=0;i<44;i++){
      const x=43+((i*53)%496), y=40+((i*7+Math.floor(i/7)*5)%19)*12;
      ctx.fillRect(x,y,15+(i*19)%48,6);
    }
  } else if(index === 1 || index === 3){
    for(let j=0;j<(index===1?4:8);j++){
      const line=[];
      for(let x=35;x<571;x+=2){
        const wave = index===1 ? Math.sin(x/12+j)*Math.sin(x/63+j)*19 + Math.sin(x/4)*3 : -95*Math.exp(-Math.pow((x-(160+j*18))/9,2)) + 26*Math.exp(-Math.pow((x-(177+j*18))/23,2));
        line.push([x, (index===1 ? 63+j*59 : 114+j*19) + wave]);
      }
      stroke(line);
    }
  } else if(index === 2){
    for(let j=0;j<11;j++){
      const points=[];
      for(let i=0;i<=180;i++){
        const a=i*Math.PI/90,s=1-j*.033,k=1+.08*Math.cos(4*a)+.05*Math.sin(7*a);
        points.push([300+198*s*k*Math.cos(a),158+118*s*k*Math.sin(a)]);
      }
      stroke(points);
    }
    for(const [x,y] of [[216,133],[242,183],[348,144],[329,192]]) ctx.strokeRect(x-12,y-8,24,16);
  } else if(index === 4){
    for(let i=0;i<6;i++){const y=52+i*43; stroke([[42,y],[182,y],[232,y-14],[382,y-14],[420,y],[550,y]]);ctx.fillRect(157+i*44,y-4,8,8);}
  } else {
    for(let i=0;i<7;i++){const y=47+i*37;ctx.strokeRect(65,y,13,13);ctx.fillRect(101,y+5,390-i*38,6);}
  }
}
const slugs = ['midi-composer','leadsheet-to-audio','th-intensity','allen-cell-types','signalor-diagnostics','syllabus-tasks'];
cases.forEach((item,index)=>{
  const cover=element('a',null,'cover'); cover.dataset.case=index; cover.href=caseHash(index);
  const sleeve=element('span',null,'sleeve'); sleeve.style.setProperty('--cover-bg',item.colors[0]);
  const canvas=element('canvas'); canvas.setAttribute('aria-hidden','true'); drawCover(canvas,index);sleeve.append(canvas);
  cover.append(sleeve,element('span',item.title,'cover-title'),element('span',item.question,'cover-question')); shelf.append(cover);
});
const prev=document.querySelector('#prev'), next=document.querySelector('#next');
function updateShelf() { prev.disabled=shelf.scrollLeft<2; next.disabled=shelf.scrollLeft+shelf.clientWidth>=shelf.scrollWidth-2; }
function scrollShelf(direction) {
  const step=shelf.children[1].offsetLeft-shelf.children[0].offsetLeft;
  shelf.scrollBy({left:direction*step,behavior:'instant'});
}
prev.onclick=()=>scrollShelf(-1); next.onclick=()=>scrollShelf(1);
shelf.addEventListener('scroll',updateShelf,{passive:true});new ResizeObserver(updateShelf).observe(shelf);updateShelf();

function caseHash(index) {return '#/work/'+slugs[index];}
shelf.addEventListener('keydown', event => {
  if (event.key === ' ' && event.target.matches('.cover')) {
    event.preventDefault();
    if (!event.repeat) event.target.click();
  }
});

const home = document.querySelector('#main');
const footer = document.querySelector('footer');
const skip = document.querySelector('.skip');
let activeIndex = -1, returnTo = null, flight = null;
function mountReader(index) {
  const cv = index === -1;
  const item = cases[index];
  const heading=element('h1',cv?'Zhuoxi (Derrick) Chen':item.title);
  heading.id='reader-title'; heading.tabIndex=-1;
  const sections=cv ? [
    ['Education','UC San Diego, expected June 2027. Cognitive Science (Machine Learning and Neural Computation) and Mathematics–Applied Science.'],
    ['Experience','Backend Intern, Signalor · AI Agent & Workflow Engineer Intern, Washon MedData · Research Assistant, S. Leutgeb Lab.'],
    ['Selected work','MIDI composer identification, leadsheet harmonization and ImageJ region measurement.']
  ] : [['Question',item.question],['Method',item.method],['Evidence',item.evidence],['Limits',item.limits]];
  copy.replaceChildren(heading);
  if (!cv) {
    const cover=element('div',null,'detail-cover');
    const poster=element('canvas'); poster.setAttribute('aria-hidden','true');
    drawCover(poster,index); cover.append(poster); copy.append(cover);
  }
  const body=element('div',null,'case-reading');
  for(const [label,value] of sections) body.append(element('h2',label),element('p',value));
  if(item?.repo){
    const source=element('a','View source on GitHub ↗','reader-source');
    source.href='https://github.com/ZhuoxiChen09/'+item.repo;
    body.append(source);
  }
  if (!cv) {
    const nextIndex=(index+1)%cases.length;
    const nextCase=element('a','Next case · '+cases[nextIndex].title+' →','next-case');
    nextCase.href=caseHash(nextIndex); body.append(nextCase);
  }
  copy.append(body);
  return heading;
}
function moveCover(from, to) {
  if (!from || !to || reducedMotion.matches) return;
  const end=to.getBoundingClientRect();
  if (!end.width || !from.width) return;
  const transform='translate('+(from.left-end.left)+'px,'+(from.top-end.top)+'px) scale('+
    from.width/end.width+','+from.height/end.height+')';
  flight=to.animate([{transform},{transform:'none'}],
    {duration:440,easing:'cubic-bezier(.22,1,.36,1)'});
}
function route() {
  const hash=location.hash;
  const index=slugs.indexOf(hash.replace('#/work/',''));
  const detail=index>=0 || hash==='#/cv';
  if (flight) flight.cancel();
  if (detail) {
    const sleeve=index>=0 && !home.hidden && returnTo?.trigger.matches('.cover')
      ? returnTo.trigger.querySelector('.sleeve').getBoundingClientRect() : null;
    home.hidden=true; reader.hidden=false; footer.hidden=true;
    skip.href='#reader-title';
    activeIndex=index;
    const heading=mountReader(index);
    document.title=heading.textContent+' · Zhuoxi Chen';
    window.scrollTo(0,0); heading.focus({preventScroll:true});
    moveCover(sleeve,copy.querySelector('.detail-cover'));
  } else {
    const wasReading=!reader.hidden;
    const oldCover=copy.querySelector('.detail-cover')?.getBoundingClientRect();
    reader.hidden=true; home.hidden=false; footer.hidden=false;
    skip.href='#main'; document.title='Zhuoxi Chen · Portrait and motion study';
    if (wasReading) {
      const restore=returnTo && (hash===returnTo.hash || hash==='#specimens' && returnTo.trigger.matches('.cover'));
      if (restore) {
        window.scrollTo(0,returnTo.scrollY);
        returnTo.trigger.focus({preventScroll:true});
        if (returnTo.trigger.dataset.case===String(activeIndex)) moveCover(oldCover,returnTo.trigger.querySelector('.sleeve'));
      } else {
        document.getElementById(hash.slice(1)||'specimens')?.scrollIntoView();
      }
      returnTo=null;
    }
    placePins(); updateShelf();
  }
}
document.addEventListener('click',event=>{
  const trigger=event.target.closest('a,button');
  if(!trigger || event.metaKey||event.ctrlKey||event.shiftKey||event.altKey) return;
  if(trigger.closest('.mobile-nav nav')) document.querySelector('.mobile-nav').open=false;
  const destination=trigger.getAttribute('href');
  if (!home.hidden && (destination?.startsWith('#/') || trigger.hasAttribute('data-cv') || trigger.hasAttribute('data-case'))) {
    returnTo={trigger,hash:location.hash,scrollY:window.scrollY};
  }
  if(trigger.hasAttribute('data-cv')) location.hash='/cv';
  else if(trigger.matches('button[data-case]')) location.hash=caseHash(Number(trigger.dataset.case));
  else if(trigger===skip && !reader.hidden) {event.preventDefault();document.getElementById('reader-title').focus();}
});
window.addEventListener('hashchange',route);
route();
