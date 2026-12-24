// Modelli costruiti da codice: fuoristrada, sonda, alberi, palo, girandola, pezzi degli edifici.
// La classe Maglia viene da Burrasca. Materiale: [ruvidità, metallo, tipo, usura]; i tipi sono in shader.js.
const lerp = (a, b, t) => a + (b - a) * t, stringi = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export class Maglia {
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
const VERNICE = [.36, .55, 12, 1], NERO = [.72, 0, 0, 1], GOMMA = [.9, 0, 8, 1], CROMO = [.3, .9, 9, 1], VETRO = [.05, 0, 13, 0], BUIO = [.9, 0, 17, 0], FARO = [.1, 0, 14, 0], STOP = [.2, 0, 16, 0], ALLU = [.42, .8, 9, 1];
export const pezzi = {
  cubo() { const m = new Maglia(), v = (x, y, z) => [x - .5, y - .5, z - .5], c = [1, 1, 1], t = [.8, 0, 0, 1], q = (a, b, d, e) => m.quad(v(...a), v(...b), v(...d), v(...e), c, t); q([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]); q([1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]); q([1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]); q([0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]); q([0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]); q([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]); return m.dati(10); },
  // timpano: triangolo in z (da −.5 a .5) e y (da 0 a 1), spessore in x
  timpano() { const m = new Maglia(), c = [1, 1, 1], t = [.8, 0, 0, 1], A = x => [[x, 0, -.5], [x, 0, .5], [x, 1, 0]], a = A(-.5), b = A(.5); m.tri(a[0], a[1], a[2], c, t); m.tri(b[1], b[0], b[2], c, t); m.quad(a[1], b[1], b[2], a[2], c, t); m.quad(b[0], a[0], a[2], b[2], c, t); m.quad(a[0], b[0], b[1], a[1], c, t); return m.dati(10); },
  cilindro() { const m = new Maglia(); m.tornio([0, 0, 0], [[0, 0], [.5, 0], [.5, 1], [0, 1]], [1, 1, 1], [.8, 0, 0, 1], [0, 1, 0], 28); return m.dati(40); },
  cono() { const m = new Maglia(); m.tornio([0, 0, 0], [[0, 0], [.52, 0], [.08, .9], [0, 1]], [1, 1, 1], [.8, 0, 0, 1], [0, 1, 0], 28); return m.dati(40); }
};
// Serramenti a misura vera, con la facciata in x = 0 e l'esterno verso +x. Colore con quarto valore 1: prende la tinta dell'istanza.
const TINTO = [1, 1, 1, 1], LEGNO = [.55, 0, 0, 0], VETRO_C = [.05, 0, 5, 0], NERO_F = [.012, .012, .012, 0];
const asse = (m, x0, y0, z0, x1, y1, z1, c = TINTO, t = LEGNO) => { const v = (x, y, z) => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0], q = (a, b, d, e) => m.quad(v(...a), v(...b), v(...d), v(...e), c, t); q([1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]); q([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]); q([1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]); q([0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]); q([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]); };
const lastra = (m, x, y0, z0, y1, z1, c, t) => m.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], c, t);
const PEZZI_CASA = {
  // finestra a ghigliottina: cornice, cappello, davanzale, due ante sfalsate, traversine
  finestra() { const m = new Maglia(), w = .475, h = .675; for (const s of [-1, 1]) asse(m, 0, -h - .02, s > 0 ? w : -w - .115, .045, h + .02, s > 0 ? w + .115 : -w); asse(m, 0, h, -w - .135, .05, h + .15, w + .135); asse(m, 0, h + .15, -w - .165, .085, h + .185, w + .165); asse(m, 0, -h - .07, -w - .15, .105, -h - .015, w + .15); asse(m, 0, -h - .17, -w - .10, .035, -h - .07, w + .10);
    for (const [y0, y1, x] of [[-.015, h, .030], [-h, .025, .016]]) { lastra(m, x - .010, y0, -w, y1, w, [.02, .024, .028, 0], VETRO_C); for (const s of [-1, 1]) asse(m, 0, y0, s > 0 ? w - .045 : -w, x + .004, y1, s > 0 ? w : -w + .045); asse(m, 0, y0, -w, x + .004, y0 + .045, w); asse(m, 0, y1 - .040, -w, x + .004, y1, w); asse(m, 0, y0, -.011, x, y1, .011); } return m.dati(10); },
  // persiana con stecche inclinate
  persiana() { const m = new Maglia(), w = .185, h = .70; lastra(m, .012, -h, -w, h, w, [.35, .35, .35, 1], LEGNO); for (const s of [-1, 1]) asse(m, 0, -h, s > 0 ? w - .045 : -w, .036, h, s > 0 ? w : -w + .045); for (const y of [-h, -.03, h - .06]) asse(m, 0, y, -w, .036, y + .06, w); for (const [a, b] of [[-h + .07, -.04], [.04, h - .07]]) { const n = 12; for (let i = 0; i < n; i++) { const y = a + (b - a) * i / n, d = (b - a) / n; m.quad([.032, y, w - .045], [.032, y, -w + .045], [.012, y + d * 1.15, -w + .045], [.012, y + d * 1.15, w - .045], TINTO, LEGNO); m.quad([.012, y, w - .045], [.012, y, -w + .045], [.032, y, -w + .045], [.032, y, w - .045], [.3, .3, .3, 1], LEGNO); } } return m.dati(10); },
  // porta a pannelli con vetro in alto; il centro è a metà altezza
  porta() { const m = new Maglia(), w = .46, h = 1.03, B = [.62, .61, .57, 0]; for (const s of [-1, 1]) asse(m, 0, -h, s > 0 ? w : -w - .13, .05, h, s > 0 ? w + .13 : -w, B); asse(m, 0, h, -w - .17, .06, h + .17, w + .17, B); asse(m, 0, h + .17, -w - .20, .10, h + .21, w + .20, B); asse(m, 0, -h - .04, -w - .10, .14, -h + .01, w + .10, [.22, .21, .19, 0], [.8, 0, 6, 0]);
    lastra(m, .014, -h, -w, h, w, [.8, .8, .8, 1], LEGNO); for (const s of [-1, 1]) asse(m, 0, -h, s > 0 ? w - .11 : -w, .032, h, s > 0 ? w : -w + .11); for (const [a, b] of [[-h, -h + .20], [-.12, .06], [h - .12, h]]) asse(m, 0, a, -w, .032, b, w); asse(m, 0, -h, -.045, .032, -.12, .045); for (const s of [-1, 1]) asse(m, 0, -h + .26, s > 0 ? .10 : -.30, .026, -.18, s > 0 ? .30 : -.10); lastra(m, .020, .06, -w + .11, h - .12, w - .11, [.02, .024, .028, 0], VETRO_C); asse(m, 0, .06, -.012, .030, h - .12, .012); asse(m, 0, .46, -w + .11, .030, .484, w - .11); m.sfera([.075, -.06, .39], .030, [.55, .42, .18, 0], [.3, .9, 9, 0], [1, 1, 1], 8); return m.dati(10); },
  // colonna della veranda, alta 2,5 m: base, fusto rastremato, capitello
  colonna() { const m = new Maglia(), a = (r, y0, y1) => m.scatola([-r, y0, -r], [r, y1, r], TINTO, LEGNO, { s: .012 }); a(.115, -1.25, -1.02); a(.095, -1.02, -.97); a(.072, -.97, 1.0); a(.092, .98, 1.03); a(.078, 1.03, 1.12); a(.118, 1.12, 1.25); return m.dati(12); },
  // mezzo frontone del fienile a doppia pendenza: z da 0 a 1 è mezza larghezza, y da 0 a 1 l'altezza
  frontone() { const m = new Maglia(), P = [[0, 0], [1, 0], [1, .016], [.60, .615], [0, 1]], c = [1, 1, 1], t = [.8, 0, 0, 1]; for (const x of [-.5, .5]) for (let i = 1; i < 4; i++) { const f = p => [x, p[1], p[0]]; x > 0 ? m.tri(f(P[0]), f(P[i + 1]), f(P[i]), c, t) : m.tri(f(P[0]), f(P[i]), f(P[i + 1]), c, t); } return m.dati(10); },
  cupola() { const m = new Maglia(), p = [[.52, 0], [.52, .03]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; p.push([.51 * Math.cos(a), .05 + .95 * Math.sin(a)]); } m.tornio([0, 0, 0], p, [1, 1, 1], [.8, 0, 0, 1], [0, 1, 0], 28); return m.dati(40); },
  // serbatoio a capsula lungo y, da 0 a 1; i fondi sono tondi per le misure 1,15 × 3,2
  capsula() { const m = new Maglia(), p = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([.5 * Math.sin(a), .11 * (1 - Math.cos(a))]); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([.5 * Math.cos(a), .89 + .11 * Math.sin(a)]); } m.tornio([0, 0, 0], p, [1, 1, 1], [.8, 0, 0, 1], [0, 1, 0], 28); return m.dati(40); }
};
Object.assign(pezzi, PEZZI_CASA);
export function girandola() { const m = new Maglia(), c = [.42, .43, .43]; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832, p = (r, d, x) => [x, Math.cos(a + d) * r, Math.sin(a + d) * r]; m.quad(p(.45, -.10, .05), p(1.45, -.13, .13), p(1.45, .10, -.10), p(.45, .12, -.04), c, [.5, .7, 3, 1]); } m.tubo(Array.from({ length: 24 }, (_, i) => [0, Math.cos(i / 24 * 6.2832) * 1.05, Math.sin(i / 24 * 6.2832) * 1.05]), .02, c, ALLU, 4, true); m.tubo([[-.5, 0, 0], [.2, 0, 0]], .1, c, ALLU, 8); return m.dati(); }
export function palo() {
  const m = new Maglia(), l = [.20, .145, .10], L = [.9, 0, 4, 1]; m.tubo([[0, -.5, 0], [0, 5, 0], [0, 10.4, 0]], [.17, .15, .115], l, L, 10); m.scatola([-1.25, 9.55, -.16], [1.25, 9.68, -.06], l, L, { s: .01 }); m.tubo([[-.7, 9.58, -.11], [0, 8.9, -.12], [.7, 9.58, -.11]], .025, [.3, .3, .3], ALLU, 5);
  for (const x of [-1.1, 1.1, 0]) m.tornio([x, x ? 9.68 : 10.4, x ? -.11 : 0], [[.03, 0], [.06, .05], [.035, .09], [.065, .13], [.03, .18], [0, .2]], [.32, .33, .31], [.2, 0, 0, 0], [0, 1, 0], 8); return m.dati();
}
const cro = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nor = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };

// ---------- Fuoristrada di ricerca: x avanti, z a destra, ruote a RUOTE ----------
export const RUOTE = { r: .41, av: 1.72, di: -1.55, z: .87 };
export function fuoristrada() {
  const m = new Maglia(), B = [.085, .115, .125], K = [.022, .023, .025], AR = [.52, .15, .03];
  // scocca: sezioni lungo x. t = quota superiore, w = mezza larghezza, b = quota inferiore
  const ST = [[-2.62, .92, .70, .52], [-2.60, 1.06, .84, .47], [-2.50, 1.14, .925, .43], [-2.2, 1.165, .955, .40], [-1.5, 1.17, .968, .38], [-.5, 1.165, .972, .36], [.5, 1.155, .972, .36], [.95, 1.15, .968, .37], [1.15, 1.13, .964, .38], [1.6, 1.10, .958, .40], [2.1, 1.05, .94, .44], [2.36, 1.0, .905, .48], [2.50, .93, .84, .52], [2.56, .84, .76, .56]];
  const sez = ([x, t, w, b]) => { const h = t - b, p = [[b, 0], [b, w * .55], [b + .015, w * .86], [b + .07, w * .955], [b + h * .30, w * .985], [b + h * .52, w], [b + h * .70, w * .995], [b + h * .80, w * .975], [t - .055, w * .945], [t - .018, w * .90], [t, w * .82], [t + .018, w * .45], [t + .024, 0]]; return [...p.map(([y, z]) => [x, y, z]), ...p.slice(1, -1).reverse().map(([y, z]) => [x, y, -z])]; };
  // interpolazione morbida delle sezioni
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), S = []; for (let i = 0; i < ST.length - 1; i++) { const g = k => ST[stringi(k, 0, ST.length - 1)], n = i < 2 || i > 10 ? 2 : 4; for (let k = 0; k < n; k++) { const t = k / n, v = [1, 2, 3].map(j => cr(g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j], t)); S.push(sez([lerp(ST[i][0], ST[i + 1][0], t), ...v])); } } S.push(sez(ST[ST.length - 1]));
  for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < S[0].length; k++) { const q = (k + 1) % S[0].length, c4 = [S[i][k], S[i][q], S[i + 1][q], S[i + 1][k]]; /* sotto i vetri la scocca è aperta */ if (c4.every(p => p[1] > 1.05 && Math.abs(p[2]) < .90 && p[0] < 1.13 && p[0] > -2.45)) continue; m.quad(S[i][k], S[i][q], S[i + 1][q], S[i + 1][k], B, VERNICE); }
  for (const [s, v] of [[S[0], 0], [S[S.length - 1], 1]]) for (let k = 1; k < s.length - 1; k++) v ? m.tri(s[0], s[k], s[k + 1], B, VERNICE) : m.tri(s[0], s[k + 1], s[k], B, VERNICE);
  // cofano: nervature
  for (const z of [-.42, .42]) m.tubo([[1.12, 1.150, z * 1.1], [1.7, 1.118, z], [2.28, 1.035, z * .92]], [.012, .022, .008], B, VERNICE, 6);
  // abitacolo: vetri come guscio, tetto e montanti verniciati
  const X = k => [lerp(1.18, .42, k), lerp(-2.50, -2.28, k), lerp(.885, .735, k)], liv = (y, k, g = 0, r = .1) => { const [f, d, w] = X(k); return { y, x0: d - g, x1: f + g, w: w + g, r, b: .07 }; };
  m.guscio([liv(1.13, 0, -.012), liv(1.33, .33, -.012), liv(1.55, .70, -.012), liv(1.73, 1, -.012)], [.03, .035, .038], VETRO, false);
  m.guscio([liv(1.69, .93, .004), liv(1.745, 1, .010, .12), liv(1.79, 1.04, -.015, .14), liv(1.815, 1.12, -.09, .2), liv(1.825, 1.3, -.3, .3)], B, VERNICE);
  const mon = (k, l, z, c = B, t = VERNICE) => { for (const s of [-1, 1]) { const P = [0, .33, .7, .96].map((q, i) => { const [f, d, w] = X(q), y = 1.13 + .6 * q; return [k(f, d), y, s * (w + .002) * (z || 1)]; }); m.tubo(P, l, c, t, 8); } };
  mon((f, d) => f - .07, [.055, .05, .046, .045], .95); for (const x of [.12, -.92]) mon(() => x, [.05, .045, .042, .04], 1, K, [.35, 0, 0, 1]); mon((f, d) => d + .10, [.095, .085, .075, .07], .95);
  for (const s of [-1, 1]) m.tubo([[1.14, 1.155, s * .86], [.2, 1.166, s * .905], [-2.42, 1.168, s * .895]], .014, K, NERO, 5);
  // interno: sedili, volante, plancia
  m.scatola([.45, .95, -.76], [.98, 1.17, .76], K, BUIO, { s: .04 }); for (const z of [-.40, .40]) for (const x of [-.45, -1.4]) { m.scatola([x, .8, z - .25], [x + .5, 1.0, z + .25], [.05, .05, .055], BUIO, { s: .05 }); m.scatola([x - .12, .95, z - .24], [x + .06, 1.45, z + .24], [.05, .05, .055], BUIO, { s: .05 }); m.scatola([x - .09, 1.46, z - .13], [x + .01, 1.62, z + .13], [.05, .05, .055], BUIO, { s: .03 }); }
  m.tubo(Array.from({ length: 18 }, (_, i) => [.42 - Math.sin(i / 18 * 6.283) * .07, 1.19 + Math.sin(i / 18 * 6.283) * .17, -.40 + Math.cos(i / 18 * 6.283) * .18]), .016, K, BUIO, 6, true);
  // sottoporta, parafanghi, paraurti
  for (const s of [-1, 1]) { m.scatola([-1.05, .33, s * .90 - .07], [1.2, .47, s * .90 + .07], K, NERO, { s: .03 }); m.tubo([[-1.0, .30, s * .99], [1.15, .30, s * .99]], .038, K, NERO, 8); for (const x of [RUOTE.av, RUOTE.di]) m.tubo(Array.from({ length: 15 }, (_, i) => { const a = lerp(-.32, Math.PI + .32, i / 14); return [x + Math.cos(a) * .515, .41 + Math.sin(a) * .515, s * .978]; }), .046, K, NERO, 7); for (const x of [RUOTE.av, RUOTE.di]) { const o = [x, .46, s * .977], q = Array.from({ length: 19 }, (_, i) => { const a = lerp(-.12, Math.PI + .12, i / 18); return [x + Math.cos(a) * .50, .41 + Math.sin(a) * .50, s * .977]; }); for (let i = 0; i < 18; i++) s > 0 ? m.tri(o, q[i], q[i + 1], [.006, .006, .006], BUIO) : m.tri(o, q[i + 1], q[i], [.006, .006, .006], BUIO); } }
  m.scatola([2.34, .46, -.88], [2.70, .70, .88], K, NERO, { rx1: .05, s: .07 }); m.scatola([-2.74, .48, -.90], [-2.45, .70, .90], K, NERO, { rx0: .03, s: .06 });
  m.tubo([[2.62, .50, -.52], [2.80, .62, -.50], [2.78, 1.02, -.46], [2.74, 1.05, 0], [2.78, 1.02, .46], [2.80, .62, .50], [2.62, .50, .52]], .034, K, NERO, 9); m.tubo([[2.79, .80, -.49], [2.79, .80, .49]], .026, K, NERO, 8); m.scatola([2.68, .52, -.16], [2.76, .62, .16], [.25, .25, .25], ALLU, { s: .02 });
  // calandra, fari, luci posteriori, targa, gancio
  m.scatola([2.40, .72, -.52], [2.575, .925, .52], [.012, .012, .013], NERO, { rx1: .05, s: .03 }); for (let i = 0; i < 5; i++) m.scatola([2.55 - i * .006, .745 + i * .037, -.50], [2.588 - i * .010, .760 + i * .037, .50], [.18, .18, .19], CROMO, { s: .004 });
  for (const s of [-1, 1]) { m.scatola([2.36, .765, s * .68 - .13], [2.565, .925, s * .68 + .13], K, NERO, { rx1: .06, s: .03 }); m.tornio([2.47, .845, s * .66], [[0, .098], [.052, .094], [.066, .07], [.07, 0]], [.95, .93, .86], FARO, [1, 0, 0], 16); m.tornio([2.46, .845, s * .775], [[0, .074], [.03, .072], [.038, .05], [.04, 0]], [.9, .42, .08], [.15, 0, 0, 0], [1, 0, 0], 12); m.tornio([2.66, .58, s * .66], [[0, .055], [.045, .05], [.055, 0]], [.95, .93, .8], FARO, [1, 0, 0], 12); m.scatola([-2.635, .84, s * .80 - .085], [-2.52, 1.10, s * .80 + .085], [.20, .008, .007], STOP, { s: .02 }); }
  m.scatola([-2.655, .80, -.17], [-2.61, .90, .17], [.62, .62, .58], NERO, { s: .01 }); m.scatola([-2.64, .985, -.42], [-2.612, 1.035, .42], K, NERO, { s: .008 }); m.scatola([-2.86, .42, -.05], [-2.6, .50, .05], K, ALLU, { s: .015 });
  // specchi, maniglie, tergicristalli
  for (const s of [-1, 1]) { m.tubo([[.74, 1.16, s * .90], [.72, 1.21, s * 1.02]], .022, K, NERO, 6); m.scatola([.60, 1.14, s * 1.10 - .10], [.74, 1.34, s * 1.10 + .10], K, NERO, { rx1: .04, s: .04 }); for (const x of [.02, -1.04]) m.scatola([x - .20, .985, s * .985 - .014], [x, 1.02, s * .985 + .014], K, NERO, { s: .01 }); m.tubo([[1.12, 1.155, s * .10], [.95, 1.31, s * .52]], .009, K, NERO, 4); }
  // portapacchi, barra luminosa, casse, stazione meteo su traliccio
  for (const s of [-1, 1]) { m.tubo([[.25, 1.86, s * .62], [.18, 1.92, s * .64], [-2.1, 1.92, s * .64], [-2.18, 1.86, s * .62]], .019, K, NERO, 7); for (const x of [.1, -1.0, -2.0]) m.tubo([[x, 1.80, s * .63], [x, 1.92, s * .64]], .016, K, NERO, 6); }
  for (let i = 0; i < 8; i++) m.tubo([[.1 - i * .3, 1.905, -.64], [.1 - i * .3, 1.905, .64]], .012, K, NERO, 5);
  m.scatola([.20, 1.93, -.56], [.30, 2.02, .56], K, NERO, { s: .02 }); for (let i = 0; i < 8; i++) m.scatola([.295, 1.945, -.53 + i * .135], [.312, 2.005, -.42 + i * .135], [.95, .94, .9], FARO, { s: .008 });
  m.scatola([-2.05, 1.925, -.55], [-1.30, 2.16, .02], AR, [.5, 0, 0, 1], { s: .03 }); m.scatola([-1.98, 1.925, .10], [-1.42, 2.10, .52], [.16, .17, .17], [.5, 0, 0, 1], { s: .03 }); for (const x of [-1.86, -1.48]) m.scatola([x - .02, 1.93, -.56], [x + .02, 2.17, .03], K, NERO, { s: .005 });
  const T = [[-.35, -.42], [-.35, .42], [-1.05, 0]], ap = [-.55, 3.05, 0]; for (const [x, z] of T) m.tubo([[x, 1.91, z], [lerp(x, ap[0], .82), lerp(1.91, ap[1], .82), z * .18]], .016, [.5, .5, .5], ALLU, 6); m.tubo([[ap[0], 2.75, 0], [ap[0], 3.35, 0]], .018, [.5, .5, .5], ALLU, 6); m.tubo([[ap[0], 2.95, -.42], [ap[0], 2.95, .42]], .013, [.5, .5, .5], ALLU, 6);
  m.tornio([ap[0], 2.95, .42], [[.05, 0], [.065, .02], [.05, .05], [.065, .07], [.05, .10], [.065, .12], [.03, .15], [0, .16]], [.75, .75, .73], NERO, [0, 1, 0], 12); m.tornio([ap[0], 2.95, -.42], [[.07, 0], [.07, .04], [.0, .09]], [.75, .75, .73], NERO, [0, 1, 0], 12); m.tubo([[-2.0, 1.82, .5], [-2.12, 2.9, .5]], [.008, .003], K, NERO, 4);
  m.sfera([-.15, 1.93, .36], .13, [.68, .69, .67], NERO, [1, .8, 1], 10);
  m.scatola([-2.2, .30, -.62], [2.2, .62, .62], [.01, .01, .01], BUIO, { s: .02 }); for (const x of [RUOTE.av, RUOTE.di]) { m.scatola([x - .52, .35, -.90], [x + .52, .96, .90], [.008, .008, .008], BUIO, { s: .05 }); m.tubo([[x, .41, -.8], [x, .41, .8]], .06, K, BUIO, 6); }
  return m.dati(42);
}
export function ruota() {
  const m = new Maglia(), K = [.020, .020, .021], c = [.30, .305, .31], P = [[.225, -.10], [.255, -.125], [.36, -.132], [.395, -.118], [.41, -.085], [.41, .085], [.395, .118], [.36, .132], [.255, .125], [.225, .10]]; m.tornio([0, 0, 0], P, K, GOMMA, [0, 0, 1], 40);
  for (let i = 0; i < 30; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) / 30 * 6.2832, d = .055, p = (r, q, z) => [Math.cos(a + q) * r, Math.sin(a + q) * r, s * z]; m.quad(p(.424, -d, .02), p(.424, d, .02), p(.418, d + .03, .105), p(.418, -d + .03, .105), K, GOMMA); m.quad(p(.405, d, .02), p(.424, d, .02), p(.424, -d, .02), p(.405, -d, .02), K, GOMMA); m.quad(p(.405, d + .03, .125), p(.418, d + .03, .105), p(.418, -d + .03, .105), p(.405, -d + .03, .125), K, GOMMA); }
  for (const s of [-1, 1]) { m.tornio([0, 0, 0], [[.262, s * .118], [.245, s * .125], [.228, s * .10], [.215, s * .055], [.10, s * .045], [.09, s * .075], [0, s * .08]], [.10, .10, .105], ALLU, [0, 0, 1], 28); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; m.tubo([[Math.cos(a) * .07, Math.sin(a) * .07, s * .075], [Math.cos(a) * .15, Math.sin(a) * .15, s * .088], [Math.cos(a) * .238, Math.sin(a) * .238, s * .105]], [.034, .026, .032], c, ALLU, 7); m.sfera([Math.cos(a + .52) * .052, Math.sin(a + .52) * .052, s * .082], .010, c, CROMO, [1, 1, 1], 5); } }
  return m.dati(40);
}
// Sonda: cono basso e pesante che il vento schiaccia a terra, con prese di pressione
export function sonda() { const m = new Maglia(), A = [.75, .20, .02]; m.tornio([0, 0, 0], [[0, 0], [.42, 0], [.44, .02], [.30, .10], [.12, .19], [.05, .21], [0, .212]], A, [.45, 0, 0, 1], [0, 1, 0], 32); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; m.sfera([Math.cos(a) * .26, .125, Math.sin(a) * .26], .022, [.03, .03, .03], NERO, [1, 1, 1], 6); } m.sfera([0, .225, 0], .035, [1, .25, .1], STOP, [1, 1, 1], 8); m.tubo([[.2, .1, 0], [.2, .7, 0]], .006, [.1, .1, .1], NERO, 5); return m.dati(); }
