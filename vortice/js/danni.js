// Edifici fatti di pezzi, alberi, pali e balle: cedono quando la pressione del vento supera la loro tenuta, poi volano.
//
// Tenuta: velocità attesa di danno della scala Fujita migliorata, diversa da edificio a edificio (chiodi, età, manutenzione).
//   cede se ½ρV²·C > ½ρV₀², con C che cresce quando il vento entra da un varco già aperto
// Volo: a = g + ½ρA|u|²/m · (Cn(û·n)n + Cd û), u vento relativo, n normale del pezzo. Il numero di Tachikawa ½ρV²A/(mg) dice se vola.
import { G, RHO } from './tornado.js';
import { quota } from './mondo.js';
const mph = .44704, W = [0, 0, 0, 0], cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const FORME = ['cubo', 'timpano', 'cilindro', 'cono'];
const BI = [.62, .61, .57], RS = [.23, .042, .030], GR = [.44, .45, .45], LEG = [.30, .22, .14], TE = [.095, .088, .085];

export class Danni {
  constructor(mondo, maxD) {
    this.M = mondo; this.maxD = maxD; this.eventi = []; this.pezzi = []; this.solidi = []; this.st = {}; this.dy = {}; for (const f of FORME) this.st[f] = [];
    this.rotori = []; for (const f of mondo.fattorie) this.fattoria(f); mondo.balle.forEach((b, i) => { const y = quota(b.x, b.z) + .75, c = Math.cos(b.a), s = Math.sin(b.a); this.pezzo(null, 'cilindro', [b.x - s * .75, y, b.z + c * .75], [[c, 0, s], [s, 0, -c], [0, 1, 0]], [1.5, 1.5, 1.5], [.36, .27, .125], 15, 34 * (0.9 + (i % 7) * .04), 320, 2.2, { asse: 1 }); });
    for (const f of FORME) { const a = this.st[f] = new Float32Array(this.st[f].flat()); this.dy[f] = new Float32Array(maxD * 16); a.sporco = true; }
    this.copia = Object.fromEntries(FORME.map(f => [f, this.st[f].slice()])); this.volanti = []; this.azzera();
  }
  azzera() {
    for (const f of FORME) { this.st[f].set(this.copia[f]); this.st[f].sporco = true; } for (const p of this.pezzi) p.su = true; for (const f of this.M.fattorie) { f.persi = 0; f.vmax = 0; f.aperta = 0; }
    for (const a of this.M.alberi) { a.foglie = 1; a.giu = 0; a.cade = 0; } for (const p of this.M.pali) { p.giu = 0; p.cade = 0; } this.volanti.length = 0; this.caduti = 0; this.conto = 0; this.filiNuovi = true; this.alberiNuovi = true;
  }
  // centro, assi, misure, tinta, materiale, tenuta (m/s), massa, area
  pezzo(f, forma, o, B, s, tinta, mat, res, massa, area, extra) {
    const [a, b, c] = B, r = [a[0] * s[0], b[0] * s[1], c[0] * s[2], o[0], a[1] * s[0], b[1] * s[1], c[1] * s[2], o[1], a[2] * s[0], b[2] * s[1], c[2] * s[2], o[2], tinta[0], tinta[1], tinta[2], -mat]; const L = this.st[forma];
    L.push(r); if (res < 1e3) this.pezzi.push({ f, forma, i: L.length - 1, o, B, s, tinta, mat, res, massa, area, su: true, ...extra });
  }
  fattoria(f) {
    const ca = Math.cos(f.a), sa = Math.sin(f.a), R = f.robusta, MAI = 1e9, P = (u, y, v) => [f.x + ca * u - sa * v, f.y + y, f.z + sa * u + ca * v], X = [ca, 0, sa], Y = [0, 1, 0], Z = [-sa, 0, ca], B0 = [X, Y, Z], g = this;
    const inc = t => { const c = Math.cos(t), s = Math.sin(t); return [[X[0] * c, s, X[2] * c], [-X[0] * s, c, -X[2] * s], Z]; };
    const box = (u, y, v, s, t, m, r = MAI, d = 25, e) => g.pezzo(f, 'cubo', P(u, y, v), B0, s, t, m, r * mph * R, Math.max(4, s[0] * s[1] * s[2] * 0 + d), Math.max(s[0] * s[1], s[1] * s[2], s[0] * s[2]), e);
    const solido = (u, v, lx, lz) => { const p = P(u, 0, v); g.solidi.push({ x: p[0], z: p[2], a: f.a, lx: lx / 2, lz: lz / 2, f }); };
    // muro diviso in lastre; `lungo` è 'z' o 'x', con finestre su richiesta
    const muro = (u, v, lungo, L, h0, h1, n, col, mat, r, fin) => { for (let i = 0; i < n; i++) { const q = -L / 2 + (i + .5) * L / n, w = L / n, uu = lungo === 'x' ? u + q : u, vv = lungo === 'z' ? v + q : v, h = h1 - h0, s = lungo === 'z' ? [.16, h, w] : [w, h, .16], y = (h0 + h1) / 2; box(uu, y, vv, s, col, mat, r + (i * 7 % 5) * 2.5, 38 * w * h * .16 * 6); if (fin && fin[i]) { const lw = fin[i] === 2 ? 1.0 : .95, lh = fin[i] === 2 ? 2.05 : 1.35, yy = fin[i] === 2 ? h0 + 1.06 : y + .12, est = Math.sign(lungo === 'z' ? u : v) || 1, S = (k, t) => lungo === 'z' ? [t, lh + k, lw + k] : [lw + k, lh + k, t], O = d => lungo === 'z' ? [uu + est * d, yy, vv] : [uu, yy, vv + est * d]; const gr = { con: [f.i, uu, y, vv] }; box(...O(.075), S(.2, .06), [.66, .65, .62], 0, r, 6, gr); box(...O(.082), S(-.03, .06), [.02, .019, .018], 17, r, 5, gr); box(...O(.118), S(0, .04), fin[i] === 2 ? [.10, .055, .035] : [1, 1, 1], fin[i] === 2 ? 4 : 5, Math.min(r, 96), 8, gr); if (fin[i] === 1) { box(...O(.13), lungo === 'z' ? [.025, .05, lw] : [lw, .05, .025], [.66, .65, .62], 0, Math.min(r, 96), 1, gr); if (h1 - h0 < 3) for (const d of [-1, 1]) { const oo = O(.09); lungo === 'z' ? oo[2] += d * (lw / 2 + .30) : oo[0] += d * (lw / 2 + .30); box(...oo, lungo === 'z' ? [.045, lh + .1, .36] : [.36, lh + .1, .045], f.scuro, 4, 82, 4); } } } } };
    const falda = (u0, y0, u1, y1, v, Lz, nz, nx, col, mat, r, sp = .1, mas = 14) => { const t = Math.atan2(y1 - y0, u1 - u0), l = Math.hypot(u1 - u0, y1 - y0), B = inc(t); if (B[1][1] < 0) { B[1] = B[1].map(x => -x); B[2] = B[2].map(x => -x); } for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const q = (i + .5) / nx, vv = v - Lz / 2 + (k + .5) * Lz / nz, bordo = k === 0 || k === nz - 1 || i === 0; g.pezzo(f, 'cubo', P(u0 + (u1 - u0) * q, y0 + (y1 - y0) * q, vv), B, [l / nx + .02, sp, Lz / nz + .01], col, mat, (r + (bordo ? 0 : 14) + (i * 5 + k * 3) % 6) * mph * R, mas * l / nx * Lz / nz, l / nx * Lz / nz, { tetto: 1 }); } };
    // ---- Casa ----
    const c1 = f.tinta < .55 ? BI : f.tinta < .75 ? [.55, .50, .36] : [.36, .43, .45]; f.scuro = f.tinta < .3 ? [.02, .035, .03] : f.tinta < .6 ? [.13, .03, .025] : [.03, .04, .065]; const L = 11.2, H = 5.5;
    box(0, .12, 0, [8.3, .9, L + .3], [.33, .32, .30], 6); box(0, .62, 0, [7.9, .1, L - .1], LEG, 4); box(0, 3.05, 0, [7.6, .18, L - .3], LEG, 4, 158, 400); box(0, 1.8, 1.1, [7.6, 2.4, .12], [.50, .47, .41], 0, 172, 160); box(-.6, 1.8, -2.4, [.12, 2.4, 6.2], [.45, .47, .44], 0, 172, 140); box(-1.2, 1.05, 3.3, [.9, .8, 2.0], [.16, .07, .05], 0, 135, 45); box(2.2, 1.0, -3.8, [1.9, .5, 1.5], [.45, .42, .38], 0, 120, 30);
    muro(4, 0, 'z', L, .58, 3.05, 5, c1, 1, 158, [1, 0, 2, 0, 1]); muro(-4, 0, 'z', L, .58, 3.05, 5, c1, 1, 158, [1, 1, 0, 2, 1]); muro(4, 0, 'z', L, 3.05, H, 5, c1, 1, 136, [1, 0, 1, 0, 1]); muro(-4, 0, 'z', L, 3.05, H, 5, c1, 1, 136, [0, 1, 0, 1, 0]);
    for (const s of [-1, 1]) { muro(0, s * L / 2, 'x', 8, .58, 3.05, 3, c1, 1, 158, [1, 0, 1]); muro(0, s * L / 2, 'x', 8, 3.05, H, 3, c1, 1, 136, [1, 0, 1]); g.pezzo(f, 'timpano', P(0, H, s * L / 2), [Z, Y, X.map(x => -x)], [.16, 2.95, 8.1], c1, 1, 104 * mph * R, 180, 11); box(0, H + 1.1, s * (L / 2 + .1), [.7, .9, .06], [.62, .62, .6], 0, 110, 6); }
    falda(4.65, H - .38, 0, H + 3.02, 0, L + .9, 6, 2, TE, 2, 98); falda(-4.65, H - .38, 0, H + 3.02, 0, L + .9, 6, 2, TE, 2, 98); box(0, H + 3.07, 0, [.3, .08, L + .9], TE, 2, 95, 20);
    for (let k = 0; k < 5; k++) box(-1.7, H + .9 + k * .62, -2.4, [.75, .62, .95], [.21, .075, .05], 7, 118 - k * 5, 260);
    // veranda
    box(5.35, .42, 0, [2.5, .16, 8.4], [.34, .33, .31], 4, 125, 120); for (const v of [-4, -1.35, 1.35, 4]) box(6.4, 1.75, v, [.14, 2.5, .14], BI, 0, 92, 14); falda(6.95, 2.95, 4.05, 3.6, 0, 8.9, 4, 1, TE, 2, 82, .09, 13); for (const v of [-2.7, 2.7]) box(6.4, 1.15, v, [.06, .07, 2.6], BI, 0, 88, 5); for (let k = 0; k < 24; k++) { const v = (k < 12 ? -4 : 1.5) + (k % 12) * .225; box(6.4, .82, v, [.035, .62, .035], BI, 0, 88, 1); } for (let k = 0; k < 2; k++) box(6.85 + k * .32, .26 - k * .17, 0, [.34, .17, 2.1], [.33, .32, .30], 6);
    solido(0, 0, 8.4, L + .4); f.casa = P(6, 0, 0); f.rifugio = P(-11, 0, 9);
    // rifugio interrato: è lì che vanno gli abitanti
    box(-11, .25, 9, [2.6, .9, 2.0], [.36, .35, .33], 6); const B = inc(.42); for (const s of [-1, 1]) g.pezzo(f, 'cubo', P(-10.6, .82, 9 + s * .48), B, [2.0, .07, .92], [.12, .16, .13], 0, MAI, 40, 1.8);
    // ---- Fienile ----
    { const u0 = -26, v0 = 22, Lz = 18, w = 11, h = 4.6, col = f.tinta > .8 ? [.40, .39, .37] : RS, T = GR; const m2 = (u, v, lungo, L, h0, h1, n, r) => { for (let i = 0; i < n; i++) { const q = -L / 2 + (i + .5) * L / n; if (lungo === 'x' && u > -1e3 && Math.abs(q) < 1.9 && v > 0 && h0 < 1) continue; const s = lungo === 'z' ? [.1, h1 - h0, L / n] : [L / n, h1 - h0, .1]; box(u0 + u + (lungo === 'x' ? q : 0), (h0 + h1) / 2, v0 + v + (lungo === 'z' ? q : 0), s, col, 4, r + (i * 3 % 5) * 2, 22 * L / n * (h1 - h0)); } };
      m2(w / 2, 0, 'z', Lz, 0, h, 7, 97); m2(-w / 2, 0, 'z', Lz, 0, h, 7, 97); for (const s of [-1, 1]) { m2(0, s * Lz / 2, 'x', w, 0, h, 6, 97); const lar = [[h, h + 2.7, w * .98], [h + 2.7, h + 4.1, w * .60]]; box(u0, h + 1.35, v0 + s * Lz / 2, [w * .80, 2.7, .1], col, 4, 93, 300); g.pezzo(f, 'timpano', P(u0, h + 2.65, v0 + s * Lz / 2), [Z, Y, X.map(x => -x)], [.1, 1.75, w * .70], col, 4, 90 * mph * R, 90, 5); for (const q of [-1, 1]) g.pezzo(f, 'timpano', P(u0 + q * w * .39, h - .02, v0 + s * Lz / 2), [Z, Y, X.map(x => -x)], [.095, 2.72, w * .215], col, 4, 93 * mph * R, 40, 3); box(u0, h + 2.0, v0 + s * (Lz / 2 + .07), [1.5, 1.6, .06], BI, 4, 84, 20); }
      for (const q of [-1, 1]) { box(u0 + q * 2.95, 1.95, v0 + Lz / 2 + .12, [2.0, 3.8, .09], col, 4, 83, 90); for (const [a, b, c, d] of [[2.95, .15, 2.0, .16], [2.95, 3.75, 2.0, .16], [2.03, 1.95, .16, 3.8], [3.87, 1.95, .16, 3.8]]) box(u0 + q * a, b, v0 + Lz / 2 + .18, [c, d, .04], BI, 0, 83, 5); }
      for (const q of [-1, 1]) { falda(u0 + q * (w / 2 + .35), h - .35, u0 + q * w * .30, h + 2.75, v0, Lz + .8, 7, 1, T, 3, 74, .05, 6); falda(u0 + q * w * .305, h + 2.72, u0, h + 4.45, v0, Lz + .8, 7, 1, T, 3, 78, .05, 6); }
      for (let k = 0; k < 7; k++) box(u0 + (k % 3 - 1) * 2.6, 1.0, v0 - 5 + k * 1.1, [2.4, 1.8, 1.0], [.34, .26, .12], 15, 118, 220); for (const v of [-6, 0, 6]) for (const u of [-3, 3]) box(u0 + u, h / 2, v0 + v, [.24, h, .24], LEG, 4, 116, 90); solido(u0, v0, w + .4, Lz + .4); }
    // ---- Silo, bidoni del grano, capanno, serbatoio ----
    const cil = (u, y, v, d, h, col, mat, r, mas, forma = 'cilindro') => g.pezzo(f, forma, P(u, y, v), B0, [d, h, d], col, mat, r * mph * R, mas, d * h); for (let k = 0; k < 4; k++) cil(-36, k * 3.6, 12, 4.6, 3.6, [.40, .395, .38], 6, 138 - k * 6, 5200); cil(-36, 14.4, 12, 4.7, 1.9, GR, 3, 96, 260, 'cono'); solido(-36, 12, 4.2, 4.2);
    for (const v of [2, -6.5]) { cil(-38, .0, v, 6.6, 2.4, GR, 3, 104, 380); cil(-38, 2.4, v, 6.6, 2.4, GR, 3, 98, 330); cil(-38, 4.8, v, 6.8, 1.9, GR, 3, 92, 210, 'cono'); solido(-38, v, 5.8, 5.8); }
    { const u0 = -14, v0 = -22, m3 = [.27, .30, .29]; for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) { box(u0 + s * 3, 1.4, v0 - 2.9 + k * 2.9, [.05, 2.8, 2.88], m3, 3, 86 + k * 3, 60); } box(u0, 1.4, v0 + s * 4.35, [6, 2.8, .05], m3, 3, 88, 120); falda(u0 + s * 3.3, 2.7, u0, 3.7, v0, 9.2, 4, 1, GR, 3, 70, .04, 6); g.pezzo(f, 'timpano', P(u0, 2.8, v0 + s * 4.35), [Z, Y, X.map(x => -x)], [.05, .95, 6], m3, 3, 84 * mph * R, 25, 3); } solido(u0, v0, 6.2, 8.9); }
    { const c = P(-4, 1.15, -15), Bh = [Y, X, Z.map(x => -x)]; g.pezzo(f, 'cilindro', [c[0] - X[0] * 1.6, c[1], c[2] - X[2] * 1.6], Bh, [1.15, 3.2, 1.15], [.62, .62, .60], 0, 112 * mph * R, 420, 3.6); for (const u of [-1, 1]) box(-4 + u, .3, -15, [.25, .65, 1.0], [.33, .32, .3], 6); }
    // ---- Girandola del pozzo ----
    { const u0 = 8, v0 = -17, h = 11; for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const p = P(u0 + a * 1.1, 0, v0 + b * 1.1), q = P(u0 + a * .18, h, v0 + b * .18), d = [0, 1, 2].map(i => q[i] - p[i]), l = Math.hypot(...d), y = d.map(x => x / l), x0 = [y[1], -y[0], 0], lx = Math.hypot(...x0), x = x0.map(k => k / lx), z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; g.pezzo(f, 'cubo', [0, 1, 2].map(i => (p[i] + q[i]) / 2), [x, y, z], [.07, l, .07], GR, 0, 116 * mph * R, 60, .8); } for (let k = 1; k < 6; k++) { const w = 2.2 * (1 - k / 6 * .84); for (const s of [-1, 1]) { box(u0 + s * w / 2, k * 1.8, v0, [.04, .04, w], GR, 0, 114, 5); box(u0, k * 1.8, v0 + s * w / 2, [w, .04, .04], GR, 0, 114, 5); } } this.rotori.push({ f, p: P(u0, h + .35, v0), a: 0, w: 0, res: 100 * mph * R, su: true, dir: 0 }); }
    // recinto lungo la strada
    for (let k = -9; k <= 9; k++) { if (Math.abs(k * 3.2 - 12) < 5) continue; box(38, .55, k * 3.2, [.10, 1.2, .10], BI, 0, 95, 8); if (Math.abs(k * 3.2 + 1.6 - 12) > 5) for (const y of [.45, .95]) box(38, y, k * 3.2 + 1.6, [.04, .13, 3.2], BI, 0, 88, 6); }
  }
  stacca(p, v, su = 2) {
    p.su = false; const L = this.st[p.forma]; L.fill(0, p.i * 16, p.i * 16 + 15); L.sporco = true; if (p.f) { p.f.persi++; p.f.aperta = Math.min(1, p.f.aperta + .02); }
    this.conto++; this.lancia({ forma: p.forma, o: [...p.o], B: p.B.map(x => [...x]), s: p.s, tinta: p.tinta, mat: p.mat, massa: p.massa, area: p.area, asse: p.asse }, v, su);
    if (p.massa > 30 && p.mat !== 15) { const n = Math.min(4, 1 + p.area * .3 | 0); for (let i = 0; i < n; i++) { const l = .5 + Math.random() * 1.6, s = p.mat === 3 ? [l, .01, .5] : p.mat === 2 ? [.35, .015, .3] : p.mat === 7 ? [.2, .08, .1] : [l, .035, .12]; this.lancia({ forma: 'cubo', o: p.o.map(x => x + (Math.random() - .5) * 1.2), B: p.B.map(x => [...x]), s, tinta: p.mat === 1 ? LEG : p.tinta, mat: p.mat === 1 ? 4 : p.mat, massa: p.mat === 7 ? 3 : Math.max(.6, l * .12 * .035 * 480), area: Math.max(s[0] * s[2], .02) }, v, su * 1.5); } }
  }
  lancia(p, v, su) {
    if (this.volanti.length >= this.maxD) { let k = this.volanti.findIndex(x => x.fermo > 0); if (k < 0) k = 0; this.volanti.splice(k, 1); }
    p.v = [v[0] * .12 + (Math.random() - .5) * 2, su * (.6 + Math.random()), v[2] * .12 + (Math.random() - .5) * 2]; p.w = [0, 1, 2].map(() => (Math.random() - .5) * 5); p.fermo = 0; p.r = Math.min(.9, Math.max(p.s[0], p.s[2]) * .22 + p.s[1] * .3); p.t = 0; this.volanti.push(p); return p;
  }
  passo(T, t, dt, frammenti) {
    const c = [T.x, T.z], raggio = T.rm * 9 + 200;
    for (const p of this.pezzi) { // un pezzo su tre a ogni fotogramma
      if (!p.su || (p.i + this.giro) % 3) continue; const dx = p.o[0] - c[0], dz = p.o[2] - c[1]; if (dx * dx + dz * dz > raggio * raggio) continue; T.raffica(p.o[0], p.o[1] - quota(p.o[0], p.o[2]), p.o[2], t, W); let V = Math.hypot(W[0], W[1] * .8, W[2]); if (p.f) { p.f.vmax = Math.max(p.f.vmax, V); V *= Math.sqrt(1 + .35 * p.f.aperta); }
      // la depressione aiuta a sollevare i tetti, ma poco: conta il vento
      if (p.tetto) V *= 1.03; if (V > p.res) { this.stacca(p, W, p.tetto ? 5 : 1.5); if (p.massa > 100 || p.tetto) this.eventi.push({ t: 'schianto', p: p.o, f: Math.min(1, p.massa / 400 + .15) }); }
    }
    this.giro = ((this.giro || 0) + 1) % 3;
    if (this.giro === 0) {
      for (const a of this.M.alberi) { if (a.cade && a.giu < 1) { a.giu = Math.min(1, a.giu + dt * 3 * (.12 + a.giu * 1.4)); this.alberiNuovi = true; } const dx = a.x - c[0], dz = a.z - c[1]; if (dx * dx + dz * dz > raggio * raggio) continue; T.raffica(a.x, 7, a.z, t, W); const V = Math.hypot(W[0], W[2]), f = 1 - sm(40, 74, V); if (f < a.foglie - .02) { a.foglie = Math.max(f, .02); this.alberiNuovi = true; } if (!a.cade && V > a.res) { a.cade = 1; a.verso = Math.atan2(W[2], W[0]); this.eventi.push({ t: 'albero', p: [a.x, a.y, a.z], f: .5 }); } }
      for (const a of this.M.pali) { if (a.cade && a.giu < 1) { a.giu = Math.min(1, a.giu + dt * 3 * (.2 + a.giu * 1.6)); this.alberiNuovi = this.filiNuovi = true; } if (a.cade) continue; const dx = a.x - c[0], dz = a.z - c[1]; if (dx * dx + dz * dz > raggio * raggio) continue; T.raffica(a.x, 9, a.z, t, W); if (Math.hypot(W[0], W[2]) > a.res) { a.cade = 1; a.verso = Math.atan2(W[2], W[0]); this.eventi.push({ t: 'scarica', p: [a.x, a.y + 9, a.z], f: 1 }); } }
    }
    for (const r of this.rotori) { if (!r.su) continue; T.vento(r.p[0], 11, r.p[2], W); const V = Math.hypot(W[0], W[2]); r.w += (V * 1.1 - r.w) * Math.min(1, dt); r.a += r.w * dt; r.dir = Math.atan2(W[2], W[0]); if (V > r.res) { r.su = false; this.eventi.push({ t: 'schianto', p: r.p, f: .5 }); } }
    // frammenti raccolti dal suolo: paglia, rami, terra
    const vg = T.Vm; this.resto = (this.resto || 0) + dt * frammenti * sm(28, 80, vg) * 60; while (this.resto > 1) { this.resto--; const a = Math.random() * 6.283, R = T.rm * (.7 + Math.random() * .8), x = c[0] + Math.cos(a) * R, z = c[1] + Math.sin(a) * R, q = Math.random(); T.vento(x, 3, z, W); const l = .3 + Math.random() * (q < .2 ? 2.2 : .8); const p = this.lancia({ forma: 'cubo', o: [x, quota(x, z) + 1, z], B: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], s: q < .5 ? [l, .03, .05] : q < .8 ? [l * .5, .04, l * .35] : [l, .012, l * .5], tinta: q < .5 ? [.24, .17, .08] : q < .8 ? [.09, .05, .03] : [.38, .38, .36], mat: q < .5 ? 4 : q < .8 ? 11 : 3, massa: .4 + l * .8, area: l * .22 }, W, 9); p.v = [W[0] * .7, 6 + Math.random() * 16, W[2] * .7]; p.effimero = true; }
    // volo
    for (let i = this.volanti.length - 1; i >= 0; i--) {
      const p = this.volanti[i], o = p.o; p.t += dt; const g = quota(o[0], o[2]), y = o[1] - g; if (p.fermo > 0) { p.fermo += dt; if (p.effimero && p.fermo > 3) { this.volanti.splice(i, 1); continue; } if ((i + this.giro) % 3) continue; const d = Math.hypot(o[0] - c[0], o[2] - c[1]); if (d > raggio) continue; T.vento(o[0], .5, o[2], W); if (.5 * RHO * (W[0] ** 2 + W[2] ** 2) * p.area < p.massa * G * 1.15) continue; p.fermo = 0; p.v[1] = 2 + Math.random() * 4; }
      T.raffica(o[0], Math.max(.3, y), o[2], t + i, W); const u = [W[0] - p.v[0], W[1] - p.v[1], W[2] - p.v[2]], U = Math.hypot(...u) + 1e-3, n = p.B[1], q = .5 * RHO * p.area * U / p.massa, k = Math.min(q, .7 / dt / 1.6), cn = 1.25 * (u[0] * n[0] + u[1] * n[1] + u[2] * n[2]), h = Math.min(dt, .04);
      for (let j = 0; j < 3; j++) p.v[j] += (k * (cn * n[j] + .35 * u[j]) - (j === 1 ? G : 0)) * h; for (let j = 0; j < 3; j++) o[j] += p.v[j] * h;
      // rotazione verso la velocità di autorotazione, con strappi della turbolenza
      const l = Math.max(p.s[0], p.s[2], .3), wt = cl(U / l * .35, 0, 16), wm = Math.hypot(...p.w) + 1e-3, a = Math.min(1, h * 1.5); for (let j = 0; j < 3; j++) p.w[j] += (p.w[j] / wm * wt - p.w[j]) * a + (Math.random() - .5) * wt * h * 6;
      const g2 = quota(o[0], o[2]) + p.r; if (o[1] < g2) { o[1] = g2; const vn = p.v[1]; if (vn < -9 && p.massa > 120) this.eventi.push({ t: 'tonfo', p: [...o], f: Math.min(1, p.massa * -vn / 9000) }); p.v[1] = Math.abs(vn) * .28; const at = Math.exp(-h * 7); p.v[0] *= at; p.v[2] *= at; for (let j = 0; j < 3; j++) p.w[j] *= Math.exp(-h * 6); if (p.asse && Math.hypot(p.v[0], p.v[2]) > .5) { p.w[0] = p.v[2] / .75; p.w[2] = -p.v[0] / .75; p.w[1] = 0; } if (Math.hypot(...p.v) < 1.1) { p.fermo = .01; if (!p.asse) { o[1] = quota(o[0], o[2]) + p.s[1] * .5 + .04; sdraia(p.B); } } }
      ruota(p.B, p.w, h);
    }
  }
  // Riempie i buffer dei pezzi mobili; restituisce quanti per forma
  scrivi() { const n = {}; for (const f of FORME) n[f] = 0; for (const p of this.volanti) { const L = this.dy[p.forma], [a, b, c] = p.B, s = p.s, o = p.o, i = n[p.forma]++ * 16; L[i] = a[0] * s[0]; L[i + 1] = b[0] * s[1]; L[i + 2] = c[0] * s[2]; L[i + 3] = o[0]; L[i + 4] = a[1] * s[0]; L[i + 5] = b[1] * s[1]; L[i + 6] = c[1] * s[2]; L[i + 7] = o[1]; L[i + 8] = a[2] * s[0]; L[i + 9] = b[2] * s[1]; L[i + 10] = c[2] * s[2]; L[i + 11] = o[2]; L[i + 12] = p.tinta[0]; L[i + 13] = p.tinta[1]; L[i + 14] = p.tinta[2]; L[i + 15] = -p.mat; } return n; }
}
function ruota(B, w, h) { const l = Math.hypot(...w); if (l < 1e-3) return; const k = w.map(x => x / l), c = Math.cos(l * h), s = Math.sin(l * h); for (const v of B) { const d = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c), x = k[1] * v[2] - k[2] * v[1], y = k[2] * v[0] - k[0] * v[2], z = k[0] * v[1] - k[1] * v[0]; v[0] = v[0] * c + x * s + k[0] * d; v[1] = v[1] * c + y * s + k[1] * d; v[2] = v[2] * c + z * s + k[2] * d; } }
function sdraia(B) { const a = Math.atan2(B[0][2], B[0][0]), i = (Math.random() - .5) * .16, c = Math.cos(a), s = Math.sin(a); B[0] = [c * Math.cos(i), Math.sin(i), s * Math.cos(i)]; B[1] = [-c * Math.sin(i), Math.cos(i), -s * Math.sin(i)]; B[2] = [-s, 0, c]; }
