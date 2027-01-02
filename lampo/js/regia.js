// Il copione: dove sono aerei, ordigni e missili in ogni istante, e da dove li guarda la regia. Solo funzioni di t.
import { SITI } from './siti.js';
import { RT } from './fisica.js';
const { PI, sin, cos, sqrt, exp, max, min, hypot, atan2, abs, tan, floor, log } = Math, lim = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, f) => a + (b - a) * f, liscio = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const piu = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), caso = i => { const x = sin(i * 127.1 + 3.7) * 43758.5453; return x - floor(x); };
export const VISTE = ['Regia', 'Panorama', 'Testimone', 'Dall’aereo', 'Dallo spazio', 'Dall’alto', 'Segui l’ordigno', 'Cratere', 'Una casa', 'Il giorno dopo'];

// una casa da vicino: la camera sta di tre quarti dal lato dello scoppio, poco più in alto del colmo
export const primoPiano = (S, t) => { const c = S.casa; return { id: 'casa', tipo: 'guarda', nome: 'Una casa', q: c.q, h: c.h, verso: c.verso, fov: c.fov, tieni: 1, casa: 1 }; };
// ---------- inquadrature dopo lo scoppio, valide per ogni caso
function dopo(k, t, S, sito, x) {
  const { m, testimone } = x, yt = x.vista?.a ?? sito.guarda;
  const acq = S.modo === 'acqua' ? Math.cbrt(S.kt / 23) : 0, terra = S.modo === 'terra' ? S.cratere.D : 0, top = max(m.cima, S.quotaPalla + S.Rb * 1.4, 300, acq * 1500, terra * 1.6), yaw = sito.guarda, g = max(t, 0);
  switch (k) {
    case 'Testimone': return { id: k, tipo: 'guarda', q: [sin(yt) * testimone, cos(yt) * testimone], h: (sito.citta === 'oggi' ? 90 : sito.citta ? 30 : 12) + (x.vista?.h || 0), verso: [0, max(top * 0.45, testimone * 0.06), 0], fov: 62, tieni: 1 };
    case 'Dall’alto': return { id: k, p: [0, 0, 0], yaw, alza: 1.3, alta: max(S.case_ * 2.6, m.tutto * 2.4, (S.cratere?.D || 0) * 3, 4000), fov: 40 };
    case 'Dallo spazio': { // dall'orbita, con l'orizzonte in alto nell'inquadratura
      const Q = 6.4e5, H = 2.9e5, y = yaw + 0.7 + g * 0.0003, an = lim(2.2 * atan2(max(top, m.tutto * 1.6, 9000), 7e5) * 180 / PI * 2.1, 13, 34) * (1 - 0.5 * (x.stringe || 0)); return { id: k, tipo: 'guarda', q: [sin(y) * Q, cos(y) * Q], h: H, verso: [0, 7e5 * tan(an * 0.33 * PI / 180), 0], fov: an, spazio: 1 }; }
    case 'Dall’aereo': { const D = max(16000, top * 1.5, m.tutto * 3.4); return { id: k, tipo: 'guarda', q: [sin(yaw + 0.9 + g * 0.0009) * D, cos(yaw + 0.9 + g * 0.0009) * D], h: 9400, verso: [0, top * 0.5, 0], fov: lim(2 * atan2(top * 0.62, hypot(D, top * 0.3)) * 180 / PI * 1.15, 30, 60) }; }
    case 'Una casa': return primoPiano(S, t);
    case 'Cratere': return { id: k, p: [0, 0, 0], yaw: yaw + g * 0.0006, alza: 0.72, dist: S.cratere.D * 2.3, fov: 40 };
  }
  return { id: k, p: [0, top * 0.47, 0], yaw, alza: sito.basso && top < 9000 ? mix(sito.basso, 0.035, liscio(4500, 9000, top)) : 0.035, alta: max(top * 1.14, sito.largo || 0), larga: max(m.tutto * 2.3, S.Rb * 2.3, acq * 4200, terra * 4), fov: 27, tieni: 1 };
}
// volo basso sulle macerie, a cielo limpido: partenza, arrivo, punto guardato, apertura
const VOLI = { hiroshima: [[1250, 210, 900], [-42, 27, -22], [-108, 13, -89], 50], nagasaki: [[1150, 230, 520], [585, 52, -170], [455, 12, -290], 46], newyork: [[-1700, 330, 4300], [-950, 150, 2050], [150, 25, 1150], 50] };
function rovine(t, S, sito) { const [a, b, c, fov] = VOLI[sito.file], k = liscio(-4, 27, t - S.dopo), o = [0, 1, 2].map(i => mix(a[i], b[i], i === 1 ? k ** 0.8 : k)); return { id: 'rovine', tipo: 'guarda', q: [o[0], o[2]], h: o[1], verso: c, fov }; }
function montaggio(t, S, sito, x) { // la regia dopo lo zero
  const citta = sito.citta && S.modo !== 'acqua', r = S.case_ * 0.55, rp = min(r, S.torri * (sito.citta === 'oggi' ? 0.92 : 1.4)), ap = S.fronte.arrivo(hypot(rp, S.z)), ar = S.fronte.arrivo(hypot(r, S.z)), fa = S.tP * 0.8 + 1.5;
  if (S.casa && t > (S.casa.sola ? 0 : S.casa.arrivo - 0.6) && t < S.casa.arrivo + (S.casa.sola ? 7 : 3.4)) return primoPiano(S, t);
  // da vicino: il fronte arriva sugli edifici, li sfonda e la polvere li copre
  if (citta && S.case_ > 300 && t > max(fa * 0.8, ap - 0.7) && t < max(ap + 7.5, fa + 5.5)) { const y = { newyork: 0.12, nagasaki: 3.0 }[sito.file] ?? 0.9, e = [sin(y), cos(y)], g = t - ap, oggi = sito.citta === 'oggi', w = oggi ? 520 : 300, q = oggi ? 560 : 330; return { id: 'palazzi', tipo: 'guarda', q: [e[0] * (rp + q) + e[1] * (w - g * 6), e[1] * (rp + q) - e[0] * (w - g * 6)], h: oggi ? 300 : 95, verso: [e[0] * rp * 0.9, oggi ? 95 : 12, e[1] * rp * 0.9], fov: 52 }; }
  if (citta && t > fa && t < max(ar + 6, fa + 5)) { const y = 0.25, D = r + 2600; return { id: 'urto', tipo: 'guarda', q: [sin(y) * D, cos(y) * D], h: 620, verso: [sin(y) * r * 0.35, mix(260, S.quotaPalla * 0.45, 0.6), cos(y) * r * 0.35], fov: 60 }; }
  const g = S.coperto ? 10 : 14;
  if (!citta && t > fa + 1 && t < g && !S.coperto) { const d = max(S.case_ * 2.1, S.Rb * 9); return { ...dopo('Testimone', t, S, sito, { ...x, testimone: d }), id: 'terra', verso: [0, max(x.m.cima, S.quotaPalla) * 0.55, 0], fov: 50 }; }
  if (S.modo === 'terra' && t < 5.5) return { ...dopo('', t, S, sito, x), id: 'cupola', p: [0, 70, 0], alza: 0.06, alta: S.cratere.D * 0.9, larga: S.cratere.D * 2.6, fov: 30 };
  if (S.coperto) return t > 26 && t < 70 ? { ...dopo('', t, S, sito, x), id: 'alta', yaw: sito.guarda + 1.1, alza: 0.32, fov: 34 } : t > 200 && S.modo === 'terra' ? dopo('Cratere', t, S, sito, x) : { ...dopo('', t, S, sito, x), id: 'largo' };
  if (t > 48 && t < 110) return dopo('Dall’aereo', t, S, sito, x);
  if (t > 110 && t < 270) return dopo('Dallo spazio', t, S, sito, { ...x, stringe: liscio(130, 230, t) });
  if (t > 430 && S.case_ > 400 && !sito.mare) return dopo('Dall’alto', t, S, sito, x);
  return { ...dopo('', t, S, sito, x), id: t < g ? 'largo' : t < 60 ? 'sale' : 'fine' };
}
const avvicina = (id, p, yaw, alza, dist, fov = 40, x = {}) => ({ id, p, yaw, alza, dist, fov, libera: 1, segue: 1, ...x });

