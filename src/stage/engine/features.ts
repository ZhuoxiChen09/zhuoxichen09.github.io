import {bindTexture, colorTarget, linkPass, texture} from './gl';
import {screenVS} from './shaders';

// Cross-correlation, in image order (top left first). The two directional
// filters retain a centre response so the coarse maps still carry the face.
const kernels = [
  [-1,-2,-1, 0,4,0, 1,2,1].map(k=>k/5), // horizontal edge
  [-1,0,1, -2,4,2, -1,0,1].map(k=>k/6), // vertical edge
  [0,-1,0, -1,7,-1, 0,-1,0].map(k=>k/4), // centre-surround
];

const filter = `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D source;
uniform ivec2 extent;
uniform bool first;
uniform float kernel[9];
out vec4 activation;

float signal(ivec2 site) {
  site=clamp(site,ivec2(0),extent-1);
  if (first) {
    // One pixel at the centre of each cell of the 64 by 84 input grid.
    ivec2 p = (site*2+1)*textureSize(source,0)/(2*extent);
    vec4 rgba = texelFetch(source,p,0);
    return rgba.a*dot(rgba.rgb,vec3(.2126,.7152,.0722));
  }
  float peak=0.;
  for (int j=0;j<4;j++) {
    peak=max(peak,texelFetch(source,2*site+ivec2(j%2,j/2),0).r);
  }
  return peak;
}
void main() {
  float sum=0.;
  for (int i=0;i<9;i++) {
    sum+=kernel[i]*signal(ivec2(gl_FragCoord.xy)+ivec2(i%3,i/3)-1);
  }
  // ReLU, then saturate and round once for the next layer's UNORM8 input.
  activation=vec4(floor(clamp(sum,0.,1.)*255.+.5)/255.,0.,0.,1.);
}`;

export function featureMaps(gl: WebGL2RenderingContext) {
  const convolution=linkPass(gl,screenVS,filter);
  const cartoon=texture(gl);
  const layers=kernels.map((_,i)=>({target:colorTarget(gl,false),width:64>>i,height:84>>i}));

  function compute(poster:HTMLImageElement) {
    const u=convolution.uniforms;
    gl.useProgram(convolution.program);
    bindTexture(gl,0,cartoon);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,poster);
    gl.uniform1i(u.source,0);
    layers.forEach(({target,width,height},i)=>{
      target.size(width,height);
      gl.bindFramebuffer(gl.FRAMEBUFFER,target.buffer);
      gl.viewport(0,0,width,height);
      bindTexture(gl,0,i ? layers[i-1].target.color : cartoon);
      gl.uniform2i(u.extent,width,height);
      gl.uniform1i(u.first,Number(!i));
      gl.uniform1fv(u.kernel,kernels[i]);
      gl.drawArrays(gl.TRIANGLES,0,3);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  function read() {
    const result=layers.map(({target,width,height})=>{
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,target.buffer);
      const bytes=new Uint8Array(width*height*4);
      gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      return Array.from(bytes.filter((_,i)=>i%4===0));
    });
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
    return result;
  }
  function dispose() {
    gl.deleteTexture(cartoon);
    for (const layer of layers) layer.target.dispose();
  }
  return {layers,cartoon,convolution,compute,read,dispose};
}
