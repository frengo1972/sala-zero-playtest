// Alberi e cespugli: rami cresciuti verso la luce (space colonization) e rametti disegnati foglia per foglia.
import { Maglia } from './modelli.js';
const nor = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, cro = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], cl = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------- Rametti: tre disegni (pioppo, olmo, ginepro). R luce, G e B inclinazione della foglia, A sagoma ----------
export const RAMETTI = 3;
export function rametto(k, n, R) {
  const tra = (a, b) => a + (b - a) * R(), tela = f => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = f; x.fillRect(0, 0, n, n); x.scale(n / 512, n / 512); x.lineCap = 'round'; return x; }, C = tela('rgb(120,128,128)'), A = tela('#000');
  const riga = (p, l, v, tx = 0, ty = 0) => { for (const x of [C, A]) { x.lineWidth = l; x.strokeStyle = x === A ? '#fff' : `rgb(${v},${128 + tx * 110},${128 + ty * 110})`; x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (const q of p.slice(1)) x.lineTo(q[0], q[1]); x.stroke(); } };
  // foglia: base in o, verso a, lunghezza l; le due metà guardano in direzioni diverse
  const foglia = (o, a, l, lar, v) => {
    const tx = tra(-.75, .75), ty = tra(-.75, .75), scorcio = tra(.45, 1), w = l * lar * scorcio, ca = Math.cos(a), sa = Math.sin(a), P = (x, y) => [o[0] + ca * x - sa * y, o[1] + sa * x + ca * y], g = k === 0 ? [[.0, 0], [.10, .62], [.34, 1.0], [.62, .60], [.84, .22], [1, 0]] : [[0, 0], [.16, .62], [.42, 1.0], [.68, .82], [.88, .36], [1, 0]];
    for (const s of [-1, 1]) for (const x of [C, A]) { x.beginPath(); x.moveTo(...P(0, 0)); for (let i = 1; i < g.length; i++) { const [a0, b0] = g[i - 1], [a1, b1] = g[i]; x.quadraticCurveTo(...P(l * (a0 + a1) / 2 - l * .01, s * w * .5 * (Math.max(b0, b1) * .55 + (b0 + b1) * .28)), ...P(l * a1, s * w * .5 * b1)); } x.closePath(); x.fillStyle = x === A ? '#fff' : `rgb(${v + s * 9},${128 + (tx + s * .28 * -sa) * 100},${128 + (ty + s * .28 * ca) * 100})`; x.fill(); if (x === A) { x.strokeStyle = '#fff'; x.lineWidth = .8; x.stroke(); } }
    C.strokeStyle = `rgba(${Math.min(255, v + 45)},128,128,.8)`; C.lineWidth = 1.3; C.beginPath(); C.moveTo(...P(0, 0)); C.lineTo(...P(l * .94, 0)); C.stroke(); C.lineWidth = .6; for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { C.beginPath(); C.moveTo(...P(l * i * .15, 0)); C.lineTo(...P(l * (i * .15 + .14), s * w * .36)); C.stroke(); }
  };
  if (k < 2) {
    // fusto e rametti laterali; prima le foglie dietro, scure, poi quelle davanti
    const rami = [], cresci = (o, a, l, liv) => { const p = [o]; let q = o, b = a; for (let i = 0; i < 6; i++) { b += tra(-.13, .13); q = [q[0] + Math.cos(b) * l / 6, q[1] + Math.sin(b) * l / 6]; p.push(q); if (liv < 1 && i > 0 && i < 6) for (const s of [-1, 1]) if (R() < .86) cresci(q, b + s * tra(.55, 1.05), l * tra(.36, .56) * (1 - i * .07), liv + 1); } rami.push({ p, liv, b }); };
    cresci([256, 508], -Math.PI / 2 + tra(-.08, .08), 390, 0); const L = k === 0 ? [50, 72] : [38, 60], lar = k === 0 ? .94 : .56;
    for (const giro of [0, 1, 2]) { if (giro === 1) for (const r of rami) riga(r.p, r.liv ? 2.4 : 5, 74); for (const r of rami) for (let i = r.liv ? 1 : 2; i < r.p.length; i++) for (const s of [-1, 1]) { if (R() > (giro === 0 ? .85 : .62)) continue; const o = r.p[i], a = r.b + s * tra(.35, 1.35) + (i === r.p.length - 1 ? -s * .4 : 0), l = tra(...L), st = k === 0 ? tra(8, 20) : 4, e = [o[0] + Math.cos(a) * st, o[1] + Math.sin(a) * st]; if (e[0] < 60 || e[0] > 452 || e[1] < 60) { if (Math.abs(e[0] - 256) > 236 || e[1] < 12) continue; } riga([o, e], 1.4, 110); foglia(e, a + tra(-.35, .35), l, lar, cl([84, 128, 166][giro] + tra(-26, 26), 0, 236)); } }
  } else {
    // ginepro: rametti fitti di aghi corti
    const spiga = (o, a, l, v) => { let q = o, b = a; const n = Math.ceil(l / 5); for (let i = 0; i < n; i++) { b += tra(-.10, .10); const e = [q[0] + Math.cos(b) * 5, q[1] + Math.sin(b) * 5]; if (e[0] < 8 || e[0] > 504 || e[1] < 8) return; riga([q, e], 3.4 * (1 - i / n * .5), v); for (const s of [-1, 1]) { const c = b + s * tra(.45, .85), h = tra(6, 11) * (1 - i / n * .4); riga([e, [e[0] + Math.cos(c) * h, e[1] + Math.sin(c) * h]], 2.3, cl(v + tra(-22, 34), 0, 240), Math.cos(c) * .6, Math.sin(c) * .6); } q = e; } };
    for (const giro of [0, 1, 2]) { const v = [78, 124, 168][giro]; for (let i = 0; i < 26; i++) { const t = .04 + i / 26 * .9, o = [256 + Math.sin(t * 7) * 10, 506 - t * 430]; for (const s of [-1, 1]) if (R() < .8) { const a = -Math.PI / 2 + s * tra(.45, 1.0), l = (1 - t * .72) * tra(130, 250); spiga(o, a, l, v + tra(-14, 14)); for (let j = 1; j < 4; j++) { const d = l * j / 4; spiga([o[0] + Math.cos(a) * d, o[1] + Math.sin(a) * d], a + (R() < .5 ? -1 : 1) * tra(.4, .8), l * .34, v + tra(-14, 20)); } } } spiga([256, 506], -Math.PI / 2, 470, v); }
  }
  const c = C.getImageData(0, 0, n, n).data, a = A.getImageData(0, 0, n, n).data, o = new Uint8Array(n * n * 4); for (let i = 0; i < o.length; i += 4) { o[i] = c[i]; o[i + 1] = c[i + 1]; o[i + 2] = c[i + 2]; o[i + 3] = a[i]; } return o;
}

