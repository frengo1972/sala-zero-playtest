// New York: ciò che le sagome di OpenStreetMap non contengono. Ponti sospesi e Statua della Libertà, al loro posto e con le misure vere.
import { Forma, FORME } from './mezzi.js';
const { PI, sin, cos, sqrt, max, min, abs, hypot, atan2 } = Math;
const LAT = 40.7725, LON = -73.9735, GIRO = 0.0102;
// i rilievi sono nella griglia UTM, ruotata di poco rispetto al nord
const qui = (la, lo) => { const x = (lo - LON) * 111320 * cos(LAT * PI / 180), z = -(la - LAT) * 111130; return [x + GIRO * z, z - GIRO * x]; };
// torri: coordinate; h altezza torri, deck quota dell'impalcato, lati lunghezza delle campate laterali, colore, pietra: torri piene con archi
const PONTI = [
  { id: 'brooklyn', a: [40.70765, -73.99895], b: [40.70445, -73.99485], h: 84, deck: 40, lati: 284, largo: 26, c: [0.235, 0.20, 0.165, 0], pietra: 1 },
  { id: 'manhattan', a: [40.70895, -73.99205], b: [40.70540, -73.98950], h: 98, deck: 41, lati: 221, largo: 37, c: [0.19, 0.25, 0.30, 0] },
  { id: 'williamsburg', a: [40.71455, -73.97525], b: [40.71268, -73.96985], h: 102, deck: 41, lati: 180, largo: 36, c: [0.30, 0.30, 0.30, 0], dritti: 1 },
  { id: 'queensboro', a: [40.75800, -73.95760], b: [40.75560, -73.95240], h: 107, deck: 40, lati: 190, largo: 30, c: [0.30, 0.27, 0.22, 0], traliccio: 1 },
  { id: 'washington', a: [40.85325, -73.95905], b: [40.85020, -73.94685], h: 184, deck: 65, lati: 200, largo: 36, c: [0.33, 0.345, 0.36, 0] },
  { id: 'verrazzano', a: [40.60400, -74.05180], b: [40.60920, -74.03780], h: 211, deck: 70, lati: 370, largo: 31, c: [0.34, 0.37, 0.39, 0] },
];
function ponte(P) { // asse x lungo il ponte, origine a metà campata
  const f = new Forma(), A = qui(...P.a), B = qui(...P.b), L = hypot(B[0] - A[0], B[1] - A[1]), m = L / 2, w = P.largo / 2, c = P.c, e = m + P.lati, buio = c.map((v, i) => i < 3 ? v * 0.7 : v), cavo = [0.4, 0.4, 0.4, 0].map((v, i) => i < 3 ? mixa(v, c[i]) : 0), sp = max(2.4, P.h / 32);
  f.scatola([-e, P.deck - 1.6, -w], [e, P.deck, w], buio); for (const z of [-w, w]) f.scatola([-e, P.deck - 2, z - 0.5], [e, P.deck + 4.2, z + 0.5], c); // travi laterali
  for (const s of [-1, 1]) { const x = m * s;
    if (P.pietra) { for (const z of [-w - 2.5, -2.2, w - 2.3]) f.scatola([x - 7, -4, z], [x + 7, P.deck + 31, z + 4.8], c); f.scatola([x - 7.5, P.deck + 27, -w - 2.5], [x + 7.5, P.h, w + 2.5], c); f.scatola([x - 8.5, P.h - 3, -w - 3.5], [x + 8.5, P.h, w + 3.5], c); f.scatola([x - 9, -6, -w - 4], [x + 9, P.deck - 2, w + 4], c); for (const z of [-w / 2 - 0.3, w / 2 + 0.3]) for (const k of [-1, 1]) for (let i = 0; i < 5; i++) { const q = i / 5, r = w / 2 - 2.4; f.scatola([x - 7, P.deck + 15 + 12 * q, z + k * r * sqrt(1 - q * q * 0.98) - (k > 0 ? 0 : 0.01)], [x + 7, P.deck + 27.5, z + k * r], c); } }
    else { for (const z of [-w - sp * 0.6, w + sp * 0.6]) f.scatola([x - sp, -5, z - sp * 0.6], [x + sp, P.h, z + sp * 0.6], c); for (const y of [P.deck - 8, P.deck + (P.h - P.deck) * 0.5, P.h - 7]) f.scatola([x - sp * 0.8, y, -w], [x + sp * 0.8, y + 6, w], c); croci(f, x, P.deck + 6, P.deck + (P.h - P.deck) * 0.5, w, c); croci(f, x, P.deck + (P.h - P.deck) * 0.5 + 6, P.h - 7, w, c); croci(f, x, 4, P.deck - 8, w, c); }
  }
  // cavi: parabola nella campata centrale, tesi ai lati; tiranti verticali
  const sag = P.h - P.deck - 7, y = x => abs(x) < m ? P.deck + 6 + sag * (x / m) ** 2 : P.deck + (P.h - P.deck - 1) * (1 - (abs(x) - m) / P.lati) ** (P.dritti ? 1 : 1.15), N = 60, d = P.h / 150 + 0.5;
  for (const z of [-w, w]) { let p = null; for (let i = 0; i <= N; i++) { const x = -e + 2 * e * i / N, q = [x, y(x)]; if (p) tirante(f, [p[0], p[1], z], [q[0], q[1], z], d, cavo); p = q; if (!P.traliccio && abs(x) < (P.dritti ? m : e) && y(x) > P.deck + 3) f.scatola([x - 0.16, P.deck, z - 0.16], [x + 0.16, y(x), z + 0.16], cavo); if (P.traliccio && i) { const x0 = x - 2 * e / N; tirante(f, i % 2 ? [x0, P.deck, z] : [x0, y(x0), z], i % 2 ? [x, y(x), z] : [x, P.deck, z], 0.6, c); f.scatola([x - 0.6, P.deck, z - 0.6], [x + 0.6, y(x), z + 0.6], c); } } }
  // rampe d'accesso su piloni
  for (const s of [-1, 1]) { const x1 = e * s, x2 = (e + P.lati * 1.3) * s, k = 14; f.scatola([min(x1, x1 + 12 * s), 0, -w], [max(x1, x1 + 12 * s), P.deck + 3, w], P.pietra ? c : [0.34, 0.31, 0.27, 0]); for (let i = 0; i < k; i++) { const a = x1 + (x2 - x1) * i / k, b = x1 + (x2 - x1) * (i + 1) / k, ya = P.deck * (1 - i / k * 0.85); f.scatola([min(a, b), ya - 3, -w * 0.9], [max(a, b), ya, w * 0.9], buio); f.scatola([a - 1.5, -3, -w * 0.7], [a + 1.5, ya - 3, w * 0.7], c); } }
  f.grana = 9; P.L = L; return f;
}
const mixa = (a, b) => a * 0.5 + b * 0.5, croci = (f, x, y0, y1, w, c) => { if (y1 - y0 < 5) return; tirante(f, [x, y0, -w], [x, y1, w], 1, c); tirante(f, [x, y1, -w], [x, y0, w], 1, c); };
function tirante(f, a, b, r, c) { const d = b.map((v, i) => v - a[i]), l = hypot(...d), k = d.map(v => v / l), u = abs(k[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = [k[1] * u[2] - k[2] * u[1], k[2] * u[0] - k[0] * u[2], k[0] * u[1] - k[1] * u[0]], n = hypot(...s), S = s.map(v => v / n * r), T = [k[1] * S[2] - k[2] * S[1], k[2] * S[0] - k[0] * S[2], k[0] * S[1] - k[1] * S[0]], P = (o, e) => { const t = e * PI / 2; return { p: o.map((v, i) => v + S[i] * cos(t) + T[i] * sin(t)), n: S.map((v, i) => (v * cos(t) + T[i] * sin(t)) / r), c }; }; for (let e = 0; e < 4; e++) f.quad(P(a, e), P(b, e), P(b, e + 1), P(a, e + 1)); }
function liberta() { // 46 m dai piedi alla fiaccola. x verso l'alto, y verso chi guarda
  const f = new Forma(), c = [0.235, 0.40, 0.335, 0], oro = [0.75, 0.52, 0.16, 1], piega = (x, y, z) => c.map((v, i) => i < 3 ? v * (0.8 + 0.28 * sin(atan2(z, y) * 13 + x * 0.25)) : v);
  f.corpo([[0, 5.3, 5.0], [1, 5.0, 4.7], [8, 4.2, 4.0], [16, 3.8, 3.7], [21, 3.5, 3.6], [25, 3.1, 3.7], [28.5, 2.5, 3.5], [30, 1.9, 2.4], [30.9, 1.1, 1.2]], c, 30, [0, 0, 0], piega);
  f.corpo([[30.4, 1.0, 1.0, 0.1], [31.6, 1.15, 1.1, 0.2], [33, 1.6, 1.4, 0.3], [34.4, 1.6, 1.4, 0.2], [35.3, 1.1, 1.0, 0]], c, 16); f.corpo([[34.0, 1.75, 1.6, 0.05], [34.9, 1.8, 1.65, 0]], c, 16);
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.5; tirante(f, [34.6 + cos(a) * 1.4, 0.2, sin(a) * 1.5], [34.6 + cos(a) * 4.3, 0.5, sin(a) * 4.3], 0.16, c); }
  tirante(f, [28.6, 0, 3.0], [34.5, 0.3, 4.9], 1.25, c); tirante(f, [34.2, 0.3, 4.8], [41, 0.4, 5.3], 0.85, c); f.corpo([[40.6, 0.4, 0.4], [41.6, 1.5, 1.5], [42.3, 1.5, 1.5], [42.3, 0.8, 0.8], [43.2, 0.9, 0.9], [44.6, 0.75, 0.75], [46, 0.03, 0.03]], oro, 14, [0, 0.4, 5.3], x => x > 42.2 ? oro : c);
  tirante(f, [28, 0.4, -3.1], [22.5, 2.3, -4.1], 1.15, c); f.scatola([20.5, 1.4, -5.1], [27.6, 3.9, -4.5], c); tirante(f, [22.5, 2.3, -4.1], [22.2, 3.9, -3.6], 0.8, c); f.grana = 40; return f;
}
// La cupola della sala delle esposizioni di Hiroshima: lamiera di rame prima, costole nude dopo. x verso l'alto
function cupola(rotta) {
  const f = new Forma(), rame = [0.14, 0.20, 0.16, 0.3], ferro = [0.075, 0.06, 0.05, 0.2], muro = [0.30, 0.27, 0.23, 0], r = 5.6, P = (k, a) => { const e = k * PI / 2; return [20.4 + 5 * sin(e), r * cos(e) * cos(a), r * cos(e) * sin(a)]; };
  f.corpo([[15.5, 6.2, 6.2], [17, 6.2, 6.2], [17.05, 5.7, 5.7], [20.2, 5.7, 5.7], [20.25, 6, 6], [20.6, 6, 6]], muro, 24);
  if (!rotta) { f.corpo([0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 0.995].map(k => { const q = P(k, 0); return [q[0], q[1], q[1]]; }), rame, 28); f.corpo([[25.2, 0.7, 0.7], [26.4, 0.7, 0.7], [27.2, 0.05, 0.05]], rame, 10); }
  else { for (let i = 0; i < 16; i++) for (let j = 0; j < 7; j++) tirante(f, P(j / 7, i * PI / 8), P((j + 1) / 7, i * PI / 8), 0.24, ferro); for (const k of [0.16, 0.34, 0.52, 0.7, 0.86]) for (let i = 0; i < 24; i++) if (caso1(i + k * 90) > 0.14) tirante(f, P(k, i * PI / 12), P(k, (i + 1) * PI / 12), 0.17, ferro); }
  f.grana = 14; return f;
}
FORME.cupola = () => cupola(false); FORME['cupola-rovina'] = () => cupola(true);
export function monumenti1945(S, t, altezza, nello, sito) {
  if (sito.file !== 'hiroshima') return []; const x = (132.45365 - sito.lon) * 111320 * cos(sito.lat * PI / 180), z = -(34.39548 - sito.lat) * 110900, q = [x - 0.0251 * z, z + 0.0251 * x], giu = t > 0 && t > S.fronte.arrivo(hypot(...q, S.z)) + 0.15; return [{ k: giu ? 'cupola-rovina' : 'cupola', p: nello(q, altezza(...q)), f: [0, 1, 0], u: [0, 0, 1] }];
}
for (const P of PONTI) FORME['ponte-' + P.id] = () => ponte(P); FORME.liberta = liberta;
const POSTI = PONTI.map(P => { const A = qui(...P.a), B = qui(...P.b), l = hypot(B[0] - A[0], B[1] - A[1]); return { k: 'ponte-' + P.id, q: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], f: [(B[0] - A[0]) / l, 0, (B[1] - A[1]) / l], u: [0, 1, 0], cade: 260 }; });
POSTI.push({ k: 'liberta', q: [-5894, 9308], f: [0, 1, 0], u: [sin(2.55), 0, -cos(2.55)], alto: 47, cade: 120 });
// canali sotto le campate centrali; al Queensboro resta l'isola Roosevelt
export const CANALI = PONTI.flatMap(P => { const A = qui(...P.a), B = qui(...P.b), L = hypot(B[0] - A[0], B[1] - A[1]), s = f => A.map((v, i) => v + (B[i] - v) * f), m = 16 / L; return P.traliccio ? [[...s(0.02), ...s(0.27), 75], [...s(0.66), ...s(0.98), 75]] : [[...s(m), ...s(1 - m), 95]]; });
// Flotta bersaglio di Bikini: navi vuote ancorate attorno allo zero, disposte a cerchi irregolari
const caso1 = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const FLOTTA = Array.from({ length: 22 }, (_, i) => { const r = 430 + 2300 * (i / 21) ** 1.25 + 120 * caso1(i), a = i * 2.39996 + caso1(i + 40) * 0.5, v = 2.1 + (caso1(i + 80) - 0.5) * 0.5; return { x: Math.cos(a) * r, z: Math.sin(a) * r, v, s: [1, 0.62, 0.78, 0.55, 0.9][i % 5], r }; });
export function flotta(t, suolo) { return FLOTTA.map((n, i) => { const e = Math.max(0, t - n.r / 420), q = 3, y = suolo(n.x, n.z), px = (suolo(n.x + 40, n.z) - suolo(n.x - 40, n.z)) / 80, pz = (suolo(n.x, n.z + 40) - suolo(n.x, n.z - 40)) / 80, ro = e > 0 ? 0.5 * Math.min(1, 700 / n.r) * Math.exp(-e / 14) * Math.sin(e * 0.9) : 0, f = [Math.cos(n.v), 0, Math.sin(n.v)], lim = v => Math.max(-0.35, Math.min(0.35, v)); f[1] = lim(f[0] * px + f[2] * pz); const u = [-f[2] * ro - lim(px) * 0.5, 1, f[0] * ro - lim(pz) * 0.5]; return { k: 'nave', p: [n.x, y - 0.5 + 0.3 * Math.sin(t * 0.8 + i), n.z], f, u, scala: n.s }; }); }
export function monumenti(S, t, base, altezza, nello) {
  const L = []; for (const P of POSTI) { const r = hypot(...P.q), dt = t > 0 ? t - S.fronte.arrivo(hypot(r, S.z)) : 0, giu = r < S.case_ && dt > 0 ? 3.2 * dt * dt : 0; if (giu > P.cade) continue; const p = nello(P.q, (P.alto ? P.alto + altezza(...P.q) : -base) - giu), v = r ? P.q.map(x => x / r) : [0, 0], k = giu / 500; L.push({ k: P.k, p, f: [P.f[0] + v[0] * k * P.f[1], P.f[1], P.f[2] + v[1] * k * P.f[1]], u: P.f[1] ? P.u : [v[0] * k, 1, v[1] * k] }); } return L;
}
