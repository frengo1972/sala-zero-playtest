// Una casa fatta di pezzi: assi, montanti, travi, lastre del tetto, mattoni. L'onda d'urto li piega, li stacca e il vento li spinge;
// ognuno cade, rotola e resta dove si ferma. Il moto si calcola una volta sola e si salva in fotogrammi, quindi la scena scorre nei due sensi.
// Modello: vento dell'onda d'urto di Friedlander, resistenza dell'aria m·dv/dt = ½·ρ·Cd·A·|u−v|·(u−v), peso, urto e attrito col suolo, mucchio che cresce.
// Le resistenze dei giunti (quando ogni pezzo si stacca) sono stimate dalle riprese della prova Annie, 17 marzo 1953. I pezzi non si urtano tra loro.
// Riferimento: Glasstone e Dolan, cap. V: primo piano demolito, secondo caduto sopra, tetto a tratti davanti e dietro, timpani aperti in fuori, camino in più tronchi.
import { programma } from './motore/gl.js';
import { COMUNE, POLVERONE, MATERIALE } from './shader.js';
import { GLSL_MATERIALI } from './motore/materiali.js';
const { PI, sin, cos, sqrt, exp, max, min, hypot, floor, ceil, abs, atan2 } = Math, lim = (v, a = 0, b = 1) => max(a, min(b, v)), liscio = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const FOTOGRAMMI = 96, DURATA = 9; // l'istante del fotogramma i è DURATA·(i/95)²: fitti all'inizio, quando tutto si muove
// materie: kg/m³, rugosità del volo
const DENSO = [480, 500, 1500, 500, 1700, 2400, 450, 750, 1700, 520, 1200];
export const M = { assi: 0, montante: 1, scandole: 2, tavolato: 3, mattoni: 4, vetro: 5, persiana: 6, pannello: 7, tegole: 8, solaio: 9, intonaco: 10 };
function dado(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qr = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const qa = (x, y, z, a) => { const l = hypot(x, y, z) || 1, s = sin(a / 2) / l; return [x * s, y * s, z * s, cos(a / 2)]; };

// ---------- i pezzi da fermi. Casa: x lungo il colmo, z in profondità, y in alto. Ogni pezzo: centro, mezze misure, inclinazione attorno a x, materia, faccia
function pezzi(tipo, r) {
  const P = [], us = tipo === 'nevada', W = us ? 10.2 : 8, D = us ? 7.5 : 6.4, hm = us ? 5.5 : 3.6, H = us ? 8.1 : 5.5, piani = us ? 2 : 1;
  const metti = (c, h, mat, parte, pend = 0) => P.push({ c, h, mat, parte, pend, s: r() });
  // una parete rivestita di assi con giunti sfalsati. n: 0 davanti (−z), 1 dietro, 2 destra (+x), 3 sinistra
  const fila = (n, y, alt, l0, l1, mat, passo, sp) => { let a = l0 - r() * passo * 0.8; while (a < l1 - 0.02) { const b = min(l1, a + passo * (0.7 + 0.6 * r())), A = max(a, l0); if (b - A > 0.04) { const m = (A + b) / 2, g = (b - A) / 2, o = (n < 2 ? D : W) / 2 * (n & 1 ? 1 : -1); n < 2 ? metti([m, y, o], [g, alt / 2, sp], mat, n) : metti([-o, y, m], [sp, alt / 2, g], mat, n); } a = b; } };
  const ra = us ? 0.24 : 0.36, riv = us ? M.assi : M.assi, pas = us ? 2.3 : 1.8;
  for (let n = 0; n < 4; n++) { const L = (n < 2 ? W : D) / 2; for (let y = ra / 2; y < hm; y += ra) fila(n, y, ra * 1.04, -L, L, riv, pas, 0.014); }
  for (const n of [2, 3]) for (let y = hm + ra / 2; y < H - 0.15; y += ra) { const L = D / 2 * (1 - (y - hm) / (H - hm)); fila(n, y, ra * 1.04, -L, L, riv, pas, 0.014); }
  // ossatura: montanti, correnti, tramezzi, solai
  const ps = us ? 0.85 : 1.1; for (let p = 0; p < piani; p++) { const h = hm / piani, y = h * (p + 0.5); for (const z of [-D / 2 + 0.1, D / 2 - 0.1]) for (let x = -W / 2 + 0.1; x <= W / 2; x += ps) metti([x, y, z], [0.03, h / 2 - 0.02, 0.055], M.montante, z < 0 ? 0 : 1); for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) for (let z = -D / 2 + ps; z < D / 2 - 0.3; z += ps) metti([x, y, z], [0.055, h / 2 - 0.02, 0.03], M.montante, x > 0 ? 2 : 3);
    for (let i = 0; i < (us ? 8 : 4); i++) { const k = (i + 0.5) / (us ? 8 : 4); metti([(k - 0.5) * W * 0.96, y, (i % 3 - 1) * 0.5], [W / (us ? 16 : 8) * 0.96, h / 2 - 0.1, 0.03], us ? M.pannello : M.intonaco, 4); }
    for (const z of [-D / 2 + 0.12, D / 2 - 0.12]) for (let i = 0; i < 4; i++) metti([((i + 0.5) / 4 - 0.5) * W, h * (p + 1) - 0.06, z], [W / 8, 0.05, 0.06], M.montante, z < 0 ? 0 : 1); }
  for (let p = 0; p <= piani; p++) { const y = max(0.05, hm / piani * p); for (let i = 0; i < (us ? 9 : 6); i++) for (let j = 0; j < 3; j++) { const n = us ? 9 : 6; metti([((i + 0.5) / n - 0.5) * W * 0.97, y, ((j + 0.5) / 3 - 0.5) * D * 0.97], [W / n / 2 * 0.97, 0.025, D / 6 * 0.98], M.solaio, p ? 5 : 9); } if (p) for (let x = -W / 2 + 0.4; x < W / 2; x += 0.85) metti([x, y - 0.14, 0], [0.025, 0.1, D / 2 * 0.95], M.montante, 5); }
  // tetto: puntoni, tavolato, manto
  const lf = hypot(H - hm, D / 2), al = atan2(H - hm, D / 2), sbx = us ? 0.25 : 0.55, lt = lf + (us ? 0.3 : 0.6);
  for (const l of [-1, 1]) { const su = (a, off, x) => { const z = l * (D / 2 - a * cos(al)), y = hm + a * sin(al); return [x, y + off * cos(al), z + l * off * sin(al)]; }, a0 = lf - lt, pd = l * al; // a: distanza dalla gronda lungo la falda
    for (let x = -W / 2; x <= W / 2 + 0.01; x += us ? 0.85 : 1) metti(su((a0 + lf) / 2, 0.02, x), [0.025, 0.06, lt / 2], M.montante, l < 0 ? 6 : 7, pd);
    const nt = us ? 9 : 5; for (let j = 0; j < nt; j++) { const a = a0 + lt * (j + 0.5) / nt; let x = -W / 2 - sbx - r(); while (x < W / 2 + sbx) { const b = min(x + 1.8 + 1.6 * r(), W / 2 + sbx), A = max(x, -W / 2 - sbx); if (b - A > 0.05) metti(su(a, 0.1, (A + b) / 2), [(b - A) / 2, 0.012, lt / nt / 2], M.tavolato, l < 0 ? 6 : 7, pd); x = b; } }
    const nr = us ? 14 : 9, lx = us ? 0.52 : 0.5; for (let j = 0; j < nr; j++) { const a = a0 + lt * (j + 0.5) / nr; for (let x = -W / 2 - sbx - (j & 1) * lx / 2; x < W / 2 + sbx - 0.01; x += lx) { const A = max(x, -W / 2 - sbx), B = min(x + lx, W / 2 + sbx); if (B - A > 0.03) metti(su(a, us ? 0.13 : 0.15, (A + B) / 2), [(B - A) / 2 * 0.995, us ? 0.008 : 0.03, lt / nr / 2 * 1.06], us ? M.scandole : M.tegole, l < 0 ? 8 : 10, pd); } } }
  const fin = (n, u, y, w, h, pers) => { const o = (n < 2 ? D : W) / 2 * (n & 1 ? 1 : -1), e = 0.03, f = (c, g, mat, k) => n < 2 ? metti([c[0], c[1], o + (n & 1 ? e + k : -e - k)], [g[0], g[1], 0.012], mat, n + 20) : metti([-(o + (n & 1 ? e + k : -e - k)), c[1], c[0]], [0.012, g[1], g[0]], mat, n + 20); f([u, y], [w / 2, h / 2], M.vetro, 0); if (pers) for (const k of [-1, 1]) f([u + k * (w / 2 + 0.2), y], [0.18, h / 2], M.persiana, 0.01); };
  if (us) { for (const p of [0, 1]) { for (const u of [-3.7, 3.7]) { fin(0, u, 1.55 + p * 2.7, 1.0, 1.45, 0); fin(1, u, 1.55 + p * 2.7, 1, 1.45, 1); } if (p) fin(0, 0, 4.35, 0.75, 1.15, 0); for (const n of [2, 3]) for (const u of [-2.1, 2.1]) fin(n, u, 1.55 + p * 2.7, 0.9, 1.4, 1); } metti([0, 1.1, -D / 2 - 0.03], [0.5, 1.05, 0.02], M.tavolato, 20);
    metti([-0, 0.12, -D / 2 - 0.9], [1.3, 0.14, 0.75], M.intonaco, 9); // gradino d'ingresso
    for (let y = 0; y < 9.3; y += 0.42) { const g = y < 3.2 ? 0.95 : 0.55; for (const k of [-1, 1]) metti([-W / 2 - 0.33, y + 0.21, k * g / 2], [0.32, 0.215, g / 2], M.mattoni, 11); }
  } else { for (const n of [0, 1]) for (let i = 0; i < 3; i++) fin(n, (i - 1) * 2.5, 1.5, 1.5, 1.5, 0); for (const n of [2, 3]) fin(n, 0.8, 1.6, 1.3, 1.1, 0); }
  return { P, W, D, hm, H };
}
// Quando si stacca ogni parte, in secondi dall'arrivo dell'onda: minimo e ampiezza. Davanti, dietro, destra, sinistra, tramezzi, solaio, puntoni davanti e dietro, manto davanti, -, manto dietro, camino.
const STACCO = { 0: [0.3, 0.36], 1: [0.36, 0.32], 2: [0.1, 0.38], 3: [0.1, 0.38], 4: [0.34, 0.32], 5: [0.46, 0.3], 6: [0.34, 0.26], 7: [0.36, 0.32], 8: [0.32, 0.22], 9: [1e9, 0], 10: [0.24, 0.3], 11: [0.4, 0.4] };
export function simula({ tipo = 'nevada', verso = 0, q0 = 73, td = 1.1, seme = 7 }) {
  const r = dado(seme), { P, W, D, hm, H } = pezzi(tipo, r), n = P.length, F = FOTOGRAMMI, pose = new Float32Array(n * F * 8), geo = new Float32Array(n * 12), e = [sin(verso), cos(verso)], svelto = (73 / q0) ** 0.8;
  const CELLE = 200, LATO = 0.5, mucchio = new Float32Array(CELLE * CELLE), cella = (x, z) => { const i = floor(x / LATO) + CELLE / 2, j = floor(z / LATO) + CELLE / 2; return i < 0 || j < 0 || i >= CELLE || j >= CELLE ? -1 : j * CELLE + i; };
  const vento = tau => tau < 0 ? 0 : tau < td ? q0 * (1 - tau / td) * exp(-0.5 * tau / td) : tau < 3.5 * td ? -q0 * 0.07 * sin(PI * (tau - td) / (2.5 * td)) : 0;
  // deformazione prima del distacco: le pareti si imbarcano, il tetto si solleva, l'ossatura si inclina sottovento
  const def = (p, c, tau) => { const s = lim(tau / 0.5 / svelto), b = s * s * (3 - 2 * s), y = c[1] / H, lean = 1.5 * max(tau, 0) ** 2 / svelto ** 2 * y, o = [e[0] * lean, 0, e[1] * lean], k = p.parte % 20, u = (k === 2 || k === 3 ? c[2] / D : c[0] / W) * 2, pancia = (1 - u * u) * sin(PI * lim(c[1] / hm)) , onda = sin(c[0] * 2.3 + c[1] * 3.1 + 1) * 0.5 + sin(c[1] * 5.7 - c[0] * 1.3) * 0.5;
    if (k < 4) { const N = [[0, -1], [0, 1], [1, 0], [-1, 0]][k], f = N[0] * e[0] + N[1] * e[1], a = f < -0.3 ? -(0.75 * pancia + 0.26 * onda) * b * -f : (0.5 * pancia + 0.1 * onda) * b; o[0] += N[0] * a; o[2] += N[1] * a; }
    else if (k >= 6 && k <= 10 && k !== 9) { const d = lim((H - c[1]) / (H - hm)), f = k === 6 || k === 8 ? 1 : 0.5; o[1] += f * b * (1 - u * u * 0.85) * (0.2 + 1.5 * d ** 1.3) * 1.15; } else if (k === 5) o[1] -= 0.5 * b * (1 - u * u); return o; };
  const ordine = P.map((p, i) => { const k = p.parte % 20, [a, b] = STACCO[k], al = lim(p.c[1] / H); let t = a + b * (k === 11 ? 1 - al * 0.9 : p.s ** 1.3); if (p.mat === M.vetro) t = 0.01 + 0.03 * p.s; else if (p.mat === M.persiana) t = 0.06 + 0.3 * p.s; else if (p.mat === M.scandole || p.mat === M.tegole) t = 0.01 + 0.24 * p.s ** 1.2 + (k === 10 ? 0.08 : 0); if (k === 0 && p.mat === M.montante) t += 0.14; if (k >= 8 && k <= 10 && k !== 9) t += 0.14 * al * p.s; return [t * svelto + (p.c[0] * e[0] + p.c[2] * e[1] + D / 2) / 420, i]; }).sort((a, b) => a[0] - b[0]);
  const istanti = Array.from({ length: F }, (_, i) => DURATA * (i / (F - 1)) ** 2), DT = 1 / 120;
  for (const [t0, i] of ordine) {
    const p = P[i], fermo = t0 > 1e6, q0r = qa(1, 0, 0, p.pend), [hx, hy, hz] = p.h, area = 4 * (hx * hy + hy * hz + hx * hz) * 0.55, m = max(8 * hx * hy * hz * DENSO[p.mat], 0.3), lungo = max(hx, hy, hz), rr = [r(), r(), r(), r(), r(), r()], k = p.parte % 20;
    geo.set([...p.c, p.mat, ...p.h, p.pend, p.s, p.parte, lungo === hx ? 0 : lungo === hy ? 1 : 2, r()], i * 12);
    // molti pezzi restano impigliati agli altri: prendono poco vento e cadono nel mucchio
    const legato = rr[0] < (p.mat === M.scandole ? 0.04 : p.mat === M.tegole ? 0.35 : k === 11 || p.mat === M.montante || k === 5 ? 0.7 : k === 8 || k === 10 ? 0.12 : k === 4 ? 0.45 : 0.28), cop = legato ? 0.2 + 0.35 * rr[1] ** 2 : 0.7 + 0.8 * rr[1], beta = 0.5 * 1.2 * 1.15 * area * (p.mat === M.scandole && !legato ? 1.5 : cop) * 0.8 / m;
    let x = null, v, w, q = [0, 0, 0, 1], t = 0, posa = false, conta = 0, piatto = null;
    const scrivi = (f, X, Q) => pose.set([...X, 0, ...Q], (f * n + i) * 8), defq = tau => { if (fermo) return [p.c, [0, 0, 0, 1]]; const d = def(p, p.c, tau), e1 = 0.3, A = def(p, [p.c[0] + e1, p.c[1], p.c[2]], tau), B = def(p, [p.c[0], p.c[1] + e1, p.c[2]], tau), C = def(p, [p.c[0], p.c[1], p.c[2] + e1], tau); const R = [(B[2] - d[2] - (C[1] - d[1])) / e1 / 2, (C[0] - d[0] - (A[2] - d[2])) / e1 / 2, (A[1] - d[1] - (B[0] - d[0])) / e1 / 2]; if (k < 2) { R[0] *= 2; R[1] *= 2; } else if (k < 4) { R[2] *= 2; R[1] *= 2; } else R[0] *= 2, R[2] *= 2; return [[p.c[0] + d[0], p.c[1] + d[1], p.c[2] + d[2]], qa(...R, hypot(...R))]; };
    for (let f = 0; f < F; f++) {
      const T = istanti[f]; if (fermo || T <= t0) { scrivi(f, ...defq(T)); continue; }
      if (!x) { t = t0; const a = defq(t0), b = defq(t0 - 0.02); x = [...a[0]]; q = a[1]; v = a[0].map((c, j) => (c - b[0][j]) / 0.02); const u = vento(t0 - 0), g = k === 2 ? [1, 0] : k === 3 ? [-1, 0] : [0, 0], f0 = p.mat === M.tegole ? 0.3 : k === 8 ? 1 : k === 6 || k === 10 ? 0.6 : k === 7 ? 0.5 : 0; // la casa chiusa resta per un attimo più in pressione del vento che le scorre attorno: tetto in su e timpani in fuori, ma di poco; il resto lo fa il vento
        v[1] += f0 * (2 + 4 * rr[2]) * q0 / 73 + (k < 5 ? rr[2] : 0); v[0] += g[0] * (1 + 2.5 * rr[3]) * (legato ? 0.5 : 1) + (rr[3] - 0.5) * 1.2; v[2] += (rr[4] - 0.5) * 1.2; const wm = min(13, (legato ? 2.5 : 7) * (0.4 + rr[5]) / max(lungo, 0.35)); const an = rr[4] * 6.28, zz = rr[2] * 2 - 1, ro = sqrt(1 - zz * zz); w = [cos(an) * ro * wm, zz * wm, sin(an) * ro * wm]; }
      while (t < T && !posa) {
        const Q = qm(q, q0r), ax = qr(Q, [1, 0, 0])[1], ay = qr(Q, [0, 1, 0])[1], az = qr(Q, [0, 0, 1])[1], sost = abs(ax) * hx + abs(ay) * hy + abs(az) * hz, c = cella(x[0], x[2]), suolo = (c < 0 ? 0 : mucchio[c]);
        const tt = t - (x[0] * e[0] + x[2] * e[1] + D / 2) / 420, riparo = tt < 0.3 && abs(x[0]) < W / 2 && abs(x[2]) < D / 2 && x[1] < hm ? 0.4 : 1, u = vento(tt) * riparo * (0.55 + 0.45 * lim(x[1] / 3)), tu = 0.11 * u, ru = [u * e[0] + tu * sin(t * 23 + rr[1] * 50) - v[0], tu * (0.45 + 0.9 * sin(t * 17 + rr[2] * 50)) - v[1], u * e[1] + tu * cos(t * 19 + rr[3] * 50) - v[2]], s = hypot(...ru), kk = min(beta * s, 1 / DT * 0.5);
        for (let j = 0; j < 3; j++) v[j] += ru[j] * kk * DT; v[1] -= 9.81 * DT; for (let j = 0; j < 3; j++) x[j] += v[j] * DT;
        if (x[1] - sost < suolo) { x[1] += (suolo + sost - x[1]) * 0.5; if (v[1] < 0) v[1] *= -0.18 * rr[5]; const a = exp(-DT * (4 + 5 * rr[3])); v[0] *= a; v[2] *= a; w = w.map(o => o * exp(-DT * 7));
          // si corica sulla faccia più larga; nel mucchio resta un po' storto
          const l = [ax, ay, az], mi = hx <= hy && hx <= hz ? 0 : hy <= hz ? 1 : 2, nn = qr(Q, mi === 0 ? [1, 0, 0] : mi === 1 ? [0, 1, 0] : [0, 0, 1]), sg = nn[1] < 0 ? -1 : 1; piatto ??= (() => { const st = (legato ? 0.34 : 0.1) * min(1, 0.3 + suolo * 1.4), g = [(rr[1] - 0.5) * st * 2, 1, (rr[2] - 0.5) * st * 2], h = hypot(...g); return g.map(o => o / h); })();
          const d = nn.map(o => o * sg), ass = [d[1] * piatto[2] - d[2] * piatto[1], d[2] * piatto[0] - d[0] * piatto[2], d[0] * piatto[1] - d[1] * piatto[0]], an = Math.asin(lim(hypot(...ass), 0, 1)) * min(1, DT * 9); if (an > 1e-4) q = qm(qa(...ass, an), q); void l; }
        const om = hypot(...w); if (om > 1e-3) q = qm(qa(...w, om * DT), q); const h = hypot(...q); q = q.map(o => o / h);
        if (x[1] - sost < suolo + 0.05 && hypot(...v) < 0.35) { if (++conta > 50) { posa = true; const th = 2 * min(hx, hy, hz), R = qr(qm(q, q0r), lungo === hx ? [1, 0, 0] : lungo === hy ? [0, 1, 0] : [0, 0, 1]), ns = max(1, ceil(lungo * 2 / LATO)); for (let j = 0; j < ns; j++) { const o = ((j + 0.5) / ns * 2 - 1) * lungo, cc = cella(x[0] + R[0] * o, x[2] + R[2] * o); if (cc >= 0) mucchio[cc] = min(mucchio[cc] + th * 0.5 + 0.012, 2.2); } } } else conta = 0;
        t += DT;
      }
      scrivi(f, x, q);
    }
  }
  for (let i = 0; i < n; i++) { let a = null; for (let f = 0; f < F; f++) { const o = (f * n + i) * 8 + 4; if (a && a[0] * pose[o] + a[1] * pose[o + 1] + a[2] * pose[o + 2] + a[3] * pose[o + 3] < 0) for (let j = 0; j < 4; j++) pose[o + j] *= -1; a = pose.subarray(o, o + 4); } }
  return { n, geo, pose, W, D, hm, H };
}

