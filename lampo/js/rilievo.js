// Rilievo e colori veri: tre livelli concentrici (16, 41 e 98 km) da modelli Copernicus e immagini Sentinel-2.
const LATI = [16384, 40960, 98304], N = 1024;

export class Rilievo {
  constructor(gl) { this.gl = gl; this.tex = []; }
  async carica(sito) {
    const f = 'dati/' + sito.file;
    const [gz, ...im] = await Promise.all([fetch(f + '.gz').then(r => { if (!r.ok) throw new Error('rilievo ' + r.status); return r.arrayBuffer(); }),
      ...['0', '1', '2'].map(k => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('immagine ' + k)); i.src = f + k + '.webp'; }))]);
    // Alcuni server decomprimono già il file .gz
    let b = new Uint8Array(gz);
    if (b[0] === 31 && b[1] === 139 && b.length !== N * N * 6) b = new Uint8Array(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    if (b.length !== N * N * 6) throw new Error('rilievo incompleto');
    this.sito = sito; this.im = im;
    this.h = [0, 1, 2].map(l => {
      const o = l * N * N * 2, q = new Int16Array(N * N), a = new Float32Array(N * N);
      for (let i = 0; i < N * N; i++) q[i] = b[o + i] | b[o + N * N + i] << 8;
      for (let j = 0; j < N; j++) for (let i = 1; i < N; i++) q[j * N + i] += q[j * N + i - 1];
      for (let j = N; j < N * N; j++) q[j] += q[j - N];
      for (let i = 0; i < N * N; i++) a[i] = q[i] / 8;
      return a;
    });
    // sotto i ponti il modello del terreno vede l'impalcato e non l'acqua: qui si riapre il canale
    for (const [x0, z0, x1, z1, w] of sito.canali || []) { const L = Math.hypot(x1 - x0, z1 - z0), e = [(x1 - x0) / L, (z1 - z0) / L]; for (let l = 0; l < 3; l++) { const s = LATI[l] / N, c = v => Math.round(v / s + N / 2 - 0.5), m = w + 2 * s; for (let j = Math.max(0, c(Math.min(z0, z1) - m)); j <= Math.min(N - 1, c(Math.max(z0, z1) + m)); j++) for (let i = Math.max(0, c(Math.min(x0, x1) - m)); i <= Math.min(N - 1, c(Math.max(x0, x1) + m)); i++) { const x = (i + 0.5 - N / 2) * s - x0, z = (j + 0.5 - N / 2) * s - z0, a = x * e[0] + z * e[1], b = Math.abs(x * e[1] - z * e[0]); if (a > 0 && a < L && b < w + s * 0.5) this.h[l][j * N + i] = Math.min(this.h[l][j * N + i], -1.5); } } }
    this.manda(); this.base = this.grezza(0, 0);
  }
  livello(l, x, z) {
    const s = LATI[l] / N, a = this.h[l], u = Math.min(N - 1.001, Math.max(0, x / s + N / 2 - 0.5)), v = Math.min(N - 1.001, Math.max(0, z / s + N / 2 - 0.5)), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * N + i;
    return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + N] * (1 - p) + a[k + N + 1] * p) * q;
  }
  // quota rispetto al punto d'impatto; il rilievo sfuma a zero verso i 48 km
  altezza(x, z) { if (!this.h) return 0; const k = Math.min(1, Math.max(0, (48500 - Math.hypot(x, z)) / 8500)); return k ? (this.grezza(x, z) - this.base) * k * k * (3 - 2 * k) : 0; }
  grezza(x, z) {
    const m = Math.max(Math.abs(x), Math.abs(z)), t = (a, b) => { const k = Math.min(1, Math.max(0, (m - a) / (b - a))); return k * k * (3 - 2 * k); };
    const a = t(7200, 8000), b = t(18500, 20200);
    if (a < 1) return this.livello(0, x, z) * (1 - a) + (a > 0 ? this.livello(1, x, z) * a : 0);
    return b < 1 ? this.livello(1, x, z) * (1 - b) + (b > 0 ? this.livello(2, x, z) * b : 0) : this.livello(2, x, z);
  }
  manda() {
    const { gl } = this; this.tex.forEach(t => gl.deleteTexture(t));
    const nuova = (filtro, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filtro); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const ani = gl.getExtension('EXT_texture_filter_anisotropic');
    const H = this.h.map(a => { const t = nuova(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, N, N, 0, gl.RED, gl.FLOAT, a); return t; });
    // normale (r,g), luce del cielo nelle conche (b), riva (a)
    const M = this.h.map((a, l) => {
      const s = LATI[l] / N, d = new Uint8Array(N * N * 4), at = (i, j) => a[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const h = at(i, j), gx = (at(i + 1, j) - at(i - 1, j)) / (2 * s), gz = (at(i, j + 1) - at(i, j - 1)) / (2 * s), n = 1 / Math.hypot(gx, 1, gz), k = (j * N + i) * 4;
        let c = 0; for (const e of [3, 8, 20]) c += Math.max(0, (at(i + e, j) + at(i - e, j) + at(i, j + e) + at(i, j - e)) / 4 - h) / (e * s);
        d[k] = 127.5 - gx * n * 127; d[k + 1] = 127.5 - gz * n * 127; d[k + 2] = 255 * Math.max(0.25, 1 - c * 0.75); d[k + 3] = Math.min(255, Math.max(0, 127.5 + h * 16));
      }
      const t = nuova(gl.LINEAR, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); return t;
    });
    const C = this.im.map((im, i) => { const t = nuova(gl.LINEAR, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); if (ani) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; });
    this.tex = [...H, ...M, ...C];
    this.uniform = { uH0: H[0], uH1: H[1], uH2: H[2], uM0: M[0], uM1: M[1], uM2: M[2], uC0: C[0], uC1: C[1], uC2: C[2] };
  }
}
