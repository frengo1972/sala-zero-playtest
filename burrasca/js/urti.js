// Urti tra lo scafo e ciò che galleggia. Lo scafo è il suo contorno alla quota del contatto,
// zattera, naufrago e boa sono dischi sovrapposti. L'impulso conserva quantità di moto e momento.
import { SCAFO } from './modelli.js';
const croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const N = 28, PARABORDO = 0.17, ATTRITO = 0.35;
// dischi: [quota, raggio]; massa con l'acqua trascinata (kg); resistenza: ½ρCdA (kg/m)
export const CORPI = {
  zattera: { dischi: [[-0.1, 1.66], [0.05, 1.70], [0.44, 1.69], [0.64, 1.56], [0.95, 1.42], [1.2, 1.28], [1.45, 1.10]], massa: 950, resistenza: 620 },
  naufrago: { dischi: [[0, 0.52], [0.45, 0.32]], massa: 150, resistenza: 250 },
  boa: { dischi: [[0, 1.17], [0.9, 0.78], [2.1, 0.5]], massa: 1900, resistenza: 700 }
};
// Mezza larghezza dello scafo alla quota y (coordinate della barca), 0 sotto la chiglia
function mezza(s, y) {
  const k = SCAFO.chiglia(s), sp = Math.max(SCAFO.spigolo(s), k + 0.02), b = SCAFO.largo(s), h = SCAFO.bordo(s);
  if (y < k) return 0; if (y < sp) return b * 0.9 * (y - k) / (sp - k); return b * (0.9 + 0.1 * Math.min(1, (y - sp) / (h - sp)));
}
const SPESSORE = 0.2; // il contatto guarda anche poco più su: a prua lo spigolo sporge sopra la carena
// Distanza con segno dal contorno: { d, n: normale uscente, c: punto più vicino } nel piano della barca
export function contorno(x, y, z) {
  const lato = z < 0 ? -1 : 1, pz = Math.abs(z), P = [], fine = y > -0.92 ? Math.min(1, 0.68 + 0.32 * ((y + SPESSORE + 0.92) / 2.5) ** (1 / 2.3)) : 0; if (!fine) return null;
  // Poppa: idrogetti e piattaforma sporgono dallo specchio
  if (y > -0.7 && y < 0.7) P.push([-8.15, 0], [-8.15, 1.8], [-7.5, 1.8]);
  for (let i = 0; i <= N; i++) { const s = i / N * fine, w = Math.max(mezza(s, y), mezza(s, y + SPESSORE)); if (w <= 0) continue; const X = SCAFO.x(s) + SCAFO.slancio(s, Math.min(y, SCAFO.bordo(s))); if (!P.length) P.push([X, 0]); P.push([X, w + PARABORDO]); }
  if (P.length < 3) return null;
  // Il dritto di prua è smussato e sporge di più verso l'alto
  const k = Math.min(1, Math.max(0, (y + 0.6) / 1.2)), punta = P[P.length - 1][0]; P[P.length - 1][1] = Math.max(P[P.length - 1][1], 1.0 * k); P.push([punta + 0.3 * k, 0.8 * k], [punta + 0.15 + 0.5 * k, 0]);
  let m = Infinity, c = null, bordo = null, dentro = false;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], ex = P[i][0] - ax, ez = P[i][1] - az, l = ex * ex + ez * ez; if (l < 1e-9) continue;
    const f = Math.min(1, Math.max(0, ((x - ax) * ex + (pz - az) * ez) / l)), qx = ax + ex * f, qz = az + ez * f, d = (x - qx) ** 2 + (pz - qz) ** 2;
    if (d < m) { m = d; c = [qx, qz]; const r = Math.sqrt(l); bordo = [-ez / r, ex / r]; }
    if (ex > 0 && x >= ax && x < P[i][0] && pz < az + ez * (x - ax) / ex) dentro = true;
  }
  m = Math.sqrt(m); const n = m < 1e-3 ? bordo : [(x - c[0]) / m * (dentro ? -1 : 1), (pz - c[1]) / m * (dentro ? -1 : 1)];
  return { d: dentro ? -m : m, n: [n[0], n[1] * lato], c: [c[0], c[1] * lato] };
}
// Compenetrazione più profonda tra barca e galleggiante, oppure null
export function contatto(b, g) {
  const M = g.matrice(); let peggio = null;
  if (Math.hypot(g.p[0] - b.p[0], g.p[2] - b.p[2]) > 11) return null;
  for (const [h, r] of CORPI[g.tipo].dischi) {
    const w = [M[12] + M[4] * h - b.p[0], M[13] + M[5] * h - b.p[1], M[14] + M[6] * h - b.p[2]], l = b.verso(w).map((v, i) => v + b.cg[i]); if (l[1] > 4) continue;
    const q = contorno(l[0], l[1], l[2]); if (!q || q.d >= r) continue;
    const e = b.ruota([q.n[0], 0, q.n[1]]), k = Math.hypot(e[0], e[2]); if (k < 0.2) continue;
    const fondo = (r - q.d) / k; if (!peggio || fondo > peggio.fondo) peggio = { fondo, n: [e[0] / k, 0, e[2] / k], p: b.punto([q.c[0], l[1], q.c[1]]), r };
  }
  return peggio;
}
// Risolve l'urto e restituisce { v: velocità di avvicinamento, p } oppure null
export function urta(b, g) {
  const primo = contatto(b, g); if (!primo) return null;
  const { n, p, r } = primo, C = CORPI[g.tipo], a = [p[0] - b.p[0], p[1] - b.p[1], p[2] - b.p[2]], vb = croce(b.w, a), rel = [0, 1, 2].map(i => b.v[i] + vb[i] - (i === 1 ? b.v[1] + vb[1] : g.v[i])), vn = punto(rel, n);
  const inverso = d => { const T = b.verso(croce(a, d)); return punto(croce(b.ruota([T[0] / b.I[0], T[1] / b.I[1], T[2] / b.I[2]]), a), d) + 1 / (b.massa * 1.12) + 1 / C.massa; };
  const spingi = (d, J) => { const T = b.verso(croce(a, d)), w = b.ruota([T[0] / b.I[0], T[1] / b.I[1], T[2] / b.I[2]]); for (let i = 0; i < 3; i++) { b.v[i] -= d[i] * J / (b.massa * 1.12); b.w[i] -= w[i] * J; } g.u[0] += d[0] * J / C.massa; g.u[1] += d[2] * J / C.massa; g.v[0] += d[0] * J / C.massa; g.v[2] += d[2] * J / C.massa; };
  if (vn > 0) {
    const J = (1 + (vn > 0.8 ? 0.2 : 0)) * vn / inverso(n), s = [rel[0] - n[0] * vn, 0, rel[2] - n[2] * vn], vt = Math.hypot(s[0], s[2]); spingi(n, J);
    if (vt > 0.05) { const e = [s[0] / vt, 0, s[2] / vt], Jt = Math.min(ATTRITO * J, vt / (inverso(e) + 2 / C.massa)); spingi(e, Jt); g.giro += (n[0] * e[2] - n[2] * e[0]) * -Jt * r / (0.5 * C.massa * r * r); }
    const k = Math.min(0.22, vn * 0.05); g.n = [g.n[0] + n[0] * k, g.n[1], g.n[2] + n[2] * k];
  }
  // Lo scafo pesa decine di volte di più: è il galleggiante a farsi da parte
  for (let i = 0, q = primo; q && i < 6; i++, q = contatto(b, g)) g.sposta(q.n[0] * (q.fondo + 0.005), q.n[2] * (q.fondo + 0.005));
  return { v: Math.max(0, vn), p };
}