// ---------- Rami: ogni nodo cresce verso i punti di luce più vicini ----------
function scheletro(R, { tronco, masse, punti, passo, vede, prende, pende = .12 }) {
  const tra = (a, b) => a + (b - a) * R(), nodi = [], att = []; let p = [0, -.25, 0], d = [tra(-.09, .09), 1, tra(-.09, .09)], pr = -1;
  while (p[1] < tronco) { nodi.push({ p, pr, f: 0 }); if (pr >= 0) nodi[pr].f++; pr = nodi.length - 1; d = nor([d[0] + tra(-.07, .07), 1, d[2] + tra(-.07, .07)]); p = p.map((x, i) => x + d[i] * passo); }
  const vt = masse.reduce((a, m) => a + m[3] * m[4] * m[3], 0); for (const m of masse) for (let n = Math.round(punti * m[3] * m[3] * m[4] / vt); n > 0;) { const q = [tra(-1, 1), tra(-1, 1), tra(-1, 1)], l = Math.hypot(...q); if (l > 1 || l < .25 && R() < .7) continue; att.push({ p: [m[0] + q[0] * m[3], m[1] + q[1] * m[4], m[2] + q[2] * m[3]], v: 0, d: 1e9 }); n--; }
  let nuovi = nodi.map((_, i) => i).filter(i => nodi[i].p[1] > tronco * .55);
  for (let giro = 0; giro < 90 && att.length && nuovi.length; giro++) {
    for (const a of att) for (const i of nuovi) { const q = nodi[i].p, e = Math.hypot(a.p[0] - q[0], a.p[1] - q[1], a.p[2] - q[2]); if (e < a.d) { a.d = e; a.v = i; } }
    for (let i = att.length - 1; i >= 0; i--) if (att[i].d < prende) att.splice(i, 1);
    const S = new Map(); for (const a of att) { if (a.d > vede && giro > 14) continue; const q = nodi[a.v].p, s = S.get(a.v) || S.set(a.v, [0, 0, 0]).get(a.v); for (let j = 0; j < 3; j++) s[j] += (a.p[j] - q[j]) / a.d; }
    nuovi = []; for (const [i, s] of S) { if (nodi[i].f > 3) continue; const e = nor(nor(s).map((x, j) => x + tra(-.22, .22) + (j === 1 ? pende : 0))); nodi.push({ p: nodi[i].p.map((x, j) => x + e[j] * passo), pr: i, f: 0 }); nodi[i].f++; nuovi.push(nodi.length - 1); }
  }
  for (const n of nodi) { n.a = 0; n.fi = []; } for (let i = nodi.length - 1; i > 0; i--) { const n = nodi[i]; n.a += n.fi.length ? 0 : .009 ** 1.95; nodi[n.pr].a += n.a; nodi[n.pr].fi.push(i); } for (const n of nodi) n.r = Math.pow(Math.max(n.a, .009 ** 1.95), 1 / 1.95); return nodi;
}
const COLORE = [[.098, .122, .040], [.074, .098, .034], [.050, .068, .034], [.066, .088, .036]], CORTECCIA = [[.200, .175, .140], [.150, .125, .100], [.150, .095, .065], [.13, .10, .08]];
// tipo: 0 pioppo, 1 olmo, 2 ginepro, 3 cespuglio. liv: 0 vicino, 1 medio, 2 lontano. Lembo: u in col.a, v in mat.y, disegno in mat.x, luce che arriva in mat.w
export function albero(tipo, R, liv = 0) {
  const m = new Maglia(), F = [], tra = (a, b) => a + (b - a) * R(), COR = [.95, 0, 11, 0];
  // d: verso del rametto, s: misura
  const lembo = (p, d, s) => { d = nor(d); const a = nor([tra(-1, 1), tra(-1, 1), tra(-1, 1)]), u = nor(cro(d, a)); F.push({ p, d, u, s, c: p.map((x, i) => x + d[i] * s * .5) }); };
  if (tipo < 2) {
    const g = tipo === 0, M = g ? [[0, 8.4, 0, 2.3, 2.6]] : [[0, 5.3, 0, 2.0, 1.7]], n = g ? 7 : 6; for (let i = 0; i < n; i++) { const a = (i + tra(-.35, .35)) / n * 6.283, r = g ? tra(1.7, 3.3) : tra(1.6, 2.6); M.push([Math.cos(a) * r, g ? tra(4.6, 8.8) : tra(3.4, 5.4), Math.sin(a) * r, tra(1.0, 1.75), tra(.9, 1.6)]); }
    const N = scheletro(R, { tronco: g ? tra(1.9, 2.6) : tra(1.3, 1.8), masse: M, punti: g ? 1700 : 1150, passo: .27, vede: 3.0, prende: .42 }), rm = [0, .030, .08][liv], lati = r => liv === 2 ? 3 : r > .1 ? 11 : r > .035 ? 6 : 4;
    const catena = (i, da) => { const P = da >= 0 ? [N[da].p] : [], Q = da >= 0 ? [Math.min(N[da].r * .9, N[i].r * 1.15)] : []; for (;;) { const c = N[i]; P.push(c.p); Q.push(c.r * (1 + 1.0 * Math.exp(-Math.max(0, c.p[1]) / .30))); if (!c.fi.length) break; const o = [...c.fi].sort((a, b) => N[b].r - N[a].r); for (const k of o.slice(1)) if (N[k].r > rm) catena(k, i); if (N[o[0]].r <= rm) break; i = o[0]; } if (P.length > 1) m.tubo(P, Q, CORTECCIA[tipo], COR, lati(Math.max(...Q))); }; catena(0, -1);
    const cm = [0, g ? 6.8 : 4.5, 0], q = [1.25, .34, .040][liv], s0 = [.58, 1.00, 2.5][liv] * (g ? 1 : .86); for (const n of N) { if (n.pr < 0 || n.r > .040) continue; const b = N[n.pr].p, d = n.p.map((x, i) => x - b[i]), l = nor(d); for (let k = (n.fi.length ? 1.0 : 2.0) * q; k > 0; k--) if (R() < k) { const e = nor(n.p.map((x, i) => x - cm[i])); lembo(n.p.map(x => x + tra(-.10, .10) * s0), l.map((x, i) => x * .7 + e[i] * .55 + tra(-.75, .75) - (i === 1 ? .10 : 0)), s0 * tra(.75, 1.2)); } }
  } else if (tipo === 2) {
    const H = 7.2, lob = [0, 1, 2, 3].map(() => tra(0, 6.28)), rag = (h, a) => 1.75 * Math.pow(1 - h, .72) * Math.min(1, .55 + h * 4) * (.84 + .13 * Math.sin(a * 3 + lob[0] + h * 5) + .12 * Math.sin(a * 5 + lob[1] - h * 9) + .10 * Math.sin(h * 26 + a * 2 + lob[2])); m.tubo([[0, -.2, 0], [0, 1, 0], [0, H * .9, 0]], [.17, .13, .02], CORTECCIA[2], COR, liv ? 4 : 8);
    const n = [820, 330, 64][liv], s0 = [.72, 1.05, 2.1][liv]; for (let i = 0; i < n; i++) { const h = Math.pow((i + R()) / n, 1.25) * .97, a = i * 2.39996 + tra(-.3, .3), r = rag(h, a) * (liv ? .55 : tra(.35, .75)), s = s0 * tra(.8, 1.2) * (1.08 - h * .45); lembo([Math.cos(a) * r, .12 + h * (H - .5), Math.sin(a) * r], [Math.cos(a) * (1 - h * .7) + tra(-.3, .3), .45 + h * 1.1 + tra(-.3, .3), Math.sin(a) * (1 - h * .7) + tra(-.3, .3)], s); }
    // interno scuro: attraverso la chioma non si vede il cielo
    if (liv < 2) m.tornio([0, 0, 0], [[.35, .25], [.95, .9], [.72, 2.6], [.38, 4.6], [0, 6.2]], [.010, .012, .008], [.95, 0, 17, 0], [0, 1, 0], 9);
  } else { const n = [150, 60, 14][liv]; for (let i = 0; i < n; i++) { const a = i * 2.39996, h = Math.sqrt(R()), r = tra(.05, .42); lembo([Math.cos(a) * r, .02 + h * .35, Math.sin(a) * r], [Math.cos(a) * 1.1 + tra(-.4, .4), .45 + h * 1.2, Math.sin(a) * 1.1 + tra(-.4, .4)], [.50, .72, 1.1][liv] * tra(.75, 1.2)); } }
  // luce che filtra: quante foglie stanno sopra e verso l'esterno
  let cy = 0; for (const f of F) cy += f.c[1] / F.length; const rr = tipo === 3 ? .5 : tipo === 2 ? .9 : 1.7, den = F.length / [1300, 1300, 820, 150][tipo];
  for (const f of F) { let k = 0; const e = nor([f.c[0], Math.max(.2, f.c[1] - cy + 1.5) * 1.0, f.c[2]]); for (const g of F) { const x = g.c[0] - f.c[0] - e[0] * rr * .7, y = g.c[1] - f.c[1] - e[1] * rr * .7, z = g.c[2] - f.c[2] - e[2] * rr * .7; if (x * x + y * y + z * z < rr * rr * .5) k++; } f.o = cl(1.12 * Math.exp(-k / (tipo === 2 ? 15 : 26) / den), .16, 1); }
  const out = m.t.length ? [...m.dati(50)] : [], V = COLORE[tipo], dis = tipo === 0 ? 0 : tipo === 1 || tipo === 3 ? 1 : 2, base = tipo === 2 ? null : [0, cy - (tipo === 3 ? .4 : 1.2), 0];
  for (const f of F) {
    const t = tra(.82, 1.2), gi = tra(-1, 1), col = [V[0] * t * (1 + .16 * gi), V[1] * t * (1 + .05 * gi), V[2] * t * (1 - .14 * gi)], n0 = nor(base ? f.c.map((x, i) => x - base[i]) : [f.c[0], .45, f.c[2]]), w = cro(f.d, f.u), P = (x, y, c = 0) => f.p.map((q, i) => q + (f.u[i] * (x - .5) * 1.0 + f.d[i] * y + w[i] * c) * f.s);
    // lembo piegato a libro lungo il rametto
    const pie = liv === 0 ? .13 : 0, A = [[0, 0, pie], [.5, 0, 0], [1, 0, pie], [0, 1, pie], [.5, 1, 0], [1, 1, pie]], tr = liv === 0 ? [0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4] : [0, 2, 5, 0, 5, 3];
    for (const i of tr) { const [x, y, c] = A[i], p = P(x, y, c), n = nor([0, 1, 2].map(j => n0[j] + (p[j] - f.c[j]) * .55 / f.s)); out.push(...p, ...n, ...col, x, dis, y, 10, f.o); }
  }
  return new Float32Array(out);
}
