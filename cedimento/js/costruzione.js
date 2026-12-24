// Descrive un'opera una volta sola: blocchi e legami per la fisica, geometria per il disegno.
// Lo stesso codice gira nel Worker (senza geometria) e nella pagina (con la geometria), nello stesso ordine.
import { MATERIALI } from './materiali.js';
import { FISSO, VUOTO, IMPALCATO, VICINO } from './fisica.js';

const rot = (q, v) => { const [x, y, z, w] = q, [a, b, c] = v, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
export const qy = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
export const qz = a => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
export const qx = a => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)];
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const inv = q => [-q[0], -q[1], -q[2], q[3]];
// Rotazione che porta x, y e z locali sugli assi dati (ortonormali).
export function qAssi(X, Y, Z) {
  const m = [X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]], t = m[0] + m[4] + m[8]; let s;
  if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; }
  if (m[0] > m[4] && m[0] > m[8]) { s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; return [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; }
  if (m[4] > m[8]) { s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; return [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; }
  s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; return [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s];
}
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), norm = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// Asse x lungo a→b, asse y il più verticale possibile.
export function qLungo(a, b, su = [0, 1, 0]) { const X = norm(sub(b, a)); let Z = cross(X, su); if (len(Z) < 1e-3) Z = [0, 0, 1]; Z = norm(Z); return qAssi(X, cross(Z, X), Z); }

