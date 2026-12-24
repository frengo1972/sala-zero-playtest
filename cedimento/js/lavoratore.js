// Il calcolo della fisica gira qui, separato dal disegno. La pagina chiede un tratto di tempo, il Worker lo calcola
// entro un limite di tempo reale: se il crollo è troppo pesante la scena rallenta, ma la fisica resta la stessa.
import { Mondo, SPENTO, AUTO, SFERA, VICINO, FISSO, IMPALCATO } from './fisica.js';
import { costruisci } from './opere/indice.js';
import { Traffico } from './traffico.js';

let m = null, tr = null, o = null, resto = 0, sfere = [], limite = 22, info = null, gruppi = null;

function stato() {
  const n = m.usati, a = new Float32Array(m.N * 12), s = m.sforzi(); const { x, q, qb, half, half0, fl, temp, integ } = m;
  for (let i = 0, k = 0; i < n; i++, k += 12) {
    const b = i * 4, p = i * 3, qx = q[b], qy = q[b + 1], qz = q[b + 2], qw = q[b + 3], X = qb[b], Y = qb[b + 1], Z = qb[b + 2], W = qb[b + 3], via = fl[i] & SPENTO && !(fl[i] & AUTO);
    a[k] = x[p]; a[k + 1] = x[p + 1]; a[k + 2] = x[p + 2]; a[k + 3] = via ? 0 : half[p] / half0[p];
    a[k + 4] = qw * X + qx * W + qy * Z - qz * Y; a[k + 5] = qw * Y - qx * Z + qy * W + qz * X; a[k + 6] = qw * Z + qx * Y - qy * X + qz * W; a[k + 7] = qw * W - qx * X - qy * Y - qz * Z;
    a[k + 8] = via ? 0 : half[p + 1] / half0[p + 1]; a[k + 9] = via ? 0 : half[p + 2] / half0[p + 2]; a[k + 10] = s[i]; a[k + 11] = Math.min(1, (temp[i] - 20) / 900) + (integ[i] < 1 ? (1 - integ[i]) * 2 : 0) * .001;
  }
  return a;
}
const misure = () => { const c = m.crollo(); let vic = 0, nv = 0; for (let i = 0; i < m.n; i++) if (m.fl[i] & VICINO) { nv++; vic = Math.max(vic, m.dannoV[i] / 4e7); }
  const g = {}; for (const [k, l] of Object.entries(gruppi)) { let p = 0, t = 0; for (const i of l) { const a = i * 3; t += m.mass[i]; if (m.fl[i] & SPENTO || m.x0[a + 1] - m.x[a + 1] > 3 || Math.hypot(m.x[a] - m.x0[a], m.x[a + 2] - m.x0[a + 2]) > 5) p += m.mass[i]; } g[k] = p / t; }
  return { ...c, vicini: Math.min(1, vic), agit: m.agitazione(), rotture: m.rotture || 0, gruppi: g, acc: [...m.ag], contatti: m.C.n, cadute: tr ? tr.auto.filter(a => a.libera).length : 0 }; };

