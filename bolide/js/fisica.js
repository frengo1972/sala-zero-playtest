// Fisica dell'impatto. Solo funzioni pure: si prova con Node, senza browser.
// Fonti: Collins, Melosh e Marcus (2005) per cratere, palla di fuoco, sisma, sovrapressione; Chyba e altri (1993) per
// l'allargamento dei frammenti; Housen e Holsapple (2011) per la velocità dei detriti; Ward e Asphaug (2000) per le onde.
const { PI, sin, cos, min, max, sqrt, exp, log, log10, hypot, abs, cbrt } = Math;
export const G = 9.81, RT = 6.371e6, P0 = 101325, C0 = 340, KT = 4.184e12, MT = 4.184e15;

// densità kg/m³ e resistenza Pa. La resistenza cresce con la densità; i valori delle rocce sono tarati su Čeljabinsk.
export const MATERIE = {
  ghiaccio: { nome: 'Cometa (ghiaccio)', rho: 1000, Y: 2e4, largo: 7 },
  porosa: { nome: 'Roccia porosa', rho: 2000, Y: 1e6, largo: 5 },
  roccia: { nome: 'Roccia compatta', rho: 3300, Y: 3e6, largo: 4 },
  ferro: { nome: 'Ferro', rho: 7800, Y: 5e7, largo: 1.8 },
};
export const SUOLI = {
  roccia: { rho: 2500, k: 1.161, mu: 0.41, acqua: 0 },
  mare: { rho: 1025, k: 1.365, mu: 0.55, acqua: 1 },
};

// Aria: atmosfera standard, logaritmo della densità interpolato tra quote note (km).
const QA = [0, 5, 11, 20, 32, 47, 60, 71, 86, 100, 120, 160], DA = [1.225, 0.7364, 0.3639, 0.0889, 0.01355, 1.43e-3, 3.1e-4, 6.4e-5, 6.96e-6, 5.6e-7, 2.2e-8, 1.2e-9].map(log);
export function aria(h) { h = max(0, h) / 1000; let i = 0; while (i < QA.length - 2 && h > QA[i + 1]) i++; return exp(DA[i] + (DA[i + 1] - DA[i]) * (h - QA[i]) / (QA[i + 1] - QA[i])); }

// Il vapore fa da schermo: il calore che arriva alla roccia non supera quello di un gas a 25 000 K (Chyba e altri, 1993). Qui in kg/(m²·s).
const FLUSSO = 5.67e-8 * 25000 ** 4 / 8e6;
// Discesa nell'aria. Punti del percorso: t (s, zero allo scoppio o al suolo), h, x (distanza a terra dal punto finale), v, r, m, q (J per metro).
export function ingresso({ L, rho, Y, v, ang, largo = 5 }) {
  const th = ang * PI / 180, r0 = L / 2, m0 = rho * PI / 6 * L ** 3, E0 = 0.5 * m0 * v * v;
  let h = 1.2e5, s = 0, V = v, m = m0, r = r0, dr = 0, t = 0, rotto = 0, hRotto = 0, a = th, mPicco = 0, hPicco = 0, vPicco = v, mFine = m0;
  const P = []; let quota = 0, prossimo = 0, scoppiato = false, radente = false, hMin = h;
  for (let i = 0; i < 4e5 && h > 0; i++) {
    const d = aria(h), H = 7200, A = PI * r * r, dt = min(0.04 * H / (V * max(sin(a), 0.03)), rotto ? 0.06 * r / max(dr, 1) : 1, 0.5), Cd = rotto ? 1.7 : 1.2;
    const pr = d * V * V;
    if (!rotto && pr > Y) { rotto = 1; hRotto = h; }
    const dv = 0.5 * Cd * pr * A / m, sig = 1.1e-8, dm = min(sig * Cd * 0.5 * d * A * V ** 3, FLUSSO * A, 0.25 * m / dt);
    // dopo la rottura i pezzi si allargano spinti dalla pressione frontale
    if (rotto) { dr += dt * Cd * pr / (3.4 * rho * r); r = min(r + dr * dt, largo * r0 * cbrt(m / m0) + 1e-3); } else r = r0 * cbrt(m / m0);
    const E1 = 0.5 * m * V * V, V1 = max(V - (dv - G * sin(a)) * dt, 60), m1 = m - dm * dt, passo = V * dt;
    const q = max(0, E1 - 0.5 * m1 * V1 * V1) / passo;
    if (q * sin(a) > mPicco) { mPicco = q * sin(a); hPicco = h; vPicco = V; }
    if (t >= prossimo || h < 200) { P.push({ t, h, s, v: V, r, m, q }); prossimo = t + max(0.02, min(0.08, 600 / V)); }
    a += dt * cos(a) * (G / V - V / (RT + h)); quota = h; h -= V * sin(a) * dt; s += V * cos(a) * dt * RT / (RT + h); t += dt; V = V1; m = m1;
    // troppo radente e veloce: attraversa l'aria alta e torna nello spazio
    hMin = min(hMin, h); if (h > 1.25e5 && a < 0) { radente = true; hPicco = hMin; break; }
    if (V < 0.12 * v && rotto || m < 1e-3 * m0) { scoppiato = true; break; }
  }
  const resto = h <= 0 ? min(1, 0.5 * m * V * V / E0) : 0;
  // Scoppio in aria se quasi tutta l'energia resta in quota. Altrimenti ciò che arriva a terra scava il cratere.
  const inAria = radente || scoppiato || resto < 0.06;
  let fine = P.length - 1; if (inAria) fine = max(1, P.findIndex(p => p.h <= hPicco + 30));
  const T = P[fine], tt = inAria ? T.t : t, ss = inAria ? T.s : s, orlo = P.map(p => ({ ...p, t: p.t - tt, x: ss - p.s }));
  if (!inAria) orlo.push({ t: 0, h: 0, x: 0, v: V, r, m, q: P[P.length - 1].q });
  return { E0, m0, inAria, radente, persa: 1 - m * V * V / (m0 * v * v), hScoppio: inAria ? hPicco : 0, hRotto, vSuolo: inAria ? 0 : V, mSuolo: inAria ? 0 : m, rSuolo: r, resto, percorso: orlo, durata: tt };
}