export class Costruzione {
  constructor({ grafica = false } = {}) {
    Object.assign(this, { grafica, blocchi: [], legami: [], aste: [], corsie: [], elicotteri: null, progetto: {}, tinte: [], g: grafica ? { v: [], n: [], uv: [], m: [], b: [], i: [] } : null, seme: 1 });
  }
  caso() { this.seme = (this.seme * 16807) % 2147483647; return this.seme / 2147483647; }
  tinta(t) { this.tinte.push(t); return this.tinte.length - 1; }
  blocco(o) { // c centro, h semilati, q rotazione, mat, rho densità apparente o massa
    const m = MATERIALI[o.mat], pieno = !o.vuoto; let fl = (o.fisso ? FISSO : 0) | (o.vuoto ? VUOTO : 0) | (o.impalcato ? IMPALCATO : 0) | (o.vicino ? VICINO : 0);
    const b = { c: o.c, h: o.h, q: o.q || [0, 0, 0, 1], mat: o.mat, rho: o.rho ?? m.rho, massa: o.massa, fl, schiaccia: o.vuoto ? (o.schiaccia || [.55, .22, .55]) : null, fi: o.fi ?? (pieno ? 1 : null), gruppo: o.gruppo ?? 0, esp: o.esp, esposto: o.esposto };
    this.blocchi.push(b); return this.blocchi.length - 1;
  }
  lega(i, j, { p, n, t, b1, b2, mat, fi = 1, fiMin, fiMax }) {
    const A = this.blocchi[i], B = this.blocchi[j]; n = norm(n); if (!t) t = Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; t = norm(sub(t, mul(n, dot(t, n))));
    this.legami.push({ i, j, p, n, t, b1, b2, L: Math.max(.2, Math.abs(dot(sub(B.c, A.c), n))), mat: mat || (MATERIALI[A.mat].fc < MATERIALI[B.mat].fc ? A.mat : B.mat), fi, fiMin: fiMin ?? fi, fiMax: fiMax ?? fi });
  }
  asta(i, j, pa, pb, { A, giratore = .3, mat = 'acciaio', cavo = false, r = .15, tinta = 0, forma = 0 }) { this.aste.push({ i, j, pa, pb, A, giratore, mat, cavo, r, tinta, forma }); return this.aste.length - 1; }
  // Unisce da solo i blocchi che si toccano. Nei blocchi cavi la sezione dei pilastri la trova poi il calcolo statico.
  salda({ tol = .25, da = 0, a = this.blocchi.length, salta = null, taglio = 6 } = {}) {
    const B = this.blocchi, L = 1.0001 * 2 * Math.max(...B.slice(da, a).map(b => len(b.h))), M = new Map(), ch = c => c.map(v => Math.floor(v / L)).join();
    const ass = b => b.ass || (b.ass = [rot(b.q, [1, 0, 0]), rot(b.q, [0, 1, 0]), rot(b.q, [0, 0, 1])]), est = (b, u) => { const A = ass(b); return b.h[0] * Math.abs(dot(A[0], u)) + b.h[1] * Math.abs(dot(A[1], u)) + b.h[2] * Math.abs(dot(A[2], u)); };
    for (let i = da; i < a; i++) { const k = ch(B[i].c); M.has(k) ? M.get(k).push(i) : M.set(k, [i]); }
    for (let i = da; i < a; i++) {
      const P = B[i], [cx, cy, cz] = P.c.map(v => Math.floor(v / L));
      for (let X = -1; X < 2; X++) for (let Y = -1; Y < 2; Y++) for (let Z = -1; Z < 2; Z++) for (const j of M.get([cx + X, cy + Y, cz + Z].join()) || []) {
        if (j <= i) continue; const Q = B[j]; if (P.gruppo !== Q.gruppo || P.fl & Q.fl & FISSO || salta && salta(i, j, P, Q)) continue;
        const d = sub(Q.c, P.c); let mn = 1e9, n = null, ok = true;
        for (const u of [...ass(P), ...ass(Q)]) { const s = dot(d, u), pen = est(P, u) + est(Q, u) - Math.abs(s); if (pen < -tol) { ok = false; break; } if (pen < mn - 1e-6) { mn = pen; n = mul(u, s < 0 ? -1 : 1); } }
        if (!ok) continue; const A = ass(P), t1 = [A[1], A[0], A[2]].map(u => norm(sub(u, mul(n, dot(u, n))))).find(u => Math.abs(dot(u, n)) < .1 && len(u) > .9) || cross(n, [1, 0, 0]), t2 = cross(n, t1), giu = [];
        const iv = u => { const s = dot(d, u), ea = est(P, u), eb = est(Q, u), lo = Math.max(-ea, s - eb), hi = Math.min(ea, s + eb); return [(lo + hi) / 2, hi - lo, 2 * Math.min(ea, eb)]; }, [m1, b1, x1] = iv(t1), [m2, b2, x2] = iv(t2);
        if (b1 < .12 * x1 || b2 < .12 * x2 || b1 <= 0 || b2 <= 0) continue;
        const p = add(add(add(P.c, mul(n, est(P, n) - mn / 2)), mul(t1, m1)), mul(t2, m2)), cavo = P.fl & VUOTO || Q.fl & VUOTO, vert = Math.abs(n[1]) > .7, mat = MATERIALI[P.mat].fc < MATERIALI[Q.mat].fc ? P.mat : Q.mat;
        let fi = Math.min(P.fi ?? 1, Q.fi ?? 1), fiMin = fi, fiMax = fi;
        if (cavo && (P.fi == null || Q.fi == null)) {
          const peso = Math.min(...[P, Q].filter(b => !(b.fl & FISSO)).map(b => b.massa ?? 8 * b.h[0] * b.h[1] * b.h[2] * b.rho)) * 9.81, base = peso * taglio / (MATERIALI[mat].fs * b1 * b2);
          fi = vert ? base : Math.min(.5, base); fiMin = vert ? base * .5 : fi; fiMax = vert ? .8 : fi * 6;
        }
        this.lega(i, j, { p, n, t: t1, b1, b2, mat, fi, fiMin, fiMax });
      }
    }
  }
  // Quota di facce libere per asse: serve a vento e onda d'urto.
  esposizioni() {
    const c = this.blocchi.map(() => [0, 0, 0]);
    for (const l of this.legami) for (const [i, s] of [[l.i, 1], [l.j, 1]]) { const h = this.blocchi[i].h, k = l.n.map(Math.abs), a = k[0] > k[1] && k[0] > k[2] ? 0 : k[1] > k[2] ? 1 : 2; c[i][a] += s * Math.min(1, l.b1 * l.b2 / (4 * h[(a + 1) % 3] * h[(a + 2) % 3] || 1)); }
    this.blocchi.forEach((b, i) => { b.esp = b.esposto || c[i].map(v => Math.max(0, 1 - v / 2)); });
  }
  descrizione(extra = {}) { this.esposizioni(); return { blocchi: this.blocchi, legami: this.legami, aste: this.aste, progetto: this.progetto, corsie: this.corsie, ...extra }; }

