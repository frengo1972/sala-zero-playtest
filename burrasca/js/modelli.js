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
  // Normali levigate sotto l'angolo dato
  dati(ang = 38) {
    const cm = Math.cos(ang * Math.PI / 180), fac = [], per = new Map(), ch = p => p.map(x => Math.round(x * 2000)).join();
    for (const [a, b, c] of this.t) { const u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); fac.push(l < 1e-9 ? null : { n: n.map(x => x / l), l }); }
    this.t.forEach((t, i) => { if (fac[i]) for (let k = 0; k < 3; k++) { const q = ch(t[k]); per.has(q) || per.set(q, []); per.get(q).push(fac[i]); } });
    const out = []; this.t.forEach((t, i) => { const f = fac[i]; if (!f) return; for (let k = 0; k < 3; k++) { const n = [0, 0, 0]; for (const g of per.get(ch(t[k]))) { const d = g.n[0] * f.n[0] + g.n[1] * f.n[1] + g.n[2] * f.n[2]; if (d > cm) for (let c = 0; c < 3; c++) n[c] += g.n[c] * g.l; } const l = Math.hypot(...n) || 1; out.push(...t[k], n[0] / l, n[1] / l, n[2] / l, t[3][0], t[3][1], t[3][2], t[3][3] || 0, t[4][0], t[4][1]); } });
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
const ARANCIO = [0.78, 0.135, 0.012], BLU = [0.012, 0.028, 0.06], BIANCO = [0.74, 0.75, 0.73], GRIGIO = [0.23, 0.25, 0.26], NERO = [0.018, 0.02, 0.022], VETRO = [0.012, 0.018, 0.022], ACCIAIO = [0.6, 0.62, 0.64];
const vern = [0.28, 0], opaco = [0.75, 0], vetro = [0.04, 0], met = [0.3, 0.9], gomma = [0.62, 0];