// Sovrapressione (Pa) a distanza d dal punto sotto lo scoppio, energia E (J), quota z.
// Curva di Collins per lo scoppio a terra. Per lo scoppio in quota si applica la similitudine di Sachs: conta la pressione
// media tra le due quote, l'onda perde ampiezza scendendo nell'aria densa e raddoppia riflettendosi sul suolo.
const pressioneAria = h => P0 * exp(-h / 7300);
export function sovrapressione(d, E, z = 0) {
  const s = sqrt(pressioneAria(z) / P0), r = max(hypot(d, z), 1) * cbrt(s) / cbrt(E / KT), q = 290 / r;
  return 75000 * q / 4 * (1 + 3 * q ** 1.3) * sqrt(s) * (1 + min(1, z / 3000));
}
export const vento = p => 5 * p / (7 * P0) * C0 / sqrt(1 + 6 * p / (7 * P0));
// Tempo d'arrivo dell'onda d'urto: integrale di 1/U lungo il raggio. Tabella raggio → tempo, con l'inversa.
export function fronte(E, z = 0, rMax = 2e6) {
  const R = [0], T = [0], r0 = max(z, 3 * cbrt(E / KT)); let r = r0 * 0.02, t = 0, p = 0; R.push(r);
  const U = q => C0 * sqrt(1 + 6 * min(sovrapressioneLibera(q, E), 4e8) / (7 * P0)); t = r / U(r) * 0.4; T.push(t);
  for (let i = 0; i < 260 && r < rMax; i++) { const n = r * 1.06; p = (n - r) / U((n + r) / 2); r = n; t += p; R.push(r); T.push(t); }
  const interp = (X, Y, x) => { if (x <= 0) return 0; let a = 0, b = X.length - 1; if (x >= X[b]) return Y[b] + (x - X[b]) * (Y[b] - Y[b - 1]) / (X[b] - X[b - 1]); while (b - a > 1) { const c = (a + b) >> 1; X[c] > x ? b = c : a = c; } return Y[a] + (Y[b] - Y[a]) * (x - X[a]) / (X[b] - X[a]); };
  return { raggio: t => interp(T, R, t), arrivo: r => interp(R, T, r) };
}
// vicino all'origine la formula di Collins è troppo bassa: si aggiunge il termine di Sedov, p ~ E/r³
const sovrapressioneLibera = (r, E) => { const k = cbrt(E / KT), q = r / k; return 75000 * 290 / (4 * q) * (1 + 3 * (290 / q) ** 1.3) + 0.12 * E / r ** 3; };