  // ---------- geometria: coordinate nel riferimento della scatola del blocco ----------
  loc(b, p) { const B = this.blocchi[b]; return rot(inv(B.q), sub(p, B.c)); }
  faccia(b, a, c, d, e, m, uv = null) { // quadrilatero antiorario visto da fuori
    const g = this.g; if (!g) return; const n = norm(cross(sub(c, a), sub(e, a))), o = g.v.length / 3, U = len(sub(c, a)), V = len(sub(e, a));
    g.v.push(...a, ...c, ...d, ...e); for (let k = 0; k < 4; k++) { g.n.push(...n); g.m.push(m); g.b.push(b); }
    g.uv.push(...(uv || [0, 0, U, 0, U, V, 0, V])); g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  scatola(b, c, h, m, q = null, salta = 0) { // salta: maschera delle facce da omettere (+x -x +y -y +z -z)
    if (!this.g) return; const P = (x, y, z) => add(c, q ? rot(q, [x * h[0], y * h[1], z * h[2]]) : [x * h[0], y * h[1], z * h[2]]);
    if (!(salta & 1)) this.faccia(b, P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), m); if (!(salta & 2)) this.faccia(b, P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), m);
    if (!(salta & 4)) this.faccia(b, P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), m); if (!(salta & 8)) this.faccia(b, P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), m);
    if (!(salta & 16)) this.faccia(b, P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), m); if (!(salta & 32)) this.faccia(b, P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), m);
  }
  trave(b, p, q, l, a, m, su = [0, 1, 0]) { if (!this.g) return; const Q = qLungo(p, q, su); this.scatola(b, mix(p, q, .5), [len(sub(q, p)) / 2, a / 2, l / 2], m, Q); }
  tubo(b, p, q, r0, r1, m, lati = 12, tappi = true, liscio = true) { // tronco di cono da p a q
    const g = this.g; if (!g) return; const X = norm(sub(q, p)), Y = norm(Math.abs(X[1]) > .9 ? cross(X, [0, 0, 1]) : cross(X, [0, 1, 0])), Z = cross(X, Y), L = len(sub(q, p));
    for (let k = 0; k < lati; k++) {
      const a = k / lati * 6.28318, c = (k + 1) / lati * 6.28318, e = t => add(mul(Y, Math.cos(t)), mul(Z, Math.sin(t))), u = e(a), v = e(c), o = g.v.length / 3;
      g.v.push(...add(p, mul(u, r0)), ...add(p, mul(v, r0)), ...add(q, mul(v, r1)), ...add(q, mul(u, r1))); const nn = liscio ? [u, v, v, u] : Array(4).fill(norm(add(u, v))); nn.forEach(n => { g.n.push(...n); g.m.push(m); g.b.push(b); });
      g.uv.push(a * r0, 0, c * r0, 0, c * r0, L, a * r0, L); g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
      if (tappi) { if (r1 > .01) this.tri(b, q, add(q, mul(u, r1)), add(q, mul(v, r1)), m); if (r0 > .01) this.tri(b, p, add(p, mul(v, r0)), add(p, mul(u, r0)), m); }
    }
  }
  tri(b, a, c, d, m) { const g = this.g; if (!g) return; const n = norm(cross(sub(c, a), sub(d, a))), o = g.v.length / 3; g.v.push(...a, ...c, ...d); for (let k = 0; k < 3; k++) { g.n.push(...n); g.m.push(m); g.b.push(b); } g.uv.push(0, 0, len(sub(c, a)), 0, 0, len(sub(d, a))); g.i.push(o, o + 1, o + 2); }
  // Cella di edificio a telaio: solai, pilastri, tamponamenti sulle sole facce esterne (lati: +x -x +z -z).
  cella(b, { piani = 2, lati = 0, facciata = 0, interno = 1, tetto = false, spess = .35, colonna = .45, uv0 = [0, 0], sbalzo = 0 }) {
    if (!this.g) return; const { h } = this.blocchi[b], [x, y, z] = h, H = 2 * y / piani;
    for (let k = 0; k <= piani; k++) if (k < piani || tetto) this.scatola(b, [0, -y + k * H + (k === piani ? -.15 : .15), 0], [x, .15, z], interno);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.scatola(b, [sx * (x - colonna), 0, sz * (z - colonna)], [colonna, y, colonna], interno, null, 12);
    const pan = (c, u, w) => { // pannello: faccia fuori con le finestre, dentro grezza
      const o = add(c, mul(u[1], sbalzo)), P = (s, t, d) => add(add(add(o, mul(u[0], s * w)), [0, t * y, 0]), mul(u[1], d)), [U, V] = uv0, W = 2 * w;
      this.faccia(b, P(-1, -1, .02), P(1, -1, .02), P(1, 1, .02), P(-1, 1, .02), facciata, [U, V, U + W, V, U + W, V + 2 * y, U, V + 2 * y]); this.faccia(b, P(1, -1, -spess), P(-1, -1, -spess), P(-1, 1, -spess), P(1, 1, -spess), interno);
      this.faccia(b, P(-1, 1, .02), P(1, 1, .02), P(1, 1, -spess), P(-1, 1, -spess), interno); this.faccia(b, P(-1, -1, -spess), P(1, -1, -spess), P(1, -1, .02), P(-1, -1, .02), interno);
      this.faccia(b, P(1, -1, .02), P(1, -1, -spess), P(1, 1, -spess), P(1, 1, .02), interno); this.faccia(b, P(-1, -1, -spess), P(-1, -1, .02), P(-1, 1, .02), P(-1, 1, -spess), interno);
    };
    if (lati & 1) pan([x, 0, 0], [[0, 0, -1], [1, 0, 0]], z); if (lati & 2) pan([-x, 0, 0], [[0, 0, 1], [-1, 0, 0]], z); if (lati & 4) pan([0, 0, z], [[1, 0, 0], [0, 0, 1]], x); if (lati & 8) pan([0, 0, -z], [[-1, 0, 0], [0, 0, -1]], x);
  }
  // Prisma a otto vertici con solai, pilastri e facciate: base e cima sono quattro punti [x,z] nel mondo.
  // fuori: maschera dei lati esterni (bit k = lato da k a k+1). u: ascissa di partenza delle finestre per ogni lato.
  prisma(b, base, cima, y0, y1, { piani = 2, fuori = 15, facciata = 0, interno = 1, tetto = false, pieno = false, u = [0, 0, 0, 0], tettoM, soffitto = true, spess = .35, col = .5 } = {}) {
    if (!this.g) return; const L = (p, y) => this.loc(b, [p[0], y, p[1]]), at = t => base.map((p, k) => [p[0] + (cima[k][0] - p[0]) * t, p[1] + (cima[k][1] - p[1]) * t]), cx = P => [(P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4];
    const orario = (() => { let a = 0; for (let k = 0; k < 4; k++) { const p = base[k], q = base[(k + 1) % 4]; a += p[0] * q[1] - q[0] * p[1]; } return a > 0; })(), giro = P => orario ? [P[3], P[2], P[1], P[0]] : P;
    const lastra = (t, y, s, m) => { const P = giro(at(t)); this.faccia(b, ...P.map(p => L(p, y + s)), m); this.faccia(b, ...[...P].reverse().map(p => L(p, y)), m); for (let k = 0; k < 4; k++) this.faccia(b, L(P[k], y), L(P[(k + 1) % 4], y), L(P[(k + 1) % 4], y + s), L(P[k], y + s), m); };
    const H = y1 - y0; if (pieno) { const T = giro(cima), B = giro(base); this.faccia(b, ...T.map(p => L(p, y1)), tettoM ?? interno); this.faccia(b, ...[...B].reverse().map(p => L(p, y0)), interno); }
    else { for (let k = 0; k < piani; k++) lastra(k / piani, y0 + H * k / piani + .02, .28, interno); if (tetto) lastra(1, y1 - .3, .32, tettoM ?? interno); }
    const cb = cx(base), ct = cx(cima);
    if (!pieno) for (let k = 0; k < 4; k++) { const a = mix([...base[k]], cb, .08), c = mix([...cima[k]], ct, .08); this.trave(b, this.loc(b, [a[0], y0, a[1]]), this.loc(b, [c[0], y1, c[1]]), col, col, interno, [1, 0, 0]); }
    for (let k = 0; k < 4; k++) {
      if (!pieno && !(fuori >> k & 1)) continue; let a = k, c = (k + 1) % 4; if (orario) [a, c] = [c, a]; const m = fuori >> k & 1 ? facciata : interno;
      const A = base[a], B = base[c], A1 = cima[a], B1 = cima[c], w = Math.hypot(B[0] - A[0], B[1] - A[1]), w1 = Math.hypot(B1[0] - A1[0], B1[1] - A1[1]), U = u[k];
      this.faccia(b, L(A, y0), L(B, y0), L(B1, y1), L(A1, y1), m, [U, y0, U + w, y0, U + (w + w1) / 2, y1, U + (w - w1) / 2, y1]);
      if (!pieno) { const i = (p, q) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d) || 1; return [p[0] + d[0] / l * spess, p[1] + d[1] / l * spess]; }, a0 = i(A, cb), b0 = i(B, cb), a1 = i(A1, ct), b1 = i(B1, ct); this.faccia(b, L(b0, y0), L(a0, y0), L(a1, y1), L(b1, y1), interno); this.faccia(b, L(A1, y1), L(B1, y1), L(b1, y1), L(a1, y1), interno); this.faccia(b, L(a0, y0), L(b0, y0), L(B, y0), L(A, y0), interno); }
    }
  }
  // Muro con apertura ad arco. O: angolo in basso a sinistra visto da fuori, U verso destra, N verso fuori (unitari).
  arco(b, O, U, N, w, h, s, { luce, imposta, acuto = 0, m = 0, seg = 8, x0 = (w - luce) / 2, ghiera = 0, m2 } = {}) {
    if (!this.g) return; const P = (x, y, z) => this.loc(b, [O[0] + U[0] * x + N[0] * z, O[1] + y, O[2] + U[2] * x + N[2] * z]), r = luce / 2, xc = x0 + r, pt = [];
    for (let k = 0; k <= seg; k++) { const t = k / seg, a = Math.PI * (1 - t); let x = Math.cos(a) * r, y = Math.sin(a) * r; if (acuto) { const R = r * (1 + acuto), c = R - r, xx = Math.abs(x); y = Math.sqrt(Math.max(0, R * R - (xx + c) ** 2)); } pt.push([xc + x, imposta + y]); }
    const q = (a, c, d, e, z) => z ? this.faccia(b, P(...a, 0), P(...c, 0), P(...d, 0), P(...e, 0), m, [...a, ...c, ...d, ...e]) : this.faccia(b, P(...c, -s), P(...a, -s), P(...e, -s), P(...d, -s), m, [...c, ...a, ...e, ...d]);
    for (const z of [1, 0]) { if (x0 > .01) q([0, 0], [x0, 0], [x0, imposta], [0, imposta], z), q([0, imposta], [x0, imposta], [x0, h], [0, h], z); const x1 = x0 + luce; if (x1 < w - .01) q([x1, 0], [w, 0], [w, imposta], [x1, imposta], z), q([x1, imposta], [w, imposta], [w, h], [x1, h], z); for (let k = 0; k < seg; k++) q(pt[k], pt[k + 1], [pt[k + 1][0], h], [pt[k][0], h], z); }
    const bordo = (a, c) => this.faccia(b, P(...a, 0), P(...a, -s), P(...c, -s), P(...c, 0), m2 ?? m); if (x0 > .01) bordo([x0, imposta], [x0, 0]); else 0; for (let k = 0; k < seg; k++) bordo(pt[k + 1], pt[k]); if (x0 + luce < w - .01) bordo([x0 + luce, 0], [x0 + luce, imposta]);
    this.faccia(b, P(0, h, 0), P(w, h, 0), P(w, h, -s), P(0, h, -s), m); this.faccia(b, P(w, 0, 0), P(w, 0, -s), P(w, h, -s), P(w, h, 0), m); this.faccia(b, P(0, 0, -s), P(0, 0, 0), P(0, h, 0), P(0, h, -s), m);
    if (ghiera) for (let k = 0; k < seg; k++) { const f = p => [xc + (p[0] - xc) * (1 + ghiera / r), imposta + (p[1] - imposta) * (1 + ghiera / r)], a = pt[k], c = pt[k + 1], A = f(a), D = f(c); this.faccia(b, P(...a, .18), P(...c, .18), P(...D, .18), P(...A, .18), m2 ?? m); this.faccia(b, P(...A, .18), P(...D, .18), P(...D, 0), P(...A, 0), m2 ?? m); }
  }
  // Asta a traliccio: quattro correnti e diagonali. Coordinate locali.
  traliccio(b, p, q, l, a, m, { n = 0, f = .12, su = [0, 1, 0] } = {}) {
    if (!this.g) return; const Q = qLungo(p, q, su), L = len(sub(q, p)), Y = rot(Q, [0, 1, 0]), Z = rot(Q, [0, 0, 1]), at = (t, y, z) => add(add(mix(p, q, t), mul(Y, y * a / 2)), mul(Z, z * l / 2)); n = n || Math.max(1, Math.round(L / Math.max(l, a)));
    for (const y of [-1, 1]) for (const z of [-1, 1]) this.trave(b, at(0, y, z), at(1, y, z), f * 1.6, f * 1.6, m, su);
    for (let k = 0; k < n; k++) { const t = k / n, t1 = (k + 1) / n, s = k & 1 ? 1 : -1; for (const y of [-1, 1]) this.trave(b, at(t, y, s), at(t1, y, -s), f, f, m, su); for (const z of [-1, 1]) this.trave(b, at(t, s, z), at(t1, -s, z), f, f, m, su); }
  }
  // Ruota attorno a un punto tutto ciò che è stato costruito finora.
  inclina(q, o) { for (const b of this.blocchi) if (!(b.fl & FISSO)) { b.c = add(o, rot(q, sub(b.c, o))); b.q = qmul(q, b.q); b.ass = null; } for (const l of this.legami) { l.p = add(o, rot(q, sub(l.p, o))); l.n = rot(q, l.n); l.t = rot(q, l.t); } }
  // Torre a celle: xs e zs sono i bordi della griglia, ys le quote. dentro(a,c,k) dice se la cella esiste; piega sposta i vertici.
  torre({ xs, zs, ys, dentro = () => true, piega = (x, z) => [x, z], mat = 'acciaio', rho = 200, piani = () => 2, facciata = () => 0, interno = 1, tettoM, fondazione = true, gruppo = 0, extra = null, col }) {
    const nx = xs.length - 1, nz = zs.length - 1, ny = ys.length - 1, id = new Map(), da = this.blocchi.length, ok = (a, c, k) => a >= 0 && c >= 0 && k >= 0 && a < nx && c < nz && k < ny && dentro(a, c, k);
    for (let k = 0; k < ny; k++) for (let c = 0; c < nz; c++) for (let a = 0; a < nx; a++) if (ok(a, c, k)) {
      const P = [[a, c], [a + 1, c], [a + 1, c + 1], [a, c + 1]].map(([a, c]) => [xs[a], zs[c]]), B = P.map(p => piega(p[0], p[1], ys[k], true)), T = P.map(p => piega(p[0], p[1], ys[k + 1], false)), m = B.map((p, i) => [(p[0] + T[i][0]) / 2, (p[1] + T[i][1]) / 2]);
      const cx = m.reduce((s, p) => s + p[0], 0) / 4, cz = m.reduce((s, p) => s + p[1], 0) / 4, hx = (Math.abs(m[1][0] - m[0][0]) + Math.abs(m[2][0] - m[3][0])) / 4, hz = (Math.abs(m[3][1] - m[0][1]) + Math.abs(m[2][1] - m[1][1])) / 4;
      const b = this.blocco({ c: [cx, (ys[k] + ys[k + 1]) / 2, cz], h: [Math.max(.6, hx), (ys[k + 1] - ys[k]) / 2, Math.max(.6, hz)], mat, rho: typeof rho === 'function' ? rho(k) : rho, vuoto: true, gruppo }); id.set(a + ',' + c + ',' + k, b);
      const fuori = (ok(a, c - 1, k) ? 0 : 1) | (ok(a + 1, c, k) ? 0 : 2) | (ok(a, c + 1, k) ? 0 : 4) | (ok(a - 1, c, k) ? 0 : 8);
      this.prisma(b, B, T, ys[k], ys[k + 1], { piani: piani(k), fuori, facciata: facciata(k, a, c), interno, tetto: !ok(a, c, k + 1), tettoM, col, u: [xs[a], zs[c], xs[a], zs[c]] }); extra?.(b, { a, c, k, fuori, B, T, y0: ys[k], y1: ys[k + 1], tetto: !ok(a, c, k + 1) });
    }
    if (fondazione) for (let c = 0; c < nz; c++) for (let a = 0; a < nx; a++) if (ok(a, c, 0)) { const b = this.blocchi[id.get(a + ',' + c + ',0')], f = this.blocco({ c: [b.c[0], ys[0] - 1, b.c[2]], h: [b.h[0], 1, b.h[2]], mat: 'cemento', fisso: true, gruppo }); this.scatola(f, [0, 0, 0], [b.h[0], .96, b.h[2]], interno); }
    return { id, da, a: this.blocchi.length };
  }
  // Edificio vicino, fermo: serve da ostacolo e da vincolo di gara.
  vicino(x, z, lx, h, lz, facciata, interno = 1, y = 0) { const b = this.blocco({ c: [x, y + h / 2, z], h: [lx / 2, h / 2, lz / 2], mat: 'cemento', fisso: true, vicino: true, gruppo: 99 }); this.scatola(b, [0, 0, 0], [lx / 2, h / 2, lz / 2], facciata, null, 12); this.scatola(b, [0, h / 2 + .3, 0], [lx / 2 + .2, .3, lz / 2 + .2], interno); this.scatola(b, [lx * .15, h / 2 + 1.6, -lz * .1], [lx * .16, 1.4, lz * .14], interno); return b; }
}