const AZIONI = {
  carica({ id, auto = 24, dati }) {
    const c = costruisci(id); o = c.o; if (dati) c.d.precarico = dati; m = new Mondo(c.d, { extra: 110 }); tr = new Traffico(m, c.d.corsie, auto); resto = 0; sfere = [];
    gruppi = { torri: [], impalcato: [] }; for (let i = 0; i < m.n; i++) if (m.im0[i]) { if (m.fl[i] & IMPALCATO) gruppi.impalcato.push(i); else if (o.torri && o.torri(c.d.blocchi[i])) gruppi.torri.push(i); }
    if (c.d.smorzatore) { // sfera dello smorzatore, appesa: entra nel mondo come peso legato con una molla di richiamo
      const S = c.d.smorzatore; m.smorz = { ...S, i: m.aggiungi({ c: S.c, h: [2.75, 2.75, 2.75], mat: 'acciaio', massa: 660e3, fl: SFERA }) }; m.rotti[m.smorz.i] = 0; }
    postMessage({ tipo: 'pronto', n: m.n, N: m.N, m: m.m, s: m.s, usati: m.usati, stato: stato(), auto: tr.auto.map(a => ({ i: a.i, tipo: a.tipo })), smorz: m.smorz?.i ?? -1, massa: m.mass.reduce((s, v, i) => s + (m.im0[i] && i < m.n ? v : 0), 0), misure: misure(), sezioni: null });
  },
  passo({ dt }) {
    const t0 = performance.now(); resto += dt; let fatti = 0; const vivo = m.sveglio;
    while (resto >= m.h) { if (vivo) { if (m.smorz) pendolo(); m.passo(); } else { m.t += m.h; if (m.cariche.length && m.cariche.some(c => c.t <= m.t)) { m.sveglio = true; m.passo(); } } resto -= m.h; fatti++; if (!(fatti & 3) && performance.now() - t0 > limite) { resto = Math.min(resto, m.h); break; } }
    tr.passo(fatti * m.h); const rotte = []; for (let e = 0; e < m.s; e++) if (!m.S.vivo[e] && !m.S.detto?.[e]) { (m.S.detto = m.S.detto || new Uint8Array(m.s))[e] = 1; rotte.push(e); }
    const a = stato(), ev = m.eventi; m.eventi = []; postMessage({ tipo: 'stato', t: m.t, dt: fatti * m.h, ms: performance.now() - t0, stato: a, eventi: ev, rotte, usati: m.usati, misure: misure(), vivo: m.sveglio }, [a.buffer]);
  },
  esplodi({ p, W, taglio }) { m.esplodi(p, W, { taglio }); },
  cariche({ lista }) { for (const c of lista) m.cariche.push({ ...c, t: m.t + c.ritardo }); m.sveglio = true; m.cariche.sort((a, b) => a.t - b.t); },
  sfera({ p, v, massa, r }) { m.sveglio = true; const i = m.aggiungi({ c: p, h: [r, r, r], mat: 'acciaio', massa, fl: SFERA, v }); postMessage({ tipo: 'nuovo', cosa: 'sfera', i, r }); },
  peso({ p, massa, h }) { m.sveglio = true; const i = m.aggiungi({ c: p, h, mat: 'acciaio', massa, v: [0, -1, 0] }); postMessage({ tipo: 'nuovo', cosa: 'peso', i, h }); },
  sisma({ pga, durata, periodo }) { m.terremoto(pga, durata, periodo); },
  vento({ v, dir }) { m.vento = { v, dir, attivo: v > 0, ora: m.vento.ora || 0, fase: m.vento.fase || 0 }; if (v > 0) m.sveglio = true; },
  piena({ v, quota, dir, letto }) { m.piena = { v, quota, dir, letto, attiva: v > 0, t0: m.t, pile: m.piena?.pile }; if (v > 0) m.sveglio = true; },
  incendio({ p, raggio }) { m.incendia(p, raggio); },
  limite({ ms }) { limite = ms; }
};
// Smorzatore a massa accordata: pendolo di 660 t che scambia forza con il piano a cui è appeso.
function pendolo() {
  const s = m.smorz, i = s.i, b = s.appeso; if (s.rotto) return; const a = i * 3; if (m.fl[b] & SPENTO) { s.rotto = true; m.rotti[i] = 1; return; }
  const P = m.punto(b, s.c[0] - m.x0[b * 3], s.c[1] - m.x0[b * 3 + 1], s.c[2] - m.x0[b * 3 + 2]), M = m.mass[i], w2 = 9.81 / 12, z = 2 * .12 * Math.sqrt(w2);
  const F = [0, 1, 2].map(k => M * ((k === 1 ? 400 : w2) * (P[k] - m.x[a + k]) + (k === 1 ? 16 : z) * (m.v[b * 3 + k] - m.v[a + k]))); F[1] += M * 9.81;
  if (Math.hypot(P[0] - m.x[a], P[2] - m.x[a + 2]) > 4 || Math.abs(F[1]) > M * 60) { s.rotto = true; m.rotti[i] = 1; return; }
  for (let k = 0; k < 3; k++) { m.v[a + k] += F[k] / M * m.h; if (m.im[b]) m.v[b * 3 + k] -= (F[k] - (k === 1 ? M * 9.81 : 0)) * m.im[b] * m.h; }
}
onmessage = e => { const { tipo } = e.data; try { AZIONI[tipo](e.data); } catch (x) { postMessage({ tipo: 'errore', testo: String(x.stack || x) }); } };
