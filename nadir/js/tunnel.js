// Percorsi: binario curvo con terna propria e sezione ottagonale variabile. Pareti a pezzi e ostacoli.
import { V, cl, lerp, liscio, seme, sin, cos, abs, max, min, PI, TAU, hypot, exp, floor } from './mat.js';
import { Maglia } from './modelli.js';
const DS = 2, G = PI / 180, PEZZO = 96;
// tratti: { l lunghezza, g gradi a destra, p gradi in su, t torsione, w, h semilati, c smusso, stile }
export class Percorso {
  constructor(tratti, { pos = [0, 0, 0], f = [0, 0, 1], u = [0, 1, 0], chiuso = true } = {}) {
    this.P = []; this.R = []; this.U = []; this.F = []; this.S = []; this.chiuso = chiuso;
    let r = V.norm(V.croce(f, u)), sz = { w: tratti[0].w || 24, h: tratti[0].h || 18, c: tratti[0].c || 7, st: tratti[0].stile || 0, ap: 0 }; u = V.croce(r, f);
    for (const t of tratti) {
      const n = Math.round(t.l / DS), da = { ...sz }, a = { w: t.w || sz.w, h: t.h || sz.h, c: t.c || sz.c, st: t.stile ?? sz.st };
      for (let i = 0; i < n; i++) {
        const e = (i + 0.5) / n, camp = 6 * e * (1 - e) / n, k = liscio(0, min(1, 60 / t.l), e); // curvatura che entra ed esce piano
        this.P.push(pos); this.R.push(r); this.U.push(u); this.F.push(f); sz = { w: lerp(da.w, a.w, k), h: lerp(da.h, a.h, k), c: lerp(da.c, a.c, k), st: lerp(da.st, a.st, k), ap: t.ap || 0 }; this.S.push(sz);
        pos = V.piu(pos, f, DS);
        if (t.g) { const q = -t.g * G * camp; f = V.gira(f, u, q); r = V.gira(r, u, q); }
        if (t.p) { const q = t.p * G * camp; f = V.gira(f, r, q); u = V.gira(u, r, q); }
        if (t.t) { const q = t.t * G * camp; r = V.gira(r, f, q); u = V.gira(u, f, q); }
      }
    }
    this.n = this.P.length; this.l = (this.n - 1) * DS;
  }
  a(s) { const x = cl(s / DS, 0, this.n - 1.001), i = floor(x), k = x - i, j = i + 1, o = { r: V.norm(V.mix(this.R[i], this.R[j], k)), u: V.norm(V.mix(this.U[i], this.U[j], k)), f: V.norm(V.mix(this.F[i], this.F[j], k)), p: V.mix(this.P[i], this.P[j], k), sz: this.S[i] }; const fuori = s < 0 ? s : s > this.l ? s - this.l : 0; if (fuori) o.p = V.piu(o.p, o.f, fuori); return o; }
  punto(s, x, y) { const q = this.a(s); return V.piu(V.piu(q.p, q.r, x), q.u, y); }
  // Coordinate di un punto vicino all'ascissa s
  locale(s, p) { let q = this.a(s), d = V.meno(p, q.p), k = V.dot(d, q.f); s += k; q = this.a(s); d = V.meno(p, q.p); return { s: s + V.dot(d, q.f), x: V.dot(d, q.r), y: V.dot(d, q.u), sz: q.sz }; }
}
// Distanza dalla parete: positiva dentro
export const dentro = (sz, x, y, chiuso) => sz.ap && !chiuso ? (y > sz.h + 3 ? y - sz.h - 3 : min(sz.w - abs(x), sz.h + y)) : min(sz.w - abs(x), sz.h - abs(y), (sz.w + sz.h - sz.c - abs(x) - abs(y)) * 0.7071);

export const STILI = [
  { muro: [0.10, 0.145, 0.17], scuro: [0.045, 0.06, 0.075], lampada: [0.25, 0.8, 1], neb: [0.012, 0.030, 0.042] },
  { muro: [0.20, 0.095, 0.06], scuro: [0.07, 0.04, 0.035], lampada: [1, 0.45, 0.1], neb: [0.05, 0.020, 0.008] },
  { muro: [0.12, 0.09, 0.17], scuro: [0.05, 0.035, 0.07], lampada: [1, 0.16, 0.3], neb: [0.034, 0.010, 0.030] },
  { muro: [0.16, 0.17, 0.14], scuro: [0.06, 0.06, 0.05], lampada: [0.75, 1, 0.55], neb: [0.020, 0.032, 0.018] }
];
export const nebbiaDi = st => { const i = floor(st), k = st - i; return V.mix(STILI[i].neb, STILI[min(3, i + 1)].neb, k); };
const contorno = (z, d = 0) => { const w = z.w - d, h = z.h - d, c = max(1, z.c - d * 0.4); return [[-w, h - c], [-w + c, h], [w - c, h], [w, h - c], [w, -h + c], [w - c, -h], [-w + c, -h], [-w, -h + c]]; };

