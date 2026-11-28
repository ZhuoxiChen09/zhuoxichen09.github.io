// Render the small disturbed patch as square point sprites sampled from the
// approved portrait. The photographic plate supplies the resting state.
const fullTriangle = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const veilFragment = `#version 300 es
precision highp float;
uniform sampler2D uPortrait;
uniform vec2 uSize, uBrush;
uniform float uRadius, uDpr, uForce;
out vec4 result;
void main() {
  vec2 pixel = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
  float weight = 1.0 - smoothstep(0.18, 1.0, distance(pixel, uBrush) / uRadius);
  float alpha = texture(uPortrait, pixel / uSize).a * weight * uForce;
  result = vec4(0.0, 0.0, 0.0, alpha);
}`;

const pointVertex = `#version 300 es
precision highp float;
uniform sampler2D uPortrait;
uniform vec2 uSize, uBrush;
uniform int uCols;
uniform float uRadius, uDpr, uForce, uStep, uPhase;
out float tone;
out float opacity;
float grain(vec2 p) {
  return fract(sin(dot(p, vec2(91.7, 37.1))) * 43758.5453);
}
void main() {
  vec2 cell = floor((uBrush - uRadius) / uStep)
            + vec2(gl_VertexID % uCols, gl_VertexID / uCols);
  vec2 pixel = (cell + 0.5) * uStep;
  vec2 uv = pixel / uSize;
  vec4 source = texture(uPortrait, uv);
  float weight = 1.0 - smoothstep(0.18, 1.0, distance(pixel, uBrush) / uRadius);
  float seed = grain(cell);
  float bend = sin(pixel.y * 0.091 + uPhase + seed * 2.3);
  pixel += vec2(0.65 + 0.6 * bend, 0.32 * cos(pixel.x * 0.1 + seed))
         * weight * uForce * uRadius * 0.16;
  vec2 clip = (pixel / uSize) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = max(1.0, (0.58 + seed * 0.32) * uStep * uDpr);
  tone = min(1.0, source.r * 1.24);
  opacity = weight * uForce * source.a;
  if (any(lessThan(uv, vec2(0))) || any(greaterThan(uv, vec2(1)))) opacity = 0.0;
}`;

const pointFragment = `#version 300 es
precision highp float;
in float tone;
in float opacity;
out vec4 result;
void main() { result = vec4(vec3(tone * opacity), opacity); }`;

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const pipeline = gl.createProgram();
  if (!pipeline) throw new Error('Program unavailable');
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) throw new Error('Shader unavailable');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      gl.deleteProgram(pipeline);
      throw new Error('Portrait shader unavailable');
    }
    gl.attachShader(pipeline, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(pipeline);
  if (!gl.getProgramParameter(pipeline, gl.LINK_STATUS)) {
    gl.deleteProgram(pipeline);
    throw new Error('Portrait pipeline unavailable');
  }
  const uniforms = Object.fromEntries(
    ['uPortrait', 'uSize', 'uBrush', 'uCols', 'uRadius', 'uDpr', 'uForce', 'uStep', 'uPhase']
      .map(key => [key, gl.getUniformLocation(pipeline, key)]),
  );
  return { pipeline, uniforms };
}

function particleRenderer(canvas: HTMLCanvasElement, poster: HTMLImageElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: true, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: true, powerPreference: 'low-power',
  });
  if (!gl) throw new Error('WebGL unavailable');
  const veil = program(gl, fullTriangle, veilFragment);
  const points = program(gl, pointVertex, pointFragment);
  const texture = gl.createTexture();
  if (!texture) throw new Error('Texture unavailable');
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  let src = '';
  const clear = () => gl.clear(gl.COLOR_BUFFER_BIT);
  return {
    clear,
    draw(x: number, y: number, strength: number, phase: number) {
      if (!poster.complete || !poster.naturalWidth || gl.isContextLost()) return;
      if (src !== poster.currentSrc) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, poster);
        src = poster.currentSrc;
      }
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!width || !height) return;
      const w = Math.round(width * dpr);
      const h = Math.round(height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      clear();
      const radius = Math.min(90, Math.max(30, width * .098));
      const step = Math.max(1.14, width / poster.naturalWidth * 1.55);
      const cols = Math.ceil(2 * radius / step) + 2;
      for (const pass of [veil, points]) {
        gl.useProgram(pass.pipeline);
        const u = pass.uniforms;
        gl.uniform1i(u.uPortrait, 0);
        gl.uniform2f(u.uSize, width, height);
        gl.uniform2f(u.uBrush, x * width, y * height);
        gl.uniform1f(u.uDpr, dpr);
        gl.uniform1f(u.uRadius, radius);
        gl.uniform1f(u.uForce, strength);
        if (pass === veil) {
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        } else {
          gl.uniform1i(u.uCols, cols);
          gl.uniform1f(u.uStep, step);
          gl.uniform1f(u.uPhase, phase);
          gl.drawArrays(gl.POINTS, 0, cols * cols);
        }
      }
    },
    destroy() {
      gl.deleteProgram(points.pipeline);
      gl.deleteProgram(veil.pipeline);
      gl.deleteTexture(texture);
      clear();
    },
  };
}

