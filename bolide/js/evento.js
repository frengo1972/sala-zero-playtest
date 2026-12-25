// Ciò che si vede dell'evento, calcolato sulla CPU e passato alla grafica come tabelle: detriti, scia, cratere e onde nel tempo.
import { G, RT, KT, MT, aria, profilo, spessoreDetriti, lancio, Onde, cavita } from './fisica.js';
const { PI, sin, cos, min, max, sqrt, exp, hypot, atan2, cbrt, abs } = Math, lim = (v, a = 0, b = 1) => max(a, min(b, v));

// Cortina dei detriti: 400 anelli di materiale lanciati a velocità diverse, seguiti con la gravità vera della Terra sferica.
export class Detriti {
  constructor(S, tab, tabV) {
    const c = S.cratere, R = c.Dt / 2, N = this.N = 200, F = this.F = 4; Object.assign(this, { S, c, R, tab, tabV, t: 0, attivi: 0 }); const VA = this.VA = 1400, n = N * F + VA;
    for (const k of ['X', 'Y', 'U', 'V', 'm', 'x', 'T', 't0', 'viva', 'q', 'z']) this[k] = new Float64Array(n); this.n = n;
    let tot = 0; for (let f = 0; f < F; f++) for (let i = 0; i < N; i++) { const k = f * N + i, x = 0.1 + 0.9 * (i + 0.5) / N, a = (47 + [0, 5, -4, 10][f] + 8 * (1 - x)) * PI / 180, v0 = lancio(c, x * R) * [1, 0.93, 1.06, 0.84][f], vm = 2.6 * sqrt(G * R), v = c.acqua ? v0 / (1 + v0 / vm) : min(v0, S.v * 0.33);
      this.q[k] = x * R; this.X[k] = x * R; this.Y[k] = RT; this.U[k] = v * cos(a); this.V[k] = v * sin(a); this.x[k] = x; this.m[k] = (c.acqua ? x ** 5 : x * x) * [1, 0.7, 0.6, 0.4][f]; tot += this.m[k]; this.t0[k] = c.tempo * x ** 2.5; this.T[k] = c.acqua ? 0 : 2300 * exp(-((x - 0.08) * 5)); this.viva[k] = 1; }
    // vapore: solo gli impatti grandi bucano l'atmosfera e lo mandano nello spazio
    const vap = lim((c.D - (c.acqua ? 12000 : 2500)) / 15000), Vm = min(0.42 * S.v, 9500);
    for (let i = 0; i < VA; i++) { const k = N * F + i, j = (i + 0.5) / VA, w = i * 0.61803 % 1, a = (89 - j * 74) * PI / 180, v = Vm * (0.35 + 0.65 * sin(a) ** 2) * (0.12 + 0.88 * w) * (0.4 + 0.6 * vap); this.X[k] = 0.02 * R + j * R * 0.2; this.Y[k] = RT; this.U[k] = v * cos(a); this.V[k] = v * sin(a); this.x[k] = 1.6 + j * 0.8 + w * 0.3; this.m[k] = tot * 0.42 / VA * vap * cos(a) * (1.6 - 1.4 * w); this.t0[k] = c.tempo * 0.06 * (1 - w); this.T[k] = 5200; this.viva[k] = vap > 0 ? 1 : 0; }
    this.tot = tot; if (c.acqua) this.bagnato = new Float32Array(512); this.Rm = R * 1.3; this.Zm = R * 0.5; this.arrivo = { r: R, v: 0, forza: 0 };
    for (let i = 0; i < tabV.w; i++) tabV.d[i * 4] = lancio(c, (i + 0.5) / tabV.w * R); tabV.manda();
  }
  foto() { const f = {}; for (const k of ['X', 'Y', 'U', 'V', 'viva', 'q', 'z', 'bagnato']) if (this[k]) f[k] = this[k].slice(); for (const k of ['t', 'attivi', 'Rm', 'Zm']) f[k] = this[k]; f.arrivo = { ...this.arrivo }; return f; }
  riprendi(f) { for (const k in f) ArrayBuffer.isView(f[k]) ? this[k].set(f[k]) : this[k] = f[k]?.r !== undefined ? { ...f[k] } : f[k]; }
  passo(dt) {
    if (dt <= 0) return; const { X, Y, U, V, t0, viva, n } = this, GM = G * RT * RT, sub = min(12, max(1, Math.ceil(dt / max(0.02 * this.c.tempo, 0.02)))), h = dt / sub, freno = this.c.acqua ? [0, G * h / 210, G * h / 105, G * h / 55] : null; let sr = 0, sv = 0, sm = 0;
    for (let s = 0; s < sub; s++) { this.t += h; for (let k = 0; k < n; k++) if (viva[k] && this.t > t0[k]) { const r2 = X[k] * X[k] + Y[k] * Y[k], r = sqrt(r2), g = GM / (r2 * r); U[k] -= X[k] * g * h; V[k] -= Y[k] * g * h; if (freno) { const q = 1 / (1 + (freno[k / this.N | 0] || 0) * exp((RT - r) / 8000)); U[k] *= q; V[k] *= q; } X[k] += U[k] * h; Y[k] += V[k] * h; if (hypot(X[k], Y[k]) < RT) { viva[k] = 0; const a = RT * atan2(X[k], Y[k]), m = this.m[k]; if (this.bagnato) { const i = sqrt(a / (this.R * 26)) * 511 | 0; if (i < 512) for (let j = max(0, i - 12); j < min(512, i + 13); j++) this.bagnato[j] += m * exp(-(((j - i) / 6) ** 2)) / (this.tot * (a / this.R + 0.2) * (0.2 + a / this.R * 0.05)); } sr += a * m; sv += hypot(U[k], V[k]) * m; sm += m; } } }
    const A = this.arrivo; if (sm > 0) { const q = 1 - exp(-dt / (0.4 * this.c.tempo)); A.r += (sr / sm - A.r) * q; A.v += (sv / sm - A.v) * q; A.forza += (1 - A.forza) * q; } else A.forza *= exp(-dt / (0.5 * this.c.tempo));
  }
  disegna() {
    const { X, Y, t0, viva, n, m, x, T, tab, N, F, q, z, R } = this, { w, h, d } = tab; let rm = R * 1.2, zm = R * 0.3, vivi = 0; const raffredda = exp(-this.t / (this.c.tempo * 2.2)), raffVap = exp(-this.t / (this.c.tempo * 6));
    for (let k = 0; k < n; k++) if (viva[k] && this.t > t0[k]) { q[k] = RT * atan2(X[k], Y[k]); z[k] = hypot(X[k], Y[k]) - RT; vivi++; rm = max(rm, q[k]); zm = max(zm, z[k]); } else z[k] = -1;
    this.attivi = vivi; this.Rm = min(max(rm * 1.08, this.Rm * 0.985), 1.9e7); this.Zm = max(zm * 1.1, this.Zm * 0.985); d.fill(0); if (!vivi) return; const sx = w / this.Rm, sy = h / this.Zm, vol = this.Rm / w * this.Zm / h * 2 * PI;
    const metti = (a, b, M, xx, TT) => { const u = a * sx - 0.5, v = b * sy - 0.5, i = Math.floor(u), j = Math.floor(v), p = u - i, o = v - j; const D = M * R ** 3 / (vol * max(a, 0.5 / sx) * this.tot); for (let e = 0; e < 4; e++) { const I = i + (e & 1), J = j + (e >> 1); if (I < 0 || J < 0 || I >= w || J >= h) continue; const W = D * ((e & 1) ? p : 1 - p) * ((e >> 1) ? o : 1 - o), g = (J * w + I) * 4; d[g] += W; d[g + 1] += W * xx; d[g + 2] += W * TT; } };
    const linea = (a, b, k1) => { if (z[a] < 0) return; const c = b >= 0 && z[b] >= 0, l = c ? min(14, Math.ceil(max(abs(q[a] - q[b]) * sx, abs(z[a] - z[b]) * sy))) || 1 : 1; for (let i = 0; i < l; i++) { const f = (i + 0.5) / l; c ? metti(q[a] + (q[b] - q[a]) * f, z[a] + (z[b] - z[a]) * f, m[a] / l, x[a] + (x[b] - x[a]) * f, T[a] * k1) : metti(q[a], z[a], m[a], x[a], T[a] * k1); } };
    for (let f = 0; f < F; f++) for (let i = 0; i < N; i++) linea(f * N + i, i < N - 1 ? f * N + i + 1 : -1, raffredda);
    // rientro lontano: i detriti velocissimi che ricadono nell'aria la rendono rovente
    for (let k = 0; k < N * F; k++) if (z[k] > 0 && z[k] < 9e4 && hypot(this.U[k], this.V[k]) > 2500) metti(q[k], z[k], m[k] * 0.3, x[k], 1900);
    for (let k = N * F; k < n; k++) linea(k, -1, raffVap);
    // sfuma: due passate per asse
    const b = this.b ||= new Float32Array(d.length); for (let g = 0; g < 2; g++) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = (j * w + i) * 4, a = i ? o - 4 : o, c = i < w - 1 ? o + 4 : o; for (let e = 0; e < 3; e++) b[o + e] = d[o + e] * 0.5 + (d[a + e] + d[c + e]) * 0.25; } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = (j * w + i) * 4, a = j ? o - w * 4 : o, c = j < h - 1 ? o + w * 4 : o; for (let e = 0; e < 3; e++) d[o + e] = b[o + e] * 0.5 + (b[a + e] + b[c + e]) * 0.25; } }
    for (let o = 0; o < d.length; o += 4) { const D = d[o]; if (D > 0) { const k = min(D * 9, 3) / D; d[o] *= k; d[o + 1] *= k; d[o + 2] *= k; } } tab.manda();
  }
}

