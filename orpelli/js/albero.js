// L'abete: rami, rametti, punti a cui appendere. Tutto da un seme, quindi un punto salvato resta lo stesso punto.
export const BASE = .34, CIMA = 2.24, LARGO = .84;
export function caso(seme) { let a = seme >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const cono = y => { const t = Math.min(1, Math.max(0, (y - BASE) / (CIMA - BASE))); return (LARGO * Math.pow(1 - t, 1.02) + .012) * Math.min(1, .8 + (y - BASE) * 1.6); };
const V = (x, y, z) => [x, y, z], som = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sca = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const pun = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vet = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nor = a => sca(a, 1 / (Math.hypot(...a) || 1));
const gira = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), x = vet(k, v), d = pun(k, v) * (1 - c); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
// Quaternione che porta z sulla direzione d e y il più vicino possibile a su.
export function orienta(d, su) {
  const z = nor(d), x = nor(vet(su, z)), y = vet(z, x), t = x[0] + y[1] + z[2]; let s;
  if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  if (x[0] > y[1] && x[0] > z[2]) { s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  if (y[1] > z[2]) { s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
}
export function cresci(seme = 25) {
  const r = caso(seme), rametti = [], rami = [], punti = [];
  // Un rametto: centro della base, direzione, su, lunghezza. L'ombra propria dipende da quanto è interno.
  const metti = (p, d, su, l) => { const m = som(p, d, l * .5), rr = Math.hypot(m[0], m[2]) / Math.max(.06, cono(m[1])); rametti.push({ p, q: orienta(d, su), l, ao: Math.min(1, Math.max(.05, rr * rr * 1.1)), s: r() }); };
  function ramo(y0, az, L, alza, giu) {
    const fuori = V(Math.cos(az), 0, Math.sin(az)), lato = V(-fuori[2], 0, fuori[0]), storta = (r() - .5) * .25;
    const pos = s => { const u = s / L; return V(fuori[0] * s + lato[0] * storta * u * u * L, y0 + L * (alza * u - giu * u * u + giu * .45 * u * u * u), fuori[2] * s + lato[2] * storta * u * u * L); };
    const N = 4, pp = []; for (let i = 0; i <= N; i++) pp.push(pos(L * i / N)); rami.push({ pp, r0: .004 + L * .011 });
    let verso = r() < .5 ? 1 : -1;
    for (let s = Math.max(.05, L * .16); s < L - .02; s += .027 + r() * .01) {
      const p = pos(s), t = nor(som(pos(s + .01), p, -1)), su = nor(vet(t, lato)), n = su[1] < 0 ? sca(su, -1) : su;
      verso = -verso; const a = verso * (.8 + r() * .3), lung = Math.min(.32, (L - s) * .62 + .035 + L * .06) * (.8 + r() * .4);
      let d = gira(t, n, a), q = som(p, n, r() * .012), resto = lung, k = 0; d = nor(som(d, V(0, (r() - .45) * .35, 0)));
      while (resto > .035 && k++ < 4) { const l = Math.min(.115, resto + .015); metti(q, d, gira(n, d, (r() - .5) * .9), l); q = som(q, d, l * .72); resto -= l * .72; d = nor(som(gira(d, n, -verso * .16), V(0, .06, 0))); }
      if (s > L * .45) appendi(q, fuori);
      if (r() < .4) metti(p, nor(som(t, n, .55 + r() * .5)), n, .05 + r() * .04);
    }
    for (let s = L * .3; s < L; s += .08) { const p = pos(s), t = nor(som(pos(s + .01), p, -1)); metti(p, t, V(0, 1, 0), .12); }
    appendi(pos(L), fuori);
  }
  function appendi(p, fuori) { const rr = Math.hypot(p[0], p[2]); if (rr > cono(p[1]) * .84 && p[1] > BASE + .02 && p[1] < CIMA - .08) punti.push({ p, a: Math.atan2(p[2], p[0]), fuori }); }
  let giro = 0;
  for (let y = BASE + .03; y < CIMA - .1;) {
    const t = (y - BASE) / (CIMA - BASE), n = Math.round(9 - 3.5 * t), R = cono(y);
    giro += 1.1 + r();
    for (let i = 0; i < n; i++) ramo(y + (r() - .5) * .04, giro + (i + (r() - .5) * .5) / n * 6.2832, R * (.9 + r() * .2), -.06 + .75 * t * t + (r() - .5) * .1, .18 * (1 - t));
    for (let i = 0; i < n - 2; i++) ramo(y + .055 + (r() - .5) * .03, giro + .4 + (i + (r() - .5) * .5) / (n - 2) * 6.2832, R * (.5 + r() * .38), .06 + .8 * t * t + (r() - .5) * .16, .16 * (1 - t));
    y += .128 - .05 * t;
  }
  // cima: il getto diritto e la corona di rametti
  for (let y = CIMA - .24; y < CIMA - .03; y += .024) for (let i = 0; i < 3; i++) { const a = r() * 6.28, e = .5 + r() * .6; metti(V(0, y, 0), nor(V(Math.cos(a), e, Math.sin(a))), V(0, 1, 0), .07 + (CIMA - y) * .16); }
  metti(V(0, CIMA - .12, 0), V(0, 1, 0), V(1, 0, 0), .12);
  // estensione vera della chioma per angolo e quota: ci si posano luci e ghirlande, e ci si tocca
  const A = 72, Q = 56, est = new Float32Array(A * Q);
  for (const c of rametti) { const e = som(c.p, [2 * (c.q[0] * c.q[2] + c.q[3] * c.q[1]), 2 * (c.q[1] * c.q[2] - c.q[3] * c.q[0]), 1 - 2 * (c.q[0] ** 2 + c.q[1] ** 2)], c.l * .8), rr = Math.hypot(e[0], e[2]), ia = Math.round((Math.atan2(e[2], e[0]) / 6.2832 + 1) * A) % A, iy = Math.round((e[1] - BASE) / (CIMA - BASE) * (Q - 1)); if (iy < 0 || iy >= Q) continue; for (let da = -1; da < 2; da++) for (let dy = -1; dy < 2; dy++) { const j = iy + dy; if (j < 0 || j >= Q) continue; const k = (ia + da + A) % A + j * A; est[k] = Math.max(est[k], rr); } }
  const raggio = (a, y) => { const u = ((a / 6.2832 + 4) % 1) * A, v = Math.min(Q - 1.001, Math.max(0, (y - BASE) / (CIMA - BASE) * (Q - 1))), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = (x, z) => est[x % A + z * A]; const e = (k(i, j) * (1 - f) + k(i + 1, j) * f) * (1 - g) + (k(i, j + 1) * (1 - f) + k(i + 1, j + 1) * f) * g; return Math.min(cono(y) * 1.08, Math.max(cono(y) * .8, e)); };
  return { rametti, rami, punti, raggio };
}
// Primo contatto di un raggio con la chioma, oppure null.
export function tocca(alb, o, d) { for (let t = .3; t < 7; t += .02) { const x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t; if (y > BASE - .02 && y < CIMA + .02 && Math.hypot(x, z) < alb.raggio(Math.atan2(z, x), y) + .012) return { p: [x, y, z], a: Math.atan2(z, x), y }; } return null; }