const motionKey = 'portfolio-motion';
const readMotion = () => {
  try { return localStorage.getItem(motionKey); } catch { return null; }
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => { const x = clamp(n); return x * x * (3 - 2 * x); };

function attachPortrait(root: HTMLElement) {
  const view = root.querySelector<HTMLElement>('.portrait-view')!;
  const index = root.querySelector<HTMLElement>('.portrait-index')!;
  const intro = root.querySelector<HTMLElement>('.portrait-intro')!;
  const art = root.querySelector<HTMLElement>('.portrait-art')!;
  const macro = root.querySelector<HTMLImageElement>('.portrait-macro')!;
  const poster = root.querySelector<HTMLImageElement>('.portrait-poster')!;
  const canvas = root.querySelector<HTMLCanvasElement>('.portrait-points')!;
  const button = root.querySelector<HTMLButtonElement>('[data-motion-toggle]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine)');
  const landscape = matchMedia('(min-aspect-ratio: 1/1)');
  const events = new AbortController();
  const opts = { signal: events.signal };
  let renderer: ReturnType<typeof particleRenderer> | undefined;
  let enabled = false;
  let unavailable = false;
  let visible = false;
  let preference = readMotion();
  let position = { x: .52, y: .16 };
  let burstStart = 0;
  let burstPower = 0;
  let burstFromPointer = false;
  let releaseTime: number | undefined;
  let lastStrength = 0;
  let releaseStrength = 0;
  let frame = 0;
  let scrollFrame = 0;
  let idle = 0;
  let progress = -1;
  let pinTop = 0;
  const canDraw = () => enabled && visible && !document.hidden && progress < .76;

  function stop() {
    cancelAnimationFrame(frame);
    window.clearTimeout(idle);
    frame = idle = 0;
    renderer?.clear();
  }

  function idlePulse(delay = 6900) {
    window.clearTimeout(idle);
    if (!canDraw()) return;
    idle = window.setTimeout(() => disturb(.51, .14, .82), delay);
  }

  function tick(now: number) {
    frame = 0;
    if (!canDraw()) return;
    const elapsed = now - burstStart;
    const strength = releaseTime === undefined
      ? burstPower * ease(elapsed / 125) * (1 - ease((elapsed - 180) / 720))
      : releaseStrength * (1 - ease((now - releaseTime) / 320));
    lastStrength = strength;
    if (releaseTime === undefined ? elapsed >= 900 : now - releaseTime >= 320) {
      renderer?.clear();
      idlePulse();
      return;
    }
    try {
      renderer?.draw(position.x, position.y, strength, elapsed * .004);
    } catch {
      unavailable = true;
      sync();
      return;
    }
    frame = requestAnimationFrame(tick);
  }

  function disturb(x: number, y: number, power: number, fromPointer = false) {
    if (!canDraw()) return;
    const now = performance.now();
    position = { x, y };
    burstPower = power;
    burstFromPointer = fromPointer;
    releaseTime = undefined;
    // A moving cursor should continue the current disturbance without
    // repeatedly restarting the short entrance ramp.
    burstStart = frame ? Math.min(now - 128, Math.max(burstStart, now - 180)) : now;
    window.clearTimeout(idle);
    if (!frame) frame = requestAnimationFrame(tick);
  }

  function measureScroll() {
    scrollFrame = 0;
    const previous = progress;
    const travel = root.dataset.travel === 'on';
    progress = travel
      ? clamp((pinTop - root.getBoundingClientRect().top) / Math.max(1, root.offsetHeight - view.offsetHeight))
      : 0;
    if (progress === previous) return;
    const pull = ease(progress / .67);
    root.style.setProperty('--portrait-scale', String(1 - .43 * pull));
    root.style.setProperty('--portrait-x', String(12 * pull) + '%');
    root.style.setProperty('--portrait-copy', String(1 - ease(progress / .39)));
    root.style.setProperty('--portrait-index-opacity', String(ease((progress - .18) / .43)));
    root.style.setProperty('--portrait-macro', String(ease((progress - .76) / .19)));
    root.style.setProperty('--portrait-macro-zoom', String(1 + .28 * ease((progress - .76) / .24)));
    const revealed = progress >= .45;
    root.toggleAttribute('data-revealed', revealed);
    index.inert = !revealed;
    index.setAttribute('aria-hidden', String(!revealed));
    intro.inert = revealed;
    if (progress > .28 && !macro.hasAttribute('src')) macro.src = macro.dataset.src!;
    if (progress >= .76 && previous < .76) stop();
    if (progress < .76 && previous >= .76) idlePulse();
  }

  function queueScroll() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(measureScroll);
  }

  function sync() {
    const before = root.getBoundingClientRect().bottom;
    const preserveReading = window.scrollY > 0 && before < view.offsetHeight * .48;
    const requested = preference === 'enabled' || (preference !== 'paused' && desktop.matches);
    const next = requested && !reduced.matches && !unavailable;
    if (next && !renderer) {
      try { renderer = particleRenderer(canvas, poster); } catch { unavailable = true; }
    }
    const wasEnabled = enabled;
    enabled = next && !!renderer && !unavailable;
    button.hidden = reduced.matches || unavailable;
    button.textContent = enabled ? 'Pause motion' : 'Enable motion';
    root.dataset.motion = enabled ? 'on' : 'off';
    root.dataset.travel = enabled && desktop.matches && landscape.matches ? 'on' : 'off';
    if (preserveReading) {
      // A saved pause or unavailable GPU may shorten the segment after Astro
      // has positioned a shared #work link. Keep the content beneath it still.
      const shift = root.getBoundingClientRect().bottom - before;
      if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: 'instant' });
    }
    pinTop = parseFloat(getComputedStyle(view).top) || 0;
    measureScroll();
    if (enabled) idlePulse(600);
    else stop();
    if (wasEnabled !== enabled) {
      window.dispatchEvent(new CustomEvent('portfolio:motion', { detail: { enabled } }));
    }
  }

  function point(event: PointerEvent) {
    if (!canDraw() || (event.type === 'pointermove' && event.pointerType !== 'mouse')) return;
    const rect = art.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    if (x >= 0 && x <= 1 && y >= 0 && y <= 1) disturb(x, y, 1, true);
  }

  function release() {
    if (frame && burstFromPointer && releaseTime === undefined) {
      releaseTime = performance.now();
      releaseStrength = lastStrength;
    }
  }

  button.addEventListener('click', () => {
    preference = enabled ? 'paused' : 'enabled';
    try { localStorage.setItem(motionKey, preference); } catch { /* Tab-local choice still applies. */ }
    sync();
  }, opts);
  art.addEventListener('pointermove', point, { passive: true, ...opts });
  art.addEventListener('pointerdown', point, { passive: true, ...opts });
  art.addEventListener('pointerleave', release, opts);
  art.addEventListener('pointercancel', release, opts);
  art.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') release(); }, opts);
  window.addEventListener('scroll', queueScroll, { passive: true, ...opts });
  window.addEventListener('resize', () => {
    pinTop = parseFloat(getComputedStyle(view).top) || 0;
    queueScroll();
  }, opts);
  window.addEventListener('storage', event => {
    if (event.key === motionKey || event.key === null) { preference = readMotion(); sync(); }
  }, opts);
  desktop.addEventListener('change', sync, opts);
  landscape.addEventListener('change', sync, opts);
  reduced.addEventListener('change', sync, opts);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : idlePulse(500), opts);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    unavailable = true;
    renderer = undefined;
    sync();
  }, opts);
  canvas.addEventListener('webglcontextrestored', () => { unavailable = false; sync(); }, opts);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) { measureScroll(); idlePulse(500); } else stop();
  });
  observer.observe(view);
  sync();
  return {
    measureScroll,
    detach() {
      events.abort();
      observer.disconnect();
      stop();
      cancelAnimationFrame(scrollFrame);
      renderer?.destroy();
    },
  };
}

let attached: HTMLElement | null = null;
let portrait: ReturnType<typeof attachPortrait> | undefined;
export function mountPortrait() {
  const current = document.querySelector<HTMLElement>('[data-portrait]');
  if (current === attached) {
    portrait?.measureScroll();
    return;
  }
  portrait?.detach();
  attached = current;
  portrait = current ? attachPortrait(current) : undefined;
}

document.addEventListener('astro:after-swap', mountPortrait);
document.addEventListener('astro:page-load', mountPortrait);
document.addEventListener('astro:before-swap', () => { portrait?.detach(); portrait = undefined; attached = null; });
mountPortrait();
