// Archivio dei brani: un indice leggero e un file per opera, scaricati quando servono.
import { dati } from './progressi.js';
import { pesca, quanteParole, caso } from './regole.js';
let indice; const file = new Map();
const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error('testi'); return r.json(); };
export const elenco = async () => indice ??= await json('testi/indice.json').catch(e => { indice = undefined; throw e; });
const apri = async f => { if (!file.has(f)) file.set(f, await json(`testi/${f}.json`)); return file.get(f); };
const intero = async v => ({ ...v, ...(await apri(v.f))[v.id] });
export const LUNGHEZZE = { 1: [0, 330, '1 minuto'], 3: [331, 800, '3 minuti'], 5: [801, 3000, '5 minuti'] };
export const mioBrano = m => ({ id: m.id, t: m.t, p: m.p, a: '', o: '', w: quanteParole(m.p.join(' ')), gr: 'miei', mio: true });
// Con un id restituisce quel brano; senza, ne sceglie uno adatto, prima fra quelli non ancora letti.
export async function brano(id, { max = 3000, min = 0, gr = '', domande = false } = {}) {
  const mio = dati.miei.find(m => m.id === id); if (mio) return mioBrano(mio);
  const tutti = await elenco(), v = tutti.find(x => x.id === id); let scelto = v;
  if (!v) { let c = tutti.filter(x => x.w <= max && x.w >= min && (!gr || x.gr === gr)); if (domande && c.some(x => x.q)) c = c.filter(x => x.q); if (!c.length) c = tutti; const nuovi = c.filter(x => !dati.segnalibri[x.id]), base = nuovi.length ? nuovi : [...c].sort((x, y) => dati.segnalibri[x.id].t - dati.segnalibri[y.id].t).slice(0, 5); scelto = base[caso(0, base.length - 1)]; }
  const b = await intero(scelto); dati.segnalibri[b.id] = { t: Date.now() }; return b;
}
// Testi da cui prendere le frasi estranee per le domande: opere già aperte, o una a caso.
export async function altriBrani(id) {
  try { const tutti = (await elenco()).filter(x => x.id !== id), uno = tutti.find(x => x.id === id), v = pesca(tutti.filter(x => !uno || x.o !== uno.o), 3); return (await Promise.all(v.map(intero))).map(x => x.p.join(' ')); } catch { return []; }
}
