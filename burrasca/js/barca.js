// Corpo rigido a sei gradi di libertà. Lo scafo è diviso in celle: ogni cella immersa
// riceve la spinta di Archimede e la resistenza relativa all'acqua in movimento.
import { G } from './mare.js';
import { SCAFO } from './modelli.js';
import { CORPI } from './urti.js';
const RHO = 1025, ARIA = 1.225, croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Barca {
  constructor() {
    // Celle dello scafo e della timoneria stagna (è quella che raddrizza la barca)
    const c = []; const dx = 14.4 / 13, dy = 0.42, dz = 0.62;
    for (let i = 0; i < 13; i++) { const s = (i + 0.5) / 13, b = SCAFO.largo(s), k = SCAFO.chiglia(s), sp = SCAFO.spigolo(s), h = SCAFO.bordo(s);
      for (let y = -0.92 + dy / 2; y < h; y += dy) { if (y < k) continue; const l = y < sp ? b * 0.9 * (y - k) / Math.max(0.1, sp - k) : b * 0.95; for (let z = -3.5 * dz; z < 2.4; z += dz) if (Math.abs(z) < l) c.push([SCAFO.x(s), y, z, dx * dy * dz]); } }
    for (let x = -1.9; x < 1.9; x += 0.9) for (let y = 1.6; y < 3.4; y += 0.6) for (let z = -1.05; z < 1.2; z += 0.7) c.push([x, y, z, 0.9 * 0.6 * 0.7]);
    this.celle = c; this.dy = dy; this.massa = 1.13 * RHO * c.filter(q => q[1] < 0.02).reduce((a, q) => a + q[3], 0);
    const im = c.filter(q => q[1] < 0.02), vol = im.reduce((a, q) => a + q[3], 0); this.cg = [im.reduce((a, q) => a + q[0] * q[3], 0) / vol, 0.12, 0]; const m = this.massa; this.I = [m * 1.55 ** 2, m * 4.3 ** 2, m * 4.2 ** 2];
    this.reset(0, 0, 0);
  }
  reset(x, z, rotta, mare) {
    this.p = [x, mare ? mare.quota(x, z) + 0.3 : 0.3, z]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.q = [0, Math.sin(-rotta / 2), 0, Math.cos(rotta / 2)];
    this.gas = 0; this.timone = 0; this.gasV = 0; this.timoneV = 0; this.urto = 0; this.carico = 1; this.motore = true; this.capovolta = 0; this.immersa = 0; this.vecchio = null; this.mat();
  }
  mat() { const [x, y, z, w] = this.q; this.R = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]; }
  ruota(a) { const R = this.R; return [R[0] * a[0] + R[3] * a[1] + R[6] * a[2], R[1] * a[0] + R[4] * a[1] + R[7] * a[2], R[2] * a[0] + R[5] * a[1] + R[8] * a[2]]; }
  verso(a) { const R = this.R; return [R[0] * a[0] + R[1] * a[1] + R[2] * a[2], R[3] * a[0] + R[4] * a[1] + R[5] * a[2], R[6] * a[0] + R[7] * a[1] + R[8] * a[2]]; }
  // punto della barca (coordinate del modello) nel mondo
  punto(a) { const r = this.ruota([a[0] - this.cg[0], a[1] - this.cg[1], a[2] - this.cg[2]]); return [this.p[0] + r[0], this.p[1] + r[1], this.p[2] + r[2]]; }
  matrice() { const R = this.R, o = this.punto([0, 0, 0]); return new Float32Array([R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, o[0], o[1], o[2], 1]); }
  get rotta() { return Math.atan2(this.R[2], this.R[0]); }
  get rollio() { return Math.atan2(this.R[7] * -1, this.R[4]); }
  get beccheggio() { return Math.asin(Math.max(-1, Math.min(1, this.R[1]))); }
  get velocita() { return Math.hypot(this.v[0], this.v[2]); }
  passo(mare, dt, vento) {
    const n = Math.max(1, Math.ceil(dt / 0.0085)), h = dt / n;
    // Acqua sotto lo scafo: griglia 9×5 in coordinate della barca, quota e velocità
    const NX = 9, NZ = 5, qx = [], c = Math.cos(this.rotta), s = Math.sin(this.rotta), o = [0, 0, 0, 0, 0];
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const a = (i / (NX - 1) - 0.5) * 17, b = (j / (NZ - 1) - 0.5) * 6, x = this.p[0] + a * c - b * s, z = this.p[2] + a * s + b * c; mare.quota(x, z, o); qx.push(o[1], o[0], o[2], o[3], o[4]); }
    // Velocità orbitale: derivata dello spostamento a punto materiale fisso, stimata al centro
    const m = [0, 0, 0]; mare.sposta(o[3] = qx[22 * 5 + 3], o[4] = qx[22 * 5 + 4], m); let U = [0, 0, 0];
    if (this.vecchio && dt > 0 && mare.t !== this.vecchio.t) { const w = this.vecchio, dT = mare.t - w.t; const f = [0, 0, 0]; if (dT > 0 && dT < 0.3) { mare.sposta(w.x, w.z, f); U = [0, 1, 2].map(i => (f[i] - w.d[i]) / dT); } this.U = U; }
    this.vecchio = { x: o[3], z: o[4], d: [...m], t: mare.t }; U = this.U || U;
    const quota = (x, z) => { const X = x - this.p[0], Z = z - this.p[2]; let a = ((X * c + Z * s) / 17 + 0.5) * (NX - 1), b = ((-X * s + Z * c) / 6 + 0.5) * (NZ - 1); a = Math.min(NX - 1.001, Math.max(0, a)); b = Math.min(NZ - 1.001, Math.max(0, b)); const i = a | 0, j = b | 0, f = a - i, g = b - j, k = (i * NZ + j) * 5, k2 = k + NZ * 5; return (qx[k] * (1 - g) + qx[k + 5] * g) * (1 - f) + (qx[k2] * (1 - g) + qx[k2 + 5] * g) * f; };
    // Frangente: su una faccia troppo ripida la cresta cade a valle e colpisce la fiancata
    const du = Math.hypot(...vento) || 1, vx = vento[0] / du, vz = vento[1] / du, ripida = (quota(this.p[0] - vx * 2.8, this.p[2] - vz * 2.8) - quota(this.p[0] + vx * 2.8, this.p[2] + vz * 2.8)) / 5.6;
    const getto = this.immersa > 0.02 ? Math.min(9, Math.max(0, ripida - 0.19) * 62) : 0; this.frangente = getto;
    let picco = 0; this.spruzzo = 0;
    for (let k = 0; k < n; k++) {
      this.gasV += (this.gas - this.gasV) * Math.min(1, h * 1.6); this.timoneV += (this.timone - this.timoneV) * Math.min(1, h * 3.2);
      const F = [0, -this.massa * G, 0], T = [0, 0, 0], up = this.R, tot = this.celle.length; let imm = 0;
      for (const q of this.celle) {
        const r = this.ruota([q[0] - this.cg[0], q[1] - this.cg[1], q[2] - this.cg[2]]), x = this.p[0] + r[0], y = this.p[1] + r[1], z = this.p[2] + r[2], f = Math.min(1, Math.max(0, (quota(x, z) - y) / this.dy + 0.5)); if (f <= 0) continue; imm += f;
        const wv = croce(this.w, r), rel = this.verso([this.v[0] + wv[0] - U[0], this.v[1] + wv[1] - U[1], this.v[2] + wv[2] - U[2]]), V = RHO * q[3] * f;
        // resistenza: piccola in avanti, forte di lato e in verticale
        const d = this.ruota([-V * rel[0] * (0.012 + 0.0062 * Math.abs(rel[0])), -V * rel[1] * (0.85 + 0.4 * Math.abs(rel[1])), -V * rel[2] * (0.42 + 0.3 * Math.abs(rel[2]))]);
        d[1] += V * G; F[0] += d[0]; F[1] += d[1]; F[2] += d[2]; T[0] += r[1] * d[2] - r[2] * d[1]; T[1] += r[2] * d[0] - r[0] * d[2]; T[2] += r[0] * d[1] - r[1] * d[0];
      }
      this.immersa = imm / tot;
      const forza = (p, f) => { const r = this.ruota([p[0] - this.cg[0], p[1] - this.cg[1], p[2] - this.cg[2]]); for (let i = 0; i < 3; i++) F[i] += f[i]; const t = croce(r, f); for (let i = 0; i < 3; i++) T[i] += t[i]; };
      // Idrogetti: spingono solo se la poppa è in acqua
      const po = this.punto([-7.2, -0.45, 0]), pres = Math.min(1, Math.max(0, (quota(po[0], po[2]) - po[1]) / 0.5)), vl = this.verso(this.v)[0]; this.presa = pres;
      if (this.motore && up[4] > 0.2) { const g = this.gasV, sp = (g > 0 ? 62000 : 42000) * g * pres * Math.max(0.35, 1 - Math.abs(vl) / 30), a = this.timoneV * 0.5; forza([-7.2, -0.35, 0], this.ruota([sp * Math.cos(a), 0, -Math.abs(sp) * Math.sin(a) * 0.85])); }
      forza([-6.6, -0.6, 0], this.ruota([0, 0, -RHO * 0.5 * 0.22 * vl * Math.abs(vl) * this.timoneV * 2.6 * pres]));
      // Elica di manovra a prua, utile solo a bassa velocità
      if (this.motore) forza([5.2, -0.5, 0], this.ruota([0, 0, 15000 * this.timoneV * Math.max(0, 1 - Math.abs(vl) / 6) * Math.min(1, this.immersa * 4)]));
      // Portanza dinamica dello scafo in planata
      if (up[4] > 0.5 && vl > 3) forza([0.8, -0.4, 0], [0, Math.min(0.42 * this.massa * G, 0.5 * RHO * vl * vl * 0.85) * Math.min(1, this.immersa * 3.2), 0]);
      // Vento sulle sovrastrutture
      const a = this.verso([vento[0] - this.v[0], -this.v[1], vento[1] - this.v[2]]), l = Math.hypot(...a); forza([-0.3, 1.9, 0], this.ruota([0.5 * ARIA * l * a[0] * 7, 0, 0.5 * ARIA * l * a[2] * 21]));
      if (getto > 0) { const e = this.verso([vx, 0, vz]), A = 4 * Math.abs(e[0]) + 24 * Math.abs(e[2]), f = 0.5 * RHO * A * getto * getto * 0.7; forza([0, 1.7, 0], [f * vx, f * 0.12, f * vz]); }
      const wl = this.verso(this.w), im = Math.min(1, this.immersa * 3); const td = this.ruota([-wl[0] * this.I[0] * 0.28 * im, -wl[1] * this.I[1] * 0.5 * im, -wl[2] * this.I[2] * 0.75 * im]); for (let i = 0; i < 3; i++) T[i] += td[i];
      const acc = Math.hypot(F[0], F[1] + this.massa * G - this.massa * G * 0, F[2]) / this.massa; for (let i = 0; i < 3; i++) this.v[i] += F[i] / (this.massa * 1.12) * h;
      const tl = this.verso(T), al = this.ruota([tl[0] / this.I[0], tl[1] / this.I[1], tl[2] / this.I[2]]); for (let i = 0; i < 3; i++) { this.w[i] += al[i] * h; this.p[i] += this.v[i] * h; }
      const sp = Math.hypot(...this.w); if (sp > 4) this.w = this.w.map(x => x * 4 / sp);
      const [x, y, z, w] = this.q, [a1, b1, c1] = this.w.map(v => v * h / 2); const q = [x + a1 * w + b1 * z - c1 * y, y + b1 * w + c1 * x - a1 * z, z + c1 * w + a1 * y - b1 * x, w - a1 * x - b1 * y - c1 * z], ln = Math.hypot(...q); this.q = q.map(v => v / ln); this.mat();
      const gz = Math.hypot(F[0] / this.massa, F[1] / this.massa + G, F[2] / this.massa) / G; this.filtro = (this.filtro ?? 1) + (gz - (this.filtro ?? 1)) * Math.min(1, h * 14); picco = Math.max(picco, this.filtro);
    }
    this.carico = picco;
    // Urto di prua: velocità con cui la prua entra in acqua
    const pr = this.punto([6.2, 0.3, 0]), r = [pr[0] - this.p[0], pr[1] - this.p[1], pr[2] - this.p[2]], vy = this.v[1] + croce(this.w, r)[1] - (this.U ? this.U[1] : 0), d = quota(pr[0], pr[2]) - pr[1]; this.prua = pr; this.urto = d > -0.5 && d < 1.2 ? Math.max(0, -vy - 0.8) + Math.max(0, this.velocita - 6) * 0.1 : 0;
    this.capovolta = this.R[4] < 0.1 ? this.capovolta + dt : 0;
  }
}
// Zattera o naufrago: segue l'acqua e scarroccia con il vento (leeway)
export class Galleggiante {
  // u: velocità propria dopo un urto, che l'acqua smorza; giro: rotazione su sé stesso (rad/s)
  constructor(tipo, x, z, deriva) { this.tipo = tipo; this.x0 = this.casa = x; this.z0 = this.casaz = z; this.deriva = deriva; this.n = [0, 1, 0]; this.p = [x, 0, z]; this.v = [0, 0, 0]; this.acqua = [0, 0, 0]; this.o = null; this.u = [0, 0]; this.giro = 0.12; this.g = Math.random() * 6; this.t = 0; }
  sposta(dx, dz) { this.x0 += dx; this.z0 += dz; this.p[0] += dx; this.p[2] += dz; }
  passo(mare, dt, vento) {
    const { massa, resistenza } = CORPI[this.tipo], l = Math.hypot(...this.u), k = 1 / (1 + dt * (resistenza * l / massa + 0.25)); this.u = this.u.map(v => v * k); this.giro += (0.12 - this.giro) * Math.min(1, dt * 0.8);
    if (this.tipo === 'boa') { this.u[0] += (this.casa - this.x0) * dt * 0.5; this.u[1] += (this.casaz - this.z0) * dt * 0.5; }
    const dx = vento[0] * this.deriva + this.u[0], dz = vento[1] * this.deriva + this.u[1]; this.x0 += dx * dt; this.z0 += dz * dt;
    const o = [0, 0, 0]; mare.sposta(this.x0, this.z0, o); if (this.o && dt > 0) { const f = Math.min(1, dt * 7); this.acqua = this.acqua.map((v, i) => v + ((o[i] - this.o[i]) / dt - v) * f); } this.o = o;
    this.v = [this.acqua[0] + dx, this.acqua[1], this.acqua[2] + dz]; this.p = [this.x0 + o[0], o[1], this.z0 + o[2]];
    this.t -= dt; if (this.t < 0) { this.t = 0.05; const q = mare.normale(this.p[0], this.p[2], 1.6); this.n = this.n.map((x, i) => x * 0.7 + q[i] * 0.3); } this.g += dt * this.giro;
  }
  matrice() { const u = this.n, l = Math.hypot(...u), y = u.map(x => x / l), a = [Math.cos(this.g), 0, Math.sin(this.g)], d = a[0] * y[0] + a[2] * y[2]; let x = a.map((v, i) => v - y[i] * d); const m = Math.hypot(...x); x = x.map(v => v / m); const z = croce(x, y); return new Float32Array([...x, 0, ...y, 0, ...z, 0, this.p[0], this.p[1] + (this.tipo === 'zattera' ? 0.02 : -0.05), this.p[2], 1]); }
}
