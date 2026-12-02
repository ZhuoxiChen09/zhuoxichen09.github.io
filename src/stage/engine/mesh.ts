import type { MeshData } from '../sources';
import { project, type Camera } from './camera';
import { deform } from '../deform';
import { bindTexture, colorTarget, linkPass, shadowTarget } from './gl';
import { LIGHT } from './look';
import { sceneVS, sceneFS, shadowVS, shadowFS } from './shaders';

export function meshPasses(gl: WebGL2RenderingContext, data: MeshData) {
  const shadow = shadowTarget(gl, LIGHT.shadowSize);
  const scene = colorTarget(gl, true);
  const depthPass = linkPass(gl, shadowVS, shadowFS), litPass = linkPass(gl, sceneVS, sceneFS);
  const vao = gl.createVertexArray(), vertices = gl.createBuffer(), indices = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, data.points, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.elements, gl.STATIC_DRAW);
  for (const [slot, size, type, offset] of [
    [0,3,gl.UNSIGNED_SHORT,0], [1,2,gl.SHORT,6], [2,2,gl.UNSIGNED_BYTE,10],
  ]) {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, type, true, 12, offset);
  }
  gl.bindVertexArray(null);
  const { min, max } = data.info.bounds;
  const extent = max.map((v,i) => v-min[i]);
  const count = data.elements.length;
  const eyeSamples = new Float32Array(6);
  const discs = new Float32Array(data.info.eyes.flatMap(eye=>[...eye.p,eye.r]));
  const normals = new Float32Array(data.info.eyes.flatMap(eye=>eye.n));
  return {
    programs: [depthPass, litPass],
    initialize() {
      for (const pass of [depthPass, litPass]) {
        gl.useProgram(pass.program);
        gl.uniform3fv(pass.uniforms.uMin,min);
        gl.uniform3fv(pass.uniforms.uExtent,extent);
        gl.uniform2fv(pass.uniforms.uNod,data.info.nod);
      }
      gl.useProgram(litPass.program);
      gl.uniform4fv(litPass.uniforms.uDiscs,discs);
      gl.uniform3fv(litPass.uniforms.uEyeNormals,normals);
    },
    render(w: number, h: number, yaw: number, pitch: number, light: Float32Array, camera: Camera) {
      scene.size(w,h);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.bindVertexArray(vao);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.buffer);
      gl.viewport(0,0,LIGHT.shadowSize,LIGHT.shadowSize);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(depthPass.program);
      gl.uniform1f(depthPass.uniforms.uTurn, yaw);
      gl.uniform1f(depthPass.uniforms.uPitch, pitch);
      gl.uniform3fv(depthPass.uniforms.uKey, light);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(...LIGHT.offset);
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
      gl.disable(gl.POLYGON_OFFSET_FILL);

      gl.bindFramebuffer(gl.FRAMEBUFFER,scene.buffer);
      gl.viewport(0,0,w,h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(litPass.program);
      gl.uniformMatrix4fv(litPass.uniforms.uView,false,camera.matrix);
      gl.uniform1f(litPass.uniforms.uDistance,camera.distance);
      gl.uniform1f(litPass.uniforms.uTurn,yaw);
      gl.uniform1f(litPass.uniforms.uPitch,pitch);
      gl.uniform3fv(litPass.uniforms.uKey, light);
      for (const [i,eye] of data.info.eyes.entries()) {
        const {p,n}=deform(eye,yaw,pitch,data.info.nod);
        const dx=-p[0], dy=-p[1], dz=camera.distance-p[2];
        const facing=(n[0]*dx+n[1]*dy+n[2]*dz)/(Math.hypot(...n)*Math.hypot(dx,dy,dz));
        const center=project(p,camera), edge=project([p[0]+eye.r,p[1],p[2]],camera);
        const radius=Math.abs(edge.x-center.x);
        eyeSamples.set([(center.x+.4*light[0]*radius)*w/camera.width,
          (camera.height-center.y+.4*light[1]*radius)*h/camera.height,facing],3*i);
      }
      gl.uniform3fv(litPass.uniforms.uEyeSamples,eyeSamples);
      bindTexture(gl,0,shadow.depth);
      gl.uniform1i(litPass.uniforms.uDepth,0);
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
      gl.bindVertexArray(null);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.DEPTH_TEST);
      return scene.color;
    },
    dispose() {
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(vertices);
      gl.deleteBuffer(indices);
      gl.deleteProgram(depthPass.program);
      gl.deleteProgram(litPass.program);
      scene.dispose();
      shadow.dispose();
    },
  };
}
