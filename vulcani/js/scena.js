// Disegno della scena in luce HDR.
import { programma, bersaglio, VS_PIENO } from './motore/gl.js';
import { Luce } from './motore/luce.js';
import * as S from './shader.js';

// Matrici per colonne, come le vuole WebGL.
const per = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return o; };
export function vista(occhio, punto, fov, aspetto, vicino, lontano) {
  const n = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const f = n([0, 1, 2].map(i => punto[i] - occhio[i])), r = n(X(f, [0, 1, 0])), u = X(r, f), g = 1 / Math.tan(fov / 2), A = (lontano + vicino) / (vicino - lontano), B = 2 * lontano * vicino / (vicino - lontano);
  const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -D(r, occhio), -D(u, occhio), D(f, occhio), 1], P = [g / aspetto, 0, 0, 0, 0, g, 0, 0, 0, 0, A, -1, 0, 0, B, 0];
  // inversa: dallo schermo al mondo
  const Pi = [aspetto / g, 0, 0, 0, 0, 1 / g, 0, 0, 0, 0, 0, 1 / B, 0, 0, -1, A / B], Vi = [r[0], r[1], r[2], 0, u[0], u[1], u[2], 0, -f[0], -f[1], -f[2], 0, ...occhio, 1];
  return { vp: per(P, V), inv: per(Vi, Pi), f, r, u };
}

// Rumore 3D che si ripete: r cellule sovrapposte (cavolfiori), g cellule fini, b rumore morbido.
export function rumore3D(gl, n = 64) {
  let s = 12345; const caso = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
  const d = new Uint8Array(n * n * n * 4), cellule = k => { const p = Array.from({ length: k ** 3 * 3 }, caso), c = n / k; const o = new Float32Array(n ** 3);
    for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const X = x / c, Y = y / c, Z = z / c, a = X | 0, b = Y | 0, e = Z | 0; let m = 9;
      for (let w = -1; w < 2; w++) for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const q = (((e + w + k) % k) * k * k + ((b + v + k) % k) * k + (a + u + k) % k) * 3, f = a + u + p[q] - X, g = b + v + p[q + 1] - Y, h = e + w + p[q + 2] - Z, r = f * f + g * g + h * h; if (r < m) m = r; } o[i] = 1 - Math.min(1, Math.sqrt(m) / 1.05); } return o; };
  const morbido = k => { const p = Float32Array.from({ length: k ** 3 }, caso), t = v => v * v * (3 - 2 * v), o = new Float32Array(n ** 3), c = n / k, L = (a, b, f) => a + (b - a) * f;
    for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const X = x / c, Y = y / c, Z = z / c, a = X | 0, b = Y | 0, e = Z | 0, g = (u, v, w) => p[((e + w) % k) * k * k + ((b + v) % k) * k + (a + u) % k], f = t(X - a), h = t(Y - b), j = t(Z - e); o[i] = L(L(L(g(0, 0, 0), g(1, 0, 0), f), L(g(0, 1, 0), g(1, 1, 0), f), h), L(L(g(0, 0, 1), g(1, 0, 1), f), L(g(0, 1, 1), g(1, 1, 1), f), h), j); } return o; };
  const A = cellule(4), B = cellule(8), C = cellule(16), M = morbido(4), N = morbido(8), O = morbido(16), P = morbido(32);
  for (let i = 0; i < n ** 3; i++) { d[i * 4] = 255 * Math.min(1, Math.max(0, (A[i] * 0.6 + B[i] * 0.28 + C[i] * 0.12 - 0.18) * 1.55)); d[i * 4 + 1] = 255 * Math.min(1, B[i] * 0.45 + C[i] * 0.3 + O[i] * 0.3); d[i * 4 + 2] = 255 * (M[i] * 0.45 + N[i] * 0.3 + O[i] * 0.16 + P[i] * 0.09); d[i * 4 + 3] = 255; }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, n, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
  return t;
}

const FINALE = `uniform float uVelo;
vec3 finale(vec3 c,vec2 uv){vec2 q=uv-.5;c*=1.-dot(q,q)*.42;c=mix(c,vec3(.13,.12,.11)*uEsposizione*.4,uVelo);
 float l=dot(c,vec3(.25,.65,.1));c=mix(vec3(l),c,1.1);c=pow(aces(c*.8),vec3(1./2.2));return mix(c,c*c*(3.-2.*c),.32);}`;