export class Pareti {
  constructor(scena, per, nome) { Object.assign(this, { scena, per, nome, fatti: new Set() }); this.max = Math.ceil(per.l / PEZZO); if (per.tr) scena.carica(nome + 'tetto', this.tetto()); }
  // Prepara i pezzi attorno a s (uno nuovo per fotogramma) e li mette in scena
  metti(s, avanti = 620) {
    const a = max(0, floor((s - 60) / PEZZO)), b = min(this.max - 1, floor((s + avanti) / PEZZO)); let nuovi = this.fatti.size ? 1 : 99;
    for (const i of this.fatti) if (i < a - 1) { this.scena.togli(this.nome + i); this.fatti.delete(i); }
    if (this.per.tr && s < this.per.tr + 60) this.scena.metti(this.nome + 'tetto', BASE, this.per.a(this.per.tr).p);
    for (let i = a; i <= b; i++) { if (!this.fatti.has(i) && nuovi-- > 0) { this.scena.carica(this.nome + i, this.pezzo(i)); this.fatti.add(i); } if (this.fatti.has(i)) this.scena.metti(this.nome + i, BASE, this.per.P[min(this.per.n - 1, i * PEZZO / DS)]); }
  }
  libera() { for (const i of this.fatti) this.scena.togli(this.nome + i); this.fatti.clear(); this.scena.togli(this.nome + 'tetto'); }
  // Un passo di gola a cielo aperto: fondo con frecce, fianchi con strisce, corazza che scende ai lati
  gola(m, r, s, s2, pt, faccia) {
    const { per } = this, q0 = per.a(s), q1 = per.a(s2), { w, h } = q0.sz, cen = V.mix(pt(q0, [0, 0]), pt(q1, [0, 0]), 0.5), alto = pt(q0, [0, 400]), Q = (a, b, k, mt, c = cen, x0 = 0, x1 = 1) => { const A = pt(q0, a), B = pt(q0, b), D = pt(q1, a), C = pt(q1, b); faccia(V.mix(A, D, x0), V.mix(B, C, x0), V.mix(B, C, x1), V.mix(A, D, x1), c, k, mt); };
    const A = [1, 0.17, 0.012], C = [0.25, 0.85, 1], t = () => 0.75 + r() * 0.5, muro = [0.085, 0.115, 0.165], scuro = [0.04, 0.055, 0.082], su = h + 3, passo = Math.round(s / 8);
    for (let i = 0; i < 6; i++) Q([lerp(-w, w, i / 6), -h], [lerp(-w, w, (i + 1) / 6), -h], V.per(scuro, t() * 1.2), [0, 2, 0.6, 0.9]);
    for (const e of [1, -1]) {
      const x = e * w, y = e * (w - 0.15); Q([x, -h], [x, -h + 9], V.per(muro, t()), [0, 1, 0.5, 0.9]); Q([x, -h + 9], [x, h - 9], V.per(muro, t() * 0.8), [0, 2, 0.5, 0.9]); Q([x, h - 9], [x, su], V.per(muro, t()), [0, 1, 0.5, 0.9]);
      Q([y, -h + 8], [y, -h + 9], A, [1.1, 0, 0, 0]); Q([y, -h + 5], [y, -h + 5.6], C, [2, 0, 0, 0]); Q([y, su - 1.3], [y, su], A, [1.2, 0, 0, 0]); Q([x, su], [x + e * 2.5, su], A, [0.8, 0, 0, 0], alto); if (passo % 2) Q([y, h - 6], [y, h - 4.6], C, [2.4, 0, 0, 0], cen, 0.12, 0.8); Q([e * 8, -h + 0.12], [e * 8.6, -h + 0.12], C, [1.6, 0, 0, 0]);
      const p = (a, b, z, d) => V.piu(pt(q0, [e * a, b]), V.meno(pt(q1, [0, 0]), pt(q0, [0, 0])), z); if (passo % 4 === 0) { const f = z => [p(w, -h, z), p(w - 1.8, -h, z), p(w - 1.2, su, z), p(w, su, z)]; m.pelle(f(0), f(0.2), V.per(muro, 1.5), [0, 1, 0.6, 0.9]); } else if (r() < 0.6) { const a = -h + 11 + r() * 5, b = a + 5 + r() * 8, g = 0.5 + r() * 1.1, f = g => [p(w - g, a, 0.1), p(w - g, b, 0.1), p(w - g, b, 0.9), p(w - g, a, 0.9)]; m.pelle(f(0), f(g), V.per(r() < 0.4 ? scuro : muro, t()), [0, 2, 0.5, 0.9]); }
      this.corazza(m, r, q0, q1, e, w + 2.5, pt, faccia, alto);
    }
    if (passo % 8 === 0) for (const e of [1, -1]) { const g = (x, z) => V.piu(pt(q0, [x, -h + 0.14]), V.meno(pt(q1, [0, 0]), pt(q0, [0, 0])), z); faccia(g(0, 0.9), g(0, 0.55), g(e * 6, 0.05), g(e * 6, 0.4), cen, [0.45, 0.75, 0.85], [0.8, 0, 0, 0]); }
  }
  corazza(m, r, q0, q1, e, da, pt, faccia, alto) {
    const X = [da, 44, 66, 96, 140, 210, 320, 460], y = x => q0.sz.h + 3 - max(0, x - 24) ** 2 / 1900; for (let i = 0; i < X.length - 1; i++) { const a = X[i], b = X[i + 1], u = (r() < 0.15 ? 0.5 : 0.75 + r() * 0.55), k = [0.19 * u, 0.22 * u, 0.265 * u], d = i ? r() * 1.2 : 0; faccia(pt(q0, [e * a, y(a) + d]), pt(q0, [e * b, y(b) + d]), pt(q1, [e * b, y(b) + d]), pt(q1, [e * a, y(a) + d]), alto, k, [0, 2, 0.4, 0]);
      if (r() < 0.42 && i < 6) { const c = lerp(a, b, 0.15 + r() * 0.4), l = c + (b - a) * (0.1 + r() * 0.3), hh = 1 + r() ** 3 * 13, D = V.meno(pt(q1, [0, 0]), pt(q0, [0, 0])), f = (g, h) => [[c + g, 0.1], [l - g, 0.1], [l - g, 0.85], [c + g, 0.85]].map(([x, z]) => V.piu(pt(q0, [e * x, y(x) + h]), D, z)); m.pelle(f(0, -1), f(0.3, hh), V.per(k, 0.8 + r() * 0.5), [0, 2, 0.4, 0]); } }
  }
  // La corazza che copre il tunnel oltre l'imbocco, con il portale
  tetto() {
    const m = new Maglia(), r = seme(77), q = this.per.a(this.per.tr), O = q.p, pt = (q, [x, y]) => { const p = V.piu(V.piu(q.p, q.r, x), q.u, y); return [-(p[0] - O[0]), p[1] - O[1], p[2] - O[2]]; }, faccia = (a, b, c, d, cen, k, mt) => { const n = V.croce(V.meno(b, a), V.meno(c, a)); V.dot(n, V.meno(cen, a)) > 0 ? m.quad(a, b, c, d, k, mt) : m.quad(a, d, c, b, k, mt); };
    let a = q; for (let i = 0; i < 36; i++) { const g = -8 / 1150, b = { ...a, p: V.piu(a.p, a.f, 8), f: V.gira(a.f, a.r, g), u: V.gira(a.u, a.r, g) }, alto = pt(a, [0, 400]); for (const e of [1, -1]) { this.corazza(m, r, a, b, e, 24, pt, faccia, alto); faccia(pt(a, [0, a.sz.h + 3]), pt(a, [e * 24, a.sz.h + 3]), pt(b, [e * 24, a.sz.h + 3]), pt(b, [0, a.sz.h + 3]), alto, [0.24, 0.27, 0.31], [0, 2, 0.4, 0]); } a = b; }
    const { w, h } = q.sz, B = (x0, x1, y0, y1, z0, z1, k, mt) => { const f = z => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => { const v = pt(q, p), d = q.f; return [v[0] - d[0] * z, v[1] + d[1] * z, v[2] + d[2] * z]; }); m.pelle(f(z0), f(z1), k, mt); };
    B(-w - 12, w + 12, h - 1.5, h + 15, -1, 9, [0.2, 0.235, 0.29], [0, 2, 0.5, 0.6]); B(-w - 9, w + 9, h + 9, h + 10.4, -1.4, -0.9, [1, 0.17, 0.012], [2.4, 0, 0, 0]); B(-w, w, h - 1.4, h - 0.4, -1.4, -0.9, [0.35, 1, 0.6], [2.6, 0, 0, 0]);
    for (const e of [1, -1]) { B(Math.min(e * w, e * (w + 14)), max(e * w, e * (w + 14)), h - 2, h + 22, -6, 14, [0.15, 0.18, 0.22], [0, 2, 0.5, 0.6]); B(Math.min(e * (w - 0.1), e * (w - 1.1)), max(e * (w - 0.1), e * (w - 1.1)), -h, h, -1.4, -0.9, [0.35, 1, 0.6], [2.6, 0, 0, 0]); }
    return m.dati();
  }
  pezzo(i) {
    const m = new Maglia(), r = seme(i * 977 + 13), { per } = this, O = per.P[min(per.n - 1, i * PEZZO / DS)], s0 = i * PEZZO, s1 = min(per.l, s0 + PEZZO);
    const pt = (q, [x, y]) => { const p = V.piu(V.piu(q.p, q.r, x), q.u, y); return [-(p[0] - O[0]), p[1] - O[1], p[2] - O[2]]; }; // BASE ha la destra invertita
    const cotta = (s, l) => 0.28 + 3.4 * exp(-((((s % 32) - 12) / 7) ** 2)) * l;
    const faccia = (a, b, c, d, cen, k, mt) => { const n = V.croce(V.meno(b, a), V.meno(c, a)); V.dot(n, V.meno(cen, a)) > 0 ? m.quad(a, b, c, d, k, mt) : m.quad(a, d, c, b, k, mt); };
    const stile = st => STILI[cl(Math.round(st), 0, 3)];
    for (let s = s0; s < s1; s += 8) { if (per.tr && s < per.tr) { this.gola(m, r, s, min(per.tr, s + 8), pt, faccia); continue; }
      const q0 = per.a(s), q1 = per.a(min(s1, s + 8)), c0 = contorno(q0.sz), c1 = contorno(q1.sz), S = stile(q0.sz.st), cen = V.per(V.piu(pt(q0, [0, 0]), pt(q1, [0, 0])), 0.5);
      for (let e = 0; e < 8; e++) {
        const g = (e + 1) % 8, smusso = e % 2 === 0, u = 0.75 + r() * 0.5, nic = !smusso && r() < 0.4 ? 0.9 : 0;
        const A = pt(q0, c0[e]), B = pt(q0, c0[g]), C = pt(q1, c1[g]), D = pt(q1, c1[e]), lum = cotta(s + 4, smusso ? 1 : 0.8);
        faccia(A, B, C, D, cen, V.per(smusso ? S.scuro : S.muro, u), [0, 2, 0.4 + r() * 0.3, lum]);
        if (nic) { // pannello in rilievo
          const x = r() * 0.5 + 0.06, y = x + 0.15 + r() * 0.25, dd = 0.4 + r() * 0.9, z0 = 0.1 + r() * 0.2, z1 = 0.7 + r() * 0.2, n = V.norm(V.croce(V.meno(B, A), V.meno(D, A))), v = V.dot(n, V.meno(cen, A)) > 0 ? n : V.per(n, -1);
          const pp = (a, b, h) => V.piu(V.mix(V.mix(A, B, a), V.mix(D, C, a), b), v, h), X = [pp(x, z0, 0), pp(y, z0, 0), pp(y, z1, 0), pp(x, z1, 0)], Y = [pp(x + 0.02, z0 + 0.05, dd), pp(y - 0.02, z0 + 0.05, dd), pp(y - 0.02, z1 - 0.05, dd), pp(x + 0.02, z1 - 0.05, dd)]; m.pelle(X, Y, r() < 0.2 ? S.scuro : V.per(S.muro, 0.6 + r() * 0.9), [0, 2, 0.5, lum], true);
        }
      }
      if (s % 32 === 8) for (const e of [0, 2, 4, 6]) { // lampade sugli smussi
        const g = (e + 1) % 8, A = V.mix(pt(q0, c0[e]), cen, 0.03), B = V.mix(pt(q0, c0[g]), cen, 0.03), C = V.mix(pt(q1, c1[g]), cen, 0.03), D = V.mix(pt(q1, c1[e]), cen, 0.03), f = t => [V.mix(A, B, t), V.mix(D, C, t)], [a, d] = f(0.42), [b, c] = f(0.58); faccia(a, b, c, d, cen, S.lampada, [r() < 0.12 ? 0.25 : 2.4, 0, 0, 0]);
      }
      if (s % 32 === 0) { // costola
        const q = per.a(s + 1.6), I0 = contorno(q0.sz, 1.3), I1 = contorno(q.sz, 1.3), E1 = contorno(q.sz); for (let e = 0; e < 8; e++) { const g = (e + 1) % 8, a = pt(q0, I0[e]), b = pt(q0, I0[g]), c = pt(q, I1[g]), d = pt(q, I1[e]); faccia(a, b, c, d, cen, S.scuro, [0, 1, 0.6, cotta(s, 1)]);
          const k = [pt(q0, c0[e]), pt(q0, c0[g])]; m.quad(k[0], k[1], b, a, S.scuro, [0, 1, 0.6, 0.5]); m.quad(k[0], a, b, k[1], S.scuro, [0, 1, 0.6, 0.5]); const h = [pt(q, E1[e]), pt(q, E1[g])]; m.quad(h[0], h[1], c, d, S.scuro, [0, 1, 0.6, 0.7]); m.quad(h[0], d, c, h[1], S.scuro, [0, 1, 0.6, 0.7]); }
      }
      for (const [x, y] of [[-1, -0.86], [1, 0.8], [-0.86, 1]]) { const R = 0.55, z = (q, a) => { const X = x * (q.sz.w - (abs(x) === 1 ? 1 : q.sz.c)), Y = y * (q.sz.h - (abs(y) === 1 ? 1 : q.sz.c)); return pt(q, [X + R * cos(a), Y + R * sin(a)]); }; for (let j = 0; j < 5; j++) { const a = j / 5 * TAU, b = (j + 1) / 5 * TAU; m.quad(z(q0, a), z(q1, a), z(q1, b), z(q0, b), V.per(S.muro, 1.4), [0, 0, 0.8, 0.8]); m.quad(z(q0, a), z(q0, b), z(q1, b), z(q1, a), V.per(S.muro, 1.4), [0, 0, 0.8, 0.8]); } }
    }
    return m.dati();
  }
}
const BASE = { r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1] };