const V = COMUNE + `layout(location=0) in vec4 aC;layout(location=1) in vec4 aH;layout(location=2) in vec4 aS;uniform mat4 uVP;uniform highp sampler2D uPose;uniform float uPosa;uniform vec4 uCasaA,uCasaB,uCasaC; // x, z, scala lungo x, scala lungo z | angolo, scala in alto, suolo, fotogramma | arso, seme, calore ricevuto, tempo dall'arrivo
out vec3 vP,vN,vL,vNl;flat out vec4 vS;flat out vec3 vH;
vec3 ru(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){int k=gl_VertexID%6,f=gl_VertexID/6;vec2 c=vec2(k==1||k==2||k==4?1.:-1.,k==2||k==4||k==5?1.:-1.);vec3 n=f<2?vec3(f==0?1.:-1.,0.,0.):f<4?vec3(0.,f==2?1.:-1.,0.):vec3(0.,0.,f==4?1.:-1.),p=f<2?vec3(n.x,c.x,c.y*n.x):f<4?vec3(c.y*n.y,n.y,c.x):vec3(c.x*n.z,c.y,n.z);
 vec3 S=vec3(uCasaA.z,uCasaB.y,uCasaA.w),l=p*aH.xyz;float cp=cos(aH.w),sp=sin(aH.w);vec3 g=vec3(l.x,l.y*cp-l.z*sp,l.y*sp+l.z*cp)*S,m=normalize(vec3(n.x,n.y*cp-n.z*sp,n.y*sp+n.z*cp)/S);
 float fr=clamp(uCasaB.w,0.,94.999);int a=int(fr),i=gl_InstanceID*2;float w=fr-float(a);vec3 x=mix(texelFetch(uPose,ivec2(i,a),0).xyz,texelFetch(uPose,ivec2(i,a+1),0).xyz,w);vec4 q=normalize(mix(texelFetch(uPose,ivec2(i+1,a),0),texelFetch(uPose,ivec2(i+1,a+1),0),w));
 x=vec3(aC.x*S.x+(x.x-aC.x),x.y*S.y,aC.z*S.z+(x.z-aC.z))+ru(q,g);m=ru(q,m);{vec3 vel=(texelFetch(uPose,ivec2(i,a+1),0).xyz-texelFetch(uPose,ivec2(i,a),0).xyz)/(9.*float(2*a+1)/9025.)*uPosa;float vl=length(vel);if(vl>.01)x+=vel*min(1.,1.6/vl)*clamp(dot(m,vel)/vl*3.,-.5,.5);} // mosso della pellicola: il pezzo si allunga lungo il suo moto
 float s=sin(uCasaB.x),co=cos(uCasaB.x);vec2 W=uCasaA.xy+vec2(x.x*co-x.z*s,x.x*s+x.z*co);
 vP=vec3(W.x,uCasaB.z+x.y-dot(W,W)/(2.*RT),W.y);vN=vec3(m.x*co-m.z*s,m.y,m.x*s+m.z*co);vL=l;vNl=vec3(n);vH=aH.xyz;vS=vec4(aC.w,aS.x,aS.y,aS.z);gl_Position=uVP*vec4(vP,1.);if(distance(uCam,vP)<9.&&uCasaC.w>0.)gl_Position=vec4(2.,2.,2.,1.);}`;
