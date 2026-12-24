// Elementi rigidi a sei gradi di libertà uniti da travi elastoplastiche (metodo degli elementi applicati)
// e da aste a due forze (tiranti, controventi). Integrazione esplicita a passo fisso. Nessuna animazione preparata.
// Ogni blocco nasce con rotazione identità: appoggi e assi dei legami sono già in coordinate locali.
import { MATERIALI, resistenzaACaldo } from './materiali.js';

export const G = 9.81;
const F = n => new Float64Array(n);
const KG = { acciaio: 260, ferro: 260, cavo: 260, cemento: 1.2, cementoAR: 9, muratura: .6, pietra: .8, conci: .8 };
const nomi = Object.keys(MATERIALI), ordine = nomi.map(k => MATERIALI[k]);
export const FISSO = 1, VUOTO = 2, IMPALCATO = 4, VICINO = 8, AUTO = 16, SFERA = 32, SPENTO = 64;

// Onda d'urto in aria di una carica sferica (Kinney e Graham). Z in m/kg^(1/3).
export function sovrapressione(Z) { // Pa
  const q = x => 1 + x * x;
  return 101325 * 808 * q(Z / 4.5) / Math.sqrt(q(Z / 0.048) * q(Z / 0.32) * q(Z / 1.35));
}
export function impulsoSpecifico(Z, W) { // Pa·s
  return 6.7 * Math.sqrt(1 + (Z / 0.23) ** 4) / (Z * Z * Math.cbrt(1 + (Z / 1.55) ** 3)) * Math.cbrt(W);
}
// Riflessa su una parete, gas ideale.
export const riflessa = p => 2 * p * (7 * 101325 + 4 * p) / (7 * 101325 + p);

export class Mondo {
  // d: descrizione prodotta da Costruzione. extra: posti liberi per auto, sfere e pesi.
  constructor(d, { h = d.passo || 1 / 480, extra = 96 } = {}) {
    const n = d.blocchi.length, N = n + extra, m = d.legami.length, s = d.aste.length;
    Object.assign(this, { d, h, n, N, m, s, usati: n, t: 0, passi: 0, sveglio: false, eventi: [], desti: [], terreno: d.terreno || (() => 0), acqua: d.acqua ?? -1e9 });
    this.x = F(N * 3); this.v = F(N * 3); this.w = F(N * 3); this.q = F(N * 4); this.R = F(N * 9);
    this.f = F(N * 3); this.tau = F(N * 3); this.x0 = F(N * 3); this.qb = F(N * 4); this.Rb = F(N * 9);
    this.half = F(N * 3); this.half0 = F(N * 3); this.minS = F(N * 3).fill(1); this.im = F(N); this.im0 = F(N); this.quieto = F(N); this.mass = F(N); this.iI = F(N * 6); this.rag = F(N);
    this.cap = F(N).fill(Infinity); this.mu = F(N).fill(.6); this.temp = F(N).fill(20); this.dannoV = F(N);
    this.fl = new Int32Array(N); this.mat = new Uint8Array(N); this.rotti = new Uint16Array(N); this.nleg = new Uint16Array(N); this.esp = F(N * 3); this.sforzo = new Float32Array(N);
    d.blocchi.forEach((b, i) => this.metti(i, b));
    this.x0.set(this.x);
    // travi
    const B = this.B = { i: new Int32Array(m), j: new Int32Array(m), mat: new Uint8Array(m), vivo: new Uint8Array(m).fill(1), p: F(m * 3), r: F(m * 3), n: F(m * 3), t: F(m * 3), b1: F(m), b2: F(m), fi: F(m), fiMin: F(m), fiMax: F(m), L: F(m), k: F(m * 4), c: F(m * 2), d0: F(m * 3), th0: F(m * 3), D: F(m), dan: F(m).fill(1), res: F(m * 5), u: new Float32Array(m), peso: F(m).fill(1) };
    d.legami.forEach((l, e) => {
      B.i[e] = l.i; B.j[e] = l.j; B.mat[e] = nomi.indexOf(l.mat);
      for (let a = 0; a < 3; a++) { B.p[e * 3 + a] = l.p[a] - this.x[l.i * 3 + a]; B.r[e * 3 + a] = l.p[a] - this.x[l.j * 3 + a]; B.n[e * 3 + a] = l.n[a]; B.t[e * 3 + a] = l.t[a]; }
      B.b1[e] = l.b1; B.b2[e] = l.b2; B.L[e] = l.L; B.fi[e] = l.fi; B.fiMin[e] = l.fiMin ?? l.fi; B.fiMax[e] = l.fiMax ?? l.fi;
      this.nleg[l.i]++; this.nleg[l.j]++;
    });
    // aste: solo forza assiale; `cavo` non lavora a compressione
    const S = this.S = { i: new Int32Array(s), j: new Int32Array(s), mat: new Uint8Array(s), vivo: new Uint8Array(s).fill(1), p: F(s * 3), r: F(s * 3), A: F(s), g: F(s), L: F(s), L0: F(s), k: F(s), c: F(s), cavo: new Uint8Array(s), D: F(s), dan: F(s).fill(1), Nt: F(s), Nc: F(s), u: new Float32Array(s), N: F(s) };
    d.aste.forEach((l, e) => {
      S.i[e] = l.i; S.j[e] = l.j; S.mat[e] = nomi.indexOf(l.mat); S.A[e] = l.A; S.g[e] = l.giratore; S.cavo[e] = l.cavo ? 1 : 0;
      let L = 0; for (let a = 0; a < 3; a++) { S.p[e * 3 + a] = l.pa[a] - this.x[l.i * 3 + a]; S.r[e * 3 + a] = l.pb[a] - this.x[l.j * 3 + a]; L += (l.pb[a] - l.pa[a]) ** 2; }
      S.L[e] = S.L0[e] = Math.sqrt(L);
    });
    this.legamiDi = Array.from({ length: n }, () => []); for (let e = 0; e < m; e++) { this.legamiDi[B.i[e]].push(e); this.legamiDi[B.j[e]].push(e); }
    this.asteDi = Array.from({ length: n }, () => []); for (let e = 0; e < s; e++) { this.asteDi[S.i[e]].push(e); this.asteDi[S.j[e]].push(e); }
    this.legati = new Set(); for (let e = 0; e < m; e++) this.legati.add(this.chiave(B.i[e], B.j[e]));
    // contatti
    this.C = { max: 24000, n: 0 }; const C = this.C; C.a = new Int32Array(C.max); C.b = new Int32Array(C.max); C.nn = F(C.max * 3); C.la = F(C.max * 3); C.lb = F(C.max * 3); C.kk = F(C.max); C.q = F(C.max); C.me = F(C.max); C.d0 = F(C.max);
    this.lib = new Uint8Array(N); this.ogni = Math.max(4, Math.round(1 / 90 / h)); this.integ = F(N).fill(1); this.ag = [0, 0, 0]; this.vento = { v: 0, dir: [1, 0, 0], attivo: false }; this.piena = { v: 0, quota: -1e9, dir: [1, 0, 0] }; this.sisma = null; this.incendi = []; this.cariche = [];
    this.risolviStatico(d.progetto || {});
  }
  chiave(a, b) { return a < b ? a * 65536 + b : b * 65536 + a; }
  metti(i, b) {
    const { h } = b, q = b.q || [0, 0, 0, 1], V = 8 * h[0] * h[1] * h[2], M = b.massa ?? V * b.rho;
    this.x.set(b.c, i * 3); this.q.set([0, 0, 0, 1], i * 4); this.qb.set(q, i * 4); this.half.set(h, i * 3); this.half0.set(h, i * 3);
    this.v.fill(0, i * 3, i * 3 + 3); this.w.fill(0, i * 3, i * 3 + 3); this.minS.fill(1, i * 3, i * 3 + 3);
    this.mass[i] = M; this.fl[i] = b.fl || 0; this.im0[i] = this.im[i] = this.fl[i] & FISSO ? 0 : 1 / M; this.quieto[i] = 0; this.mat[i] = nomi.indexOf(b.mat); this.mu[i] = ordine[this.mat[i]].attrito;
    if (b.schiaccia) this.minS.set(b.schiaccia, i * 3);
    this.cap[i] = b.cap ?? Infinity; this.temp[i] = 20; this.rotti[i] = b.libero ? 1 : 0; this.nleg[i] = 0;
    if (b.esp) this.esp.set(b.esp, i * 3);
    this.rag[i] = Math.hypot(...h);
    matrice(this.qb, i * 4, this.Rb, i * 9); matrice(this.q, i * 4, this.R, i * 9);
    const I = this.fl[i] & SFERA ? [1, 1, 1].map(() => .4 * M * h[0] * h[0]) : [h[1] ** 2 + h[2] ** 2, h[0] ** 2 + h[2] ** 2, h[0] ** 2 + h[1] ** 2].map(a => M * a / 3);
    const r = this.Rb, o = i * 9, z = this.fl[i] & FISSO ? 0 : 1;
    let k = 0; for (const [a, c] of [[0, 0], [1, 1], [2, 2], [0, 1], [0, 2], [1, 2]]) { let S = 0; for (let e = 0; e < 3; e++) S += r[o + a * 3 + e] * r[o + c * 3 + e] / I[e]; this.iI[i * 6 + k++] = S * z; }
  }
  aggiungi(b) { // oggetto libero in più: riusa i posti spenti
    let i = -1; for (let k = this.n; k < this.usati; k++) if (this.fl[k] & SPENTO) { i = k; break; }
    if (i < 0) { if (this.usati >= this.N) return -1; i = this.usati++; }
    this.metti(i, { ...b, libero: true }); this.x0.set(b.c, i * 3);
    if (b.v) this.v.set(b.v, i * 3); if (b.w) this.w.set(b.w, i * 3); if (b.q0) { this.q.set(b.q0, i * 4); matrice(this.q, i * 4, this.R, i * 9); }
    return i;
  }