// ---------- sgancio dall'aereo
function aereo(S, sito, tu) {
  const H = tu ? 10500 : 9450, V = tu ? 215 : 152, z = S.z, caduta = tu ? 188 : sqrt(2 * (H - z) / 9.81) * 1.045, a = sito.guarda + 1.9, dir = [sin(a), 0, cos(a)], lat = [dir[2], 0, -dir[0]];
  // Caduta integrata: la bomba lascia il vano con la velocità dell'aereo, poi contano solo peso e resistenza dell'aria.
  // X: metri percorsi in avanti dallo sgancio, Y: metri caduti. La resistenza (o la tela del paracadute) è tarata sul tempo di caduta storico.
  const VX = tu ? 0.6 : 4.3, VY = tu ? -1.1 : -0.42, DT = 0.05, quotaB = H + VY, apre = s => tu ? liscio(1.2, 2.2, s) * 0.02 + liscio(3.2, 8.5, s) * 0.98 : 0;
  const lancia = k => { const P = [[0, 0, V, 0]]; let x = 0, y = 0, vx = V, vy = 0; for (let s = DT; s < 260; s += DT) { const ro = exp(-(quotaB - y) / 8300), c = (tu ? 2e-5 + k * apre(s) : k) * ro, v = hypot(vx, vy); vx -= c * v * vx * DT; vy += (9.81 - c * v * vy) * DT; x += vx * DT; y += vy * DT; P.push([x, y, vx, vy]); if (quotaB - y <= z) break; } return P; };
  let k0 = 0, k1 = tu ? 0.2 : 3e-4; for (let i = 0; i < 26; i++) { const m = (k0 + k1) / 2; (lancia(m).length - 1) * DT < caduta ? k0 = m : k1 = m; } const T = lancia((k0 + k1) / 2), cadi = s => { const q = lim(s / DT, 0, T.length - 1.001), i = floor(q), f = q - i; return T[i].map((v, j) => mix(v, T[i + 1][j], f)); }, avanti = T[T.length - 1][0] + VX;
  // rotta: dritta fino allo sgancio, poi la virata di 155° in picchiata che portò via l'Enola Gay; il Tupolev tirò dritto
  const tab = []; { let x = 0, y = 0, q = 0; for (let s = 0; s <= 240; s += 0.25) { tab.push([x, y, q]); const giro = tu ? 0 : 155 * PI / 180 * liscio(5, 33, s); q = giro; x += cos(q) * V * 0.25; y += sin(q) * V * 0.25; } }
  const volo = s => { if (s < 0) return [s * V, 0, 0, 0, 0]; const i = min(tab.length - 2, s * 4 | 0), f = s * 4 - i, A = tab[i], B = tab[i + 1]; return [mix(A[0], B[0], f), mix(A[1], B[1], f), mix(A[2], B[2], f), tu ? 0 : sin(PI * lim((s - 4) / 31)) ** 0.8 * 1.02, tu ? 0 : 520 * liscio(5, 37, s)]; };
  const suT = (x, y, h) => { const p = [dir[0] * x + lat[0] * y, h, dir[2] * x + lat[2] * y]; p[1] -= (x * x + y * y) / (2 * RT); return p; };
  const stato = t => { const s = t + caduta, [x, y, q, rollio, giu] = volo(s), f = [dir[0] * cos(q) + lat[0] * sin(q), tu ? 0 : -0.06 * sin(PI * lim((s - 5) / 30)), dir[2] * cos(q) + lat[2] * sin(q)], d = [dir[0] * -sin(q) + lat[0] * cos(q), 0, dir[2] * -sin(q) + lat[2] * cos(q)], u = [d[0] * sin(rollio), cos(rollio), d[2] * sin(rollio)]; return { p: suT(x - avanti, y, H - giu + sin(t * 0.7) * 0.5), f, u, lato: d }; };
  const bomba = t => { const s = max(0, t + caduta), c = cadi(s), st = stato(t), A = t + caduta < 0; // nel vano sta ferma rispetto all'aereo; fuori si abbassa di muso con un leggero ondeggiare
    const h = quotaB - c[1] + (A ? sin(t * 0.7) * 0.5 : sin(-caduta * 0.7) * 0.5 * exp(-s)), x = (A ? (t + caduta) * V : c[0]) + VX - avanti, mira = -atan2(c[3], c[2]), pend = tu ? mix(mira * liscio(0.4, 5, s), -PI / 2, liscio(4, 16, s)) + sin(s * 1.1) * 0.05 * liscio(5, 9, s) : mira * liscio(0.3, 7, s) * 0.96 + sin(s * 2.1) * 0.05 * liscio(0.2, 1.5, s) * exp(-s / 12); return { p: suT(x, 0, h), f: [dir[0] * cos(pend), sin(pend), dir[2] * cos(pend)], u: [-dir[0] * sin(pend), cos(pend), -dir[2] * sin(pend)], s, h }; };
  const A0 = -caduta, yd = atan2(dir[0], dir[2]), nome = tu ? 'tu95' : 'b29', b = tu ? 'zar' : S.kt < 18 ? 'littleboy' : 'fatman';
  return {
    da: A0 - 12, passo: t => tu ? (t < A0 + 14 ? 1 : t < A0 + 20 ? 2.5 : t < -14 ? 14 : t < -7 ? 3 : 1) : (t < A0 + 10.5 ? 1 : t < -9 ? 2.6 : 1),
    attori(t) { const L = [], s = t + caduta;
      if (t < S.fronte.arrivo(3e4)) { const a = stato(t), ap = tu ? 1 : liscio(-7.5, -5.5, s) * (1 - liscio(6, 8, s)), qui = (x, y, z) => piu(piu(piu(a.p, a.f, x), a.u, y), a.lato, z), vicino = s > -9 && s < 14; L.push({ k: nome, p: a.p, f: a.f, u: a.u, buca: vicino && ap > 0.01 ? tu ? [1, 0, 0, 4.4, 1.1] : [1, 4.4, 0, 2.2, 0.985] : null });
        if (vicino && ap > 0.01) L.push({ k: tu ? 'vanotu' : 'vano29', p: a.p, f: a.f, u: a.u });
        if (vicino && !tu) for (const k of [1, -1]) { const g = 1.62 * ap; // sportelli: incernierati ai lati, si aprono in fuori
          const r = a.lato.map(v => v * k), bb = piu(piu(a.p, a.f, 4.4), a.u, -1.46 * cos(0.74)), c0 = piu(bb, r, 1.46 * sin(0.74)), dz = r.map((v, i) => v * -cos(g + 0.0) + a.u[i] * -sin(g)), up = r.map((v, i) => v * -sin(g) + a.u[i] * cos(g)), W = 1.46 * sin(0.74); L.push({ k: 'sportello29', p: piu(piu(c0, dz, W), up, -1.46 * (1 - cos(0.74))), f: k > 0 ? a.f.map(v => -v) : a.f, u: up }); } }
      if (t < 0) { const q = bomba(t); if (s > -8.5 || tu) L.push({ k: b, p: q.p, f: q.f, u: q.u }); const g = tu ? liscio(3.2, 9, q.s) : 0, fu = tu ? liscio(0.9, 3.2, q.s) : 0; if (fu > 0.01) L.push({ k: 'paracadute', p: piu(q.p, q.f, -4 - 44), f: q.f.map(v => -v), u: q.u, gonfia: [g, 0.06 + 0.94 * fu] }); } return L; },
    sbuffi(t) { if (!tu || t > 30) return []; const L = [], V0 = stato(t); for (let i = 0; i < 90; i++) { const e = ((i + 0.5 - (t * 60) % 1) ** 1.35) * 0.0045 + 0.14, q = stato(t - e); for (const z of [-9.6, 9.6]) { const c = floor((t - e) * 7); L.push([...piu(piu(q.p, q.lato, z + (caso(c) - 0.5) * 0.6), [0, 1, 0], -0.4 + (caso(c + 9) - 0.5) * 0.5), 0.8 + e * 1.7, 0.42 * liscio(0.12, 0.4, e) * (1 - i / 92), caso(i * 3.3) * 9 + i * 0.07, 0, 0]); } } return V0 ? L : []; },
    dati(t, metri) { const q = bomba(t); return q.s <= 0 ? [['Quota dell’aereo', metri(H)], ['Velocità', Math.round(V * 3.6) + ' km/h'], ['Sgancio tra', Math.max(0, -(t + caduta)).toFixed(0) + ' s']] : [['Quota dell’ordigno', metri(q.h)], ['Scoppio tra', (-t).toFixed(0) + ' s']]; },
    segui(t, regia) { const a = stato(t), q = bomba(t), s = q.s, e = t + caduta, L = tu ? 46 : 30;
      if (e < (tu ? -4 : -7.6)) return avvicina('ala', a.p, yd + 2.3 - (t - A0 + 9) * 0.05, 0.1, L * 1.6, 34);
      // una sola ripresa dallo sgancio alla caduta: un aereo di scorta vola di fianco, un po' dietro e più in basso. La bomba esce dal vano sopra di lui e gli scende davanti
      if (s < (tu ? 11 : 10.5) || !regia && !tu) { const vano = piu(piu(a.p, a.f, tu ? 0.5 : 4.2), [0, 1, 0], tu ? -1.2 : -1.3), k = liscio(0.1, tu ? 1.6 : 1.35, s), m = vano.map((v, i) => mix(v, q.p[i], k)), d = tu ? mix(mix(21, 26, liscio(-4, 0, e)), mix(58, 122, liscio(4, 9.5, s)), liscio(0.8, 3, s)) : mix(mix(15, 10.5, liscio(-7, -1, e)) + 9 * liscio(0.3, 1.6, s), 8.5, liscio(2.2, 6.5, s)); return avvicina('sgancio', piu(m, q.f, tu ? -liscio(0.9, 3, s) * 20 - liscio(4, 9, s) * 8 : 0), yd + PI - mix(1.02, tu ? 1.25 : 1.35, liscio(0, 5, s)) + s * 0.01, mix(tu ? -0.3 : -0.42, tu ? 0.12 : 0.3, liscio(tu ? 2.5 : 1.6, 7, s)), d, 48); }
      if (tu) return t < -14 || !regia ? avvicina('paracadute', piu(q.p, [0, 1, 0], 24), yd + 2 + s * 0.006, mix(0.12, 0.34, liscio(11, 30, s)), mix(112, 130, liscio(11, 20, s)), 44) : null;
      return t < -9 ? avvicina('virata', a.p, yd + 2.0 - s * 0.03, -0.02, L * 2.0, 38) : null; },
    testo: t => t < A0 - 2 ? (tu ? 'Tupolev Tu-95, 10.500 metri' : 'Boeing B-29, 9.450 metri') : t < A0 + 4 ? 'Sgancio' : t < -14 && tu ? 'Il paracadute frena la caduta per tre minuti' : t < -9 && t > A0 + 9 ? 'Virata di 155 gradi per allontanarsi' : '',
    rombo: t => t < A0 + 10 ? 0.25 : 0,
  };
}
// ---------- missile da sottomarino: quattordici minuti e mezzo di volo, dal mare al bersaglio
function sottomarino(S, sito) {
  const o = SITI.oceano, rad = PI / 180, f1 = o.lat * rad, f2 = sito.lat * rad, dl = (sito.lon - o.lon) * rad, rot = atan2(sin(dl) * cos(f2), cos(f1) * sin(f2) - sin(f1) * cos(f2) * cos(dl)), dir = [sin(rot), 0, -cos(rot)], lat = [-dir[2], 0, dir[0]];
  const VOLO = 890, T0 = -VOLO, ACC = 1.35, S0 = -1.05, prof = -30, TX = -6, TZ = 1.75; // accensione 1,35 s dopo l'espulsione
  // ascesa integrata: tre stadi, con l'assetto che si inclina verso il bersaglio
  const P = []; { let h = prof - 7.6, x = 0, vh = 0, vx = 0; for (let n = 0, s = S0; s <= 900; s = S0 + ++n * 0.02) { P.push([h, x, vh, vx]); const g = 9.81 * (RT / (RT + h)) ** 2; if (h < prof + 6.7) { vh += 52 * 0.02; } else { const acc = s < ACC ? 0 : s < 64 ? mix(21, 62, (s - ACC) / 63) : s < 66 ? 0 : s < 126 ? mix(24, 66, (s - 66) / 60) : s < 129 ? 0 : s < 168 ? mix(24, 46, (s - 129) / 39) : 0, th = (10 * liscio(1.6, 5.5, s) + 44 * liscio(6, 130, s)) * rad; vh += (acc * cos(th) - g + vx * vx / (RT + h) - (h < 0 ? 0.02 * vh * abs(vh) * 0.1 : 0)) * 0.02; vx += (acc * sin(th) - vx * vh / (RT + h)) * 0.02; } h += vh * 0.02; x += vx * RT / (RT + h) * 0.02; } }
  const su = t => { const s = max(S0, t - T0), k = (s - S0) * 50, i = min(P.length - 2, k | 0), f = min(1, k - i), A = P[i], B = P[i + 1], h = mix(A[0], B[0], f), x = mix(A[1], B[1], f), vh = mix(A[2], B[2], f), vx = mix(A[3], B[3], f), a = x / RT, r = sin(a) * (RT + h), y = h - 2 * sin(a / 2) ** 2 * (RT + h), U = [dir[0] * sin(a), cos(a), dir[2] * sin(a)], W = [dir[0] * cos(a), -sin(a), dir[2] * cos(a)], th = (s < 168 ? 10 * liscio(1.6, 5.5, s) + 44 * liscio(6, 130, s) : mix(54, 90, liscio(190, 520, s))) * rad; return { s, h, x, v: hypot(vh, vx), p: [dir[0] * r, y, dir[2] * r], U, W, f: U.map((v, j) => v * cos(th) + W[j] * sin(th)), u: U.map((v, j) => v * -sin(th) + W[j] * cos(th)) }; };
  // rientro: la testata arriva da est-sud-est a circa 6 km/s, frenata solo negli ultimi chilometri
  const an = 32 * rad, da = [sin(rot + PI), 0, -cos(rot + PI)], giuV = t => { const e = -t, d = 2600 * e + 3500 * max(0, e - 2.5 + 2.5 * exp(-e / 2.5)); return { p: [da[0] * d * cos(an), S.z + d * sin(an), da[2] * d * cos(an)], f: [-da[0] * cos(an), -sin(an), -da[2] * cos(an)], u: [-da[0] * sin(an), cos(an), -da[2] * sin(an)], h: S.z + d * sin(an), v: 2600 + 3500 * (1 - exp(-e / 2.5)) }; };
  const fs = [cos(0.7), 0, sin(0.7)], rs = [-fs[2], 0, fs[0]], SUB = [-(fs[0] * TX + rs[0] * TZ), prof - 9.85, -(fs[2] * TX + rs[2] * TZ)], inizio = T0 - 11, // il tubo di lancio sta esattamente sulla verticale 
    // spinta di ogni stadio: si accende in pochi decimi e si spegne con una coda, mai di colpo
    SP1 = s => liscio(ACC, ACC + 0.3, s) * liscio(64.9, 62.8, s), SP2 = s => liscio(65.35, 65.9, s) * liscio(126.8, 124.8, s), SP3 = s => liscio(128.5, 129.2, s) * liscio(168.9, 167, s), fuoco = s => max(SP1(s), SP2(s), SP3(s)),
    STACCO1 = 65.2, OGIVA = 71, STACCO2 = 127.6, STACCO3 = 171.5, RILASCIO = 188, vuoto = h => 1 - exp(-max(h, 0) / 2.4e4) ** 1.5,
    curva = (T, s) => { let i = 0; while (i < T.length - 2 && s > T[i + 1][0]) i++; return mix(T[i][1], T[i + 1][1], liscio(T[i][0], T[i + 1][0], s)); }, tubo = piu([0, prof, 0], fs, -4.5);
  return {
    da: inizio, altrove: { sito: o, fino: -30 }, passo: t => { const s = t - T0; return t < -30 ? curva([[-1.9, 1], [-1.1, 0.32], [1.1, 0.32], [2.6, 0.75], [4, 1], [9, 1], [20, 1.6], [34, 6], [56, 6], [62.5, 1.3], [75, 1.3], [84, 10], [116, 10], [124.5, 1.4], [131, 1.4], [138, 7], [161, 7], [166.5, 1.5], [193, 1.5], [215, 20], [330, 112], [780, 112], [846, 20], [858, 5]], s) : t < -9 ? 2.4 : 1; },
    attori(t, k) { const s = t - T0, L = []; if (k && k !== 'Regia' && k !== 'Segui l’ordigno' && t < -30) return L; if (t < -30) { const m = su(t); if (s < 60) { const ap = liscio(-6, -2.2, s), PE = 0.2656, g = ap * 1.72 + PE, cen = piu([0, prof, 0], [0, 1, 0], 0.11), giuP = rs.map((v, i) => v * cos(PE) - (i === 1 ? sin(PE) : 0)), cer = piu(cen, giuP, 1.42); L.push({ k: 'sottomarino', p: SUB, f: fs, u: [0, 1, 0], buca: [2, TX, TZ, 1.14, 0] }, { k: 'tubo', p: piu(piu(SUB, fs, TX), rs, TZ), f: fs, u: [0, 1, 0] });
        const ra = rs.map((v, i) => v * cos(g) + (i === 1 ? -sin(g) : 0) * -1 * -1), up = rs.map((v, i) => v * sin(g) + (i === 1 ? cos(g) : 0)); L.push({ k: 'portello', p: piu(cer, ra, -1.42), f: fs, u: up }); }
      if (s > -6) { // un solo riferimento per tutti i pezzi: chi si stacca parte da dov'era, con velocità zero
        const r = [m.f[1] * m.u[2] - m.f[2] * m.u[1], m.f[2] * m.u[0] - m.f[0] * m.u[2], m.f[0] * m.u[1] - m.f[1] * m.u[0]];
        // pezzo spostato di (a, b, c) lungo avanti, alto, destra e ruotato di g attorno al proprio centro x0
        const pezzo = (k, a = 0, b = 0, c = 0, g = 0, x0 = 0, giro = 0) => { const f = m.f.map((v, i) => v * cos(g) + m.u[i] * sin(g)), u0 = m.u.map((v, i) => v * cos(g) - m.f[i] * sin(g)), u = u0.map((v, i) => v * cos(giro) + r[i] * sin(giro)), p = m.p.map((v, i) => v + m.f[i] * (a + x0) + m.u[i] * b + r[i] * c - f[i] * x0); L.push({ k, p, f, u }); };
        const e1 = s - STACCO1, e2 = s - STACCO2, e3 = s - STACCO3, eo = s - OGIVA, er = s - RILASCIO, dopo = (e, v, a, da) => v * e + a / 2 * max(0, e - da) ** 2;
        if (e1 < 0) pezzo('st1'); else if (e1 < 22) pezzo('st1', -dopo(e1, 1.6, 21, 0.3), -0.35 * e1 * e1 * 0.3, 0, 0.05 * e1 * e1 * 0.5 / (1 + e1 * 0.25), -2.4, 0.06 * e1);
        if (e2 < 0) pezzo('st2'); else if (e2 < 24) pezzo('st2', -dopo(e2, 1.5, 24, 1.1), 0.1 * e2 * e2, 0, -0.045 * e2 * e2 * 0.5 / (1 + e2 * 0.2), 2.9, -0.05 * e2);
        // l'ogiva parte avanti e di lato spinta dai suoi razzetti, poi il missile la supera
        if (eo < 0) { pezzo('ogiva'); pezzo('spina', -1.45 * liscio(2.9, 2.35, s)); } else if (eo < 14) { const a = 17 * eo * liscio(-0.1, 0.5, eo) - 12.5 * eo * eo, c = 13 * eo * liscio(0, 0.7, eo), g = 0.75 * eo * liscio(0, 0.8, eo); pezzo('ogiva', a, c * 0.35, c, g, 5.3); pezzo('spina', a, c * 0.35, c, g, 5.3); }
        if (s < 400) { const d = er < 0 ? 0 : 0.35 * er + 0.02 * er * er; pezzo('vano', -d); if (eo > -0.1) e3 < 0 ? pezzo('st3') : e3 < 40 && pezzo('st3', -dopo(e3, 2.6, 0, 0) - d, 0, 0, 0.02 * e3, 5, 0.1 * e3); }
        if (eo > -0.1) { const q = piu(piu(m.p, m.f, 5.85), m.u, 0.66 * liscio(600, 260, s)); L.push({ k: 'testata', p: q, f: m.f, u: m.u }); }
      } }
      else if (t < 0) { const q = giuV(t); L.push({ k: 'testata', p: q.p, f: q.f, u: q.u, bollente: 2900 * liscio(7e4, 3.2e4, q.h) }); } return L; },
    luce(t) { const s = t - T0, k = t < -30 ? fuoco(s) : 0; if (s > ACC && s < 169 && t < -30) { const m = su(t), vu = vuoto(m.h); return { p: piu(m.p, m.f, (s < 65 ? -12 : s < 128 ? -3 : 1.5)), r: s < 65 ? mix(3, 1.6, vu) : s < 128 ? 1 : 0.6, T: 2350, k: 9 * k * (m.h > 0 ? 1 : 0) + 1e-4 }; } return null; },
    // scarico dei tre motori: ugello, rarefazione dell'aria, spinta
    motori(t, k) { const s = t - T0; if (t >= -30 || s < ACC || s > 169 || k && k !== 'Regia' && k !== 'Segui l’ordigno') return []; const m = su(t), vu = vuoto(m.h), M = (x, r, sp, l) => ({ p: piu(m.p, m.f, x), f: m.f, u: m.u, r, vuoto: vu, spinta: sp * (1 + 0.05 * sin(t * 47) + 0.04 * sin(t * 83)), lungo: l }); return [M(-6.8, 0.68, SP1(s), mix(33, 30, vu)), M(0.75, 0.56, SP2(s), 24), M(3.55, 0.34, SP3(s), 15)].filter(q => q.spinta > 0.01); },
    senzaSpecchio: t => t - T0 > 0 && t - T0 < 3.2,
    sbuffi(t, k) { const s = t - T0, L = []; if (k && k !== 'Regia' && k !== 'Segui l’ordigno') return L;
      if (t >= -30) { if (t < 0) { const q = giuV(t), c = liscio(6e4, 2.8e4, q.h) ** 2; if (c > 0.01) for (let i = 0; i < 46; i++) { const e = i / 46, d = e ** 1.6 * 34; L.push([...piu(q.p, q.f, -d + 0.5), (0.34 + d * 0.022) * (0.9 + 0.2 * caso(i + floor(t * 30))), c * (1 - e) ** 1.3 * 0.55, 0.3 * i + floor(t * 20), 2, (3000 - 1500 * e) * (0.6 + 0.4 * c)]); } } return L; }
      if (s < S0 || s > 170) return L; const m = su(t);
      if (s < 14) { // gas di espulsione: bolle attorno al missile, poi la cupola e gli spruzzi alla superficie
        for (let i = 0; i < 560; i++) { const te = S0 + 0.02 + caso(i) * 1.75, e = s - te; if (e < 0 || e > 8) continue; const q = su(T0 + te), y0 = max(q.p[1] - 6.9, prof - 0.2), a = caso(i + 50) * 6.28, nel = te < S0 + 0.8, r = (nel ? 1.05 + 1.3 * caso(i + 99) : 0.9 * caso(i + 99)) * (1 + (nel ? 1.9 : 1.1) * (1 - exp(-e * 1.6))), y = y0 + (nel ? 5 : 2.5) * caso(i + 120) * (1 - exp(-e * 2)) + e * (1.4 + 1.6 * caso(i + 150)); if (y > -0.6) continue; L.push([cos(a) * r, y, sin(a) * r, 0.2 + 1.05 * caso(i + 7) ** 3 + e * 0.38, (0.3 + 0.5 * caso(i + 211)) * lim(e * 9) * exp(-e / 3.2), caso(i + 31) * 9, 1, 0]); }
        // uscita: bolla di vapore e acqua nebulizzata che sale col missile, getti sottili che ricadono, schiuma sul mare
        const e = s - 0.2; if (e > 0) {
          // colonna d'acqua e vapore trascinata dal missile
          for (let i = 0; i < 170; i++) { const t0 = caso(i + 500) ** 1.3 * 1.3, q = e - t0; if (q < 0 || q > 9) continue; const a = caso(i + 1200) * 6.28, v = 5 + 30 * caso(i + 400), y = min(0.4 + v * (1 - exp(-q * 1.2)) / 1.2, max(1, m.p[1] - 8 + 4 * caso(i + 410))) - 0.9 * q * q * 0.6, r = 0.9 + (1.5 + 5.5 * caso(i + 320)) * (1 - exp(-q * 1.1)) * 1.3; if (y < 0) continue; L.push([cos(a) * r + q * 0.9, y, sin(a) * r, 0.9 + 1.6 * caso(i + 60) + 2.1 * (1 - exp(-q * 0.8)) + q * 0.35, (0.1 + 0.4 * caso(i + 77) ** 2) * lim(q * 7) * exp(-q / 2.6), caso(i) * 9, 0, 0]); }
          // corona: getti tesi, ognuno una fila di gocce che si sfrangia
          for (let i = 0; i < 96; i++) { const a = caso(i + 2200) * 6.28, v = 11 + 17 * caso(i + 2400), el = mix(0.3, 1.25, caso(i + 2300) ** 1.3), t0 = 0.02 + caso(i + 2500) ** 1.6 * 0.6; for (let j = 0; j < 15; j++) { const q = e - t0 - j * 0.017 * (1 + e * 1.1) - caso(i * 31 + j) * 0.03; if (q < 0) continue; const z = (1 - exp(-q * 0.5)) / 0.5, y = 0.2 + v * sin(el) * z - 4.1 * q * q, r = 1.2 + v * cos(el) * z * 1.25; if (y < -0.5) continue; const sp = (0.15 + q * 0.5) * (caso(i * 17 + j * 3) - 0.5); L.push([cos(a) * r - sin(a) * sp, y + sp * 0.5, sin(a) * r + cos(a) * sp, 0.3 + 0.07 * j + q * (1.1 + 0.1 * j), (0.035 + 0.09 * caso(i + 2600) ** 2) * lim(q * 9) * exp(-q / 1.5) * (1 - j * 0.07), caso(i * 8 + j) * 9, 0, 0]); } } } }
      if (s > ACC) { // scia di scarico: bianca e densa, si allarga e resta nell'aria
        const N = 210, max_ = min(s - ACC, 34); for (let i = 0; i < N; i++) { const e0 = max_ * ((i + 0.5) / N) ** 2.1, te = s - e0; if (te < ACC || te > 63.5) continue; const q = su(T0 + te), id = floor(te * 40), g = caso(id), w = caso(id + 77) * 6.28, aria = exp(-q.h / 7000), c = -7.2 - 60 * min(e0, 0.5) * (1 - exp(-e0 * 4)), xg = min((q.v * e0 - c - 7) / 0.68, 110), vg = vuoto(q.h), R = max(1.2 + 4.3 * e0 ** 0.62 * (1 + (1 - aria) * 2.2), 0.62 * ((1.47 + 0.1 * xg) * (1 - vg) + (1 + 2.1 * max(xg, 0) ** 0.66) * vg)), d = R * 0.35 * g; let p = piu(q.p, q.f, c); p[1] = max(p[1], 0.6 * R * 0.5); L.push([p[0] + cos(w) * d + e0 * 1.3, p[1] + sin(w * 3) * d * 0.3, p[2] + sin(w) * d, R, (0.9 * exp(-e0 / 17) + 0.06) * lim(aria * 2.2) * (1 - (i / N) ** 6) * lim(R * 2.2 / max(0.01, q.v * max_ * 2.1 * ((i + 0.5) / N) ** 1.1 / N) - 0.15), g * 9, 0, e0 < 0.1 ? 1900 * (1 - e0 / 0.1) : 0]); }
        // stacco degli stadi: carica che taglia la giunzione, poi lo sbuffo del motore che si accende
        for (const [q, x] of [[STACCO1, 1.5], [STACCO2, 4.3], [OGIVA, 4.3]]) { const e = s - q; if (e > 0 && e < 2.6) for (let i = 0; i < 46; i++) { const a = caso(i + 900) * 6.28, v = 9 + 22 * caso(i + 940), d = v * (1 - exp(-e * 1.5)), r = [m.f[1] * m.u[2] - m.f[2] * m.u[1], m.f[2] * m.u[0] - m.f[0] * m.u[2], m.f[0] * m.u[1] - m.f[1] * m.u[0]]; L.push([...piu(piu(piu(m.p, m.f, x - d * 0.25 * caso(i + 970) - 9 * e * e), m.u, cos(a) * (1 + d)), r, sin(a) * (1 + d)), 0.3 + d * 0.2, (q === OGIVA ? 0.08 : 0.2) * (1 - 0.8 * liscio(4e4, 9e4, m.h)) * exp(-e * 3.2), caso(i) * 9, 0, e < 0.12 ? 2400 : 0]); } }
        // il getto colpisce il mare: un cumulo bianco basso che corre in fuori, largo un centinaio di metri
        const e = s - ACC + 0.35; if (e < 40) for (let i = 0; i < 190; i++) { const a = caso(i + 800) * 6.28, x = caso(i + 810) ** 0.6, r = (9 + 62 * (1 - exp(-e / 3.4))) * x, R = (2 + 6.5 * (1 - exp(-e / 2.6))) * (0.55 + 0.75 * caso(i + 820)) * (1.15 - 0.45 * x), h = R * 0.45 + 15 * caso(i + 830) ** 1.6 * (1 - x * x) * (1 - exp(-e / 1.6)) + 3 * caso(i + 835) * (1 - exp(-e)); L.push([cos(a) * r + e * 0.9, h, sin(a) * r, R, 0.85 * lim(e * 1.8) * exp(-e / 14), caso(i) * 9, 0, 0]); } }
      return L; },
    dati(t, metri) { const s = t - T0; if (s < 0) return [['Profondità', metri(-prof)], ['Lancio tra', (-s).toFixed(0) + ' s']]; const m = t < -30 ? su(t) : giuV(t); return [['Quota', metri(max(0, m.h))], ['Velocità', (m.v / 1000).toLocaleString('it', { maximumFractionDigits: 1 }) + ' km/s'], ['Scoppio tra', -t > 90 ? Math.round(-t / 60) + ' min' : (-t).toFixed(0) + ' s']]; },
    segui(t, regia) { const s = t - T0;
      if (t >= -30) { const q = giuV(t), y = atan2(da[0], da[2]); if (t < -7) return avvicina('rientro', q.p, y + 0.5, 0.12, 9, 44); return regia ? null : avvicina('rientro', q.p, y + 0.5, 0.12, 9, 44); }
      const m = su(t), y = atan2(dir[0], dir[2]), ys = atan2(fs[0], fs[2]);
      // una sola ripresa: il sottomarino intero, il portello aperto con l'ogiva dentro, il missile che ne esce, buca la superficie e si accende
      if (s < 19) {
        const k = liscio(-10, -4.4, s), e = liscio(-1.1, -0.35, s), az = ys + mix(mix(0.5, 0.92, k), -1.15, liscio(-0.75, 1.3, s)) + 0.03 * s, c = [0, 1, 2].map(i => mix(mix(SUB[i] + fs[i] * 14, [0, prof + 0.6, 0][i], k), m.p[i] + m.f[i] * curva([[-0.5, 1.5], [0.6, 2], [1.6, -7], [3, -20], [6, -36], [19, -55]], s), e)), al = mix(mix(0.16, 0.42, k), 0.02, liscio(-0.8, 0.2, s)), d = mix(mix(98, 10.5, k), 26, liscio(-0.9, 0.3, s));
        if (s < 0.8) return avvicina('lancio', c, az, al, d, 52, { sotto: 1 });
        const D = exp(mix(log(27), log(1100), liscio(0.8, 5.2, s))), h = mix(c[1] + 27 * sin(0.02), 7, liscio(0.8, 1.9, s)), o = [c[0] + sin(az) * D, h, c[2] + cos(az) * D], v = [c[0], mix(c[1], max(c[1], 9), liscio(0.8, 2, s)), c[2]], dd = hypot(v[0] - o[0], v[1] - o[1], v[2] - o[2]), alta = curva([[0.8, 26.4], [1.6, 48], [3, 84], [4.5, 104], [6, 118], [19, 200]], s); return { id: 'lancio', tipo: 'guarda', q: [o[0], o[2]], h: max(h, 2.2), verso: v, fov: 2 * atan2(alta / 2, dd) / rad }; }
      // in volo: una sola ripresa fino allo spazio, che stringe a ogni distacco
      const c = curva([[19, -12], [55, -9], [64, 0.5], [70, 2.5], [76, -2], [118, -2], [126, 3], [136, 1], [160, 1.5], [170, 4], [186, 5], [200, 5.85]], s), lati = 0.66 * liscio(600, 260, s) * liscio(180, 200, s);
      return avvicina('volo', piu(piu(m.p, m.f, c), m.u, lati), y + curva([[19, 2.45], [60, 2.15], [75, 1.95], [124, 2.2], [170, 2.45], [200, 2.75], [420, 2.95]], s), curva([[19, 0.1], [60, 0.2], [126, 0.24], [172, 0.3], [300, 0.2]], s), curva([[19, 92], [50, 72], [63, 46], [72, 36], [84, 52], [116, 50], [126, 25], [138, 33], [160, 31], [169, 16], [184, 12], [200, 5.6]], s), 46); },
    testo(t) { const s = t - T0; return s < -2 ? 'Sottomarino a 30 metri di profondità, Atlantico' : s < 1.3 ? 'Espulsione a gas dal tubo di lancio' : s < 8 ? 'Accensione in aria' : s > 64 && s < 70 ? 'Separazione del primo stadio' : s >= 70.5 && s < 76 ? 'Via l’ogiva protettiva' : s > 127 && s < 132 ? 'Separazione del secondo stadio' : s > 171 && s < 177 ? 'Espulso il terzo stadio' : s > 187 && s < 196 ? 'Rilascio della testata' : s > 205 && t < -60 ? 'Volo balistico nello spazio' : t > -30 && t < -5 ? 'Rientro nell’atmosfera' : ''; },
    rombo: t => { const s = t - T0; return s > ACC && s < 25 ? 0.9 : s >= 25 && s < 60 ? 0.35 : 0; },
  };
}
export function copione(S, sito) {
  const v = S.caso.vettore, F = v === 'b29' ? aereo(S, sito, false) : v === 'tu95' ? aereo(S, sito, true) : v === 'sottomarino' ? sottomarino(S, sito) : { da: -6, passo: () => 1, attori: () => [], dati: t => [['Scoppio tra', (-t).toFixed(0) + ' s']] };
  F.ripresa = (k, t, x) => { if (t < 0 && F.segui && (k === 'Regia' || k === 'Segui l’ordigno')) { const r = F.segui(t, k === 'Regia'); if (r) return r; } if (S.dopo && t > S.dopo && (k === 'Regia' || k === 'Il giorno dopo' || k === 'Segui l’ordigno')) return rovine(t, S, sito); if (k === 'Il giorno dopo') k = 'Regia'; if (k === 'Segui l’ordigno') k = v === 'sottomarino' ? 'Panorama' : 'Dall’aereo'; if (k === 'Una casa' && !S.casa) k = 'Panorama'; return k === 'Regia' ? (t < 0 ? S.casa?.sola ? primoPiano(S, t) : { ...dopo('', t, S, sito, x), id: 'largo' } : montaggio(t, S, sito, x)) : dopo(k, t, S, sito, x); };
  return F;
}
