// Funzioni di base per WebGL2.
export function creaGL(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const f32 = !!gl.getExtension('EXT_color_buffer_float');
  const f16 = f32 || !!gl.getExtension('EXT_color_buffer_half_float');
  if (!f16) return null;
  gl.getExtension('OES_texture_float_linear');
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  return { gl, f32, aniso };
}

export function programma(gl, vs, fs, nome) {
  const p = gl.createProgram();
  for (const [tipo, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler3D;precision highp sampler2DShadow;\n' + src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(nome + ': ' + gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(nome + ': ' + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  let unita = 0;
  gl.useProgram(p);
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p, i), base = info.name.replace('[0]', ''), loc = gl.getUniformLocation(p, info.name);
    const campione = { [gl.SAMPLER_2D]: gl.TEXTURE_2D, [gl.SAMPLER_2D_ARRAY]: gl.TEXTURE_2D_ARRAY, [gl.SAMPLER_3D]: gl.TEXTURE_3D, [gl.SAMPLER_2D_SHADOW]: gl.TEXTURE_2D }[info.type];
    if (campione) { u[base] = { loc, bersaglio: campione, unita }; gl.uniform1i(loc, unita++); }
    else u[base] = { loc, tipo: info.type };
  }
  // Imposta tutti gli uniform presenti nel programma, ignora gli altri.
  const usa = (...gruppi) => {
    gl.useProgram(p);
    for (const g of gruppi) for (const k in g) {
      const x = u[k], v = g[k];
      if (!x || v == null) continue;
      if (x.bersaglio) { gl.activeTexture(gl.TEXTURE0 + x.unita); gl.bindTexture(x.bersaglio, v.tex || v); }
      else switch (x.tipo) {
        case gl.FLOAT: v.length === undefined ? gl.uniform1f(x.loc, v) : gl.uniform1fv(x.loc, v); break;
        case gl.INT: gl.uniform1i(x.loc, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(x.loc, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(x.loc, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(x.loc, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(x.loc, false, v); break;
      }
    }
  };
  return { p, usa };
}

export function tessitura(gl, w, h, interno, { filtro = gl.LINEAR, mip = false, avvolgi = gl.CLAMP_TO_EDGE, avvolgiV = avvolgi, strati = 0, volume = 0, livelli } = {}) {
  const t = gl.createTexture();
  const b = volume ? gl.TEXTURE_3D : strati ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D;
  const n = livelli || (mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1);
  gl.bindTexture(b, t);
  if (volume || strati) gl.texStorage3D(b, n, interno, w, h, volume || strati); else gl.texStorage2D(b, n, interno, w, h);
  gl.texParameteri(b, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filtro);
  gl.texParameteri(b, gl.TEXTURE_MAG_FILTER, filtro);
  gl.texParameteri(b, gl.TEXTURE_WRAP_S, avvolgi);
  gl.texParameteri(b, gl.TEXTURE_WRAP_T, avvolgiV);
  if (volume) gl.texParameteri(b, gl.TEXTURE_WRAP_R, avvolgi);
  return { tex: t, w, h, b, livelli: n };
}

export function bersaglio(gl, ...tx) {
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  tx.forEach((t, i) => {
    const a = gl.COLOR_ATTACHMENT0 + i;
    if (t.strato !== undefined) gl.framebufferTextureLayer(gl.FRAMEBUFFER, a, t.t.tex, 0, t.strato);
    else gl.framebufferTexture2D(gl.FRAMEBUFFER, a, gl.TEXTURE_2D, t.tex, 0);
  });
  gl.drawBuffers(tx.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  return f;
}

// Matrici 4x4 in colonna.
export const M = {
  per(a, b) { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) r[c * 4 + i] = a[i] * b[c * 4] + a[i + 4] * b[c * 4 + 1] + a[i + 8] * b[c * 4 + 2] + a[i + 12] * b[c * 4 + 3]; return r; },
  prospettiva(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  orto(s, p) { return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -1 / p, 0, 0, 0, 0, 1]); },
  // Base destra/su/avanti, origine in o (vista dalla camera).
  vista(d, s, a, o = [0, 0, 0]) { const q = v => -(v[0] * o[0] + v[1] * o[1] + v[2] * o[2]); return new Float32Array([d[0], s[0], -a[0], 0, d[1], s[1], -a[1], 0, d[2], s[2], -a[2], 0, q(d), q(s), -q(a), 1]); }
};
export const V = {
  piu: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], meno: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  per: (a, s) => [a[0] * s, a[1] * s, a[2] * s], punto: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  croce: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  lung: a => Math.hypot(a[0], a[1], a[2]), norma: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
