// Dalle grandezze fisiche alla scena: quanta energia, dove, con quali misure. Niente disegno.
// Fonti: Glasstone e Dolan, The Effects of Nuclear Weapons (1977); curve d'onda d'urto di Collins e altri (2005) in fisica.js.
import { Fluido } from './fluido.js';
import { KT } from './fisica.js';
const { min, max, exp, sqrt, hypot, abs, cbrt, log10 } = Math, lim = (x, a = 0, b = 1) => max(a, min(b, x)), sm = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// Raggio massimo della palla di fuoco: 55·W^0,4 m (W in chilotoni): 870 m per 1 Mt, come nella tabella di Glasstone.
export const raggioPalla = kt => 55 * kt ** 0.4;
// Istante del secondo massimo di luce e momento in cui la palla ha finito di crescere
export const secondoMassimo = kt => 0.0417 * kt ** 0.44;
export const fineCrescita = kt => lim(0.63 * kt ** 0.4, 0.3, 30) * 0.9;
// Galleggiamento: metà dell'energia resta come calore nel gas.
const spinta = (kt, V) => 9.81 * 0.5 * kt * KT / (1.2 * 1005 * 290) / V;

// Altezza vera della cima nel tempo: la tabella di Glasstone per 1 Mt segue H·(1 − e^(−t/108 s)); H viene dalle misure (Nagasaki 14 km, Bravo 40, Zar 64).
// Serve da guida alla spinta: la forma nasce dal fluido, il passo della salita da ciò che fu osservato.
const QK = [0, 1, 1.3, 2, 2.66, 3, 4.18, 4.7], QH = [4.5, 11.5, 13.6, 16, 18.6, 21, 39, 64];
export function cimaVera(kt) { const x = log10(max(kt, 1)); let i = 0; while (i < 6 && x > QK[i + 1]) i++; return 1000 * (QH[i] + (QH[i + 1] - QH[i]) * lim((x - QK[i]) / (QK[i + 1] - QK[i]))); }
export function prepara(c) { // c: { kt, quota, modo: 'aria'|'suolo'|'acqua'|'terra', umido, base, secco, tropopausa, polvere, mare }
  const { kt, modo } = c, Rb = raggioPalla(kt), z0 = max(0, c.quota), tP = fineCrescita(kt), piccola = lim((log10(1000) - log10(max(kt, 1))) / 2), e = {};
  let f, dura = kt > 500 ? 600 : kt > 5 ? 720 : 420;
  if (modo === 'acqua' || modo === 'terra') {
    const acqua = modo === 'acqua', k = cbrt(kt / (acqua ? 23 : 104)), Rc = (acqua ? 300 : 175) * k, H = (acqua ? 1900 : 1700) * k; dura = acqua ? 240 : 360;
    f = new Fluido({ nr: 128, nz: 144, R: H * 1.1, H, atmosfera: { tropopausa: 15000 } });
    Object.assign(e, { cade: acqua ? 9 : 13, evapora: acqua ? 90 : 60, raffredda: 2.2, umido: acqua ? 0.5 : 0.12, base: 500, secco: 9000, misto: 0.003, trascina: 0.05, agita: 1.4 });
    const V = (acqua ? 330 : 300) * sqrt(k), t0 = acqua ? 0.05 : 2.9, t1 = acqua ? 4.2 : 6.6;
    { const H1 = (acqua ? 2350 : 3700) * k, ta = (acqua ? 9 : 75) * sqrt(k), h0 = (acqua ? 60 : 90) * k; e.meta = t => t < (acqua ? 1.5 : 7) ? max(h0, H1 * (1 - exp(-t / ta))) : H1 * (1 - exp(-t / ta)); }
    e.colonna = { r0: Rc * (acqua ? 1.02 : 1.25), k: acqua ? 0.52 : 0.95, base: Rc * (acqua ? 0.3 : 0.5), f: 1, t0: acqua ? 0.2 : 3, t1: acqua ? 2 : 4.8, fine: acqua ? 52 : 200, acqua, pronto: 1 };
    { const v0 = acqua ? 42 : 48, tb = acqua ? 9 : 13, Rm = (acqua ? 2300 : 3400) * k, tv = (Rm - Rc) / v0; e.onda = { t0: tb, r: t => Rc + (Rm - Rc) * (1 - exp(-max(0, t - tb) / tv)), h: t => (acqua ? 270 : 260) * k * sm(tb, tb + 14, t) * (1 + t / 400), f: 0.9, acqua }; }
    e.sorgente = (F, dt) => {
      const t = F.t; if (t > t1 * 1.05) return; const g = sm(t0, t0 + 0.3, t) * sm(t1, t1 * 0.45, t), { nr, dr, dz } = F, h = max(1, Math.ceil(40 * k / dz));
      for (let i = 0; i < nr; i++) { const r = (i + 0.5) * dr / Rc; if (r > 1.25) break; const n = F.rumore(i * 0.31, t * 5) * 0.5, parete = exp(-(((r - 0.72) / 0.26) ** 2)), dentro = sm(0.8, 0.3, r);
        for (let j = 0; j <= h; j++) { const q = j * nr + i, v = V * g * (acqua ? parete * 1.1 + dentro * 0.5 : 1 - 0.45 * r) * sm(1.2, 0.95, r) * (1 + n); F.w[q] = max(F.w[q], v); if (j < h && g > 0.05) { F.M[q] = max(F.M[q], g * (acqua ? 3.2 * parete + 0.5 : 2.6) * sm(1.2, 0.95, r)); F[acqua ? 'C' : 'D'][q] = max(F[acqua ? 'C' : 'D'][q], g * sm(1.22, 1, r)); F.b[q] = max(F.b[q], dentro * 14 * g); F.T[q] = max(F.T[q], dentro * g * (acqua ? 0.5 : 0.6)); } } 
        if (!acqua) for (let j = 0; j <= h; j++) { const q = j * (nr + 1) + i + 1; F.u[q] = max(F.u[q], V * g * 0.14 * r); }
      }
    };
  } else {
    const k = 1 + 0.25 * piccola, R0 = Rb * k, suolo = z0 < Rb * 1.0, zc = max(z0, Rb * 0.3), H = max(z0 + Rb * 5, Rb * 7), b0 = min(70, spinta(kt, 4.19 * R0 ** 3) * (suolo ? 1.25 : 1) * (1 + 2.4 * sm(2.2, 4.7, log10(kt))));
    const rs = max(z0, Rb * 2.5) * 1.35, pol = c.polvere ?? 0.5, vicino = sm(6, 2.5, z0 / Rb);
    f = new Fluido({ nr: 112, nz: 160, R: max(H * 0.72, rs * 1.3), H, atmosfera: { tropopausa: c.tropopausa || 11500, N2: kt > 3000 ? 0.0125 : 0.021 } });
    f.semina((r, z) => { const n = f.rumore(r / Rb * 4, z / Rb * 4) + 0.5 * f.rumore(r / Rb * 9 + 7, z / Rb * 9), l = hypot(r, z - zc) / R0 * (1 + n * 0.09); if (l < 1.1) { const q = min(1, (1.1 - l) * 6); return { b: b0 * q, T: q, D: 0.9 * q }; }
      return vicino * pol > 0.05 && z < Rb * (0.16 + 0.3 * (n + 0.3)) && r < rs * (1 + n * 0.5) ? { D: 0.6 * min(1, pol * 1.6) * vicino * sm(1.05, 0.25, r / rs) * lim(0.55 + 1.6 * (f.rumore(r / Rb * 3.1 + 20, 0.5) + 0.5 * n)), b: 2.2 * vicino } : null; });
    Object.assign(e, { umido: c.umido ?? 1, base: c.base ?? 1500, secco: c.secco ?? 11000, suolo: pol * vicino * 0.9, rSuolo: rs, raffredda: 1.7 * sqrt(Rb / 9.81) * (kt > 1e4 ? 1.5 : 1), misto: 0.004 + 0.012 * piccola, trascina: 0.05 + 0.05 * piccola, assesta: 14 });
    { const H1 = cimaVera(kt), c0 = zc + R0, t0 = -108 * Math.log(1 - min(0.9, c0 / H1)); e.meta = t => H1 * (1 - exp(-(t + t0) / 108)); }
    if (vicino * pol > 0.05) e.colonna = { r0: Rb * (suolo ? 0.6 : 1.5), k: suolo ? 0.32 : 0.5, alta: suolo ? 9 : 0.56, base: Rb * 0.9, f: min(1, vicino * (0.35 + pol)), t0: suolo ? 1 : 2, t1: suolo ? 12 : 19 + 5 * piccola, fine: suolo ? 420 : 2000 };
    // polvere sollevata dall'onda d'urto e fumo degli incendi: una coltre bassa che si allarga sulla città (foto di Hiroshima e Nagasaki)
    if (!suolo && vicino * pol > 0.05) { const Rm = 2300 * cbrt(kt / 15), h1 = 620 * cbrt(kt / 15); e.fumo = 1; e.forza = 0.006; e.apre = q => cimaVera(kt) * (0.07 + 0.25 * (1 - exp(-q / 200))); e.onda = { t0: 3, r: t => Rm * (0.25 + 0.75 * (1 - exp(-max(0, t - 3) / 16))) * (1 + t / 1500), h: t => h1 * sm(2, 60, t) * (0.55 + 0.45 * sm(40, 400, t)) * (1 + t / 1200), f: 0.9, coltre: 1 }; }
    if (vicino * pol > 0.05) e.gambo = { r: Rb * (suolo ? 0.55 : 0.75), h: Rb * 0.22, b: 5 * vicino * min(1, pol * 2), dura: 60 + 40 * piccola };
  }
  return { f, e, Rb, z0, tP, dura };
}
// Avanza e consegna fotogrammi chiave a tempi che si diradano: tra uno e l'altro la scena interpola seguendo la corrente.
export function* corri(P) {
  const { f, e, dura, tP } = P; let prossimo = 0, n = 0, v = f.massima(); f.centri(); f.misura();
  const scatta = () => { const { nr, nz } = f, N = nr * nz, a = new Uint8Array(N * 4), b = new Float32Array(N * 2); let vm = 1; for (let k = 0; k < N; k++) { vm = max(vm, abs(f.uc[k]), abs(f.wc[k])); } for (let k = 0; k < N; k++) { a[k * 4] = 255 * sqrt(min(1, f.D[k])); a[k * 4 + 1] = 255 * sqrt(min(1, f.C[k] * 0.8)); a[k * 4 + 2] = 255 * min(1, f.T[k]); a[k * 4 + 3] = 255 * sqrt(min(1, f.M[k] * 0.25)); b[k * 2] = f.uc[k]; b[k * 2 + 1] = f.wc[k]; }
    const i8 = new Int8Array(N * 2); for (let k = 0; k < N * 2; k++) i8[k] = b[k] / vm * 127; const m = f.misura(); return { t: f.t, R: f.dr * nr, H: f.dz * nz, nr, nz, vm, a, v: i8, cima: m.cima, lato: m.lato, testa: m.testa, tutto: m.tutto }; };
  f.pressione(); f.centri(); yield scatta(); prossimo = 0.35;
  while (f.t < dura) {
    v = f.massima(); let dt = min(min(f.dr, f.dz) * 1.35 / v, 0.6 + f.t * 0.02, max(0.1, f.t * 0.12)); if (f.t < 6) dt = min(dt, 0.25); dt = min(dt, prossimo - f.t + 1e-3); f.passo(dt, e); n++;
    const m = f.misura(); if (m.j > 0.8) f.allarga(1, 1.2); if (m.i > 0.75) f.allarga(1.2, 1); if (f.dr < f.dz * 0.85) f.allarga(f.dz * 0.9 / f.dr, 1); if (f.dz < f.dr * 0.55) f.allarga(1, 1.3);
    if (f.t >= prossimo) { f.centri(); yield scatta(); prossimo = f.t + max(0.35, f.t * 0.055); }
  }
}
