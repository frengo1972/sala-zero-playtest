// La nube come fluido. Aria stratificata che si dirada con la quota (approssimazione anelastica), in simmetria
// attorno all'asse verticale: raggio × quota. La griglia si allarga mentre la nube cresce, così il dettaglio la segue.
// Funziona in Node e in un Worker. Nessun disegno qui dentro: solo le equazioni.
//   u, w  velocità (m/s)      b  spinta di galleggiamento (m/s²)   T  calore che si vede (0..1)
//   D     polvere             C  goccioline e vapore condensato    M  carico pesante: acqua o terra in volo (kg per kg d'aria)
const G = 9.81, { min, max, exp, sqrt, abs, floor, sin, cos, PI, hypot } = Math;
const lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// Autovettori dell'operatore radiale (1/r) d/dr (r d/dr) su celle uguali: servono a risolvere la pressione in modo esatto.
function autovettori(n) {
  const A = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) { const r = i + 0.5, a = i / r, c = (i + 1) / r; A[i][i] = -(a + (i === n - 1 ? 2 * c : c)); if (i) { const k = i / sqrt(r * (r - 1)); A[i][i - 1] = A[i - 1][i] = k; } }
  // tridiagonale simmetrica → QL implicito
  const d = new Float64Array(n), e = new Float64Array(n), z = Array.from({ length: n }, (_, i) => { const v = new Float64Array(n); v[i] = 1; return v; });
  for (let i = 0; i < n; i++) { d[i] = A[i][i]; e[i] = i < n - 1 ? A[i][i + 1] : 0; }
  for (let l = 0; l < n; l++) for (let it = 0; it < 60; it++) {
    let m = l; for (; m < n - 1; m++) { const q = abs(d[m]) + abs(d[m + 1]); if (abs(e[m]) < 1e-15 * q) break; } if (m === l) break;
    let g = (d[l + 1] - d[l]) / (2 * e[l]), r = hypot(g, 1); g = d[m] - d[l] + e[l] / (g + (g >= 0 ? r : -r)); let s = 1, c = 1, p = 0;
    for (let i = m - 1; i >= l; i--) { let f = s * e[i], b = c * e[i]; r = hypot(f, g); e[i + 1] = r; if (r === 0) { d[i + 1] -= p; e[m] = 0; break; } s = f / r; c = g / r; g = d[i + 1] - p; r = (d[i] - g) * s + 2 * c * b; p = s * r; d[i + 1] = g + p; g = c * r - b; const zi = z[i], zj = z[i + 1]; for (let k = 0; k < n; k++) { f = zj[k]; zj[k] = s * zi[k] + c * f; zi[k] = c * zi[k] - s * f; } }
    d[l] -= p; e[l] = g; e[m] = 0;
  }
  // z[m] è l'autovettore m nella base simmetrizzata
  return { d, z };
}
const AUTO = {};