export class Scena {
  constructor(contesto, { maglia = 64, passi = 72, nube = 0.5, alberi = 120, case_ = 130 } = {}) {
    const gl = contesto.gl; Object.assign(this, { gl, contesto, maglia, passi, scalaNube: nube, nAlberi: alberi, nCase: case_ });
    const P = (v, f, n) => programma(gl, v, f, n);
    this.p = { lut: P(VS_PIENO, S.CIELO_F, 'cielo'), volta: P(S.VOLTA_V, S.VOLTA_F, 'volta'), terra: P(S.TERRA_V, S.TERRA_F, 'terreno'), ombra: P(VS_PIENO, S.OMBRA_F, 'ombre'), nube: P(VS_PIENO, S.NUBE_F, 'nube'), fondi: P(VS_PIENO, S.FONDI_F, 'accumulo'), componi: P(VS_PIENO, S.COMPONI_F, 'composizione'), bombe: P(S.BOMBE_V, S.BOMBE_F, 'frammenti'), tenue: P(VS_PIENO, S.TENUE_F, 'scie'), masso: P(S.MASSO_V, S.MASSO_F, 'masso'), case_: P(S.CASE_V, S.CASE_F, 'case'), alberi: P(S.ALBERI_V, S.ALBERI_F, 'alberi'), saetta: P(S.SAETTA_V, S.SAETTA_F, 'saetta') };
    this.luce = new Luce(contesto, { finale: FINALE, livelli: 7, liscio: true });
    this.lut = bersaglio(gl, 256, 96, { interno: gl.RGBA16F });
    this.omb = [0, 1].map(() => bersaglio(gl, 768, 768)); this.ombPronta = false;
    this.vao = gl.createVertexArray();
    // maglia quadrata riusata a ogni livello di dettaglio
    const n = maglia * 2 + 1, ix = new Uint32Array((n - 1) * (n - 1) * 6); let k = 0;
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; ix.set((i + j) & 1 ? [a, a + n, a + 1, a + 1, a + n, a + n + 1] : [a, a + n, a + n + 1, a, a + n + 1, a + 1], k); k += 6; }
    this.vt = gl.createVertexArray(); gl.bindVertexArray(this.vt); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); this.nIdx = k;
    const istanze = (attr, passo) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); let o = 0; attr.forEach((m, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, m, gl.FLOAT, false, passo * 4, o * 4); gl.vertexAttribDivisor(i, 1); o += m; }); return { v, b }; };
    this.vb = istanze([3, 3, 2], 8); this.vs = istanze([4, 4], 8); gl.bindVertexArray(null);
    this.w = this.h = 0; this.vpp = null; this.giro = 0;
  }
  misure(w, h) {
    if (w === this.w && h === this.h) return;
    const { gl } = this, F = gl.RGBA16F; this.w = w; this.h = h; for (const b of [this.A, this.scie, ...(this.vol || [])]) b?.elimina();
    this.A = bersaglio(gl, w, h, { interno: F, profondita: true, filtro: gl.NEAREST }); this.scie = bersaglio(gl, w, h, { interno: F });
    const W = Math.max(2, Math.round(w * this.scalaNube)), H = Math.max(2, Math.round(h * this.scalaNube));
    this.vol = [0, 1, 2].map(() => { const a = bersaglio(gl, W, H, { interno: F }), b = bersaglio(gl, W, H, { interno: gl.R32F, filtro: gl.NEAREST }); gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b.tex, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); return { ...a, z: b.tex, elimina() { a.elimina(); b.elimina(); } }; });
    this.nuova = true; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // Cielo: si ricalcola solo quando il sole si sposta.
  cielo(u) { const { gl } = this; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(this.vao); this.lut.lega(); this.p.lut.usa(u); gl.drawArrays(gl.TRIANGLES, 0, 3); this.ombPronta = false; }
  ombre(u, tutto) {
    const { gl } = this, solo = this.ombPronta && !tutto; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(this.vao);
    this.omb[1].lega(); this.p.ombra.usa(u, { uPrima: this.omb[0], uSoloNube: solo ? 1 : 0 }); gl.drawArrays(gl.TRIANGLES, 0, 3); this.omb.reverse(); this.ombPronta = true;
  }
  disegna(q) {
    const { gl, p } = this, { cam, U, nube, W, H, dt } = q, T = gl.TRIANGLES; this.misure(q.w, q.h); this.giro++;
    const { vp, inv } = cam, base = { uVP: vp, uInv: inv, uCam: cam.occhio, uCielo: this.lut, uOmbra: this.omb[0], uRis: [this.w, this.h], uVPp: this.vpp || vp };
    const tutto = (pr, ...g) => { p[pr].usa(base, U, nube, ...g); };
    this.A.lega(); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 6e4); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(this.vt);
    // livelli di maglia concentrici attorno alla camera, ognuno grande il doppio
    const c = cam.occhio, alto = Math.max(0, c[1] - cam.suolo); let l = Math.max(0, Math.floor(Math.log2(Math.max(1, alto / (this.maglia * 3.5))))), prima = [0, 0, 0, 0];
    for (let cella = 4 * 2 ** l; cella * this.maglia < 1.05e5; cella *= 2) {
      const x = Math.round(c[0] / (2 * cella)) * 2 * cella, z = Math.round(c[2] / (2 * cella)) * 2 * cella;
      tutto('terra', { uLiv: [x, z, cella, 0], uMeta: this.maglia, uFuori: prima }); gl.drawElements(T, this.nIdx, gl.UNSIGNED_INT, 0);
      prima = [x, z, cella * this.maglia * 0.998, 0];
    }
    gl.bindVertexArray(this.vao);
    if (alto < 2600 && this.nCase) { const g = 27, n = this.nCase; tutto('case_', { uGriglia: [Math.floor((c[0] + cam.f[0] * n * g * 0.4) / g), Math.floor((c[2] + cam.f[2] * n * g * 0.4) / g), g, n] }); gl.drawArraysInstanced(T, 0, 30, n * n); }
    if (alto < 900 && this.nAlberi) { const g = 11, n = this.nAlberi; tutto('alberi', { uGriglia: [Math.floor((c[0] + cam.f[0] * n * g * 0.4) / g), Math.floor((c[2] + cam.f[2] * n * g * 0.4) / g), g, n] }); gl.drawArraysInstanced(T, 0, 24, n * n); }
    if (q.masso) { tutto('masso', q.masso); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    tutto('volta'); gl.drawArrays(T, 0, 3);
    gl.disable(gl.DEPTH_TEST);
    // nube a risoluzione ridotta, sommata nel tempo
    const [a, b, d] = this.vol; a.lega(); tutto('nube', { uScena: this.A, uPassi: this.passi, uGiro: this.giro % 32 }); gl.drawArrays(T, 0, 3);
    b.lega(); p.fondi.usa(base, { uN_: a, uD_: a.z, uP_: d, uMisto: this.nuova ? 1 : q.misto ?? 0.2, uPx: [1 / a.w, 1 / a.h] }); gl.drawArrays(T, 0, 3); this.vol = [a, d, b]; this.nuova = false;
    // scie dei frammenti
    this.scie.lega(); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); p.tenue.usa({ uTogli: Math.min(1, 1 - Math.exp(-dt / q.posa) + q.mosso) }); gl.drawArrays(T, 0, 3);
    if (q.nBombe) { gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(this.vb.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb.b); gl.bufferData(gl.ARRAY_BUFFER, q.bombe.subarray(0, q.nBombe * 8), gl.STREAM_DRAW); tutto('bombe', { uScena: this.A }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, q.nBombe); gl.bindVertexArray(this.vao); }
    gl.disable(gl.BLEND);
    this.luce.scena(this.w, this.h); p.componi.usa({ uScena: this.A, uNube: b, uScie: this.scie, uPx: [1 / b.w, 1 / b.h], uScieK: 1 }); gl.drawArrays(T, 0, 3);
    if (q.saetta) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(this.vs.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.vs.b); gl.bufferData(gl.ARRAY_BUFFER, q.saetta.d, gl.STREAM_DRAW); tutto('saetta', { uForza: q.saetta.k }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, q.saetta.d.length / 8); gl.disable(gl.BLEND); }
    this.luce.mostra(W, H, { forza: 0.42, esposizione: q.esposizione, grana: this.giro }, { uVelo: q.velo || 0 });
    this.vpp = vp;
  }
  elimina() { for (const b of [this.A, this.scie, this.lut, ...this.omb, ...(this.vol || []), this.luce.sc, this.luce.ldr, ...this.luce.piramide]) b?.elimina(); for (const k in this.p) this.gl.deleteProgram(this.p[k].p); }
}