  // ---------- rigidezze, limitate perché il passo esplicito resti stabile ----------
  rigidezze() {
    const { B, S, m, s, h } = this, somma = F(this.N), sommaR = F(this.N * 3), { Rb } = this;
    // rigidezza alla rotazione attorno a ognuno dei tre assi della scatola
    const gira = (i, px, py, pz, n, t, kn, ks, k1, k2) => { const s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]; for (let a = 0; a < 3; a++) { const u = [Rb[i * 9 + a], Rb[i * 9 + 3 + a], Rb[i * 9 + 6 + a]], D = v => v[0] * u[0] + v[1] * u[1] + v[2] * u[2], X = v => D([py * v[2] - pz * v[1], pz * v[0] - px * v[2], px * v[1] - py * v[0]]); sommaR[i * 3 + a] += k1 * D(t) ** 2 + k2 * D(s) ** 2 + .4 * (k1 + k2) * D(n) ** 2 + kn * X(n) ** 2 + ks * (X(t) ** 2 + X(s) ** 2); } };
    for (let e = 0; e < m; e++) {
      const M = ordine[B.mat[e]], b1 = B.b1[e], b2 = B.b2[e], A = B.fi[e] * b1 * b2, L = B.L[e], E = M.E;
      B.k[e * 4] = E * A / L; B.k[e * 4 + 1] = .3 * E * A / L;
      B.k[e * 4 + 2] = E * A * b2 * b2 / 12 / L; B.k[e * 4 + 3] = E * A * b1 * b1 / 12 / L; // attorno a t1 lavora b2, attorno a t2 lavora b1
      B.res[e * 5] = A; B.res[e * 5 + 1] = A * b2 / 6; B.res[e * 5 + 2] = A * b1 / 6; B.res[e * 5 + 3] = A / 1.2; B.res[e * 5 + 4] = A * Math.min(b1, b2) / 4;
      const nn = [B.n[e * 3], B.n[e * 3 + 1], B.n[e * 3 + 2]], tt = [B.t[e * 3], B.t[e * 3 + 1], B.t[e * 3 + 2]];
      somma[B.i[e]] += B.k[e * 4]; somma[B.j[e]] += B.k[e * 4]; gira(B.i[e], B.p[e * 3], B.p[e * 3 + 1], B.p[e * 3 + 2], nn, tt, ...B.k.subarray(e * 4, e * 4 + 4)); gira(B.j[e], B.r[e * 3], B.r[e * 3 + 1], B.r[e * 3 + 2], nn, tt, ...B.k.subarray(e * 4, e * 4 + 4));
    }
    for (let e = 0; e < s; e++) {
      const M = ordine[S.mat[e]], A = S.A[e]; S.k[e] = M.E * A / S.L[e];
      const eul = Math.PI ** 2 * M.E * A * S.g[e] ** 2 / S.L[e] ** 2, sn = M.fc * A;
      S.Nt[e] = M.ft * A; S.Nc[e] = S.cavo[e] ? 0 : 1 / (1 / eul + 1 / sn); // Rankine: snervamento e instabilità insieme
      const v = this.versore(e), t0 = Math.abs(v[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
      somma[S.i[e]] += S.k[e]; somma[S.j[e]] += S.k[e]; gira(S.i[e], S.p[e * 3], S.p[e * 3 + 1], S.p[e * 3 + 2], v, t0, S.k[e], 0, 0, 0); gira(S.j[e], S.r[e * 3], S.r[e * 3 + 1], S.r[e * 3 + 2], v, t0, S.k[e], 0, 0, 0);
    }
    const fatt = F(this.N).fill(1), lim = .45 / (h * h); let ridotti = 0;
    for (let i = 0; i < this.n; i++) if (this.im[i]) {
      const hh = this.half0, I = [0, 1, 2].map(a => this.mass[i] / 3 * (hh[i * 3 + (a + 1) % 3] ** 2 + hh[i * 3 + (a + 2) % 3] ** 2));
      fatt[i] = Math.min(1, lim * this.mass[i] / (somma[i] || 1), ...I.map((v, a) => lim * v / (sommaR[i * 3 + a] || 1))); if (fatt[i] < 1) ridotti++;
    }
    if (this.d.uniforme) fatt.fill(fatt.reduce((a, b) => Math.min(a, b), 1)); // stessa riduzione ovunque: gli sforzi statici restano quelli veri
    this.fatt = fatt; this.ridotti = ridotti; let mn = 1;
    const z = this.d.smorza ?? .06, mr = (i, j) => 1 / (this.im[i] + this.im[j] || 1), Ir = i => this.im[i] ? 1 / Math.max(this.iI[i * 6], this.iI[i * 6 + 1], this.iI[i * 6 + 2]) : 1e30;
    for (let e = 0; e < m; e++) {
      const i = B.i[e], j = B.j[e], g = Math.min(this.im[i] ? fatt[i] : 1, this.im[j] ? fatt[j] : 1); mn = Math.min(mn, g);
      for (let a = 0; a < 4; a++) B.k[e * 4 + a] *= g;
      B.c[e * 2] = 2 * z * Math.sqrt(B.k[e * 4] * mr(i, j)); B.c[e * 2 + 1] = 2 * z * Math.sqrt(Math.max(B.k[e * 4 + 2], B.k[e * 4 + 3]) * Math.min(Ir(i), Ir(j)));
    }
    for (let e = 0; e < s; e++) { const i = S.i[e], j = S.j[e], g = Math.min(this.im[i] ? fatt[i] : 1, this.im[j] ? fatt[j] : 1); mn = Math.min(mn, g); S.k[e] *= g; S.c[e] = 2 * z * Math.sqrt(S.k[e] * mr(i, j)); }
    this.riduzione = mn;
  }

  // ---------- equilibrio sotto il peso proprio: K u = f con gradiente coniugato ----------
  applicaK(u, o) {
    const { B, S, m, s, im } = this; o.fill(0);
    for (let e = 0; e < m; e++) {
      const i = B.i[e] * 6, j = B.j[e] * 6, a = e * 3, px = B.p[a], py = B.p[a + 1], pz = B.p[a + 2], rx = B.r[a], ry = B.r[a + 1], rz = B.r[a + 2];
      const dx = u[j] + u[j + 4] * rz - u[j + 5] * ry - u[i] - u[i + 4] * pz + u[i + 5] * py, dy = u[j + 1] + u[j + 5] * rx - u[j + 3] * rz - u[i + 1] - u[i + 5] * px + u[i + 3] * pz, dz = u[j + 2] + u[j + 3] * ry - u[j + 4] * rx - u[i + 2] - u[i + 3] * py + u[i + 4] * px;
      const ax = u[j + 3] - u[i + 3], ay = u[j + 4] - u[i + 4], az = u[j + 5] - u[i + 5];
      const [fx, fy, fz, mx, my, mz] = this.azione(e, dx, dy, dz, ax, ay, az);
      o[i] -= fx; o[i + 1] -= fy; o[i + 2] -= fz; o[i + 3] -= py * fz - pz * fy + mx; o[i + 4] -= pz * fx - px * fz + my; o[i + 5] -= px * fy - py * fx + mz;
      o[j] += fx; o[j + 1] += fy; o[j + 2] += fz; o[j + 3] += ry * fz - rz * fy + mx; o[j + 4] += rz * fx - rx * fz + my; o[j + 5] += rx * fy - ry * fx + mz;
    }
    for (let e = 0; e < s; e++) {
      const N = this.assialeLineare(e, u), i = S.i[e] * 6, j = S.j[e] * 6, a = e * 3, [ex, ey, ez] = this.versore(e), fx = N * ex, fy = N * ey, fz = N * ez, px = S.p[a], py = S.p[a + 1], pz = S.p[a + 2], rx = S.r[a], ry = S.r[a + 1], rz = S.r[a + 2];
      o[i] -= fx; o[i + 1] -= fy; o[i + 2] -= fz; o[i + 3] -= py * fz - pz * fy; o[i + 4] -= pz * fx - px * fz; o[i + 5] -= px * fy - py * fx;
      o[j] += fx; o[j + 1] += fy; o[j + 2] += fz; o[j + 3] += ry * fz - rz * fy; o[j + 4] += rz * fx - rx * fz; o[j + 5] += rx * fy - ry * fx;
    }
    for (let i = 0; i < this.n; i++) if (!im[i]) o.fill(0, i * 6, i * 6 + 6); 
  }
  azione(e, dx, dy, dz, ax, ay, az) {
    const { B } = this, a = e * 3, nx = B.n[a], ny = B.n[a + 1], nz = B.n[a + 2], tx = B.t[a], ty = B.t[a + 1], tz = B.t[a + 2], sx = ny * tz - nz * ty, sy = nz * tx - nx * tz, sz = nx * ty - ny * tx, k = B.k, o = e * 4;
    const dn = dx * nx + dy * ny + dz * nz, ks = k[o + 1], kd = (k[o] - ks) * dn, k1 = k[o + 2], k2 = k[o + 3], a1 = (ax * tx + ay * ty + az * tz) * k1, a2 = (ax * sx + ay * sy + az * sz) * k2, an = (ax * nx + ay * ny + az * nz) * .4 * (k1 + k2);
    return [ks * dx + kd * nx, ks * dy + kd * ny, ks * dz + kd * nz, a1 * tx + a2 * sx + an * nx, a1 * ty + a2 * sy + an * ny, a1 * tz + a2 * sz + an * nz];
  }
  versore(e) { const { S, x } = this, i = S.i[e] * 3, j = S.j[e] * 3, a = e * 3, L = S.L[e]; return [0, 1, 2].map(k => (x[j + k] + S.r[a + k] - x[i + k] - S.p[a + k]) / L); }
  assialeLineare(e, u) {
    const { S } = this, i = S.i[e] * 6, j = S.j[e] * 6, a = e * 3, px = S.p[a], py = S.p[a + 1], pz = S.p[a + 2], rx = S.r[a], ry = S.r[a + 1], rz = S.r[a + 2], [ex, ey, ez] = this.versore(e);
    const dx = u[j] + u[j + 4] * rz - u[j + 5] * ry - u[i] - u[i + 4] * pz + u[i + 5] * py, dy = u[j + 1] + u[j + 5] * rx - u[j + 3] * rz - u[i + 1] - u[i + 5] * px + u[i + 3] * pz, dz = u[j + 2] + u[j + 3] * ry - u[j + 4] * rx - u[i + 2] - u[i + 3] * py + u[i + 4] * px;
    return S.k[e] * (dx * ex + dy * ey + dz * ez);
  }
  statico(maxIt = 3000, tol = 1e-5) {
    const n6 = this.n * 6, u = F(n6), r = F(n6), p = F(n6), Ap = F(n6), D = F(n6), { B, S, m, s } = this;
    for (let i = 0; i < this.n; i++) if (this.im[i]) r[i * 6 + 1] = -this.mass[i] * G;
    for (let e = 0; e < m; e++) for (const [i, pp] of [[B.i[e], B.p], [B.j[e], B.r]]) { const k = B.k[e * 4], l = pp[e * 3] ** 2 + pp[e * 3 + 1] ** 2 + pp[e * 3 + 2] ** 2; for (let a = 0; a < 3; a++) { D[i * 6 + a] += k * .55; D[i * 6 + 3 + a] += B.k[e * 4 + 2] + B.k[e * 4 + 3] + k * l * .3; } }
    for (let e = 0; e < s; e++) { const v = this.versore(e); for (const [i, pp] of [[S.i[e], S.p], [S.j[e], S.r]]) { const l = pp[e * 3] ** 2 + pp[e * 3 + 1] ** 2 + pp[e * 3 + 2] ** 2; for (let a = 0; a < 3; a++) { D[i * 6 + a] += S.k[e] * (v[a] ** 2 + .02); D[i * 6 + 3 + a] += S.k[e] * l * .3; } } }
    const z = F(n6); let rz = 0, r0 = 0; for (let i = 0; i < n6; i++) { D[i] = D[i] ? 1 / D[i] : 0; z[i] = r[i] * D[i]; p[i] = z[i]; rz += r[i] * z[i]; r0 += r[i] * r[i]; }
    let it = 0, rr = r0;
    for (; it < maxIt && rr > tol * tol * r0; it++) {
      this.applicaK(p, Ap); let pAp = 0; for (let i = 0; i < n6; i++) pAp += p[i] * Ap[i]; if (!(pAp > 0)) break;
      const al = rz / pAp; rr = 0; for (let i = 0; i < n6; i++) { u[i] += al * p[i]; r[i] -= al * Ap[i]; rr += r[i] * r[i]; }
      let rz1 = 0; for (let i = 0; i < n6; i++) { z[i] = r[i] * D[i]; rz1 += r[i] * z[i]; } const be = rz1 / rz; rz = rz1; for (let i = 0; i < n6; i++) p[i] = z[i] + be * p[i];
    }
    this.cg = { it, res: Math.sqrt(rr / r0) }; return u;
  }
  risolviStatico({ uso = .4, giri = 3 } = {}) {
    const { B, S, m, s } = this, molle = new Set(); let u; const salvo = this.d.precarico;
    for (let g = 0; ; g++) {
      this.rigidezze(); if (salvo) break;
      // in cantiere i cavi si regolano finché l'impalcato è scarico: nel calcolo iniziale contano come quasi inestensibili
      const vera = S.k.slice(); for (let e = 0; e < s; e++) if (S.cavo[e]) S.k[e] *= molle.has(e) ? 1e-9 : 40;
      u = this.statico(this.d.lungo ? 40000 : g < giri ? 700 : 6000, g < giri ? 1e-4 : 1e-7);
      this.precarica(u); for (let e = 0; e < s; e++) { const N = S.k[e] * (S.L[e] - S.L0[e]); if (S.cavo[e] && N <= 0 && g < giri && this.cg.res < 1e-3) molle.add(e); S.k[e] = vera[e]; S.L0[e] = molle.has(e) ? S.L[e] : S.L[e] - N / vera[e]; } if (g >= giri) break;
      // come farebbe un progettista: più sezione dove il peso proprio la chiede
      for (let e = 0; e < m; e++) { const us = this.usoTrave(e, 0, 0, 0, 0, 0, 0); B.fi[e] = Math.min(B.fiMax[e], Math.max(B.fiMin[e], B.fi[e] * (us / uso) ** .9)); }
      for (let e = 0; e < s; e++) { const N = -S.k[e] * (S.L0[e] - S.L[e]), us = N >= 0 ? N / S.Nt[e] : S.Nc[e] ? -N / S.Nc[e] : 0; const l = this.d.aste[e]; S.A[e] = Math.min(l.A * 8, Math.max(l.A * .5, S.A[e] * Math.max(.2, us / uso))); }
    }
    if (salvo) { B.fi.set(salvo.fi); S.A.set(salvo.A); this.rigidezze(); B.d0.set(salvo.d0); B.th0.set(salvo.th0); S.L0.set(salvo.L0); }
    // resistenza allo schiacciamento di un blocco cavo: parte di quella dei suoi pilastri dopo l'instabilità
    for (let i = 0; i < this.n; i++) if (this.fl[i] & VUOTO) { let A = 0; for (const e of this.legamiDi[i]) if (Math.abs(B.n[e * 3 + 1]) > .7) A = Math.max(A, B.res[e * 5] * ordine[B.mat[e]].fc); this.cap[i] = Math.max(.3 * A, this.mass[i] * G * 3); }
  }
  precarica(u) {
    const { B, S, m, s } = this;
    for (let e = 0; e < m; e++) {
      const i = B.i[e] * 6, j = B.j[e] * 6, a = e * 3, px = B.p[a], py = B.p[a + 1], pz = B.p[a + 2], rx = B.r[a], ry = B.r[a + 1], rz = B.r[a + 2];
      B.d0[a] = -(u[j] + u[j + 4] * rz - u[j + 5] * ry - u[i] - u[i + 4] * pz + u[i + 5] * py); B.d0[a + 1] = -(u[j + 1] + u[j + 5] * rx - u[j + 3] * rz - u[i + 1] - u[i + 5] * px + u[i + 3] * pz); B.d0[a + 2] = -(u[j + 2] + u[j + 3] * ry - u[j + 4] * rx - u[i + 2] - u[i + 3] * py + u[i + 4] * px);
      for (let k = 0; k < 3; k++) B.th0[a + k] = -(u[j + 3 + k] - u[i + 3 + k]);
    }
    for (let e = 0; e < s; e++) S.L0[e] = S.L[e] - this.assialeLineare(e, u) / S.k[e];
  }
  // Frazione di resistenza usata da una trave, date le deformazioni locali.
  usoTrave(e, dx, dy, dz, ax, ay, az) {
    const { B } = this, a = e * 3, v = this.azione(e, dx - B.d0[a], dy - B.d0[a + 1], dz - B.d0[a + 2], ax - B.th0[a], ay - B.th0[a + 1], az - B.th0[a + 2]);
    return this.verifica(e, v);
  }
  verifica(e, [fx, fy, fz, mx, my, mz]) {
    const { B } = this, a = e * 3, r = e * 5, nx = B.n[a], ny = B.n[a + 1], nz = B.n[a + 2], tx = B.t[a], ty = B.t[a + 1], tz = B.t[a + 2], M = ordine[B.mat[e]], q = B.res;
    const N = fx * nx + fy * ny + fz * nz, vx = fx - N * nx, vy = fy - N * ny, vz = fz - N * nz, T = mx * nx + my * ny + mz * nz, m1 = mx * tx + my * ty + mz * tz, m2 = mx * (ny * tz - nz * ty) + my * (nz * tx - nx * tz) + mz * (nx * ty - ny * tx);
    const s = N / q[r], sm = Math.abs(m1) / q[r + 1] + Math.abs(m2) / q[r + 2], tau = Math.sqrt(vx * vx + vy * vy + vz * vz) / q[r + 3] + Math.abs(T) / q[r + 4], us = Math.max((s + sm) / M.ft, (sm - s) / M.fc), ut = tau / (M.fs + (s < 0 ? -.5 * s : 0));
    return Math.sqrt(us * us + ut * ut) / B.dan[e];
  }

  // ---------- un passo ----------
  passo() {
    const { h, n, usati, x, v, w, q, R, f, tau, im, mass, iI, fl } = this, gx = -this.ag[0], gy = -G - this.ag[1], gz = -this.ag[2];
    for (let i = 0; i < usati; i++) {
      const a = i * 3, M = mass[i]; tau[a] = tau[a + 1] = tau[a + 2] = 0; f[a] = M * gx; f[a + 1] = M * gy; f[a + 2] = M * gz;
    }
    this.travi(); if (this.s) this.astine();
    if (this.passi % this.ogni === 0) { this.riposo(); this.cercaContatti(); }
    // chi si risveglia per un urto cambia la massa efficace dei suoi contatti: vanno ricalcolati prima di spingere
    if (this.desti.length) { let nuovi = false; for (const i of this.desti) if (!im[i] && this.im0[i]) { this.sveglia(i); nuovi = true; } this.desti.length = 0; if (nuovi) this.cercaContatti(); }
    this.contatti(); this.suolo(); this.ambiente();
    const lib = 1 - h * .02;
    for (let i = 0; i < usati; i++) {
      if (!im[i] || fl[i] & SPENTO) continue; const a = i * 3, o = i * 9, s = h * im[i], k = i * 6;
      v[a] = v[a] * lib + f[a] * s; v[a + 1] = v[a + 1] * lib + f[a + 1] * s; v[a + 2] = v[a + 2] * lib + f[a + 2] * s;
      const tx = tau[a], ty = tau[a + 1], tz = tau[a + 2], lx = R[o] * tx + R[o + 3] * ty + R[o + 6] * tz, ly = R[o + 1] * tx + R[o + 4] * ty + R[o + 7] * tz, lz = R[o + 2] * tx + R[o + 5] * ty + R[o + 8] * tz;
      const ax = iI[k] * lx + iI[k + 3] * ly + iI[k + 4] * lz, ay = iI[k + 3] * lx + iI[k + 1] * ly + iI[k + 5] * lz, az = iI[k + 4] * lx + iI[k + 5] * ly + iI[k + 2] * lz;
      w[a] = w[a] * lib + (R[o] * ax + R[o + 1] * ay + R[o + 2] * az) * h; w[a + 1] = w[a + 1] * lib + (R[o + 3] * ax + R[o + 4] * ay + R[o + 5] * az) * h; w[a + 2] = w[a + 2] * lib + (R[o + 6] * ax + R[o + 7] * ay + R[o + 8] * az) * h;
      const vv = v[a] * v[a] + v[a + 1] * v[a + 1] + v[a + 2] * v[a + 2], ww = w[a] * w[a] + w[a + 1] * w[a + 1] + w[a + 2] * w[a + 2];
      if (vv > 4e4) { const z = 200 / Math.sqrt(vv); v[a] *= z; v[a + 1] *= z; v[a + 2] *= z; } if (ww > 400) { const z = 20 / Math.sqrt(ww); w[a] *= z; w[a + 1] *= z; w[a + 2] *= z; }
      if (vv + ww < 1e-14) continue;
      x[a] += v[a] * h; x[a + 1] += v[a + 1] * h; x[a + 2] += v[a + 2] * h;
      const b = i * 4, qx = q[b], qy = q[b + 1], qz = q[b + 2], qw = q[b + 3], wx = w[a] * h * .5, wy = w[a + 1] * h * .5, wz = w[a + 2] * h * .5;
      let nx = qx + wx * qw + wy * qz - wz * qy, ny = qy + wy * qw + wz * qx - wx * qz, nz = qz + wz * qw + wx * qy - wy * qx, nw = qw - wx * qx - wy * qy - wz * qz;
      const L = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw); q[b] = nx * L; q[b + 1] = ny * L; q[b + 2] = nz * L; q[b + 3] = nw * L; matrice(q, b, R, o);
    }
    this.t += h; this.passi++;
  }
  travi() {
    const { B, m, x, v, w, q, R, f, tau } = this, { i: Bi, j: Bj, p, r, n: nn, t: tt, k, c, d0, th0, res, dan, vivo, D, u: U } = B;
    for (let e = 0; e < m; e++) {
      if (!vivo[e]) continue;
      const i = Bi[e], j = Bj[e], a = e * 3, ia = i * 3, ja = j * 3, io = i * 9, jo = j * 9, ib = i * 4, jb = j * 4;
      const R0 = R[io], R1 = R[io + 1], R2 = R[io + 2], R3 = R[io + 3], R4 = R[io + 4], R5 = R[io + 5], R6 = R[io + 6], R7 = R[io + 7], R8 = R[io + 8];
      const p0 = p[a], p1 = p[a + 1], p2 = p[a + 2], r0 = r[a], r1 = r[a + 1], r2 = r[a + 2];
      const px = R0 * p0 + R1 * p1 + R2 * p2, py = R3 * p0 + R4 * p1 + R5 * p2, pz = R6 * p0 + R7 * p1 + R8 * p2;
      const rx = R[jo] * r0 + R[jo + 1] * r1 + R[jo + 2] * r2, ry = R[jo + 3] * r0 + R[jo + 4] * r1 + R[jo + 5] * r2, rz = R[jo + 6] * r0 + R[jo + 7] * r1 + R[jo + 8] * r2;
      const dx = x[ja] + rx - x[ia] - px, dy = x[ja + 1] + ry - x[ia + 1] - py, dz = x[ja + 2] + rz - x[ia + 2] - pz;
      const wix = w[ia], wiy = w[ia + 1], wiz = w[ia + 2], wjx = w[ja], wjy = w[ja + 1], wjz = w[ja + 2];
      const vx = v[ja] + wjy * rz - wjz * ry - v[ia] - wiy * pz + wiz * py, vy = v[ja + 1] + wjz * rx - wjx * rz - v[ia + 1] - wiz * px + wix * pz, vz = v[ja + 2] + wjx * ry - wjy * rx - v[ia + 2] - wix * py + wiy * px;
      // nel riferimento del blocco i
      const lx = R0 * dx + R3 * dy + R6 * dz - d0[a], ly = R1 * dx + R4 * dy + R7 * dz - d0[a + 1], lz = R2 * dx + R5 * dy + R8 * dz - d0[a + 2];
      const ax = -q[ib], ay = -q[ib + 1], az = -q[ib + 2], aw = q[ib + 3], bx = q[jb], by = q[jb + 1], bz = q[jb + 2], bw = q[jb + 3];
      const ew = aw * bw - ax * bx - ay * by - az * bz, sg = ew < 0 ? -2 : 2;
      const ox = sg * (aw * bx + ax * bw + ay * bz - az * by) - th0[a], oy = sg * (aw * by - ax * bz + ay * bw + az * bx) - th0[a + 1], oz = sg * (aw * bz + ax * by - ay * bx + az * bw) - th0[a + 2];
      const nx = nn[a], ny = nn[a + 1], nz = nn[a + 2], tx = tt[a], ty = tt[a + 1], tz = tt[a + 2], sx = ny * tz - nz * ty, sy = nz * tx - nx * tz, sz = nx * ty - ny * tx;
      const o = e * 4, ks = k[o + 1], dn = lx * nx + ly * ny + lz * nz, N = k[o] * dn, s0 = lx - dn * nx, s1 = ly - dn * ny, s2 = lz - dn * nz;
      const k1 = k[o + 2], k2 = k[o + 3], m1 = (ox * tx + oy * ty + oz * tz) * k1, m2 = (ox * sx + oy * sy + oz * sz) * k2, T = (ox * nx + oy * ny + oz * nz) * .4 * (k1 + k2);
      const M = ordine[B.mat[e]], z = e * 5, s = N / res[z], sm = Math.abs(m1) / res[z + 1] + Math.abs(m2) / res[z + 2], tu = ks * Math.sqrt(s0 * s0 + s1 * s1 + s2 * s2) / res[z + 3] + Math.abs(T) / res[z + 4];
      const us = Math.max((s + sm) / M.ft, (sm - s) / M.fc), ut = tu / (M.fs + (s < 0 ? -.5 * s : 0)); let uu = Math.sqrt(us * us + ut * ut) / dan[e], g = 1;
      if (uu > 1) { // snervamento: la deformazione in eccesso diventa permanente
        D[e] += uu - 1; g = 1 / uu;
        if (D[e] > M.dutt || !(uu < 1e6)) { this.rompi(e, N < 0); continue; }
        const y = 1 - g; d0[a] += lx * y; d0[a + 1] += ly * y; d0[a + 2] += lz * y; th0[a] += ox * y; th0[a + 1] += oy * y; th0[a + 2] += oz * y; uu = 1;
      }
      U[e] = uu;
      const qx = (ks * s0 + N * nx) * g, qy = (ks * s1 + N * ny) * g, qz = (ks * s2 + N * nz) * g, e0 = (m1 * tx + m2 * sx + T * nx) * g, e1 = (m1 * ty + m2 * sy + T * ny) * g, e2 = (m1 * tz + m2 * sz + T * nz) * g, c0 = c[e * 2], c1 = c[e * 2 + 1];
      const fx = R0 * qx + R1 * qy + R2 * qz + c0 * vx, fy = R3 * qx + R4 * qy + R5 * qz + c0 * vy, fz = R6 * qx + R7 * qy + R8 * qz + c0 * vz;
      const mx = R0 * e0 + R1 * e1 + R2 * e2 + c1 * (wjx - wix), my = R3 * e0 + R4 * e1 + R5 * e2 + c1 * (wjy - wiy), mz = R6 * e0 + R7 * e1 + R8 * e2 + c1 * (wjz - wiz);
      f[ia] += fx; f[ia + 1] += fy; f[ia + 2] += fz; f[ja] -= fx; f[ja + 1] -= fy; f[ja + 2] -= fz;
      tau[ia] += py * fz - pz * fy + mx; tau[ia + 1] += pz * fx - px * fz + my; tau[ia + 2] += px * fy - py * fx + mz;
      tau[ja] -= ry * fz - rz * fy + mx; tau[ja + 1] -= rz * fx - rx * fz + my; tau[ja + 2] -= rx * fy - ry * fx + mz;
    }
  }
  astine() {
    const { S, s, x, v, w, R, f, tau } = this;
    for (let e = 0; e < s; e++) {
      if (!S.vivo[e]) continue; const i = S.i[e], j = S.j[e], a = e * 3, ia = i * 3, ja = j * 3, io = i * 9, jo = j * 9, p = S.p, r = S.r;
      const px = R[io] * p[a] + R[io + 1] * p[a + 1] + R[io + 2] * p[a + 2], py = R[io + 3] * p[a] + R[io + 4] * p[a + 1] + R[io + 5] * p[a + 2], pz = R[io + 6] * p[a] + R[io + 7] * p[a + 1] + R[io + 8] * p[a + 2];
      const rx = R[jo] * r[a] + R[jo + 1] * r[a + 1] + R[jo + 2] * r[a + 2], ry = R[jo + 3] * r[a] + R[jo + 4] * r[a + 1] + R[jo + 5] * r[a + 2], rz = R[jo + 6] * r[a] + R[jo + 7] * r[a + 1] + R[jo + 8] * r[a + 2];
      const dx = x[ja] + rx - x[ia] - px, dy = x[ja + 1] + ry - x[ia + 1] - py, dz = x[ja + 2] + rz - x[ia + 2] - pz, L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, g = 1 / L, ex = dx * g, ey = dy * g, ez = dz * g;
      let N = S.k[e] * (L - S.L0[e]);
      if (N < 0 && S.cavo[e]) { S.N[e] = 0; S.u[e] = 0; continue; }
      const cap = (N > 0 ? S.Nt[e] : S.Nc[e]) * S.dan[e], u = Math.abs(N) / cap;
      if (u > 1) { const M = ordine[S.mat[e]]; S.D[e] += u - 1; if (S.D[e] > (N > 0 ? M.dutt : M.dutt * .5) || !(u < 1e6)) { this.rompiAsta(e); continue; } S.L0[e] += (L - S.L0[e]) * (1 - 1 / u); N /= u; }
      S.u[e] = Math.min(1, u); S.N[e] = N;
      const vn = (v[ja] + w[ja + 1] * rz - w[ja + 2] * ry - v[ia] - w[ia + 1] * pz + w[ia + 2] * py) * ex + (v[ja + 1] + w[ja + 2] * rx - w[ja] * rz - v[ia + 1] - w[ia + 2] * px + w[ia] * pz) * ey + (v[ja + 2] + w[ja] * ry - w[ja + 1] * rx - v[ia + 2] - w[ia] * py + w[ia + 1] * px) * ez;
      N += S.c[e] * vn; const fx = N * ex, fy = N * ey, fz = N * ez;
      f[ia] += fx; f[ia + 1] += fy; f[ia + 2] += fz; f[ja] -= fx; f[ja + 1] -= fy; f[ja + 2] -= fz;
      tau[ia] += py * fz - pz * fy; tau[ia + 1] += pz * fx - px * fz; tau[ia + 2] += px * fy - py * fx; tau[ja] -= ry * fz - rz * fy; tau[ja + 1] -= rz * fx - rx * fz; tau[ja + 2] -= rx * fy - ry * fx;
    }
  }
  rompi(e, compressione) {
    const { B } = this; if (!B.vivo[e]) return; B.vivo[e] = 0; B.u[e] = 0; const i = B.i[e], j = B.j[e]; this.rotti[i]++; this.rotti[j]++; this.sveglia(i); this.sveglia(j); this.legati.delete(this.chiave(i, j));
    this.rotture = (this.rotture || 0) + 1;
    if (this.eventi.length < 600) { const a = e * 3, P = this.punto(i, B.p[a], B.p[a + 1], B.p[a + 2]); this.eventi.push(['r', P[0], P[1], P[2], B.b1[e] * B.b2[e], B.mat[e], compressione ? 1 : 0]); }
  }
  rompiAsta(e) {
    const { S } = this; if (!S.vivo[e]) return; S.vivo[e] = 0; S.u[e] = 0; this.rotti[S.i[e]]++; this.rotti[S.j[e]]++; this.rotture = (this.rotture || 0) + 1;
    if (this.eventi.length < 600) { const a = e * 3, P = this.punto(S.i[e], S.p[a], S.p[a + 1], S.p[a + 2]); this.eventi.push(['a', P[0], P[1], P[2], S.A[e], S.mat[e], S.cavo[e]]); }
  }
  punto(i, a, b, c) { const o = i * 9, { R, x } = this; return [x[i * 3] + R[o] * a + R[o + 1] * b + R[o + 2] * c, x[i * 3 + 1] + R[o + 3] * a + R[o + 4] * b + R[o + 5] * c, x[i * 3 + 2] + R[o + 6] * a + R[o + 7] * b + R[o + 8] * c]; }
  assi(i, o, z = 0) { // assi della scatola nel mondo, per colonne
    const { R, Rb } = this, a = i * 9; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[z + r * 3 + c] = R[a + r * 3] * Rb[a + c] + R[a + r * 3 + 1] * Rb[a + 3 + c] + R[a + r * 3 + 2] * Rb[a + 6 + c];
  }

