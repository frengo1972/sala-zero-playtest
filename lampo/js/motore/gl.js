// Sala Zero, motore 1.7.0. Copia generata: si modifica in motore/ e si rilancia incorpora_motore.mjs
// Contesto WebGL2, programmi, tessiture e bersagli. Stessa forma delle funzioni nate in Burrasca.
const TESTA = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;precision highp sampler2DArray;\n';

// Le estensioni valgono finché vive il contesto: dopo una perdita vanno richieste di nuovo.
function estensioni(gl) {
  gl.getExtension('OES_texture_float_linear');
  return !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
}

// Restituisce null se manca WebGL2. `mezzo` dice se si può disegnare in virgola mobile (luce HDR).
export function creaGL(tela, opzioni = {}) {
  const gl = tela.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', ...opzioni });
  if (!gl) return null;
  return { gl, mezzo: estensioni(gl) };
}

// Compila e collega. Gli uniform si impostano per nome con usa({nome: valore}); quelli assenti si ignorano.
export function programma(gl, vs, fs, nome = 'programma') {
  const p = gl.createProgram();
  for (const [tipo, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, src.startsWith('#version') ? src : TESTA + src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(nome + ': ' + gl.getShaderInfoLog(s));
    gl.attachShader(p, s); gl.deleteShader(s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(nome + ': ' + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
  let unita = 0;
  gl.useProgram(p);
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p, i), base = info.name.replace('[0]', ''), loc = gl.getUniformLocation(p, info.name);
    const b = { [gl.SAMPLER_2D]: gl.TEXTURE_2D, [gl.SAMPLER_3D]: gl.TEXTURE_3D, [gl.SAMPLER_2D_ARRAY]: gl.TEXTURE_2D_ARRAY }[info.type];
    if (b) { u[base] = { loc, b, unita }; gl.uniform1i(loc, unita++); } else u[base] = { loc, tipo: info.type };
  }
  const usa = (...gruppi) => {
    gl.useProgram(p);
    for (const g of gruppi) for (const k in g) {
      const x = u[k], v = g[k];
      if (!x || v == null) continue;
      if (x.b) { gl.activeTexture(gl.TEXTURE0 + x.unita); gl.bindTexture(x.b, v.tex || v); continue; }
      switch (x.tipo) {
        case gl.FLOAT: v.length === undefined ? gl.uniform1f(x.loc, v) : gl.uniform1fv(x.loc, v); break;
        case gl.INT: case gl.BOOL: gl.uniform1i(x.loc, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(x.loc, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(x.loc, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(x.loc, v); break;
        case gl.FLOAT_MAT3: gl.uniformMatrix3fv(x.loc, false, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(x.loc, false, v); break;
        default: throw new Error(nome + ': tipo di uniform non gestito, ' + k);
      }
    }
  };
  return { p, usa };
}

// Triangolo che copre lo schermo, senza buffer. Scrive vUv tra 0 e 1.
export const VS_PIENO = 'out vec2 vUv;void main(){vUv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(vUv*2.-1.,0.,1.);}';

// Bersaglio di disegno: tessitura con framebuffer, profondità facoltativa.
export function bersaglio(gl, w, h, { interno = gl.RGBA8, filtro = gl.LINEAR, profondita = false } = {}) {
  const tex = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, interno, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filtro], [gl.TEXTURE_MAG_FILTER, filtro], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  let rb = null;
  if (profondita) {
    rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
  }
  const stato = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (stato !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw new Error('bersaglio incompleto: ' + stato);
  return { tex, fb, w, h,
    lega() { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); },
    elimina() { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); if (rb) gl.deleteRenderbuffer(rb); } };
}

// Il sistema può togliere la scheda grafica alla pagina: `ricrea` rifà programmi e tessiture quando torna.
export function seContestoPerso(tela, perso, ricrea) {
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); perso(); });
  tela.addEventListener('webglcontextrestored', () => { estensioni(tela.getContext('webgl2')); ricrea(); });
}