const F = COMUNE + POLVERONE + MATERIALE + GLSL_MATERIALI + `in vec3 vP,vN,vL,vNl;flat in vec4 vS;flat in vec3 vH;layout(location=0) out vec4 o;uniform vec4 uCasaC,uCasaB;uniform float uFotoSi,uVernice;uniform sampler2D uOmbra;uniform vec3 uOmbraC;
void main(){vec3 V=uCam-vP;float D=length(V);V/=D;vec3 N=normalize(vN);float m=vS.x,s=vS.y,pa=vS.z,rf=.85,F0=0.;vec3 tL=vL+vec3(s*7.3,s*5.1,s*3.9),ln=vNl,c;vec2 u=vS.w<.5?vec2(tL.x,vL.y+vL.z):vS.w<1.5?vec2(tL.y,vL.x+vL.z):vec2(tL.z,vL.x+vL.y); // u.x corre lungo la fibra
 bool fuori=m<.5&&(pa<.5?vNl.z<-.5:pa<1.5?vNl.z>.5:pa<2.5?vNl.x>.5:vNl.x<-.5);vec3 legno=mix(vec3(.30,.20,.115),vec3(.42,.31,.19),s);
 if(uFotoSi>.5)legno*=mix(.5,1.,clamp(foto(vec2(u.x*.35,u.y*.45+s*3.),8.).g,0.,1.6));else legno*=.75+.5*r3(vec3(u.x*.3,u.y*6.,s)).r;
 if(uVernice<.5)legno=mix(legno,vec3(dot(legno,vec3(.3,.5,.2)))*vec3(1.,.95,.88),.55+.35*s);
 if(m<.5){c=legno;if(fuori){vec3 v=mix(mix(vec3(.10,.075,.055),vec3(.17,.145,.115),s),vec3(.80,.79,.75)*(.93+.07*s),uVernice);if(uVernice<.5)c=v*(uFotoSi>.5?foto(vec2(u.x*.45,u.y*.45+s),8.):vec3(1.));else c=v;c*=mix(.5,1.,clamp(smoothstep(0.,.035,vL.y+vH.y)+D*.006,0.,1.));}}
 else if(m<1.5)c=legno*1.05;else if(m<2.5){c=mix(vec3(.50,.50,.49),vec3(.66,.65,.63),s);c*=.9+.2*r3(vec3(u*3.,s)).r;}
 else if(m<3.5)c=legno*.95;else if(m<4.5){vec2 b=vec2(vNl.x!=0.?tL.z:tL.x,tL.y)/vec2(.21,.075);b.x+=.5*mod(floor(b.y),2.);vec2 fb=fract(b);float ma=step(.94,fb.x)+step(.86,fb.y),h=hash(floor(b)+s);c=mix(mix(vec3(.25,.105,.07),vec3(.38,.17,.115),h),vec3(.45,.43,.39),min(ma,1.)*clamp(1.5-D*.02,.2,1.));}
 else if(m<5.5){c=vec3(.015,.018,.02);vec2 q=vNl.x!=0.?vL.zy:vL.xy;vec2 h=vNl.x!=0.?vH.zy:vH.xy;float bx=min(abs(q.x),abs(abs(q.x)-h.x*.5));float tel=step(h.x-.07,abs(q.x))+step(bx,.018);if(uVernice>.5)c=mix(c,vec3(.78),min(tel,1.));else c=mix(vec3(.50,.47,.38),vec3(.09,.065,.045),min(tel,1.));F0=.04*step(uCasaC.w,0.);rf=.15;}
 else if(m<6.5)c=mix(vec3(.045,.06,.055),vec3(.62,.61,.58),uVernice)*(.8+.3*step(.5,fract(vL.y*16.)));else if(m<7.5)c=vec3(.60,.585,.55)*(.85+.3*r3(tL*.8).r);
 else if(m<8.5){c=mix(vec3(.062,.066,.072),vec3(.13,.125,.12),s*s);if(uFotoSi>.5)c*=foto(u/2.1,7.);}
 else if(m<9.5)c=legno*.9;else{c=vec3(.33,.29,.23);if(uFotoSi>.5)c*=fotoTri(tL,ln,2.,4.,.3,rf);}
 // calore del lampo: la vernice rivolta alla palla di fuoco annerisce
 {float k=uCasaC.z*(fuori||pa<.5&&m<1.5||m>4.5&&m<6.5||m>1.5&&m<2.5?1.:0.)*step(abs(pa-20.*step(19.,pa)),.5);float n=r3(vec3(vP.xz*.07,vP.y*.35+s*.2)).r;c*=mix(1.,mix(.035,.14,smoothstep(.3,.75,n))+.12*step(.95,s),clamp(k,0.,1.));}
 float spo=smoothstep(.15,1.2,uCasaC.w);c=mix(c,mix(c,vec3(.34,.30,.25),.35),spo*(.4+.6*r3(vP*.6).g)); // polvere addosso
 c=mix(c,vec3(.024,.022,.021)+c*.10,uCasaC.x*(.75+.25*s));
 vec2 q=sulSuolo(vP),uo=(q-uOmbraC.xy)/uOmbraC.z+.5;vec2 om=uo.x>0.&&uo.y>0.&&uo.x<1.&&uo.y<1.?textureLod(uOmbra,uo,0.).rg:vec2(1.);vec3 sl=soleA(vP),ci=cieloA(dot(su(vP),uSole)),cs=c*sl*max(dot(N,uSole),0.)*om.g,cl=c*lume(vP,N,.05),l=cs+cl+c*ci*diffuso(N)*(.45+.55*om.g);
 float alt=max(vP.y-uCasaB.z,0.);float lt=max(lumi(l),1e-5);vec3 R=polverone(l,vP,q,alt,D,sl,ci);oM=materia(N,F0,rf,lumi(cs)/lt*(1.-gK),lumi(cl)/lt*(1.-gK),hash(gl_FragCoord.xy+3.));o=vec4(R,codD(D));}`;
