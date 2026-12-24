// Lo scontro tra le due flotte sullo sfondo: grandi navi che si sparano, squadriglie che si inseguono. Non tocca il giocatore.
import { V, terna, rolla, inMondo, caso, segno, cl, sin, cos, TAU, PI } from './mat.js';
import { STAZ } from './modelli.js';
const VERDE = [0.4, 4.2, 0.8], ROSSO = [4.6, 0.6, 0.35], VEL = 620;
export class Battaglia {
  constructor(g) { Object.assign(this, { g, navi: [], sciami: [], colpi: [], t: 0 }); }
  nave(p, f, nemica, s) { this.navi.push({ p, b: rolla(terna(f), caso(-0.12, 0.12)), nemica, s, v: caso(3, 9), ric: caso(0.2, 2) }); for (let i = 0; i < 3; i++) this.sciami.push({ c: p, R: caso(70, 170) * s, a: caso(TAU), w: segno() * caso(0.35, 0.7), i: caso(-0.8, 0.8), h: caso(-60, 60), nemica: !nemica }); return this; }
  // Ai lati di un binario, a coppie contrapposte
  static lungo(g, per, da, a, n, su = null) { const B = new Battaglia(g); for (let i = 0; i < n; i++) { const q = per.a(da + (a - da) * (i + 0.5) / n); if (!su && V.lun(q.p) < STAZ.a + 900) continue; const l = i % 2 ? 1 : -1, y = su ? su + caso(0, 190) : caso(-190, 230), x = su ? caso(60, 380) : caso(330, 560), p = V.piu(V.piu(q.p, q.r, l * x), q.u, y); B.nave(p, V.piu(V.per(q.f, segno()), q.r, caso(-0.5, 0.5)), true, caso(0.9, 1.5)); B.nave(V.piu(V.piu(p, q.r, l * caso(260, 420)), q.u, caso(-90, 150)), V.piu(V.per(q.f, segno()), q.r, caso(-0.5, 0.5)), false, caso(1, 1.6)); } return B; }
  static attorno(g, n) { const B = new Battaglia(g); for (let i = 0; i < n; i++) { const a = 4.72 + ((i + caso(0.6)) / n - 0.5) * 1.5, l = caso(-0.45, 0.6), d = [cos(l) * cos(a), sin(l), cos(l) * sin(a)], p = V.per(d, STAZ.a + caso(620, 950)), t = V.norm(V.croce(d, [0, 1, 0])); B.nave(p, V.piu(t, V.caso(0.4)), true, caso(1, 1.6)); B.nave(V.piu(V.piu(p, d, caso(200, 340)), t, caso(-160, 160)), V.piu(V.per(t, -1), V.caso(0.4)), false, caso(1.1, 1.7)); } return B; }
  passo(dt) {
    this.t += dt; const { navi, g } = this, occhio = g.cam.pos; for (const n of navi) {
      n.p = V.piu(n.p, n.b.f, n.v * dt); if ((n.ric -= dt) > 0) continue; n.serie = (n.serie || 0) + 1; n.ric = n.serie % 5 ? 0.11 : caso(0.4, 1.7); if (V.dist(n.p, occhio) > 2600) continue;
      if (n.serie % 5 === 1) { n.meta = null; let m = 800; for (const q of navi) { const d = V.dist(q.p, n.p); if (q.nemica !== n.nemica && d < m) { m = d; n.meta = q; } } } if (!n.meta) continue;
      const a = inMondo(n.b, n.p, [caso(-9, 9), caso(-7, 9), caso(-55, 55)], n.s), z = inMondo(n.meta.b, n.meta.p, [caso(-10, 10), caso(-7, 8), caso(-60, 50)], n.meta.s), d = V.meno(z, a), L = V.lun(d); this.colpi.push({ a, d: V.per(d, 1 / L), L, s: 0, k: n.nemica ? VERDE : ROSSO });
    }
    this.colpi = this.colpi.filter(c => { c.s += VEL * dt; if (c.s < c.L) return true; const p = V.piu(c.a, c.d, c.L); if (V.dist(p, occhio) < 1500) { g.sc.p(2, p, [0, 0, 0], 0.4, 20, 30, [6, 3, 1.1]); if (caso() < 0.3) for (let i = 0; i < 4; i++) g.sc.p(0, V.piu(p, V.caso(6)), V.caso(9), caso(0.7, 1.4), 7, 20); } return false; });
    for (const s of this.sciami) s.a += s.w * dt;
  }
  posa(s, a) { return V.piu(s.c, [cos(a) * s.R, s.h + sin(a * 1.7) * 24 + sin(a) * s.R * s.i, sin(a) * s.R]); }
  disegna(sc) {
    const o = this.g.cam.pos; for (const n of this.navi) { if (V.dist(n.p, o) > 3600) continue; if (n.nemica) { sc.metti('incrA', n.b, n.p, n.s); sc.metti('incrB', n.b, n.p, n.s); } else sc.metti('fregata', n.b, n.p, n.s); for (const x of n.nemica ? [9, -9] : [22, -22]) { const z = n.nemica ? -102 : -69, p = inMondo(n.b, n.p, [x, 0, z], n.s); sc.scia(p, V.piu(p, n.b.f, -16), 4.5 * n.s, n.nemica ? [2.6, 0.5, 0.2] : [0.3, 1.3, 3]); } }
    for (const c of this.colpi) sc.scia(V.piu(c.a, c.d, c.s), V.piu(c.a, c.d, Math.max(0, c.s - 62)), 1.5, c.k);
    for (const s of this.sciami) { if (V.dist(s.c, o) > 1700) continue; const v = Math.sign(s.w), p = this.posa(s, s.a), f = V.meno(this.posa(s, s.a + 0.04 * v), p), q = this.posa(s, s.a - 0.32 * v), f2 = V.meno(this.posa(s, s.a - 0.28 * v), q), A = rolla(terna(f), v * 0.8), C = rolla(terna(f2), v * 0.8), caccia = b => (m, p) => { for (const x of '0SD') sc.metti('caccia' + x, b, p, 1.5); };
      // chi insegue spara a chi fugge
      s.nemica ? (sc.metti('nave', A, p, 1.4), caccia(C)(0, q)) : (caccia(A)(0, p), sc.metti('nave', C, q, 1.4)); const x = (this.t * 1.9 + s.R) % 1, d = V.meno(p, q); if (sin(this.t * 0.9 + s.R) > 0.1) sc.scia(V.piu(q, d, x), V.piu(q, d, Math.max(0, x - 0.18)), 0.45, s.nemica ? VERDE : ROSSO); }
  }
}
