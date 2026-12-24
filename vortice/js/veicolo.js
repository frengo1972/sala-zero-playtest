// Fuoristrada a sei gradi di libertà: quattro ruote con molla, ammortizzatore e attrito, più la spinta del vento.
import { G, RHO } from './tornado.js';
import { quota, strada } from './mondo.js';
import { RUOTE } from './modelli.js';
const cro = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], cl = (x, a, b) => Math.min(b, Math.max(a, x)), CG = [.06, .74, 0], M = 3100, I = [1500, 5600, 5100], K = 62000, C = 7200, FERMO = M * G / 4 / K;
export class Veicolo {
  constructor() { this.ruote = [[RUOTE.av, -1], [RUOTE.av, 1], [RUOTE.di, -1], [RUOTE.di, 1]].map(([x, s]) => ({ l: [x, RUOTE.r, s * RUOTE.z], c: FERMO, gira: 0 })); this.reset(0, 0, 0); }
  reset(x, z, a) { this.p = [x, quota(x, z) + CG[1], z]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.q = [0, Math.sin(-a / 2), 0, Math.cos(a / 2)]; this.gas = 0; this.freno = 0; this.sterzo = 0; this.st = 0; this.urto = 0; this.vento = [0, 0, 0, 0]; this.ariaV = 0; this.slitta = 0; this.capov = 0; this.fondo = 'asfalto'; this.mat(); }
  mat() { const [x, y, z, w] = this.q; this.R = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]; }
  ruota(a) { const R = this.R; return [R[0] * a[0] + R[3] * a[1] + R[6] * a[2], R[1] * a[0] + R[4] * a[1] + R[7] * a[2], R[2] * a[0] + R[5] * a[1] + R[8] * a[2]]; }
  verso(a) { const R = this.R; return [R[0] * a[0] + R[1] * a[1] + R[2] * a[2], R[3] * a[0] + R[4] * a[1] + R[5] * a[2], R[6] * a[0] + R[7] * a[1] + R[8] * a[2]]; }
  punto(a) { const r = this.ruota([a[0] - CG[0], a[1] - CG[1], a[2] - CG[2]]); return [this.p[0] + r[0], this.p[1] + r[1], this.p[2] + r[2]]; }
  // righe della matrice per il disegno a istanze
  righe(L = [0, 0, 0], g = 0, st = 0) { const o = this.punto(L), R = this.R, X = [R[0], R[1], R[2]], Y = [R[3], R[4], R[5]], Z = [R[6], R[7], R[8]], c = Math.cos(st), s = Math.sin(st), f = [0, 1, 2].map(i => X[i] * c + Z[i] * s), d = [0, 1, 2].map(i => Z[i] * c - X[i] * s), cg = Math.cos(g), sg = Math.sin(g), a = [0, 1, 2].map(i => f[i] * cg - Y[i] * sg), b = [0, 1, 2].map(i => Y[i] * cg + f[i] * sg); return [a[0], b[0], d[0], o[0], a[1], b[1], d[1], o[1], a[2], b[2], d[2], o[2]]; }
  get rotta() { return Math.atan2(this.R[2], this.R[0]); }
  get velocita() { return this.v[0] * this.R[0] + this.v[1] * this.R[1] + this.v[2] * this.R[2]; }
  passo(dt, T, t, solidi, bagnato) {
    const n = Math.max(1, Math.ceil(dt / .006)), h = dt / n; T.raffica(this.p[0], 1.6, this.p[2], t, this.vento); const vn = this.vento, s0 = strada(this.p[0], this.p[2]), su = s0.d < 4.4; this.fondo = su ? s0.asfalto ? 'asfalto' : 'sterrato' : 'campo';
    const mu = (this.fondo === 'asfalto' ? .92 : this.fondo === 'sterrato' ? .68 : .55) * (1 - .25 * bagnato), res = this.fondo === 'campo' ? .075 : .018, vel = this.velocita; this.slitta = 0;
    for (let k = 0; k < n; k++) {
      const lim = .60 / (1 + Math.abs(vel) * .055); this.st += cl(this.sterzo * lim - this.st, -h * 1.7, h * 1.7); const F = [0, -M * G, 0], Q = [0, 0, 0], agg = (f, r) => { const m = cro(r, f); for (let i = 0; i < 3; i++) { F[i] += f[i]; Q[i] += m[i]; } }; let terra = 0;
      const va = this.velocita, spinta = this.gas >= 0 ? this.gas * Math.min(14500, 215000 / Math.max(4, Math.abs(va))) : this.gas * (va > 1 ? 0 : 7000 * cl(1 + va / 7, 0, 1)), fr = Math.max(this.freno, this.gas < 0 && va > 1 ? -this.gas : 0);
      for (let i = 0; i < 4; i++) {
        const w = this.ruote[i], r = this.ruota([w.l[0] - CG[0], w.l[1] - CG[1], w.l[2]]), x = this.p[0] + r[0], y = this.p[1] + r[1], z = this.p[2] + r[2], liv = quota(x, z) + (this.fondo === 'campo' ? .022 * Math.sin(x * 2.1 + z * 1.3) + .016 * Math.sin(z * 3.7 - x * 1.9) : 0), pen = FERMO + (liv - (y - RUOTE.r)) * Math.max(.2, this.R[4]);
        const c = cl(pen, 0, .34), dc = (c - w.c) / h; w.c = c; if (c <= 0 || this.R[4] < .15) { w.c = 0; continue; } terra++; let N = Math.max(0, K * c + C * dc); if (pen > .26) N += (pen - .26) * 420000; N = Math.min(N, 90000);
        const rc = [r[0], r[1] - RUOTE.r + (c - FERMO), r[2]], vw = cro(this.w, rc), V = [this.v[0] + vw[0], this.v[1] + vw[1], this.v[2] + vw[2]], a = i < 2 ? this.st : 0, f = this.ruota([Math.cos(a), 0, Math.sin(a)]), lf = Math.hypot(f[0], f[2]) || 1, fx = f[0] / lf, fz = f[2] / lf, vl = V[0] * fx + V[2] * fz, vt = -V[0] * fz + V[2] * fx;
        let Fl = spinta / 4 - Math.sign(vl) * Math.min(Math.abs(vl) * 900, res * N + 90) - Math.sign(vl) * Math.min(Math.abs(vl) * M / 4 / .05, fr * mu * N * 1.02); let Ft = -cl(vt * M / 4 / .045, -1, 1) * 0 - Math.sign(vt) * Math.min(Math.abs(vt) * M / 4 / .05, N * 9 * Math.atan(Math.abs(vt) / (Math.abs(vl) + 1.2)) + Math.abs(vt) * 700); const m = Math.hypot(Fl, Ft), mx = mu * N; if (m > mx) { Fl *= mx / m; Ft *= mx / m; this.slitta = Math.max(this.slitta, cl((m / mx - 1) * .7, 0, 1) * Math.min(1, Math.hypot(vl, vt) / 4)); }
        agg([fx * Fl - fz * Ft, N, fz * Fl + fx * Ft], rc); w.gira += vl / RUOTE.r * h; w.p = [x, liv, z];
      }
      this.terra = terra;
      // vento: resistenza sulle due facce, applicata sopra il baricentro, e portanza sul tetto
      const u = this.verso([vn[0] - this.v[0], vn[1] * .5 - this.v[1], vn[2] - this.v[2]]), U = Math.hypot(...u), q = .5 * RHO * U; this.ariaV = U; agg(this.ruota([q * u[0] * 1.45, 0, q * u[2] * 8.6]), this.ruota([.05, .42, 0])); const po = q * (Math.abs(u[2]) * 6.4 + Math.abs(u[0]) * .7) * Math.max(0, this.R[4]); agg([0, po, 0], this.ruota([0, .5, 0])); if (terra === 0) agg(this.ruota([0, q * u[1] * 9, 0]), [0, 0, 0]);
      // carrozzeria contro il suolo: otto spigoli
      for (const a of SPI) { const r = this.ruota([a[0] - CG[0], a[1] - CG[1], a[2]]), y = quota(this.p[0] + r[0], this.p[2] + r[2]) - (this.p[1] + r[1]); if (y <= 0) continue; const vw = cro(this.w, r), V = [this.v[0] + vw[0], this.v[1] + vw[1], this.v[2] + vw[2]], N = Math.max(0, y * 260000 - V[1] * 9000), l = Math.hypot(V[0], V[2]) + .01, f = Math.min(.55 * N, l * 4000); agg([-V[0] / l * f, N, -V[2] / l * f], r); if (V[1] < -2.2) this.urto = Math.max(this.urto, -V[1] * .55); }
      for (let i = 0; i < 3; i++) this.v[i] += F[i] / M * h; const L = this.verso(Q), wl = this.verso(this.w); wl[0] += (L[0] - (I[2] - I[1]) * wl[1] * wl[2]) / I[0] * h; wl[1] += (L[1] - (I[0] - I[2]) * wl[2] * wl[0]) / I[1] * h; wl[2] += (L[2] - (I[1] - I[0]) * wl[0] * wl[1]) / I[2] * h; const at = Math.exp(-h * .25); this.w = this.ruota(wl.map(x => cl(x, -9, 9) * at));
      for (let i = 0; i < 3; i++) this.p[i] += this.v[i] * h; const [a, b, c, d] = this.q, [x, y, z] = this.w, e = h / 2; const nq = [a + e * (x * d + y * c - z * b), b + e * (y * d + z * a - x * c), c + e * (z * d + x * b - y * a), d - e * (x * a + y * b + z * c)], l = Math.hypot(...nq); this.q = nq.map(v => v / l); this.mat();
    }
    this.capov = this.R[4] < .35 ? this.capov + dt : 0; this.urta(solidi);
  }
  // Edifici come rettangoli orientati, alberi e pali come cerchi
  urta(S) {
    for (const lx of [1.6, -1.5]) { const p = this.punto([lx, .8, 0]), r = 1.05; for (const s of S) { let nx, nz, d; if (s.r) { const dx = p[0] - s.x, dz = p[2] - s.z, l = Math.hypot(dx, dz) || 1; d = s.r + r - l; nx = dx / l; nz = dz / l; } else { const c = Math.cos(s.a), n = Math.sin(s.a), dx = p[0] - s.x, dz = p[2] - s.z, u = dx * c + dz * n, v = -dx * n + dz * c, qu = cl(u, -s.lx, s.lx), qv = cl(v, -s.lz, s.lz); let a = u - qu, b = v - qv, l = Math.hypot(a, b); if (l > r) continue; if (l < 1e-6) { const eu = s.lx - Math.abs(u), ev = s.lz - Math.abs(v); eu < ev ? (a = Math.sign(u), b = 0, l = -eu) : (a = 0, b = Math.sign(v), l = -ev); d = r - l; } else { a /= l; b /= l; d = r - l; } nx = a * c - b * n; nz = a * n + b * c; } if (d <= 0) continue;
      this.p[0] += nx * d; this.p[2] += nz * d; const vn = this.v[0] * nx + this.v[2] * nz; if (vn < 0) { this.v[0] -= nx * vn * 1.15; this.v[2] -= nz * vn * 1.15; this.w[1] += cl(lx * (nx * -this.R[2] + nz * this.R[0]) * vn * .12, -1.2, 1.2) * -1; this.urto = Math.max(this.urto, -vn * .5); } } }
  }
}
const SPI = []; for (const x of [2.6, -2.6]) for (const z of [-.9, .9]) SPI.push([x, .55, z]); for (const x of [.4, -2.3]) for (const z of [-.7, .7]) SPI.push([x, 1.83, z]);