// ---- Ostacoli. Ognuno dà le sue barre nel piano della sezione: [x, y, semiL, semiH, angolo]
const barre = {
  travi: o => o.pezzi.map(([x, y, a, b, r = 0]) => [x * o.w, y * o.h, a * o.w, b * o.h, r * G]),
  muro: o => { const { w, h } = o, k = o.quota || 1; return [{ sx: [-w, 0, w * k, h, 0], dx: [w, 0, w * k, h, 0], su: [0, h, w, h * k, 0], giu: [0, -h, w, h * k, 0] }[o.lato]]; },
  rotore: (o, t) => { const L = hypot(o.w, o.h), a = o.ang; return Array.from({ length: o.bracci }, (_, i) => { const q = a + i * TAU / o.bracci; return [cos(q) * L / 2, sin(q) * L / 2, L / 2, 1.5, q]; }); },
  fessura: (o, t) => { const v = o.asse === 'x', W = v ? o.w : o.h, H = v ? o.h : o.w, g = o.varco, c = o.cen, A = [(-W + c - g) / 2, (c - g + W) / 2], B = [(W + c + g) / 2, (W - c - g) / 2], f = ([m, l]) => v ? [m, 0, max(0.1, l), H, 0] : [0, m, H, max(0.1, l), 0]; return [f(A), f(B)]; },
  raggi: o => o.acceso ? o.linee.map(([x, y, r]) => [(x + o.dx) * o.w, (y + o.dy) * o.h, 80, 0.25, (r * G) + o.giro]) : []
};
export class Ostacolo {
  constructor(per, d) { const sz = per.a(d.s).sz; Object.assign(this, { w: sz.w, h: sz.h, ang: d.fase || 0, giro: 0, dx: 0, dy: 0, acceso: true, fermo: false, passato: false, cen: 0, varco: 6, prof: 2.2, t: d.fase || 0 }, d); this.q = per.a(d.s); if (d.tipo === 'raggi') this.prof = 1; this.freno = 1; }
  passo(dt, dist, k) { // dist: quanto manca alla nave; k: vivacità della difficoltà
    if (this.fermo) this.freno = max(0, this.freno - dt * 0.9); dt *= this.freno; this.t += dt * k;
    if (this.tipo === 'rotore') this.ang += this.vel * dt * k;
    if (this.tipo === 'fessura') { if (this.porta) { const c = this.fermo ? 0.55 : 1; this.varco = lerp((this.asse === 'x' ? this.w : this.h) * 1.02, this.min || 5, liscio(300, 90, dist) * c); this.cen = this.meta * liscio(300, 110, dist); } else this.cen = sin(this.t * this.vel) * ((this.asse === 'x' ? this.w : this.h) - this.varco - 1); }
    if (this.tipo === 'raggi') { this.acceso = !this.fermo && (!this.batte || (this.t % this.batte) < this.batte * 0.55); this.giro = (this.ruota || 0) * this.t; this.dx = (this.muovex || 0) * sin(this.t * 1.1); this.dy = (this.muovey || 0) * sin(this.t * 1.1); }
  }
  barre() { return barre[this.tipo](this); }
  // Distanza dalla barra più vicina (negativa: dentro)
  dist(x, y) { let m = 1e3; for (const [a, b, l, h, r] of this.barre()) { const X = x - a, Y = y - b, c = cos(r), s = sin(r), p = abs(X * c + Y * s) - l, q = abs(Y * c - X * s) - h; m = min(m, p > 0 && q > 0 ? hypot(p, q) : max(p, q)); } if (this.tipo === 'rotore') m = min(m, hypot(x, y) - 2.8); return m; }
  metti(sc) {
    const { q } = this, raggi = this.tipo === 'raggi';
    if (raggi) { for (const [x, y, r] of this.linee.map(([x, y, r]) => [(x + this.dx) * this.w, (y + this.dy) * this.h, r * G + this.giro])) { // il fascio si ferma alla parete
      const d = [cos(r), sin(r)], fin = v => { let a = 0; for (let k = 0; k < 90; k += 1) { if (dentro(q.sz, x + d[0] * v * k, y + d[1] * v * k, true) < 0.3) break; a = k; } return a * v; }, A = fin(1), B = fin(-1), p = k => V.piu(V.piu(q.p, q.r, x + d[0] * k), q.u, y + d[1] * k), a = p(A), b = p(B);
      if (this.acceso) { sc.scia(a, b, 0.75, [5, 0.35, 0.5]); sc.lampada(p((A + B) / 2), 9, [1.5, 0.1, 0.16]); } else if (!this.fermo) sc.scia(a, b, 0.12, [0.7, 0.05, 0.08]);
      for (const e of [a, b]) sc.metti('blocco', { r: q.r, u: q.u, f: q.f }, e, 1.8, { tinta: [2, 1, 1] }); } return; }
    const D = this.tipo === 'rotore' ? 1.6 : this.prof * 2; for (const [x, y, l, h, r] of this.barre()) {
      const c = cos(r), s = sin(r), R = V.piu(V.per(q.r, c), q.u, s), U = V.piu(V.per(q.u, c), q.r, -s), p = V.piu(V.piu(q.p, q.r, x), q.u, y), b = { r: R, u: U, f: q.f };
      sc.metti('blocco', b, p, [l * 2, h * 2, D], { tinta: [2.2, 2, 1.9] });
      // fronte segnalato: cornice a strisce e luce rossa sul bordo del varco
      const F = V.piu(p, q.f, -D / 2 - 0.12), col = this.fermo ? [0.1, 0.9, 0.5] : [1, 0.12, 0.06], sott = min(l, h) < 2.2;
      if (sott) { sc.metti('strisce', b, F, [l * 2, h * 1.3, 0.2]); for (const v of [1, -1]) l >= h ? sc.metti('luce', b, V.piu(F, U, v * h * 0.85), [l * 2, 0.22, 0.24], { tinta: col }) : sc.metti('luce', b, V.piu(F, R, v * l * 0.85), [0.22, h * 2, 0.24], { tinta: col }); }
      else for (const [d, m, L, a] of [[R, l, h, 0], [R, -l, h, 0], [U, h, l, 1], [U, -h, l, 1]]) { const sg = m > 0 ? 1 : -1, k = V.piu(F, d, m - sg * 0.7), e = V.dot(V.meno(k, q.p), a ? q.u : q.r); if (abs(e) > (a ? this.h : this.w) - 1) continue; sc.metti('strisce', b, k, a ? [L * 2, 1.4, 0.2] : [1.4, L * 2, 0.2]); sc.metti('luce', b, V.piu(k, d, sg * 0.62), a ? [L * 2, 0.2, 0.3] : [0.2, L * 2, 0.3], { tinta: col }); }
    }
    if (this.tipo === 'rotore') sc.metti('rotore', { r: V.gira(q.r, q.f, this.ang), u: V.gira(q.u, q.f, this.ang), f: q.f }, q.p, 1.15);
  }
}

