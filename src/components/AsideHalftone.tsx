import { useEffect, useRef } from 'react';
import fragment from '../lib/aside-halftone.frag?raw';

const vertex = `#version 300 es
void main() {
  float x = float((gl_VertexID & 1) << 2);
  float y = float((gl_VertexID & 2) << 1);
  gl_Position = vec4(x - 1.0, y - 1.0, 0.0, 1.0);
}`;

export default function AsideHalftone() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext('webgl2', { alpha: true, depth: false, antialias: false });
    if (!gl) return;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);
    const resolution = gl.getUniformLocation(program, 'u_resolution');
    const progress = gl.getUniformLocation(program, 'u_progress');
    gl.uniform1f(gl.getUniformLocation(program, 'u_seed'), 31);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false, frame = 0, elapsed = 0, previous = 0;
    function draw(now: number) {
      const width = Math.max(1, Math.round(canvas.clientWidth / 2));
      const height = Math.max(1, Math.round(canvas.clientHeight / 2));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl!.viewport(0, 0, width, height);
      gl!.uniform2f(resolution, width, height);
      if (previous) elapsed += now - previous;
      previous = now;
      gl!.uniform1f(progress, motion.matches ? 0 : (elapsed % 10000) / 10000);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
      if (!motion.matches) frame = requestAnimationFrame(draw);
    }
    function sync() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible && !document.hidden) draw(performance.now());
    }
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const resize = new ResizeObserver(sync);
    intersection.observe(canvas);
    resize.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    return () => {
      cancelAnimationFrame(frame);
      intersection.disconnect();
      resize.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
      gl.deleteProgram(program);
    };
  }, []);
  return <canvas ref={ref} className="aside-halftone" aria-hidden="true" />;
}
