// Modelli originali costruiti per via geometrica: motovedetta, zattera, naufrago, boa.
const lerp = (a, b, t) => a + (b - a) * t, stringi = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
class Maglia {
  constructor() { this.t = []; this.m = null; }
  tri(a, b, c, col, mat) { this.t.push([a, b, c, col, mat]); }
  quad(a, b, c, d, col, mat) { this.tri(a, b, c, col, mat); this.tri(a, c, d, col, mat); }
  // Scatola con facce inclinate: 8 vertici da due rettangoli (basso, alto) e smusso
  scatola([x0, y0, z0], [x1, y1, z1], col, mat, { rx0 = 0, rx1 = 0, rz = 0, s = 0.05 } = {}) {
    const an = (y, a0, a1, b) => { const q = Math.min(s, (a1 - a0) / 3, b / 1.5); return [[a0 + q, y, -b], [a1 - q, y, -b], [a1, y, -b + q], [a1, y, b - q], [a1 - q, y, b], [a0 + q, y, b], [a0, y, b - q], [a0, y, -b + q]]; };
    const zc = (z0 + z1) / 2, b = (z1 - z0) / 2, H = y1 - y0, f = k => [lerp(x0, x0 + rx0, k), lerp(x1, x1 - rx1, k), b - rz * k];
    const liv = [[y0, 0, 0], [y0 + s * 0.5, s * 0.5 / H, 1], [y1 - s, 1 - s / H, 1], [y1, 1, 0]].map(([y, k, p]) => { const [a0, a1, bb] = f(k), e = p ? 0 : s * 0.7; return an(y, a0 + e, a1 - e, bb - e).map(v => [v[0], v[1], v[2] + zc]); });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) { const k = (j + 1) % 8; this.quad(liv[i][j], liv[i + 1][j], liv[i + 1][k], liv[i][k], col, mat); }
    for (let j = 1; j < 7; j++) { this.tri(liv[3][0], liv[3][j + 1], liv[3][j], col, mat); this.tri(liv[0][0], liv[0][j], liv[0][j + 1], col, mat); }
  }
  tubo(p, r, col, mat, n = 8, chiuso = false) {
    const an = p.map((q, i) => {
      const a = p[chiuso ? (i - 1 + p.length) % p.length : Math.max(0, i - 1)], b = p[chiuso ? (i + 1) % p.length : Math.min(p.length - 1, i + 1)]; let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...d) || 1; d = d.map(x => x / l);
      let u = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; const m = Math.hypot(...s); s = s.map(x => x / m); u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
      const R = Array.isArray(r) ? r[i] : r; return Array.from({ length: n }, (_, k) => { const f = k / n * 2 * Math.PI; return [0, 1, 2].map(c => q[c] + R * (Math.cos(f) * s[c] + Math.sin(f) * u[c])); });
    });
    for (let i = 0; i < an.length - (chiuso ? 0 : 1); i++) for (let k = 0; k < n; k++) { const j = (i + 1) % an.length, m = (k + 1) % n; this.quad(an[i][k], an[i][m], an[j][m], an[j][k], col, mat); }
    if (!chiuso) for (const [a, v] of [[an[0], 1], [an[an.length - 1], 0]]) for (let k = 1; k < n - 1; k++) v ? this.tri(a[0], a[k + 1], a[k], col, mat) : this.tri(a[0], a[k], a[k + 1], col, mat);
  }
  sfera(c, r, col, mat, [sx, sy, sz] = [1, 1, 1], n = 12) { const f = (i, j) => { const a = i / n * Math.PI, b = j / n * 2 * Math.PI; return [c[0] + r * sx * Math.sin(a) * Math.cos(b), c[1] + r * sy * Math.cos(a), c[2] + r * sz * Math.sin(a) * Math.sin(b)]; }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) this.quad(f(i, j), f(i, j + 1), f(i + 1, j + 1), f(i + 1, j), col, mat); }
  // Solido di rotazione: profilo [[raggio, quota], ...] attorno all'asse d che parte da c
  tornio(c, prof, col, mat, d = [0, 1, 0], n = 16) {
    const l = Math.hypot(...d); d = d.map(x => x / l); const u = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let s = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; const m = Math.hypot(...s); s = s.map(x => x / m); const w = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
    const P = prof.map(([r, h]) => Array.from({ length: n }, (_, k) => { const f = k / n * 2 * Math.PI; return [0, 1, 2].map(i => c[i] + d[i] * h + r * (Math.cos(f) * s[i] + Math.sin(f) * w[i])); }));
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const q = (k + 1) % n; this.quad(P[i][k], P[i][q], P[i + 1][q], P[i + 1][k], col, mat); }
  }
  // Guscio stampato: livelli { y, x0, x1, w, r (raggio degli angoli), b (bombatura del fronte) }
  guscio(liv, col, mat, chiudi = true) {
    const giro = L => {
      const h = [], arco = (cx, cz, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); h.push([cx + L.r * Math.cos(a), cz + L.r * Math.sin(a)]); } };
      h.push([L.x0, 0], [L.x0, (L.w - L.r) * 0.5]); arco(L.x0 + L.r, L.w - L.r, Math.PI, Math.PI / 2, 6); for (let i = 1; i < 6; i++) h.push([lerp(L.x0 + L.r, L.x1 - L.r, i / 6), L.w]); arco(L.x1 - L.r, L.w - L.r, Math.PI / 2, 0, 6); for (let i = 1; i <= 5; i++) h.push([L.x1, (L.w - L.r) * (1 - i / 5)]);
      const xm = (L.x0 + L.x1) / 2, p = h.map(([x, z]) => [x + (L.b || 0) * (1 - (z / L.w) ** 2) * stringi((x - xm) / (L.x1 - xm)), L.y, z]); return [...p, ...p.slice(1, -1).reverse().map(q => [q[0], q[1], -q[2]])];
    };
    let a = giro(liv[0]); for (const L of liv.slice(1)) { const b = giro(L); for (let k = 0; k < a.length; k++) { const q = (k + 1) % a.length; this.quad(a[k], a[q], b[q], b[k], col, mat); } a = b; }
    if (chiudi) { const L = liv[liv.length - 1], c = [(L.x0 + L.x1) / 2, L.y, 0]; for (let k = 0; k < a.length; k++) this.tri(a[k], a[(k + 1) % a.length], c, col, mat); }
  }
  // Vetro ad angoli tondi con guarnizione, appoggiato alla superficie F(u,v), u e v tra -1 e 1
  finestra(F, r, bordo, dentro, mD, fuori, mF, spess = 0.02) {
    const e = 1e-3, sc = [0, 1].map(i => { const a = F(i ? 0 : 1, i ? 1 : 0), b = F(i ? 0 : -1, i ? -1 : 0); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2; }), N = 7, anello = g => { const o = [], ru = Math.min(1, r / sc[0]), rv = Math.min(1, r / sc[1]); for (const [su, sv, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i < N; i++) { const a = (a0 + i / (N - 1)) * Math.PI / 2; o.push([su * (1 - ru) + (ru + g / sc[0]) * Math.cos(a), sv * (1 - rv) + (rv + g / sc[1]) * Math.sin(a)]); } return o; };
    const pt = ([u, v], h) => { const p = F(u, v), a = F(u + e, v), b = F(u, v + e), x = a.map((q, i) => q - p[i]), y = b.map((q, i) => q - p[i]); let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const l = Math.hypot(...n), s = n[0] * p[0] + n[2] * p[2] < 0 ? -1 : 1; return p.map((q, i) => q + n[i] / l * s * h); };
    const R0 = anello(0).map(p => pt(p, 0.006)), R1 = anello(0.004).map(p => pt(p, spess)), R2 = anello(bordo).map(p => pt(p, spess)), R3 = anello(bordo + 0.012).map(p => pt(p, -0.004)), n = R0.length, giri = [0.75, 0.4]; let pr = R0; for (const g of giri) { const q = anello(0).map(([u, v]) => pt([u * g, v * g], 0.006)); for (let k = 0; k < n; k++) { const j = (k + 1) % n; this.quad(pr[k], pr[j], q[j], q[k], dentro, mD); } pr = q; } const c = pt([0, 0], 0.006); for (let k = 0; k < n; k++) this.tri(pr[k], pr[(k + 1) % n], c, dentro, mD);
    if (bordo) for (const [A, B] of [[R0, R1], [R1, R2], [R2, R3]]) for (let k = 0; k < n; k++) { const j = (k + 1) % n; this.quad(A[k], A[j], B[j], B[k], fuori, mF); }
  }
  // Normali levigate sotto l'angolo dato
  dati(ang = 38) {
    const cm = Math.cos(ang * Math.PI / 180), fac = [], per = new Map(), ch = p => p.map(x => Math.round(x * 2000)).join();
    for (const [a, b, c] of this.t) { const u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); fac.push(l < 1e-9 ? null : { n: n.map(x => x / l), l }); }
    this.t.forEach((t, i) => { if (fac[i]) for (let k = 0; k < 3; k++) { const q = ch(t[k]); per.has(q) || per.set(q, []); per.get(q).push(fac[i]); } });
    const out = []; this.t.forEach((t, i) => { const f = fac[i]; if (!f) return; for (let k = 0; k < 3; k++) { const n = [0, 0, 0]; for (const g of per.get(ch(t[k]))) { const d = g.n[0] * f.n[0] + g.n[1] * f.n[1] + g.n[2] * f.n[2]; if (d > cm) for (let c = 0; c < 3; c++) n[c] += g.n[c] * g.l; } const l = Math.hypot(...n) || 1; out.push(...t[k], n[0] / l, n[1] / l, n[2] / l, t[3][0], t[3][1], t[3][2], t[3][3] || 0, t[4][0], t[4][1], t[4][2] || 0, t[4][3] || 0); } });
    return new Float32Array(out);
  }
}
// Forme dello scafo: s da 0 (poppa) a 1 (prua)
export const SCAFO = {
  l: 15.2, x: s => -7.5 + s * 14.4,
  largo: s => 2.32 * (s < 0.5 ? 0.93 + 0.07 * Math.sin(s * Math.PI) : Math.pow(Math.max(0, 1 - ((s - 0.5) / 0.5) ** 2.5), 0.62)),
  bordo: s => 1.12 + 0.95 * s ** 2.4, chiglia: s => -0.92 + (s > 0.68 ? 2.5 * ((s - 0.68) / 0.32) ** 2.3 : 0),
  spigolo: s => -0.34 + (s > 0.4 ? 1.35 * ((s - 0.4) / 0.6) ** 2 : 0),
  slancio: (s, y) => 1.05 * s ** 7 * (y + 0.5) * 0.42
};
const ARANCIO = [0.60, 0.092, 0.014], BLU = [0.012, 0.026, 0.055], BIANCO = [0.66, 0.67, 0.65], GRIGIO = [0.20, 0.215, 0.22], PONTE = [0.17, 0.185, 0.19], NERO = [0.02, 0.021, 0.022], VETRO = [0.012, 0.018, 0.022], ACCIAIO = [0.56, 0.57, 0.57], BRONZO = [0.42, 0.27, 0.12], CIMA = [0.42, 0.36, 0.25], GIALLO = [0.62, 0.34, 0.01];
// Tipi: 0 vetroresina verniciata, 1 scafo, 2 ponte antiscivolo, 3 gomma, 4 vetro, 5 metallo, 6 tessuto, 7 luce fissa, 8 luce a lampi, 9 plastica
const vern = [0.32, 0, 0, 0.6], opaco = [0.7, 0, 0, 0.8], fasc = [0.3, 0, 1, 1], ponte = [0.8, 0, 2, 0.8], gomma = [0.62, 0, 3, 0.8], vetro = [0.04, 0, 4, 0], met = [0.24, 1, 5, 0.5], zinc = [0.5, 0.85, 5, 1], tela = [0.85, 0, 6, 0.5], luce = [0.2, 0, 7, 0], lampo = [0.12, 0, 8, 0], plast = [0.4, 0, 9, 0.4];

