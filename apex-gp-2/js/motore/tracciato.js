// Sala Zero, motore 1.4.0. Copia generata: si modifica in motore/ e si rilancia incorpora_motore.mjs
// Tracciato di un circuito da punti di controllo: campioni a passo costante, curvatura, vie di fuga, cordoli, traiettoria ideale, cartelli di frenata.
// new Tracciato({ id, points: [[x, z], ...], width }, regole). Convenzioni: avanti = (-sin yaw, -cos yaw); d + a sinistra; k + a sinistra. Nato in PIEGA!, usato anche da APEX GP 2 e da circuito.js.
import * as THREE from '../vendor/three.module.js';
export const REGOLE = { sampleStep: 2, kerbWidth: 1.1, kerbCurv: 1 / 260, gravelCurv: 1 / 420, runoffStraight: 9, runoffCorner: 26, runoffInside: 10, minRadius: 20, lengthScale: 1, lineMargin: 1.2, lineIterations: 500 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wrapAngle = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
export class Tracciato {
  constructor(def, regole) {
    this.C = { ...REGOLE, ...regole };
    this.def = def; this.id = def.id;
    const S = this.C.lengthScale, step = this.C.sampleStep;
    const ctrl = def.points.map(p => new THREE.Vector3(p[0] * S, 0, p[1] * S));
    const curve = new THREE.CatmullRomCurve3(ctrl, true, 'centripetal');
    curve.arcLengthDivisions = ctrl.length * 60;
    const n0 = Math.round(curve.getLength() / step);
    const sp = curve.getSpacedPoints(n0);
    let x = new Float64Array(n0), z = new Float64Array(n0);
    for (let i = 0; i < n0; i++) { x[i] = sp[i].x; z[i] = sp[i].z; }
    // leggera levigatura per eliminare spigoli della spline
    for (let pass = 0; pass < 6; pass++) {
      const x2 = new Float64Array(n0), z2 = new Float64Array(n0);
      for (let i = 0; i < n0; i++) { const a = (i - 1 + n0) % n0, b = (i + 1) % n0; x2[i] = x[i] * 0.5 + (x[a] + x[b]) * 0.25; z2[i] = z[i] * 0.5 + (z[a] + z[b]) * 0.25; }
      x = x2; z = z2;
    }
    // raggio minimo: le forcine troppo strette (punti di controllo radi) vengono "aperte"
    // con una levigatura locale finché il raggio sulla linea centrale è >= minRadius
    const minR = Math.max(this.C.minRadius, def.width / 2 + 9);
    for (let it = 0; it < 600; it++) {
      const mark = new Uint8Array(n0); let any = false;
      for (let i = 0; i < n0; i++) {
        const a = (i - 3 + n0) % n0, c = (i + 3) % n0;
        const h1 = Math.atan2(z[i] - z[a], x[i] - x[a]), h2 = Math.atan2(z[c] - z[i], x[c] - x[i]);
        const len = Math.hypot(x[i] - x[a], z[i] - z[a]) + Math.hypot(x[c] - x[i], z[c] - z[i]);
        if (Math.abs(wrapAngle(h2 - h1)) / (len / 2) > 1 / minR) { any = true; for (let j = -8; j <= 8; j++) mark[(i + j + n0) % n0] = 1; }
      }
      if (!any) break;
      const x2 = Float64Array.from(x), z2 = Float64Array.from(z);
      for (let i = 0; i < n0; i++) if (mark[i]) { const a = (i - 1 + n0) % n0, c = (i + 1) % n0; x2[i] = x[i] * 0.5 + (x[a] + x[c]) * 0.25; z2[i] = z[i] * 0.5 + (z[a] + z[c]) * 0.25; }
      x = x2; z = z2;
    }
    // ricampionamento a passo costante
    const cum = new Float64Array(n0 + 1);
    for (let i = 0; i < n0; i++) { const b = (i + 1) % n0; cum[i + 1] = cum[i] + Math.hypot(x[b] - x[i], z[b] - z[i]); }
    const L = cum[n0], N = Math.round(L / step), ds = L / N;
    const off = Math.round((((def.startOffset || 0) % L) + L) % L / ds);
    this.N = N; this.ds = ds; this.L = L; this.halfW = def.width / 2;
    const px = this.px = new Float32Array(N), pz = this.pz = new Float32Array(N);
    let seg = 0;
    for (let k = 0; k < N; k++) {
      const s = ((k + off) % N) * ds;
      while (cum[seg + 1] < s && seg < n0 - 1) seg++;
      if (cum[seg] > s) seg = 0, (() => { while (cum[seg + 1] < s) seg++; })();
      const f = (s - cum[seg]) / Math.max(1e-6, cum[seg + 1] - cum[seg]), b = (seg + 1) % n0;
      px[k] = lerp(x[seg], x[b], f); pz[k] = lerp(z[seg], z[b], f);
    }
    // tangenti, normali, yaw, curvatura
    const tx = this.tx = new Float32Array(N), tz = this.tz = new Float32Array(N), nx = this.nx = new Float32Array(N), nz = this.nz = new Float32Array(N);
    const yaw = this.yaw = new Float32Array(N), k = this.k = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = (i - 1 + N) % N, b = (i + 1) % N; let dx = px[b] - px[a], dz = pz[b] - pz[a]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      tx[i] = dx; tz[i] = dz; nx[i] = dz; nz[i] = -dx; yaw[i] = Math.atan2(-dx, -dz);
    }
    const kr = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = (i - 2 + N) % N, b = (i + 2) % N; kr[i] = wrapAngle(yaw[b] - yaw[a]) / (4 * ds); }
    this.smoothInto(kr, k, 3);
    // bounding box e centro
    let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
    for (let i = 0; i < N; i++) { mnx = Math.min(mnx, px[i]); mxx = Math.max(mxx, px[i]); mnz = Math.min(mnz, pz[i]); mxz = Math.max(mxz, pz[i]); }
    this.bbox = { mnx, mxx, mnz, mxz }; this.cx = (mnx + mxx) / 2; this.cz = (mnz + mxz) / 2; this.radius = Math.hypot(mxx - mnx, mxz - mnz) / 2;
    this.buildHash();
    this.buildRunoff();
    this.buildLine();
    this.buildMarkers();
  }
  smoothInto(src, dst, r) {
    const N = this.N;
    for (let i = 0; i < N; i++) { let s = 0; for (let j = -r; j <= r; j++) s += src[(i + j + N) % N]; dst[i] = s / (2 * r + 1); }
  }
  idx(i) { const N = this.N; return ((i % N) + N) % N; }
  buildHash() {
    this.cell = 40; this.hash = new Map();
    for (let i = 0; i < this.N; i++) {
      const key = Math.floor(this.px[i] / this.cell) + ',' + Math.floor(this.pz[i] / this.cell);
      let a = this.hash.get(key); if (!a) this.hash.set(key, a = []); a.push(i);
    }
  }
  /** campioni vicini a (x,z) entro r metri (approssimato per celle) */
  near(x, z, r, cb) {
    const c = this.cell, r0 = Math.ceil(r / c), cx = Math.floor(x / c), cz = Math.floor(z / c);
    for (let i = -r0; i <= r0; i++) for (let j = -r0; j <= r0; j++) { const a = this.hash.get((cx + i) + ',' + (cz + j)); if (a) for (const k of a) cb(k); }
  }
  /** distanza minima dalla linea centrale */
  distToCenter(x, z, r = 120) {
    let best = 1e9; this.near(x, z, r, (k) => { const d = Math.hypot(this.px[k] - x, this.pz[k] - z); if (d < best) best = d; }); return best;
  }
  buildRunoff() {
    const C = this.C, N = this.N, hw = this.halfW, ds = this.ds;
    // fattore ghiaia (curvatura media su ~±50 m)
    const ka = new Float32Array(N), absk = new Float32Array(N);
    for (let i = 0; i < N; i++) absk[i] = Math.abs(this.k[i]);
    this.smoothInto(absk, ka, Math.round(25 / ds));
    const gr = this.gravel = new Float32Array(N);
    for (let i = 0; i < N; i++) gr[i] = smoothstep(C.gravelCurv * 0.55, C.gravelCurv, ka[i]);
    // cordoli
    const kerbRaw = new Uint8Array(N), kerb = this.kerb = new Uint8Array(N);
    for (let i = 0; i < N; i++) kerbRaw[i] = absk[i] > C.kerbCurv ? 1 : 0;
    const dil = Math.round(14 / ds);
    for (let i = 0; i < N; i++) if (kerbRaw[i]) for (let j = -dil; j <= dil; j++) kerb[this.idx(i + j)] = 1;
    // spazio disponibile su ogni lato (altri tratti di pista vicini)
    const availL = new Float32Array(N).fill(1e9), availR = new Float32Array(N).fill(1e9);
    const skip = 140 / ds, L = this.L;
    for (let i = 0; i < N; i++) {
      this.near(this.px[i], this.pz[i], 90, (j) => {
        let da = Math.abs(i - j); da = Math.min(da, N - da); if (da < skip) return;
        const vx = this.px[j] - this.px[i], vz = this.pz[j] - this.pz[i];
        const lat = vx * this.nx[i] + vz * this.nz[i], lon = vx * this.tx[i] + vz * this.tz[i];
        if (Math.abs(lon) > Math.abs(lat) * 0.9 + 8) return;
        const room = Math.max(0, (Math.hypot(vx, vz) - 2 * hw) / 2 - 1.0);
        if (lat > 0) availL[i] = Math.min(availL[i], room); else availR[i] = Math.min(availR[i], room);
      });
    }
    const wantL = new Float32Array(N), wantR = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const g = gr[i], leftTurn = this.k[i] > 0;
      const outside = lerp(C.runoffStraight, C.runoffCorner, g), inside = lerp(C.runoffStraight, C.runoffInside, g);
      wantL[i] = Math.max(2.2, Math.min(leftTurn ? inside : outside, availL[i]));
      wantR[i] = Math.max(2.2, Math.min(leftTurn ? outside : inside, availR[i]));
      // lato interno di curve strette: la via di fuga non deve "ripiegarsi" oltre il centro di curvatura
      const R = 1 / Math.max(1e-5, Math.abs(this.k[i])), innerMax = Math.max(1.6, R - hw - 3);
      if (leftTurn) wantL[i] = Math.min(wantL[i], innerMax); else wantR[i] = Math.min(wantR[i], innerMax);
      if (availL[i] < C.kerbWidth + 1 || availR[i] < C.kerbWidth + 1) kerb[i] = 0;
    }
    // minimo mobile + media per muri regolari
    const minWin = (src) => { const out = new Float32Array(N), r = Math.round(16 / ds); for (let i = 0; i < N; i++) { let m = 1e9; for (let j = -r; j <= r; j++) m = Math.min(m, src[this.idx(i + j)]); out[i] = m; } return out; };
    this.runL = new Float32Array(N); this.runR = new Float32Array(N);
    this.smoothInto(minWin(wantL), this.runL, Math.round(8 / ds)); this.smoothInto(minWin(wantR), this.runR, Math.round(8 / ds));
    // lato esterno della curva -> ghiaia, interno -> erba/ghiaia leggera
    this.gravL = new Float32Array(N); this.gravR = new Float32Array(N);
    for (let i = 0; i < N; i++) { const left = this.k[i] > 0; this.gravL[i] = gr[i] * (left ? 0.35 : 1); this.gravR[i] = gr[i] * (left ? 1 : 0.35); }
  }
  /** traiettoria ideale: minimizzazione della curvatura (bilaplaciano) con vincoli di larghezza */
  buildLine() {
    const st = 3, M = Math.floor(this.N / st), A = this.C;
    const cx = new Float64Array(M), cz = new Float64Array(M), nx = new Float64Array(M), nz = new Float64Array(M), bound = new Float64Array(M), o = new Float64Array(M);
    for (let m = 0; m < M; m++) { const i = m * st; cx[m] = this.px[i]; cz[m] = this.pz[i]; nx[m] = this.nx[i]; nz[m] = this.nz[i]; bound[m] = this.halfW - A.lineMargin + (this.kerb[i] ? 0.6 : 0); }
    const P = (m, out) => { m = (m + M) % M; out[0] = cx[m] + nx[m] * o[m]; out[1] = cz[m] + nz[m] * o[m]; return out; };
    const a = [0, 0], b = [0, 0], c = [0, 0], d = [0, 0];
    for (let it = 0; it < A.lineIterations + 150; it++) {
      const bil = it >= 150;
      for (let m = 0; m < M; m++) {
        let txp, tzp;
        if (!bil) { P(m - 1, a); P(m + 1, b); txp = (a[0] + b[0]) / 2; tzp = (a[1] + b[1]) / 2; }
        else { P(m - 2, a); P(m - 1, b); P(m + 1, c); P(m + 2, d); txp = (-a[0] + 4 * b[0] + 4 * c[0] - d[0]) / 6; tzp = (-a[1] + 4 * b[1] + 4 * c[1] - d[1]) / 6; }
        const on = (txp - cx[m]) * nx[m] + (tzp - cz[m]) * nz[m];
        o[m] = clamp(o[m] + (on - o[m]) * (bil ? 0.6 : 0.8), -bound[m], bound[m]);
      }
    }
    const N = this.N, line = this.line = new Float32Array(N), tmp = new Float32Array(N);
    for (let i = 0; i < N; i++) { const m = Math.floor(i / st) % M, f = (i % st) / st; tmp[i] = lerp(o[m], o[(m + 1) % M], f); }
    this.smoothInto(tmp, line, 2);
    // curvatura della traiettoria
    const lx = new Float32Array(N), lz = new Float32Array(N), ly = new Float32Array(N), lk = new Float32Array(N);
    for (let i = 0; i < N; i++) { lx[i] = this.px[i] + this.nx[i] * line[i]; lz[i] = this.pz[i] + this.nz[i] * line[i]; }
    for (let i = 0; i < N; i++) { const p = this.idx(i - 1), n = this.idx(i + 1); ly[i] = Math.atan2(-(lx[n] - lx[p]), -(lz[n] - lz[p])); }
    const lens = new Float32Array(N);
    for (let i = 0; i < N; i++) { const p = this.idx(i - 3), n = this.idx(i + 3); let len = 0; for (let j = -3; j < 3; j++) { const q = this.idx(i + j), r = this.idx(i + j + 1); len += Math.hypot(lx[r] - lx[q], lz[r] - lz[q]); } lens[i] = len; lk[i] = wrapAngle(ly[n] - ly[p]) / Math.max(0.5, len); }
    this.lineK = new Float32Array(N); this.smoothInto(lk, this.lineK, 3);
  }
  /** cartelli di frenata 300/200/100 m prima delle staccate principali */
  buildMarkers() {
    const N = this.N, ds = this.ds, v = new Float32Array(N);
    for (let i = 0; i < N; i++) v[i] = Math.min(80, Math.sqrt(15 / Math.max(1e-5, Math.abs(this.lineK[i]))));
    for (let pass = 0; pass < 2; pass++) for (let i = N - 1; i >= 0; i--) { const n = this.idx(i + 1); v[i] = Math.min(v[i], Math.sqrt(v[n] * v[n] + 2 * 10 * ds)); }
    this.markers = [];
    const win = Math.round(60 / ds);
    for (let i = 0; i < N; i++) {
      let isMin = true; for (let j = -win; j <= win; j++) if (v[this.idx(i + j)] < v[i]) { isMin = false; break; }
      if (!isMin) continue;
      let vmax = 0; for (let j = 1; j < Math.round(320 / ds); j++) vmax = Math.max(vmax, v[this.idx(i - j)]);
      if (vmax - v[i] < 22) continue;
      let t = i; while (Math.abs(this.k[this.idx(t)]) > 1 / 220 && (i - t) * ds < 200) t--;
      const side = this.k[this.idx(i)] > 0 ? -1 : 1; // esterno curva
      for (const dist of [100, 200, 300]) {
        const j = this.idx(t - Math.round(dist / ds));
        if (Math.abs(this.k[j]) > 1 / 250) continue;
        this.markers.push({ i: j, dist, side });
      }
      i += win;
    }
  }
  /** proiezione di (x,z) sulla linea centrale; hint = indice di partenza per la ricerca locale */
  project(x, z, hint, out) {
    const N = this.N; let best = -1, bd = 1e18;
    if (hint >= 0) {
      for (let j = -30; j <= 30; j++) { const i = this.idx(hint + j), dx = x - this.px[i], dz = z - this.pz[i], d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } }
    }
    if (best < 0 || bd > 60 * 60) { bd = 1e18; for (let i = 0; i < N; i++) { const dx = x - this.px[i], dz = z - this.pz[i], d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } } }
    const i = best, dx = x - this.px[i], dz = z - this.pz[i];
    const lon = dx * this.tx[i] + dz * this.tz[i];
    out.i = i; out.d = dx * this.nx[i] + dz * this.nz[i];
    out.s = ((i * this.ds + lon) % this.L + this.L) % this.L;
    return out;
  }
  /** punto (x,z) e yaw alla distanza s lungo la pista, offset laterale d (+ sinistra) */
  pointAt(s, d, out) {
    const N = this.N; s = ((s % this.L) + this.L) % this.L;
    const fi = s / this.ds, i = Math.floor(fi) % N, j = (i + 1) % N, f = fi - Math.floor(fi);
    const nx = lerp(this.nx[i], this.nx[j], f), nz = lerp(this.nz[i], this.nz[j], f);
    out.x = lerp(this.px[i], this.px[j], f) + nx * d; out.z = lerp(this.pz[i], this.pz[j], f) + nz * d;
    out.yaw = this.yaw[i] + wrapAngle(this.yaw[j] - this.yaw[i]) * f;
    return out;
  }
  sample(arr, s) { const fi = (((s % this.L) + this.L) % this.L) / this.ds, i = Math.floor(fi) % this.N, f = fi - Math.floor(fi); return lerp(arr[i], arr[(i + 1) % this.N], f); }
  /** tipo di superficie a offset d sul campione i */
  surface(i, d) {
    const a = Math.abs(d), hw = this.halfW;
    if (a <= hw) return 0;                                    // asfalto
    if (this.kerb[i] && a <= hw + this.C.kerbWidth) return 1; // cordolo
    return (d > 0 ? this.gravL[i] : this.gravR[i]) > 0.45 ? 2 : 3;  // ghiaia / erba
  }
  wallAt(i, d) { return this.halfW + (d > 0 ? this.runL[i] : this.runR[i]); }
}
// velocità giusta in ogni punto della traiettoria: aLat, freno e spinta in m/s²; pend = pendenza per campione
export function velocita(T, { vmax, aLat, freno, spinta, pend }) {
  const N = T.N, ds = T.ds, v = new Float32Array(N), p = i => pend ? pend[i] * 8.3 : 0; for (let i = 0; i < N; i++) v[i] = Math.min(vmax, Math.sqrt(aLat / Math.max(1e-5, Math.abs(T.lineK[i]))));
  for (let g = 0; g < 2; g++) for (let i = N - 1; i >= 0; i--) { const n = (i + 1) % N; v[i] = Math.min(v[i], Math.sqrt(v[n] * v[n] + 2 * (freno + p(i)) * ds)); }
  for (let g = 0; g < 2; g++) for (let i = 0; i < N; i++) { const q = (i - 1 + N) % N; v[i] = Math.min(v[i], Math.sqrt(v[q] * v[q] + 2 * Math.max(.05, spinta * Math.max(.04, 1 - (v[q] / vmax) ** 2) - p(i)) * ds)); } return v;
}