  // ---------- contatti tra blocchi: ricerca ogni 8 passi, forze a ogni passo ----------
  cercaContatti() {
    const { usati, x, rag, fl, rotti, im, C } = this; C.n = 0;
    if (!this.sovra) { this.sovra = new Map(); const r = this.rotti.slice(); this.rotti.fill(1); this.misura = true; const y = x.slice(); x.set(this.x0); const q = this.R.slice(); for (let i = 0; i < this.N; i++) this.R.set([1, 0, 0, 0, 1, 0, 0, 0, 1], i * 9); this.cercaContatti(); x.set(y); this.R.set(q); this.misura = false; this.rotti.set(r); C.n = 0; }
    let L = this.lato; if (!L) { const o = [...rag.subarray(0, this.n)].sort((a, b) => a - b); L = this.lato = Math.max(4, 2 * o[Math.floor(o.length * .9)]); this.testa = new Int32Array(16384); this.succ = new Int32Array(this.N); this.grandi = []; for (let i = 0; i < this.n; i++) if (rag[i] * 2 > L * 1.001) this.grandi.push(i); this.Aa = F(9); this.Ab = F(9); }
    const { testa, succ } = this; testa.fill(-1); let mossi = 0; const lib = this.lib;
    for (let i = 0; i < usati; i++) {
      if (fl[i] & SPENTO) { lib[i] = 0; continue; } lib[i] = im[i] && (rotti[i] || !this.nleg[i]) ? 1 : 0; if (lib[i]) mossi++; if (rag[i] * 2 > L * 1.001) continue;
      const a = i * 3, k = this.cella(Math.floor(x[a] / L), Math.floor(x[a + 1] / L), Math.floor(x[a + 2] / L)); succ[i] = testa[k]; testa[k] = i;
    }
    if (!mossi) return; const X9 = this.X9 || (this.X9 = F(this.N * 9)); for (let i = 0; i < usati; i++) if (!(fl[i] & SPENTO)) this.assi(i, X9, i * 9);
    for (let i = 0; i < usati; i++) if (lib[i]) {
      const a = i * 3; if (rag[i] * 2 > L * 1.001) { for (let j = 0; j < usati; j++) if (j !== i && !(lib[j] && j < i)) this.coppia(i, j); continue; }
      const cx = Math.floor(x[a] / L), cy = Math.floor(x[a + 1] / L), cz = Math.floor(x[a + 2] / L);
      for (let X = -1; X < 2; X++) for (let Y = -1; Y < 2; Y++) for (let Z = -1; Z < 2; Z++) for (let j = testa[this.cella(cx + X, cy + Y, cz + Z)]; j >= 0; j = succ[j]) {
        if (j === i || lib[j] && j < i) continue; if (Math.floor(x[j * 3] / L) !== cx + X || Math.floor(x[j * 3 + 1] / L) !== cy + Y || Math.floor(x[j * 3 + 2] / L) !== cz + Z) continue; this.coppia(i, j);
      }
      for (const j of this.grandi) if (j !== i && !lib[j]) this.coppia(i, j);
    }
  }
  // Macerie ferme: diventano sostegni immobili, ed è qui che si risparmia il grosso del calcolo. Solo pezzi sciolti, fermi davvero
  // (meno di 1 cm in un secondo) e appoggiati. Un pezzo ancora legato resta calcolato: se è in bilico deve poter cadere.
  riposo() {
    const { usati, x, q, im, im0, quieto, fl, B, S, C } = this, dt = this.ogni * this.h, T = this.tocca || (this.tocca = new Map()); if (this.sisma || this.piena.attiva && this.piena.v > 0) { for (let i = 0; i < usati; i++) if (!im[i] && im0[i]) this.sveglia(i); return; }
    const xq = this.xq || (this.xq = x.slice()), qq = this.qq || (this.qq = q.slice());
    if ((this.giro = (this.giro || 0) + 1) % 6 === 0) for (const [i, L] of T) { // se si sposta un appoggio, chi ci sta sopra si risveglia
      if (im[i]) { T.delete(i); continue; } for (const [j, X, Y, Z] of L) if (fl[j] & SPENTO || Math.abs(x[j * 3] - X) + Math.abs(x[j * 3 + 1] - Y) + Math.abs(x[j * 3 + 2] - Z) > .03) { this.sveglia(i); break; } }
    let pronti = null; for (let i = 0; i < usati; i++) {
      if (!im[i] || fl[i] & SPENTO || !this.rotti[i] && this.nleg[i]) continue; const a = i * 3, b = i * 4;
      const d = Math.abs(x[a] - xq[a]) + Math.abs(x[a + 1] - xq[a + 1]) + Math.abs(x[a + 2] - xq[a + 2]) + 2 * (Math.abs(q[b] - qq[b]) + Math.abs(q[b + 1] - qq[b + 1]) + Math.abs(q[b + 2] - qq[b + 2]) + Math.abs(q[b + 3] - qq[b + 3]));
      if (d > .01) { quieto[i] = 0; for (let k = 0; k < 3; k++) xq[a + k] = x[a + k]; for (let k = 0; k < 4; k++) qq[b + k] = q[b + k]; continue; }
      quieto[i] += dt; if (quieto[i] < 1) continue; if (i < this.n && (this.legamiDi[i].some(e => B.vivo[e]) || this.asteDi[i].some(e => S.vivo[e]))) continue; (pronti = pronti || new Map()).set(i, []);
    }
    if (!pronti) return;
    for (let k = 0; k < C.n; k++) for (const [i, j] of [[C.a[k], C.b[k]], [C.b[k], C.a[k]]]) { const L = pronti.get(i); if (L && !L.some(p => p[0] === j)) L.push([j, x[j * 3], x[j * 3 + 1], x[j * 3 + 2]]); }
    for (const [i, L] of pronti) { im[i] = 0; this.v.fill(0, i * 3, i * 3 + 3); this.w.fill(0, i * 3, i * 3 + 3); T.set(i, L); }
  }
  sveglia(i) { if (!this.im[i] && this.im0[i]) { this.im[i] = this.im0[i]; this.quieto[i] = 0; } }
  cella(a, b, c) { return (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) & 16383; }
  coppia(i, j) {
    const { x, rag, half, X9, C, fl } = this, a = i * 3, b = j * 3, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], rr = rag[i] + rag[j];
    if (dx * dx + dy * dy + dz * dz > rr * rr || fl[j] & SPENTO) return;
    const p = i * 9, q = j * 9, h0 = half[a], h1 = half[a + 1], h2 = half[a + 2], g0 = half[b], g1 = half[b + 1], g2 = half[b + 2]; let mn = 1e9, asse = 0, segno = 1;
    // assi delle facce: separati su uno di questi, niente contatto
    for (let k = 0; k < 6; k++) {
      const c = k < 3 ? p + k : q + k - 3, ux = X9[c], uy = X9[c + 3], uz = X9[c + 6], d = dx * ux + dy * uy + dz * uz;
      const ra = k < 3 ? half[a + k] : h0 * Math.abs(X9[p] * ux + X9[p + 3] * uy + X9[p + 6] * uz) + h1 * Math.abs(X9[p + 1] * ux + X9[p + 4] * uy + X9[p + 7] * uz) + h2 * Math.abs(X9[p + 2] * ux + X9[p + 5] * uy + X9[p + 8] * uz);
      const rb = k > 2 ? half[b + k - 3] : g0 * Math.abs(X9[q] * ux + X9[q + 3] * uy + X9[q + 6] * uz) + g1 * Math.abs(X9[q + 1] * ux + X9[q + 4] * uy + X9[q + 7] * uz) + g2 * Math.abs(X9[q + 2] * ux + X9[q + 5] * uy + X9[q + 8] * uz);
      const pen = ra + rb - Math.abs(d); if (pen < -.05) { if (this.sovra && pen < -.3 && this.sovra.size) this.sovra.delete(this.chiave(i, j)); return; } if (pen < mn) { mn = pen; asse = c; segno = d > 0 ? -1 : 1; }
    }
    const chi = this.chiave(i, j); if (this.misura) { if (mn > .01) this.sovra.set(chi, mn); return; } // nel progetto i pezzi vicini si sovrappongono un poco: quella parte non spinge
    if (this.legati.has(chi)) return;
    const gia = this.sovra.get(chi) || 0; if (gia && mn < gia * .5) this.sovra.set(chi, mn); if (mn <= gia) return;
    const nx = X9[asse] * segno, ny = X9[asse + 3] * segno, nz = X9[asse + 6] * segno, prima = C.n; // da j verso i
    this.vertici(i, j, nx, ny, nz, 1, mn); this.vertici(j, i, -nx, -ny, -nz, -1, mn);
    if (C.n === prima && mn > 0) { // spigolo contro spigolo
      const t = rag[i] / rr, m = mn * .25; this.contatto(i, j, x[a] + dx * t - nx * m, x[a + 1] + dy * t - ny * m, x[a + 2] + dz * t - nz * m, x[a] + dx * t + nx * m, x[a + 1] + dy * t + ny * m, x[a + 2] + dz * t + nz * m, nx, ny, nz);
    }
    const cont = C.n - prima, ma = this.im[i], mb = this.im[j], I = this.iI, ja = !ma ? 0 : (I[i * 6] + I[i * 6 + 1] + I[i * 6 + 2]) / 3, jb = !mb ? 0 : (I[j * 6] + I[j * 6 + 1] + I[j * 6 + 2]) / 3, { la, lb } = C;
    for (let k = prima; k < C.n; k++) { // massa efficace nel punto, rotazione compresa
      const o = k * 3, sa = la[o] * nx + la[o + 1] * ny + la[o + 2] * nz, sb = lb[o] * nx + lb[o + 1] * ny + lb[o + 2] * nz;
      const mk = .5 / (ma + mb + ja * (la[o] ** 2 + la[o + 1] ** 2 + la[o + 2] ** 2 - sa * sa) + jb * (lb[o] ** 2 + lb[o + 1] ** 2 + lb[o + 2] ** 2 - sb * sb)); C.me[k] = mk; C.kk[k] = mk * .12 / (this.h * this.h); C.d0[k] = gia; C.q[k] = 1 / cont; this.locale(k, i, la); this.locale(k, j, lb);
    }
  }
  // vertici di i dentro j
  vertici(i, j, nx, ny, nz, verso, mn) {
    const { x, half, X9: A } = this, p = i * 9, q = j * 9, a = i * 3, b = j * 3, hx = half[a], hy = half[a + 1], hz = half[a + 2], T = .06, jx = half[b] + T, jy = half[b + 1] + T, jz = half[b + 2] + T;
    const ox = x[a] - x[b], oy = x[a + 1] - x[b + 1], oz = x[a + 2] - x[b + 2], nu = A[q] * nx + A[q + 3] * ny + A[q + 6] * nz, nv = A[q + 1] * nx + A[q + 4] * ny + A[q + 7] * nz, nw = A[q + 2] * nx + A[q + 5] * ny + A[q + 8] * nz;
    for (let k = 0; k < 8; k++) {
      const sx = k & 1 ? hx : -hx, sy = k & 2 ? hy : -hy, sz = k & 4 ? hz : -hz, ex = ox + A[p] * sx + A[p + 1] * sy + A[p + 2] * sz, ey = oy + A[p + 3] * sx + A[p + 4] * sy + A[p + 5] * sz, ez = oz + A[p + 6] * sx + A[p + 7] * sy + A[p + 8] * sz;
      const u = A[q] * ex + A[q + 3] * ey + A[q + 6] * ez; if (u > jx || u < -jx) continue; const v = A[q + 1] * ex + A[q + 4] * ey + A[q + 7] * ez; if (v > jy || v < -jy) continue; const w = A[q + 2] * ex + A[q + 5] * ey + A[q + 8] * ez; if (w > jz || w < -jz) continue;
      // profondità lungo la normale: distanza dalla faccia di j da cui si esce
      let d = mn + .1; const f = (h, n, s) => { const m = Math.abs(n); if (m > .05) d = Math.min(d, (h - T - (n > 0 ? s : -s)) / m); }; f(jx, nu, u); f(jy, nv, v); f(jz, nw, w);
      const X = x[b] + ex, Y = x[b + 1] + ey, Z = x[b + 2] + ez;
      if (verso > 0) this.contatto(i, j, X, Y, Z, X + nx * d, Y + ny * d, Z + nz * d, nx, ny, nz); else this.contatto(j, i, X + nx * d, Y + ny * d, Z + nz * d, X, Y, Z, -nx, -ny, -nz);
    }
  }
  contatto(i, j, ax, ay, az, bx, by, bz, nx, ny, nz) { // A = punto di i, B = punto di j; compenetrazione = (B-A)·n. I bracci diventano locali in `locale`
    const { C, x } = this; if (C.n >= C.max) return; const k = C.n++, a = k * 3, p = i * 3, q = j * 3; C.a[k] = i; C.b[k] = j; C.nn[a] = nx; C.nn[a + 1] = ny; C.nn[a + 2] = nz;
    C.la[a] = ax - x[p]; C.la[a + 1] = ay - x[p + 1]; C.la[a + 2] = az - x[p + 2]; C.lb[a] = bx - x[q]; C.lb[a + 1] = by - x[q + 1]; C.lb[a + 2] = bz - x[q + 2];
  }
  locale(k, i, l) { const { R } = this, c = i * 9, a = k * 3, u = l[a], v = l[a + 1], w = l[a + 2]; l[a] = R[c] * u + R[c + 3] * v + R[c + 6] * w; l[a + 1] = R[c + 1] * u + R[c + 4] * v + R[c + 7] * w; l[a + 2] = R[c + 2] * u + R[c + 5] * v + R[c + 8] * w; }
  contatti() {
    const { C, x, v, w, R, f, tau, im, mu, cap, h, fl, mass } = this;
    for (let k = 0; k < C.n; k++) {
      const i = C.a[k], j = C.b[k], a = k * 3, ia = i * 3, ja = j * 3, io = i * 9, jo = j * 9, l0 = C.la[a], l1 = C.la[a + 1], l2 = C.la[a + 2], g0 = C.lb[a], g1 = C.lb[a + 1], g2 = C.lb[a + 2], nx = C.nn[a], ny = C.nn[a + 1], nz = C.nn[a + 2];
      const px = R[io] * l0 + R[io + 1] * l1 + R[io + 2] * l2, py = R[io + 3] * l0 + R[io + 4] * l1 + R[io + 5] * l2, pz = R[io + 6] * l0 + R[io + 7] * l1 + R[io + 8] * l2, rx = R[jo] * g0 + R[jo + 1] * g1 + R[jo + 2] * g2, ry = R[jo + 3] * g0 + R[jo + 4] * g1 + R[jo + 5] * g2, rz = R[jo + 6] * g0 + R[jo + 7] * g1 + R[jo + 8] * g2;
      let d = (x[ja] + rx - x[ia] - px) * nx + (x[ja + 1] + ry - x[ia + 1] - py) * ny + (x[ja + 2] + rz - x[ia + 2] - pz) * nz - C.d0[k]; if (d <= 0) continue;
      const vx = v[ia] + w[ia + 1] * pz - w[ia + 2] * py - v[ja] - w[ja + 1] * rz + w[ja + 2] * ry, vy = v[ia + 1] + w[ia + 2] * px - w[ia] * pz - v[ja + 1] - w[ja + 2] * rx + w[ja] * rz, vz = v[ia + 2] + w[ia] * py - w[ia + 1] * px - v[ja + 2] - w[ja] * ry + w[ja + 1] * rx;
      const vn = vx * nx + vy * ny + vz * nz, me = C.me[k], K = C.kk[k]; if (vn > 1.2) continue; if (vn < -2) { if (!im[i]) this.desti.push(i); if (!im[j]) this.desti.push(j); } // si esce piano dalle compenetrazioni
      // urto anelastico: la spinta ferma i pezzi e li separa piano, senza aggiungere energia
      let N = Math.min(K * d - vn * 1.1 * Math.sqrt(K * me), me * (Math.min(.8, 4 * d) - vn) / h); if (N <= 0) continue; if (!im[i] && N > 30 * mass[i]) this.desti.push(i); if (!im[j] && N > 30 * mass[j]) this.desti.push(j); // un pezzo fermo non regge più di tre volte il suo peso senza essere ricalcolato
      const Fc = Math.min(cap[i], cap[j]) * C.q[k];
      if (N > Fc) { const cede = cap[i] < cap[j] ? i : j; if (this.schiaccia(cede, nx, ny, nz, Math.min((N - Fc) / K, Math.max(0, -vn) * h * 1.5 + 1e-4), k, cede === i)) N = Fc; }
      if (fl[j] & VICINO || fl[i] & VICINO) this.dannoV[fl[j] & VICINO ? j : i] += N * Math.max(0, -vn) * h;
      const tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz, vt = Math.sqrt(tx * tx + ty * ty + tz * tz), ft = Math.min(Math.min(mu[i], mu[j]) * N, vt * me * .25 / h) / (vt || 1);
      const fx = N * nx - ft * tx, fy = N * ny - ft * ty, fz = N * nz - ft * tz;
      f[ia] += fx; f[ia + 1] += fy; f[ia + 2] += fz; f[ja] -= fx; f[ja + 1] -= fy; f[ja + 2] -= fz;
      tau[ia] += py * fz - pz * fy; tau[ia + 1] += pz * fx - px * fz; tau[ia + 2] += px * fy - py * fx; tau[ja] -= ry * fz - rz * fy; tau[ja + 1] -= rz * fx - rx * fz; tau[ja + 2] -= rx * fy - ry * fx;
      if (vn < -4 && N * -vn > 2e7) this.urto(x[ia] + px, x[ia + 1] + py, x[ia + 2] + pz, N * -vn * h, i);
    }
  }
  urto(x, y, z, E, i) { this.acc = (this.acc || 0) + E; if (this.acc > 3e6 && this.eventi.length < 600) { this.eventi.push(['u', x, y, z, this.acc, this.mat[i], 0]); this.acc = 0; } }
  // Un blocco cavo cede lungo l'asse più vicino alla spinta: i piani si impilano. Falso se è già compatto.
  schiaccia(i, nx, ny, nz, d, k, lato) {
    const { half, half0, minS } = this, A = this.At || (this.At = F(9)); this.assi(i, A); let c = 0, best = 0;
    for (let e = 0; e < 3; e++) { const p = Math.abs(A[e] * nx + A[e + 3] * ny + A[e + 6] * nz); if (p > best) { best = p; c = e; } }
    const o = i * 3 + c, min = half0[o] * minS[o]; if (half[o] <= min) return false;
    const y = Math.min(d, half[o] - min); half[o] -= y;
    if (k >= 0) { const l = lato ? this.C.la : this.C.lb, s = lato ? 1 : -1, a = k * 3, R = this.R, b = i * 9, gx = nx * y * s, gy = ny * y * s, gz = nz * y * s; l[a] += R[b] * gx + R[b + 3] * gy + R[b + 6] * gz; l[a + 1] += R[b + 1] * gx + R[b + 4] * gy + R[b + 7] * gz; l[a + 2] += R[b + 2] * gx + R[b + 5] * gy + R[b + 8] * gz; }
    this.rag[i] = Math.hypot(half[i * 3], half[i * 3 + 1], half[i * 3 + 2]);
    if (half[o] < half0[o] * .82 && i < this.n) for (const e of this.legamiDi[i]) if (this.B.vivo[e]) { const N = this.B.n, r = this.Rb, b = i * 9 + c; if (Math.abs(N[e * 3] * r[b] + N[e * 3 + 1] * r[b + 3] + N[e * 3 + 2] * r[b + 6]) > .7) this.rompi(e, 1); }
    this.polv = (this.polv || 0) + y * 8 * half[i * 3] * half[i * 3 + 1] * half[i * 3 + 2] / half[o];
    if (this.polv > 60 && this.eventi.length < 600) { this.eventi.push(['s', this.x[i * 3], this.x[i * 3 + 1], this.x[i * 3 + 2], this.polv, this.mat[i], 0]); this.polv = 0; }
    return true;
  }
  suolo() {
    const { usati, x, v, w, half, rag, im, mass, f, tau, h, fl, cap, mu, terreno, rotti } = this, A = this.Ag || (this.Ag = F(9)), K0 = .09 / (h * h), piatto = this.d.piano;
    for (let i = 0; i < usati; i++) {
      if (!im[i] || !rotti[i] && this.nleg[i] || fl[i] & SPENTO) continue; const a = i * 3; if (piatto !== undefined ? x[a + 1] - rag[i] > piatto : x[a + 1] - rag[i] > (this.d.quotaMax ?? 400)) continue;
      const M = mass[i], K = M * K0 * .5; if (fl[i] & SFERA) { const g = terreno(x[a], x[a + 2]), d = g + half[a] - x[a + 1]; if (d > 0) { const N = Math.max(0, K * d - v[a + 1] * .6 * M / h * .3); f[a + 1] += N; const c = Math.min(.05 * N, M * .1 / h); f[a] -= c * v[a] / (Math.abs(v[a]) + 1); f[a + 2] -= c * v[a + 2] / (Math.abs(v[a + 2]) + 1); if (v[a + 1] < -4) this.urto(x[a], g, x[a + 2], N * -v[a + 1] * h, i); } continue; }
      this.assi(i, A); const hx = half[a], hy = half[a + 1], hz = half[a + 2], jm = (this.iI[i * 6] + this.iI[i * 6 + 1] + this.iI[i * 6 + 2]) / 3;
      for (let k = 0; k < 8; k++) {
        const sx = k & 1 ? hx : -hx, sy = k & 2 ? hy : -hy, sz = k & 4 ? hz : -hz, py = A[3] * sx + A[4] * sy + A[5] * sz; const px = A[0] * sx + A[1] * sy + A[2] * sz, pz = A[6] * sx + A[7] * sy + A[8] * sz;
        const d = terreno(x[a] + px, x[a + 2] + pz) - x[a + 1] - py; if (d <= 0) continue;
        const vx = v[a] + w[a + 1] * pz - w[a + 2] * py, vy = v[a + 1] + w[a + 2] * px - w[a] * pz, vz = v[a + 2] + w[a] * py - w[a + 1] * px; if (vy > 1.5) continue;
        const me = 1 / (im[i] + jm * (px * px + pz * pz)), K = me * K0; let N = Math.max(0, Math.min(K * d - vy * 1.1 * Math.sqrt(K * me), me * (Math.min(1, 4 * d) - vy) / h)); const Fc = cap[i] * .25;
        if (N > Fc && this.schiaccia(i, 0, 1, 0, Math.min((N - Fc) / K, Math.max(0, -vy) * h * 1.5 + 1e-4), -1)) N = Fc;
        const vt = Math.sqrt(vx * vx + vz * vz), ft = Math.min(mu[i] * N, vt * me * .25 / h) / (vt || 1), fx = -ft * vx, fz = -ft * vz;
        f[a] += fx; f[a + 1] += N; f[a + 2] += fz; tau[a] += py * fz - pz * N; tau[a + 1] += pz * fx - px * fz; tau[a + 2] += px * N - py * fx;
        if (vy < -4 && N * -vy > 2e7) this.urto(x[a] + px, x[a + 1] + py, x[a + 2] + pz, N * -vy * h, i);
      }
    }
  }

  // ---------- azioni esterne ----------
  ambiente() {
    const { usati, x, v, w, f, tau, half, im, fl, mass, esp, acqua, h, t } = this, V = this.vento, P = this.piena;
    if (this.sisma) { // moto del suolo: rumore a più frequenze con inviluppo, nel riferimento del terreno
      const s = this.sisma, e = Math.min(1, s.t / 2) * Math.min(1, Math.max(0, (s.durata - s.t) / 4)); s.t += h; let a = 0, b = 0, c = 0;
      for (const o of s.onde) { a += o.a * Math.sin(o.w * s.t + o.f); b += o.a * Math.sin(o.w * 1.13 * s.t + o.g); c += o.a * Math.sin(o.w * 1.7 * s.t + o.f * 2); }
      this.ag[0] = a * s.pga * e; this.ag[2] = b * s.pga * e; this.ag[1] = c * s.pga * e * .5; if (s.t > s.durata) { this.sisma = null; this.ag[0] = this.ag[1] = this.ag[2] = 0; }
    }
    if (this.cariche.length) this.cariche = this.cariche.filter(c => { if (c.t > t) return true; if (c.i != null) this.mina(c.i, c.W); else if (c.e != null) this.minaAsta(c.e, c.W); else this.esplodi(c.p, c.W, c); return false; });
    if (V.v > 0) {
      V.ora = Math.min(1, (V.ora || 0) + h / 4); const r = 1 + .18 * Math.sin(t * 1.7) + .12 * Math.sin(t * 3.9 + 1), u0 = V.v * V.ora * r, [dx, , dz] = V.dir;
      for (let i = 0; i < usati; i++) {
        if (!im[i]) continue; const a = i * 3, lib = this.rotti[i] > 0 && !this.nleg[i], E = lib ? 1 : Math.abs(dx) * esp[a] + Math.abs(dz) * esp[a + 2]; if (E <= 0) continue;
        const ux = u0 * dx - v[a], uz = u0 * dz - v[a + 2], uu = Math.sqrt(ux * ux + uz * uz), A = 4 * half[a + 1] * (Math.abs(dx) * half[a + 2] + Math.abs(dz) * half[a]) * E, q = .5 * 1.225 * 1.3 * A * uu; f[a] += q * ux; f[a + 2] += q * uz;
        if (fl[i] & IMPALCATO && this.d.flutter) { // forze autoeccitate sull'impalcato (derivate di Scanlan): oltre la velocità critica la torsione si alimenta
          const g = this.d.flutter, B = 2 * half[a + 2], L = 2 * half[a], ecc = Math.max(-1, Math.min(2.2, u0 / g.vcrit - 1)); tau[a] += .5 * 1.225 * u0 * B * B * B * L * g.A2 * ecc * w[a]; f[a + 1] -= .5 * 1.225 * u0 * B * L * g.H1 * v[a + 1];
        }
      }
      // distacco dei vortici: spinta alternata di traverso, St = 0,12
      const D = this.d.largo || 40, y = Math.sin(6.283 * (V.fase = (V.fase || 0) + .12 * u0 / D * h)) * .5 * 1.225 * u0 * u0 * .25;
      if (this.d.vortici !== false) for (let i = 0; i < this.n; i++) if (im[i] && !this.rotti[i]) { const a = i * 3, A = 4 * half[a + 1] * (Math.abs(dz) * half[a + 2] + Math.abs(dx) * half[a]) * (Math.abs(dz) * esp[a] + Math.abs(dx) * esp[a + 2]); f[a] += y * A * dz; f[a + 2] += y * A * dx; }
    }
    const liv = Math.max(acqua, P.v > 0 ? P.quota : -1e9);
    if (liv > -1e8) for (let i = 0; i < usati; i++) {
      if (!im[i]) continue; const a = i * 3, im2 = liv - (x[a + 1] - half[a + 1]); if (im2 <= 0) continue; const fr = Math.min(1, im2 / (2 * half[a + 1])), vol = mass[i] / 2300;
      if (this.rotti[i]) f[a + 1] += 1000 * G * Math.max(vol, fl[i] & AUTO ? 1.1 : 0) * fr;
      const cor = P.v > 0 && P.attiva ? P.v * Math.min(1, (t - P.t0) / 3) : 0, ux = cor * P.dir[0] - v[a], uy = -v[a + 1], uz = cor * P.dir[2] - v[a + 2], uu = Math.sqrt(ux * ux + uy * uy + uz * uz), A = 4 * half[a + 1] * Math.max(half[a], half[a + 2]) * fr, c = Math.min(500 * 1.4 * A * uu, mass[i] * .05 / h);
      f[a] += c * ux; f[a + 1] += c * uy; f[a + 2] += c * uz;
      if (v[a + 1] < -5 && fr < .6 && fr > .02 && !(this.passi % 24)) this.eventi.push(['w', x[a], liv, x[a + 2], -v[a + 1] * half[a] * half[a + 2] * 4, 0, 0]);
    }
    if (P.attiva && P.v > 0 && P.letto && this.passi % 48 === 0) this.scava(48 * h);
    if (this.incendi.length && this.passi % 96 === 0) this.scalda(96 * h);
  }
  // Scalzamento: la corrente scava il letto attorno alle pile (profondità con la formula HEC-18) e, superata la fondazione, la pila cede verso il basso.
  scava(dt) {
    const P = this.piena, { x, half, fl, n } = this, L = P.letto, H = Math.max(2, P.quota - L.fondo), Fr = P.v / Math.sqrt(G * H);
    if (!P.pile) { P.pile = []; for (let i = 0; i < n; i++) if (fl[i] & 1 && !(fl[i] & 8) && Math.abs(x[i * 3]) < L.larghezza * .35 && x[i * 3 + 1] - half[i * 3 + 1] < P.quota) P.pile.push({ i, s: 0, a: 2 * half[i * 3] }); }
    for (const p of P.pile) { const ys = 2 * (H / p.a) ** .35 * Fr ** .43, u = Math.min(1, Math.max(0, (ys - (L.fondazione || 2)) / .6)) * Math.min(1, (this.t - P.t0) / 8), d = Math.min(u * p.a * .45 - p.s, .4 * dt); if (d > 0) { p.s += d; x[p.i * 3 + 1] -= d; } }
  }
  terremoto(pga, durata = 14, periodo = .6, seme = 1) {
    const onde = []; let r = seme * 9301 + 7, c = () => (r = (r * 16807) % 2147483647) / 2147483647, S = 0;
    for (let k = 0; k < 14; k++) { const T = periodo * 2 ** ((k / 13 - .5) * 3.2), a = Math.exp(-((Math.log2(T / periodo)) ** 2) / .9); onde.push({ w: 6.2832 / T, a, f: c() * 6.28, g: c() * 6.28 }); S += a * a; }
    onde.forEach(o => { o.a *= .8 / Math.sqrt(S / 2) / 1.6; }); this.sisma = { pga: pga * G, durata, t: 0, onde }; this.sveglio = true;
  }
  // Carica di W kg di TNT equivalente nel punto p. `taglio` > 1: carica sagomata a contatto, più efficace sulla sezione vicina.
  esplodi(p, W, { taglio = 1, muto = false } = {}) {
    this.sveglio = true; const { B, S, m, s, x, v, w, half, im, fl, esp, usati, n } = this, c = Math.cbrt(W), Rmax = 14 * c;
    if (!muto) this.eventi.push(['b', p[0], p[1], p[2], W, 0, taglio]);
    const rm = ordine.map(M => M.zr * c * taglio);
    for (let e = 0; e < m; e++) if (B.vivo[e]) { // quota di sezione dentro il raggio di rottura
      const a = e * 3, P = this.punto(B.i[e], B.p[a], B.p[a + 1], B.p[a + 2]), dx = p[0] - P[0], dy = p[1] - P[1], dz = p[2] - P[2], r = rm[B.mat[e]], b1 = B.b1[e], b2 = B.b2[e]; if (dx * dx + dy * dy + dz * dz > (r + b1 + b2 + B.L[e]) ** 2) continue;
      const nx = B.n[a], ny = B.n[a + 1], nz = B.n[a + 2], tx = B.t[a], ty = B.t[a + 1], tz = B.t[a + 2], dn = Math.abs(dx * nx + dy * ny + dz * nz) - (B.L[e] > 2 * Math.max(b1, b2) ? B.L[e] * .5 : Math.min(B.L[e] * .5, r * .8)); if (dn >= r) continue; // il blocco stesso porta il danno fino al giunto
      const rr = Math.sqrt(r * r - Math.max(0, dn) ** 2), q1 = dx * tx + dy * ty + dz * tz, q2 = dx * (ny * tz - nz * ty) + dy * (nz * tx - nx * tz) + dz * (nx * ty - ny * tx), l1 = Math.max(0, Math.min(b1 / 2, q1 + rr) - Math.max(-b1 / 2, q1 - rr)), l2 = Math.max(0, Math.min(b2 / 2, q2 + rr) - Math.max(-b2 / 2, q2 - rr));
      const fr = l1 * l2 / (b1 * b2) * .9; B.dan[e] -= fr; if (B.dan[e] < .12) this.rompi(e, 0);
    }
    for (let e = 0; e < s; e++) if (S.vivo[e]) {
      const a = e * 3, P = this.punto(S.i[e], S.p[a], S.p[a + 1], S.p[a + 2]), Q = this.punto(S.j[e], S.r[a], S.r[a + 1], S.r[a + 2]), ex = Q[0] - P[0], ey = Q[1] - P[1], ez = Q[2] - P[2], t = Math.max(0, Math.min(1, ((p[0] - P[0]) * ex + (p[1] - P[1]) * ey + (p[2] - P[2]) * ez) / (ex * ex + ey * ey + ez * ez))), d = Math.hypot(P[0] + ex * t - p[0], P[1] + ey * t - p[1], P[2] + ez * t - p[2]), r = rm[S.mat[e]] * (S.cavo[e] ? 2.2 : 1.4);
      if (d < r) { S.dan[e] -= 1.3 * (1 - d / r) + .3; if (S.dan[e] < .1) this.rompiAsta(e); }
    }
    const A = F(9); for (let i = 0; i < n; i++) if (this.im0[i] && !(fl[i] & SPENTO)) { // la parte di blocco dentro il raggio di rottura va in frantumi
      const a = i * 3, r = rm[this.mat[i]] * .9, dx = p[0] - x[a], dy = p[1] - x[a + 1], dz = p[2] - x[a + 2]; if (dx * dx + dy * dy + dz * dz > (r + this.rag[i]) ** 2) continue; this.assi(i, A); let q = 1, d2 = 0; const lungo = Math.max(half[a], half[a + 1], half[a + 2]), snello = lungo > 3 * Math.min(half[a], half[a + 1], half[a + 2]) && lungo < 12;
      for (let c = 0; c < 3; c++) { const s = dx * A[c] + dy * A[c + 3] + dz * A[c + 6], g = half[a + c]; const l = Math.max(0, Math.min(g, s + r) - Math.max(-g, s - r)) / (2 * g); q *= snello && g === lungo && l > .12 ? Math.max(l, .7) : l; d2 += Math.max(0, Math.abs(s) - g) ** 2; }
      if (d2 > r * r) continue; this.integ[i] -= q; if (this.integ[i] < .5) this.frantuma(i);
    }
    for (let i = 0; i < usati; i++) if (this.im0[i] && !(fl[i] & SPENTO)) {
      const a = i * 3, dx = x[a] - p[0], dy = x[a + 1] - p[1], dz = x[a + 2] - p[2], d = Math.hypot(dx, dy, dz) || .1; if (d > Rmax) continue; this.sveglia(i);
      const hm = Math.min(half[a], half[a + 1], half[a + 2]), R = Math.max(d - hm, .35 * c + .3), Z = R / c, A = 4 * (half[a] * half[a + 1] + half[a + 1] * half[a + 2] + half[a] * half[a + 2]) / 3, esposto = i >= n ? 1 : Math.min(1, .25 + esp[a] + esp[a + 1] + esp[a + 2]), Aeff = Math.min(A, 12 * R * R), J = 2.2 * impulsoSpecifico(Z, W) * Aeff * esposto, dv = Math.min(60, J * im[i]);
      v[a] += dx / d * dv; v[a + 1] += dy / d * dv; v[a + 2] += dz / d * dv; if (this.rotti[i]) { w[a] += (dz - dy) / d * dv * .05; w[a + 2] += (dy - dx) / d * dv * .05; }
    }
  }
  // Carica da demolizione posata su un elemento. Acciaio: carica da taglio, circa 260 kg per metro quadrato di sezione (regola P = 3/8 A).
  // Cemento e pietra: carica nei fori, circa 1,2 e 0,8 kg per metro cubo, su una fetta spessa un metro.
  bisogno(i) {
    const { B } = this, l = this.half0, o = i * 3, a = l[o] >= l[o + 1] && l[o] >= l[o + 2] ? 0 : l[o + 1] >= l[o + 2] ? 1 : 2, r = this.Rb, k = i * 9, c = this.fl[i] & VUOTO ? [0, 1, 0] : [r[k + a], r[k + 3 + a], r[k + 6 + a]]; let su = 0, giu = 0, tutto = 0;
    for (const e of this.legamiDi[i]) { const n = B.n, d = (n[e * 3] * c[0] + n[e * 3 + 1] * c[1] + n[e * 3 + 2] * c[2]) * (B.i[e] === i ? 1 : -1), W = B.res[e * 5] * (KG[nomi[B.mat[e]]] || 260); tutto = Math.max(tutto, W); if (d > .7) su += W; else if (d < -.7) giu += W; }
    return Math.max(1, su, giu) === 1 ? Math.max(1, tutto) : Math.max(1, su, giu);
  }
  bisognoAsta(e) { return Math.max(1, this.S.A[e] * 260); }
  mina(i, W) {
    if (this.fl[i] & (SPENTO | FISSO)) return; this.sveglio = true; const o = i * 3, q = W / this.bisogno(i); this.eventi.push(['b', this.x[o], this.x[o + 1], this.x[o + 2], Math.min(W, 60), 1, 1]); this.integ[i] -= q;
    if (this.integ[i] < .1) this.frantuma(i); else { for (const e of this.legamiDi[i]) this.B.dan[e] = Math.min(this.B.dan[e], Math.max(.05, this.integ[i])); this.cap[i] *= Math.max(.05, this.integ[i]); }
    for (let j = 0; j < this.usati; j++) if (!this.im[j]) { const a = j * 3; if (Math.hypot(this.x[a] - this.x[o], this.x[a + 1] - this.x[o + 1], this.x[a + 2] - this.x[o + 2]) < 40) this.sveglia(j); }
  }
  minaAsta(e, W) { const { S } = this; if (!S.vivo[e]) return; this.sveglio = true; const a = e * 3, P = this.punto(S.i[e], S.p[a], S.p[a + 1], S.p[a + 2]); this.eventi.push(['b', ...P, Math.min(W, 30), 1, 1]); S.dan[e] -= W / this.bisognoAsta(e); if (S.dan[e] < .1) this.rompiAsta(e); }
  frantuma(i) { // il blocco sparisce dal calcolo e resta come detriti
    const a = i * 3, h = this.half; if (this.eventi.length < 900) this.eventi.push(['d', this.x[a], this.x[a + 1], this.x[a + 2], i, this.mat[i], h[a] * h[a + 1] * h[a + 2] * 8]);
    for (const e of this.legamiDi[i]) this.rompi(e, 0); for (const e of this.asteDi[i]) this.rompiAsta(e); this.fl[i] |= SPENTO; this.im[i] = this.im0[i] = 0; this.v.fill(0, a, a + 3); this.w.fill(0, a, a + 3); if (this.d.blocchi[i]?.peso !== 0) this.persa = (this.persa || 0) + this.mass[i] * this.x0[a + 1]; if (this.fl[i] & VUOTO) 0;
  }
  incendia(p, raggio) { this.incendi.push({ p, raggio, t: 0 }); this.sveglio = true; }
  scalda(dt) { // curva ISO 834, tempo accelerato 120 volte; il calore sale ai piani sopra
    const { B, S, x, temp, n } = this;
    for (const f of this.incendi) {
      f.t += dt * 120; f.raggio = Math.min(f.raggio + dt * .5, f.max || 45); const T = 20 + 345 * Math.log10(8 * f.t / 60 + 1);
      for (let i = 0; i < n; i++) { const a = i * 3, dy = x[a + 1] - f.p[1], d = Math.hypot(x[a] - f.p[0], dy * (dy > 0 ? .7 : 1.6), x[a + 2] - f.p[2]); if (d < f.raggio) { const tip = ordine[this.mat[i]].fuoco, lento = tip === 'acciaio' ? 1500 : 5200; temp[i] += (T - temp[i]) * (1 - Math.exp(-dt * 120 / lento)); } }
    }
    for (let e = 0; e < this.m; e++) { const T = Math.max(temp[B.i[e]], temp[B.j[e]]); if (T > 100 && B.vivo[e]) { const r = resistenzaACaldo(ordine[B.mat[e]].fuoco, T); if (r < B.dan[e]) { B.dan[e] = r; if (r < .03) this.rompi(e, 1); } } }
    for (let e = 0; e < this.s; e++) { const T = Math.max(temp[S.i[e]], temp[S.j[e]]); if (T > 100 && S.vivo[e]) { const r = resistenzaACaldo(ordine[S.mat[e]].fuoco, T); if (r < S.dan[e]) { S.dan[e] = r; if (r < .03) this.rompiAsta(e); } } }
  }

  // ---------- misure ----------
  crollo() { // energia potenziale perduta, sul totale che si può perdere
    let p = 0, tot = 0, top = -1e9; const { x, x0, mass, im0, n, half } = this;
    for (let i = 0; i < n; i++) if (im0[i] && this.d.blocchi[i].peso !== 0) { const a = i * 3, g = this.d.fondo ? this.d.fondo(x0[a], x0[a + 2]) : 0; p += mass[i] * Math.max(0, x0[a + 1] - x[a + 1]); tot += mass[i] * Math.max(0, x0[a + 1] - g); top = Math.max(top, x[a + 1] + half[a + 1]); }
    p += this.persa || 0; tot += this.persa || 0; return { quota: p / tot, energia: p * G, cima: top };
  }
  agitazione() { let k = 0, M = 0; for (let i = 0; i < this.n; i++) if (this.im[i]) { const a = i * 3; k += this.mass[i] * (this.v[a] ** 2 + this.v[a + 1] ** 2 + this.v[a + 2] ** 2); M += this.mass[i]; } return Math.sqrt(k / M); }
  // Sforzo per blocco, per la vista a colori.
  sforzi() { const s = this.sforzo, { B, S } = this; s.fill(0); for (let e = 0; e < this.m; e++) if (B.vivo[e]) { const u = B.u[e]; if (u > s[B.i[e]]) s[B.i[e]] = u; if (u > s[B.j[e]]) s[B.j[e]] = u; } for (let e = 0; e < this.s; e++) if (S.vivo[e]) { const u = S.u[e]; if (u > s[S.i[e]]) s[S.i[e]] = u; if (u > s[S.j[e]]) s[S.j[e]] = u; } return s; }
}

export function matrice(q, b, R, o) {
  const x = q[b], y = q[b + 1], z = q[b + 2], w = q[b + 3];
  R[o] = 1 - 2 * (y * y + z * z); R[o + 1] = 2 * (x * y - w * z); R[o + 2] = 2 * (x * z + w * y); R[o + 3] = 2 * (x * y + w * z); R[o + 4] = 1 - 2 * (x * x + z * z); R[o + 5] = 2 * (y * z - w * x); R[o + 6] = 2 * (x * z - w * y); R[o + 7] = 2 * (y * z + w * x); R[o + 8] = 1 - 2 * (x * x + y * y);
}
