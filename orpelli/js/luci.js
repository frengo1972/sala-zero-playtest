// Lucine: colori, giochi di luce e luce che arriva sulla chioma. Senza pagina, gira anche in Node.
import { BASE, CIMA } from './albero.js';
const lin = h => [16, 8, 0].map(s => { const c = (h >> s & 255) / 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); });
export { lin };
export const TINTE_LUCI = {
  caldo: { nome: 'Bianco caldo', c: [[1.2, .49, .135]] }, freddo: { nome: 'Bianco freddo', c: [[.62, .82, 1.15]] },
  multi: { nome: 'Multicolore', c: [[1.1, .03, .02], [.02, .75, .08], [.04, .12, 1.5], [1.05, .42, .02], [1, .04, .45]] },
  festa: { nome: 'Rosso e verde', c: [[1.15, .03, .02], [.02, .8, .08]] }, blu: { nome: 'Blu', c: [[.03, .12, 1.7]] },
  rosa: { nome: 'Rosa e viola', c: [[1.1, .05, .45], [.45, .06, 1.35]] }, iride: { nome: 'Arcobaleno', c: null },
};
export const BULBI = {
  mini: { nome: 'Micro LED', passo: .058, forza: 1, r: .0045 }, pigna: { nome: 'Bulbi anni ’60', passo: .15, forza: 2.4, r: .014 },
  sfera: { nome: 'Lampadine', passo: .13, forza: 2, r: .0165 }, candela: { nome: 'Candeline', passo: .24, forza: 1.7, r: .008 },
};
export const GIOCHI = {
  fisso: ['Fisse', () => 1], respiro: ['Respiro', (t, l) => .3 + .7 * (.5 + .5 * Math.sin(t * 1.5 + (l.g & 1) * Math.PI))],
  scintillio: ['Scintillio', (t, l) => { const u = (t * .55 + l.s * 7) % 1; return .34 + 1.25 * Math.max(0, 1 - Math.abs(u - .5) * 7); }],
  rincorsa: ['Rincorsa', (t, l) => { const u = ((l.i / 6 - t * 1.6) % 1 + 1) % 1; return u < .5 ? 1.15 : .05; }],
  onda: ['Onda', (t, l) => { const u = (((l.p[1] - BASE) / (CIMA - BASE) + l.a / 6.2832 - t * .42) % 1 + 1) % 1; return .08 + 1.3 * Math.pow(1 - Math.abs(u - .5) * 2, 2.2); }],
  lampeggio: ['Lampeggio', (t, l) => (Math.floor(t * 2.6) + l.g) % 2 ? 1.2 : .03], discoteca: ['Discoteca', (t, l) => { const b = Math.floor(t * 4.2), h = Math.sin((l.g * 17 + b * 7.3 + Math.floor(l.p[1] * 5) * 3.1)) * 43758.5; return h - Math.floor(h) > .5 ? 1.5 : .02; }],
};
const iride = u => [0, 1 / 3, 2 / 3].map((k, i) => { const x = Math.abs(((u + k) % 1 + 1) % 1 * 6 - 3) - 1; return Math.pow(Math.min(1, Math.max(0, x)), 1.6) * [1.1, .7, 1.4][i]; });
export function colore(l, t) { return l.c || iride(l.i / 26 + l.p[1] * .3 - t * .12); }
export const SETTORI = 6, FASCE = 3;

// La luce sulla chioma: un reticolo attorno all'albero, riempito da ogni lampadina con il proprio alone.
export class Volume {
  constructor(fine) { this.d = fine ? [52, 58, 52] : [38, 44, 38]; this.min = [-1.05, .02, -1.05]; this.dim = [2.1, 2.46, 2.1]; const n = this.d[0] * this.d[1] * this.d[2]; this.n = n; this.acc = new Float32Array(n * 3); this.dati = new Uint8Array(n * 4); this.pesi = []; this.usati = new Uint32Array(0); }
  prepara(luci) {
    const [X, Y, Z] = this.d, passo = this.dim.map((v, i) => v / this.d[i]), uso = new Uint8Array(this.n); this.dati.fill(0); this.acc.fill(0);
    this.pesi = luci.map(l => {
      const k = [], w = [], R = l.b === 'mini' ? .15 : .2, c = l.p.map((v, i) => (v - this.min[i]) / passo[i] - .5), a = c.map((v, i) => Math.max(0, Math.ceil(v - R / passo[i]))), b = c.map((v, i) => Math.min(this.d[i] - 1, Math.floor(v + R / passo[i])));
      for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) {
        const r = Math.hypot((x - c[0]) * passo[0], (y - c[1]) * passo[1], (z - c[2]) * passo[2]); if (r > R) continue;
        const q = 1 - r / R, p = .0011 / (r * r + .0011) * q * q * Math.exp(-r * 4); if (p < .0015) continue; const j = x + X * (y + Y * z); k.push(j); w.push(p); uso[j] = 1;
      }
      return { k: Uint32Array.from(k), w: Float32Array.from(w) };
    });
    const u = []; for (let i = 0; i < this.n; i++) if (uso[i]) u.push(i); this.usati = Uint32Array.from(u);
  }
  // rgb: tre valori per lampadina, già moltiplicati per l'intensità.
  riempi(rgb) {
    const { acc, dati, usati, pesi } = this;
    for (let i = 0; i < usati.length; i++) { const j = usati[i] * 3; acc[j] = acc[j + 1] = acc[j + 2] = 0; }
    for (let i = 0; i < pesi.length; i++) { const r = rgb[i * 4], g = rgb[i * 4 + 1], b = rgb[i * 4 + 2]; if (r + g + b < .004) continue; const { k, w } = pesi[i]; for (let n = 0; n < k.length; n++) { const j = k[n] * 3, p = w[n]; acc[j] += r * p; acc[j + 1] += g * p; acc[j + 2] += b * p; } }
    for (let i = 0; i < usati.length; i++) { const u = usati[i], j = u * 3, q = u * 4; for (let c = 0; c < 3; c++) { const v = Math.sqrt(acc[j + c] / 6) * 255; dati[q + c] = v > 255 ? 255 : v; } }
  }
}
// Diciotto lampade equivalenti: portano alla stanza la luce di centinaia di lampadine.
export function gruppi(luci, raggio) {
  const pos = new Float32Array(SETTORI * FASCE * 3), di = luci.map(l => Math.min(FASCE - 1, Math.max(0, Math.floor((l.p[1] - BASE) / (CIMA - BASE) * FASCE))) * SETTORI + (Math.round(l.a / 6.2832 * SETTORI) + SETTORI * 2) % SETTORI);
  for (let f = 0; f < FASCE; f++) for (let s = 0; s < SETTORI; s++) { const y = BASE + (CIMA - BASE) * (f + .4) / FASCE, a = s / SETTORI * 6.2832, r = raggio(a, y) * .95, k = (f * SETTORI + s) * 3; pos[k] = Math.cos(a) * r; pos[k + 1] = y; pos[k + 2] = Math.sin(a) * r; }
  return { pos, di };
}
