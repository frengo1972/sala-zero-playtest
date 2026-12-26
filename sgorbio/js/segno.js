// Dal tratto del giocatore alle forme del gioco. Solo conti: gira nel browser e in Node.
// Qualsiasi segno vale: una linea diventa un salsicciotto, un punto diventa una pallina.
const SPESSO = .15, N = 60;
export const AREA = [1.7, 6];
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
export const lunghezza = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
export function ricampiona(p, n, chiuso = false) {
  const q = chiuso ? [...p, p[0]] : p, L = lunghezza(q); if (L < 1e-6) return Array.from({ length: n }, () => [...p[0]]);
  const passo = L / (chiuso ? n : n - 1), out = [[...q[0]]]; let resto = passo;
  for (let i = 1; i < q.length && out.length < n; i++) { let [x, y] = q[i - 1], d = Math.hypot(q[i][0] - x, q[i][1] - y); while (d >= resto && out.length < n) { const k = resto / d; x += (q[i][0] - x) * k; y += (q[i][1] - y) * k; out.push([x, y]); d -= resto; resto = passo; } resto -= d; }
  while (out.length < n) out.push([...q[q.length - 1]]); return out;
}
export const liscia = (p, giri = 2, chiuso = false) => { for (let g = 0; g < giri; g++) p = p.map((c, i) => { const a = p[i - 1] || (chiuso ? p[p.length - 1] : c), b = p[i + 1] || (chiuso ? p[0] : c); return [(a[0] + 2 * c[0] + b[0]) / 4, (a[1] + 2 * c[1] + b[1]) / 4]; }); return p; };
export function centro(p) { let x = 0, y = 0; for (const c of p) { x += c[0]; y += c[1]; } return [x / p.length, y / p.length]; }
export function riquadro(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }

