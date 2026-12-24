// Auto senza passeggeri, guidate da remoto lungo l'impalcato. Finché la strada regge seguono la corsia;
// se il tratto sotto di loro si muove diventano corpi rigidi come tutto il resto.
import { AUTO, SPENTO } from './fisica.js';

export class Traffico {
  constructor(m, corsie, quante, seme = 7) {
    this.m = m; this.auto = []; let r = seme; const caso = () => (r = (r * 16807) % 2147483647) / 2147483647; if (!corsie.length) return;
    this.corsie = corsie.map(c => { const x = c.blocchi.map(i => m.x0[i * 3]), h = c.blocchi.map(i => m.half0[i * 3]), da = x[0] - c.verso * h[0], a = x.at(-1) + c.verso * h.at(-1); return { ...c, da, lung: Math.abs(a - da), xs: x, hs: h, coda: [], vel: 15 + caso() * 6 }; });
    const tot = this.corsie.reduce((s, c) => s + c.lung, 0);
    for (const c of this.corsie) { const n = Math.max(1, Math.round(quante * c.lung / tot)); for (let k = 0; k < n; k++) { const tipo = caso() < .16 ? 1 : caso() < .3 ? 2 : 0, h = [[2.2, .72, .9], [4.6, 1.6, 1.22], [2.4, .95, .98]][tipo], i = m.aggiungi({ c: [0, -500, 0], h, mat: 'acciaio', massa: [1400, 11000, 2100][tipo], fl: AUTO }); if (i < 0) return; m.fl[i] |= SPENTO; m.mu[i] = .55; const a = { i, c, s: (k + .15 + caso() * .6) / n * c.lung, v: c.vel, tipo, h, libera: false }; c.coda.push(a); this.auto.push(a); } }
    this.passo(1e-3);
  }
  indice(c, x) { let k = Math.min(c.xs.length - 1, Math.max(0, Math.floor(Math.abs(x - c.da) / c.lung * c.xs.length))); while (k > 0 && c.verso * (x - c.xs[k]) < -c.hs[k]) k--; while (k < c.xs.length - 1 && c.verso * (x - c.xs[k]) > c.hs[k]) k++; return k; }
  guasto(b) { const { m } = this, a = b * 3; return m.fl[b] & SPENTO || Math.abs(m.x[a + 1] - m.x0[a + 1]) > .8 || Math.abs(m.x[a] - m.x0[a]) > .8 || Math.abs(m.x[a + 2] - m.x0[a + 2]) > 1.5 || Math.abs(m.q[b * 4]) + Math.abs(m.q[b * 4 + 2]) > .06; }
  passo(dt) {
    const { m } = this;
    for (const a of this.auto) {
      if (a.libera) continue; const { c } = a, x = c.da + c.verso * a.s, k = this.indice(c, x), b = c.blocchi[k];
      if (this.guasto(b)) { this.libera(a, b); continue; }
      let spazio = 1e9; for (let j = k + 1; j < Math.min(c.blocchi.length, k + 9); j++) if (this.guasto(c.blocchi[j])) { spazio = Math.abs(c.xs[j] - x) - c.hs[j] - 9; break; }
      for (const o of c.coda) if (o !== a) { let d = o.s - a.s; if (d < 0 && !o.libera) d += c.lung; if (d > 0) spazio = Math.min(spazio, d - a.h[0] - o.h[0] - 3); }
      const vm = spazio < 0 ? 0 : Math.min(c.vel, Math.sqrt(2 * 5 * Math.max(0, spazio))); a.v += Math.max(-9 * dt, Math.min(2.5 * dt, vm - a.v)); if (a.v < 0) a.v = 0; a.s += a.v * dt; if (a.s > c.lung) a.s -= c.lung;
      this.posa(a, b, c.da + c.verso * a.s);
    }
  }
  posa(a, b, x) { // sulla strada, con l'inclinazione del tratto; nz porta il muso nel verso di marcia
    const { m } = this, { c, i } = a, Q = m.qb, o = b * 4, q0 = m.q.subarray(o, o + 4), dx = x - m.x0[b * 3], cs = 1 - 2 * (Q[o + 1] ** 2 + Q[o + 2] ** 2), sn = 2 * Q[o] * Q[o + 1] + 2 * Q[o + 2] * Q[o + 3], alt = c.y + a.h[1] + (a.tipo === 1 ? .1 : .05), P = m.punto(b, dx - sn * alt, dx * sn / (cs || 1) + alt * cs, c.z), e = Math.atan2(sn, cs) / 2;
    const g = c.verso > 0 ? [0, 0, Math.sin(e), Math.cos(e)] : [Math.sin(e), Math.cos(e), 0, 0]; const [ax, ay, az, aw] = q0, [bx, by, bz, bw] = g; m.x.set(P, i * 3);
    m.q.set([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], i * 4);
  }
  libera(a, b) { const { m } = this, { i, c } = a, v = m.v.subarray(b * 3, b * 3 + 3), q = [...m.q.subarray(i * 4, i * 4 + 4)], p = [...m.x.subarray(i * 3, i * 3 + 3)]; a.libera = true; m.fl[i] &= ~SPENTO; m.metti(i, { c: p, h: a.h, mat: 'acciaio', massa: m.mass[i], fl: AUTO, libero: true }); m.q.set(q, i * 4); m.v.set([v[0] + c.verso * a.v, v[1], v[2]], i * 3); m.mu[i] = .55; }
}