export class Case {
  constructor(gl) { this.gl = gl; this.p = programma(gl, V, F, 'casa a pezzi'); this.po = programma(gl, V, 'void main(){}', 'ombra della casa'); this.R = new Map(); }
  // le ricette si calcolano alla prima richiesta e restano: direzione dell'onda rispetto alla casa, forza del vento
  ricetta(o) {
    const k = JSON.stringify(o); let R = this.R.get(k); if (R) return R; const { gl } = this; R = simula(o); R.vao = gl.createVertexArray(); gl.bindVertexArray(R.vao); R.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, R.buf); gl.bufferData(gl.ARRAY_BUFFER, R.geo, gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    R.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, R.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, R.n * 2, FOTOGRAMMI, 0, gl.RGBA, gl.FLOAT, R.pose); for (const a of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, a, gl.NEAREST); for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE); delete R.pose; this.R.set(k, R); return R;
  }
  // L: [{ ricetta, x, z, lx, lz, angolo, sy, suolo, tau, arso, seme, caldo, vernice }]. tau: secondi dall'arrivo dell'onda, negativo prima
  disegna(L, ...u) { const { gl } = this; gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); this.p.usa(...u); this.lancia(this.p, L); }
  ombre(L, vp) { const { gl } = this; gl.disable(gl.CULL_FACE); this.po.usa({ uVP: vp }); this.lancia(this.po, L); }
  lancia(p, L) { const { gl } = this; for (const c of L) { const R = this.ricetta(c.ricetta); gl.bindVertexArray(R.vao); p.usa({ uPose: R.tex, uCasaA: [c.x, c.z, c.lx ? c.lx / R.W : 1, c.lz ? c.lz / R.D : 1], uCasaB: [c.angolo, c.sy || 1, c.suolo, (FOTOGRAMMI - 1) * sqrt(lim(c.tau / DURATA))], uCasaC: [c.arso || 0, c.seme || 0, c.caldo || 0, c.tau], uVernice: c.vernice ?? 1, uPosa: c.posa || 0 }); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, R.n); } gl.bindVertexArray(null); }
}

