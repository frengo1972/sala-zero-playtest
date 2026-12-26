// Materiali come quattro quantità (argilla, neve, metallo, cangiante): nomi, forme con cui si aggiungono, che cosa c'è in un punto.
import { CIOTOLA, CY, PIANO, CELLA } from './materia.js';
// p: argilla, neve, metallo, cangiante. d: dose di attivatore. w: bianco. c: colori. v, g: schiocco e gesto del suono. forma: come arriva.
export const MATERIALI = {
  Lucido: { p: [0, 0, 0, 0], d: 1, w: 0.22, c: [['Rosa', 'Turchese', 'Giallo'], ['Viola', 'Rosa', 'Turchese'], ['Blu', 'Verde', 'Giallo'], ['Turchese', 'Viola', 'Rosa']], forma: 'colata', t: 'Elastico e lucido' },
  Cangiante: { p: [0, 0, 1, 1], d: 1, w: 1, c: [['Notte', 'Petrolio', 'Prugna'], ['Petrolio', 'Verde', 'Notte']], v: 'cangio', g: 'cangiante', forma: 'colata', t: 'Cambia colore con la luce' },
  Oro: { p: [0, 0, 1, 0], d: 0.3, w: 1, c: [['Oro', 'Oro', 'Rame'], ['Oro', 'Oro', 'Oro']], v: 'oro', g: 'oro', forma: 'colata', t: 'Quasi liquido, cola' },
  Burroso: { p: [0.5, 0, 0, 0], d: 1, w: 1, c: [['Pesca', 'Panna', 'Confetto'], ['Menta', 'Panna', 'Cielo'], ['Lilla', 'Confetto', 'Panna']], v: 'burro', g: 'burroso', forma: 'rotoli', t: 'Si spalma e resta fermo' },
  Nuvola: { p: [0, 0.5, 0, 0], d: 1, w: 1, c: [['Bianco', 'Confetto', 'Cielo'], ['Bianco', 'Lilla', 'Menta']], v: 'nube', g: 'nuvola', forma: 'palle', t: 'Soffice, si apre in fibre' },
  Neve: { p: [0, 1, 0, 0], d: 1, w: 1, c: [['Bianco', 'Bianco', 'Bianco'], ['Bianco', 'Cielo', 'Bianco']], v: 'neve', g: 'neve', forma: 'fiocchi', t: 'Si sgretola' },
  Argilla: { p: [1, 0, 0, 0], d: 1, w: 1, c: [['Rosso', 'Giallo', 'Blu'], ['Arancio', 'Viola', 'Verde']], v: 'creta', g: 'argilla', forma: 'palle', t: 'Tiene ogni impronta' },
  Argento: { p: [0.4, 0, 1, 0], d: 1, w: 1, c: [['Argento', 'Argento', 'Argento'], ['Argento', 'Argento', 'Lilla']], v: 'latta', g: 'argento', forma: 'rotoli', t: 'Pasta di metallo con glitter', brilli: 1 }
};
const sat = x => Math.min(1, Math.max(0, x));
// Quanto di ogni materiale c'è in una miscela. La somma è 1.
export function quote([a, n, m, c]) {
  const r = 1 - m, q = { Lucido: 0, Cangiante: m * c, Oro: m * (1 - c) * sat(1 - a / 0.4), Burroso: r * sat(1 - Math.abs(2 * a - 1)), Nuvola: r * sat(1 - Math.abs(2 * n - 1)), Neve: r * sat(2 * n - 1), Argilla: r * sat(2 * a - 1), Argento: m * (1 - c) * sat(a / 0.4) };
  let s = 0; for (const k in q) s += q[k]; if (s > 1) for (const k in q) q[k] /= s; else q.Lucido = 1 - s; return q;
}
export function prevale(q) { let k = 'Lucido', v = -1; for (const n in q) if (q[n] > v) { v = q[n]; k = n; } return k; }
export function aCaso(q) { let x = Math.random(); for (const k in q) { x -= q[k]; if (x <= 0) return k; } return 'Lucido'; }
// Che cosa c'è nella ciotola intera: quota di volume in cui prevale ogni materiale, e composizione media.
export function contenuto(scena) {
  const v = scena.vol, media = [0, 0, 0, 0], q = {}; let n = 0; if (!v || !scena.impasto) return { q, media, n };
  for (let i = 0; i < scena.dens.length; i += 13) { if (scena.dens[i] < 0x3800) continue; const o = i * 4, m = [0, 1, 2, 3].map(e => scena.impasto[o + e] / 255); n++; for (let e = 0; e < 4; e++) media[e] += m[e]; const k = prevale(quote(m)); q[k] = (q[k] || 0) + 1; }
  for (const k in q) q[k] /= n; return { q, media: media.map(x => x / Math.max(1, n)), n };
}
const pavimento = (x, z, piatto) => piatto ? PIANO.y : CY - Math.sqrt(Math.max(1e-6, CIOTOLA.R ** 2 - x * x - z * z));
// Pezzi: capsule {a, b, r, c, s}. c = colore, oppure -1 per la treccia dei tre colori; s = lunghezza già percorsa.
export function porzione(forma, x, y, z) {
  const l = [], g = Math.random() * 6.28, gira = (a, b) => [x + a * Math.cos(g) - b * Math.sin(g), z + a * Math.sin(g) + b * Math.cos(g)];
  if (forma === 'rotoli') for (let i = -1; i < 2; i++) { const [ax, az] = gira(-0.022, i * 0.0215), [bx, bz] = gira(0.022, i * 0.0215 + 0.004), h = y + 0.004 * (i & 1); l.push({ a: [ax, h, az], b: [bx, h, bz], r: 0.0097, c: -1, s: i * 0.02 }); }
  else if (forma === 'fiocchi') for (let i = 0; i < 14; i++) { const [px, pz] = gira(((i % 7) % 3 - 1) * 0.0205 + (i % 7 > 2 ? 0.0102 : 0), ((i % 7) / 3 | 0) * 0.0185 - 0.0185), p = [px, y - 0.0095 + (i / 7 | 0) * 0.0195, pz]; l.push({ a: p, b: p, r: 0.0092, c: i % 3, s: 0 }); }
  else for (let i = 0; i < 4; i++) { const [px, pz] = gira((i & 1 ? 1 : -1) * 0.0148, (i & 2 ? 1 : -1) * 0.0148), p = [px, y, pz]; l.push({ a: p, b: p, r: 0.0141, c: i % 3, s: 0 }); }
  return l;
}
// Ciotola appena preparata: un cumulo di corda arrotolata o di palline, non un disco piatto.
export function cumulo(come, piatto) {
  if (piatto === 3) { const l = [], L = CELLA.lato; for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) l.push({ a: [i * L, 0.0185, j * L - 0.0], b: [i * L, 0.0185, j * L], r: 0.0135, c: (i + 3 + (j + 2) * 2) % 3, s: 0, cubo: 1 }); return l; }
  if (piatto === 2) return [0, 1, 2, 3].map(i => ({ a: [-0.055, PIANO.y + 0.0135, i * 0.0242 - 0.0363], b: [0.055, PIANO.y + 0.0135, i * 0.0242 - 0.0363], r: 0.0117, c: come === 'treccia' ? -1 : i % 3, s: i * 0.03 }));
  const l = [], posa = (x, z, r, su) => [x, pavimento(x, z, piatto) + r + 0.0015 + su, z];
  if (come === 'palle') { const r = 0.0138; let c = 0; for (const [R, n, su, f] of [[0, 1, 0, 0], [0.0295, 6, 0, 0.3], [0.0535, piatto ? 0 : 7, 0, 0], [0.017, 3, 0.0235, 0.8], [0, 1, piatto ? 0.044 : 0.042, 0], [0.044, piatto ? 5 : 0, 0.012, 0.6]]) for (let i = 0; i < n; i++) { const a = f + i / n * 6.283, p = posa(R * Math.cos(a), R * Math.sin(a), r, su); l.push({ a: p, b: p, r, c: c++ % 3, s: 0 }); } return l; }
  const r = 0.0127, tratti = piatto ? [[0.047, 0.007, 2, 0], [0.032, 0.004, 1.3, 0.021], [0.010, 0, 0.7, 0.041]] : [[0.050, 0.006, 1.8, 0], [0.027, 0.004, 1, 0.021], [0.007, 0, 0.5, 0.039]]; let s = 0, a = Math.random() * 6.28;
  for (const [da, al, giri, su] of tratti) { const N = Math.ceil(giri * 22); let prima = null; for (let i = 0; i <= N; i++) { const q = da + (al - da) * i / N, p = posa(q * Math.cos(a), q * Math.sin(a), r, su); if (prima) { l.push({ a: prima, b: p, r, c: come === 'tratti' ? Math.floor(s / 0.055) % 3 : -1, s }); s += Math.hypot(p[0] - prima[0], p[1] - prima[1], p[2] - prima[2]); } prima = p; a += 6.283 / 22; } }
  return l;
}
// Riempie i pezzi di particelle su un reticolo, senza sovrapposizioni.
export function particelle(pezzi, P, dentro, fai) {
  const visti = new Set(), l = [];
  for (const q of pezzi) {
    const d = q.b.map((v, i) => v - q.a[i]), L2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, L = Math.sqrt(L2), min = q.a.map((v, i) => Math.ceil((Math.min(v, q.b[i]) - q.r) / P)), max = q.a.map((v, i) => Math.floor((Math.max(v, q.b[i]) + q.r) / P));
    const k = L > 0 ? d.map(v => v / L) : [1, 0, 0], u = Math.abs(k[1]) > 0.9 ? [1, 0, 0] : (h => [-k[2] / h, 0, k[0] / h])(Math.hypot(k[0], k[2])), w = [k[1] * u[2] - k[2] * u[1], k[2] * u[0] - k[0] * u[2], k[0] * u[1] - k[1] * u[0]];
    for (let i = min[0]; i <= max[0]; i++) for (let j = min[1]; j <= max[1]; j++) for (let m = min[2]; m <= max[2]; m++) {
      const x = i * P, y = j * P, z = m * P, e = [x - q.a[0], y - q.a[1], z - q.a[2]], t = L2 > 0 ? Math.min(1, Math.max(0, (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / L2)) : 0, f = e.map((v, n) => v - d[n] * t); if ((q.cubo ? Math.max(Math.abs(f[0]), Math.abs(f[2])) > 0.0088 : f[0] ** 2 + f[1] ** 2 + f[2] ** 2 > q.r * q.r) || !dentro(x, y, z)) continue;
      const chiave = (i + 200) * 1e6 + j * 1e3 + m + 200; if (visti.has(chiave)) continue; visti.add(chiave);
      const giro = Math.atan2(f[0] * w[0] + f[1] * w[1] + f[2] * w[2], f[0] * u[0] + f[2] * u[2]) / 6.2832 + (q.s + t * L) / 0.075 + 40;
      l.push(fai(x + (Math.random() - 0.5) * P * 0.4, y + (Math.random() - 0.5) * P * 0.4, z + (Math.random() - 0.5) * P * 0.4, q.c < 0 ? Math.floor(giro * 3) % 3 : q.c));
    }
  }
  return l;
}
