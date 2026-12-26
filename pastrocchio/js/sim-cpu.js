// Riserva senza WebGPU: lo stesso metodo di sim-gpu.js su processore, con meno particelle e perline. Gira in un Worker.
import { CIOTOLA, LATO, ALTO, CY, DITA, BOLLE, PIANO, MURO, aderisce, PALA, VASCA, PASSO_GRIGLIA as PG, CELLA, MAX_BRILLI, VOLUME_MAX, LIVELLI, legge, fisica } from './materia.js';

const L = LIVELLI.cpu, NX = L.nx, NY = L.ny, NZ = L.nx, DX = LATO / NX, INV = 1 / DX, M = LATO / 2, PIENO = (DX / L.passo) ** 3;
const VX = L.vx, VY = L.vy, VZ = L.vx, VINV = VX / LATO, VPIENO = (1 / VINV / L.passo) ** 3, CELLE = VX * VY * VZ;
const MAX = Math.round(VOLUME_MAX * 1.02 / L.passo ** 3), MAXC = BOLLE + L.perline, PASSO3 = L.passo ** 3;
const mezzo = (() => { const f = new Float32Array(1), i = new Int32Array(f.buffer); return x => { f[0] = x; const b = i[0], e = ((b >> 23) & 255) - 112; return e <= 0 ? 0 : e >= 31 ? 0x7bff : e << 10 | (b >> 13) & 1023; }; })();

const norma = (a, b, c) => Math.sqrt(a * a + b * b + c * c);

// Sotto la spatola e tra le dita la pasta cede: resta dove la si porta.
let lama = 0;
const cede = (dita, x, y, z) => {
  let c = 0; lama = 0;
  for (const d of dita) {
    if (d?.modo > 5.5) { if (d.modo < 6.5 && Math.max(Math.abs(x - d.x), Math.abs(z - d.z)) < d.r + 0.004) { const q = 1 - Math.min(1, Math.max(0, (Math.abs(y - d.y - 0.025) - 0.028) / 0.009)), t = Math.min(...[x - d.x, z - d.z].map(v => Math.abs(v - Math.round(v / PG) * PG))); c = Math.max(c, 45 * q); lama = q * Math.min(1, Math.max(0, 2 - t / (DX * 1.2))); } continue; }
    if (!d || d.modo < 1.1 || d.modo > 1.5 && d.modo < 4) continue;
    let X = x - d.x, Y = y - d.y, Z = z - d.z; const pala = d.modo >= 4;
    if (pala) { const an = (d.modo - 4) * 6.4, ca = Math.cos(an), sa = Math.sin(an), a = Math.min(PALA.mezza, Math.max(-PALA.mezza, X * ca + Z * sa)); X -= a * ca; Z -= a * sa; Y -= Math.min(PALA.alta, Math.max(0, Y)); }
    const t = Math.min(1, Math.max(0, (Math.hypot(X, Y, Z) - d.r) / (pala ? 0.012 : 0.010))); c = Math.max(c, (pala ? 90 : 30) * (1 - t * t * (3 - 2 * t)));
  }
  return c;
};