// Fumo della vernice prima dell'urto e polvere dopo: sbuffi, ognuno funzione del tempo. c: casa; t: secondi dallo scoppio; ap: arrivo dell'onda
const caso = (i, k) => { const x = sin(i * 127.1 + k * 311.7 + 3.7) * 43758.5453; return x - floor(x); };
export function sbuffiCasa(c, t, ap, W = 10.2, D = 7.5, H = 8.1) {
  const L = [], co = cos(c.angolo), s = sin(c.angolo), qui = (x, y, z) => [c.x + x * co - z * s, c.suolo + y, c.z + x * s + z * co], tau = t - ap, v = 68, largo = a => 1 - exp(-a * 1.4);
  const vola = a => a <= 0 ? 0 : v * 0.62 * (1 - exp(-1.6 * a)) - max(a - 1.6, 0) * 1.2;
  // il fumo esce dalle assi in filetti che salgono e si piegano
  if (c.fuma && t > 0.1 && tau < 0.45) for (let i = 0; i < 1000; i++) { if (tau > 0 && i % 3) continue; const f = i % 34, n = 0.3 + caso(i, 1) * 1.15; if (t < n) continue; const a = min(t, ap) - n, y0 = 0.3 + caso(i, 3) * 5.2, su = a * (1.1 + 1.7 * caso(f, 5)), w = vola(tau - 0.005) * (0.8 + 0.5 * caso(i, 6)), x = ((f + 0.5) / 34 - 0.5) * W * 1.02 + (caso(i, 2) - 0.5) * 0.45 + sin(y0 * 1.7 + su * 2.1 + f) * 0.2 * a; L.push([...qui(x, y0 + su + w * 0.1, -D / 2 - 0.1 - caso(i, 4) * 0.2 - 0.5 * a * (0.5 + caso(f, 7)) + w), 0.3 + 0.42 * a * (0.5 + caso(i, 7)) + w * 0.07, lim(a * 6) * 0.75 * exp(-max(tau, 0) * 9), caso(i, 8), 5, 0]); }
  if (tau <= 0) return L;
  // polvere, intonaco e vernice: dai timpani subito, da tutta la casa quando si apre
  for (let i = 0; i < 260; i++) { const lato = i % 2, n = lato ? 0.01 + caso(i, 11) ** 1.4 * 0.75 : 0.3 + caso(i, 11) ** 1.3 * 0.9, a = tau - n; if (a < 0) continue; const g = i % 4 === 1 ? 1 : -1, w = vola(a) * (0.06 + 0.75 * caso(i, 15) ** 1.6), x = lato ? g * (W / 2 + 0.3 + (0.6 + 2.6 * caso(i, 12)) * largo(a * 2)) : (caso(i, 12) - 0.5) * W, y = caso(i, 13) * H * (lato ? 0.7 : 0.9), z = (caso(i, 14) - 0.5) * D; L.push([...qui(x * (1 + w * 0.02), max(y + w * 0.06 - a * 0.25, 0.5), z + w), 1.1 + (lato ? 3 : 3) * largo(a) * (0.5 + caso(i, 16)), lim(a * 10) * (lato ? 0.3 : 0.16) * exp(-a / 1.1), caso(i, 17), 6, 0]); }
  // sabbia alzata dal suolo, bassa e veloce
  for (let i = 0; i < 120; i++) { const a = tau - caso(i, 21) * 0.7 + 0.02; if (a < 0) continue; const w = vola(a) * (0.35 + 0.5 * caso(i, 24)), r0 = 1.8 + 3.2 * largo(a) * (0.5 + caso(i, 25)); L.push([...qui((caso(i, 22) - 0.5) * 80, r0 * 0.1, (caso(i, 23) - 0.68) * 62 + w), r0, lim(a * 4) * 0.045 * exp(-a / 2.6), caso(i, 26), 6, 0]); }
  return L;
}
