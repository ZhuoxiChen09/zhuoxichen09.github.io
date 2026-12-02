type GL = WebGL2RenderingContext;

export function linkPass(gl: GL, vertex: string, fragment: string) {
  const program = gl.createProgram()!;
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // Remains attached until the program is released.
  }
  gl.linkProgram(program);
  const uniforms: Record<string, WebGLUniformLocation> = {};
  return {
    program, uniforms,
    inspect() {
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const logs = gl.getAttachedShaders(program)?.map(shader => gl.getShaderInfoLog(shader));
        throw new Error([gl.getProgramInfoLog(program), ...(logs ?? [])].filter(Boolean).join('\n'));
      }
      const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < count; i++) {
        const name = gl.getActiveUniform(program, i)!.name;
        uniforms[name.replace(/\[0\]$/, '')] = gl.getUniformLocation(program, name)!;
      }
    },
  };
}

export function texture(gl: GL, filter = gl.NEAREST as number) {
  const id = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, id);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return id;
}
export function bindTexture(gl: GL, unit: number, id: WebGLTexture) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, id);
}
function checkTarget(gl: GL) {
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
    throw new Error('Incomplete stage framebuffer');
}

export function shadowTarget(gl: GL, size: number) {
  const depth = texture(gl, gl.LINEAR);
  const buffer = gl.createFramebuffer();
  const dispose = () => { gl.deleteTexture(depth); gl.deleteFramebuffer(buffer); };
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  try { checkTarget(gl); } catch (error) { dispose(); throw error; }
  return { depth, buffer, dispose };
}

// The scene has a depth attachment. The two wake textures store color only.
export function colorTarget(gl: GL, withDepth: boolean) {
  const color = texture(gl, withDepth ? gl.NEAREST : gl.LINEAR);
  const buffer = gl.createFramebuffer();
  const depth = withDepth ? gl.createRenderbuffer() : null;
  let width = 0, height = 0;
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
  if (depth) {
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  }
  return {
    color, buffer,
    size(w: number, h: number) {
      if (w === width && h === height) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.bindTexture(gl.TEXTURE_2D, color);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      if (depth) {
        gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      }
      checkTarget(gl);
      width = w;
      height = h;
    },
    dispose() {
      gl.deleteRenderbuffer(depth);
      gl.deleteFramebuffer(buffer);
      gl.deleteTexture(color);
    },
  };
}