const AD = [0, 0, 0];
const COPIATI = [['x', 3], ['v', 3], ['C', 9], ['b', 6], ['chim', 1], ['danno', 1], ['preso', 1], ['J', 1], ['ro', 1], ['col', 4], ['pasta', 4], ['nato', 3], ['tipo', 1]];
export class SimCPU {
  constructor() {
    this.x = new Float32Array(MAX * 3); this.v = new Float32Array(MAX * 3); this.C = new Float32Array(MAX * 9); this.b = new Float32Array(MAX * 6);
    this.chim = new Float32Array(MAX); this.danno = new Float32Array(MAX); this.ro = new Float32Array(MAX); this.preso = new Float32Array(MAX); this.J = new Float32Array(MAX); this.col = new Float32Array(MAX * 4);
    this.g = new Float32Array(NX * NY * NZ * 4); this.e = new Float32Array(MAXC * 8);
    this.tipo = new Uint8Array(MAX); this.brilla = false; this.pasta = new Float32Array(MAX * 4); this.nato = new Float32Array(MAX * 3); this.vol = new Float32Array(CELLE * 10); this.tmp = new Float32Array(CELLE * 10);
    this.base(0); this.vuota();
  }
  // Nodi vicini o dentro la superficie: si calcolano solo quando cambia.
  base(piatto, muro) {
    this.piatto = piatto; this.muro = +muro || 0; this.vetro = new Float32Array(NX * NY * NZ * 4);
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
      const n = ((i * NY + j) * NZ + k) * 4, X = i * DX - M, Y = j * DX, Z = k * DX - M, l = Math.hypot(X, Y - CY, Z), r = Math.hypot(X, Z), w = this.vetro;
      if (muro) { if (Y <= Math.max(PIANO.y, DX * 2.05)) { w[n + 1] = 1; w[n + 3] = 5; } else if (Math.abs(X) > MURO.x) { w[n] = -Math.sign(X); w[n + 3] = 3; } if (Z > MURO.mensola || Z < MURO.su) { w[n + 2] = -Math.sign(Z); w[n + 3] = Z > 0 ? 6 : 3; w[n] = w[n + 1] = 0; } }
      else if (piatto) { if (Y <= Math.max(PIANO.y, DX * 2.05)) { w[n + 1] = 1; w[n + 3] = 1; } else if (piatto > 2 && Y < CELLA.alta && Math.min(...[X, Z].map(v => Math.abs(v / CELLA.lato - 0.5 - Math.round(v / CELLA.lato - 0.5)) * CELLA.lato)) < DX * 0.4) w[n + 3] = 4; else if (piatto > 1) { if (Math.abs(X) > VASCA.x) { w[n] = -Math.sign(X); w[n + 3] = 3; } else if (Math.abs(Z) > VASCA.z) { w[n + 2] = -Math.sign(Z); w[n + 3] = 3; } } else if (r > PIANO.r - 0.002) { w[n] = -X / r; w[n + 2] = -Z / r; w[n + 3] = 3; } }
      else if (Y < CIOTOLA.orlo && l > CIOTOLA.R) { w[n] = -X / l; w[n + 1] = -(Y - CY) / l; w[n + 2] = -Z / l; w[n + 3] = 1; }
      else if (Y >= CIOTOLA.orlo && r > 0.0835) { w[n] = -X / r; w[n + 2] = -Z / r; w[n + 3] = 2; }
    }
  }
  vuota() { this.brilla = false; this.tipo.fill(0); this.n = 0; this.m = BOLLE; this.e.fill(0); this.g.fill(0); }
  aggiungi(lista) {
    let libera = 0;
    for (const q of lista) { // finiti i posti nuovi si riusano le particelle tolte con il cucchiaio
      let n = this.n; if (n < MAX) this.n++; else { while (libera < MAX && this.x[libera * 3 + 1] >= 0) libera++; if (libera >= MAX) return; n = libera; } const o = n * 3;
      this.pasta.set(q.pasta || [0, 0, 0, 0], n * 4); this.nato.set([q.x / LATO + 0.5, q.y / LATO, q.z / LATO + 0.5].map(v => v + (Math.random() - 0.5) * 0.026), o); this.tipo[n] = q.brillo || 0; if (q.brillo) this.brilla = true;
      this.x[o] = q.x; this.x[o + 1] = q.y; this.x[o + 2] = q.z; this.v[o] = q.vx || 0; this.v[o + 1] = q.vy || 0; this.v[o + 2] = q.vz || 0;
      this.C.fill(0, n * 9, n * 9 + 9); this.b.set([1, 1, 1, 0, 0, 0], n * 6); this.chim[n] = q.chim || 0; this.danno[n] = 0; this.preso[n] = 0; this.J[n] = 0; this.ro[n] = PIENO; this.col.set(q.col, n * 4);
    }
  }
  incidi(a, b, w, alt, giu) {
    const { x } = this, dx = b[0] - a[0], dz = b[1] - a[1], L2 = Math.max(1e-12, dx * dx + dz * dz);
    for (let i = 0, o = 0; i < this.n; i++, o += 3) {
      if (x[o + 1] < 0) continue; const t = Math.min(1, Math.max(0, ((x[o] - a[0]) * dx + (x[o + 2] - a[1]) * dz) / L2)), ex = x[o] - a[0] - dx * t, ez = x[o + 2] - a[1] - dz * t, l = Math.hypot(ex, ez); if (l > w * 1.7 || x[o + 1] > alt + 0.02) continue;
      this.b.set([1, 1, 1, 0, 0, 0], i * 6); if (l >= w || x[o + 1] < giu + (alt - giu) * (l / w) ** 6) continue;
      const c = Math.random(); if (c > 0.22) { x[o + 1] = -1; this.preso[i] = 0; this.tipo[i] = 0; continue; } const f = w * (1.15 + 2.5 * c), k = l > 1e-5 ? f / l : 0; x[o] += k ? ex * (k - 1) : f; x[o + 2] += k ? ez * (k - 1) : 0; x[o + 1] = alt + 0.0004; this.v.fill(0, o, o + 3);
    }
  }
  ricorda() { const k = this.copie ||= [], f = { n: this.n, m: this.m, brilla: this.brilla, e: this.e.slice() }; for (const [q, l] of COPIATI) f[q] = this[q].slice(0, this.n * l); k.push(f); if (k.length > 6) k.shift(); }
  scorda(tutto) { if (tutto) this.copie = []; else this.copie?.pop(); }
  ritorna() { const f = this.copie?.pop(); if (!f) return; for (const [q] of COPIATI) this[q].set(f[q]); this.e.set(f.e.subarray(BOLLE * 8), BOLLE * 8); this.n = f.n; this.m = f.m; this.brilla = f.brilla; }
  togli(dito) { for (let p = 0; p < this.n; p++) if (Math.floor(this.preso[p]) === dito + 1) { this.x[p * 3 + 1] = -1; this.preso[p] = 0; this.tipo[p] = 0; } }
  libera(sotto) { for (let p = 0; p < this.n; p++) if (this.x[p * 3 + 1] >= 0 && this.x[p * 3 + 2] > sotto) { this.x[p * 3 + 1] = -1; this.preso[p] = 0; this.tipo[p] = 0; } }
  schizzo({ x, z, r, forza, danno, braccia }) {
    for (let p = 0; p < this.n; p++) { const o = p * 3; if (this.x[o + 1] < 0 || this.v[o + 1] > -0.25) continue; const X = this.x[o] - x, Z = this.x[o + 2] - z, l = Math.hypot(X, Z); if (l > r * 1.8) continue; const a = X / Math.max(l, 1e-5), b = Z / Math.max(l, 1e-5); let g = 0.45; for (const q of braccia) { const t = Math.min(1, Math.max(0, (a * q[0] + b * q[1] - q[2]) / (1 - q[2]))); g += q[3] * t * t * (3 - 2 * t); } const s = forza * Math.min(1.3, l / r) * g; this.v[o] += a * s; this.v[o + 2] += b * s; this.danno[p] = Math.max(this.danno[p], danno); }
  }
  travasa(dove, daMuro) { const { x } = this; if (daMuro) for (let o = 0; o < this.n * 3; o += 3) if (x[o + 1] >= 0) { const k = 0.93 * Math.max(Math.abs(x[o]), Math.abs(x[o + 2])) / Math.max(1e-5, Math.hypot(x[o], x[o + 2])); x[o] *= k; x[o + 2] *= k; if (dove === 1) this.v.fill(0, o, o + 3); } if (dove === 1) return; if (dove > 1) { for (let o = 0; o < this.n * 3; o += 3) if (x[o + 1] >= 0) { x[o] = Math.min(0.067, Math.max(-0.067, x[o] * 0.76)); x[o + 1] = Math.min(0.125, PIANO.y + (x[o + 1] - PIANO.y) * 1.5); x[o + 2] = Math.min(0.047, Math.max(-0.047, x[o + 2] * 0.54)); this.v.fill(0, o, o + 3); } return; } for (let o = 0; o < this.n * 3; o += 3) { if (x[o + 1] < 0) continue; const r = Math.hypot(x[o], x[o + 2]), t = Math.min(r, 0.066 * (1 - Math.exp(-r / 0.05))), k = t / Math.max(r, 1e-5); x[o] *= k; x[o + 2] *= k; x[o + 1] = Math.min(0.125, x[o + 1] + CY - Math.sqrt((CIOTOLA.R - 0.002) ** 2 - t * t) - PIANO.y); this.v.fill(0, o, o + 3); } }
  perlina(x, y, z, r, v = [0, -0.3, 0]) { if (this.m < MAXC) this.e.set([x, y, z, r, ...v, 0], this.m++ * 8); }
  bolla(k, x, y, z, r) { this.e.set([x, y, z, r, 0, 0, 0, 1], k * 8); }
  brillantini(x, y, z, r, tipo, quota) { this.brilla = true; for (let i = 0; i < this.n; i++) { const l2 = ((this.x[i * 3] - x) ** 2 + (2.6 * (this.x[i * 3 + 1] - y)) ** 2 + (this.x[i * 3 + 2] - z) ** 2) / (r * r); if (l2 < 1 && this.x[i * 3 + 1] > 0 && !this.tipo[i] && Math.random() < quota * (1 - l2)) this.tipo[i] = tipo; } }
  elencaBrilli() { if (!this.brilla) return null; const o = []; for (let i = 0; i < this.n && o.length < MAX_BRILLI * 4; i++) if (this.tipo[i] && this.x[i * 3 + 1] > 0) o.push(this.x[i * 3], this.x[i * 3 + 1], this.x[i * 3 + 2], i * 8 + this.tipo[i]); return new Float32Array(o); }
  goccia(x, y, z, r, chim, col, forza = 1) {
    r = Math.max(r, 0.008);
    for (let i = 0; i < this.n; i++) {
      const l2 = ((this.x[i * 3] - x) ** 2 + (this.x[i * 3 + 1] - y) ** 2 + (this.x[i * 3 + 2] - z) ** 2) / (r * r); if (l2 >= 1) continue;
      const w = (1 - l2) ** 2, c = i * 4, q = Math.min(1, w * forza); this.chim[i] = Math.min(3, this.chim[i] + chim * w);
      for (let k = 0; k < 3; k++) this.col[c + k] += (col[k] - this.col[c + k]) * q;
      this.col[c + 3] += (Math.max(this.col[c + 3], col[3]) - this.col[c + 3]) * q;
    }
  }
  passo(dt, dita, u) {
    const k = Math.max(1, Math.round(dt / L.dt)), h = dt / k, s = new Int32Array(16);
    this.fd = [0, 0, 0, 0];
    for (let i = 0; i < k; i++) { this.versa(h, u); this.griglia(h, i * h, dita, u); this.raccogli(h, u, s, dita, i * h); this.corpi(h, u); }
    this.urti(s);
    for (let i = 0; i < DITA; i++) s[8 + i] = this.fd[i] * 4096;
    return { s, k };
  }
  versa(h, u) {
    const { x, v, C, b, g, ro, chim, danno, e } = this, q4 = h * 4 * INV * INV, car = (1 + 2.5 * u.carica + 6 * u.carica * u.carica), w = new Float64Array(9);
    for (let p = 0; p < this.n; p++) {
      if (x[p * 3 + 1] < 0) continue; const F = fisica(this.pasta[p * 4], this.pasta[p * 4 + 1]);
      const o = p * 3, c = p * 9, d = p * 6, l = legge(chim[p]), tb = b[d] + b[d + 1] + b[d + 2], G = l.G * F[0] * u.imp[0] * car * (1 - 0.85 * danno[p] * (1 - Math.min(1, F[4] * 0.06))) * (1 + 0.12 * Math.max(0, tb - 3)) * q4, rr = ro[p] / PIENO * u.imp[3];
      const t = tb / 3, pr = ((rr < 1 ? -0.6 * F[3] * (1 - 0.9 * danno[p] * Math.min(1, F[4] * 0.06)) * Math.min(1, 0.12 + 1.25 * chim[p]) * (1 - rr) * rr * rr : 2.2 * Math.min(0.6, rr - 1)) - 1.6 * this.J[p] * (1 - 0.8 * danno[p])) * q4;
      const sx = (b[d] - t) * G - pr, sy = (b[d + 1] - t) * G - pr, sz = (b[d + 2] - t) * G - pr, xy = b[d + 3] * G, xz = b[d + 4] * G, yz = b[d + 5] * G;
      this.sparge(x[o], x[o + 1], x[o + 2], 1, v[o], v[o + 1], v[o + 2], C[c] - sx, C[c + 1] - xy, C[c + 2] - xz, C[c + 3] - xy, C[c + 4] - sy, C[c + 5] - yz, C[c + 6] - xz, C[c + 7] - yz, C[c + 8] - sz, w);
    }
    for (let i = 0; i < this.m; i++) { const o = i * 8, r = e[o + 3]; if (r > 0) { const m = Math.min(8, 4.18879 * r * r * r / PASSO3); this.sparge(e[o], e[o + 1], e[o + 2], m, e[o + 4] * m, e[o + 5] * m, e[o + 6] * m, 0, 0, 0, 0, 0, 0, 0, 0, 0, w); } }
  }
  pesi(px, py, pz, w) {
    const qx = (px + M) * INV, qy = py * INV, qz = (pz + M) * INV, ix = Math.floor(qx - 0.5), iy = Math.floor(qy - 0.5), iz = Math.floor(qz - 0.5), fx = qx - ix, fy = qy - iy, fz = qz - iz;
    w[0] = 0.5 * (1.5 - fx) ** 2; w[1] = 0.75 - (fx - 1) ** 2; w[2] = 0.5 * (fx - 0.5) ** 2; w[3] = 0.5 * (1.5 - fy) ** 2; w[4] = 0.75 - (fy - 1) ** 2; w[5] = 0.5 * (fy - 0.5) ** 2; w[6] = 0.5 * (1.5 - fz) ** 2; w[7] = 0.75 - (fz - 1) ** 2; w[8] = 0.5 * (fz - 0.5) ** 2;
    this.fx = fx; this.fy = fy; this.fz = fz;
    return ((ix * NY + iy) * NZ + iz) * 4;
  }
  // A per colonne: velocità aggiunta = A · distanza dal nodo.
  sparge(px, py, pz, m, vx, vy, vz, a0, a1, a2, b0, b1, b2, c0, c1, c2, w) {
    const base = this.pesi(px, py, pz, w), g = this.g, fx = this.fx, fy = this.fy, fz = this.fz;
    for (let i = 0; i < 3; i++) { const dx = (i - fx) * DX; for (let j = 0; j < 3; j++) { const dy = (j - fy) * DX, wij = w[i] * w[3 + j]; let n = base + ((i * NY + j) * NZ) * 4; for (let k = 0; k < 3; k++, n += 4) {
      const dz = (k - fz) * DX, pe = wij * w[6 + k];
      g[n] += pe * (vx + a0 * dx + b0 * dy + c0 * dz); g[n + 1] += pe * (vy + a1 * dx + b1 * dy + c1 * dz); g[n + 2] += pe * (vz + a2 * dx + b2 * dy + c2 * dz); g[n + 3] += pe * m;
    } } }
  }
  griglia(h, tempo, dita, u) {
    const { g, vetro, e } = this, attrito = Math.min(1, h * (12 + 2200 * u.colla * u.colla) * u.attrito), attD = Math.min(1, h * (30 + 500 * u.colla)), vm = 0.45 * DX / h, al = norma(0.9, 0.42, 0), ay = 0.9 / al, az = 0.42 / al;
    const bolle = []; for (let i = 0; i < BOLLE; i++) if (e[i * 8 + 3] > 0.0025) bolle.push(i * 8);
    for (let i = 0, n = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++, n += 4) {
      const m = g[n + 3]; if (m <= 1e-5) { g[n] = g[n + 1] = g[n + 2] = g[n + 3] = 0; continue; }
      let vx = g[n] / m, vy = g[n + 1] / m - (this.muro ? 0 : 9.81 * h), vz = g[n + 2] / m + (this.muro ? 9.81 * h * (2 - this.muro) : 0);
      const X = i * DX - M, Y = j * DX, Z = k * DX - M;
      for (const o of bolle) { const dx = X - e[o], dy = Y - e[o + 1], dz = Z - e[o + 2], R = e[o + 3] + DX * 0.3, l = norma(dx, dy, dz); if (l < R && l > 1e-6) { const a = ((vx - e[o + 4]) * dx + (vy - e[o + 5]) * dy + (vz - e[o + 6]) * dz) / l, f = 0.12 * (1 - l / R); if (a < f) { const q = (f - a) / l; vx += dx * q; vy += dy * q; vz += dz * q; } } }
      if (u.giochi) for (const { s, v: w } of u.giochi) for (const q of s) {
        const dx = X - q[0] - w[0] * tempo, dy = Y - q[1] - w[1] * tempo, dz = Z - q[2] - w[2] * tempo, l = norma(dx, dy, dz); if (l >= q[3] + DX * 0.35 || l < 1e-6) continue;
        const a = dx / l, b = dy / l, c = dz / l; let rx = vx - w[0], ry = vy - w[1], rz = vz - w[2]; const vn = rx * a + ry * b + rz * c, f = 0.10 * Math.max(0, 1 - l / q[3]), z = 1 - attD, n = vn < f ? f : vn - (vn - f) * Math.min(1, h * 350 * u.colla);
        vx = (rx - a * vn) * z + a * n + w[0]; vy = (ry - b * vn) * z + b * n + w[1]; vz = (rz - c * vn) * z + c * n + w[2];
      }
      for (let f = 0; f < dita.length; f++) {
        const d = dita[f], qx = X - d.x - d.vx * tempo, qy = Y - d.y - d.vy * tempo, qz = Z - d.z - d.vz * tempo, ox = vx, oy = vy, oz = vz;
        if (d.modo < 1.5) {
          const a = Math.min(0.09, Math.max(0, qy * ay + qz * az)), dx = qx, dy = qy - ay * a, dz = qz - az * a, l = norma(dx, dy, dz);
          if (l < d.r) { const nx = l > 1e-5 ? dx / l : 0, ny = l > 1e-5 ? dy / l : -1, nz = l > 1e-5 ? dz / l : 0; let rx = vx - d.vx, ry = vy - d.vy, rz = vz - d.vz; const vn = rx * nx + ry * ny + rz * nz; const vt = Math.max(0, vn); rx = (rx - nx * vn) * (1 - attD) + nx * vt; ry = (ry - ny * vn) * (1 - attD) + ny * vt; rz = (rz - nz * vn) * (1 - attD) + nz * vt; vx = rx + d.vx; vy = ry + d.vy; vz = rz + d.vz; this.fd[f] += norma(vx - ox, vy - oy, vz - oz) * m; }
        } else if (d.modo > 5.5) {
          const b = DX * 1.5, l1 = v => Math.min(0.05, Math.abs(d.vy)) * Math.min(1, Math.max(-1, v / (DX * 0.5))), gx = qx - Math.round(qx / PG) * PG, gz = qz - Math.round(qz / PG) * PG, wx = 1 - Math.abs(gx) / b, wz = 1 - Math.abs(gz) / b;
          if (qy > -0.002 && qy < 0.05 && Math.max(Math.abs(qx), Math.abs(qz)) < d.r + b && Math.max(wx, wz) > 0) { if (wx > 0) vx = l1(gx) * (0.2 + 0.8 * wx); if (wz > 0) vz = l1(gz) * (0.2 + 0.8 * wz); this.fd[f] += norma(vx - ox, vy - oy, vz - oz) * m; }
        } else if (d.modo >= 4) {
          const an = (d.modo - 4) * 6.4, ca = Math.cos(an), sa = Math.sin(an), a = Math.min(PALA.mezza, Math.max(-PALA.mezza, qx * ca + qz * sa)), dx = qx - ca * a, dy = qy - Math.min(PALA.alta, Math.max(0, qy)), dz = qz - sa * a, l = norma(dx, dy, dz);
          if (l < d.r) { const nx = l > 1e-5 ? dx / l : 0, ny = l > 1e-5 ? dy / l : -1, nz = l > 1e-5 ? dz / l : 0, z = 1 - Math.min(1, h * 45); const rx = vx - d.vx, ry = vy - d.vy, rz = vz - d.vz, vn = rx * nx + ry * ny + rz * nz, vt = Math.max(0, vn); vx = (rx - nx * vn) * z + nx * vt + d.vx; vy = (ry - ny * vn) * z + ny * vt + d.vy; vz = (rz - nz * vn) * z + nz * vt + d.vz; this.fd[f] += norma(vx - ox, vy - oy, vz - oz) * m; }
        } else { const l2 = (qx * qx + qy * qy + qz * qz) / (d.r * d.r); if (l2 < 1) { const w = Math.min(1, (1 - l2) * h * 900); vx += (d.vx - vx) * w; vy += (d.vy - vy) * w; vz += (d.vz - vz) * w; this.fd[f] += norma(vx - ox, vy - oy, vz - oz) * m; } }
      }
      const tipo = vetro[n + 3];
      if (tipo) { const a = vetro[n], b = vetro[n + 1], c = vetro[n + 2], vn = vx * a + vy * b + vz * c; if (tipo === 1) { const q = 1 - attrito, vv = Math.max(0, vn); vx = (vx - a * vn) * q + a * vv; vy = (vy - b * vn) * q + b * vv; vz = (vz - c * vn) * q + c * vv; } else if (tipo === 4) vx = vy = vz = 0; else if (tipo === 5) vy = Math.max(0, vy); else if (tipo === 6) { vx *= 0.5; vy = Math.max(0, vy * 0.5); vz = Math.min(0, vz); } else if (tipo === 3) { if (vn < 0) { vx -= a * vn; vz -= c * vn; } } else if (vn < 0.02) { vx += a * (0.02 - vn); vz += c * (0.02 - vn); } }
      if (j < 2 && vy < 0) vy = 0; if (j > NY - 3 && vy > 0) vy = 0;
      const l = norma(vx, vy, vz); if (l > vm) { vx *= vm / l; vy *= vm / l; vz *= vm / l; }
      g[n] = vx; g[n + 1] = vy; g[n + 2] = vz;
    }
  }
  raccogli(h, u, s, dita, tempo) {
    const { x, v, C, b, g, ro, chim, danno } = this, w = new Float64Array(9), H = 4 * INV, lo = DX * 2.1;
    for (let p = 0; p < this.n; p++) {
      if (x[p * 3 + 1] < 0) { s[13]++; continue; } const F = fisica(this.pasta[p * 4], this.pasta[p * 4 + 1]), cedeA = 1 / Math.max(1e-6, F[4]);
      const o = p * 3, c = p * 9, d = p * 6, base = this.pesi(x[o], x[o + 1], x[o + 2], w), fx = this.fx, fy = this.fy, fz = this.fz;
      let vx = 0, vy = 0, vz = 0, r = 0, a0 = 0, a1 = 0, a2 = 0, b0 = 0, b1 = 0, b2 = 0, c0 = 0, c1 = 0, c2 = 0;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const wij = w[i] * w[3 + j]; let n = base + ((i * NY + j) * NZ) * 4; for (let k = 0; k < 3; k++, n += 4) {
        const pe = wij * w[6 + k], X = g[n] * pe, Y = g[n + 1] * pe, Z = g[n + 2] * pe, dx = i - fx, dy = j - fy, dz = k - fz;
        r += g[n + 3] * pe; vx += X; vy += Y; vz += Z; a0 += X * dx; a1 += Y * dx; a2 += Z * dx; b0 += X * dy; b1 += Y * dy; b2 += Z * dy; c0 += X * dz; c1 += Y * dz; c2 += Z * dz;
      } }
      C[c] = a0 *= H; C[c + 1] = a1 *= H; C[c + 2] = a2 *= H; C[c + 3] = b0 *= H; C[c + 4] = b1 *= H; C[c + 5] = b2 *= H; C[c + 6] = c0 *= H; C[c + 7] = c1 *= H; C[c + 8] = c2 *= H;
      for (let f = 0; f < dita.length; f++) { const q = dita[f]; if (q.modo > 2.5 && q.modo < 3.5 && this.preso[p] < 1) { const l2 = ((x[o] - q.x - q.vx * tempo) ** 2 + (x[o + 1] - q.y - q.vy * tempo) ** 2 + (x[o + 2] - q.z - q.vz * tempo) ** 2) / (q.r * q.r); if (l2 < 1) this.preso[p] = f + 1 + 0.98 * (1 - l2); } }
      if (this.preso[p] >= 1) { const f = Math.floor(this.preso[p]) - 1, q = dita[f]; if (!q || q.modo < 1.5 || q.modo >= 4) this.preso[p] = 0; else { const w = Math.min(1, 3 * (this.preso[p] % 1)) * Math.min(1, h * 600); vx += (q.vx - vx) * w; vy += (q.vy - vy) * w; vz += (q.vz - vz) * w; } }
      if (this.muro && this.preso[p] < 1 && x[o + 1] < PIANO.y + DX * 1.5) { const A = aderisce(this.pasta[p * 4], this.pasta[p * 4 + 1], x[o], x[o + 2], AD), s2 = vx * vx + vz * vz, t = 1 / (1 + h * (A[0] * u.attrito + A[1] / (1 + s2 * 1e4)) / (1 + s2 * 400)); vx *= t; vz *= t; if (vy > 0) vy /= 1 + A[2] * (1 - 0.9 * danno[p]) * h; a0 *= t; a1 *= t; a2 *= t; c0 *= t; c1 *= t; c2 *= t; }
      v[o] = vx; v[o + 1] = vy; v[o + 2] = vz; ro[p] = r;
      x[o] = Math.min(M - lo, Math.max(lo - M, x[o] + vx * h)); x[o + 1] = Math.min(ALTO - lo, Math.max(lo, x[o + 1] + vy * h)); x[o + 2] = Math.min(M - lo, Math.max(lo - M, x[o + 2] + vz * h));
      const tr = (a0 + b1 + c2) / 3, gr = Math.sqrt(a0 * a0 + a1 * a1 + a2 * a2 + b0 * b0 + b1 * b1 + b2 * b2 + c0 * c0 + c1 * c1 + c2 * c2) * h, z = (gr > 0.25 ? 0.25 / gr : 1) * h;
      this.J[p] = Math.min(0.5, Math.max(0, (this.J[p] + (1 + this.J[p]) * tr * 3 * h) * Math.exp(-h / 0.3)));
      // righe della matrice L
      const l00 = (a0 - tr) * z, l10 = a1 * z, l20 = a2 * z, l01 = b0 * z, l11 = (b1 - tr) * z, l21 = b2 * z, l02 = c0 * z, l12 = c1 * z, l22 = (c2 - tr) * z;
      const X = b[d], Y = b[d + 1], Z = b[d + 2], xy = b[d + 3], xz = b[d + 4], yz = b[d + 5], l = legge(chim[p]), q = Math.exp(-h * (1 / (l.tau * F[1] * u.imp[1]) + cede(dita, x[o], x[o + 1], x[o + 2]) + (this.muro && x[o + 1] < 0.045 ? 160 * Math.min(1, Math.max(0, gr / h - 12) / 30) : 0)));
      let bx = 1 + (X + 2 * (l00 * X + l01 * xy + l02 * xz) - 1) * q, by = 1 + (Y + 2 * (l10 * xy + l11 * Y + l12 * yz) - 1) * q, bz = 1 + (Z + 2 * (l20 * xz + l21 * yz + l22 * Z) - 1) * q;
      let bxy = (xy + l00 * xy + l01 * Y + l02 * yz + l10 * X + l11 * xy + l12 * xz) * q, bxz = (xz + l00 * xz + l01 * yz + l02 * Z + l20 * X + l21 * xy + l22 * xz) * q, byz = (yz + l10 * xz + l11 * yz + l12 * Z + l20 * xy + l21 * Y + l22 * yz) * q;
      const det = bx * (by * bz - byz * byz) - bxy * (bxy * bz - byz * bxz) + bxz * (bxy * byz - by * bxz);
      if (det > 0.05) { const f = 1 / Math.cbrt(det); bx *= f; by *= f; bz *= f; bxy *= f; bxz *= f; byz *= f; } else { bx = by = bz = 1; bxy = bxz = byz = 0; }
      danno[p] = Math.max(danno[p] * Math.exp(-h * 2.2 / (1 + 0.6 * F[4])), lama); let t = bx + by + bz;
      if (t - 3 > cedeA) { const k = Math.sqrt(cedeA / (t - 3)); bx = 1 + (bx - 1) * k; by = 1 + (by - 1) * k; bz = 1 + (bz - 1) * k; bxy *= k; bxz *= k; byz *= k; t = 3 + cedeA; if (F[3] < 0.4) danno[p] = Math.max(danno[p], 0.7); }
      if (t > 3 + l.limite * F[2] * u.imp[2] * (1 - Math.min(0.86, 2.1 * u.carica))) { bx = by = bz = 1; bxy = bxz = byz = 0; if (danno[p] < 0.3) { s[0]++; s[1] += x[o] * 1e4; } danno[p] = 1; }
      b[d] = bx; b[d + 1] = by; b[d + 2] = bz; b[d + 3] = bxy; b[d + 4] = bxz; b[d + 5] = byz;
      if (!(p & 15)) { s[2] += Math.min(50, l.G * (t - 3)) * 256; s[3] += Math.min(400, gr / h * 1.7) * 16; s[4] += chim[p] * 1024; s[5] = Math.max(s[5], x[o + 1] * 1e5); }
    }
  }
  corpi(h, u) {
    const { e, g } = this, w = new Float64Array(9), lo = DX * 2.1;
    for (let i = 0; i < this.m; i++) {
      const o = i * 8, r = e[o + 3]; if (r <= 0) continue;
      const base = this.pesi(e[o], e[o + 1], e[o + 2], w); let vx = 0, vy = 0, vz = 0, ro = 0;
      for (let a = 0; a < 3; a++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const n = base + ((a * NY + j) * NZ + k) * 4, pe = w[a] * w[3 + j] * w[6 + k]; vx += g[n] * pe; vy += g[n + 1] * pe; vz += g[n + 2] * pe; ro += g[n + 3] * pe; }
      if (i < BOLLE) { const su = Math.min(0.05, 2.2 * r * r * 9810 / (9 * Math.max(0.3, 1000 * u.spinta))); if (this.muro) vz -= su; else vy += su; e[o + 7] = ro / PIENO; }
      e[o + 4] = vx; e[o + 5] = vy; e[o + 6] = vz; e[o] += vx * h; e[o + 1] += vy * h; e[o + 2] += vz * h;
      const l = norma(e[o], e[o + 1] - CY, e[o + 2]); if (this.muro) { e[o + 1] = Math.max(e[o + 1], PIANO.y + r); e[o] = Math.min(MURO.x - r, Math.max(r - MURO.x, e[o])); e[o + 2] = Math.min(MURO.mensola - r, Math.max(MURO.su + r, e[o + 2])); } else if (this.piatto > 1) { e[o + 1] = Math.max(e[o + 1], PIANO.y + r); e[o] = Math.min(VASCA.x - r, Math.max(r - VASCA.x, e[o])); e[o + 2] = Math.min(VASCA.z - r, Math.max(r - VASCA.z, e[o + 2])); } else if (this.piatto) { e[o + 1] = Math.max(e[o + 1], PIANO.y + r); const z = Math.hypot(e[o], e[o + 2]), R = PIANO.r - r; if (z > R) { e[o] *= R / z; e[o + 2] *= R / z; } } else if (e[o + 1] < CIOTOLA.orlo && l > CIOTOLA.R - r) { const f = (CIOTOLA.R - r) / l; e[o] *= f; e[o + 1] = CY + (e[o + 1] - CY) * f; e[o + 2] *= f; }
      for (let k = 0; k < 3; k++) e[o + k] = Math.min((k === 1 ? ALTO : M) - lo, Math.max(k === 1 ? lo : lo - M, e[o + k]));
    }
    g.fill(0);
  }
  urti(s) {
    const { e, m } = this;
    for (let i = 0; i < m; i++) { const a = i * 8; if (e[a + 3] <= 0) continue; for (let j = i + 1; j < m; j++) { const b = j * 8, R = e[a + 3] + e[b + 3], dx = e[a] - e[b]; if (e[b + 3] <= 0 || dx > R || dx < -R) continue; const dy = e[a + 1] - e[b + 1], dz = e[a + 2] - e[b + 2], l2 = dx * dx + dy * dy + dz * dz; if (l2 >= R * R || l2 < 1e-12) continue;
      const l = Math.sqrt(l2), f = (R - l) * 0.4 / l; e[a] += dx * f; e[a + 1] += dy * f; e[a + 2] += dz * f; e[b] -= dx * f; e[b + 1] -= dy * f; e[b + 2] -= dz * f;
      if (i >= BOLLE) { const vn = Math.hypot(e[a + 4] - e[b + 4], e[a + 5] - e[b + 5], e[a + 6] - e[b + 6]); if (vn > 0.012) { s[6]++; s[7] += Math.min(1, vn) * 1024; s[12] += e[a] * 1e4; } } } }
  }
  volume(u) {
    const { vol, tmp, x, col, chim, pasta, nato } = this, Q = 10; vol.fill(0);
    const w = new Float64Array(9), MX = VX / 2, MY = VY / 2, gr = new Float32Array(MX * MY * VZ / 2 * 4);
    for (let p = 0; p < this.n; p++) {
      if (x[p * 3 + 1] < 0) continue;
      const o = p * 3, q = p * 4, qx = (x[o] + M) * VINV - 0.5, qy = x[o + 1] * VINV - 0.5, qz = (x[o + 2] + M) * VINV - 0.5, a = Math.floor(qx - 0.5), b = Math.floor(qy - 0.5), c = Math.floor(qz - 0.5), fx = qx - a, fy = qy - b, fz = qz - c, conta = pasta[q] + pasta[q + 1] + pasta[q + 2] + pasta[q + 3] > 0;
      w[0] = 0.5 * (1.5 - fx) ** 2; w[1] = 0.75 - (fx - 1) ** 2; w[2] = 0.5 * (fx - 0.5) ** 2; w[3] = 0.5 * (1.5 - fy) ** 2; w[4] = 0.75 - (fy - 1) ** 2; w[5] = 0.5 * (fy - 0.5) ** 2; w[6] = 0.5 * (1.5 - fz) ** 2; w[7] = 0.75 - (fz - 1) ** 2; w[8] = 0.5 * (fz - 0.5) ** 2;
      for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const n = (((c + k) * VY + b + j) * VX + a + i) * Q, pe = w[i] * w[3 + j] * w[6 + k]; vol[n] += pe; vol[n + 1] += pe * col[q]; vol[n + 2] += pe * col[q + 1]; vol[n + 3] += pe * col[q + 2]; vol[n + 4] += pe * col[q + 3]; vol[n + 5] += pe * chim[p]; if (conta) for (let e = 0; e < 4; e++) vol[n + 6 + e] += pe * pasta[q + e]; }
      if (pasta[q] + pasta[q + 1] > 0.02) { // grana: il posto di nascita viaggia con la materia
        const hx = (x[o] + M) * VINV / 2 - 0.5, hy = x[o + 1] * VINV / 2 - 0.5, hz = (x[o + 2] + M) * VINV / 2 - 0.5, ix = Math.floor(hx), iy = Math.floor(hy), iz = Math.floor(hz);
        for (let i = 0; i < 8; i++) { const X = ix + (i & 1), Y = iy + (i >> 1 & 1), Z = iz + (i >> 2); if (X < 0 || Y < 0 || Z < 0 || X >= MX || Y >= MY || Z >= VZ / 2) continue; const pe = Math.abs(1 - (i & 1) - hx + ix) * Math.abs(1 - (i >> 1 & 1) - hy + iy) * Math.abs(1 - (i >> 2) - hz + iz), n = ((Z * MY + Y) * MX + X) * 4; gr[n] += pe * nato[o]; gr[n + 1] += pe * nato[o + 1]; gr[n + 2] += pe * nato[o + 2]; gr[n + 3] += pe; }
      }
    }
    let da = vol, a = tmp;
    for (const d of [Q, VX * Q, VX * VY * Q]) { const fine = CELLE * Q - d; for (let i = d; i < fine; i++) a[i] = 0.5 * da[i] + 0.25 * (da[i - d] + da[i + d]); [da, a] = [a, da]; }
    const { C } = this, G = u.pugno, cp = G && ['x', 'y', 'z'].map(k => u.dita.reduce((s, d) => s + d[k], 0) / 4);
    for (let p = 0; p < this.n; p++) {
      if (x[p * 3 + 1] < 0) continue;
      const o = p * 3, n = ((Math.floor((x[o + 2] + M) * VINV) * VY + Math.floor(x[o + 1] * VINV)) * VX + Math.floor((x[o] + M) * VINV)) * Q, m = da[n]; if (m < 0.05) continue;
      let c2 = 0; for (let k = p * 9; k < p * 9 + 9; k++) c2 += C[k] * C[k]; const t = 0.03 * Math.min(1, Math.max(0, 1.6 * Math.sqrt(c2) - 1.5) / 14);
      chim[p] += (da[n + 5] / m - chim[p]) * u.scambio; for (let k = 0; k < 4; k++) { col[p * 4 + k] += (da[n + 1 + k] / m - col[p * 4 + k]) * t * 0.4; pasta[p * 4 + k] += (da[n + 6 + k] / m - pasta[p * 4 + k]) * t; }
      if (G) { const l = Math.hypot(x[o] - cp[0], x[o + 1] - cp[1], x[o + 2] - cp[2]); if (u.tin && l >= 0.036) { chim[p] += (u.doseR - chim[p]) * 0.006; for (let k = 0; k < 4; k++) col[p * 4 + k] += (u.tin[k] - col[p * 4 + k]) * 0.006; } if (l < 0.036) { const r = Math.min(1, (0.036 - l) / 0.02) * 0.04; for (let k = 0; k < 4; k++) pasta[p * 4 + k] += (G[k] - pasta[p * 4 + k]) * r; if (u.tin) { chim[p] += (u.doseR - chim[p]) * r * 0.75; for (let k = 0; k < 4; k++) col[p * 4 + k] += (u.tin[k] - col[p * 4 + k]) * r * 0.75; } } }
    }
    const densita = new Uint16Array(CELLE), colore = new Uint8Array(CELLE * 4), impasto = new Uint8Array(CELLE * 4), nascita = new Uint16Array(gr.length);
    for (let i = 0; i < CELLE; i++) { const m = da[i * Q]; if (m < 1e-3) continue; densita[i] = mezzo(m / VPIENO); for (let k = 0; k < 4; k++) { colore[i * 4 + k] = Math.min(255, da[i * Q + 1 + k] / m * 255); impasto[i * 4 + k] = Math.min(255, da[i * Q + 6 + k] / m * 255); } }
    for (let i = 0; i < gr.length; i++) nascita[i] = mezzo(gr[i]);
    return { vx: VX, vy: VY, vz: VZ, densita, colore, pasta: impasto, nascita };
  }
}