// Scia: ogni tratto del percorso ricorda quando è passato l'asteroide e quanta energia ha lasciato.
export class Scia {
  constructor(S, tab, dir) { const P = S.ingresso.percorso, alti = P.filter(p => p.h < 9.5e4), a = alti[0] || P[0], b = P[S.ingresso.inAria ? P.findIndex(p => p.t >= 0) : P.length - 1] || P[P.length - 1]; Object.assign(this, { S, tab, P, dir }); const ult = S.ingresso.inAria ? P[P.length - 1] : b;
    this.punto = p => [-dir[0] * p.x, p.h - p.x * p.x / (2 * RT), -dir[1] * p.x]; this.A = this.punto(a); this.B = this.punto(ult); this.ta = a.t; this.tb = ult.t; this.camp = []; let i = 0; const n = tab.w, asse = this.B.map((v, k) => v - this.A[k]), L2 = asse.reduce((s, v) => s + v * v, 0); this.L = sqrt(L2);
    const lungo = this.lungo = p => this.punto(p).reduce((s, v, k) => s + (v - this.A[k]) * asse[k], 0) / L2;
    // La traiettoria vera è curva: ogni tratto ricorda di quanto si scosta dalla corda A-B, lungo la normale nel piano verticale.
    const u = asse.map(v => v / this.L), o = hypot(u[0], u[2]) || 1, N = this.N = [-u[1] * u[0] / o, o, -u[1] * u[2] / o], scosta = p => this.punto(p).reduce((s, v, k) => s + (v - this.A[k]) * N[k], 0); this.curva = 0;
    for (let j = 0; j < n; j++) { const s = (j + 0.5) / n; while (i < P.length - 2 && lungo(P[i + 1]) < s) i++; const u = lungo(P[i]), v = lungo(P[i + 1]), f = lim((s - u) / max(v - u, 1e-9)), mix = k => P[i][k] + (P[i + 1][k] - P[i][k]) * f, h = mix('h'), pr = 101325 * exp(-h / 7300) + 1; this.camp.push({ t: mix('t'), h, r: lim(0.055 * sqrt(max(mix('q'), 0) / pr), S.L, 0.12 * this.L), q: mix('q'), T: 0, s: scosta(P[i]) + (scosta(P[i + 1]) - scosta(P[i])) * f }); const c = this.camp[j], pc = 0.00012 * mix('v') ** 2 * sqrt(max(1e-9, aria(h))); c.T = pc > 6 ? min(5600, 900 + 5600 * lim(pc / 3500) ** 0.4) : 0; tab.d[(n + j) * 4] = c.s; this.curva = max(this.curva, abs(c.s)); }
    this.qm = max(...this.camp.map(c => c.q)); this.largo = 1; }
  disegna(t) { const d = this.tab.d, qui = this.dove(t); let m = 1; this.testa = qui.fine ? 9 : qui.p.reduce((s, v, k) => s + (v - this.A[k]) * (this.B[k] - this.A[k]), 0) / this.L ** 2; this.camp.forEach((c, i) => { const e = max(0, t - c.t), o = i * 4; /* davanti alla testa taglia lo shader */ const k = sqrt(c.q / this.qm), R = c.r * (0.25 + 0.75 * min(1, sqrt(e / 1.5))) + 14 * e ** 0.7 * (1 + c.h / 2.5e4) * (0.35 + 0.65 * k), den = c.h > 7e4 ? 0.15 : 1; d[o] = 1.5 / R * den * lim(k * 2.4, 0.08, 1) * min(1, c.r * 9 / R) * exp(-e / 700) * (this.S.ingresso.inAria && !this.S.ingresso.radente && c.t > 0 ? exp(-c.t / 0.3) : 1); d[o + 1] = R; d[o + 2] = c.T * exp(-e / (0.25 + 1.6 * k)); d[o + 3] = min(e * 4, c.r * 2.5) * lim(e / 20); m = max(m, R); }); this.largo = m; this.tab.manda(); }
  // posizione e velocità dell'asteroide; prima dell'atmosfera viaggia in linea retta
  dove(t) { const P = this.P, n = P.length, a = P[0]; if (t <= a.t) { const e = a.t - t, p = this.punto(a), q = this.punto(P[min(n - 1, 4)]), l = hypot(...q.map((v, i) => v - p[i])), u = q.map((v, i) => (v - p[i]) / l); return { p: p.map((v, i) => v - u[i] * a.v * e), via: u, v: a.v, h: a.h + e * a.v * -u[1], q: 0, r: this.S.L / 2 }; }
    let i = this.i || 0; if (P[i].t > t) i = 0; while (i < n - 2 && P[i + 1].t < t) i++; this.i = i; const f = lim((t - P[i].t) / max(P[i + 1].t - P[i].t, 1e-6)), A = this.punto(P[i]), B = this.punto(P[i + 1]), l = hypot(...B.map((v, k) => v - A[k])) || 1, m = k => P[i][k] + (P[i + 1][k] - P[i][k]) * f; return { p: A.map((v, k) => v + (B[k] - v) * f), via: B.map((v, k) => (v - A[k]) / l), v: m('v'), h: m('h'), q: m('q'), r: m('r'), fine: t > P[n - 1].t }; }
}

