// Modelli originali costruiti da codice. Locale: x a sinistra, y in alto, z in avanti.
// Vertice: posizione 3, normale 3, colore 3, materia 4 (emissione, trama, lucido, luce cotta), centro 3 (per l'esplosione).
// Trame: 0 liscia, 1 pannelli, 2 pannelli con finestre, 3 strisce di pericolo, 4 energia, 5 vetro.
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

// Intercettore del giocatore, circa 9 unità
function nave() {
  const m = new Maglia();
  m.corpo([[-3.4, 0, 0, 0.75, 0.55, NERO], [-3.1, 0, 0, 0.95, 0.72, ACCIAIO], [-1.2, 0, 0.05, 1.05, 0.85, OSSO], [0.6, 0, 0.02, 0.9, 0.72, OSSO], [2.0, 0, -0.05, 0.66, 0.5, OSSO], [2.25, 0, -0.05, 0.62, 0.46, CORALLO], [4.4, 0, -0.16, 0.22, 0.16, OSSO], [5.3, 0, -0.2, 0.03, 0.03, ACCIAIO]], 10, OSSO, M(0, 1, 0.6));
  m.corpo([[-1.5, 0, 0.75, 0.1, 0.05], [-0.8, 0, 0.85, 0.42, 0.34, ACCIAIO], [0.2, 0, 0.72, 0.46, 0.46, [0.02, 0.05, 0.08], M(0.1, 5, 1)], [1.3, 0, 0.45, 0.36, 0.34, [0.02, 0.05, 0.08], M(0.1, 5, 1)], [2.0, 0, 0.28, 0.08, 0.08, ACCIAIO]], 10, ACCIAIO, M(0, 1, 0.7));
  due(s => {
    m.ala([[0.7, 0.1, -2.9, 1.5, 0.2], [2.1, 0, -2.7, 0.0, 0.14, OSSO], [2.4, 0, -2.75, -0.25, 0.13, CORALLO], [4.3, -0.32, -3.0, -1.5, 0.07, OSSO], [4.9, -0.45, -3.4, -2.1, 0.03, CORALLO]], OSSO, M(0, 1, 0.55), s);
    m.corpo([[-3.9, 1.55 * s, 0.1, 0.42, 0.42, CIANO, M(3, 4)], [-3.85, 1.55 * s, 0.1, 0.56, 0.56, NERO], [-3.2, 1.55 * s, 0.1, 0.62, 0.62, ACCIAIO], [-1.4, 1.55 * s, 0.12, 0.64, 0.62, OSSO], [-0.5, 1.55 * s, 0.1, 0.5, 0.48, ACCIAIO], [-0.35, 1.55 * s, 0.1, 0.4, 0.38, NERO]], 12, ACCIAIO, M(0, 1, 0.6));
    m.ala([[0.9, 0.5, -3.3, -1.3, 0.08], [1.7, 1.5, -3.8, -2.7, 0.05, OSSO], [1.9, 1.75, -3.95, -3.1, 0.03, CORALLO]], ACCIAIO, M(0, 1, 0.5), s);
    m.corpo([[-1.6, 3.2 * s, -0.22, 0.14, 0.14], [0.2, 3.2 * s, -0.22, 0.17, 0.17], [1.7, 3.2 * s, -0.22, 0.08, 0.08, NERO], [1.9, 3.2 * s, -0.22, 0.07, 0.07, NERO]], 8, ACCIAIO, M(0, 0, 0.8));
  });
  return m;
}
// Caccia nemico: due lame curve attorno a un nucleo, circa 8 unità
function caccia() {
  const m = new Maglia();
  m.corpo([[-2.6, 0, 0, 0.4, 0.4, ROSSO, M(2.6, 4)], [-2.5, 0, 0, 0.7, 0.6, NERO], [-1, 0, 0, 1.0, 0.8, VIOLA], [0.8, 0, 0, 0.85, 0.62, RUGGINE], [2.2, 0, -0.1, 0.4, 0.3, VIOLA], [3.2, 0, -0.15, 0.05, 0.05, NERO]], 6, VIOLA, M(0, 1, 0.5));
  m.corpo([[0.4, 0, 0.45, 0.3, 0.15], [0.9, 0, 0.45, 0.32, 0.2, ROSSO, M(1.6, 4)], [1.7, 0, 0.2, 0.1, 0.08, ROSSO, M(1.2, 4)]], 6, NERO, M());
  due(s => {
    m.ala([[0.6, 0, -1.6, 0.7, 0.2], [2.0, 0.55, -1.5, 0.4, 0.15, RUGGINE], [3.1, 0.35, -1.0, 1.3, 0.12, VIOLA], [3.6, -0.5, 0.2, 2.9, 0.1, RUGGINE], [3.5, -1.2, 1.6, 4.0, 0.04, OTTONE]], RUGGINE, M(0, 1, 0.5), s);
    m.ala([[0.5, -0.3, -2.0, -0.2, 0.12], [1.5, -1.1, -2.6, -1.2, 0.05, VIOLA]], VIOLA, M(0, 1, 0.5), s);
    m.corpo([[0.4, 2.1 * s, 0.35, 0.12, 0.12], [2.2, 2.1 * s, 0.35, 0.08, 0.08, NERO]], 6, NERO, M(0, 0, 0.7));
  });
  return m;
}
// Caccia pesante: corpo largo, quattro propulsori
function pesante() {
  const m = new Maglia();
  m.corpo([[-4.2, 0, 0, 1.6, 0.8, NERO], [-2.5, 0, 0, 2.3, 1.2, PETROLIO], [0.5, 0, 0, 2.1, 1.1, VIOLA], [2.8, 0, -0.1, 1.2, 0.7, OTTONE], [4.2, 0, -0.2, 0.5, 0.3, NERO]], 8, PETROLIO, M(0, 1, 0.5));
  m.scatola([0, 1.3, -1.2], [0.7, 0.35, 1.4], OTTONE, M()); m.scatola([0, 1.45, 0.3], [0.45, 0.16, 0.12], ROSSO, M(2, 4));
  due(s => {
    m.ala([[1.6, 0, -2.8, 1.4, 0.35], [3.8, -0.4, -2.2, 0.6, 0.25, VIOLA], [4.4, -0.6, -2.4, 1.8, 0.2, OTTONE], [5.6, -1.2, -1.2, 2.6, 0.06, PETROLIO]], PETROLIO, M(0, 1, 0.5), s);
    for (const y of [-0.55, 0.65]) m.corpo([[-4.9, 1.7 * s, y, 0.38, 0.38, ROSSO, M(2.6, 4)], [-4.8, 1.7 * s, y, 0.55, 0.55, NERO], [-3, 1.7 * s, y, 0.6, 0.6, VIOLA]], 8, VIOLA, M());
    m.corpo([[-0.5, 3.1 * s, -0.7, 0.35, 0.35], [2.4, 3.1 * s, -0.7, 0.3, 0.3], [2.6, 3.1 * s, -0.7, 0.18, 0.18, NERO]], 8, NERO, M(0, 0, 0.6));
  });
  return m;
}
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
// Incrociatore in due metà (lungo circa 190), così può spezzarsi
function incrociatore(lato) {
  const m = new Maglia(), r = seme(7 + lato), R = lato < 0 ? [[-95, 0, 0, 9, 7, NERO], [-88, 0, 0, 14, 10], [-60, 0, 0, 17, 12, VIOLA], [-20, 0, 0, 15, 11], [0, 0, 0, 12, 9, OTTONE]] : [[0, 0, 0, 12, 9, OTTONE], [18, 0, 0, 15, 10], [55, 0, 0, 12, 8, VIOLA], [80, 0, -1, 7, 5], [100, 0, -2, 1, 1, OTTONE]];
  m.corpo(R, 8, PETROLIO, M(0, 2));
  for (let i = 0; i < 46; i++) { const z = lato < 0 ? -82 + r() * 78 : 4 + r() * 66, w = lato < 0 ? 13 : 11 - z * 0.05, s = r() < 0.5 ? 1 : -1; r() < 0.6 ? m.scatola([(r() - 0.5) * w * 0.9, s * (lato < 0 ? 11 : 9.4 - z * 0.04), z], [0.8 + r() * 2.4, 0.5 + r() * 2, 1 + r() * 5], r() < 0.2 ? OTTONE : PETROLIO, M(0, 2)) : m.scatola([s * w * 1.12, (r() - 0.5) * 6, z], [0.6 + r(), 0.6 + r() * 2, 2 + r() * 6], r() < 0.3 ? RUGGINE : VIOLA, M(0, 2)); }
  if (lato < 0) {
    m.corpo([[-70, 0, 15, 4, 5], [-64, 0, 17, 6, 7], [-48, 0, 16, 5, 6, VIOLA], [-40, 0, 12, 3, 3]], 6, PETROLIO, M(0, 2)); m.scatola([0, 26, -57], [1, 5, 1], OTTONE, M());
    due(s => { for (const y of [-4, 4]) m.corpo([[-101, 9 * s, y, 3, 3, ROSSO, M(3, 4)], [-100.5, 9 * s, y, 4, 4, NERO], [-88, 9 * s, y, 4.4, 4.4, VIOLA]], 10, NERO, M()); m.ala([[14, 0, -85, -30, 2], [36, -6, -92, -62, 0.8, RUGGINE], [42, -14, -96, -74, 0.4, OTTONE]], PETROLIO, M(0, 2), s); });
  } else due(s => m.ala([[10, 0, 14, 60, 1.6], [24, 3, 26, 58, 0.6, RUGGINE]], PETROLIO, M(0, 2), s));
  return m;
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
export const STAZ = { a: 420, b: 510 }; // semiassi della stazione
// Guscio di placche esagonali: duale di un'icosfera, con fessure ambrate, guglie ai poli e anelli spezzati
function stazione() {
  const m = new Maglia(), r = seme(20261224), t = (1 + Math.sqrt(5)) / 2;
  let P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(V.norm);
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let l = 0; l < 4; l++) { const c = new Map(), med = (a, b) => { const k = a < b ? a * 1e5 + b : b * 1e5 + a; if (!c.has(k)) { c.set(k, P.length); P.push(V.norm(V.piu(P[a], P[b]))); } return c.get(k); }; F = F.flatMap(([a, b, d]) => { const x = med(a, b), y = med(b, d), z = med(d, a); return [[a, x, z], [b, y, x], [d, z, y], [x, y, z]]; }); }
  const vic = P.map(() => []); F.forEach((f, i) => f.forEach(v => vic[v].push(i))); const cen = F.map(f => V.norm(V.piu(V.piu(P[f[0]], P[f[1]]), P[f[2]])));
  const S = (d, h) => [d[0] * (STAZ.a + h), d[1] * (STAZ.b + h), d[2] * (STAZ.a + h)];
  P.forEach((d, i) => {
    if (abs(d[1]) > 0.988) return; // bocche ai poli
    const as = terna2(d), bordo = vic[i].map(j => cen[j]).sort((a, b) => atan(a, as) - atan(b, as)), zona = sin(d[0] * 5 + 1) * cos(d[2] * 4) + sin(d[1] * 6 + d[0] * 3), basso = r() < 0.05, h = basso ? -7 : 2 + r() * 4 + (zona > 0.7 ? 6 : 0), g = 0.9;
    m.c = S(d, 0); const alto = bordo.map(b => S(V.mix(d, b, g), h)), alt2 = bordo.map(b => S(V.mix(d, b, g - 0.08), h + 1.2)), giu = bordo.map(b => S(V.mix(d, b, g + 0.02), -13)), n = bordo.length, u = 0.75 + r() * 0.5, k = V.per(zona > 0.7 ? OTTONE : r() < 0.12 ? VIOLA : PETROLIO, u * (zona > 0.7 ? 0.55 : 1.25)), mt = M(0, 2, 0.4 + r() * 0.3), o = S(d, h + 1.2);
    for (let j = 0; j < n; j++) { const q = (j + 1) % n; m.quad(giu[j], giu[q], alto[q], alto[j], k, M(0, 0, 0.3)); m.quad(alto[j], alto[q], alt2[q], alt2[j], k, mt); m.tri(o, alt2[j], alt2[q], k, mt); }
    if (!basso && r() < 0.5) for (let j = 0; j < 1 + r() * 3; j++) { const e = V.norm(V.piu(V.piu(d, as.r, (r() - 0.5) * 0.035), as.u, (r() - 0.5) * 0.035)), q = new Maglia(), hh = 1 + r() ** 3 * 9, w = 1.5 + r() * 4, l = 1.5 + r() * 4; { const z = (h, e) => [[-w + e, h, -l + e], [w - e, h, -l + e], [w - e, h, l - e], [-w + e, h, l - e]]; q.pelle(z(-1, 0), z(hh, 0.4), r() < 0.2 ? OTTONE : PETROLIO, M(0, 2)); } const p0 = S(e, h), f = v => V.piu(V.piu(V.per(as.r, v[0]), as.u, v[2]), d, v[1]); m.unisci(q, v => V.piu(p0, f(v)), v => V.per(f(v), 1)); }
  });
  m.c = [0, 0, 0]; const giro = 40; for (let j = 0; j < 20; j++) for (let i = 0; i < giro; i++) { const p = (i, j) => { const a = TAU * i / giro, b = PI * j / 20; return [(STAZ.a - 12) * sin(b) * cos(a), (STAZ.b - 12) * cos(b), (STAZ.a - 12) * sin(b) * sin(a)]; }; m.c = p(i + 0.5, j + 0.5); m.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), AMBRA, M(0.55, 4)); }
  for (const s of [1, -1]) { m.c = [0, s * STAZ.b, 0]; for (let i = 0; i < 6; i++) { const a = i * TAU / 6, x = cos(a), z = sin(a), q = (rr, h, w) => [[rr * x - w * z, s * h, rr * z + w * x], [rr * x + w * z, s * h, rr * z - w * x], [(rr - w) * x, s * h, (rr - w) * z]]; m.pelle(q(74, STAZ.b - 25, 11), q(60, STAZ.b + 70, 7), OTTONE, M(0, 2)); m.pelle(q(60, STAZ.b + 70, 7), q(40, STAZ.b + 190 + (i % 2) * 60, 1), PETROLIO, M(0, 2)); } }
  // Anelli: archi incompleti su piani diversi
  for (const A of ANELLI) for (let i = 0; i < 40; i++) { const a0 = A.da + (A.a - A.da) * i / 40, a1 = A.da + (A.a - A.da) * (i + 0.94) / 40, q = a => { const e = V.piu(V.per(A.x, cos(a)), A.y, sin(a)), nn = V.croce(A.x, A.y); return [[-10, -7], [10, -7], [14, 0], [10, 7], [-10, 7], [-14, 0]].map(([h, w]) => V.piu(V.per(e, A.R + h), nn, w)); }; m.c = V.per(V.piu(V.per(A.x, cos(a0)), A.y, sin(a0)), A.R); m.pelle(q(a0), q(a1), i % 5 ? PETROLIO : OTTONE, M(0, 2)); }
  return m;
}
const terna2 = d => { const r = V.norm(V.croce(d, abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return { r, u: V.croce(r, d) }; }, atan = (p, as) => Math.atan2(V.dot(p, as.u), V.dot(p, as.r));
export const ANELLI = [{ R: 700, x: V.norm([1, 0.25, 0]), y: V.norm([0, 0.3, 1]), da: 0.3, a: 3.6 }, { R: 780, x: V.norm([0.2, 0, 1]), y: V.norm([-0.9, 0.6, 0.18]), da: 1.2, a: 4.1 }].map(A => { const n = V.norm(V.croce(A.x, A.y)); return { ...A, y: V.croce(n, A.x), n }; });

export function tutti() {
  const g = {
    nave: nave(), caccia: caccia(), pesante: pesante(), missileN: missile(ROSSO), missileG: missile(CIANO), base: base(), testa: testa(), lancia: lancia(), nodo: nodo(), generatore: generatore(),
    incrA: incrociatore(-1), incrB: incrociatore(1), blocco: blocco(PETROLIO, M(0, 1)), strisce: blocco([0.75, 0.42, 0.03], M(0, 3)), luce: blocco([1, 1, 1], M(2.4, 0)), rotore: rotore(),
    colonna: colonna(), accoppiatore: accoppiatore(), piastra: scudoPiastra(), petalo: petalo(), sala: sala(), nucleo: sfera([1, 0.55, 0.2], M(3.5, 4)), stazione: stazione()
  };
  for (let i = 0; i < 4; i++) g['rottame' + i] = rottame(i);
  return Object.fromEntries(Object.entries(g).map(([k, m]) => [k, m.dati()]));
}