export function motovedetta() {
  const m = new Maglia(), N = 44, S = SCAFO, sez = i => {
    const s = i / N, b = S.largo(s), y0 = S.chiglia(s), ys = Math.max(S.spigolo(s), y0 + 0.02), yb = S.bordo(s), bs = b * 0.9 * Math.min(1, 0.35 + (yb - ys) / 1.1), P = [];
    const pt = (y, z) => [S.x(s) + S.slancio(s, y), y, z];
    for (let k = 0; k <= 4; k++) { const f = k / 4; P.push(pt(lerp(y0, ys, f ** 1.15), bs * f)); }
    P.push(pt(ys + 0.05, bs + 0.05 * Math.min(1, b)));
    for (let k = 1; k <= 7; k++) { const f = k / 7; P.push(pt(lerp(ys + 0.05, yb, f), lerp(bs + 0.05 * Math.min(1, b), b, f ** 0.8))); }
    return P;
  };
  let a = sez(0); const spec = p => [p[0], p[1], -p[2]];
  { const c = [a[0][0], 0.2, 0]; for (let k = 0; k < a.length - 1; k++) { m.tri(c, a[k], a[k + 1], BLU, [0.28, 0.5]); m.tri(c, spec(a[k + 1]), spec(a[k]), BLU, [0.28, 0.5]); } m.tri(c, a[a.length - 1], spec(a[a.length - 1]), BLU, vern); }
  for (let i = 1; i <= N; i++) { const b = sez(i); for (let k = 0; k < a.length - 1; k++) { const f = (i - 0.5) / N, col = (f > 0.70 && f < 0.735 || f > 0.75 && f < 0.765) ? BIANCO : (f > 0.735 && f < 0.75) ? ARANCIO : BLU; m.quad(a[k], b[k], b[k + 1], a[k + 1], col, [0.28, 0.5]); m.quad(spec(a[k]), spec(a[k + 1]), spec(b[k + 1]), spec(b[k]), col, [0.28, 0.5]); } a = b; }
  // Falchetta, ponte, parabordo
  const orlo = (s, d, y) => [S.x(s) + S.slancio(s, y), y, Math.max(0, S.largo(s) - d)];
  for (let i = 0; i < N; i++) { const s0 = i / N, s1 = (i + 1) / N, y0 = S.bordo(s0), y1 = S.bordo(s1), h0 = 0.12 + 0.30 * stringi((s0 - 0.45) * 3), h1 = 0.12 + 0.30 * stringi((s1 - 0.45) * 3);
    for (const g of [1, -1]) { const q = (s, d, y) => { const p = orlo(s, d, y); return [p[0], y, p[2] * g]; }, A = [q(s0, 0, y0), q(s1, 0, y1), q(s1, 0.03, y1 + h1), q(s0, 0.03, y0 + h0)], B = [q(s0, 0.09, y0 + h0), q(s1, 0.09, y1 + h1), q(s1, 0.09, y1 - 0.08), q(s0, 0.09, y0 - 0.08)];
      const F = (p, c, mt) => g > 0 ? m.quad(p[0], p[1], p[2], p[3], c, mt) : m.quad(p[3], p[2], p[1], p[0], c, mt); F(A, BLU, vern); F([A[3], A[2], B[1], B[0]], BIANCO, vern); F(B, BIANCO, vern); F([B[3], B[2], [B[2][0], B[2][1] + 0.03, 0], [B[3][0], B[3][1] + 0.03, 0]], GRIGIO, opaco); } }
  for (const g of [1, -1]) { const p = []; for (let i = 0; i <= 40; i++) { const s = i / 40 * 0.985, q = orlo(s, -0.05, S.bordo(s) - 0.1); p.push([q[0], q[1], q[2] * g]); } m.tubo(p, 0.105, NERO, gomma, 8); }
  // Tuga e timoneria
  m.scatola([-2.9, 1.1, -1.62], [2.85, 1.95, 1.62], ARANCIO, vern, { rx1: 0.35, rz: 0.06, s: 0.1 });
  m.scatola([-2.5, 1.9, -1.5], [2.05, 3.42, 1.5], ARANCIO, vern, { rx0: 0.25, rx1: 0.62, rz: 0.2, s: 0.1 });
  m.scatola([-2.45, 3.38, -1.42], [1.75, 3.54, 1.42], BIANCO, vern, { rx0: 0.05, rx1: 0.1, rz: 0.05, s: 0.06 });
  const inc = y => (y - 1.9) / 1.52;
  for (const g of [1, -1]) for (let k = 0; k < 4; k++) { const x0 = -2.0 + k * 0.93, x1 = x0 + 0.78, z = y => g * (1.5 - 0.2 * inc(y) + 0.012), a = [[x0, 2.36, z(2.36)], [x1 + (k === 3 ? 0.12 : 0), 2.36, z(2.36)], [x1 - (k === 3 ? 0.12 : 0), 3.12, z(3.12)], [x0, 3.12, z(3.12)]]; const f = (e, c, mt, o) => { const cx = (x0 + x1) / 2, q = a.map(p => [cx + (p[0] - cx) * e, 2.74 + (p[1] - 2.74) * e, p[2] + g * o]); g > 0 ? m.quad(...q, c, mt) : m.quad(q[3], q[2], q[1], q[0], c, mt); }; f(1.1, NERO, gomma, 0); f(1, VETRO, vetro, 0.008); }
  for (let k = 0; k < 3; k++) { const z0 = -1.2 + k * 0.82, z1 = z0 + 0.76, x = y => 2.05 - 0.62 * inc(y) + 0.014, q = (e, o) => [[2.30, z0], [2.30, z1], [3.14, z1], [3.14, z0]].map(([y, z]) => { const yy = 2.72 + (y - 2.72) * e, zz = (z0 + z1) / 2 + (z - (z0 + z1) / 2) * e * (1 - 0.1 * inc(yy)); return [x(yy) + o, yy, zz]; }); const w = (p, c, mt) => m.quad(p[3], p[2], p[1], p[0], c, mt); w(q(1.07, 0), NERO, gomma); w(q(1, 0.008), VETRO, vetro); }
  for (const g of [1, -1]) { m.tubo([[1.2, 1.5, g * 1.63], [1.2, 1.5, g * 1.66]], 0.2, ACCIAIO, met, 16); m.tubo([[1.2, 1.5, g * 1.64], [1.2, 1.5, g * 1.68]], 0.155, VETRO, vetro, 16); m.tubo([[-0.2, 1.5, g * 1.63], [-0.2, 1.5, g * 1.66]], 0.2, ACCIAIO, met, 16); m.tubo([[-0.2, 1.5, g * 1.64], [-0.2, 1.5, g * 1.68]], 0.155, VETRO, vetro, 16);
    // corrimano e salvagente
    m.tubo([[-2.2, 3.62, g * 1.2], [1.3, 3.62, g * 1.2]], 0.022, ACCIAIO, met, 6); m.tubo(Array.from({ length: 18 }, (_, i) => [-2.0 + Math.cos(i / 18 * 6.2832) * 0.3, 1.52 + Math.sin(i / 18 * 6.2832) * 0.3, g * 1.7]), 0.075, [0.8, 0.25, 0.03], gomma, 8, true); }
  m.scatola([-2.52, 1.25, -0.4], [-2.44, 3.1, 0.4], BIANCO, vern, { s: 0.03 }); m.scatola([-2.56, 2.4, -0.24], [-2.4, 2.95, 0.24], VETRO, vetro, { s: 0.03 });
  // Albero, radar, antenne, fanali
  for (const g of [1, -1]) { m.tubo([[-1.9, 3.5, g * 0.85], [-1.45, 5.0, g * 0.35]], 0.05, BIANCO, vern, 8); m.tubo([[-0.7, 3.5, g * 0.85], [-1.2, 5.0, g * 0.35]], 0.05, BIANCO, vern, 8); m.tubo([[-1.7, 3.54, g * 1.15], [-1.95, 6.6 + g * 0.5, g * 1.2]], [0.022, 0.008], BIANCO, vern, 6); }
  m.scatola([-1.65, 4.95, -0.55], [-1.0, 5.03, 0.55], BIANCO, vern, { s: 0.02 }); m.tubo([[-1.3, 5.0, 0], [-1.3, 5.25, 0]], 0.13, BIANCO, vern, 12);
  m.tubo([[-1.5, 5.0, 0], [-1.5, 6.1, 0]], [0.035, 0.02], BIANCO, vern, 8); m.sfera([-1.5, 6.15, 0], 0.07, [1, 0.95, 0.85, 1.2], [0.5, 0]);
  m.sfera([-1.25, 4.35, 0], 0.27, BIANCO, vern, [1, 0.8, 1], 14); m.scatola([-0.7, 4.3, -0.12], [-0.45, 4.5, 0.12], NERO, vern, { s: 0.03 });
  for (const [z, c] of [[1.36, [0.05, 1, 0.25, 1.4]], [-1.36, [1, 0.04, 0.02, 1.4]]]) m.sfera([0.9, 3.42, z], 0.065, c, [0.5, 0]);
  m.sfera([-1.9, 3.72, 0.55], 0.11, [0.1, 0.25, 1, 2.2], [0.02, 0.96], [1, 1.1, 1]); m.sfera([-1.9, 3.72, -0.55], 0.11, [0.1, 0.25, 1, 2.2], [0.02, 0.96], [1, 1.1, 1]);
  m.tubo([[1.1, 3.54, 0.5], [1.1, 3.72, 0.5]], 0.05, NERO, gomma, 8); m.tubo([[0.98, 3.82, 0.5], [1.26, 3.82, 0.5]], 0.13, NERO, vern, 14); m.tubo([[1.262, 3.82, 0.5], [1.268, 3.82, 0.5]], 0.115, [1, 0.97, 0.9, 1.6], [0.5, 0], 14);
  // Ringhiere
  const rail = (s0, s1, n, g, alt) => { const top = [], mid = []; for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n), y = S.bordo(s) + 0.1 + 0.30 * stringi((s - 0.45) * 3), q = orlo(s, 0.09, S.bordo(s)); const p = [q[0], y, q[2] * g]; top.push([p[0], y + alt, p[2] * 0.97]); mid.push([p[0], y + alt * 0.52, p[2] * 0.985]); m.tubo([p, top[i]], 0.018, ACCIAIO, met, 6); } m.tubo(top, 0.022, ACCIAIO, met, 6); m.tubo(mid, 0.013, ACCIAIO, met, 5); };
  for (const g of [1, -1]) { rail(0.55, 0.985, 8, g, 0.62); rail(0.02, 0.32, 5, g, 0.72); }
  // Pozzetto di poppa: zattera, verricello, archetto di traino, bitte, portelli
  m.tubo([[-4.6, 1.55, -1.45], [-3.5, 1.55, -1.45]], 0.3, BIANCO, vern, 14); m.scatola([-4.7, 1.1, 0.75], [-3.4, 1.62, 1.75], ARANCIO, vern, { s: 0.06 }); m.tubo([[-4.0, 1.5, -0.35], [-4.0, 1.5, 0.35]], 0.24, GRIGIO, met, 14); m.scatola([-4.25, 1.1, -0.42], [-3.75, 1.4, 0.42], GRIGIO, opaco, { s: 0.03 });
  m.tubo([[-5.7, 1.1, -1.8], [-5.8, 2.35, -1.5], [-5.8, 2.55, -1.2], [-5.8, 2.55, 1.2], [-5.8, 2.35, 1.5], [-5.7, 1.1, 1.8]], 0.055, ARANCIO, vern, 10);
  m.scatola([3.5, 1.35, -0.42], [4.35, 1.62, 0.42], BIANCO, vern, { s: 0.05 }); m.tubo([[5.3, 1.55, 0], [5.3, 1.95, 0]], 0.09, GRIGIO, met, 12); m.tubo([[5.3, 1.82, -0.25], [5.3, 1.82, 0.25]], 0.05, GRIGIO, met, 8);
  // Equipaggio in coperta
  persona(m, [-4.9, 1.17, 0.35], [0.75, 0.32, 0.02], 0.2); persona(m, [-5.1, 1.17, -0.85], [0.75, 0.32, 0.02], -0.5);
  return m.dati();
}
function persona(m, [x, y, z], col, r = 0, busto = false) {
  const c = Math.cos(r), s = Math.sin(r), p = (a, b, d) => [x + a * c - d * s, y + b, z + a * s + d * c], mt = [0.6, 0];
  if (!busto) for (const g of [0.11, -0.11]) { m.tubo([p(0, 0.05, g), p(0.02, 0.45, g), p(0, 0.85, g * 0.9)], [0.075, 0.085, 0.1], NERO, mt, 8); m.sfera(p(0.05, 0.05, g), 0.09, NERO, mt, [1.5, 0.7, 0.8], 6); }
  m.tubo([p(0, 0.8, 0), p(0, 1.05, 0), p(0, 1.35, 0), p(0, 1.48, 0)], [0.17, 0.2, 0.21, 0.09], col, mt, 10);
  for (const g of [1, -1]) m.tubo([p(0, 1.38, g * 0.2), p(0.06, 1.12, g * 0.29), p(0.26, 0.98, g * 0.22)], [0.075, 0.065, 0.055], col, mt, 7);
  m.sfera(p(0, 1.63, 0), 0.125, [0.45, 0.27, 0.19], mt, [0.95, 1.1, 0.9], 9); m.sfera(p(-0.015, 1.69, 0), 0.14, BIANCO, vern, [1, 0.85, 0.95], 9);
}
export function radar() { const m = new Maglia(); m.scatola([-0.09, 0, -0.85], [0.09, 0.15, 0.85], BIANCO, vern, { s: 0.04 }); return m.dati(); }
export function zattera() {
  const m = new Maglia(), R = 1.45, an = (y, r) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * Math.PI; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  m.tubo(an(0.05, R), 0.24, NERO, gomma, 10, true); m.tubo(an(0.44, R), 0.22, ARANCIO, gomma, 10, true);
  const H = 12, n = 28, f = (i, j) => { const a = i / n * 2 * Math.PI, b = j / H, r = R * Math.cos(b * 1.5708) ** 0.8, l = 1 - 0.05 * Math.abs(Math.sin(a * 3)); return [Math.cos(a) * r * l, 0.55 + 1.15 * Math.sin(b * 1.5708) ** 0.9 * l, Math.sin(a) * r * l]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < H; j++) { if ((i < 3 || i > 24) && j < 7) continue; const c = j === 8 ? [0.7, 0.72, 0.7] : ARANCIO; m.quad(f(i, j), f(i, j + 1), f(i + 1, j + 1), f(i + 1, j), c, gomma); m.quad(f(i + 1, j), f(i + 1, j + 1), f(i, j + 1), f(i, j), [0.3, 0.06, 0.01], gomma); }
  m.tubo([[0, 0.2, 0], [0, 0.3, 0]], R, NERO, gomma, 20); persona(m, [0.55, -0.35, 0.3], [0.5, 0.06, 0.02], 0.2, true); persona(m, [0.3, -0.4, -0.45], [0.03, 0.08, 0.2], -0.3, true);
  m.sfera([0, 1.76, 0], 0.07, [1, 0.96, 0.8, 4], [0.02, 0.96]); return m.dati();
}
export function naufrago() { const m = new Maglia(); persona(m, [0, -1.25, 0], [0.8, 0.2, 0.01], 0, true); m.tubo(Array.from({ length: 20 }, (_, i) => [Math.cos(i / 20 * 6.2832) * 0.4, -0.02, Math.sin(i / 20 * 6.2832) * 0.4]), 0.11, [0.8, 0.2, 0.01], gomma, 8, true); m.sfera([0.1, 0.62, 0], 0.05, [1, 0.96, 0.8, 5], [0.02, 0.96], [1, 1, 1], 8); return m.dati(); }
export function boa() {
  const m = new Maglia(), G = [0.75, 0.5, 0.01]; m.tubo([[0, -0.75, 0], [0, -0.45, 0], [0, 0.35, 0], [0, 0.5, 0]], [0.7, 1.15, 1.15, 0.95], G, vern, 24);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.2832 + 0.7, c = Math.cos(a), s = Math.sin(a); m.tubo([[c * 0.8, 0.45, s * 0.8], [c * 0.28, 2.9, s * 0.28]], 0.04, G, vern, 7); const b = a + 1.5708; for (const [y, r] of [[1.3, 0.62], [2.1, 0.45]]) m.tubo([[c * r, y, s * r], [Math.cos(b) * r, y, Math.sin(b) * r]], 0.025, G, vern, 6); m.scatola([-0.3, 1.4, -0.02], [0.3, 1.9, 0.02], [0.01, 0.015, 0.05], vetro); }
  m.tubo([[0, 2.9, 0], [0, 3.0, 0]], 0.36, G, vern, 16); m.tubo([[0, 3.0, 0], [0, 3.25, 0]], 0.1, [1, 0.85, 0.3, 3], [0.02, 0.96], 10); m.tubo([[0.2, 3, 0.1], [0.2, 3.9, 0.1]], 0.015, ACCIAIO, met, 6); return m.dati();
}