// Lato pagina: stessa interfaccia di SimGPU.
export class SimCPUPagina {
  constructor() {
    this.w = new Worker(new URL('./lavoratore.js', import.meta.url), { type: 'module' });
    Object.assign(this, { nome: 'processore', livello: 'cpu', L, max: MAX, maxCorpi: MAXC, n: 0, m: BOLLE, carica: 0, epoca: 0, occupato: false });
    this.w.onmessage = ({ data }) => { this.occupato = false; this.ms = data.ms; if (data.epoca === this.epoca) { if (this.inViaggio) this.inViaggio--; else this.liberi = data.liberi; this.ricevi?.(data); } };
    this.w.onerror = e => console.error('simulazione: ' + e.message);
  }
  manda(tipo, ...a) { this.w.postMessage([tipo, ...a]); }
  vuota() { this.n = 0; this.liberi = 0; this.inViaggio = 0; this.m = BOLLE; this.carica = 0; this.epoca++; this.manda('vuota'); }
  aggiungi(l) { const k = Math.min(l.length, this.max - this.n), j = Math.min(l.length - k, this.liberi || 0); if (k + j <= 0) return 0; this.n += k; if (j) { this.liberi -= j; this.inViaggio = 3; } this.manda('aggiungi', l.slice(0, k + j)); return k + j; }
  incidi(...a) { this.inViaggio = 3; this.manda('incidi', ...a); }
  ricorda() { const k = this.copie ||= []; k.push({ n: this.n, m: this.m, liberi: this.liberi || 0 }); if (k.length > 6) k.shift(); this.manda('ricorda'); return k.length; }
  scorda(tutto) { if (!this.copie?.length) return 0; if (tutto) this.copie = []; else this.copie.pop(); this.manda('scorda', !!tutto); return this.copie.length; }
  ritorna() { const f = this.copie?.pop(); if (!f) return 0; Object.assign(this, f); this.inViaggio = 0; this.epoca++; this.manda('ritorna'); return this.copie.length; }
  togli(dito) { this.manda('togli', dito); this.inViaggio = 3; }
  libera(sotto) { this.manda('libera', sotto); this.inViaggio = 3; }
  schizzo(q) { this.manda('schizzo', q); }
  travasa(dove = 0, daMuro = false) { this.manda('travasa', dove, daMuro); }
  perlina(x, y, z, r, v) { if (this.m >= this.maxCorpi) return -1; this.manda('perlina', x, y, z, r, v); return this.m++; }
  bolla(...a) { this.manda('bolla', ...a); }
  brillantini(...a) { this.manda('brillantini', ...a); }
  set piatto(v) { this.manda('base', v, +this.muro || 0); }
  goccia(...a) { this.manda('goccia', ...a); }
  passo(dt, dita, ricevi) { if (this.occupato) return false; this.occupato = true; this.ricevi = ricevi; this.manda('passo', dt, dita, { carica: this.carica, colla: this.colla ?? 1, scambio: this.scambio ?? 0.03, spinta: this.spinta ?? 0.4, attrito: this.attrito ?? 1, pugno: this.pugno, imp: this.imp || [1, 1, 1, 1], tin: this.tin, doseR: this.doseR, giochi: this.giochi, dita }, this.epoca); return true; }
  distruggi() { this.w.terminate(); }
}
