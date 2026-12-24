import { Costruzione } from '../costruzione.js';
import * as E from './edifici.js';
import * as P from './ponti.js';
import * as M from './monumenti.js';

// Dalla più facile alla più difficile.
export const OPERE = [E.pisa, P.pontdugard, M.casabianca, E.flatiron, M.liberta, P.towerbridge, P.tacoma, E.colosseo, P.brooklyn, E.chrysler, E.sansiro, M.mole, P.luisI, E.transamerica, E.eiffel, P.goldengate, E.empire, P.sydney, E.taipei, M.sanpietro, P.millau, E.burj];
export const opera = id => OPERE.find(o => o.id === id);

const rumore = (x, z) => Math.sin(x * .013 + 1.3) * Math.cos(z * .017 - .4) * .6 + Math.sin(x * .031 - z * .023) * .3;
// Quota del suolo: la stessa funzione serve alla fisica e al disegno.
export function terrenoDi(o) {
  if (o.id === 'millau') return (x, z) => o.suoloValle(x + z * .12) - 2.2 + Math.min(6, Math.abs(z) * .02) * rumore(x, z);
  if (o.id === 'pontdugard') return (x, z) => { const a = Math.abs(x), r = Math.max(0, a - 72) / 66, s = Math.min(1, r); return s * s * (3 - 2 * s) * 24 + .5 - (a < 27 ? 3 * (1 - (a / 27) ** 2) : 0) + Math.max(0, a - 138) * .12; };
  if (o.tipo === 'ponte') { const X = o.larghezza / 2, riva = o.riva ?? Math.min(90, X * .22); return (x, z) => { const a = Math.abs(x), t = Math.max(0, Math.min(1, (a - X + riva) / riva)), s = t * t * (3 - 2 * t); return o.fondo + (3 - o.fondo) * s + Math.max(0, a - X) * .06 * (1 + rumore(x, z)); }; }
  return () => 0;
}
export function costruisci(id, grafica = false) {
  const o = opera(id), C = new Costruzione({ grafica }); o.costruisci(C); const terreno = terrenoDi(o);
  const d = C.descrizione({ passo: o.passo, smorza: o.smorza, uniforme: o.uniforme, terreno, piano: o.tipo === 'ponte' ? undefined : 0, acqua: o.acqua, quotaMax: o.id === 'millau' ? 260 : 60, fondo: o.tipo === 'ponte' ? (x, z) => Math.max(o.acqua ?? -1e9, terreno(x, z)) : null, flutter: o.flutter, largo: o.largo, vortici: o.vortici, smorzatore: C.smorzatore });
  return { o, C, d };
}