export class Fluido {
  constructor({ nr = 128, nz = 192, R, H, atmosfera = {}, seme = 7 }) {
    Object.assign(this, { nr, nz, dr: R / nr, dz: H / nz, t: 0 });
    this.atm = { scala: 7600, tropopausa: 12000, N1: 0.0105, N2: 0.021, ...atmosfera };
    const n = nr * nz; for (const k of ['b', 'T', 'D', 'C', 'M', 'b1', 'T1', 'D1', 'C1', 'M1', 'q', 'q2', 'F', 'P']) this[k] = new Float32Array(n);
    this.u = new Float32Array((nr + 1) * nz); this.w = new Float32Array(nr * (nz + 1)); this.u1 = this.u.slice(); this.w1 = this.w.slice(); this.uc = new Float32Array(n); this.wc = new Float32Array(n);
    this.A = AUTO[nr] ||= autovettori(nr); this.rq = Float64Array.from({ length: nr }, (_, i) => sqrt(i + 0.5)); let s = seme; this.caso = () => (s = (s * 16807) % 2147483647) / 2147483647;
    this.rum = Float32Array.from({ length: 64 * 64 }, this.caso);
  }
  rumore(x, y) { const i = floor(x), j = floor(y), f = x - i, g = y - j, R = this.rum, q = (a, b) => R[(b & 63) * 64 + (a & 63)], s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g); return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t - 0.5; }
  // riempie i campi con f(r, z) → valori da unire
  semina(f) { const { nr, nz, dr, dz } = this; for (let j = 0; j < nz; j++) for (let i = 0; i < nr; i++) { const v = f((i + 0.5) * dr, (j + 0.5) * dz), k = j * nr + i; if (v) for (const c in v) if (c !== 'u' && c !== 'w') this[c][k] = max(this[c][k], v[c]); if (v?.w) { this.w[j * nr + i] = v.w; this.w[(j + 1) * nr + i] = v.w; } if (v?.u) this.u[j * (nr + 1) + i + 1] = v.u; } }
  N2(z) { const a = this.atm, k = sm(a.tropopausa * 0.9, a.tropopausa * 1.15, z), n = a.N1 * (1 - k) + a.N2 * k; return n * n; }
  campione(a, x, y, nx = this.nr, ny = this.nz) { // x, y in celle dal centro della prima
    x = x < 0 ? 0 : x > nx - 1.001 ? nx - 1.001 : x; y = y < 0 ? 0 : y > ny - 1.001 ? ny - 1.001 : y; const i = x | 0, j = y | 0, f = x - i, g = y - j, k = j * nx + i;
    return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + nx] * (1 - f) + a[k + nx + 1] * f) * g;
  }
  centri() { const { nr, nz, u, w, uc, wc } = this; for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nr; i++, k++) { uc[k] = 0.5 * (u[j * (nr + 1) + i] + u[j * (nr + 1) + i + 1]); wc[k] = 0.5 * (w[k] + w[k + nr]); } }
  // trasporto di MacCormack con limitatore
  trasporta(a, o, dt, giu = 0) {
    const { nr, nz, dr, dz, uc, wc, q } = this, kr = dt / dr, kz = dt / dz; const s = giu * kz;
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nr; i++, k++) { const x = abs(i + 0.5 - 0.5 * uc[k] * kr) - 0.5, y = j - 0.5 * wc[k] * kz, U = this.campione(uc, x, y), W = this.campione(wc, x, y); this.px[k] = abs(i + 0.5 - U * kr) - 0.5; this.py[k] = j - W * kz + s; q[k] = this.campione(a, this.px[k], this.py[k]); }
    const { px, py } = this;
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nr; i++, k++) {
      const back = this.campione(q, 2 * i - px[k], 2 * j - py[k]); let v = q[k] + 0.5 * (a[k] - back);
      let x = px[k], y = py[k]; x = x < 0 ? 0 : x > nr - 1.001 ? nr - 1.001 : x; y = y < 0 ? 0 : y > nz - 1.001 ? nz - 1.001 : y; const c = (y | 0) * nr + (x | 0), A = a[c], B = a[c + 1], C = a[c + nr], E = a[c + nr + 1], lo = min(A, B, C, E), hi = max(A, B, C, E); o[k] = v < lo ? lo : v > hi ? hi : v;
    }
  }
  velocita(dt) { // le due componenti, sulle facce
    const { nr, nz, dr, dz, u, w, u1, w1, uc, wc } = this, kr = dt / dr, kz = dt / dz, nu = nr + 1, cu = (x, y) => this.campione(u, x + 0.5, y, nu, nz), cw = (x, y) => this.campione(w, x, y + 0.5, nr, nz + 1);
    // faccia u (i, j): posizione x = i - 0.5 in celle dal centro
    const U0 = (this.Ut ||= new Float32Array(u.length)), W0 = (this.Wt ||= new Float32Array(w.length)); const ba = this.ba ||= [new Float32Array(u.length), new Float32Array(u.length), new Float32Array(w.length), new Float32Array(w.length)];
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nu; i++, k++) { if (!i) { U0[k] = 0; continue; } const W = this.campione(wc, i - 0.5, j), x = i - 0.5 - 0.5 * u[k] * kr, y = j - 0.5 * W * kz, a = cu(x, y), b = this.campione(wc, x, y), X = i - 0.5 - a * kr, Y = j - b * kz; ba[0][k] = X; ba[1][k] = Y; U0[k] = X < -0.5 ? -cu(-1 - X, Y) : cu(X, Y); }
    for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i < nr; i++, k++) { if (!j) { W0[k] = 0; continue; } const U = this.campione(uc, i, j - 0.5), x = abs(i + 0.5 - 0.5 * U * kr) - 0.5, y = j - 0.5 - 0.5 * w[k] * kz, a = this.campione(uc, x, y), b = cw(x, y), X = abs(i + 0.5 - a * kr) - 0.5, Y = j - 0.5 - b * kz; ba[2][k] = X; ba[3][k] = Y; W0[k] = cw(X, Y); }
    const co = (a, o, N, M, X, Y, src, sx, sy) => { for (let k = 0; k < a.length; k++) { const i = k % N, j = (k / N) | 0; if ((sx && !i) || (sy && !j)) { o[k] = 0; continue; } const x0 = X[k] + sx * 0.5, y0 = Y[k] + sy * 0.5, back = this.campione(a, 2 * i - x0, 2 * j - y0, N, M); let v = a[k] + 0.5 * (src[k] - back); const x = lim(x0, 0, N - 1.001), y = lim(y0, 0, M - 1.001), c = (y | 0) * N + (x | 0), A = src[c], B = src[c + 1], C = src[c + N], E = src[c + N + 1]; o[k] = lim(v, min(A, B, C, E), max(A, B, C, E)); } };
    co(U0, u1, nu, nz, ba[0], ba[1], u, 1, 0); co(W0, w1, nr, nz + 1, ba[2], ba[3], w, 0, 1);
    this.u = u1; this.u1 = u; this.w = w1; this.w1 = w;
  }
  pressione() {
    const { nr, nz, dr, dz, u, w, F, P, A, rq, E } = this, nu = nr + 1, ro = j => exp(-j * dz / this.atm.scala), n = nr;
    // divergenza pesata per la densità
    for (let j = 0, k = 0; j < nz; j++) { const a = ro(j) / ro(j + 0.5), c = ro(j + 1) / ro(j + 0.5); for (let i = 0; i < nr; i++, k++) F[k] = ((i + 1) * u[j * nu + i + 1] - i * u[j * nu + i]) / ((i + 0.5) * dr) + (c * w[k + nr] - a * w[k]) / dz - (E ? E[k] : 0); }
    const X = (this.X ||= new Float64Array(n * nz)), a2 = dz * dz / (dr * dr), g = (this.g ||= new Float64Array(n));
    for (let j = 0; j < nz; j++) { for (let i = 0; i < n; i++) g[i] = F[j * n + i] * rq[i]; for (let m = 0; m < n; m++) { const z = A.z[m]; let s = 0; for (let i = 0; i < n; i++) s += z[i] * g[i]; X[j * n + m] = s * dz * dz; } }
    // un sistema tridiagonale in quota per ogni modo radiale
    const cp = (this.cp ||= new Float64Array(n * nz));
    for (let j = 0; j < nz; j++) { const a = j ? ro(j) / ro(j + 0.5) : 0, c = ro(j + 1) / ro(j + 0.5), ce = j === nz - 1 ? 2 * c : c; for (let m = 0; m < n; m++) { const k = j * n + m, d = A.d[m] * a2 - a - ce, q = j ? 1 / (d - a * cp[k - n]) : 1 / d; cp[k] = (j === nz - 1 ? 0 : c) * q; X[k] = (X[k] - (j ? a * X[k - n] : 0)) * q; } }
    for (let j = nz - 2; j >= 0; j--) for (let m = 0; m < n; m++) X[j * n + m] -= cp[j * n + m] * X[(j + 1) * n + m];
    for (let j = 0; j < nz; j++) { g.fill(0); for (let m = 0; m < n; m++) { const z = A.z[m], v = X[j * n + m]; for (let i = 0; i < n; i++) g[i] += z[i] * v; } for (let i = 0; i < n; i++) P[j * n + i] = g[i] / rq[i]; }
    for (let j = 0; j < nz; j++) { for (let i = 1; i < nr; i++) u[j * nu + i] -= (P[j * n + i] - P[j * n + i - 1]) / dr; u[j * nu + nr] -= -2 * P[j * n + nr - 1] / dr; }
    for (let j = 1; j < nz; j++) for (let i = 0; i < nr; i++) w[j * n + i] -= (P[j * n + i] - P[(j - 1) * n + i]) / dz; for (let i = 0; i < nr; i++) w[nz * n + i] -= -2 * P[(nz - 1) * n + i] / dz;
  }
  passo(dt, e) { // e: effetti del caso: polvere dal suolo, umidità, caduta, sorgente
    const { nr, nz, dr, dz } = this; this.px ||= new Float32Array(nr * nz); this.py ||= new Float32Array(nr * nz);
    this.centri(); for (const [k, v] of [['b', 0], ['T', 0], ['D', 0], ['C', 0], ['M', e.cade || 0]]) { if (k === 'M' && !e.cade) continue; this.trasporta(this[k], this[k + '1'], dt, v); }
    this.velocita(dt); for (const k of ['b', 'T', 'D', 'C', 'M']) { if (k === 'M' && !e.cade) continue;[this[k], this[k + '1']] = [this[k + '1'], this[k]]; }
    const { b, T, D, C, M, u, w, wc, uc } = this, t = this.t, suolo = e.suolo || 0, rs = e.rSuolo || 1, KT = exp(-dt / (e.raffredda || 30));
    // gambo: il richiamo della nube che sale tiene alimentata una colonna di polvere, che la raggiunge poco dopo
    const co = e.colonna, m0 = this.ultima, hs = co && m0 ? min(m0.cima * (co.alta || 9), m0.cima - m0.testa * 0.55) * sm(co.t0, co.t1, t) : 0, rc1 = co && m0 ? max(m0.testa * co.k, co.r0 * 0.6) : 1, vc = co ? max(4, this.wtesta || 4) * 1.15 : 0, vivo = co ? sm(co.fine, co.fine * 0.4, t) : 0;
    const on = e.onda, rb = on ? on.r(t) : 0, vb = on ? (on.r(t + 0.5) - rb) * 2 : 0, ob = on && t > on.t0 ? on.h(t) : 0;
    for (let j = 0, k = 0; j < nz; j++) {
      const z = (j + 0.5) * dz, N2 = this.N2(z), um = (e.umido || 0) * sm(e.base * 0.7, e.base * 1.25, z) * sm(e.secco * 1.25, e.secco * 0.8, z) * (e.fumo && m0 ? 0.12 + 0.88 * sm(m0.cima - m0.testa * 2.6, m0.cima - m0.testa * 1.6, z) : 1);
      for (let i = 0; i < nr; i++, k++) {
        const r = (i + 0.5) * dr; const cn = min(1, (D[k] + C[k] + T[k]) * 4);
        // dentro la nube umida la condensa libera calore: l'aria si raffredda meno salendo. Chi sale oltre il suo equilibrio si mescola e resta lì.
        b[k] -= N2 * (1 - 0.75 * um * cn * (wc[k] > 0 ? 1 : 0)) * wc[k] * dt; if (b[k] < 0) b[k] *= 1 - min(0.5, dt * cn / (e.assesta || 45)); else if (cn > 0.05 && e.perde) b[k] *= 1 - min(0.5, dt / e.perde); T[k] *= KT; if (j === 0 && suolo) { const v = abs(uc[k]), q = sm(rs * 1.15, rs * 0.75, r) * sm(8, 45, v); D[k] = max(D[k], min(1, suolo * q * (0.75 + 0.9 * this.rumore(r / rs * 23, t / 5)))); }
        if (um > 0 && wc[k] > 0) { const c = min(1, (D[k] + C[k] + T[k]) * 6); C[k] = min(1.2, C[k] + dt * wc[k] / 2600 * um * c * sm(0.5, 0.12, T[k])); }
        if (co && z < hs && r < co.r0 * 3) { const rc = (co.r0 + (rc1 - co.r0) * sm(0, hs * 0.5, z)) * (1 + 0.9 * exp(-z / co.base)) * (1 + 0.55 * this.rumore(z / rc1 * 0.55 - t * 0.02, 3.7)), q = sm(1, 0.55, r / rc) * co.f * sm(hs, hs * 0.8, z) * vivo; if (q > 0.02) { const S_ = co.acqua ? C : D; S_[k] += (max(S_[k], q * 0.8) - S_[k]) * min(1, dt / (co.pronto || 3)); w[k + nr] += (max(w[k + nr], vc * q) - w[k + nr]) * min(1, dt / 4); if (um > 0) C[k] = min(1, C[k] + dt * um * q * vc / 5000); } }
        // onda di base: l'acqua o la terra che ricade spinge fuori una nebbia bassa e pesante
        if (ob > 0 && z < ob * 2) { const x = (r - rb) / (ob * 0.8), h = ob * (0.75 + 1.1 * this.rumore(r / ob * 1.3, t * 0.06 + 9)) * (0.55 + 0.45 * exp(-x * x)), q = sm(h * 1.15, h * 0.6, z) * sm(0.9, 0, x) * on.f * (on.coltre ? lim(0.5 + 1.5 * (this.rumore(r / ob * 0.9 + 4, t * 0.01) + 0.45)) : 1); if (q > 0.02) { const S_ = on.acqua ? C : D; S_[k] += (max(S_[k], q) - S_[k]) * min(1, dt / 2); const ui = j * (nr + 1) + i + 1; if (x > -2 && !on.coltre) u[ui] += (vb * q - u[ui]) * min(1, dt / 3); } }
        // espandendosi salendo la stessa massa si dirada
        const di = 1 - lim(dt * wc[k] / this.atm.scala * 0.3, -0.02, 0.1); D[k] *= di; C[k] *= di;
        if (e.cade) { M[k] *= 1 - dt / (e.evapora || 1e9); if (j === 0) M[k] *= 1 - min(0.9, dt * abs(e.cade) / dz * 2); }
        // colonna di polvere: il suolo arroventato e il vento di richiamo la tengono alimentata
        if (e.gambo && z < e.gambo.h && r < e.gambo.r) { const q = sm(1, 0.6, r / e.gambo.r) * exp(-t / e.gambo.dura) * (0.7 + this.rumore(r / e.gambo.r * 5, t / 4)); if (q > 0.02) { b[k] = max(b[k], e.gambo.b * q); D[k] = max(D[k], min(1, 1.3 * q)); } }
      }
    }
    // spinta e carico sulle facce verticali; un po' di disordine, perché nessuna esplosione vera è liscia
    const ag = e.agita ?? 0.5; let gu = 0, g0 = 0, g1 = 1;  if (e.meta && this.ultima) { const m = this.ultima, h = e.meta(t), v = (e.meta(t + 0.5) - h) * 2, ta = 3 + 0.12 * t; gu = lim((v + (h - m.cima) / ta - (this.wtesta ?? v)) / (1 + 0.06 * t), -14, 24); g0 = m.cima - m.testa * 2.2; g1 = m.cima - m.testa * 1.2; }
    for (let j = 1; j < nz; j++) for (let i = 0; i < nr; i++) { const k = j * nr + i, B = 0.5 * (b[k] + b[k - nr]), m = e.cade ? max(0, 0.5 * (M[k] + M[k - nr])) : 0, c = min(1, (T[k] + D[k] + C[k]) * 3); let a = (B > 0 ? B / (1 + B / 30) : B) ; a = (a - G * m) / (1 + m); if (gu) a += gu * c * sm(g0, g1, (j + 0.5) * dz); if (c > 0.02) a += this.rumore(i * 0.23, j * 0.23 + t * 0.15) * ag * 2 * c * min(4, 0.4 + abs(B)); w[k] += dt * a; }
    // arrivata all'aria stabile la testa smette di salire e si apre di lato: una corrente di gravità che qui è guidata verso la larghezza delle foto
    if (e.apre && this.ultima && t > 20) { const m = this.ultima, s = lim((e.apre(t) / m.testa - 1) * 0.5, 0, 1) * e.forza * dt, zc = m.cima - m.testa * 0.6; if (s > 0) for (let j = 1; j < nz; j++) { const z = j * dz - zc, q = sm(-1.5, -0.6, z / m.testa) * sm(1.3, 0.9, z / m.testa); if (q > 0) for (let i = 0; i < nr; i++) { const r = i * dr, g = q * sm(1.5, 1, r / m.testa) * s; this.u[j * (nr + 1) + i] += g * r; this.w[j * nr + i] -= 2 * g * z; } } }
    // ai margini, e sopra la nube, le onde dell'aria si smorzano invece di tornare indietro
    { const { b, u, w, D, C, T } = this, top = (this.ultima?.cima || 1e9) * 1.35; for (let j = 0, k = 0; j < nz; j++) { const z = (j + 0.5) * dz, a = sm(0.8, 1, j / nz) * 0.25; for (let i = 0; i < nr; i++, k++) { const q = min(0.8, dt * max(a, sm(0.85, 1, i / nr) * 0.15)); if (q > 0) { const f = 1 - q; b[k] *= f; w[k + nr] *= f; u[j * (nr + 1) + i + 1] *= f; } } } }
    if (e.trascina) this.ingrossa(dt, e.trascina);
    if (e.misto) this.diffondi(dt, e.misto);
    if (e.sorgente) e.sorgente(this, dt);
    this.pressione(); this.t += dt;
  }
  // Aria inghiottita dalla turbolenza (Morton, Taylor e Turner, 1956): la nube che sale si allarga in proporzione alla strada fatta.
  // È un volume che entra nella testa della nube: la pressione lo distribuisce, la spinta si diluisce, le goccioline no.
  ingrossa(dt, a) {
    const { nr, nz, D, C, T, b, wc } = this, m = this.ultima || { lato: this.dr * 20, cima: this.dz * 20 }, E = (this.E ||= new Float32Array(nr * nz)), V = max(this.vmed || 1, 1), R = max(m.lato, this.dr * 4), q = 3 * a * V / R, giu = m.cima - 2.4 * R;
    for (let j = 0, k = 0; j < nz; j++) { const z = (j + 0.5) * this.dz, y = sm(giu, giu + R * 0.9, z); for (let i = 0; i < nr; i++, k++) { const v = q * y * min(1, (D[k] + C[k] + T[k]) * 4) * sm(0, V, wc[k] + V * 0.6); E[k] = v; if (v) { b[k] *= 1 - min(0.3, v * dt); T[k] *= 1 - min(0.3, v * dt * 0.5); } } }
  }
  // I vortici più piccoli della griglia, e quelli che in simmetria non possono nascere, mescolano: viscosità turbolenta
  // proporzionale a larghezza e velocità della nube, dove la nube c'è.
  diffondi(dt, c) {
    const { nr, nz, dr, dz, u, w } = this, nu = nr + 1, m = this.ultima ||= { lato: dr * 8, cima: dz * 99 }, V = (this.vmed ||= 50), K = c * min(m.lato, m.cima) * V, giri = min(8, max(1, Math.ceil(K * dt / (min(dr, dz) ** 2 * 0.2)))), h = dt / giri, kr = min(0.2, K * h / (dr * dr)), kz = min(0.2, K * h / (dz * dz)), o = this.q2, { D, C, T } = this;
    const g = this.maschera ||= new Float32Array(nr * nz); for (let k = 0; k < g.length; k++) g[k] = min(1, (D[k] + C[k] + T[k]) * 9);
    for (let giro = 0; giro < giri; giro++) {
    for (const [a, f] of [[this.b, 1], [this.T, 0.8], [D, 0.8], [C, 0.8]]) { const x = kr * f, y = kz * f; for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nr; i++, k++) { const v = a[k], e = i < nr - 1 ? a[k + 1] : v, l = i ? a[k - 1] : v, s = j < nz - 1 ? a[k + nr] : v, d = j ? a[k - nr] : v; o[k] = v + g[k] * (x * ((i + 1) * (e - v) - i * (v - l)) / (i + 0.5) + y * (s + d - 2 * v)); } a.set(o); }
    const U = this.u1, W = this.w1; U.set(u); W.set(w);
    for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nr; i++) { const k = j * nu + i, v = U[k], q = g[j * nr + i]; u[k] = v + q * (kr * ((i + 0.5) * (U[k + 1] - v) - (i - 0.5) * (v - U[k - 1])) / i - kr * v / (i * i) + kz * (U[k + nu] + U[k - nu] - 2 * v)); }
    for (let j = 1; j < nz; j++) for (let i = 0; i < nr - 1; i++) { const k = j * nr + i, v = W[k], q = g[k]; w[k] = v + q * (kr * ((i + 1) * (W[k + 1] - v) - i * (v - (i ? W[k - 1] : v))) / (i + 0.5) + kz * (W[k + nr] + W[k - nr] - 2 * v)); }
    }
  }
  // estensione della nube, per allargare la griglia
  misura() { const { nr, nz, D, C, T, M } = this; let top = 0, lar = 0, tutto = 0; const L = (this.L_ ||= new Int32Array(nz)); L.fill(0); for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nr; i++, k++) if (D[k] + C[k] + T[k] * 0.5 + min(M[k], 1) * 0.3 > 0.04) { top = j; if (i > L[j]) L[j] = i; if (i > tutto) tutto = i; if (i > lar && (j > nz * 0.07 || i < nr * 0.7)) lar = i; } let v = 0, p = 0; for (let k = 0; k < D.length; k += 3) { const q = D[k] + C[k] + T[k]; if (q > 0.1) { v += abs(this.wc[k]) + abs(this.uc[k]); p++; } } this.vmed = p ? v / p : 20; let testa = 0; for (let j = top * 0.45 | 0; j <= top; j++) testa = max(testa, L[j]); { let a = 0, c = 0; const da = max(0, top - Math.ceil(testa * this.dr / this.dz * 1.6)); for (let j = da; j <= top; j++) for (let i = 0; i <= testa; i++) { const k = j * nr + i, q = min(1, D[k] + C[k] + T[k]) * (i + 0.5); a += q; c += q * this.wc[k]; } this.wtesta = a ? c / a : 0; } return this.ultima = { testa: (testa + 1) * this.dr, tutto: (tutto + 1) * this.dr, cima: (top + 1) * this.dz, lato: (lar + 1) * this.dr, j: top / nz, i: lar / nr }; }
  massima() { let m = 1; for (const a of [this.u, this.w]) for (let k = 0; k < a.length; k++) if (abs(a[k]) > m) m = abs(a[k]); return m; }
  allarga(kr, kz) {
    const { nr, nz } = this; for (const k of ['b', 'T', 'D', 'C', 'M']) { const a = this[k], o = this[k + '1']; for (let j = 0; j < nz; j++) for (let i = 0; i < nr; i++) { const x = (i + 0.5) * kr - 0.5, y = (j + 0.5) * kz - 0.5; o[j * nr + i] = x > nr - 1 || y > nz - 1 ? (k === 'b' ? 0 : 0) : this.campione(a, x, y); } this[k] = o; this[k + '1'] = a; }
    const u = this.u1, w = this.w1, nu = nr + 1; for (let j = 0; j < nz; j++) for (let i = 0; i < nu; i++) { const x = i * kr, y = (j + 0.5) * kz - 0.5, q = max(1, x / nr); u[j * nu + i] = this.campione(this.u, x, y, nu, nz) / (q * q * q) * (y > nz - 1 ? 0.5 : 1); }
    for (let j = 0; j <= nz; j++) for (let i = 0; i < nr; i++) { const x = (i + 0.5) * kr - 0.5, y = j * kz, q = max(1, y / nz, x / nr); w[j * nr + i] = this.campione(this.w, x, y, nr, nz + 1) / (q * q * q); }
    [this.u, this.u1] = [u, this.u];[this.w, this.w1] = [w, this.w]; this.dr *= kr; this.dz *= kz; this.E = null; this.pressione();
  }
}