export function motovedetta() {
  const m = new Maglia(), N = 84, S = SCAFO, K1 = 6, K2 = 9, sez = i => {
    const s = i / N, b = S.largo(s), y0 = S.chiglia(s), ys = Math.max(S.spigolo(s), y0 + 0.02), yb = S.bordo(s), bs = b * 0.9 * Math.min(1, 0.35 + (yb - ys) / 1.1), P = [];
    const pt = (y, z) => [S.x(s) + S.slancio(s, y), y, z];
    for (let k = 0; k <= K1; k++) { const f = k / K1; P.push(pt(lerp(y0, ys, f ** 1.15), bs * f)); }
    const o = 0.07 * Math.min(1, b); P.push(pt(ys - 0.012, bs + o)); P.push(pt(ys + 0.05, bs + o * 0.9));
    for (let k = 1; k <= K2; k++) { const f = k / K2; P.push(pt(lerp(ys + 0.05, yb, f), lerp(bs + 0.05 * Math.min(1, b), b, f ** 0.8))); }
    return P;
  };
  let a = sez(0); const spec = p => [p[0], p[1], -p[2]], due = f => { for (const g of [1, -1]) f(g); };
  { const c = [a[0][0], 0.2, 0]; for (let k = 0; k < a.length - 1; k++) { m.tri(c, a[k], a[k + 1], BLU, fasc); m.tri(c, spec(a[k + 1]), spec(a[k]), BLU, fasc); } m.tri(c, a[a.length - 1], spec(a[a.length - 1]), BLU, fasc); }
  for (let i = 1; i <= N; i++) { const b = sez(i); for (let k = 0; k < a.length - 1; k++) { m.quad(a[k], b[k], b[k + 1], a[k + 1], BLU, fasc); m.quad(spec(a[k]), spec(a[k + 1]), spec(b[k + 1]), spec(b[k]), BLU, fasc); } a = b; }
  // Pattini sul fondo, dritto di prua in acciaio
  due(g => { for (const f of [0.4, 0.72]) { const p = []; for (let i = 0; i <= 24; i++) { const s = 0.04 + i / 24 * 0.68, y0 = S.chiglia(s), ys = S.spigolo(s), bs = S.largo(s) * 0.9; p.push([S.x(s), lerp(y0, ys, f ** 1.15) - 0.02, bs * f * g]); } m.tubo(p, 0.035, BLU, fasc, 5); } });
  { const p = []; for (let i = 0; i <= 18; i++) { const y = lerp(-0.2, 2.35, i / 18); let s = 0.7; while (s < 1 && S.chiglia(s) < y) s += 0.002; s = Math.min(1, s); p.push([S.x(s) + S.slancio(s, y) + 0.01, y, 0]); } m.tubo(p, 0.035, ACCIAIO, met, 8); }
  // Falchetta, ponte
  const orlo = (s, d, y) => [S.x(s) + S.slancio(s, y), y, Math.max(0, S.largo(s) - d)], alza = s => 0.12 + 0.30 * stringi((s - 0.45) * 3), yp = s => S.bordo(s) - 0.05;
  for (let i = 0; i < N; i++) { const s0 = i / N, s1 = (i + 1) / N, y0 = S.bordo(s0), y1 = S.bordo(s1), h0 = alza(s0), h1 = alza(s1);
    due(g => { const q = (s, d, y) => { const p = orlo(s, d, y); return [p[0], y, p[2] * g]; }, A = [q(s0, 0, y0), q(s1, 0, y1), q(s1, 0.03, y1 + h1), q(s0, 0.03, y0 + h0)], C = [q(s0, -0.03, y0 + h0 + 0.02), q(s1, -0.03, y1 + h1 + 0.02), q(s1, 0.06, y1 + h1 + 0.045), q(s0, 0.06, y0 + h0 + 0.045)], D = [q(s0, 0.13, y0 + h0 + 0.02), q(s1, 0.13, y1 + h1 + 0.02)], B = [q(s0, 0.10, y0 + h0), q(s1, 0.10, y1 + h1), q(s1, 0.10, y1 - 0.08), q(s0, 0.10, y0 - 0.08)];
      const F = (p, c, mt) => g > 0 ? m.quad(p[0], p[1], p[2], p[3], c, mt) : m.quad(p[3], p[2], p[1], p[0], c, mt); F(A, BLU, fasc); F([A[3], A[2], C[1], C[0]], ACCIAIO, zinc); F(C, ACCIAIO, zinc); F([C[3], C[2], D[1], D[0]], ACCIAIO, zinc); F([D[0], D[1], B[1], B[0]], BIANCO, opaco); F(B, BIANCO, opaco);
      const e = [B[3], B[2]]; for (let k = 1; k <= 3; k++) { const f = 1 - k / 3, c = [B[3], B[2]].map(p => [p[0], p[1] + 0.05 * (1 - f * f), p[2] * f]); F([e[0], e[1], c[1], c[0]], PONTE, ponte); e[0] = c[0]; e[1] = c[1]; } }); }
  // Parabordo a sezione di D, in elementi imbullonati, e cuscino di prua
  due(g => { const n = 11; for (let j = 0; j < n; j++) { const p = []; for (let i = 0; i <= 8; i++) { const s = (j + 0.012 + i / 8 * 0.976) / n * 0.965, q = orlo(s, -0.045, S.bordo(s) - 0.12); p.push([q[0], q[1], q[2] * g]); } m.tubo(p, 0.10, NERO, gomma, 12); }
    const p = []; for (let i = 0; i <= 60; i++) { const s = i / 60 * 0.965, q = orlo(s, -0.012, S.bordo(s) - 0.245); p.push([q[0], q[1], q[2] * g]); } m.tubo(p, 0.022, ACCIAIO, zinc, 6); });
  for (let j = 0; j < 5; j++) { const p = []; for (let i = -8; i <= 8; i++) { const z = i / 8 * 0.42 * (1 - j * 0.05), s = 0.5 + 0.5 * (1 - (Math.abs(z) / 2.32) ** (1 / 0.62)) ** 0.4, q = orlo(s, 0, S.bordo(s) + 0.22 - j * 0.15); p.push([q[0] + 0.06, q[1], z * 1.12]); } m.tubo(p, 0.085, NERO, gomma, 10); }

  // Tuga bassa e timoneria: gusci stampati
  const kk = y => (y - 1.9) / 1.52, alto = { w: y => 1.5 - 0.2 * kk(y), xf: y => 2.0 - 0.62 * kk(y), xb: y => -2.5 + 0.25 * kk(y), b: 0.2 }, basso = { w: y => 1.66 - 0.10 * (y - 1.1), xf: y => 3.75 - 0.95 * (y - 1.1) };
  const LB = (y, e = 0) => ({ y, x0: -2.95 + e, x1: basso.xf(y) - e, w: basso.w(y) - e, r: 0.3, b: 0.3 }), LA = (y, e = 0) => ({ y, x0: alto.xb(y) + e, x1: alto.xf(y) - e, w: alto.w(y) - e, r: 0.2, b: alto.b });
  m.guscio([LB(1.0), LB(1.35), LB(1.7), LB(1.86), LB(1.93, 0.02), LB(1.975, 0.06), LB(1.99, 0.12)], ARANCIO, vern);
  m.guscio([LB(1.992, 0.24), LB(1.998, 0.26)], PONTE, ponte);
  m.guscio([LA(1.98, -0.05), LA(2.04, -0.03), LA(2.09), LA(2.5), LA(3.0), LA(3.36)], ARANCIO, vern, false);
  const T = (y, e) => ({ y, x0: -2.52 + e, x1: 1.72 - e, w: 1.48 - e, r: 0.3, b: 0.24 }); m.guscio([T(3.36, 0.16), T(3.355, 0.05), T(3.37, 0.01), T(3.42, 0), T(3.47, 0.015), T(3.505, 0.05), T(3.525, 0.12), T(3.54, 0.4)], BIANCO, vern);
  m.guscio([T(3.531, 0.3), T(3.546, 0.32)], PONTE, ponte);
  // Vetri
  const guar = [0.045, VETRO, vetro, NERO, gomma, 0.022];
  due(g => { const x = [[-2.05, -1.38], [-1.22, -0.46], [-0.30, 0.46], [0.62, 1.42]]; x.forEach(([p, q], k) => m.finestra((u, v) => { const y = 2.74 + v * 0.36, d = k === 3 ? -0.17 * (v + 0.1) * (u + 1) / 2 : 0; return [lerp(p, q, (u + 1) / 2) + d, y, g * alto.w(y)]; }, 0.09, ...guar));
    m.finestra((u, v) => [1.75 + u * 0.2, 1.52 + v * 0.2, g * basso.w(1.52 + v * 0.2)], 0.2, 0.04, VETRO, vetro, ACCIAIO, met, 0.03); m.finestra((u, v) => [-0.2 + u * 0.2, 1.52 + v * 0.2, g * basso.w(1.52 + v * 0.2)], 0.2, 0.04, VETRO, vetro, ACCIAIO, met, 0.03); });
  const fronte = (z, y) => [alto.xf(y) + alto.b * (1 - (z / alto.w(y)) ** 2), y, z];
  for (const [p, q] of [[-1.16, -0.44], [-0.36, 0.36], [0.44, 1.16]]) m.finestra((u, v) => { const y = 2.75 + v * 0.40; return fronte(lerp(p, q, (u + 1) / 2) * (1 - 0.06 * v), y); }, 0.08, ...guar);
  for (const z of [-0.98, -0.18, 0.62]) { const b = fronte(z, 2.24), c = fronte(z + 0.18, 2.95), d = [0.045, 0.02, 0], P = (p, k = 1) => p.map((x, i) => x + d[i] * k); m.tornio(P(b, 0.3), [[0, 0.07], [0.03, 0.06], [0.035, 0]], NERO, plast, [1, 0.4, 0], 10); m.tubo([P(b), P(c)], 0.011, NERO, plast, 5); m.tubo([P(fronte(z + 0.06, 2.5), 0.75), P(fronte(z + 0.24, 3.08), 0.75)], 0.012, NERO, gomma, 5); }
  // Visiera, porta poppiera, prese d'aria
  m.finestra((u, v) => { const y = 2.55 + v * 0.62; return [alto.xb(y) - 0.0, y, 0.45 + u * 0.36]; }, 0.12, 0.03, ARANCIO, vern, NERO, gomma, 0.03); m.finestra((u, v) => { const y = 2.80 + v * 0.24; return [alto.xb(y) - 0.012, y, 0.45 + u * 0.22]; }, 0.08, 0.035, VETRO, vetro, NERO, gomma, 0.02); m.tubo([[-2.42, 2.5, 0.16], [-2.50, 2.5, 0.16], [-2.50, 2.36, 0.16], [-2.42, 2.36, 0.16]], 0.013, ACCIAIO, met, 6);
  for (const y of [2.2, 2.29, 2.38, 2.47]) m.scatola([alto.xb(y) - 0.035, y, -0.95], [alto.xb(y) + 0.02, y + 0.05, -0.35], GRIGIO, opaco, { s: 0.015 });
  // Corrimani, salvagenti, lancia-sagole
  due(g => { const mano = p => { m.tubo(p, 0.019, ACCIAIO, met, 8); }; mano([[-2.2, 3.40, g * 1.42], [-2.2, 3.60, g * 1.42], [-2.1, 3.64, g * 1.42], [1.1, 3.64, g * 1.42], [1.2, 3.60, g * 1.42], [1.2, 3.42, g * 1.42]]); for (const x of [-1.2, -0.1]) mano([[x, 3.45, g * 1.42], [x, 3.64, g * 1.42]]);
    mano([[-2.0, 2.18, g * 1.47], [-2.0, 2.18, g * 1.55], [1.3, 2.18, g * 1.55], [1.3, 2.18, g * 1.47]]);
    const cx = -1.55, cy = 1.5, z = g * 1.70; for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) { const w = j ? 0.16 : 1.5708 - 0.16, a0 = k * 1.5708 + (j ? -0.08 : 0.08), p = Array.from({ length: j ? 3 : 8 }, (_, i, n = j ? 2 : 7) => { const a = a0 + i / n * w; return [cx + Math.cos(a) * 0.27, cy + Math.sin(a) * 0.27, z]; }); m.tubo(p, j ? 0.069 : 0.065, j ? [0.6, 0.6, 0.57] : [0.62, 0.13, 0.02], tela, 9); }
    const sg = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832; sg.push([cx + Math.cos(a) * (0.33 + 0.028 * Math.abs(Math.sin(a * 2))), cy + Math.sin(a) * (0.33 + 0.028 * Math.abs(Math.sin(a * 2))), z + g * 0.02]); } m.tubo(sg, 0.011, CIMA, tela, 5, true); });
  // Tetto: alberatura a cavalletto, radar, cupola satellitare, FLIR, trombe, fari
  due(g => { const p = m.tubo.bind(m), A = [-2.0, 3.5, g * 0.92], B = [-1.6, 4.98, g * 0.42], C = [-0.72, 3.5, g * 0.92], D = [-1.12, 4.98, g * 0.42], l = (u, v, f) => u.map((x, i) => lerp(x, v[i], f)); p([A, B], [0.055, 0.045], BIANCO, vern, 12); p([C, D], [0.055, 0.045], BIANCO, vern, 12); for (const f of [0.33, 0.66]) p([l(A, B, f), l(C, D, f)], 0.026, BIANCO, vern, 8); p([l(A, B, 0.33), l(C, D, 0.66)], 0.018, BIANCO, vern, 8);
    for (const q of [A, C]) m.tornio([q[0], 3.53, q[2]], [[0.12, 0], [0.12, 0.02], [0.06, 0.03], [0.06, 0.08]], BIANCO, vern, [0, 1, 0], 14);
    m.tornio([-1.75, 3.53, g * 1.2], [[0.05, 0], [0.05, 0.03], [0.026, 0.05], [0.022, 0.22], [0.012, 0.24]], NERO, plast, [0, 1, 0], 10); m.tubo([[-1.75, 3.75, g * 1.2], [-1.82, 5.1, g * 1.22], [-1.95, 6.5 + g * 0.3, g * 1.26]], [0.011, 0.008, 0.004], BIANCO, plast, 6);
    // lampeggianti con calotta e base
    m.tornio([-1.9, 3.53, g * 0.52], [[0.11, 0], [0.11, 0.05], [0.095, 0.06]], NERO, plast, [0, 1, 0], 18); m.tornio([-1.9, 3.59, g * 0.52], [[0.092, 0], [0.09, 0.09], [0.07, 0.14], [0.03, 0.165], [0, 0.17]], [0.02, 0.07, 0.55, 1.6], lampo, [0, 1, 0], 18); });
  for (const f of [0.33, 0.66]) m.tubo([[lerp(-2.0, -1.6, f), lerp(3.5, 4.98, f), -lerp(0.92, 0.42, f)], [lerp(-2.0, -1.6, f), lerp(3.5, 4.98, f), lerp(0.92, 0.42, f)]], 0.026, BIANCO, vern, 8);
  m.guscio([{ y: 4.95, x0: -1.75, x1: -0.92, w: 0.58, r: 0.08 }, { y: 5.0, x0: -1.77, x1: -0.9, w: 0.6, r: 0.09 }, { y: 5.02, x0: -1.75, x1: -0.92, w: 0.58, r: 0.08 }], BIANCO, vern); m.tornio([-1.3, 5.0, 0], [[0.17, 0], [0.17, 0.12], [0.14, 0.17], [0.08, 0.19], [0.08, 0.25]], BIANCO, plast, [0, 1, 0], 20);
  m.tubo([[-1.62, 5.0, 0], [-1.62, 5.95, 0]], [0.032, 0.022], BIANCO, vern, 10); m.tornio([-1.62, 5.95, 0], [[0.05, 0], [0.05, 0.03], [0.036, 0.035]], NERO, plast, [0, 1, 0], 14); m.tornio([-1.62, 5.985, 0], [[0.036, 0], [0.036, 0.07]], [1, 0.95, 0.85, 1.6], luce, [0, 1, 0], 14); m.tornio([-1.62, 6.055, 0], [[0.05, 0], [0.045, 0.02], [0, 0.03]], NERO, plast, [0, 1, 0], 14);
  for (const [z, h] of [[-0.42, 0.13], [0.42, 0.1]]) m.tornio([-1.62, 5.02, z], [[0.03, 0], [0.03, 0.08], [0.075, 0.09], [0.08, 0.12], [0.06, 0.12 + h * 0.5], [0, 0.12 + h * 0.62]], BIANCO, plast, [0, 1, 0], 16);
  m.tornio([-1.42, 3.98, 0], [[0.12, -0.06], [0.24, 0], [0.29, 0.1], [0.29, 0.26], [0.26, 0.38], [0.18, 0.47], [0.08, 0.51], [0, 0.52]], BIANCO, plast, [0, 1, 0], 24); m.scatola([-1.9, 3.92, -0.2], [-0.85, 3.97, 0.2], BIANCO, vern, { s: 0.02 });
  m.tornio([0.95, 3.53, -0.02], [[0.11, 0], [0.11, 0.1], [0.08, 0.12]], BIANCO, plast, [0, 1, 0], 18); m.sfera([0.95, 3.76, -0.02], 0.135, BIANCO, plast, [1, 1, 1], 18); m.tornio([1.07, 3.77, 0.02], [[0.055, 0], [0.055, 0.02], [0.045, 0.022], [0, 0.018]], VETRO, vetro, [1, 0, 0], 14);
  for (const z of [-0.33, -0.45]) m.tornio([0.35, 3.62, z], [[0.02, 0], [0.022, 0.2], [0.035, 0.28], [0.075, 0.33], [0.07, 0.335], [0.02, 0.27]], ACCIAIO, met, [1, 0.03, 0], 14); m.scatola([0.28, 3.54, -0.5], [0.42, 3.63, -0.28], NERO, plast, { s: 0.02 });
  const faro = (c, d, acceso) => { m.tornio([c[0], 3.53, c[2]], [[0.075, 0], [0.075, 0.02], [0.028, 0.03], [0.028, c[1] - 3.53 - 0.13]], NERO, plast, [0, 1, 0], 14); m.tubo([[c[0], c[1], c[2] - 0.165], [c[0], c[1] - 0.14, c[2] - 0.13], [c[0], c[1] - 0.14, c[2] + 0.13], [c[0], c[1], c[2] + 0.165]], 0.014, NERO, met, 6);
    m.tornio(c, [[0, -0.15], [0.06, -0.145], [0.105, -0.1], [0.13, 0], [0.135, 0.12], [0.145, 0.125], [0.145, 0.15], [0.125, 0.152]], NERO, plast, d, 22); m.tornio(c, [[0.125, 0.145], [0, 0.155]], acceso ? [1, 0.93, 0.82, 1.5] : VETRO, acceso ? luce : vetro, d, 22); };
  faro([1.1, 3.86, 0.75], [1, -0.05, 0.12], true); faro([1.1, 3.86, -0.8], [1, -0.02, -0.2], false);
  m.scatola([-2.45, 3.62, -0.16], [-2.38, 3.76, 0.16], NERO, plast, { s: 0.02 }); m.scatola([-2.47, 3.64, -0.13], [-2.44, 3.74, 0.13], [0.9, 0.92, 0.95], plast, { s: 0.01 });
  due(g => { const c = g > 0 ? [0.03, 0.7, 0.2, 1.0] : [0.8, 0.03, 0.02, 1.0]; m.scatola([0.7, 3.27, g > 0 ? 1.36 : -1.45], [1.05, 3.45, g > 0 ? 1.45 : -1.36], NERO, plast, { s: 0.02 }); m.tornio([0.95, 3.31, g * 1.49], [[0.04, 0], [0.043, 0.05], [0.04, 0.1]], c, luce, [0, 1, 0], 14); m.tornio([0.95, 3.29, g * 1.49], [[0.05, 0], [0.05, 0.02]], NERO, plast, [0, 1, 0], 14); m.tornio([0.95, 3.41, g * 1.49], [[0.05, 0], [0.045, 0.02], [0, 0.025]], NERO, plast, [0, 1, 0], 14); });

  // Ringhiere: montanti con piastra, corrente rigido e due cavi
  const rail = (s0, s1, n, g, alt) => { const top = [], c1 = [], c2 = [], q = s => { const o = orlo(s, 0.05, 0); return [S.x(s) + S.slancio(s, S.bordo(s)), S.bordo(s) + alza(s) + 0.04, o[2] * g]; }; for (let i = 0; i <= n; i++) { const p = q(lerp(s0, s1, i / n)), h = f => [p[0], p[1] + alt * f, p[2] * (1 - 0.03 * f)]; m.tubo([p, h(1)], 0.017, ACCIAIO, met, 8); m.tornio(p, [[0.045, -0.005], [0.045, 0.012], [0.024, 0.016], [0.024, 0.05]], ACCIAIO, met, [0, 1, 0], 10); c1.push(h(0.66)); c2.push(h(0.33)); } const M_ = n * 4; for (let i = 0; i <= M_; i++) { const p = q(lerp(s0, s1, i / M_)); top.push([p[0], p[1] + alt, p[2] * 0.97]); } m.tubo(top, 0.02, ACCIAIO, met, 8); m.tubo(c1, 0.007, ACCIAIO, met, 5); m.tubo(c2, 0.007, ACCIAIO, met, 5); return top; };
  due(g => { rail(0.56, 0.975, 9, g, 0.6); rail(0.015, 0.33, 6, g, 0.72); }); { const s = 0.975, y = S.bordo(s) + alza(s) + 0.64, z = orlo(s, 0.05, 0)[2] * 0.97, x = S.x(s) + S.slancio(s, S.bordo(s)); m.tubo([[x, y, z], [x + 0.28, y, z * 0.75], [x + 0.38, y, 0], [x + 0.28, y, -z * 0.75], [x, y, -z]], 0.02, ACCIAIO, met, 8); }

  // Prora: verricello, ancora, bitte, passacavi, boccaporto, cima adugliata
  const py = x => yp((x + 7.5) / 14.4);
  m.scatola([4.72, py(4.9) - 0.04, -0.2], [5.1, py(4.9) + 0.16, 0.2], GRIGIO, opaco, { s: 0.03 }); m.tornio([4.9, py(4.9) + 0.18, -0.36], [[0.1, 0], [0.12, 0.02], [0.075, 0.05], [0.07, 0.14], [0.12, 0.17], [0.12, 0.2], [0.05, 0.21], [0.05, 0.52], [0.12, 0.53], [0.12, 0.56], [0.07, 0.59], [0.075, 0.67], [0.12, 0.70], [0.1, 0.72]], ACCIAIO, zinc, [0, 0, 1], 18);
  { const y = py(6.3) + 0.12; m.tubo([[5.1, y, 0], [6.9, y + 0.30, 0]], 0.028, ACCIAIO, zinc, 8); due(g => { m.scatola([6.15, y + 0.05, g > 0 ? 0.03 : -0.26], [6.72, y + 0.1, g > 0 ? 0.26 : -0.03], ACCIAIO, zinc, { rx1: 0.2, s: 0.015 }); }); m.tubo([[6.2, y + 0.1, -0.32], [6.2, y + 0.1, 0.32]], 0.022, ACCIAIO, zinc, 8); }
  due(g => { for (const x of [4.3, -6.7]) { const z = g * (x > 0 ? 1.15 : 1.85), y = py(x) + (x > 0 ? 0.02 : -0.02); m.scatola([x - 0.26, y, z - 0.09], [x + 0.26, y + 0.03, z + 0.09], ACCIAIO, zinc, { s: 0.01 }); for (const d of [-0.14, 0.14]) m.tornio([x + d, y + 0.02, z], [[0.055, 0], [0.05, 0.16], [0.07, 0.19], [0.07, 0.215], [0.03, 0.23], [0, 0.23]], ACCIAIO, zinc, [0, 1, 0], 14); } });
  { const x = 3.95, y = py(3.9) + 0.03; m.guscio([{ y, x0: x - 0.32, x1: x + 0.32, w: 0.32, r: 0.08 }, { y: y + 0.09, x0: x - 0.32, x1: x + 0.32, w: 0.32, r: 0.08 }, { y: y + 0.12, x0: x - 0.29, x1: x + 0.29, w: 0.29, r: 0.07 }], BIANCO, vern); due(g => m.tubo([[x - 0.2, y + 0.12, g * 0.2], [x - 0.2, y + 0.16, g * 0.2], [x - 0.05, y + 0.16, g * 0.2], [x - 0.05, y + 0.12, g * 0.2]], 0.012, ACCIAIO, met, 6)); }
  const duglia = (x, z, R, g) => { const p = [], y = py(x) + 0.01; for (let i = 0; i <= 150; i++) { const a = i / 150 * 6.2832 * 6.3, k = i / 150, l = Math.floor(k * 3); p.push([x + Math.cos(a) * (R - (k * 3 % 1) * 0.10), y + 0.03 + l * 0.032, z + Math.sin(a) * (R - (k * 3 % 1) * 0.10)]); } m.tubo(p, 0.019, g, tela, 6); }; duglia(4.35, -0.62, 0.27, CIMA); duglia(-7.0, 0.35, 0.27, [0.05, 0.12, 0.3]);
  // Cannone ad acqua sul tetto della tuga
  m.tornio([3.0, 1.98, 0.75], [[0.1, 0], [0.1, 0.03], [0.045, 0.04], [0.045, 0.3], [0.065, 0.31], [0.065, 0.42], [0.03, 0.44]], [0.5, 0.03, 0.02], vern, [0, 1, 0], 14); m.tornio([2.95, 2.36, 0.75], [[0.03, -0.1], [0.05, 0], [0.045, 0.3], [0.03, 0.42], [0.045, 0.44], [0.04, 0.5], [0.02, 0.49]], [0.5, 0.03, 0.02], vern, [1, 0.3, 0.1], 14);
  // Pozzetto: zattere in contenitore, cassoni, verricello di rimorchio, archetto, gru
  due(g => { const x = -3.75, y = 1.55, z = g * 1.35; m.tornio([x - 0.55, y, z], [[0, 0], [0.2, 0.01], [0.27, 0.05], [0.29, 0.12], [0.29, 0.53], [0.30, 0.535], [0.30, 0.565], [0.29, 0.57], [0.29, 0.98], [0.27, 1.05], [0.2, 1.09], [0, 1.1]], BIANCO, plast, [1, 0, 0], 22); for (const d of [-0.3, 0.3]) { m.tornio([x + d - 0.02, y, z], [[0.294, 0], [0.297, 0.002], [0.297, 0.038], [0.294, 0.04]], NERO, tela, [1, 0, 0], 22); m.scatola([x + d - 0.04, py(x) - 0.05, z - 0.28], [x + d + 0.04, y - 0.18, z + 0.28], ACCIAIO, zinc, { s: 0.01 }); } });
  m.guscio([{ y: 1.0, x0: -5.5, x1: -4.75, w: 0.62, r: 0.06 }, { y: 1.5, x0: -5.5, x1: -4.75, w: 0.62, r: 0.06 }, { y: 1.53, x0: -5.53, x1: -4.72, w: 0.65, r: 0.07 }, { y: 1.58, x0: -5.53, x1: -4.72, w: 0.65, r: 0.07 }, { y: 1.6, x0: -5.5, x1: -4.75, w: 0.62, r: 0.06 }], BIANCO, vern);
  m.tornio([-3.6, 1.42, -0.42], [[0.3, 0], [0.3, 0.03], [0.14, 0.04], [0.14, 0.05]], GRIGIO, zinc, [0, 0, 1], 22); m.tornio([-3.6, 1.42, 0.37], [[0.14, 0], [0.14, 0.01], [0.3, 0.02], [0.3, 0.05]], GRIGIO, zinc, [0, 0, 1], 22); { const p = []; for (let i = 0; i <= 420; i++) { const f = i / 420, l = Math.floor(f * 2), k = f * 2 % 1; p.push([-3.6 + Math.cos(f * 6.2832 * 42) * (0.19 + l * 0.035), 1.42 + Math.sin(f * 6.2832 * 42) * (0.19 + l * 0.035), lerp(-0.36, 0.36, l ? 1 - k : k)]); } m.tubo(p, 0.018, [0.5, 0.5, 0.46], tela, 5); } m.scatola([-3.85, 1.0, -0.5], [-3.35, 1.16, 0.5], GRIGIO, opaco, { s: 0.02 });
  due(g => m.tubo([[-6.05, 1.05, g * 1.85], [-6.1, 2.2, g * 1.68], [-6.12, 2.45, g * 1.5], [-6.12, 2.55, g * 1.2], [-6.12, 2.57, 0]], 0.05, ARANCIO, vern, 12)); due(g => m.tubo([[-5.5, 1.05, g * 1.9], [-6.1, 2.15, g * 1.69]], 0.032, ARANCIO, vern, 10)); m.tubo([[-5.95, 1.0, 0], [-5.95, 1.85, 0]], 0.075, ACCIAIO, zinc, 14); m.tubo([[-5.95, 1.65, -0.3], [-5.95, 1.65, 0.3]], 0.035, ACCIAIO, zinc, 10);
  m.tornio([-6.9, 1.02, -1.2], [[0.13, 0], [0.13, 0.03], [0.075, 0.05], [0.07, 0.85], [0.085, 0.86], [0.085, 0.98], [0.04, 1.0]], GIALLO, vern, [0, 1, 0], 14); m.tubo([[-6.9, 1.95, -1.2], [-6.4, 2.75, -1.05], [-5.7, 2.9, -0.9]], [0.055, 0.045, 0.035], GIALLO, vern, 10); m.tubo([[-6.85, 1.35, -1.2], [-6.5, 2.4, -1.08]], 0.03, ACCIAIO, met, 8); m.tubo([[-5.72, 2.88, -0.9], [-5.72, 2.1, -0.9]], 0.006, ACCIAIO, met, 4); m.tornio([-5.72, 1.98, -0.9], [[0, 0], [0.04, 0.03], [0.045, 0.09], [0.015, 0.13]], ACCIAIO, zinc, [0, 1, 0], 10);
  // Specchio di poppa: idrogetti, piattaforma, scaletta
  due(g => { m.tornio([-7.35, -0.32, g * 0.95], [[0.33, 0], [0.33, 0.12], [0.27, 0.16], [0.25, 0.42], [0.21, 0.46], [0.18, 0.45], [0.15, 0.1]], GRIGIO, zinc, [-1, 0, 0], 20); m.scatola([-8.05, -0.62, g * 0.95 - 0.24], [-7.78, -0.02, g * 0.95 + 0.24], GRIGIO, zinc, { rx0: 0.1, s: 0.03 }); m.tubo([[-7.45, 0.05, g * 1.3], [-7.95, -0.15, g * 1.15]], 0.025, ACCIAIO, met, 7); });
  m.scatola([-8.1, 0.24, -1.75], [-7.45, 0.31, 1.75], PONTE, ponte, { s: 0.02 }); due(g => m.tubo([[-7.5, 0.05, g * 1.6], [-8.05, 0.22, g * 1.6]], 0.03, ACCIAIO, zinc, 7)); due(g => m.tubo([[-7.62, 0.3, g * 0.22], [-7.62, 1.5, g * 0.22], [-7.4, 1.62, g * 0.22]], 0.02, ACCIAIO, met, 8)); for (const y of [0.55, 0.8, 1.05, 1.3]) m.tubo([[-7.62, y, -0.22], [-7.62, y, 0.22]], 0.016, ACCIAIO, met, 7);
  persona(m, [-4.35, 1.10, 0.75], [0.62, 0.30, 0.01], 0.2); persona(m, [-6.5, 1.08, 0.45], [0.62, 0.30, 0.01], -0.5);
  return m.dati();
}
const RIFL = [0.75, 0.77, 0.75], PELLE = [0.42, 0.25, 0.17];
function persona(m, [x, y, z], col, r = 0, busto = false) {
  const c = Math.cos(r), s = Math.sin(r), p = (a, b, d) => [x + a * c - d * s, y + b, z + a * s + d * c], d = col.map(v => v * 0.8);
  // torace ellittico: anelli di raggio diverso davanti e di lato
  const anelli = (L, cl, mt, n = 14) => { let a = null; for (const [h, rx, rz, ox = 0] of L) { const b = Array.from({ length: n }, (_, k) => { const f = k / n * 6.2832; return p(ox + Math.cos(f) * rx, h, Math.sin(f) * rz); }); if (a) for (let k = 0; k < n; k++) m.quad(a[k], a[(k + 1) % n], b[(k + 1) % n], b[k], cl, mt); a = b; } };
  if (!busto) due2(g => { m.tubo([p(0.03, 0.08, g * 0.13), p(0.04, 0.28, g * 0.125), p(0.05, 0.47, g * 0.12), p(0.0, 0.7, g * 0.105), p(0, 0.9, g * 0.09)], [0.075, 0.08, 0.08, 0.1, 0.11], d, tela, 11); m.tubo([p(0.035, 0.24, g * 0.127), p(0.04, 0.3, g * 0.125)], 0.086, RIFL, tela, 11); m.tornio(p(0, 0.0, g * 0.13), [[0.075, 0], [0.08, 0.02], [0.072, 0.1], [0.082, 0.2]], NERO, gomma, [0, 1, 0], 12); m.sfera(p(0.09, 0.05, g * 0.14), 0.075, NERO, gomma, [1.45, 0.72, 0.9], 10); });
  anelli([[0.80, 0.12, 0.17], [0.95, 0.13, 0.185], [1.02, 0.135, 0.175], [1.2, 0.14, 0.2], [1.36, 0.125, 0.21], [1.44, 0.09, 0.15], [1.49, 0.06, 0.07]], col, tela); anelli([[0.90, 0.14, 0.192], [0.96, 0.143, 0.194]], RIFL, tela);
  // giubbotto gonfiabile
  anelli([[1.02, 0.15, 0.17, 0.02], [1.05, 0.185, 0.2, 0.025], [1.25, 0.19, 0.205, 0.03], [1.34, 0.16, 0.19, 0.03], [1.37, 0.13, 0.17, 0.02]], [0.55, 0.05, 0.015], tela); anelli([[1.10, 0.193, 0.208, 0.026], [1.13, 0.194, 0.209, 0.026]], NERO, tela); m.tubo([p(0.15, 1.3, 0.09), p(0.05, 1.46, 0.1), p(-0.08, 1.48, 0), p(0.05, 1.46, -0.1), p(0.15, 1.3, -0.09)], 0.05, [0.55, 0.05, 0.015], tela, 9);
  due2(g => { m.tubo([p(0, 1.40, g * 0.17), p(0.0, 1.32, g * 0.25), p(0.05, 1.1, g * 0.30), p(0.16, 1.0, g * 0.28), p(0.30, 0.98, g * 0.2)], [0.07, 0.078, 0.066, 0.058, 0.05], col, tela, 11); m.tubo([p(0.075, 1.075, g * 0.298), p(0.11, 1.04, g * 0.292)], 0.068, RIFL, tela, 10); m.sfera(p(0.34, 0.98, g * 0.185), 0.05, NERO, gomma, [1.3, 0.8, 0.9], 9); });
  m.tubo([p(0, 1.46, 0), p(0.01, 1.58, 0)], 0.055, PELLE, tela, 10); m.sfera(p(0.015, 1.63, 0), 0.105, PELLE, [0.55, 0, 9, 0.2], [1, 1.18, 0.86], 14); m.sfera(p(0.115, 1.615, 0), 0.02, PELLE, [0.55, 0, 9, 0.2], [1, 1.2, 0.8], 6);
  anelli([[1.63, 0.125, 0.115, -0.015], [1.70, 0.138, 0.124, -0.01], [1.76, 0.128, 0.114, -0.012], [1.805, 0.09, 0.08, -0.015], [1.825, 0.01, 0.01, -0.015]], [0.66, 0.67, 0.65], [0.25, 0, 9, 0.4], 18); anelli([[1.688, 0.142, 0.128, -0.01], [1.705, 0.142, 0.128, -0.01]], NERO, plast, 18); m.scatola(p(0.09, 1.675, -0.09), p(0.18, 1.69, 0.09), NERO, plast, { s: 0.01 });
  m.tubo([p(0.05, 1.68, 0.115), p(0.06, 1.55, 0.09), p(0.08, 1.505, 0), p(0.06, 1.55, -0.09), p(0.05, 1.68, -0.115)], 0.008, NERO, tela, 5);
}
function due2(f) { f(1); f(-1); }
export function radar() { const m = new Maglia(); m.guscio([{ y: 0, x0: -0.05, x1: 0.05, w: 0.86, r: 0.04 }, { y: 0.03, x0: -0.085, x1: 0.085, w: 0.9, r: 0.06 }, { y: 0.13, x0: -0.085, x1: 0.085, w: 0.9, r: 0.06 }, { y: 0.16, x0: -0.05, x1: 0.05, w: 0.86, r: 0.04 }], BIANCO, plast); return m.dati(); }
export function zattera() {
  const m = new Maglia(), R = 1.45, an = (y, r) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * Math.PI; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  m.tubo(an(0.05, R), 0.24, NERO, gomma, 10, true); m.tubo(an(0.44, R), 0.22, ARANCIO, gomma, 10, true);
  const H = 12, n = 28, f = (i, j) => { const a = i / n * 2 * Math.PI, b = j / H, r = R * Math.max(0, Math.cos(b * 1.5708)) ** 0.8, l = 1 - 0.05 * Math.abs(Math.sin(a * 3)); return [Math.cos(a) * r * l, 0.55 + 1.15 * Math.sin(b * 1.5708) ** 0.9 * l, Math.sin(a) * r * l]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < H; j++) { if ((i < 3 || i > 24) && j < 7) continue; const c = j === 8 ? [0.7, 0.72, 0.7] : [0.68, 0.13, 0.012]; m.quad(f(i, j), f(i, j + 1), f(i + 1, j + 1), f(i + 1, j), c, tela); m.quad(f(i + 1, j), f(i + 1, j + 1), f(i, j + 1), f(i, j), [0.3, 0.06, 0.01], tela); }
  m.tubo([[0, 0.2, 0], [0, 0.3, 0]], R, NERO, gomma, 20); persona(m, [0.55, -0.35, 0.3], [0.5, 0.06, 0.02], 0.2, true); persona(m, [0.3, -0.4, -0.45], [0.03, 0.08, 0.2], -0.3, true);
  m.sfera([0, 1.76, 0], 0.07, [1, 0.96, 0.8, 3], lampo); return m.dati();
}
export function naufrago() { const m = new Maglia(); persona(m, [0, -1.25, 0], [0.8, 0.2, 0.01], 0, true); m.tubo(Array.from({ length: 20 }, (_, i) => [Math.cos(i / 20 * 6.2832) * 0.4, -0.02, Math.sin(i / 20 * 6.2832) * 0.4]), 0.11, [0.8, 0.2, 0.01], gomma, 8, true); m.sfera([0.1, 0.62, 0], 0.05, [1, 0.96, 0.8, 5], lampo, [1, 1, 1], 8); return m.dati(); }
export function boa() {
  const m = new Maglia(), G = [0.75, 0.5, 0.01]; m.tubo([[0, -0.75, 0], [0, -0.45, 0], [0, 0.35, 0], [0, 0.5, 0]], [0.7, 1.15, 1.15, 0.95], G, vern, 24);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.2832 + 0.7, c = Math.cos(a), s = Math.sin(a); m.tubo([[c * 0.8, 0.45, s * 0.8], [c * 0.28, 2.9, s * 0.28]], 0.04, G, vern, 7); const b = a + 1.5708; for (const [y, r] of [[1.3, 0.62], [2.1, 0.45]]) m.tubo([[c * r, y, s * r], [Math.cos(b) * r, y, Math.sin(b) * r]], 0.025, G, vern, 6); m.scatola([-0.3, 1.4, -0.02], [0.3, 1.9, 0.02], [0.01, 0.015, 0.05], vetro); }
  m.tubo([[0, 2.9, 0], [0, 3.0, 0]], 0.36, G, vern, 16); m.tubo([[0, 3.0, 0], [0, 3.25, 0]], 0.1, [1, 0.85, 0.3, 3], lampo, 10); m.tubo([[0.2, 3, 0.1], [0.2, 3.9, 0.1]], 0.015, ACCIAIO, met, 6); return m.dati();
}