// Corpo: campo di distanza con segno (positivo dentro), gonfiatura e punti notevoli
export class Corpo {
  // filo: linea aperta di quello spessore, per le lettere del titolo
  constructor(punti, area = AREA, filo = 0) {
    punti = punti.length ? punti : [[0, 0]]; let [a, b, c, d] = riquadro(punti);
    if (Math.max(c - a, d - b) < .3) { const [x, y] = centro(punti); punti = Array.from({ length: 24 }, (_, i) => [x + Math.cos(i / 24 * 6.2832) * .7, y + Math.sin(i / 24 * 6.2832) * .7]); }
    const W = filo || SPESSO; let P = filo ? ricampiona(punti, 84) : liscia(ricampiona(punti, 84, true), 2, true); this.origine = P; [a, b, c, d] = riquadro(P);
    const m = W * 2.2, lato = Math.max(c - a, d - b) + 2 * m; let h = lato / (N - 1), x0 = (a + c - lato) / 2, y0 = (b + d - lato) / 2; const f = new Float32Array(N * N), K = P.length; let n = 0, sx = 0, sy = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = x0 + i * h, y = y0 + j * h; let q = 1e9, w = 0;
      for (let k = filo ? 1 : 0, l = filo ? 0 : K - 1; k < K; l = k++) { const ax = P[l][0], ay = P[l][1], ux = P[k][0] - ax, uy = P[k][1] - ay, t = lim(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy + 1e-12), 0, 1), dx = x - ax - ux * t, dy = y - ay - uy * t; q = Math.min(q, dx * dx + dy * dy); if (ay <= y ? P[k][1] > y : P[k][1] <= y) { const e = ux * (y - ay) - (x - ax) * uy; if (ay <= y ? e > 0 : e < 0) w += ay <= y ? 1 : -1; } }
      q = Math.sqrt(q); const v = w && !filo ? W + q : W - q; f[j * N + i] = v; if (v > 0) { n++; sx += x; sy += y; }
    }
    const A = n * h * h, s = filo ? 1 : Math.sqrt(lim(area === AREA ? 1.3 + A * .34 : A, area[0], area[1]) / A);   // chi disegna largo per comodità non diventa un gigante
    this.cx = sx / n; this.cy = sy / n; this.scala = s; this.area = A * s * s;
    this.h = h * s; this.x0 = (x0 - this.cx) * s; this.y0 = (y0 - this.cy) * s; this.n = N; this.f = f; for (let i = 0; i < f.length; i++) f[i] *= s;
    this.raggio = 0; this.basso = 0; this.alto = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (f[j * N + i] > 0) { const x = this.x0 + i * this.h, y = this.y0 + j * this.h; this.raggio = Math.max(this.raggio, Math.hypot(x, y)); this.basso = Math.min(this.basso, y); this.alto = Math.max(this.alto, y); }
    this.gonfia(); this.trovaViso(); this.trovaPiedi();
  }
  porta(p) { return p.map(([x, y]) => [(x - this.cx) * this.scala, (y - this.cy) * this.scala]); }   // dal foglio al mostro
  leggi(F, x, y) { const u = lim((x - this.x0) / this.h, 0, N - 1.001), v = lim((y - this.y0) / this.h, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i; return (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + N] * (1 - a) + F[k + N + 1] * a) * b; }
  dentro(x, y) { const X = lim(x, this.x0, this.x0 + this.h * (N - 1)), Y = lim(y, this.y0, this.y0 + this.h * (N - 1)); return this.leggi(this.f, X, Y) - Math.hypot(x - X, y - Y); }
  // superficie gonfia: soluzione dell'equazione di Poisson, quindi una sfera se la sagoma è un cerchio
  gonfia() { const { f, h } = this, u = new Float32Array(N * N), w = 1.88; for (let g = 0; g < 110; g++) for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; if (f[k] > 0) u[k] += w * ((u[k - 1] + u[k + 1] + u[k - N] + u[k + N] + h * h) / 4 - u[k]); } this.u = u; this.su = .82; this.massimo = 0; for (const v of u) this.massimo = Math.max(this.massimo, v); this.massimo = 2 * Math.sqrt(this.massimo) * this.su; }
  altezza(x, y) { return 2 * Math.sqrt(Math.max(0, this.leggi(this.u, x, y))) * this.su; }
  trovaViso() { let m = -1e9; for (const e of [.42, .34, .26, .18]) { for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const x = this.x0 + i * this.h, y = this.y0 + j * this.h, q = Math.min(this.dentro(x - e, y), this.dentro(x + e, y), this.dentro(x, y - e * 1.1) + .1); if (q < e * .62) continue; const v = q + .3 * (y / this.raggio) - .22 * Math.abs(x) + e * .9; if (v > m) { m = v; this.viso = { x, y, e }; } } } if (!this.viso) { let k = 0; for (let i = 0; i < this.f.length; i++) if (this.f[i] > this.f[k]) k = i; this.viso = { x: this.x0 + (k % N) * this.h, y: this.y0 + (k / N | 0) * this.h, e: .13 }; } }
  trovaPiedi() { const l = [], r = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (this.f[j * N + i] > .02) { const x = this.x0 + i * this.h, y = this.y0 + j * this.h; (x < 0 ? l : r).push([x, y]); break; }
    const b = (a, s) => a.length ? a.reduce((m, c) => c[1] + .5 * Math.abs(c[0] - s * .45) < m[1] + .5 * Math.abs(m[0] - s * .45) ? c : m) : [s * .3, this.basso]; this.piedi = [b(l, -1), b(r, 1)]; }
  // maglia: metà davanti e metà dietro, con normali esatte
  maglia() {
    const { f, u, h, x0, y0, su } = this, pos = [], nor = [], ind = [], nodo = new Int32Array(N * N).fill(-1), lat = new Map(), G = k => [(u[k + 1] - u[k - 1]) / (2 * h), (u[k + N] - u[k - N]) / (2 * h)];
    const met = (x, y, z, gx, gy) => { let nx = -2 * su * su * gx, ny = -2 * su * su * gy, nz = z; const l = Math.hypot(nx, ny, nz) || 1; pos.push(x, y, z); nor.push(nx / l, ny / l, nz / l); return pos.length / 3 - 1; };
    const V = (i, j) => { const k = j * N + i; if (nodo[k] < 0) { const [a, b] = G(k); nodo[k] = met(x0 + i * h, y0 + j * h, 2 * Math.sqrt(u[k]) * su, a, b); } return nodo[k]; };
    const E = (i, j, o) => { const c = (j * N + i) * 2 + o; if (!lat.has(c)) { const k = j * N + i, k2 = o ? k + N : k + 1, t = f[k] / (f[k] - f[k2]), g = G(f[k] > 0 ? k : k2), [gx, gy] = g; lat.set(c, met(x0 + (i + (o ? 0 : t)) * h, y0 + (j + (o ? t : 0)) * h, 0, gx, gy)); } return lat.get(c); };
    for (let j = 1; j < N - 2; j++) for (let i = 1; i < N - 2; i++) { const s = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = s.map(([a, b]) => f[b * N + a] > 0), q = []; if (!v.some(Boolean)) continue; for (let k = 0; k < 4; k++) { if (v[k]) q.push(V(...s[k])); if (v[k] !== v[(k + 1) % 4]) q.push(k === 0 ? E(i, j, 0) : k === 1 ? E(i + 1, j, 1) : k === 2 ? E(i, j + 1, 0) : E(i, j, 1)); } for (let k = 2; k < q.length; k++) ind.push(q[0], q[k - 1], q[k]); }
    const M = pos.length / 3, T = ind.length; for (let k = 0; k < M; k++) { pos.push(pos[k * 3], pos[k * 3 + 1], -pos[k * 3 + 2] * .7); nor.push(nor[k * 3], nor[k * 3 + 1], -nor[k * 3 + 2]); } for (let k = 0; k < T; k += 3) ind.push(ind[k] + M, ind[k + 2] + M, ind[k + 1] + M);
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), ind };
  }
}

