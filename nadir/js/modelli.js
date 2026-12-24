// Modelli originali costruiti da codice. Locale: x a sinistra, y in alto, z in avanti.
// Vertice: posizione 3, normale 3, colore 3, materia 4 (emissione, trama, lucido, luce cotta), centro 3 (per l'esplosione).
// Trame: 0 liscia, 1 pannelli, 2 pannelli con finestre, 3 strisce di pericolo, 4 energia, 5 vetro, 6 corazza della stazione a più scale.
import { V, TAU, sin, cos, max, abs, hypot, PI, seme, lerp } from './mat.js';
export const PASSO = 16;
const M = (e = 0, t = 1, g = 0.45, l = 0) => [e, t, g, l];
export class Maglia {
  constructor() { this.d = []; this.c = [0, 0, 0]; }
  tri(a, b, c, k, m) {
    const n = V.croce(V.meno(b, a), V.meno(c, a)), l = V.lun(n); if (l < 1e-9) return; const q = V.per(n, 1 / l);
    for (const p of [a, b, c]) this.d.push(p[0], p[1], p[2], q[0], q[1], q[2], k[0], k[1], k[2], m[0], m[1], m[2], m[3], this.c[0], this.c[1], this.c[2]);
  }
  quad(a, b, c, d, k, m) { this.tri(a, b, c, k, m); this.tri(a, c, d, k, m); }
  // Prisma convesso tra due contorni uguali per numero di punti; il verso si corregge dal baricentro
  pelle(A, B, k, m, tappi = true) {
    const n = A.length, o = V.per([...A, ...B].reduce((s, p) => V.piu(s, p), [0, 0, 0]), 0.5 / n);
    const f = (...p) => { const nn = V.croce(V.meno(p[1], p[0]), V.meno(p[2], p[0])), g = V.per(p.reduce((s, q) => V.piu(s, q), [0, 0, 0]), 1 / p.length); if (V.dot(nn, V.meno(g, o)) < 0) p.reverse(); for (let i = 1; i < p.length - 1; i++) this.tri(p[0], p[i], p[i + 1], k, m); };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; f(A[i], A[j], B[j], B[i]); }
    if (tappi) { f(...A); f(...B); }
  }
  scatola(c, s, k, m, sm = 0) {
    const [x, y, z] = s, q = sm || Math.min(x, y, z) * 0.12, P = (zz, e) => [[-x + q + e, -y + e], [x - q - e, -y + e], [x - e, -y + q + e], [x - e, y - q - e], [x - q - e, y - e], [-x + q + e, y - e], [-x + e, y - q - e], [-x + e, -y + q + e]].map(([a, b]) => [c[0] + a, c[1] + b, c[2] + zz]);
    const L = [P(-z, q), P(-z + q, 0), P(z - q, 0), P(z, q)];
    for (let i = 0; i < 3; i++) this.pelle(L[i], L[i + 1], k, m, false);
    this.pelle(L[0], L[3], k, m, true, 1);
  }
  // Sezioni [z, x, y, rx, ry, colore?, materia?] con n lati
  corpo(R, n, k, m, giro = 0.5) {
    const an = ([z, x, y, a, b]) => Array.from({ length: n }, (_, i) => { const t = TAU * (i + giro) / n; return [x + a * sin(t), y + b * cos(t), z]; });
    for (let i = 0; i < R.length - 1; i++) this.pelle(an(R[i]), an(R[i + 1]), R[i + 1][5] || k, R[i + 1][6] || m, false);
    const f = (r, s) => { if (r[3] < 0.01) return; const p = an(r); if (s) p.reverse(); for (let i = 1; i < n - 1; i++) { const nn = V.croce(V.meno(p[i], p[0]), V.meno(p[i + 1], p[0])); const giusto = (nn[2] > 0) === s; giusto ? this.tri(p[0], p[i], p[i + 1], r[5] || k, r[6] || m) : this.tri(p[0], p[i + 1], p[i], r[5] || k, r[6] || m); } };
    f(R[0], false); f(R[R.length - 1], true);
  }
  // Ala: sezioni [x, y, zDietro, zAvanti, spessore, colore?]
  ala(R, k, m, s = 1) {
    const q = ([x, y, a, b, t]) => [[x * s, y, a], [x * s, y + t, lerp(a, b, 0.35)], [x * s, y + t * 0.6, lerp(a, b, 0.8)], [x * s, y, b], [x * s, y - t * 0.6, lerp(a, b, 0.7)], [x * s, y - t, lerp(a, b, 0.35)]];
    for (let i = 0; i < R.length - 1; i++) this.pelle(q(R[i]), q(R[i + 1]), R[i + 1][5] || k, R[i + 1][6] || m, i === R.length - 2);
  }
  // Solido di rotazione attorno a y (o z): profilo [[raggio, quota, colore?, materia?]...]
  tornio(c, P, k, m, n = 16, asse = 'y') {
    const p = (r, h, i) => { const a = TAU * i / n, x = r * cos(a), z = r * sin(a); return asse === 'y' ? [c[0] + x, c[1] + h, c[2] + z] : asse === 'z' ? [c[0] + x, c[1] + z, c[2] + h] : [c[0] + h, c[1] + x, c[2] + z]; };
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) {
      const [r0, h0] = P[j], [r1, h1] = P[j + 1], A = p(r0, h0, i), B = p(r0, h0, i + 1), C = p(r1, h1, i + 1), D = p(r1, h1, i), kk = P[j + 1][2] || k, mm = P[j + 1][3] || m;
      // verso esterno: ruotato di 90° rispetto al profilo
      const nn = V.croce(V.meno(r1 > r0 ? C : B, A), V.meno(D, A)), dir = p(h1 - h0, r0 - r1, i + 0.5), o = V.meno(dir, c);
      V.dot(nn, o) >= 0 ? this.quad(A, B, C, D, kk, mm) : this.quad(A, D, C, B, kk, mm);
    }
  }
  unisci(altra, f = p => p, fn = f) { for (let i = 0; i < altra.d.length; i += PASSO) { const d = altra.d.slice(i, i + PASSO), p = f(d.slice(0, 3)), n = fn(d.slice(3, 6)); this.d.push(...p, ...n, ...d.slice(6, 13), ...this.c); } return this; }
  dati() { return new Float32Array(this.d); }
}
const OSSO = [0.62, 0.66, 0.68], ACCIAIO = [0.24, 0.28, 0.33], NERO = [0.035, 0.04, 0.05], CORALLO = [0.85, 0.16, 0.05], CIANO = [0.1, 0.75, 1];
const RUGGINE = [0.30, 0.055, 0.045], VIOLA = [0.13, 0.10, 0.17], OTTONE = [0.55, 0.32, 0.10], PETROLIO = [0.055, 0.085, 0.10], AMBRA = [1, 0.3, 0.035], ROSSO = [1, 0.07, 0.03];
const due = f => { f(1); f(-1); };

