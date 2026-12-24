// Il mare come somma di onde lineari: spettro JONSWAP, direzioni di Donelan-Banner,
// dispersione gravito-capillare, superficie lagrangiana del primo ordine.
// Lo stesso insieme di onde alimenta la GPU (immagine) e questa copia sulla CPU
// (galleggiamento), che contiene tutte le lunghezze oltre 7,8 m.
export const G = 9.81;
const TENSIONE = 7.4e-5;          // tensione superficiale / densità, m³/s²
export const RIPETIZIONE = 1200;  // le pulsazioni sono multipli di 2π/1200 s
export const L = [1400, 251, 37, 5.3];       // lato dei quattro riquadri, m
const TAGLI = [0, 0.1255, 0.85, 5.9, 1e9];   // confini in numero d'onda, rad/m
const NC = 128;                   // griglia CPU

export function parametri(U, fetchKm, chiarezza = 1) {
  const u = Math.max(U, 0.4);
  let x = G * fetchKm * 1000 / (u * u);       // fetch adimensionale
  const pieno = Math.min(1, x / 1.7e4);
  x = Math.min(x, 1.7e4);                     // mare completamente sviluppato
  const alfa = 0.076 * Math.pow(x, -0.22);
  const wp = 22 * (G / u) * Math.pow(x, -1 / 3);
  const gamma = 1 + 2.3 * (1 - Math.pow(pieno, 2));
  return { U: u, alfa, wp, gamma };
}
export function jonswap(w, p) {
  const s = w <= p.wp ? 0.07 : 0.09;
  const r = Math.exp(-((w - p.wp) ** 2) / (2 * s * s * p.wp * p.wp));
  return p.alfa * G * G / w ** 5 * Math.exp(-1.25 * (p.wp / w) ** 4) * p.gamma ** r;
}
export const pulsazione = k => Math.sqrt(G * k + TENSIONE * k * k * k);
function apertura(q) {
  if (q < 0.95) return 2.61 * Math.max(q, 0.56) ** 1.3;
  if (q < 1.6) return 2.28 * q ** -1.3;
  return 10 ** (-0.4 + 0.8393 * Math.exp(-0.567 * Math.log(q * q)));
}
export const monahan = U => Math.min(0.9, 3.84e-6 * Math.pow(Math.max(U, 0), 3.41));
const LIMITI = [0.3, 1.6, 3.4, 5.5, 8, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7];
export const beaufort = U => { let b = 0; while (b < 12 && U >= LIMITI[b]) b++; return b; };
export const NOMI = ['Calma', 'Bava di vento', 'Brezza leggera', 'Brezza tesa', 'Vento moderato', 'Vento teso', 'Vento fresco', 'Vento forte', 'Burrasca', 'Burrasca forte', 'Tempesta', 'Tempesta violenta', 'Uragano'];

// Quantile della normale standard (Acklam, zona centrale e code).
export function quantile(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 0.97575) return -quantile(1 - p);
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

