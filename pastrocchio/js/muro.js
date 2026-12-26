// Muro: la manciata in mano, il lancio, lo schizzo. Qui i conti; dita e simulazione restano nel gioco.
import { PIANO, MURO } from './materia.js';
import { quote } from './miscela.js';
export const PALLA = { r: 0.0205, y: 0.106 };
const lim = (x, m) => Math.min(m, Math.max(-m, x));
// Forza da 0 a 1. Con uno strappo conta la velocità del dito (in lati dello schermo al secondo); da fermo quanto si è tenuto premuto.
export const forzaLancio = (velocita, tempo) => velocita > 0.25 ? Math.min(1, 0.18 + velocita / 3.4) : 0.35 + 0.5 * Math.min(1, tempo);
// Velocità che porta la palla da p al punto mirato, tenendo conto della caduta durante il volo.
export function lancio(p, mira, forza, quota = PIANO.y) {
  const V = 1.0 + 1.6 * forza, T = Math.max(0.012, (p.y - quota - PALLA.r * 0.8) / V), x = lim(mira.x, MURO.x - 0.014), z = Math.min(MURO.mensola - 0.022, Math.max(MURO.su + 0.014, mira.z));
  return { vx: lim((x - p.x) / T, 1.6), vy: -V, vz: lim((z - p.z) / T - 4.905 * T, 1.6), T, x, z };
}
// Schizzo secondo velocità e materiale: il lucido fa bracci e gocce, il burro si apre poco, la creta resta un grumo, la neve si sbriciola.
export function schizzo(forza, pasta, caso = Math.random) {
  const q = quote(pasta), molle = q.Lucido + q.Cangiante + q.Oro, neve = q.Neve + 0.4 * q.Nuvola, burro = q.Burroso + 0.6 * q.Nuvola + q.Argento, n = Math.round((5 + 6 * forza) * (0.4 + 0.6 * Math.min(1, molle + neve))), braccia = [], a0 = caso() * 6.283;
  for (let i = 0; i < n; i++) { const a = a0 + (i + (caso() - 0.5) * 0.75) / n * 6.283, w = 0.10 + 0.13 * caso(); braccia.push([Math.cos(a), Math.sin(a), Math.cos(w * 1.9), (0.5 + 1.5 * caso() ** 1.4) * (0.35 + 0.9 * forza) * (molle + 0.7 * neve + 0.25 * burro)]); }
  const spinta = (0.55 + 1.75 * forza) * (molle + 0.8 * neve + 0.55 * burro + 0.12 * q.Argilla), gocce = [], quante = Math.round((5 + 15 * forza ** 1.3) * (molle + 1.3 * neve + 0.12 * burro));
  for (let i = 0; i < quante; i++) { const b = braccia[i % Math.max(1, n)] || [1, 0], s = (caso() - 0.5) * 0.5, c = Math.cos(s), e = Math.sin(s), v = (0.35 + 0.75 * caso()) * (0.45 + 0.8 * forza); gocce.push({ x: (b[0] * c - b[1] * e), z: (b[0] * e + b[1] * c), v, da: 1.3 + 1.5 * caso() * (0.4 + forza), r: 0.0019 + 0.0024 * caso() ** 2 }); }
  // Getti: cinque-otto bracci che partono dalla macchia, si assottigliano e finiscono in una goccia.
  const getti = [], quanti = molle > 0.4 ? 5 + Math.round(3 * caso() * (0.4 + forza)) : 0, b0 = caso() * 6.283;
  for (let i = 0; i < quanti; i++) { const a = b0 + (i + (caso() - 0.5) * 0.7) / quanti * 6.283; getti.push({ x: Math.cos(a), z: Math.sin(a), da: 0.021, a: 0.031 + (0.010 + 0.030 * caso()) * (0.5 + 0.9 * forza), w: 0.0040 + 0.0022 * caso() }); }
  return { getti, braccia, forza: spinta, danno: 0.75 * Math.min(1, neve), gocce, q, molle };
}
// Lastra di partenza del controluce: una fascia in alto e sette colate di lunghezza diversa, con la goccia in fondo.
export function lastra(caso = Math.random) {
  const l = [], y = PIANO.y + 0.0048, z0 = -0.071; let s = 0;
  for (let i = 0; i < 6; i++) { const w = 0.058 + 0.012 * caso(), z = z0 + i * 0.0082, d = 0.004 * (caso() - 0.5); l.push({ a: [-w, y, z + d], b: [w, y, z - d], r: 0.0053, c: -1, s: s += 0.02 }); }
  for (let i = 0; i < 7; i++) { const x = -0.056 + i * 0.0187 + 0.004 * (caso() - 0.5), L = [0.034, 0.066, 0.022, 0.078, 0.043, 0.060, 0.028][i] + 0.012 * caso(), z = z0 + 0.041, r = 0.0052 + 0.0012 * caso(); l.push({ a: [x, y, z], b: [x, y, z + 0.012], r: 0.0070, c: -1, s: i * 0.011 }, { a: [x, y, z], b: [x, y, z + L], r, c: -1, s: i * 0.011 }, { a: [x, y + 0.0014, z + L], b: [x, y + 0.0014, z + L + 0.002], r: r + 0.0020, c: -1, s: i * 0.011 }); }
  return l;
}
// Per guardarci attraverso: un velo largo e irregolare che copre il centro, più sottile in mezzo.
export function telo(caso = Math.random) {
  const l = [], N = 13; let s = 0; const f = caso() * 6; for (let i = 0; i < N; i++) { const z = -0.066 + i * 0.0092, q = 1 - (i / (N - 1) * 2 - 1) ** 2, w = 0.040 + 0.022 * Math.sqrt(q) + 0.007 * Math.sin(i * 1.3 + f); for (let k = 0; k < 6; k++) { const x0 = -w + k * w / 3, c = 1 - Math.hypot((k - 2.5) / 3.2, (i - 6) / 7.5), r = 0.0062 - 0.0014 * Math.max(0, c); l.push({ a: [x0, PIANO.y + r * 0.7, z], b: [x0 + w / 3, PIANO.y + r * 0.7, z + 0.002 * Math.sin(k + i)], r, c: -1, s: s += 0.013 }); } }
  return l;
}
// Copia della massa che si lascia nel contenitore: le manciate escono da qui, con i suoi colori e le sue venature.
export function campione(scena, dose) {
  const v = scena.vol, pieni = []; if (!v || !scena.colori) return null;
  for (let i = 0; i < scena.dens.length; i += 7) if (scena.dens[i] >= 0x3a00) pieni.push(i); if (pieni.length < 12) return null;
  return { vx: v.vx, vy: v.vy, vz: v.vz, dens: scena.dens.slice(), col: scena.colori.slice(), pasta: scena.impasto.slice(), pieni, dose };
}
export function manciata(c, passo, caso = Math.random) {
  const s = c.pieni[caso() * c.pieni.length | 0], X = s % c.vx, Y = (s / c.vx | 0) % c.vy, Z = s / (c.vx * c.vy) | 0; let ultimo = s;
  return (x, y, z, ox = 0, oy = 0, oz = 0) => { const i = X + Math.round((x - ox) / passo), j = Y + Math.round((y - oy) / passo), k = Z + Math.round((z - oz) / passo), o = (k * c.vy + j) * c.vx + i; if (i >= 0 && j >= 0 && k >= 0 && i < c.vx && j < c.vy && k < c.vz && c.dens[o] >= 0x3600) ultimo = o; return { chim: c.dose, col: [...c.col.subarray(ultimo * 4, ultimo * 4 + 4)].map(q => q / 255), pasta: [...c.pasta.subarray(ultimo * 4, ultimo * 4 + 4)].map(q => q / 255) }; };
}
