import {bindTexture,colorTarget,linkPass,texture} from './gl';
import {screenVS} from './shaders';

// This pass has exactly one fragment per source pixel. Its tiny backing store
// also lets the browser layer the background underneath text and the portrait.
export function ghostPass(gl:WebGL2RenderingContext, host:HTMLElement) {
  const image=host.querySelector('img')!;
  const surface=document.createElement('canvas');
  surface.width=16; surface.height=21; surface.setAttribute('aria-hidden','true');
  const ctx=surface.getContext('2d')!;
  const frame=ctx.createImageData(16,21);
  const target=colorTarget(gl,false), source=texture(gl);
  const pass=linkPass(gl,screenVS,`#version 300 es
precision highp float;
uniform sampler2D uGhost;
uniform float uBeat;
out vec4 color;
void main(){
  ivec2 cell=ivec2(gl_FragCoord.xy);
  float gray=texelFetch(uGhost,cell,0).r;
  float radius=distance(vec2(cell),vec2(7.5,9.));
  float wave=sin(radius*.82-uBeat*.65);
  float stepTone=sin(dot(vec2(cell),vec2(12.7,38.1))+floor(uBeat*.7)*2.7);
  float rank=step(.50,gray+.13*wave+.06*step(.985,stepTone));
  color=vec4(mix(vec3(23,82,54),vec3(31,92,62),rank)/255.,1.);
}`);
  let ready=false, last=-Infinity;
  return {
    draw(now:number) {
      if (now-last<180 || !image.complete || image.naturalWidth!==16 || image.naturalHeight!==21) return;
      if (!ready) {
        pass.inspect(); target.size(16,21);
        bindTexture(gl,0,source);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        ready=true;
      }
      last=now;
      gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER,target.buffer);
      gl.viewport(0,0,16,21); gl.useProgram(pass.program);
      bindTexture(gl,0,source); gl.uniform1i(pass.uniforms.uGhost,0);
      gl.uniform1f(pass.uniforms.uBeat,now/1000);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.readPixels(0,0,16,21,gl.RGBA,gl.UNSIGNED_BYTE,frame.data);
      // A connected pair keeps both of its members. Removing a singleton
      // cannot disconnect any other light cell, including at row boundaries.
      const pixels=frame.data;
      for (let i=0;i<pixels.length;i+=4) {
        if (pixels[i]!==31 || pixels[i-64]===31 || pixels[i+64]===31 ||
          (i%64>0 && pixels[i-4]===31) || (i%64<60 && pixels[i+4]===31)) continue;
        pixels.set([23,82,54],i);
      }
      ctx.putImageData(frame,0,0);
      if (!surface.isConnected) host.append(surface);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    },
    dispose() { surface.remove(); target.dispose(); gl.deleteTexture(source); gl.deleteProgram(pass.program); },
  };
}