function casuale(seme) { let a = seme; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class Mare {
  constructor(N) {
    this.N = N; this.t = 0;
    // Numeri gaussiani fissi: cambiando il vento cambiano le ampiezze, non le fasi.
    const r = casuale(20261224), n = this.gauss = new Float32Array(4 * N * N * 2);
    // Ordine per raggio crescente non serve: il seme per cella rende uguale il mare a ogni qualità.
    for (let c = 0; c < 4; c++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const kx = i < N / 2 ? i : i - N, kz = j < N / 2 ? j : j - N;
      const q = casuale(((kx + 512) * 73856093) ^ ((kz + 512) * 19349663) ^ ((c + 1) * 83492791));
      const m = Math.sqrt(-2 * Math.log(1 - q() * 0.999999)), f = 2 * Math.PI * q(), o = (c * N * N + j * N + i) * 2;
      n[o] = m * Math.cos(f); n[o + 1] = m * Math.sin(f);
    }
    this.h0 = new Float32Array(4 * N * N * 4);  // atlante 4N × N: h0(k), coniugato di h0(-k)
    this.om = new Float32Array(4 * N * N);
    this.cpu = [0, 1].map(() => ({ re1: new Float32Array(NC * NC), im1: new Float32Array(NC * NC), re2: new Float32Array(NC * NC), im2: new Float32Array(NC * NC), onde: null, h: new Float32Array(NC * NC), dx: new Float32Array(NC * NC), dz: new Float32Array(NC * NC) }));
    this.prepFFT(NC);
  }
  imposta(U, fetchKm, dirVento) {
    const N = this.N, p = this.p = parametri(U, fetchKm), dw0 = 2 * Math.PI / RIPETIZIONE;
    this.U = U; this.fetch = fetchKm; this.dir = dirVento;
    const var_ = [0, 0, 0, 0], mss = [0, 0, 0, 0], amp = new Float32Array(N * N);
    for (let c = 0; c < 4; c++) {
      const dk = 2 * Math.PI / L[c], base = c * N * N, kny = dk * N / 2;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const kx = (i < N / 2 ? i : i - N) * dk, kz = (j < N / 2 ? j : j - N) * dk, k = Math.hypot(kx, kz), o = j * N + i;
        let a = 0, w = 0;
        if (k > 0) {
          w = pulsazione(k);
          if (k >= TAGLI[c] && k < TAGLI[c + 1] && k < kny && w > p.wp * 0.4) {
            const beta = apertura(w / p.wp); let th = Math.atan2(kz, kx) - dirVento; th = Math.atan2(Math.sin(th), Math.cos(th));
            const D = beta / (2 * Math.tanh(beta * Math.PI)) / Math.cosh(beta * th) ** 2;
            const dwdk = (G + 3 * TENSIONE * k * k) / (2 * w);
            const S = jonswap(w, p) * D * dwdk / k * Math.exp(-((k / 330) ** 2));
            const e = S * dk * dk; var_[c] += e; mss[c] += e * k * k; a = Math.sqrt(e / 4);
          }
        }
        amp[o] = a; this.om[j * 4 * N + c * N + i] = Math.max(1, Math.round(w / dw0)) * dw0;
      }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const o = j * N + i, m = ((N - j) % N) * N + (N - i) % N, d = (j * 4 * N + c * N + i) * 4, g = (base + o) * 2, gm = (base + m) * 2;
        this.h0[d] = amp[o] * this.gauss[g]; this.h0[d + 1] = amp[o] * this.gauss[g + 1];
        this.h0[d + 2] = amp[m] * this.gauss[gm]; this.h0[d + 3] = -amp[m] * this.gauss[gm + 1];
      }
    }
    this.varianza = var_; this.mss = mss;
    this.Hs = 4 * Math.sqrt(var_.reduce((a, b) => a + b)); this.Tp = 2 * Math.PI / p.wp;
    this.lambda = G * this.Tp ** 2 / (2 * Math.PI); this.celerita = G * this.Tp / (2 * Math.PI);
    // Elenco compatto delle onde per la CPU.
    this.cpu.forEach((c, ci) => {
      const v = [], dk = 2 * Math.PI / L[ci];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const ix = i < N / 2 ? i : i - N, iz = j < N / 2 ? j : j - N, d = (j * 4 * N + ci * N + i) * 4, k = Math.hypot(ix, iz);
        if (Math.abs(ix) >= NC / 2 || Math.abs(iz) >= NC / 2 || !k) continue;
        const a = this.h0;
        if (a[d] || a[d + 1] || a[d + 2] || a[d + 3]) v.push(((iz + NC) % NC) * NC + (ix + NC) % NC, a[d], a[d + 1], a[d + 2], a[d + 3], this.om[d / 4], ix / k, iz / k);
      }
      c.onde = new Float64Array(v); c.dk = dk;
    });
  }
  prepFFT(n) {
    const b = Math.log2(n); this.rev = new Uint16Array(n); this.cs = new Float32Array(n / 2); this.sn = new Float32Array(n / 2);
    for (let i = 0; i < n; i++) { let r = 0; for (let k = 0; k < b; k++) if (i >> k & 1) r |= 1 << b - 1 - k; this.rev[i] = r; }
    for (let i = 0; i < n / 2; i++) { this.cs[i] = Math.cos(2 * Math.PI * i / n); this.sn[i] = Math.sin(2 * Math.PI * i / n); }
    this.br = new Float32Array(n); this.bi = new Float32Array(n);
  }
  riga(re, im, o, s) {
    const n = NC, { rev, cs, sn, br, bi } = this;
    for (let i = 0; i < n; i++) { const q = o + rev[i] * s; br[i] = re[q]; bi[i] = im[q]; }
    for (let m = 1, st = n >> 1; m < n; m <<= 1, st >>= 1) for (let i = 0; i < n; i += m << 1) for (let j = 0, w = 0; j < m; j++, w += st) {
      const a = i + j, b = a + m, xr = br[b] * cs[w] - bi[b] * sn[w], xi = br[b] * sn[w] + bi[b] * cs[w];
      br[b] = br[a] - xr; bi[b] = bi[a] - xi; br[a] += xr; bi[a] += xi;
    }
    for (let i = 0; i < n; i++) { const q = o + i * s; re[q] = br[i]; im[q] = bi[i]; }
  }
  // Calcola la superficie al tempo t.
  passo(t) {
    this.t = t % RIPETIZIONE;
    for (const c of this.cpu) {
      c.re1.fill(0); c.im1.fill(0); c.re2.fill(0); c.im2.fill(0);
      const v = c.onde, righe = new Uint8Array(NC);
      for (let o = 0; o < v.length; o += 8) {
        const q = v[o], f = v[o + 5] * this.t, C = Math.cos(f), S = Math.sin(f);
        const hr = v[o + 1] * C + v[o + 2] * S + v[o + 3] * C - v[o + 4] * S, hi = v[o + 2] * C - v[o + 1] * S + v[o + 4] * C + v[o + 3] * S;
        const x = v[o + 6], z = v[o + 7];
        // h + i·Dx con Dx = i·(kx/k)·h
        c.re1[q] = hr - x * hr; c.im1[q] = hi - x * hi; c.re2[q] = -z * hi; c.im2[q] = z * hr; righe[q / NC | 0] = 1;
      }
      for (const [re, im] of [[c.re1, c.im1], [c.re2, c.im2]]) {
        for (let j = 0; j < NC; j++) if (righe[j]) this.riga(re, im, j * NC, 1);
        for (let i = 0; i < NC; i++) this.riga(re, im, i, NC);
      }
      const s = c.h; c.h = c.re1; c.re1 = s; const s2 = c.dx; c.dx = c.im1; c.im1 = s2; const s3 = c.dz; c.dz = c.re2; c.re2 = s3;
    }
  }
  // Spostamento [Dx, h, Dz] nel punto materiale (x, z), interpolazione cubica.
  sposta(x, z, out) {
    let X = 0, Y = 0, Z = 0;
    for (let ci = 0; ci < 2; ci++) {
      const c = this.cpu[ci], u = x / L[ci] * NC, v = z / L[ci] * NC, iu = Math.floor(u), iv = Math.floor(v), f = u - iu, g = v - iv;
      const a0 = f * (-0.5 + f * (1 - 0.5 * f)), a1 = 1 + f * f * (-2.5 + 1.5 * f), a2 = f * (0.5 + f * (2 - 1.5 * f)), a3 = f * f * (-0.5 + 0.5 * f);
      const b = [g * (-0.5 + g * (1 - 0.5 * g)), 1 + g * g * (-2.5 + 1.5 * g), g * (0.5 + g * (2 - 1.5 * g)), g * g * (-0.5 + 0.5 * g)];
      const i0 = iu - 1 & NC - 1, i1 = iu & NC - 1, i2 = iu + 1 & NC - 1, i3 = iu + 2 & NC - 1;
      for (let j = 0; j < 4; j++) {
        const r = (iv - 1 + j & NC - 1) * NC, w = b[j];
        Y += w * (a0 * c.h[r + i0] + a1 * c.h[r + i1] + a2 * c.h[r + i2] + a3 * c.h[r + i3]);
        X += w * (a0 * c.dx[r + i0] + a1 * c.dx[r + i1] + a2 * c.dx[r + i2] + a3 * c.dx[r + i3]);
        Z += w * (a0 * c.dz[r + i0] + a1 * c.dz[r + i1] + a2 * c.dz[r + i2] + a3 * c.dz[r + i3]);
      }
    }
    out[0] = X; out[1] = Y; out[2] = Z; return out;
  }
  // Quota dell'acqua in un punto fisso dello spazio; out[3], out[4] = punto materiale.
  quota(x, z, out = this.tmp || (this.tmp = [0, 0, 0, 0, 0])) {
    let a = x, b = z;
    for (let i = 0; i < 4; i++) { this.sposta(a, b, out); a = x - out[0]; b = z - out[2]; }
    this.sposta(a, b, out); out[3] = a; out[4] = b; return out[1];
  }
  normale(x, z, d = 1.5) {
    const a = this.quota(x + d, z) - this.quota(x - d, z), b = this.quota(x, z + d) - this.quota(x, z - d), l = Math.hypot(a, 2 * d, b);
    return [-a / l, 2 * d / l, -b / l];
  }
  // Altezza significativa misurata sulla superficie, 4 volte lo scarto quadratico.
  misura() {
    let s = 0;
    for (const c of this.cpu) { let q = 0; for (let i = 0; i < c.h.length; i++) q += c.h[i] * c.h[i]; s += q / c.h.length; }
    return 4 * Math.sqrt(s);
  }
}
