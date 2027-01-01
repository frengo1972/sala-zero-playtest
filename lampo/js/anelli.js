// Raggi degli effetti di uno scoppio nucleare, dati potenza e quota. Solo calcolo, senza disegno: si prova con Node (verifiche/lampo_anelli.mjs).
// Terreno piano e sgombro, giornata limpida. Nella realtà colline, palazzi e tempo cambiano molto i raggi.
import { raggioPalla } from './eventi.js';
const { min, max, sqrt, cbrt, hypot, exp, PI, log10 } = Math, lim = (v, a = 0, b = 1) => max(a, min(b, v));
// Picco di sovrapressione a terra (psi) per 1 kt, x distanza e y quota in migliaia di piedi: formula analitica di Brode,
// che riproduce le curve quota-distanza di Glasstone e Dolan (1977, cap. 3), riflessione sul suolo compresa.
function brode(x, y) {
  const r = hypot(x, y), z = min(y / max(x, 1e-9), 1e6), F = (a, k, n) => { const q = z ** n; return q < 1e200 ? a * q / (1 + k * q) : a / k; };
  const a = 1.22 - 3.908 * z * z / (1 + 810.2 * z ** 5), b = 2.321 + F(6.195, 1.113, 18) - F(0.03831, 0.02415, 17) + 0.6692 / (1 + 4164 * z ** 8), c = 4.153 - F(1.149, 1.641, 18) - 1.1 / (1 + 2.771 * z ** 2.5);
  const d = -4.166 + 25.76 * z ** 1.75 / (1 + 1.382 * z ** 18) + 8.257 * z / (1 + 3.219 * z), e = 1 - F(0.004642, 0.003886, 18), f = 0.6096 + 2.879 * z ** 9.25 / (1 + 2.359 * z ** 14.5) - 17.15 * z * z / (1 + 71.66 * z ** 3), g = 1.83 + 5.361 * z * z / (1 + 0.3139 * z ** 6);
  const h = 8.808 * z ** 1.5 / (1 + 154.5 * z ** 3.5) - (0.2905 + 64.67 * z ** 5) / (1 + 441.5 * z ** 5) - 1.389 * z / (1 + 49.03 * z ** 5) + 1.094 * r * r / ((781.2 - 123.4 * r + 37.98 * r ** 1.5 + r * r) * (1 + 2 * y));
  return 10.47 / r ** a + b / r ** c + d * e / (1 + f * r ** g) + h;
}
export const psi = (d, kt, z) => { const w = cbrt(kt) * 304.8; return brode(max(d, 1) / w, max(z, 0) / w); };
// Il raggio più lontano a cui si arriva ancora alla soglia: la curva può risalire dove l'onda diretta e quella riflessa si uniscono.
export function raggioPsi(p, kt, z) { const w = cbrt(kt); let a = 0; for (let x = 12000; x > 4; x *= 0.97) if (psi(x * w, kt, z) >= p) { a = x; break; } if (!a) return 0; let b = a / 0.97; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; psi(m * w, kt, z) >= p ? a = m : b = m; } return a * w; }
// Sotto questa quota la palla di fuoco tocca il suolo: il terreno assorbe parte del calore e nasce la ricaduta radioattiva locale.
export const quotaContatto = kt => 55 * kt ** 0.4;
// Calore (cal/cm²) alla distanza in linea d'aria D. Frazione luminosa 35% in aria, 18% al suolo; trasparenza dell'aria limpida.
export const calore = (D, kt, z) => (0.18 + 0.17 * lim(z / quotaContatto(kt))) * kt * 1e12 / (4 * PI * (D * 100) ** 2) * exp(-D / 27000);
// Una luce più lenta scotta meno: la soglia sale con la potenza.
const sale = (kt, a, b) => a + (b - a) * lim(log10(max(kt, 0.1)) / 4.3, -0.1, 1.1);
export const SOGLIE = { terzo: kt => sale(kt, 6.8, 12.5), secondo: kt => sale(kt, 4, 8) };
const aTerra = (D, z) => D > z ? sqrt(D * D - z * z) : 0, cerca = f => { let a = 1, b = 1e6; if (!f(a)) return 0; for (let i = 0; i < 50; i++) { const m = sqrt(a * b); f(m) ? a = m : b = m; } return a; };
export const raggioCalore = (q, kt, z) => aTerra(cerca(D => calore(D, kt, z) >= q), z);
// Radiazione dei primi secondi: distanza in linea d'aria a cui si ricevono 5 gray, interpolata tra i valori pubblicati per 1 e 10 gray.
const LK = [-1, 0, 1.301, 3, 4.301], LD = [0.58, 0.92, 1.51, 2.47, 4.9].map(v => v * 1000);
export function raggioRadiazione(kt, z) { const x = log10(kt); let i = 0; while (i < 3 && x > LK[i + 1]) i++; return aTerra(LD[i] * (LD[i + 1] / LD[i]) ** ((x - LK[i]) / (LK[i + 1] - LK[i])), z); }
// Cratere di uno scoppio a contatto con terreno asciutto: raggio 18 m e profondità 9 m per 1 kt, poi W^0,3 (Glasstone, 6.09).
export const crateri = (kt, z) => z > 1 ? null : { r: 18.3 * kt ** 0.3, h: 9.1 * kt ** 0.3 };
export const quotaMassima = kt => min(10000, Math.round(750 * cbrt(kt) / 10) * 10);
export function quotaMigliore(kt, p = 5) { let m = [0, 0]; for (let h = 0; h <= 400; h += 5) { const z = h * cbrt(kt), r = raggioPsi(p, kt, z); if (r > m[1]) m = [z, r]; } return m[0]; }
export const EFFETTI = [
  { id: 'vetri', colore: '#5b6ee0', nome: 'Vetri in frantumi', nota: '1 psi (7 kPa): vetri rotti, tetti e infissi danneggiati', r: (k, z) => raggioPsi(1, k, z) },
  { id: 'secondo', colore: '#e39a00', tratto: '7 6', nome: 'Ustioni di secondo grado', nota: 'su pelle scoperta, con aria limpida', r: (k, z) => raggioCalore(SOGLIE.secondo(k), k, z) },
  { id: 'terzo', colore: '#e05a00', tratto: '7 6', nome: 'Ustioni di terzo grado', nota: 'su pelle scoperta; qui prendono fuoco anche carta e foglie secche', r: (k, z) => raggioCalore(SOGLIE.terzo(k), k, z) },
  { id: 'case', colore: '#c2185b', nome: 'Case distrutte', nota: '5 psi (34 kPa): crolla gran parte degli edifici comuni', r: (k, z) => raggioPsi(5, k, z) },
  { id: 'radiazione', colore: '#15803d', tratto: '2 7', nome: 'Radiazione diretta', nota: '5 gray nei primi secondi: senza cure spesso mortale', r: raggioRadiazione },
  { id: 'cemento', colore: '#7f0f1e', nome: 'Distruzione quasi totale', nota: '20 psi (138 kPa): cede anche il cemento armato', r: (k, z) => raggioPsi(20, k, z) },
  { id: 'palla', colore: '#ffb300', nome: 'Palla di fuoco', nota: 'estensione massima', r: k => raggioPalla(k) },
  { id: 'cratere', colore: '#3b3b3b', nome: 'Cratere', nota: 'in terreno asciutto', r: (k, z) => crateri(k, z)?.r || 0 },
];
export const anelli = (kt, z) => EFFETTI.map(e => ({ ...e, raggio: e.r(kt, z) }));
