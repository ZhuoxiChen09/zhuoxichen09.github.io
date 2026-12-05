interface Atlas {
  frame: {width:number; height:number};
  headBox:{x:number; y:number; width:number; height:number; referenceWidth:number};
  columns:number; frameCount:number; fps:number; loopFrames:number; cell:number;
  turn:boolean; turnYaw?:number[];
}

async function sheet(name:string) {
  const image = new Image();
  image.src = '/media/character/'+name+'.webp';
  await image.decode();
  return image;
}

async function readCharacter() {
  const response = await fetch('/media/character.json');
  if (!response.ok) throw Error('Character manifest unavailable');
  const info:Atlas = await response.json();
  const yaw = info.turn ? info.turnYaw : undefined;
  const count = yaw?.length ?? info.frameCount;
  if ((info.turn && !yaw?.length) || !Number.isInteger(count) || count<2 ||
      !Number.isInteger(info.columns) || info.columns<1 || info.loopFrames!==2*(info.frameCount-1) ||
      info.cell!==4 || !(info.fps>=8 && info.fps<=12)) throw Error('Invalid Character manifest');
  const image = await sheet(info.turn ? 'turn' : 'idle');
  if (image.naturalWidth!==info.frame.width*info.columns ||
      image.naturalHeight!==info.frame.height*Math.ceil(count/info.columns)) throw Error('Incomplete Character sheet');
  function frameAt(time:number,turn:number,limits:number[]) {
    if (yaw) {
      const fraction = Math.max(0,Math.min(1,(turn-limits[0])/(limits[1]-limits[0])));
      const angle = yaw[0]+fraction*(yaw[yaw.length-1]-yaw[0]);
      let nearest=0;
      for (let i=1;i<yaw.length;i++) if (Math.abs(yaw[i]-angle)<Math.abs(yaw[nearest]-angle)) nearest=i;
      return nearest;
    }
    const phase = Math.floor(time*info.fps/1000)%info.loopFrames;
    return Math.min(phase,info.loopFrames-phase);
  }
  return {image,info,yaw,frameAt};
}
export type Character = Awaited<ReturnType<typeof readCharacter>>;
let cached:Promise<Character> | undefined;
export function loadCharacter() {
  return cached ??= readCharacter().catch(error => { cached=undefined; throw error; });
}