// Intercettore del giocatore: dardo grigio piombo, spalle larghe, punte in avanti, prese ciano. Circa 11 unità
function nave() {
  const m = new Maglia(), K = [0.07, 0.072, 0.078], S = [0.032, 0.034, 0.039], L = [0.125, 0.125, 0.13], R = [0.42, 0.03, 0.012], VETRO = [0.20, 0.075, 0.012], P = M(0, 1, 0.65);
  const sez = (z, y, w, h, b, s = 0.42) => [[-w, y, z], [-w * s, y + h, z], [w * s, y + h, z], [w, y, z], [w * 0.5, y - b, z], [-w * 0.5, y - b, z]], fila = (L, k, mt = P) => { for (let i = 0; i < L.length - 1; i++) m.pelle(sez(...L[i]), sez(...L[i + 1]), Array.isArray(k[0]) ? k[i % k.length] : k, mt, i === 0 || i === L.length - 2); };
  fila([[-4.3, 0.1, 0.7, 0.45, 0.35], [-2.6, 0.05, 1.35, 0.75, 0.5], [0.2, 0, 1.5, 0.62, 0.55], [2.6, -0.1, 0.98, 0.42, 0.42], [4.9, -0.24, 0.5, 0.2, 0.22], [6.4, -0.36, 0.14, 0.05, 0.06]], [K, L, K, L, K]);
  fila([[0.5, 0.5, 0.34, 0.34, 0.1, 0.5], [1.5, 0.36, 0.42, 0.46, 0.1, 0.5], [2.8, 0.14, 0.34, 0.36, 0.1, 0.5], [4.3, -0.06, 0.12, 0.08, 0.05, 0.5]], VETRO, M(0.25, 5, 1)); m.scatola([0, 0.86, 1.2], [0.05, 0.05, 1.0], S, P);
  fila([[-5.0, 1.42, 0.05, 0.05, 0.05], [-3.4, 0.95, 0.24, 0.34, 0.3], [-1.2, 0.66, 0.42, 0.3, 0.2], [0.6, 0.55, 0.3, 0.2, 0.1]], [S, K, L]); // cresta dorsale
  due(s => {
    m.ala([[1.0, 0.12, -3.5, 1.7, 0.42], [2.5, 0.02, -3.7, 0.5, 0.36, L], [3.5, -0.3, -4.0, 0.1, 0.24, K]], K, P, s); // spalla
    m.ala([[3.45, -0.3, -4.2, 2.2, 0.2, K], [3.95, -0.45, -3.6, 4.1, 0.15, L], [4.25, -0.55, -3.5, 1.2, 0.1, K], [5.3, -0.95, -4.9, -2.3, 0.04, S]], K, P, s); // lama esterna con punta in avanti
    m.ala([[3.3, 0.0, -5.2, -2.6, 0.1, S], [3.75, 1.35, -6.3, -4.5, 0.05, K]], S, P, s); m.ala([[2.2, 0.55, -5.0, -3.0, 0.1, S], [2.35, 1.5, -5.9, -4.4, 0.04, K]], S, P, s); // derive
    const G = new Maglia(); for (const [a, b] of [[[-4.75, 0.3, 0.5, 0.4, 0.4], [-4.1, 0.34, 0.78, 0.6, 0.5]], [[-4.1, 0.34, 0.78, 0.6, 0.5], [-1.5, 0.34, 0.8, 0.6, 0.5]], [[-1.5, 0.34, 0.8, 0.6, 0.5], [-0.3, 0.12, 0.5, 0.25, 0.3]]]) G.pelle(sez(...a, 0.6), sez(...b, 0.6), S, P); G.tornio([0, 0.32, -4.7], [[0, -0.12], [0.4, -0.12], [0.46, 0.1]], CIANO, M(3, 4), 10, 'z'); for (let i = 0; i < 5; i++) G.scatola([0, 0.93, -3.6 + i * 0.44], [0.4, 0.05, 0.11], CIANO, M(1.5, 4)); G.scatola([0, 0.94, -3.95], [0.5, 0.08, 0.1], L, P); G.scatola([0, 0.94, -1.5], [0.5, 0.08, 0.1], L, P); m.unisci(G, p => [p[0] + 2.0 * s, p[1] + 0.12, p[2]], n => n);
    m.scatola([3.5 * s, 0.0, -1.2], [0.3, 0.2, 1.1], S, P); m.corpo([[-0.2, 3.5 * s, -0.02, 0.14, 0.12], [2.7, 3.5 * s, -0.12, 0.08, 0.08, NERO]], 6, S, M(0, 0, 0.7)); m.scatola([3.5 * s, 0.16, -0.2], [0.18, 0.06, 0.12], [1, 0.5, 0.15], M(2.2, 0));
    m.pelle([[1.55 * s, 0.63, -0.1], [2.1 * s, 0.56, -0.7], [2.1 * s, 0.5, -0.7], [1.55 * s, 0.5, -0.1]], [[1.35 * s, 0.6, 1.0], [1.75 * s, 0.5, 0.5], [1.75 * s, 0.4, 0.5], [1.35 * s, 0.4, 1.0]], R, P); m.pelle([[4.2 * s, -0.42, -3.2], [4.75 * s, -0.66, -3.9], [4.75 * s, -0.74, -3.9], [4.2 * s, -0.56, -3.2]], [[4.05 * s, -0.36, -0.4], [4.35 * s, -0.5, -0.9], [4.35 * s, -0.6, -0.9], [4.05 * s, -0.5, -0.4]], R, P);
  });
  return m;
}
// Lastra sottile da un contorno convesso [z, y] a distanza x(y) dall'asse; trave tra due punti
const GRIGIO = [0.17, 0.185, 0.22], TELAIO = [0.36, 0.075, 0.045], VELA = [0.022, 0.024, 0.04];
function trave(m, a, b, w, k, mt = M(0, 0, 0.5)) { const f = V.norm(V.meno(b, a)), r = V.norm(V.croce(f, abs(f[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), u = V.croce(r, f), q = p => [[-w, -w], [w, -w], [w, w], [-w, w]].map(([x, y]) => V.piu(V.piu(p, r, x), u, y)); m.pelle(q(a), q(b), k, mt); }
function vela(m, C, s, X, coste = []) { // pannello scuro con telaio chiaro
  const p = ([z, y], d = 0) => [s * (X(y) + d), y, z]; m.pelle(C.map(q => p(q, -0.05)), C.map(q => p(q, 0.05)), VELA, M(0, 1, 0.85));
  C.forEach((q, i) => trave(m, p(q), p(C[(i + 1) % C.length]), 0.11, i === 1 || i === 2 ? TELAIO : GRIGIO)); for (const [a, b] of coste) trave(m, p(a), p(b), 0.085, GRIGIO);
}
// Caccia: cabina tonda tra due vele a freccia. Tre pezzi, così nello scontro una vela si stacca
function cacciaCorpo() {
  const m = new Maglia();
  m.corpo([[-1.75, 0, 0, 0.55, 0.55, NERO], [-1.5, 0, 0, 1.0, 1.0, ACCIAIO], [-0.8, 0, 0, 1.5, 1.45], [0.1, 0, 0, 1.68, 1.6], [0.9, 0, 0, 1.45, 1.38], [1.5, 0, -0.06, 0.95, 0.8, ACCIAIO], [1.95, 0, -0.16, 0.42, 0.36, NERO]], 8, GRIGIO, M(0, 1, 0.5));
  m.scatola([0, 0.5, 1.34], [0.98, 0.13, 0.2], ROSSO, M(2.6, 4)); m.scatola([0, 0.74, 1.12], [1.12, 0.12, 0.46], NERO, M()); m.scatola([0, 0.05, 1.62], [0.13, 0.5, 0.3], TELAIO, M(0, 1));
  m.scatola([0, 1.55, -0.3], [0.5, 0.16, 0.7], ACCIAIO, M());
  due(s => {
    m.corpo([[-1.95, 0.55 * s, 0, 0.26, 0.26, ROSSO, M(3, 4)], [-1.9, 0.55 * s, 0, 0.38, 0.38, NERO], [-1.3, 0.55 * s, 0, 0.42, 0.42, ACCIAIO]], 8, ACCIAIO, M());
    m.corpo([[0.8, 0.62 * s, -0.95, 0.15, 0.15], [2.1, 0.62 * s, -0.95, 0.09, 0.09, NERO]], 6, NERO, M(0, 0, 0.7));
    const q = (x, a, b) => [[x * s, a, -b], [x * s, a, b], [x * s, 0, b * 1.4], [x * s, -a, b], [x * s, -a, -b], [x * s, 0, -b * 1.4]]; m.pelle(q(1.2, 0.72, 0.8), q(2.2, 0.36, 0.42), GRIGIO, M(0, 1)); m.pelle(q(2.2, 0.36, 0.42), q(3.5, 0.5, 0.6), ACCIAIO, M(0, 1));
  });
  return m;
}
function cacciaVela(s) {
  const m = new Maglia(), X = y => 3.5 - 0.02 * y * y - 0.1 * abs(y); for (const v of [1, -1]) vela(m, [[-1.0, 0], [2.9, 0], [0.9, 3.5 * v], [-2.1, 4.1 * v]], s, X, [[[0.4, 0], [0.9, 3.5 * v]], [[0.4, 0], [-2.1, 4.1 * v]], [[-1.55, 2.05 * v], [1.9, 1.75 * v]]]);
  m.tornio([3.5 * s, 0, 0.4], [[0, -0.3], [0.75, -0.26], [0.9, 0], [0.75, 0.26], [0, 0.3]], GRIGIO, M(0, 1), 8, 'x'); return m;
}
// Bombardiere: due corpi affiancati e quattro vele a pugnale
function pesanteCorpo() {
  const m = new Maglia();
  m.corpo([[-3.6, 0, 0, 0.9, 0.8, NERO], [-3.2, 0, 0, 1.6, 1.35, ACCIAIO], [0.4, 0, 0, 1.85, 1.6], [1.9, 0, 0, 1.45, 1.25], [2.9, 0, -0.1, 0.7, 0.6, NERO]], 8, GRIGIO, M(0, 1, 0.5)); m.scatola([0, 0.55, 2.2], [1.0, 0.13, 0.3], ROSSO, M(2.6, 4)); m.scatola([0, 0.8, 1.95], [1.15, 0.12, 0.6], NERO, M()); m.scatola([0, 1.55, -1.2], [0.6, 0.35, 1.5], ACCIAIO, M());
  due(s => {
    m.corpo([[-3.7, 2.35 * s, -0.5, 0.45, 0.45, ROSSO, M(3, 4)], [-3.6, 2.35 * s, -0.5, 0.75, 0.75, NERO], [-2.8, 2.35 * s, -0.5, 0.95, 0.95, ACCIAIO], [1.6, 2.35 * s, -0.5, 0.95, 0.95], [2.5, 2.35 * s, -0.5, 0.6, 0.6, NERO]], 10, GRIGIO, M(0, 1, 0.5)); m.scatola([3.5 * s, 0, -0.4], [0.7, 0.45, 1.5], ACCIAIO, M());
    for (const x of [2.1, 2.6]) m.corpo([[2.3, x * s, -0.5, 0.16, 0.16], [2.56, x * s, -0.5, 0.16, 0.16, ROSSO, M(1.4, 4)]], 6, NERO, M(0, 0));
  }); return m;
}
function pesanteVela(s) { const m = new Maglia(), X = y => 4.3 - 0.32 * abs(y); for (const v of [1, -1]) vela(m, [[-3.2, 0.25 * v], [1.4, 0.25 * v], [5.0, 1.9 * v], [-1.4, 3.9 * v]], s, X, [[[-0.6, 0.25 * v], [5.0, 1.9 * v]], [[-0.6, 0.25 * v], [-1.4, 3.9 * v]]]); m.scatola([4.2 * s, 0, -0.6], [0.28, 0.4, 2.6], GRIGIO, M()); return m; }
function missile(col) {
  const m = new Maglia();
  m.corpo([[-1.3, 0, 0, 0.16, 0.16, col, M(4, 4)], [-1.25, 0, 0, 0.24, 0.24, NERO], [0.8, 0, 0, 0.24, 0.24, OSSO], [1, 0, 0, 0.22, 0.22, col], [1.5, 0, 0, 0.02, 0.02, NERO]], 8, OSSO, M(0, 0, 0.5));
  due(s => { m.ala([[0.2, 0, -1.2, -0.4, 0.04], [0.65, 0, -1.3, -0.9, 0.02]], ACCIAIO, M(0, 0), s); });
  m.scatola([0, 0, -0.9], [0.03, 0.6, 0.25], ACCIAIO, M(0, 0)); return m;
}
// Torretta: base fissa e testa che ruota (canne lungo z, perno nell'origine)
function base() { const m = new Maglia(); m.tornio([0, 0, 0], [[3.4, -0.6], [3.3, 0.4], [2.6, 0.9], [2.2, 1.7], [0, 1.75]], PETROLIO, M(0, 1), 8); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; m.scatola([2.7 * cos(a), 0.8, 2.7 * sin(a)], [0.35, 0.5, 0.35], OTTONE, M()); } return m; }
function testa() {
  const m = new Maglia(); m.corpo([[-1.8, 0, 0.2, 1.0, 0.7], [-1.2, 0, 0.25, 1.5, 1.0, VIOLA], [0.8, 0, 0.1, 1.4, 0.9, RUGGINE], [1.6, 0, 0, 0.8, 0.5, VIOLA]], 8, VIOLA, M(0, 1));
  due(s => m.corpo([[0.6, 0.75 * s, 0, 0.26, 0.26], [3.6, 0.75 * s, 0, 0.2, 0.2], [3.7, 0.75 * s, 0, 0.3, 0.3, NERO], [4.2, 0.75 * s, 0, 0.28, 0.28, NERO]], 8, ACCIAIO, M(0, 0, 0.7)));
  m.scatola([0, 1.15, 0], [0.5, 0.16, 0.5], ROSSO, M(2, 4)); return m;
}
function lancia() {
  const m = new Maglia(); m.tornio([0, 0, 0], [[3, -0.6], [2.8, 0.8], [1.2, 1.2], [0, 1.2]], PETROLIO, M(), 6); m.scatola([0, 2.6, 0], [2.2, 1.4, 1.9], OTTONE, M());
  for (const x of [-1.2, 0, 1.2]) for (const y of [2, 3.2]) m.corpo([[1.7, x, y, 0.45, 0.45], [2.15, x, y, 0.45, 0.45, NERO], [2.16, x, y, 0.3, 0.3, ROSSO, M(1.4, 4)]], 8, NERO, M(0, 0)); return m;
}
// Nodo di difesa del tunnel: gemma ambrata in una gabbia
function nodo() {
  const m = new Maglia(); m.tornio([0, 0, 0], [[3.2, -0.8], [3, 0.5], [1.8, 1], [0, 1]], PETROLIO, M(), 6); m.tornio([0, 3.1, 0], [[0, -1.7], [1.35, 0], [0, 1.7]], AMBRA, M(2.6, 4), 6);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3, x = cos(a), z = sin(a); m.pelle([[2.6 * x - 0.2, 0.5, 2.6 * z], [2.6 * x + 0.2, 0.5, 2.6 * z], [2.6 * x, 0.5, 2.6 * z + 0.3]], [[2.2 * x - 0.15, 4, 2.2 * z], [2.2 * x + 0.15, 4, 2.2 * z], [2.2 * x, 4, 2.2 * z + 0.25]], OTTONE, M()); m.pelle([[2.2 * x - 0.15, 4, 2.2 * z], [2.2 * x + 0.15, 4, 2.2 * z], [2.2 * x, 4, 2.2 * z + 0.25]], [[-0.1, 5.6, 0], [0.1, 5.6, 0], [0, 5.6, 0.1]], OTTONE, M()); } return m;
}
// Generatore di scudo della stazione: torre alta 46 con sfera sospesa
function generatore() {
  const m = new Maglia(); m.tornio([0, 0, 0], [[17, -6], [16, 3], [11, 5], [9, 12], [6, 14], [5, 24], [7, 26], [7, 28], [0, 28]], PETROLIO, M(0, 2), 8);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, x = cos(a), z = sin(a), q = (r, h, w) => [[r * x - w * z, h, r * z + w * x], [r * x + w * z, h, r * z - w * x], [(r - 2) * x, h, (r - 2) * z]]; m.pelle(q(15, 2, 2.2), q(13, 24, 1.4), OTTONE, M()); m.pelle(q(13, 24, 1.4), q(8, 44, 0.8), OTTONE, M()); m.pelle(q(8, 44, 0.8), q(3, 48, 0.2), NERO, M()); }
  m.tornio([0, 35, 0], [[0, -5.6], [3.2, -4.4], [5.2, -1.8], [5.2, 1.8], [3.2, 4.4], [0, 5.6]], AMBRA, M(2.2, 4), 12); return m;
}
// Incrociatore a cuneo con prua a forcella, in due metà (lungo circa 200), così può spezzarsi
function incrociatore(lato) {
  const m = new Maglia(), r = seme(7 + lato), K = [0.15, 0.17, 0.20], K2 = [0.10, 0.115, 0.14], larg = z => z < 0 ? 14 - z * 0.15 : 14 - z * 0.13, sez = (z, w, a, b) => [[-w, 0.8, z], [-w * 0.5, a, z], [w * 0.5, a, z], [w, 0.8, z], [w, -0.8, z], [w * 0.5, -b, z], [-w * 0.5, -b, z], [-w, -0.8, z]];
  const L = lato < 0 ? [[-96, 24, 9, 7], [-88, 27.2, 12, 10], [-40, 20, 12, 11], [0, 14, 10.5, 9.5]] : [[0, 14, 10.5, 9.5], [52, 7.4, 9, 8.5], [66, 5, 6, 5]];
  for (let i = 0; i < L.length - 1; i++) m.pelle(sez(...L[i]), sez(...L[i + 1]), i % 2 ? K : V.per(K, 0.92), M(0, 2, 0.4), true);
  for (let z = lato < 0 ? -84 : 3; z < (lato < 0 ? -3 : 50); z += 4) for (const s of [1, -1]) { const w = larg(z); m.scatola([s * w * 0.985, 0, z], [0.9, 0.55 + r() * 0.5, 1.7], r() < 0.5 ? NERO : K2, M(0, 2)); if (r() < 0.35) m.scatola([s * (w + 0.2), 0, z], [0.75, 0.14, 1.1], [1, 0.62, 0.25], M(1.8, 0)); }
  for (let i = 0; i < 70; i++) { const z = lato < 0 ? -86 + r() * 82 : 4 + r() * 50, s = r() < 0.62 ? 1 : -1, w = larg(z), x = (r() - 0.5) * w, y = (lato < 0 ? 11.4 - (z + 40) * 0.012 : 10.4 - z * 0.028) * (s > 0 ? 1 : 0.92); if (abs(x) < 4 && [-20, 26, -34, 30].some(q => abs(q - z) < 9)) continue; m.scatola([x, s * y, z], [0.6 + r() * 2, 0.5 + r() * 1.5, 1 + r() * 4], r() < 0.15 ? NERO : r() < 0.5 ? K2 : K, M(0, 2)); }
  if (lato < 0) {
    m.scatola([0, 13.4, -62], [10.5, 2.4, 25], K, M(0, 2)); m.scatola([0, 17.6, -66], [7.2, 2.2, 17], K2, M(0, 2)); m.scatola([0, 21, -71], [4.4, 1.6, 9], K, M(0, 2));
    due(s => { trave(m, [3.2 * s, 21, -74], [6.4 * s, 34, -80], 1.0, K2, M(0, 2)); m.scatola([6.4 * s, 34.5, -80], [1.3, 1.6, 3], K, M(0, 2)); }); m.scatola([0, 27, -76.6], [6, 1.5, 2.6], K, M(0, 2)); m.scatola([0, 27.1, -74], [4.8, 0.35, 0.12], [1, 0.75, 0.4], M(2, 0)); m.scatola([0, -11.5, -66], [7, 2, 12], K2, M(0, 2));
    due(s => { for (const y of [-4, 4]) m.corpo([[-101, 9 * s, y, 3, 3, ROSSO, M(3, 4)], [-100.5, 9 * s, y, 4, 4, NERO], [-88, 9 * s, y, 4.6, 4.6, K2]], 12, NERO, M()); m.corpo([[-99, 19 * s, 0, 1.8, 1.8, ROSSO, M(3, 4)], [-98.6, 19 * s, 0, 2.5, 2.5, NERO], [-88, 19 * s, 0, 3, 3, K2]], 10, NERO, M()); });
  } else due(s => { m.corpo([[44, 4.6 * s, 0, 2.4, 6], [70, 4.6 * s, 0, 2.4, 4.6], [96, 4.2 * s, 0, 1.3, 2, K2], [106, 4 * s, 0, 0.2, 0.3, ACCIAIO]], 8, K, M(0, 2)); m.corpo([[60, 1.4 * s, 0, 0.5, 0.5], [88, 1.4 * s, 0, 0.35, 0.35, NERO]], 6, NERO, M(0, 0)); });
  return m;
}
// Fregata alleata, solo per lo sfondo: fuso chiaro con due gondole
function fregata() {
  const m = new Maglia(), K = [0.29, 0.31, 0.33], B = [0.05, 0.12, 0.24], r = seme(41);
  m.corpo([[-70, 0, 0, 5, 5, NERO], [-64, 0, 0, 10, 8], [-30, 0, 0, 13, 10], [-22, 0, 0, 13, 10, B], [20, 0, 0, 11, 9], [52, 0, 1, 7, 6], [58, 0, 1, 6.6, 5.6, B], [78, 0, 2, 2, 1.6]], 10, K, M(0, 2)); m.scatola([0, 12, -28], [4, 3.4, 11], K, M(0, 2)); m.scatola([0, 16, -34], [2.4, 1.4, 4], B, M(0, 2));
  due(s => { m.scatola([15, 0, -30].map((v, i) => i ? v : v * s), [5, 1.2, 8], ACCIAIO, M(0, 2)); m.corpo([[-68, 22 * s, 0, 2.6, 2.6, CIANO, M(3, 4)], [-67.5, 22 * s, 0, 3.8, 3.8, NERO], [-52, 22 * s, 0, 5, 5], [6, 22 * s, 0, 4.4, 4.4, B], [22, 22 * s, 0, 1.4, 1.4]], 10, K, M(0, 2)); });
  for (let i = 0; i < 26; i++) m.scatola([(r() - 0.5) * 12, (r() < 0.6 ? 1 : -1) * 8.6, -55 + r() * 90], [0.6 + r() * 1.8, 1 + r() * 1.4, 1 + r() * 3.5], r() < 0.3 ? B : K, M(0, 2)); return m;
}
const blocco = (k, m, sm = 0.02) => { const g = new Maglia(); g.scatola([0, 0, 0], [0.5, 0.5, 0.5], k, m, sm); return g; };
function rotore() { const m = new Maglia(); m.tornio([0, 0, 0], [[0, -1.6], [2.2, -1.3], [2.6, 0], [2.2, 1.3], [0, 1.6]], OTTONE, M(), 12, 'z'); m.tornio([0, 0, 0], [[0, -1.7], [0.9, -1.65], [1, -1.4]], ROSSO, M(2.4, 4), 10, 'z'); return m; }
function rottame(n) { const m = new Maglia(), r = seme(n * 91 + 5), A = [], B = [], k = [ACCIAIO, RUGGINE, PETROLIO, OTTONE][n % 4]; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, d = 0.5 + r() * 0.8; A.push([d * cos(a), -0.12 - r() * 0.1, d * sin(a)]); B.push([d * 0.9 * cos(a), 0.12 + r() * 0.2, d * 0.9 * sin(a)]); } m.pelle(A, B, k, M(0, 1)); return m; }
function sfera(k, mm, n = 20, l = 12) { const m = new Maglia(); m.tornio([0, 0, 0], Array.from({ length: l + 1 }, (_, i) => [sin(PI * i / l), -cos(PI * i / l)]), k, mm, n); return m; }
// Reattore: colonna alta con costole; il nucleo e gli accoppiatori sono maglie a parte
function colonna() {
  const m = new Maglia(); for (const s of [1, -1]) m.tornio([0, 0, 0], (s > 0 ? [[14, 15], [16, 17], [16, 22], [11, 26], [11, 44], [20, 52], [20, 90]] : [[20, -90], [20, -52], [11, -44], [11, -26], [16, -22], [16, -17], [14, -15]]), PETROLIO, M(0, 2), 12);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6, x = cos(a), z = sin(a); for (const s of [1, -1]) m.scatola([12.5 * x, s * 35, 12.5 * z], [1.1, 9, 1.1], AMBRA, M(1.5, 4)); } return m;
}
function accoppiatore() { const m = new Maglia(); m.tornio([0, 0, 0], [[3.6, -3], [4.6, -1.4], [4.6, 1.4], [3.6, 3]], OTTONE, M(), 8, 'z'); m.tornio([0, 0, 0], [[3.4, 2.6], [2.8, 3.8], [0, 4.6]], AMBRA, M(2.6, 4), 8, 'z'); m.scatola([0, 0, -7], [1.6, 1.6, 5], PETROLIO, M()); return m; }
function scudoPiastra() { const m = new Maglia(), n = 7, a0 = -0.42, a1 = 0.42; for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), p = (r, t, y) => [r * sin(t), y, r * cos(t)]; m.pelle([p(1, a, -1), p(1, b, -1), p(1.05, b, -1), p(1.05, a, -1)], [p(1, a, 1), p(1, b, 1), p(1.05, b, 1), p(1.05, a, 1)], i % 3 === 1 ? RUGGINE : PETROLIO, M(0, 1)); } return m; }
function petalo() { const m = new Maglia(), p = (r, t, y) => [r * sin(t), y, r * cos(t)], n = 4, w = TAU / 12 * 0.97; for (let i = 0; i < n; i++) { const a = lerp(-w, w, i / n), b = lerp(-w, w, (i + 1) / n); m.pelle([p(12, a, -15), p(12, b, -15), p(14, b, -15), p(14, a, -15)], [p(13, a, 0), p(13, b, 0), p(15.5, b, 0), p(15.5, a, 0)], OTTONE, M(0, 1)); m.pelle([p(13, a, 0), p(13, b, 0), p(15.5, b, 0), p(15.5, a, 0)], [p(12, a, 15), p(12, b, 15), p(14, b, 15), p(14, a, 15)], PETROLIO, M(0, 1)); } return m; }
function sala() { // interno della camera del reattore: cilindro visto da dentro
  const m = new Maglia(), n = 48, R = 128, p = (i, r, y) => [r * cos(TAU * i / n), y, r * sin(TAU * i / n)];
  const L = [[R - 30, -88], [R, -62], [R, -40], [R - 5, -38], [R - 5, -34], [R, -32], [R, 32], [R - 5, 34], [R - 5, 38], [R, 40], [R, 62], [R - 30, 88]];
  for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < n; i++) { const a = p(i, ...L[j]), b = p(i + 1, ...L[j]), c = p(i + 1, ...L[j + 1]), d = p(i, ...L[j + 1]), luce = j === 3 || j === 7; m.quad(a, d, c, b, luce ? AMBRA : i % 6 === 0 ? VIOLA : PETROLIO, luce ? M(1.6, 0) : M(0, 2, 0.4, 0.5)); }
  for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = p(i, R - 30, 88 * s), b = p(i + 1, R - 30, 88 * s), o = [0, 88 * s, 0]; s > 0 ? m.tri(a, o, b, PETROLIO, M(0, 2, 0.4, 0.3)) : m.tri(a, b, o, PETROLIO, M(0, 2, 0.4, 0.3)); }
  for (let i = 0; i < 12; i++) { const a = TAU * i / 12, x = cos(a), z = sin(a), t = p => [p[0] * z + p[2] * x + (R - 5) * x, p[1], -p[0] * x + p[2] * z + (R - 5) * z], q = new Maglia(); q.scatola([0, 0, 0], [3, 60, 4], VIOLA, M(0, 1, 0.4, 0.3)); m.unisci(q, t, v => [v[0] * z + v[2] * x, v[1], -v[0] * x + v[2] * z]); }
  return m;
}
export const STAZ = { a: 2600, b: 2600 }; // raggio della stazione
export const TRINCEA = { w: 90, h: 80 }; // semilarghezza e profondità della gola equatoriale
// Bocche nella corazza: longitudine, latitudine, raggio angolare. La prima è il grande diaframma a lame
export const BOCCHE = [[5.08, 0.40, 0.17], [4.12, 0.24, 0.075], [4.42, -0.52, 0.10], [1.02, 0.55, 0.15], [2.95, 0.30, 0.10]].map(([lon, lat, a]) => ({ d: [cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon)], a }));
// Sfera corazzata: fasce di lastre grigie, finestre, gola all'equatore, bocche. I dettagli vicini stanno in superficie.js
function stazione() {
  const m = new Maglia(), r = seme(20261218), R = STAZ.a, { w: W, h: H } = TRINCEA, A = [1, 0.2, 0.02], C = [0.25, 0.85, 1];
  const S = (la, lo, h) => { const q = R + h, c = cos(la); return [q * c * cos(lo), q * sin(la), q * c * sin(lo)]; };
  const verso = (o, a, b, c, d, k, mt) => { const n = V.croce(V.meno(b, a), V.meno(c, a)); V.dot(n, V.meno(a, o)) >= 0 ? m.quad(a, b, c, d, k, mt) : m.quad(a, d, c, b, k, mt); };
  const la0 = Math.asin((W + 12) / R), N = 42, fasce = [0]; for (let j = 0; j < N; j++) fasce.push(fasce[j] + 0.45 + r() * r() * 1.6);
  for (const e of [1, -1]) for (let j = 0; j < N; j++) {
    const a = lerp(la0, PI / 2 - 0.012, fasce[j] / fasce[N]), b = lerp(la0, PI / 2 - 0.012, fasce[j + 1] / fasce[N]), n = max(5, Math.round(TAU * cos((a + b) / 2) / (0.04 + r() * 0.05))), fase = r() * TAU, taglio = Array.from({ length: n }, (_, i) => fase + (i + (r() - 0.5) * 0.7) / n * TAU), cinta = Math.floor(b / 0.47) > Math.floor(a / 0.47);
    for (let i = 0; i < n; i++) {
      const l0 = taglio[i], l1 = i + 1 < n ? taglio[i + 1] : taglio[0] + TAU, lm = (l0 + l1) / 2, am = (a + b) / 2, d = V.norm(S(e * am, lm, 0)); if (BOCCHE.some(q => Math.acos(Math.min(1, V.dot(q.d, d))) < q.a + 0.012)) continue;
      const basso = cinta || r() < 0.05, h = basso ? -12 : -r() * 3, tono = (r() < 0.1 ? 0.66 : 0.86 + r() * 0.26) * (cinta ? 0.6 : 1), k = [0.095 * tono, 0.1 * tono, 0.108 * tono], g = 0.0005, gl = g / max(0.12, cos(am)); m.c = S(e * am, lm, 0);
      const T = [S(e * (a + g), l0 + gl, h), S(e * (a + g), l1 - gl, h), S(e * (b - g), l1 - gl, h), S(e * (b - g), l0 + gl, h)], G = [S(e * (a + g), l0 + gl, -26), S(e * (a + g), l1 - gl, -26), S(e * (b - g), l1 - gl, -26), S(e * (b - g), l0 + gl, -26)], o = S(e * am, lm, -60);
      verso(o, ...T, k, M(0, 6, 0.3 + r() * 0.3)); for (let q = 0; q < 4; q++) { const z = (q + 1) % 4; verso(S(e * am, lm, h - 14), T[q], T[z], G[z], G[q], V.per(k, 0.6), M(0, 0, 0.3)); }
    }
  }
  // sottofondo scuro sotto le lastre, poi il cuore che si vede solo quando esplode
  for (const e of [1, -1]) for (let j = 0; j < 14; j++) for (let i = 0; i < 64; i++) { const a = lerp(la0, PI / 2, j / 14), b = lerp(la0, PI / 2, (j + 1) / 14), x = TAU * i / 64, y = TAU * (i + 1) / 64, h = -H - 10; m.c = S(e * (a + b) / 2, (x + y) / 2, -10); verso([0, 0, 0], S(e * a, x, h), S(e * a, y, h), S(e * b, y, h), S(e * b, x, h), [0.03, 0.034, 0.042], M(0, 0, 0.2)); }
  for (let j = 0; j < 20; j++) for (let i = 0; i < 40; i++) { const f = (i, j) => S(-PI / 2 + PI * j / 20, TAU * i / 40, -H - 60); m.c = f(i + 0.5, j + 0.5); m.quad(f(i, j), f(i, j + 1), f(i + 1, j + 1), f(i + 1, j), [1, 0.15, 0.012], M(0.5, 4)); }
  // gola
  const P = (lo, y, h) => [(R + h) * cos(lo), y, (R + h) * sin(lo)], n = 320;
  for (let i = 0; i < n; i++) {
    const a = TAU * i / n, b = TAU * (i + 1) / n, c = (a + b) / 2, o = P(c, 0, -H / 2), q = (y0, h0, y1, h1, k, mt, x0 = a, x1 = b) => { const A = P(x0, y0, h0), B = P(x1, y0, h0), D = P(x1, y1, h1), E = P(x0, y1, h1), nn = V.croce(V.meno(B, A), V.meno(D, A)); V.dot(nn, V.meno(o, A)) >= 0 ? m.quad(A, B, D, E, k, mt) : m.quad(A, E, D, B, k, mt); }; m.c = P(c, 0, -10);
    const t = 0.8 + r() * 0.4, K = V.per([0.10, 0.115, 0.145], t), K2 = V.per([0.06, 0.07, 0.095], t), cot = M(0, 2, 0.4, 0.6);
    q(-W, -H, W, -H, K2, cot); for (const s of [1, -1]) { q(s * W, -H, s * W, -20, K, cot); q(s * W, -20, s * W, 5, K2, cot); q(s * (W - 0.3), 1, s * (W - 0.3), 5, A, M(1.1, 0)); q(s * W, 5, s * (W + 9), 5, A, M(0.9, 0)); q(s * (W + 9), 5, s * (W + 14), -26, K2, M()); q(s * (W - 0.3), -50, s * (W - 0.3), -48, A, M(1.8, 0)); q(s * (W - 0.3), -58, s * (W - 0.3), -56.8, C, M(1.8, 0)); if (i % 2) q(s * (W - 0.3), -31, s * (W - 0.3), -28, C, M(2, 0), a + 0.002, b - 0.006); q(s * 30, -H + 0.5, s * 32, -H + 0.5, C, M(1.5, 0));
      if (i % 4 === 0) { const f = x => [P(a + x, s * W, -H), P(a + x, s * (W - 7), -H), P(a + x, s * (W - 5), 3), P(a + x, s * W, 3)]; m.pelle(f(0), f(0.004), V.per(K, 1.3), M(0, 1)); } }
    if (i % 4 === 2) for (const s of [1, -1]) m.quad(P(a, 0, -H + 0.6), P(a + 0.005, 0, -H + 0.6), P(a - 0.004, s * 22, -H + 0.6), P(a - 0.009, s * 22, -H + 0.6), [0.45, 0.75, 0.85], M(0.8, 0));
  }
  // bocche: seguono la curva della sfera e restano poco profonde, così la corazza è solida dappertutto
  BOCCHE.forEach(({ d, a }, ib) => {
    const x = R * a, t = terna2(d), q = new Maglia(), G = [0.12, 0.125, 0.135], iride = ib === 0, N = iride ? 72 : 48, y = (r, h) => h - r * r / (2 * R), pr = (r, h, ...z) => [r, y(r, h), ...z], arde = iride ? [0.08, 0.55, 1] : [1, 0.13, 0.008], cuore = iride ? [0.5, 0.85, 1] : [1, 0.6, 0.25];
    q.tornio([0, 0, 0], [pr(x * 1.13, -26), pr(x * 1.1, 6), pr(x, 12), pr(x * 0.92, 9), pr(x * 0.86, -8, K3), pr(x * 0.83, -8, iride ? A : K3, iride ? M(1.2, 0) : M()), pr(x * 0.8, -8, K3), ...(iride ? [pr(x * 0.3, -22, NERO), pr(x * 0.29, -14, K3), pr(x * 0.26, -14, K3), pr(x * 0.25, -20, arde, M(1.6, 4)), pr(x * 0.08, -22, arde, M(1.1, 4)), pr(x * 0.07, -16, cuore, M(3, 4)), pr(0, -16, cuore, M(3, 4))] : [pr(x * 0.5, -18, NERO), pr(x * 0.46, -18, arde, M(1.3, 4)), pr(x * 0.2, -20, arde, M(1, 4)), pr(x * 0.17, -14, cuore, M(3, 4)), pr(0, -14, cuore, M(3, 4))])], G, M(0, 2), N);
    if (iride) { const lame = 14, p = (u, k, f, h) => { const rr = x * lerp(0.29, 0.81, u), an = (k + f) / lame * TAU + 1.25 * (1 - u) ** 1.4; return [rr * cos(an), y(rr, h), rr * sin(an)]; }; for (let k = 0; k < lame; k++) for (let i = 0; i < 7; i++) { const u = i / 7, v = (i + 1) / 7, kk = V.per([0.075, 0.078, 0.086], 0.8 + 0.4 * r()); const A4 = [p(u, k, 0, -20), p(u, k, 1, -7), p(v, k, 1, -7), p(v, k, 0, -20)], nn = V.croce(V.meno(A4[1], A4[0]), V.meno(A4[2], A4[0])); nn[1] >= 0 ? q.quad(...A4, kk, M(0, 1, 0.6)) : q.quad(...A4.reverse(), kk, M(0, 1, 0.6)); } }
    for (let i = 0; i < 24; i++) { const f = i / 24 * TAU, l = (h, w) => [[1.08, -w], [1.08, w], [0.9, w], [0.9, -w]].map(([u, v]) => { u *= x; v *= x; return [u * cos(f) - v * sin(f), y(u, h), u * sin(f) + v * cos(f)]; }); q.pelle(l(-10, 0.05), l(iride ? 20 : 14, 0.035), i % 3 ? G : K3, M(0, 2)); if (i % 3 === 0) q.pelle(l(iride ? 20 : 14, 0.012), l(iride ? 21 : 15, 0.012), A, M(1.6, 0)); }
    m.c = V.per(d, R); const f = v => V.piu(V.piu(V.per(t.r, v[0]), t.u, v[2]), d, v[1]); m.unisci(q, p => V.piu(V.per(d, R), f(p)), f);
  });
  m.c = [0, 0, 0]; return m;
}
const K3 = [0.13, 0.15, 0.18], terna2 = d => { const r = V.norm(V.croce(d, abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return { r, u: V.croce(r, d) }; };

export function tutti(altri = {}) {
  const g = {
    nave: nave(), caccia0: cacciaCorpo(), cacciaS: cacciaVela(1), cacciaD: cacciaVela(-1), pesante0: pesanteCorpo(), pesanteS: pesanteVela(1), pesanteD: pesanteVela(-1), fregata: fregata(), missileN: missile(ROSSO), missileG: missile(CIANO), base: base(), testa: testa(), lancia: lancia(), nodo: nodo(), generatore: generatore(),
    incrA: incrociatore(-1), incrB: incrociatore(1), blocco: blocco(PETROLIO, M(0, 1)), strisce: blocco([0.75, 0.42, 0.03], M(0, 3)), luce: blocco([1, 1, 1], M(2.4, 0)), rotore: rotore(),
    colonna: colonna(), accoppiatore: accoppiatore(), piastra: scudoPiastra(), petalo: petalo(), sala: sala(), nucleo: sfera([1, 0.55, 0.2], M(3.5, 4)), stazione: stazione()
  };
  for (let i = 0; i < 4; i++) g['rottame' + i] = rottame(i);
  Object.assign(g, altri);
  return Object.fromEntries(Object.entries(g).map(([k, m]) => [k, m.dati()]));
}
