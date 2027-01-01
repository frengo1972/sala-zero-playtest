// Il copione: dove sono aerei, ordigni e missili in ogni istante, e da dove li guarda la regia. Solo funzioni di t.
import { SITI } from './siti.js';
import { RT } from './fisica.js';
const { PI, sin, cos, sqrt, exp, max, min, hypot, atan2, abs, tan, floor, log } = Math, lim = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, f) => a + (b - a) * f, liscio = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const piu = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), caso = i => { const x = sin(i * 127.1 + 3.7) * 43758.5453; return x - floor(x); };
export const VISTE = ['Regia', 'Panorama', 'Testimone', 'Dall’aereo', 'Dallo spazio', 'Dall’alto', 'Segui l’ordigno', 'Cratere'];

// ---------- inquadrature dopo lo scoppio, valide per ogni caso
function dopo(k, t, S, sito, x) {
  const { m, testimone } = x;
  const acq = S.modo === 'acqua' ? Math.cbrt(S.kt / 23) : 0, terra = S.modo === 'terra' ? S.cratere.D : 0, top = max(m.cima, S.quotaPalla + S.Rb * 1.4, 300, acq * 1500, terra * 1.6), yaw = sito.guarda, g = max(t, 0);
  switch (k) {
    case 'Testimone': return { id: k, tipo: 'guarda', q: [sin(yaw) * testimone, cos(yaw) * testimone], h: sito.citta ? 90 : 12, verso: [0, max(top * 0.45, testimone * 0.06), 0], fov: 62, tieni: 1 };
    case 'Dall’alto': return { id: k, p: [0, 0, 0], yaw, alza: 1.3, alta: max(S.case_ * 2.6, m.tutto * 2.4, (S.cratere?.D || 0) * 3, 4000), fov: 40 };
    case 'Dallo spazio': { // dall'orbita, con l'orizzonte in alto nell'inquadratura
      const Q = 6.4e5, H = 2.9e5, y = yaw + 0.7 + g * 0.0003, an = lim(2.2 * atan2(max(top, m.tutto * 1.6, 9000), 7e5) * 180 / PI * 2.1, 13, 34) * (1 - 0.5 * (x.stringe || 0)); return { id: k, tipo: 'guarda', q: [sin(y) * Q, cos(y) * Q], h: H, verso: [0, 7e5 * tan(an * 0.33 * PI / 180), 0], fov: an, spazio: 1 }; }
    case 'Dall’aereo': { const D = max(16000, top * 1.5, m.tutto * 3.4); return { id: k, tipo: 'guarda', q: [sin(yaw + 0.9 + g * 0.0009) * D, cos(yaw + 0.9 + g * 0.0009) * D], h: 9400, verso: [0, top * 0.5, 0], fov: lim(2 * atan2(top * 0.62, hypot(D, top * 0.3)) * 180 / PI * 1.15, 30, 60) }; }
    case 'Cratere': return { id: k, p: [0, 0, 0], yaw: yaw + g * 0.0006, alza: 0.72, dist: S.cratere.D * 2.3, fov: 40 };
  }
  return { id: k, p: [0, top * 0.47, 0], yaw, alza: sito.basso && top < 9000 ? mix(sito.basso, 0.035, liscio(4500, 9000, top)) : 0.035, alta: max(top * 1.14, sito.largo || 0), larga: max(m.tutto * 2.3, S.Rb * 2.3, acq * 4200, terra * 4), fov: 27, tieni: 1 };
}
function montaggio(t, S, sito, x) { // la regia dopo lo zero
  const citta = sito.citta && S.modo !== 'acqua', r = S.case_ * 0.55, ar = S.fronte.arrivo(hypot(r, S.z)), fa = S.tP * 0.8 + 1.5;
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
  const H = tu ? 10500 : 9450, V = tu ? 215 : 152, z = S.z, caduta = tu ? 188 : sqrt(2 * (H - z) / 9.81) * 1.045, a = sito.guarda + 1.9, dir = [sin(a), 0, cos(a)], lat = [dir[2], 0, -dir[0]], Vb = tu ? 60 : V * 0.93, avanti = tu ? 2600 : Vb * caduta * 0.93;
  // rotta: dritta fino allo sgancio, poi la virata di 155° in picchiata che portò via l'Enola Gay; il Tupolev tirò dritto
  const tab = []; { let x = 0, y = 0, q = 0; for (let s = 0; s <= 240; s += 0.25) { tab.push([x, y, q]); const giro = tu ? 0 : 155 * PI / 180 * liscio(2, 30, s); q = giro; x += cos(q) * V * 0.25; y += sin(q) * V * 0.25; } }
  const volo = s => { if (s < 0) return [s * V, 0, 0, 0, 0]; const i = min(tab.length - 2, s * 4 | 0), f = s * 4 - i, A = tab[i], B = tab[i + 1]; return [mix(A[0], B[0], f), mix(A[1], B[1], f), mix(A[2], B[2], f), tu ? 0 : sin(PI * lim((s - 1) / 32)) ** 0.7 * 1.02, tu ? 0 : 520 * liscio(2, 34, s)]; };
  const suT = (x, y, h) => { const p = [dir[0] * x + lat[0] * y, h, dir[2] * x + lat[2] * y]; p[1] -= (x * x + y * y) / (2 * RT); return p; };
  const stato = t => { const s = t + caduta, [x, y, q, rollio, giu] = volo(s), f = [dir[0] * cos(q) + lat[0] * sin(q), tu ? 0 : -0.06 * sin(PI * lim((s - 2) / 30)), dir[2] * cos(q) + lat[2] * sin(q)], d = [dir[0] * -sin(q) + lat[0] * cos(q), 0, dir[2] * -sin(q) + lat[2] * cos(q)], u = [d[0] * sin(rollio), cos(rollio), d[2] * sin(rollio)]; return { p: suT(x - avanti, y, H - giu + sin(t * 0.7) * 0.5), f, u, lato: d }; };
  const bomba = t => { const s = max(0, t + caduta); let x, h, pend; if (tu) { const d = s < 8 ? 4.6 * s * s * 0.95 : 0, a8 = 4.6 * 64 * 0.95; h = s < 8 ? H - 2.6 - d : H - 2.6 - a8 - (H - 2.6 - a8 - z) * ((s - 8) / (caduta - 8)) ** 0.93; x = Vb * 2.6 * 16 * (1 - exp(-s / 16)); pend = mix(0, -PI / 2, liscio(1, 12, s)); x = x / (Vb * 2.6 * 16) * avanti; if (s < 2) x = V * s * 0.95; else x = mix(V * s * 0.95, x, liscio(2, 9, s)); } else { const f = s / caduta; x = avanti * (f - 0.075 * f * f) / 0.925; h = H - 2.2 - (H - 2.2 - z) * f * f * (1 + 0.06 * (f - 1)); pend = -atan2(2 * (H - z) * f / caduta, Vb) * liscio(0, 6, s) + sin(s * 2.3) * 0.06 * exp(-s / 9); } return { p: suT(x - avanti, 0, h), f: [dir[0] * cos(pend), sin(pend), dir[2] * cos(pend)], u: [-dir[0] * sin(pend), cos(pend), -dir[2] * sin(pend)], s, h }; };
  const A0 = -caduta, yd = atan2(dir[0], dir[2]), nome = tu ? 'tu95' : 'b29', b = tu ? 'zar' : S.kt < 18 ? 'littleboy' : 'fatman';
  return {
    da: A0 - 9, passo: t => tu ? (t < A0 + 13 ? 1 : t < A0 + 20 ? 2.5 : t < -14 ? 14 : t < -7 ? 3 : 1) : (t < A0 + 9 ? 1 : t < -9 ? 2.6 : 1),
    attori(t) { const L = []; if (t < S.fronte.arrivo(3e4)) { const a = stato(t); L.push({ k: nome, p: a.p, f: a.f, u: a.u }); } if (t < 0) { const q = bomba(t); L.push({ k: b, p: q.p, f: q.f, u: q.u }); const ap = tu ? liscio(5, 9, q.s) : 0; if (ap > 0.02) L.push({ k: 'paracadute', p: piu(q.p, q.f, -4 - 44 * (0.55 + 0.45 * ap)), f: q.f.map(v => -v), u: q.u, scala: 0.25 + 0.75 * ap }); } return L; },
    sbuffi(t) { if (!tu || t > 30) return []; const L = [], V0 = stato(t); for (let i = 0; i < 90; i++) { const e = ((i + 0.5 - (t * 60) % 1) ** 1.35) * 0.0045 + 0.14, q = stato(t - e); for (const z of [-9.6, 9.6]) { const c = floor((t - e) * 7); L.push([...piu(piu(q.p, q.lato, z + (caso(c) - 0.5) * 0.6), [0, 1, 0], -0.4 + (caso(c + 9) - 0.5) * 0.5), 0.8 + e * 1.7, 0.42 * liscio(0.12, 0.4, e) * (1 - i / 92), caso(i * 3.3) * 9 + i * 0.07, 0, 0]); } } return V0 ? L : []; },
    dati(t, metri) { const q = bomba(t); return q.s <= 0 ? [['Quota dell’aereo', metri(H)], ['Velocità', Math.round(V * 3.6) + ' km/h'], ['Sgancio tra', Math.max(0, -(t + caduta)).toFixed(0) + ' s']] : [['Quota dell’ordigno', metri(q.h)], ['Scoppio tra', (-t).toFixed(0) + ' s']]; },
    segui(t, regia) { const a = stato(t), q = bomba(t), s = q.s, L = tu ? 46 : 30; // inquadrature: aereo, sgancio, caduta, virata
      if (s < -4.5) return avvicina('ala', a.p, yd + 2.55 - (t - A0 + 9) * 0.05, 0.12, L * 1.75, 34);
      if (s < 2.6) return avvicina('sgancio', piu(a.p, [0, 1, 0], -L * 0.1), yd + (tu ? -0.75 : 0.62), -0.3, L * 1.25, 42);
      if (s < (tu ? 11 : 9) || !regia && !tu) { const d = tu ? mix(20, 120, liscio(4, 10, s)) : 7.5; return avvicina('caduta', piu(q.p, q.f, tu ? -d * 0.28 : 0), yd + 2.2 + s * 0.02, tu ? 0.25 : 0.55, d, 46); }
      if (tu) return t < -14 || !regia ? avvicina('paracadute', piu(q.p, [0, 1, 0], 24), yd + 2 + s * 0.006, 0.34, 130, 44) : null;
      return t < -9 ? avvicina('virata', a.p, yd + 2.0 - s * 0.03, -0.02, L * 2.0, 38) : null; },
    testo: t => t < A0 - 2 ? (tu ? 'Tupolev Tu-95, 10.500 metri' : 'Boeing B-29, 9.450 metri') : t < A0 + 4 ? 'Sgancio' : t < -14 && tu ? 'Il paracadute frena la caduta per tre minuti' : t < -9 && t > A0 + 9 ? 'Virata di 155 gradi per allontanarsi' : '',
    rombo: t => t < A0 + 10 ? 0.25 : 0,
  };
}
// ---------- missile da sottomarino: quattordici minuti e mezzo di volo, dal mare al bersaglio
function sottomarino(S, sito) {
  const o = SITI.oceano, rad = PI / 180, f1 = o.lat * rad, f2 = sito.lat * rad, dl = (sito.lon - o.lon) * rad, rot = atan2(sin(dl) * cos(f2), cos(f1) * sin(f2) - sin(f1) * cos(f2) * cos(dl)), dir = [sin(rot), 0, -cos(rot)], lat = [-dir[2], 0, dir[0]];
  const VOLO = 890, T0 = -VOLO, ACC = 1.35, prof = -30; // accensione 1,35 s dopo l'espulsione
  // ascesa integrata: tre stadi, con l'assetto che si inclina verso il bersaglio
  const P = []; { let h = prof, x = 0, vh = 0, vx = 0; for (let s = 0; s <= 900; s += 0.1) { P.push([h, x, vh, vx]); const g = 9.81 * (RT / (RT + h)) ** 2; if (s < 0.6) { vh = 42 * s / 0.6; } else { const acc = s < ACC ? 0 : s < 64 ? mix(21, 62, (s - ACC) / 63) : s < 66 ? 0 : s < 126 ? mix(24, 66, (s - 66) / 60) : s < 129 ? 0 : s < 168 ? mix(24, 46, (s - 129) / 39) : 0, th = (10 * liscio(1.6, 5.5, s) + 44 * liscio(6, 130, s)) * rad; vh += (acc * cos(th) - g + vx * vx / (RT + h) - (h < 0 ? 0.02 * vh * abs(vh) * 0.1 : 0)) * 0.1; vx += (acc * sin(th) - vx * vh / (RT + h)) * 0.1; } h += vh * 0.1; x += vx * RT / (RT + h) * 0.1; } }
  const su = t => { const s = max(0, t - T0), i = min(P.length - 2, s * 10 | 0), f = min(1, s * 10 - i), A = P[i], B = P[i + 1], h = mix(A[0], B[0], f), x = mix(A[1], B[1], f), vh = mix(A[2], B[2], f), vx = mix(A[3], B[3], f), a = x / RT, r = sin(a) * (RT + h), y = h - 2 * sin(a / 2) ** 2 * (RT + h), U = [dir[0] * sin(a), cos(a), dir[2] * sin(a)], W = [dir[0] * cos(a), -sin(a), dir[2] * cos(a)], th = (s < 168 ? 10 * liscio(1.6, 5.5, s) + 44 * liscio(6, 130, s) : mix(54, 90, liscio(190, 520, s))) * rad; return { s, h, x, v: hypot(vh, vx), p: [dir[0] * r, y, dir[2] * r], U, W, f: U.map((v, j) => v * cos(th) + W[j] * sin(th)), u: U.map((v, j) => v * -sin(th) + W[j] * cos(th)) }; };
  // rientro: la testata arriva da est-sud-est a circa 6 km/s, frenata solo negli ultimi chilometri
  const an = 32 * rad, da = [sin(rot + PI), 0, -cos(rot + PI)], giuV = t => { const e = -t, d = 2600 * e + 3500 * max(0, e - 2.5 + 2.5 * exp(-e / 2.5)); return { p: [da[0] * d * cos(an), S.z + d * sin(an), da[2] * d * cos(an)], f: [-da[0] * cos(an), -sin(an), -da[2] * cos(an)], u: [-da[0] * sin(an), cos(an), -da[2] * sin(an)], h: S.z + d * sin(an), v: 2600 + 3500 * (1 - exp(-e / 2.5)) }; };
  const SUB = [-dir[0] * 0, prof - 9.8, 0], fs = [cos(0.7), 0, sin(0.7)], inizio = T0 - 9, 
    // spinta di ogni stadio: si accende in pochi decimi e si spegne con una coda, mai di colpo
    SP1 = s => liscio(ACC, ACC + 0.3, s) * liscio(64.9, 62.8, s), SP2 = s => liscio(65.35, 65.9, s) * liscio(126.8, 124.8, s), SP3 = s => liscio(128.5, 129.2, s) * liscio(168.9, 167, s), fuoco = s => max(SP1(s), SP2(s), SP3(s)),
    STACCO1 = 65.2, OGIVA = 71, STACCO2 = 127.6, STACCO3 = 171.5, RILASCIO = 188, vuoto = h => 1 - exp(-max(h, 0) / 2.4e4) ** 1.5,
    curva = (T, s) => { let i = 0; while (i < T.length - 2 && s > T[i + 1][0]) i++; return mix(T[i][1], T[i + 1][1], liscio(T[i][0], T[i + 1][0], s)); }, tubo = piu([0, prof, 0], fs, -4.5);
  return {
    da: inizio, altrove: { sito: o, fino: -30 }, passo: t => { const s = t - T0; return t < -30 ? curva([[9, 1], [20, 1.6], [34, 6], [56, 6], [62.5, 1.3], [75, 1.3], [84, 10], [116, 10], [124.5, 1.4], [131, 1.4], [138, 7], [161, 7], [166.5, 1.5], [193, 1.5], [215, 20], [330, 112], [780, 112], [846, 20], [858, 5]], s) : t < -9 ? 2.4 : 1; },
    attori(t, k) { const s = t - T0, L = []; if (k && k !== 'Regia' && k !== 'Segui l’ordigno' && t < -30) return L; if (t < -30) { const m = su(t); if (s < 60) { L.push({ k: 'sottomarino', p: piu(SUB, fs, 0), f: fs, u: [0, 1, 0] }); const ap = liscio(-5, -1.5, s), c = piu(piu(piu(SUB, fs, 4.5 - 0.0), [0, 1, 0], 9.6), [-fs[2], 0, fs[0]], 0); L.push({ k: 'portello', p: piu(piu(c, fs, -3.2 - 1.2 * ap), [0, 1, 0], 1.1 * sin(ap * 1.6)), f: fs.map((v, i) => v * cos(ap * 1.9) + [0, 1, 0][i] * sin(ap * 1.9)), u: fs.map((v, i) => -v * sin(ap * 1.9) + [0, 1, 0][i] * cos(ap * 1.9)) }); }
      if (s > -0.2) { // un solo riferimento per tutti i pezzi: chi si stacca parte da dov'era, con velocità zero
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
    senzaSpecchio: t => t - T0 > 0.7 && t - T0 < 2.1,
    sbuffi(t, k) { const s = t - T0, L = []; if (k && k !== 'Regia' && k !== 'Segui l’ordigno') return L;
      if (t >= -30) { if (t < 0) { const q = giuV(t), c = liscio(6e4, 2.8e4, q.h) ** 2; if (c > 0.01) for (let i = 0; i < 46; i++) { const e = i / 46, d = e ** 1.6 * 34; L.push([...piu(q.p, q.f, -d + 0.5), (0.34 + d * 0.022) * (0.9 + 0.2 * caso(i + floor(t * 30))), c * (1 - e) ** 1.3 * 0.55, 0.3 * i + floor(t * 20), 2, (3000 - 1500 * e) * (0.6 + 0.4 * c)]); } } return L; }
      if (s < -1 || s > 170) return L; const m = su(t);
      if (s < 14) { // gas di espulsione: bolle attorno al missile, poi la cupola e gli spruzzi alla superficie
        for (let i = 0; i < 90; i++) { const te = caso(i) * 0.95, e = s - te; if (e < 0 || e > 7) continue; const q = su(T0 + te), a = caso(i + 50) * 6.28, r = (0.5 + 1.9 * caso(i + 99)) * (1 + 1.5 * (1 - exp(-e * 1.5))), y = q.p[1] - 3 + 9 * (1 - exp(-e * 0.9)) + e * 1.1; if (y > -1) continue; L.push([cos(a) * r, y, sin(a) * r, 0.7 + e * 0.5 + caso(i + 7), 0.75 * exp(-e / 4), caso(i + 31) * 9, 1, 0]); }
        // uscita: bolla di vapore e acqua nebulizzata che sale col missile, getti sottili che ricadono, schiuma sul mare
        const e = s - 0.7; if (e > 0) {
          // colonna d'acqua e vapore trascinata dal missile
          for (let i = 0; i < 170; i++) { const t0 = caso(i + 500) ** 1.3 * 1.3, q = e - t0; if (q < 0 || q > 9) continue; const a = caso(i + 1200) * 6.28, v = 5 + 30 * caso(i + 400), y = min(0.4 + v * (1 - exp(-q * 1.2)) / 1.2, max(1, m.p[1] - 8 + 4 * caso(i + 410))) - 0.9 * q * q * 0.6, r = 0.9 + (1.5 + 5.5 * caso(i + 320)) * (1 - exp(-q * 1.1)) * 1.3; if (y < 0) continue; L.push([cos(a) * r + q * 0.9, y, sin(a) * r, 0.9 + 1.6 * caso(i + 60) + 2.1 * (1 - exp(-q * 0.8)) + q * 0.35, 0.62 * lim(q * 7) * exp(-q / 2.6), caso(i) * 9, 0, 0]); }
          // corona: getti tesi, ognuno una fila di gocce che si sfrangia
          for (let i = 0; i < 62; i++) { const a = caso(i + 2200) * 6.28, v = 11 + 17 * caso(i + 2400), el = mix(0.3, 1.25, caso(i + 2300) ** 1.3), t0 = 0.05 + caso(i + 2500) * 0.9; for (let j = 0; j < 8; j++) { const q = e - t0 - j * 0.055 * (1 + e * 0.35); if (q < 0) continue; const z = (1 - exp(-q * 0.5)) / 0.5, y = 0.2 + v * sin(el) * z - 4.1 * q * q, r = 1.2 + v * cos(el) * z * 1.25; if (y < -0.5) continue; L.push([cos(a) * r, y, sin(a) * r, 0.35 + 0.13 * j + q * (0.55 + 0.1 * j), 0.6 * lim(q * 9) * exp(-q / 1.5) * (1 - j * 0.07), caso(i * 8 + j) * 9, 0, 0]); } } } }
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
      // sott'acqua: una sola ripresa, dal sottomarino intero al portello da cui esce il missile
      if (s < 0.74) { const k = liscio(-7.5, -1.6, s), c = liscio(-0.2, 0.65, s); return avvicina('sub', [0, 1, 2].map(i => mix(SUB[i] + fs[i] * 12, [0, mix(prof + 1, min(-5, m.h + 2), c), 0][i], k)), ys + mix(0.85, 2.05, k) + (s + 9) * 0.02, mix(0.07, 0.1, k), mix(118, 31, k), 52, { sotto: 1 }); }
      // dalla superficie: teleobiettivo che segue il missile senza stacchi, come nelle riprese vere
      if (s < 19) { const q = 1100, c = piu(m.p, m.f, curva([[0, 2], [1.6, -4], [3, -13], [6, -28], [19, -55]], s)), o = [cos(ys + 2.2) * q, 7, sin(ys + 2.2) * q], d = hypot(c[0] - o[0], c[1] - o[1], c[2] - o[2]), alta = curva([[0.7, 36], [1.6, 50], [3, 66], [6, 105], [19, 200]], s); return { id: 'tele', tipo: 'guarda', q: [o[0], o[2]], h: 7, verso: [c[0], max(c[1], 9), c[2]], fov: 2 * atan2(alta / 2, d) / rad }; }
      // in volo: una sola ripresa fino allo spazio, che stringe a ogni distacco
      const c = curva([[19, -12], [55, -9], [64, 0.5], [70, 2.5], [76, -2], [118, -2], [126, 3], [136, 1], [160, 1.5], [170, 4], [186, 5], [200, 5.85]], s), lati = 0.66 * liscio(600, 260, s) * liscio(180, 200, s);
      return avvicina('volo', piu(piu(m.p, m.f, c), m.u, lati), y + curva([[19, 2.45], [60, 2.15], [75, 1.95], [124, 2.2], [170, 2.45], [200, 2.75], [420, 2.95]], s), curva([[19, 0.1], [60, 0.2], [126, 0.24], [172, 0.3], [300, 0.2]], s), curva([[19, 92], [50, 72], [63, 46], [72, 36], [84, 52], [116, 50], [126, 25], [138, 33], [160, 31], [169, 16], [184, 12], [200, 5.6]], s), 46); },
    testo(t) { const s = t - T0; return s < -2 ? 'Sottomarino a 30 metri di profondità, Atlantico' : s < 3 ? 'Espulsione' : s < 8 ? 'Accensione in aria' : s > 64 && s < 70 ? 'Separazione del primo stadio' : s >= 70.5 && s < 76 ? 'Via l’ogiva protettiva' : s > 127 && s < 132 ? 'Separazione del secondo stadio' : s > 171 && s < 177 ? 'Espulso il terzo stadio' : s > 187 && s < 196 ? 'Rilascio della testata' : s > 205 && t < -60 ? 'Volo balistico nello spazio' : t > -30 && t < -5 ? 'Rientro nell’atmosfera' : ''; },
    rombo: t => { const s = t - T0; return s > ACC && s < 25 ? 0.9 : s >= 25 && s < 60 ? 0.35 : 0; },
  };
}
export function copione(S, sito) {
  const v = S.caso.vettore, F = v === 'b29' ? aereo(S, sito, false) : v === 'tu95' ? aereo(S, sito, true) : v === 'sottomarino' ? sottomarino(S, sito) : { da: -6, passo: () => 1, attori: () => [], dati: t => [['Scoppio tra', (-t).toFixed(0) + ' s']] };
  F.ripresa = (k, t, x) => { if (t < 0 && F.segui && (k === 'Regia' || k === 'Segui l’ordigno')) { const r = F.segui(t, k === 'Regia'); if (r) return r; } if (k === 'Segui l’ordigno') k = v === 'sottomarino' ? 'Panorama' : 'Dall’aereo'; return k === 'Regia' ? (t < 0 ? { ...dopo('', t, S, sito, x), id: 'largo' } : montaggio(t, S, sito, x)) : dopo(k, t, S, sito, x); };
  return F;
}