// Cratere. D transitorio e finale, profondità, orlo, tempi.
export function cratere({ m, v, ang, rho }, suolo) {
  if (!m || v < 300) return null;
  const L = cbrt(6 * m / (PI * rho)), s = SUOLI[suolo], th = max(ang, 5) * PI / 180;
  const Dt = s.k * cbrt(rho / s.rho) * L ** 0.78 * v ** 0.44 * G ** -0.22 * cbrt(sin(th)), Dc = 3200;
  const semplice = Dt * 1.25 < Dc || s.acqua, D = s.acqua ? Dt : semplice ? 1.25 * Dt : 1.17 * Dt ** 1.13 / Dc ** 0.13, orlo = s.acqua ? 0.06 * Dt : 0.07 * Dt ** 4 / D ** 3;
  // semplice: cavità a scodella con la lente di breccia sul fondo; complesso: poco profondo con rilievo al centro
  const dT = Dt / 2.828, prof = s.acqua ? dT : semplice ? 0.196 * D : 0.4 * (D / 1000) ** 0.3 * 1000;
  return { Dt, D, dT, prof, orlo, semplice, L, tempo: 0.54 * sqrt(Dt / G), assesta: semplice ? 0.6 * sqrt(Dt / G) : 2.2 * sqrt(D / G), acqua: s.acqua, mu: s.mu };
}
export const spessoreDetriti = (c, r) => c.Dt ** 4 / (112 * max(r, c.D / 2) ** 3);
// Velocità dei detriti lanciati a distanza x dal centro: legge di potenza di Housen e Holsapple, che si annulla all'orlo.
export function lancio(c, x) { const R = c.Dt / 2, u = max(x / R, 0.02); return 0.85 * sqrt(G * R) * u ** (-1 / c.mu) * max(0, 1 - u ** 3) ** 0.8 + 0.12 * sqrt(G * R); }

// Tutto insieme.
export function impatto({ L, materia = 'roccia', v, ang, suolo = 'roccia', fondale = 4000, rho, Y }) {
  const M = MATERIE[materia]; const largo = M.largo; rho ??= M.rho; Y ??= M.Y;
  const e = ingresso({ L, rho, Y, v, ang, largo }), E = e.E0, Es = e.inAria ? 0 : E * e.resto, Eo = e.radente ? max(E * e.persa, 1e6) : e.inAria ? E : max(Es, 0.3 * E);
  const c = e.inAria ? null : cratere({ m: e.mSuolo, v: e.vSuolo, ang, rho }, suolo);
  // In mare: se la cavità tocca il fondo, scava anche quello.
  let fondo = null; if (c?.acqua) { const w = exp(-3 * 1000 * 0.877 * fondale / (2 * rho * c.L * sin(max(ang, 5) * PI / 180))), vf = e.vSuolo * w; if (vf > 1500) fondo = cratere({ m: e.mSuolo, v: vf, ang, rho }, 'roccia'); }
  const bassofondo = fondo && fondale < c.dT * 0.1, cr = bassofondo ? fondo : c; // un mare sottile rispetto alla cavità non cambia il cratere
  const Rf = 0.002 * cbrt(Eo), f = fronte(Eo, e.hScoppio);
  const raggioPer = p => { if (sovrapressione(1, Eo, e.hScoppio) < p) return 0; let a = 1, b = 2e7; for (let i = 0; i < 60; i++) { const k = sqrt(a * b); sovrapressione(k, Eo, e.hScoppio) > p ? a = k : b = k; } return a; };
  return { E, Mt: E / MT, Es, Eo, ingresso: e, cratere: cr, fondo: bassofondo ? null : fondo, bassofondo: !!bassofondo, Rf, fronte: f, L, v, ang, rho, suolo, fondale,
    magnitudo: Es > 1e10 ? 0.67 * log10(Es) - 5.87 : 0, ogni: 109 * (E / MT) ** 0.78,
    p: d => sovrapressione(d, Eo, e.hScoppio), raggioPer, alberi: raggioPer(pressionePer(35)), vetri: raggioPer(1500), case_: raggioPer(38500), torri: raggioPer(273000),
    calore: d => { const D = hypot(d, e.hScoppio); const oltre = Rf - RT * (1 - cos(d / RT)); return oltre < 0 ? 0 : 0.003 * Eo / (2 * PI * D * D); },
    onda: c?.acqua ? d => min(min(c.Dt / 14.1, fondale) * min(1, 0.75 * c.Dt / max(d, 1)), 0.14 * c.Dt) : null,
    sisma: d => d / 5000, cima: cima(Eo) };
}
export function pressionePer(w) { let a = 1, b = 1e7; for (let i = 0; i < 60; i++) { const k = sqrt(a * b); vento(k) < w ? a = k : b = k; } return a; }
// Quota della nube a fungo (m), dai dati delle esplosioni: 1 kt → 3 km, 20 kt → 10 km, 1 Mt → 21 km, 50 Mt → 60 km.
export function cima(E) { const k = log10(max(E / KT, 1e-4)), X = [-4, 0, 1.3, 3, 4.18, 4.7], Y = [90, 3000, 9500, 21000, 37000, 60000].map(log); let i = 0; while (i < 4 && k > X[i + 1]) i++; return min(1.2e5, exp(Y[i] + (Y[i + 1] - Y[i]) * (k - X[i]) / (X[i + 1] - X[i]))); }

