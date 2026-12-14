import {useSyncExternalStore} from 'react';
import {readout} from '../content';
import {cancelFrame, nextFrame} from './clock';

export type Model = 'specimen' | 'character';
export const modelKey = 'portrait-model';
export const modelEvent = 'portrait-model-change';

export function selectedModel(): Model {
  return document.documentElement.dataset.model === 'character' ? 'character' : 'specimen';
}

function subscribe(listener:()=>void) {
  window.addEventListener(modelEvent,listener);
  return () => window.removeEventListener(modelEvent,listener);
}
export function useModel() {
  return useSyncExternalStore(subscribe,selectedModel,():'specimen'=>'specimen');
}

export function chooseModel(model: Model) {
  document.documentElement.dataset.model = model;
  try { localStorage.setItem(modelKey, model); } catch { /* Keep the in-page choice. */ }
  window.dispatchEvent(new Event(modelEvent));
}

let onPrint:((characterShare:number)=>void) | undefined;
export function reportPrint(characterShare:number) { onPrint?.(characterShare); }

export function attachPick(container:HTMLElement) {
  const output = container.querySelector<HTMLElement>('[data-probabilities]')!;
  const live = container.querySelector<HTMLElement>('[aria-live]')!;
  const button = container.querySelector('button')!;
  const control = button.parentElement!;
  const film = container.closest<HTMLElement>('.film')!;
  let shown = Number(selectedModel()==='character'), frame = 0, timer = 0;
  let began:number | undefined, lastWrite = -Infinity;
  function write(fraction:number) {
    const value = readout.values(Math.round(100*fraction));
    if (output.textContent!==value) { output.textContent=value; lastWrite=performance.now(); }
  }
  function update() {
    if (began!==undefined) return;
    const wait = 100-(performance.now()-lastWrite);
    if (wait<=0) write(shown);
    else if (!timer) timer=window.setTimeout(()=>{timer=0; update();},Math.ceil(wait));
  }
  function finish() {
    const pick:Model = crypto.getRandomValues(new Uint8Array(1))[0]<128 ? 'specimen' : 'character';
    const changed = selectedModel()!==pick;
    began=undefined;
    button.disabled=false;
    if (document.activeElement === control) button.focus({preventScroll:true});
    if (changed) chooseModel(pick);
    live.replaceChildren(document.createTextNode(readout.announce(pick,changed)));
    update();
  }
  function tick(now:number) {
    if (began===undefined) return;
    const t = Math.max(0,(now-began)/1200);
    if (t>=1 || film.dataset.stage!=='on') { finish(); return; }
    if (performance.now()-lastWrite>=100) write(.5+.46*(1-t)*Math.cos(t*22));
    frame=nextFrame(tick);
  }
  function press() {
    live.textContent='';
    if (film.dataset.stage!=='on') { finish(); return; }
    // Disabling a focused native button drops focus to the document. Park
    // keyboard focus on the same control unless the visitor moves on.
    if (button.matches(':focus-visible')) control.focus({preventScroll:true});
    began=performance.now(); button.disabled=true;
    frame=nextFrame(tick);
  }
  const sync = () => {
    if (film.dataset.stage!=='on') { shown=Number(selectedModel()==='character'); update(); }
  };
  const mode = new MutationObserver(sync);
  mode.observe(film,{attributes:true,attributeFilter:['data-stage']});
  onPrint = value => { if (shown!==value) { shown=value; update(); } };
  update(); button.disabled=false;
  window.addEventListener(modelEvent,sync);
  button.addEventListener('click',press);
  return () => {
    onPrint=undefined; mode.disconnect(); cancelFrame(frame); clearTimeout(timer);
    window.removeEventListener(modelEvent,sync); button.removeEventListener('click',press);
  };
}

