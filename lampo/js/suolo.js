// Cratere, onde e cupola di terra: la forma del suolo che dipende solo dalla distanza dal centro e dal tempo.
import { G, profilo, spessoreDetriti, Onde, cavita } from './fisica.js';
const { PI, min, max, sqrt, exp, abs } = Math, lim = (v, a = 0, b = 1) => max(a, min(b, v));
// Misure vere: Sedan 390 m × 98 m con 104 kt a 194 m di profondità; Castle Bravo circa 1,9 km × 76 m con 15 Mt in superficie.
export function cratere(kt, modo, fondale = 55) {
  if (modo === 'acqua') { const k = Math.cbrt(kt / 23), Dt = 560 * k; return { Dt, D: Dt, dT: 75 * k, prof: 75 * k, orlo: 18 * k, semplice: true, tempo: 3.4 * sqrt(k), assesta: 3, acqua: 1, mu: 0.55 }; }
  const k = modo === 'terra' ? kt / 104 : kt / 15000, D = (modo === 'terra' ? 390 : 1850) * k ** 0.31, prof = (modo === 'terra' ? 98 : 76) * k ** 0.31; return { Dt: D * 0.86, D, dT: prof * 1.1, prof, orlo: modo === 'terra' ? 15 * k ** 0.31 : 12 * k ** 0.31, semplice: true, tempo: modo === 'terra' ? 3.2 * k ** 0.15 : 3, assesta: 5, acqua: 0, mu: 0.41, cupola: modo === 'terra' ? 91 * k ** 0.31 : 0, ritardo: modo === 'terra' ? 3 : 0 };
}
export class Suolo {
  constructor(S, tab) { const c = S.cratere; Object.assign(this, { S, c, tab, fermo: false, vuoto: false }); this.R = c ? (c.acqua ? c.Dt * 13 : c.D / 2) : 1; this.max = c ? (c.acqua ? c.Dt * 13 : c.D * 5) : 1; if (c?.acqua) this.onde = new Onde(c, S.fondale); tab.d.fill(0); tab.manda(); }
  raggio(t) { const c = this.c; t -= c?.ritardo || 0; if (!c || t <= 0) return 0; if (c.acqua) return 1; const k = min(1, t / c.tempo) ** 0.4, u = lim((t - c.tempo) / c.assesta), s = u * u * (3 - 2 * u); return c.Dt / 2 * k * (1 - s) + c.D / 2 * s; }
  altezza(r) { const { tab, max: M, c } = this; if (!c || r >= M) return 0; const u = sqrt(r / M) * 511, i = min(510, u | 0), f = u - i; return tab.d[i * 4] * (1 - f) + tab.d[i * 4 + 4] * f; }
  aggiorna(t, det) {
    const { c, tab, S } = this; if (!c) return; const d = tab.d, t0 = t; if (t <= 0) { if (!this.vuoto) { d.fill(0); tab.manda(); this.vuoto = true; } return; } this.vuoto = false; t -= c.ritardo || 0;
    if (c.cupola && t < 0.5) { const h = c.cupola * lim(t0 / 3) ** 1.3, L = c.D * 0.62; for (let i = 0; i < 512; i++) { const r = (i / 511) ** 2 * this.max; d[i * 4] = h * exp(-((r / L) ** 2) * 1.6) * (1 - lim(t * 2)) * (1 + 0.1 * Math.sin(r * 0.11) * lim(t0 / 2)); d[i * 4 + 1] = 0; d[i * 4 + 2] = 0; d[i * 4 + 3] = 0; } tab.manda(); return; }
    if (c.acqua) { const o = this.onde, e = t - c.tempo, h = e > 0 ? o.calcola(e) : null, k = min(1, t / c.tempo) ** 0.42, Rk = c.Dt / 2 * k, pr = min(c.dT, S.fondale);
      for (let i = 0; i < 512; i++) { const r = (i / 511) ** 2 * this.max, x = r / Rk; let y; if (h) { const u = sqrt(min(r / o.Rmax, 1)) * (o.nr - 1), a = min(o.nr - 2, u | 0); y = h[a] + (h[a + 1] - h[a]) * (u - a); } else y = pr * k * cavita(x); d[i * 4] = y; }
      const bag = det?.bagnato, vita = exp(-max(e, 0) / (c.tempo * 22));
      for (let i = 0; i < 512; i++) { const r = (i / 511) ** 2 * this.max, x = r / Rk, a = max(0, i - 1), b = min(511, i + 1), dr = ((b / 511) ** 2 - (a / 511) ** 2) * this.max, pend = abs(d[b * 4] - d[a * 4]) / dr;
        const s = r / (c.Dt / 2), sch = e > 0 ? max(0.72 * exp(-max(0, s - 1.25) * 2.2), bag ? 1 - exp(-bag[i] * 1.6) : 0) * vita + lim((pend - 0.16) * 2.2) : 0.35 * (x < 1 ? 1 : 0) + exp(-(((x - 1.12) / 0.2) ** 2)) + lim((pend - 0.3) * 1.5) * 0.6; d[i * 4 + 1] = 0; d[i * 4 + 2] = 0; d[i * 4 + 3] = lim(sch); } }
    else { const caduta = lim((t - c.tempo) / (c.tempo * 2.5)), fr = 1 + 5 * lim((t - c.tempo * 0.6) / (c.tempo * 5)), T = 1650 * exp(-t / (c.tempo * 26));
      for (let i = 0; i < 512; i++) { const r = (i / 511) ** 2 * this.max, x = r / (c.D / 2); d[i * 4] = profilo(c, r, t); d[i * 4 + 1] = r > this.raggio(t0) * 0.97 && x < fr ? spessoreDetriti(c, r) * caduta : 0; d[i * 4 + 2] = T * exp(-((r / (this.raggio(t0) * 0.62)) ** 4)) * (c.ritardo ? 0.35 : 0.85); }
    }
    tab.manda();
  }
}
