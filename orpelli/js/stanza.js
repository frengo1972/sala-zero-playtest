// Il salotto: pavimento, finestra sulla neve, camino, divano, libreria. Il campo g del materiale sceglie la superficie.
import * as T from './vendor/three.module.js';
import { Pezzi, sfera, cil, scatola, toro, tornio, tubo } from './pezzi.js';
import { caso } from './albero.js';
export function stanza() {
  const P = new Pezzi(), r = caso(7), pi = Math.PI, W = 3.9, H = 2.8, piano = (w, h) => new T.PlaneGeometry(w, h), box = (w, h, d, x, y, z, o) => P.metti(scatola(w, h, d), { x, y, z, ...o });
  const muro = { c: 0xa39a8a, r: .9, g: 2 }, bianco = { c: 0xd8d2c6, r: .45 }, legno = { c: 0x5b361c, r: .4, g: 7 }, scuro = { c: 0x33200f, r: .4, g: 7 }, stoffa = { r: 1, g: 6 };
  P.metti(piano(2 * W, 2 * W), { rx: -pi / 2, g: 1, r: .25 }).metti(piano(3.5, 2.6), { rx: -pi / 2, y: .006, g: 3, r: 1 }).metti(piano(2 * W, 2 * W), { rx: pi / 2, y: H, c: 0xe4dccf, r: .95 });
  // pareti; quella nord ha il vano della finestra
  P.metti(piano(2 * W, H), { ...muro, z: W, y: H / 2, ry: pi }).metti(piano(2 * W, H), { ...muro, x: W, y: H / 2, ry: -pi / 2 }).metti(piano(2 * W, H), { ...muro, x: -W, y: H / 2, ry: pi / 2 });
  P.metti(piano(2 * W, .8), { ...muro, z: -W, y: .4 }).metti(piano(2 * W, H - 2.4), { ...muro, z: -W, y: (H + 2.4) / 2 }); for (const s of [-1, 1]) P.metti(piano(W - 1.1, 1.6), { ...muro, z: -W, y: 1.6, x: s * (W + 1.1) / 2 });
  P.metti(piano(2.2, 1.6), { g: 4, z: -W - .08, y: 1.6 });
  box(2.4, .09, .1, 0, .79, -W + .01, bianco); box(2.4, .1, .08, 0, 2.42, -W + .01, bianco); for (const s of [-1, 1]) box(.09, 1.7, .08, s * 1.12, 1.6, -W + .01, bianco); for (const x of [-.36, .36]) box(.035, 1.6, .035, x, 1.6, -W - .02, bianco); box(2.2, .035, .035, 0, 1.95, -W - .02, bianco);
  for (const s of [-1, 1]) { box(.022, .13, 2 * W, s * (W - .011), .065, 0, bianco); box(2 * W, .13, .022, 0, .065, s * (W - .011), bianco); box(.09, .1, 2 * W, s * (W - .045), H - .05, 0, bianco); box(2 * W, .1, .09, 0, H - .05, s * (W - .045), bianco); }
  // tende
  for (const s of [-1, 1]) { const g = new T.PlaneGeometry(.62, 2.5, 60, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 62) * .045 + Math.sin(a.getX(i) * 23) * .02); g.computeVertexNormals(); P.metti(g, { ...stoffa, c: 0x4c2226, x: s * 1.42, y: 1.27, z: -W + .14 }); } P.metti(cil(.016, .016, 3.7, 10), { c: 0xb08a3c, r: .3, x: 0, y: 2.55, z: -W + .14, rz: pi / 2 });
  // camino a ovest
  const X = -W; box(.42, 1.12, .34, X + .21, .56, -.68, bianco); box(.42, 1.12, .34, X + .21, .56, .68, bianco); box(.42, .32, 1.04, X + .21, .96, 0, bianco); box(.56, .07, 1.9, X + .26, 1.155, 0, bianco); box(.5, .05, 1.8, X + .24, 1.1, 0, bianco); box(.3, H - 1.19, 1.5, X + .15, (H + 1.19) / 2, 0, muro);
  box(.02, .8, 1.02, X + .02, .4, 0, { g: 10, r: .9 }); for (const s of [-1, 1]) box(.38, .8, .02, X + .2, .4, s * .5, { g: 10, r: .9 }); box(.7, .03, 1.9, X + .36, .015, 0, { c: 0x2b2a2c, r: .3 });
  for (let i = 0; i < 4; i++) P.metti(cil(.045, .05, .62, 10), { c: i > 1 ? 0x5a2008 : 0x1a0d06, r: 1, g: 7, x: X + .16 + i % 2 * .1, y: .07 + (i >> 1) * .08, z: (i - 1.5) * .03, rx: pi / 2 + (i - 1.5) * .12 });
  for (let i = 0; i < 2; i++) P.metti(piano(.86, .72), { g: 5, x: X + .2 + i * .07, y: .43, z: 0, ry: pi / 2 });
  P.metti(new T.CircleGeometry(.36, 48), { c: 0x8a8f98, r: .05, x: X + .32, y: 1.85, ry: pi / 2 }).metti(toro(.375, .028, 56, 10), { c: 0xb98a3a, r: .3, x: X + .32, y: 1.85, ry: pi / 2 });
  for (const [z, h] of [[-.78, .2], [-.66, .13], [.62, .16], [.74, .24], [.86, .12]]) { P.metti(cil(.024, .024, h, 14), { c: 0xf1e5cc, r: .6, x: X + .28, y: 1.19 + h / 2, z }).metti(sfera(.011, 8, 8), { c: 0xffffff, e: -34, x: X + .28, y: 1.215 + h, z, s: [.8, 2, .8] }); }
  for (let i = 0; i < 46; i++) P.metti(sfera(.05, 6, 4), { c: [0x17361a, 0x224a22, 0x102a14][i % 3], r: .9, x: X + .47 + r() * .05, y: 1.15 + Math.sin(i * 1.7) * .025, z: -.92 + i * .041, s: [.7, .5, 1.3], rx: r() * 3 });
  for (const [z, c] of [[-.45, 0xa31019], [0, 0x1d5a30], [.45, 0xa31019]]) { box(.03, .26, .12, X + .56, .95, z, { ...stoffa, c }); P.metti(sfera(.075, 12, 8), { ...stoffa, c, x: X + .56, y: .82, z: z + .05, s: [.35, .75, 1.35] }); box(.036, .07, .135, X + .56, 1.07, z, { ...stoffa, c: 0xf2ede4 }); }
  // divano a est e quadri
  const S = W - .52, tela = { ...stoffa, c: 0x59636b }; box(.9, .28, 2.15, S, .27, 0, tela); box(.24, .56, 2.15, W - .16, .62, 0, tela); for (const s of [-1, 1]) { box(.9, .42, .22, S, .38, s * 1.08, tela); P.metti(cil(.11, .11, .9, 16), { ...tela, x: S, y: .59, z: s * 1.08, rz: pi / 2 }); P.metti(sfera(.36, 18, 12), { ...tela, x: S - .06, y: .47, z: s * .48, s: [1.1, .28, 1.28] }).metti(sfera(.34, 18, 12), { ...tela, x: W - .36, y: .72, z: s * .48, s: [.45, .75, 1.3] }); P.metti(sfera(.2, 14, 10), { ...stoffa, c: s > 0 ? 0xa3232a : 0xd6c39a, x: W - .55, y: .7, z: s * .74, s: [.5, 1, 1.05], rz: .3 }); }
  P.metti(sfera(.3, 14, 8), { ...stoffa, c: 0xb8a88a, x: S - .25, y: .5, z: -.1, s: [1, .2, 1.5] });
  for (const [z, y, w, h, c] of [[-.75, 1.72, .5, .66, 0x7e8f86], [0, 1.78, .62, .82, 0xa86a3c], [.75, 1.72, .5, .66, 0x51607a]]) { box(.03, h, w, W - .02, y, z, scuro); box(.034, h - .06, w - .06, W - .021, y, z, { c: 0xe8e2d4, r: .7 }); P.metti(piano(w - .2, h - .22), { g: 9, c, r: .5, x: W - .04, y, z, ry: -pi / 2 }); }
  // libreria e porta a sud
  const Z = W - .19; for (let i = 0; i < 6; i++) box(1.7, .03, .34, -1.5, .1 + i * .42, Z, legno); for (const x of [-2.35, -1.5, -.65]) box(.032, 2.13, .34, x, 1.15, Z, legno); box(1.7, 2.1, .02, -1.5, 1.15, W - .015, scuro);
  const DORSI = [0x6d1c1c, 0x1e3a4c, 0x2f4a2c, 0xc9b48a, 0x4a2f1c, 0x8a6a2c, 0xd8d2c4, 0x23222a, 0x8a3a1c, 0x506a78];
  for (let i = 0; i < 5; i++) for (const x0 of [-2.32, -1.47]) { let x = x0; const fine = x0 + .79 - (r() < .4 ? .22 : 0); while (x < fine - .05) { const w = .018 + r() * .032, h = .2 + r() * .13, d = .17 + r() * .06; box(w, h, d, x + w / 2, .117 + i * .42 + h / 2, Z - .17 + d / 2 + .02 + r() * .015, { c: DORSI[r() * DORSI.length | 0], r: .6, g: 8 }); x += w + .0015; } if (fine < x0 + .75) P.metti(sfera(.06, 12, 9), { c: DORSI[r() * 10 | 0], r: .3, x: x0 + .7, y: .177 + i * .42, z: Z - .04 }); }
  box(.98, 2.12, .05, 1.35, 1.06, W - .02, bianco); for (const [y, h] of [[.55, .7], [1.5, .95]]) for (const x of [1.13, 1.57]) { box(.34, h, .02, x, y, W - .055, { c: 0xd8d0c0, r: .4 }); box(.28, h - .06, .02, x, y, W - .062, bianco); } for (const s of [-1, 1]) box(.1, 2.24, .09, 1.35 + s * .54, 1.12, W - .04, bianco); box(1.2, .12, .1, 1.35, 2.26, W - .04, bianco); P.metti(sfera(.03, 12, 9), { c: 0xc9a04a, r: .2, x: .95, y: 1.02, z: W - .1 });
  // lampada a stelo, poltrona, tavolino con candele
  P.metti(cil(.15, .16, .03, 28), { c: 0x2a2016, r: .3, x: -2.95, y: .015, z: 2.75 }).metti(cil(.012, .012, 1.5, 10), { c: 0xb08a3c, r: .3, x: -2.95, y: .77, z: 2.75 }).metti(cil(.15, .24, .3, 32, true), { c: 0xffd9a0, r: .9, m: 1, e: 3.2, x: -2.95, y: 1.62, z: 2.75 });
  const pol = { ...stoffa, c: 0x7a5a34 }, px = 3, pz = 2.9; P.metti(sfera(.42, 20, 12), { ...pol, x: px, y: .38, z: pz, s: [1, .42, 1] }).metti(sfera(.45, 20, 14), { ...pol, x: px + .22, y: .72, z: pz + .22, s: [.75, 1, .75] }); for (const [a, b] of [[-.32, .3], [.3, -.32]]) P.metti(sfera(.2, 14, 10), { ...pol, x: px + a, y: .55, z: pz + b, s: [.8, .6, .8] }); for (const [a, b] of [[-.25, -.25], [.25, -.25], [-.25, .25]]) P.metti(cil(.018, .014, .24, 8), { ...scuro, x: px + a, y: .12, z: pz + b });
  const tx = 3.1, tz = -2.95; P.metti(cil(.3, .3, .025, 36), { ...legno, x: tx, y: .58, z: tz }).metti(cil(.02, .03, .56, 10), { ...scuro, x: tx, y: .3, z: tz }).metti(cil(.17, .19, .025, 26), { ...scuro, x: tx, y: .015, z: tz }); for (const [a, b, h] of [[0, 0, .18], [.09, .05, .11], [-.07, .08, .14]]) P.metti(cil(.03, .03, h, 16), { c: 0xb0141c, r: .5, x: tx + a, y: .592 + h / 2, z: tz + b }).metti(sfera(.012, 8, 8), { e: -34, x: tx + a, y: .62 + h, z: tz + b, s: [.8, 2, .8] });
  // lampadario di vetro opalino
  P.metti(cil(.006, .006, .3, 6), { c: 0x9a7a3a, r: .3, x: 1.5, y: H - .15, z: 1.9 }).metti(sfera(.15, 24, 16), { c: 0xffe2b8, r: .4, e: 5, x: 1.5, y: H - .42, z: 1.9 });
  return P;
}