// ---- Tracciato della trincea, del tunnel e delle difese. Le ascisse partono dall'imbocco: negative nella trincea
export const TR = 1248;
export function tracciato() {
  const tratti = [
    { l: TR, w: 24, h: 20, c: 3, stile: 0, p: -62, ap: 1 }, { l: 260, w: 27, h: 20, c: 9, stile: 0, p: -34 }, { l: 260, g: 38 }, { l: 220, p: -18 }, { l: 260, g: -52, p: 14 },
    { l: 320, w: 23, h: 23, c: 12, t: 40 }, { l: 300, g: 48, p: 16 }, { l: 380, g: -30, stile: 1 },
    { l: 260, w: 17, h: 14, c: 6, g: -46 }, { l: 300, t: 110, p: 24 }, { l: 260, g: 62, t: -70 }, { l: 160 },
    { l: 700, w: 62, h: 42, c: 22, stile: 2, g: 24 },
    { l: 140, w: 24, h: 24, c: 10 }, { l: 240, p: -72 }, { l: 480 }, { l: 260, p: 66, stile: 1 },
    { l: 300, w: 30, h: 17, c: 7, g: 36 }, { l: 300, g: -70, t: 30 }, { l: 380, p: 18 },
    { l: 260, w: 21, h: 21, c: 10, stile: 0, g: 55 }, { l: 280, g: -64, p: -22 }, { l: 280, g: 50, t: -90 }, { l: 240, p: 24 },
    { l: 720, w: 54, h: 48, c: 26, stile: 2, g: -30 }, { l: 420, w: 22, h: 18, c: 8, stile: 1, g: 20 }, { l: 260 }
  ];
  const per = new Percorso(tratti), O = [], D = []; per.tr = TR;
  const o = (s, tipo, d = {}) => O.push(new Ostacolo(per, { s: s + TR, tipo, ...d })), dif = (s, tipo, lato, d = {}) => D.push({ s: s + TR, tipo, lato, ...d });
  // Trincea: ponti, sbarramenti e batterie sui fianchi
  o(-930, 'travi', { pezzi: [[0, 0.5, 1, 0.12]] }); dif(-880, 'torretta', 'sx'); dif(-810, 'torretta', 'dx'); o(-760, 'muro', { lato: 'giu', quota: 0.75 }); o(-650, 'raggi', { linee: [[0, 0.5, 0], [0, -0.4, 0]], muovey: 0.3 }); dif(-600, 'torretta', 'giu', { x: 0.45 }); dif(-570, 'lancia', 'giu', { x: -0.45 });
  o(-520, 'muro', { lato: 'sx', quota: 0.9 }); o(-420, 'muro', { lato: 'dx', quota: 0.9 }); dif(-370, 'torretta', 'sx'); dif(-350, 'torretta', 'dx'); o(-300, 'raggi', { linee: [[-0.55, 0, 90], [0, 0, 90], [0.55, 0, 90]], batte: 2.2 }); dif(-240, 'lancia', 'giu', { x: 0.4 }); o(-190, 'fessura', { asse: 'x', varco: 7.5, vel: 0.7 }); o(-80, 'travi', { pezzi: [[0, -0.35, 1, 0.12], [0, 0.75, 1, 0.1]] });
  // A. imbocco: una cosa alla volta
  o(430, 'muro', { lato: 'giu', quota: 0.75 }); dif(520, 'torretta', 'su'); o(640, 'muro', { lato: 'dx', quota: 0.95 }); dif(700, 'torretta', 'sx'); dif(830, 'nodo', 'su', { gruppo: 'pale1' });
  o(900, 'travi', { pezzi: [[-0.35, 0, 0.09, 1], [0.55, 0, 0.09, 1]] });
  // B. pale: il nodo le ferma
  o(1080, 'rotore', { bracci: 2, vel: 0.75, gruppo: 'pale1' }); dif(1150, 'torretta', 'giu'); o(1300, 'rotore', { bracci: 3, vel: -0.6, gruppo: 'pale1' }); dif(1370, 'nodo', 'dx', { gruppo: 'pale2' }); o(1520, 'rotore', { bracci: 3, vel: 0.85, gruppo: 'pale2' }); o(1600, 'rotore', { bracci: 2, vel: -1, gruppo: 'pale2' });
  dif(1640, 'lancia', 'giu'); o(1800, 'travi', { pezzi: [[0, 0.3, 1, 0.08, 24], [0, -0.45, 1, 0.08, -14]] }); dif(1870, 'torretta', 'su'); dif(1900, 'torretta', 'giu');
  // C. condotto stretto con fasci
  dif(2060, 'nodo', 'sx', { gruppo: 'fasci1' }); o(2150, 'raggi', { linee: [[0, 0.45, 0], [0, -0.45, 0]], muovey: 0.35, gruppo: 'fasci1' }); o(2270, 'raggi', { linee: [[0, 0, 45]], ruota: 0.8, gruppo: 'fasci1' }); o(2390, 'raggi', { linee: [[-0.5, 0, 90], [0.1, 0, 90], [0.7, 0, 90]], batte: 1.9, gruppo: 'fasci1' });
  o(2520, 'fessura', { asse: 'x', varco: 5.5, vel: 0.9 }); dif(2600, 'torretta', 'su'); o(2740, 'raggi', { linee: [[0, 0, 0], [0, 0, 90]], ruota: -0.55, gruppo: 'fasci1' }); o(2850, 'fessura', { asse: 'y', porta: true, meta: -6, min: 5 });
  // D. sala: colonne, caccia, lanciamissili
  for (const [s, x] of [[3130, -0.55], [3130, 0.35], [3270, 0], [3270, 0.8], [3410, -0.3], [3410, 0.5], [3560, -0.75], [3560, 0.1]]) o(s, 'travi', { pezzi: [[x, 0, 0.075, 1]], prof: 5 });
  dif(3120, 'torretta', 'giu', { x: 0.3 }); dif(3200, 'nodo', 'giu', { x: -0.4, gruppo: 'sala' }); dif(3340, 'lancia', 'su', { gruppo: 'sala' }); dif(3420, 'nodo', 'su', { x: 0.45, gruppo: 'pistoni' }); dif(3500, 'torretta', 'giu', { x: -0.2, gruppo: 'sala' }); dif(3560, 'lancia', 'giu', { x: 0.5, gruppo: 'sala' });
  // E. pozzo in picchiata: varchi mobili
  o(4060, 'fessura', { asse: 'x', varco: 7, vel: 0.8, gruppo: 'pistoni' }); o(4180, 'fessura', { asse: 'y', varco: 6.5, vel: 0.95, fase: 1, gruppo: 'pistoni' }); dif(4230, 'torretta', 'dx'); o(4320, 'rotore', { bracci: 3, vel: 0.9 }); o(4440, 'fessura', { asse: 'x', varco: 6, vel: 1.1, fase: 2, gruppo: 'pistoni' }); dif(4500, 'nodo', 'sx', { gruppo: 'porte' });
  // F. porte che si chiudono
  o(4800, 'fessura', { asse: 'x', porta: true, meta: 14, gruppo: 'porte' }); dif(4860, 'torretta', 'su'); dif(4880, 'torretta', 'giu'); o(5000, 'fessura', { asse: 'x', porta: true, meta: -15, gruppo: 'porte' }); dif(5090, 'lancia', 'giu'); o(5210, 'fessura', { asse: 'y', porta: true, meta: 6, min: 4.6, gruppo: 'porte' }); dif(5320, 'nodo', 'su', { gruppo: 'misti' }); dif(5390, 'torretta', 'sx'); o(5480, 'raggi', { linee: [[-0.6, 0, 90], [0.6, 0, 90]], muovex: 0.35 });
  // G. esse veloci: tutto insieme
  o(5740, 'rotore', { bracci: 2, vel: 1.15, gruppo: 'misti' }); o(5860, 'muro', { lato: 'sx', quota: 1 }); o(5960, 'muro', { lato: 'dx', quota: 1 }); dif(6010, 'torretta', 'su'); o(6080, 'raggi', { linee: [[0, 0, 0], [0, 0, 60], [0, 0, 120]], ruota: 0.45, batte: 2.4, gruppo: 'misti' }); dif(6170, 'nodo', 'giu', { gruppo: 'fine' }); o(6280, 'rotore', { bracci: 4, vel: -0.55, gruppo: 'misti' }); o(6400, 'fessura', { asse: 'x', varco: 5.2, vel: 1.25 });
  // H. seconda sala: squadriglia e batterie
  dif(6700, 'torretta', 'giu', { x: -0.5 }); dif(6720, 'torretta', 'giu', { x: 0.5 }); o(6800, 'travi', { pezzi: [[0, 0, 1, 0.07, 32], [0, 0, 1, 0.07, -32]], prof: 5 }); dif(6860, 'lancia', 'su'); dif(6930, 'nodo', 'dx', { gruppo: 'fine' }); dif(7010, 'nodo', 'sx', { gruppo: 'fine' }); o(7060, 'travi', { pezzi: [[-0.4, 0, 0.07, 1], [0.4, 0, 0.07, 1], [0, 0.45, 1, 0.07]], prof: 5 }); dif(7120, 'torretta', 'su', { x: 0.3 });
  // I. ultima corsa
  o(7420, 'fessura', { asse: 'x', porta: true, meta: 9, min: 4.8, gruppo: 'fine' }); o(7510, 'raggi', { linee: [[0, 0.5, 0], [0, -0.5, 0]], muovey: 0.3, batte: 2.6, gruppo: 'fine' }); o(7610, 'fessura', { asse: 'x', porta: true, meta: -9, min: 4.8, gruppo: 'fine' });
  return { per, O, D };
}
export function fuga() {
  const per = new Percorso([{ l: 200, w: 26, h: 20, c: 9, stile: 1 }, { l: 420, g: 60, p: 12 }, { l: 420, g: -76, t: 40 }, { l: 360, p: 34, w: 21, h: 19 }, { l: 420, g: 56, p: -20 }, { l: 420, t: -120, g: -30 }, { l: 420, p: 26, w: 26, h: 22 }, { l: 500, w: 34, h: 30, c: 14 }]), O = [];
  const o = (s, tipo, d) => O.push(new Ostacolo(per, { s, tipo, ...d }));
  o(560, 'muro', { lato: 'sx', quota: 0.8 }); o(800, 'travi', { pezzi: [[0, 0.1, 1, 0.09, 28]] }); o(1040, 'muro', { lato: 'giu', quota: 0.95 }); o(1260, 'fessura', { asse: 'x', porta: true, meta: -8, min: 6 }); o(1500, 'travi', { pezzi: [[-0.3, 0, 0.1, 1, -12], [0.6, 0, 0.1, 1, 10]] }); o(1740, 'muro', { lato: 'su', quota: 0.95 }); o(1980, 'muro', { lato: 'dx', quota: 0.95 }); o(2220, 'fessura', { asse: 'y', porta: true, meta: 6, min: 6 }); o(2460, 'travi', { pezzi: [[0, 0, 1, 0.09, -35]] }); o(2700, 'muro', { lato: 'sx', quota: 0.9 });
  return { per, O };
}
