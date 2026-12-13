import { beat } from '../scenes';
import { bindTexture, colorTarget, linkPass } from './gl';
import { WAKE } from './look';
import { screenVS, trailFS } from './shaders';

export function cursorTrail(gl: WebGL2RenderingContext) {
  const pass = linkPass(gl, screenVS, trailFS);
  const fields = [colorTarget(gl,false), colorTarget(gl,false)];
  let front = 0, width = 0, height = 0, lastFrame = 0;
  let x = 0, y = 0, fromX = 0, fromY = 0, movedAt = -Infinity, strength = 0;
  return {
    pass,
    reset() {
      movedAt = -Infinity;
      strength = 0;
      if (width && height) {
        gl.bindFramebuffer(gl.FRAMEBUFFER,fields[front].buffer);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      }
    },
    move(nextX: number, nextY: number, now: number) {
      if (!Number.isFinite(movedAt)) { fromX = nextX; fromY = nextY; }
      const dt = Math.max(.001, (now-movedAt)/1000);
      const speed = Math.hypot(nextX-x,nextY-y)/dt;
      strength = Math.max(strength, WAKE.strength*beat(speed,WAKE.minSpeed,WAKE.fullSpeed));
      x = nextX; y = nextY; movedAt = now;
    },
    draw(w: number, h: number, now: number) {
      width = Math.ceil(w*WAKE.scale);
      height = Math.ceil(h*WAKE.scale);
      for (const field of fields) field.size(width,height);
      const dt = Math.max(0, (now-lastFrame)/1000);
      lastFrame = now;
      gl.useProgram(pass.program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fields[1-front].buffer);
      gl.viewport(0,0,width,height);
      bindTexture(gl,0,fields[front].color);
      const u = pass.uniforms;
      gl.uniform1i(u.uHistory,0);
      gl.uniform2f(u.uViewport,w,h);
      gl.uniform4f(u.uStroke,fromX,h-fromY,x,h-y);
      gl.uniform1f(u.uStrength,strength);
      gl.uniform1f(u.uDecay,2**(-dt/WAKE.halfLife));
      gl.drawArrays(gl.TRIANGLES,0,3);
      front = 1-front;
      fromX = x; fromY = y; strength = 0;
      return fields[front].color;
    },
    maximum() {
      const bytes = new Uint8Array(width*height*4);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fields[front].buffer);
      gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
      let maximum = 0;
      for (let i=0; i<bytes.length; i+=4) maximum = Math.max(bytes[i],maximum);
      return maximum / 255;
    },
    dispose() {
      gl.deleteProgram(pass.program);
      for (const field of fields) field.dispose();
    },
  };
}