// Suolo: tabella di quote, detriti, calore e schiuma in funzione della distanza dal centro.
export class Suolo {
  constructor(S, tab) { const c = S.cratere; Object.assign(this, { S, c, tab, fermo: false }); this.R = c ? (c.acqua ? c.Dt * 13 : c.D / 2) : 1; this.max = c ? (c.acqua ? c.Dt * 13 : c.D * 5) : 1; if (c?.acqua) this.onde = new Onde(c, S.fondale); tab.d.fill(0); tab.manda(); }
  raggio(t) { const c = this.c; if (!c || t <= 0) return 0; if (c.acqua) return 1; const k = min(1, t / c.tempo) ** 0.4, u = lim((t - c.tempo) / c.assesta), s = u * u * (3 - 2 * u); return c.Dt / 2 * k * (1 - s) + c.D / 2 * s; }
  altezza(r) { const { tab, max: M, c } = this; if (!c || r >= M) return 0; const u = sqrt(r / M) * 511, i = min(510, u | 0), f = u - i; return tab.d[i * 4] * (1 - f) + tab.d[i * 4 + 4] * f; }
  aggiorna(t, det) {
    const { c, tab, S } = this; if (!c || t <= 0 || this.fermo) return; const d = tab.d;
    if (c.acqua) { const o = this.onde, e = t - c.tempo, h = e > 0 ? o.calcola(e) : null, k = min(1, t / c.tempo) ** 0.42, Rk = c.Dt / 2 * k, pr = min(c.dT, S.fondale);
      for (let i = 0; i < 512; i++) { const r = (i / 511) ** 2 * this.max, x = r / Rk; let y; if (h) { const u = sqrt(min(r / o.Rmax, 1)) * (o.nr - 1), a = min(o.nr - 2, u | 0); y = h[a] + (h[a + 1] - h[a]) * (u - a); } else y = pr * k * cavita(x); d[i * 4] = y; }
      const bag = det?.bagnato, vita = exp(-max(e, 0) / (c.tempo * 22));
      for (let i = 0; i < 512; i++) { const r = (i / 511) ** 2 * this.max, x = r / Rk, a = max(0, i - 1), b = min(511, i + 1), dr = ((b / 511) ** 2 - (a / 511) ** 2) * this.max, pend = abs(d[b * 4] - d[a * 4]) / dr;
        const s = r / (c.Dt / 2), sch = e > 0 ? max(0.72 * exp(-max(0, s - 1.25) * 2.2), bag ? 1 - exp(-bag[i] * 1.6) : 0) * vita + lim((pend - 0.16) * 2.2) : 0.35 * (x < 1 ? 1 : 0) + exp(-(((x - 1.12) / 0.2) ** 2)) + lim((pend - 0.3) * 1.5) * 0.6; d[i * 4 + 1] = 0; d[i * 4 + 2] = 0; d[i * 4 + 3] = lim(sch); } }
    else { const caduta = lim((t - c.tempo) / (c.tempo * 2.5)), fr = 1 + 5 * lim((t - c.tempo * 0.6) / (c.tempo * 5)), T = 1650 * exp(-t / (c.tempo * 26));
      for (let i = 0; i < 512; i++) { const r = (i / 511) ** 2 * this.max, x = r / (c.D / 2); d[i * 4] = profilo(c, r, t); d[i * 4 + 1] = r > this.raggio(t) * 0.97 && x < fr ? spessoreDetriti(c, r) * caduta : 0; d[i * 4 + 2] = T * exp(-((r / (this.raggio(t) * 0.62)) ** 4)) * lim(S.v / 9000); }
      if (t > c.tempo * 90 && t > c.tempo + c.assesta * 1.1) this.fermo = true; }
    tab.manda();
  }
}
export const raggioPalla = E => 55 * (E / KT) ** 0.4;