export const LUNGO = 3.4;
const TONDI = new Set(['occhio', 'bocca', 'megafono', 'uovo', 'satellite', 'cuore']);
export const tondo = t => TONDI.has(t);
// Parte: un tratto in coordinate del mostro diventa una catena di nodi o un oggetto tondo. t = taglia da 0 a 1
export class Parte {
  constructor(tipo, punti, corpo) {
    this.tipo = tipo; this.cd = .4; this.grezzo = punti.length > 26 ? ricampiona(punti, 26) : punti; let p = this.grezzo;
    if (tondo(tipo)) {
      const [a, b, c, d] = riquadro(p); let x = (a + c) / 2, y = (b + d) / 2, r = lim((c - a + d - b) / 4, .2, .8);
      if (tipo === 'satellite') { const l = Math.hypot(x, y) || 1e-3, D = lim(l, corpo.raggio + .55 + r * .5, corpo.raggio + 2.6); this.dist = D; this.ang = Math.atan2(y, x); this.x = Math.cos(this.ang) * D; this.y = Math.sin(this.ang) * D; this.r = lim(r, .26, .7); this.forma = new Corpo(p, [this.r * this.r * 2.4, this.r * this.r * 3.4]); }
      else { for (let i = 0; i < 60 && corpo.dentro(x, y) < -r * .35; i++) { x *= .95; y *= .95; } this.x = x; this.y = y; this.r = r; }
      this.t = lim((this.r - .2) / .5, 0, 1); this.nodi = [[this.x, this.y]];
    } else {
      p = liscia(ricampiona(p, 30), 2); if (corpo.dentro(...p[0]) < corpo.dentro(...p[p.length - 1])) p.reverse();
      let [x, y] = p[0], pre = []; for (let i = 0; i < 80 && corpo.dentro(x, y) < .06; i++) { x *= .95; y *= .95; pre.unshift([x, y]); } if (pre.length) p = [pre[0], ...p];
      let L = lunghezza(p); if (L < .7) { const [q, z] = p[p.length - 1], l = Math.hypot(q, z), u = l < .05 ? [0, 1] : [q / l, z / l]; let fx = q, fy = z; while (corpo.dentro(fx, fy) > -.55) { fx += u[0] * .06; fy += u[1] * .06; } p = [p[0], [fx, fy]]; L = lunghezza(p); }
      if (L > LUNGO) { let l = 0, i = 1; for (; i < p.length; i++) { l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (l > LUNGO) break; } p = p.slice(0, i); L = LUNGO; }
      this.L = L; this.t = lim((L - .7) / (LUNGO - .7), 0, 1); this.nodi = ricampiona(p, lim(Math.round(L / .24) + 1, 4, 14)); [this.x, this.y] = this.nodi[0];
    }
    this.vivi = this.nodi.map(([x, y]) => ({ x, y, vx: 0, vy: 0 }));
  }
  get punta() { return this.vivi[this.vivi.length - 1]; }
}
// Disegni pronti: per chi usa la tastiera, per i mostri selvatici e per il giocatore automatico
export function sagoma(k, rnd = Math.random) {
  const S = [a => 1 + .16 * Math.sin(3 * a + 1), a => 1 + .28 * Math.max(0, Math.cos(5 * a)), a => 1 + .22 * Math.cos(2 * a) + .1 * Math.sin(3 * a), a => (a > .5 && a < 1.1) || (a > 2.05 && a < 2.65) ? 1.45 : 1, a => 1 + .3 * Math.abs(Math.sin(2 * a)) - .1, a => 1.1 + .12 * Math.sin(7 * a), a => 1 + .35 * Math.sin(a) * Math.sin(a) - .2 * Math.cos(a) * Math.cos(a), a => 1 + .5 * Math.max(0, -Math.sin(a)) * Math.abs(Math.cos(a))][k % 8], g = .92 + rnd() * .25, f = rnd() * .2;
  return Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 6.2832, r = S(a) * g * (1 + .03 * Math.sin(9 * a + f * 30)); return [Math.cos(a) * r, Math.sin(a) * r]; });
}
export function tratto(tipo, corpo, rnd = Math.random, ang = rnd() * 6.2832) {
  const c = Math.cos(ang), s = Math.sin(ang); let d = 0; while (corpo.dentro(c * d, s * d) > 0) d += .05;
  if (tondo(tipo)) { const r = .24 + rnd() * .32, D = tipo === 'satellite' ? d + 1.1 + rnd() * .6 : tipo === 'uovo' || tipo === 'cuore' || tipo === 'bocca' ? d * .75 : d; return Array.from({ length: 14 }, (_, i) => [c * D + Math.cos(i / 14 * 6.3) * r, s * D + Math.sin(i / 14 * 6.3) * r]); }
  if (tipo === 'guscio' || tipo === 'punte') return Array.from({ length: 14 }, (_, i) => { const a = ang + (i / 13 - .5) * 1.5; let e = 0; while (corpo.dentro(Math.cos(a) * e, Math.sin(a) * e) > 0) e += .05; e += .12; return [Math.cos(a) * e, Math.sin(a) * e]; });
  const L = 1 + rnd() * 1.1, k = (rnd() - .5) * 1.6; return Array.from({ length: 12 }, (_, i) => { const t = i / 11, a = ang + k * t * t; return [c * d * .9 + Math.cos(a) * L * t, s * d * .9 + Math.sin(a) * L * t]; });
}
