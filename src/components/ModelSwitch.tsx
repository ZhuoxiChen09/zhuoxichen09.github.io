import { useRef, type CSSProperties } from 'react';
import { models } from '../content';
import { chooseModel, useModel, type Model } from '../stage/model';

// The same dots move between a dither diamond and a solid pixel tile.
const dots = [[1,0,0,0],[3,0,1,0],[0,1,2,0],[2,1,0,1],[4,1,1,1],
  [1,2,2,1],[3,2,0,2],[0,3,1,2],[2,3,2,2],[4,3,0,3],[1,4,1,3],[3,4,2,3]];
export default function ModelSwitch() {
  const model=useModel();
  const group=useRef<HTMLDivElement>(null);
  const drag=useRef<{x:number; moved:boolean} | null>(null);
  const suppressClick=useRef(false);
  function select(next:Model) {
    if (!suppressClick.current) chooseModel(next);
    suppressClick.current=false;
  }
  return <div ref={group} className="model-switch" role="group" aria-label={models.label} data-selected={model}
    onPointerDown={e=>{
      if (!e.isPrimary || e.button!==0) return;
      drag.current={x:e.clientX,moved:false}; suppressClick.current=false;
    }}
    onPointerMove={e=>{
      if (!e.isPrimary || e.buttons!==1) { drag.current=null; return; }
      const gesture=drag.current, el=group.current;
      if (!gesture || !el || Math.abs(e.clientX-gesture.x)<4 && !gesture.moved) return;
      gesture.moved=true;
      el.setPointerCapture(e.pointerId);
      const r=el.getBoundingClientRect();
      el.style.setProperty('--model-mix',String(Math.max(0,Math.min(1,(e.clientX-r.x)/r.width))));
    }}
    onPointerCancel={()=>{drag.current=null; group.current?.style.removeProperty('--model-mix');}}
    onPointerUp={e=>{
      const el=group.current;
      if (el && drag.current?.moved) {
        const r=el.getBoundingClientRect();
        chooseModel(e.clientX>r.x+r.width/2 ? 'character' : 'specimen');
        el.style.removeProperty('--model-mix');
        suppressClick.current=true;
      }
      drag.current=null;
    }}>
    <span className="model-icon" aria-hidden="true">{dots.map(([x,y,u,v],i)=>
      <i key={i} style={{'--x':x,'--y':y,'--dx':u-x+1,'--dy':v-y,
        '--burst':i%2 ? 2 : -2} as CSSProperties}/>)}</span>
    {(['specimen','character'] as const).map(key=><button type="button" key={key} value={key}
      aria-pressed={model===key} onClick={e=>{if (!e.detail) suppressClick.current=false; select(key);}}>{models[key]}</button>)}
  </div>;
}
