export type PaperDot = {x:number; y:number; radius:number};

// Sample the area of each cell. Halving coverage halves the area of its dot.
export function rasterWord(text:string, style:CSSStyleDeclaration, width:number, height:number, centerCaps=false) {
  const mask = document.createElement('canvas');
  mask.width = Math.ceil(width);
  mask.height = Math.ceil(height);
  const ctx = mask.getContext('2d', {willReadFrequently:true});
  if (!ctx || !mask.width || !mask.height) return;
  ctx.font = style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
  ctx.letterSpacing = style.letterSpacing;
  const metrics = ctx.measureText(text);
  const capHeight = ctx.measureText('H').actualBoundingBoxAscent;
  const cell = Math.max(4,Math.round(capHeight/14));
  // The Letter's .87em line clips the top strokes on the normal font baseline.
  const baseline = centerCaps ? (height + capHeight)/2 :
    (height + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent)/2;
  ctx.fillText(text,0,baseline);
  const pixels = ctx.getImageData(0,0,mask.width,mask.height).data;
  const dots:PaperDot[] = [];
  for (let y=0; y<mask.height; y+=cell) for (let x=0; x<mask.width; x+=cell) {
    let coverage = 0;
    for (let row=y; row<Math.min(y+cell,mask.height); row++)
      for (let col=x; col<Math.min(x+cell,mask.width); col++)
        coverage += pixels[4*(row*mask.width+col)+3];
    coverage /= 255*cell*cell;
    if (coverage>.025) dots.push({x:x+cell/2,y:y+cell/2,radius:cell*.46*Math.sqrt(coverage)});
  }
  return {dots,cell};
}