// ---- cratere nel tempo: scarto di quota rispetto al terreno, a distanza r dal centro e tempo t
export function profilo(c, r, t) {
  const Rt = c.Dt / 2, R = c.D / 2, k = min(1, max(0, t / c.tempo)) ** 0.4, Rk = Rt * max(k, 1e-3), dk = c.dT * k;
  const x = r / Rk, cav = x < 1.0 ? -dk * (1 - x * x) : 0, bordo = c.orlo * 1.15 * k * exp(-(((r - Rk * 1.04) / (0.16 * Rk)) ** 2)) * (r > Rk * 0.9 ? 1 : 0.0);
  const ap = cav + bordo; if (t < c.tempo) return ap;
  const u = min(1, (t - c.tempo) / c.assesta), s = u * u * (3 - 2 * u); return ap * (1 - s) + finale(c, r) * s + (c.semplice ? 0 : 0.35 * c.prof * exp(-((r / (0.2 * R)) ** 2)) * sin(PI * u) * (1 - u) * 1.6);
}
export function finale(c, r) {
  const R = c.D / 2, x = r / R, est = c.orlo * max(x, 1) ** -3.2;
  if (c.acqua) return 0;
  if (c.semplice) { if (x >= 1) return est; const f = -c.prof + c.orlo, fondo = 0.22; const y = max(0, (x - fondo) / (1 - fondo)); return f + (c.orlo - f) * y ** 1.75; }
  if (x >= 1) return est;
  // pianoro, terrazze sui fianchi, picco o anello centrale
  const f = -c.prof + c.orlo, y = max(0, (x - 0.62) / 0.38), t = y + 0.045 * sin(y * 18.85), picco = c.D < 5e4 ? 0.55 * c.prof * exp(-((x / 0.17) ** 2)) : 0.45 * c.prof * exp(-(((x - 0.33) / 0.1) ** 2));
  return f + (c.orlo - f) * max(0, t) ** 1.4 + picco;
}

// ---- onde: somma di Bessel con dispersione, ω² = g·k·tanh(k·H). La cavità si riempie, rimbalza e diventa un treno d'onde.
const J0 = x => { x = abs(x); if (x < 8) { const y = x * x; return (57568490574 + y * (-13362590354 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 + y * -184.9052456))))) / (57568490411 + y * (1029532985 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y))))); } const z = 8 / x, y = z * z, w = x - 0.785398164; return sqrt(0.636619772 / x) * (cos(w) * (1 + y * (-0.1098628627e-2 + y * (0.2734510407e-4 + y * -0.2073370639e-5))) - z * sin(w) * (-0.1562499995e-1 + y * (0.1430488765e-3 + y * -0.6911147651e-5))); };
// Sezione della cavità in unità di profondità: scodella e bordo sollevato con lo stesso volume.
export const cavita = x => { if (x < 1) return x * x - 1; const s = (x - 1) / 0.2; return 0.3285 * s * exp(1 - s); };
export class Onde {
  constructor(c, H, nr = 512, nk = 220) {
    Object.assign(this, { nr, nk, c }); const Rc = c.Dt / 2, d = min(c.dT, H), a = this.A = new Float32Array(nk), w = this.w = new Float32Array(nk), dk = 0.05 / Rc * (220 / nk);
    this.Rmax = Rc * 26; const F = this.F = new Float32Array(nr * nk); this.r = Float32Array.from({ length: nr }, (_, i) => this.Rmax * (i / (nr - 1)) ** 2);
    // cavità parabolica; l'acqua spostata sta tutta nel bordo rialzato
    const N = 260, Re = Rc * 3;
    for (let j = 0; j < nk; j++) { const k = (j + 0.5) * dk; let s = 0; for (let i = 0; i < N; i++) { const q = (i + 0.5) / N * Re; s += d * cavita(q / Rc) * J0(k * q) * q * Re / N; } a[j] = s * k * dk * exp(-((j / nk) ** 4) * 3); w[j] = sqrt(G * k * Math.tanh(k * H)); for (let i = 0; i < nr; i++) F[i * nk + j] = J0(k * this.r[i]); }
    this.h = new Float32Array(nr); this.co = new Float32Array(nk);
  }
  // t dal momento di massima apertura
  calcola(t) { const { nr, nk, F, A, w, h, co } = this; for (let j = 0; j < nk; j++) co[j] = A[j] * cos(w[j] * t) * exp(-t * w[j] * 0.004); for (let i = 0; i < nr; i++) { let s = 0; const o = i * nk; for (let j = 0; j < nk; j++) s += F[o + j] * co[j]; h[i] = s; } return h; }
}
