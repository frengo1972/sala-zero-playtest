// Progressi: prove, livelli, schedario e segnalibri. Tutto sul dispositivo; con il conto Sala Zero si uniscono anche altrove.
import { archivio } from './motore/salva.js';
import { adatta, ESERCIZI } from './regole.js';
import { SCHEDARIO, proposta } from './fonetica.js';
import { CARTE, scenaDi } from './figure.js';

export const CHIAVE = 'occhio-e-mente-v1', LIMITE = 4000, GIORNO = 864e5;
const vuoto = () => ({ prove: [], livelli: {}, schedario: {}, segnalibri: {}, azzerato: 0, iniziale: 0 });
const a = archivio(CHIAVE, { ...vuoto(), pref: {}, miei: [] });
export const dati = a.dati;
for (const [k, v] of Object.entries(vuoto())) if (typeof dati[k] !== typeof v || Array.isArray(dati[k]) !== Array.isArray(v)) dati[k] = v;
if (!Array.isArray(dati.miei)) dati.miei = []; if (!dati.pref || typeof dati.pref !== 'object') dati.pref = {};

let avvisa = () => {};
export const quandoCambia = f => { avvisa = f; };
export function scrivi(remoto = true) { const ok = a.scrivi(); if (remoto) avvisa(); return ok; }

export const livello = es => dati.livelli[es]?.liv || 1;
export function mettiLivello(es, liv) { dati.livelli[es] = { liv, buone: 0, cattive: 0, t: Date.now() }; scrivi(); }
export function registra(p) { // p: { es, liv, resa, punti, tm, tr, err, n, ... }
  const prova = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), ...p }, prima = livello(p.es), record = migliore(p.es, p.gr);
  dati.prove.push(prova); if (dati.prove.length > LIMITE) dati.prove.splice(0, dati.prove.length - LIMITE);
  if (!p.iniziale && p.liv) dati.livelli[p.es] = { ...adatta(dati.livelli[p.es], p.es, p.liv, p.resa), t: Date.now() };
  return { prova, salvata: scrivi(), prima, dopo: livello(p.es), record: valida(prova) && record && prova.punti > record.punti };
}
export const valida = p => p.punti > 0 && p.vale !== false;
export const proveDi = es => dati.prove.filter(p => p.es === es);
// gr distingue prove non confrontabili tra loro, come testi antichi e di oggi
export const migliore = (es, gr) => proveDi(es).filter(p => valida(p) && (gr == null || p.gr === gr)).sort((x, y) => y.punti - x.punti)[0];

export const scheda = nn => dati.schedario[nn]?.p || proposta(nn);
// Le carte hanno tre parole, con chiave numero più ruolo ('11s'). Quella che coincide con lo schedario dei numeri segue le sue modifiche.
const mia = c => dati.schedario[c]?.p ? dati.schedario[c] : null, comune = (k, r) => CARTE[k][r] === SCHEDARIO[+k];
export const miaScheda = (k, r) => mia(k + (r || '')) || (r && comune(k, r) ? mia(k) : null);
export const schedaCarta = (k, r) => miaScheda(k, r)?.p || CARTE[k][r];
export const notaDi = (k, r) => miaScheda(k, r)?.i || '';
export const immagineDi = (k, r) => notaDi(k, r) || scenaDi(k, r ? schedaCarta(k, r) : scheda(k));
export function mettiScheda(c, p, i = '') { dati.schedario[c] = { p, ...(i && { i }), t: Date.now() }; scrivi(); }
export const mieSchede = carte => Object.keys(dati.schedario).filter(c => dati.schedario[c].p && (carte ? c.length === 3 : c.length < 3));
export function togliScheda(c) { for (const x of [c, c.slice(0, 2)]) if (x === c || comune(c.slice(0, 2), c[2])) dati.schedario[x] = { p: '', t: Date.now() }; scrivi(); } // vuota e datata, così vince anche sugli altri dispositivi

// Punti deboli: errori degli ultimi 60 giorni meno le risposte giuste date dopo. Le chiavi sono numeri dello schedario.
export function deboli() {
  const v = {}, da = Date.now() - 60 * GIORNO;
  for (const p of [...dati.prove].sort((x, y) => x.t - y.t)) if (p.t > da) { for (const k of p.sb || []) v[k] = (v[k] || 0) + 2; for (const k of p.gi || []) if (v[k]) v[k] = Math.max(0, v[k] - 1); }
  return Object.entries(v).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]).map(([k, n]) => ({ k, n }));
}
export const giornoDi = t => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
export const oggi = () => { const g = giornoDi(Date.now()); return dati.prove.filter(p => giornoDi(p.t) === g); };
// Allenamento del giorno: per ogni area l'esercizio lasciato indietro da più tempo, poi il ripasso.
export function allenamento() {
  const ultima = es => Math.max(0, ...proveDi(es).map(p => p.t)), primo = area => Object.keys(ESERCIZI).filter(e => ESERCIZI[e].area === area && e !== 'metodo').sort((x, y) => ultima(x) - ultima(y))[0];
  return [primo('lv'), primo('m'), 'metodo'];
}

// ---- Unione tra dispositivi e copia in un file ----
const recente = (x = {}, y = {}) => { const r = { ...x }; for (const k in y) if (!r[k] || (y[k].t || 0) > (r[k].t || 0)) r[k] = y[k]; return r; };
export const daSalvare = () => ({ v: 1, prove: dati.prove, livelli: dati.livelli, schedario: dati.schedario, segnalibri: dati.segnalibri, azzerato: dati.azzerato, iniziale: dati.iniziale });
function sana(d) { // accetta solo ciò che ha la forma giusta: il file può venire da fuori
  if (!d || typeof d !== 'object' || d.v !== 1 || !Array.isArray(d.prove)) return null;
  const num = x => typeof x === 'number' && isFinite(x), chiavi = v => Array.isArray(v) ? v.filter(k => /^\d\d?$/.test(k)).slice(0, 60) : undefined;
  const prove = d.prove.filter(p => p && typeof p.id === 'string' && p.id.length < 40 && ESERCIZI[p.es] && num(p.t) && num(p.punti)).map(p => {
    const r = { id: p.id, es: p.es, t: p.t, punti: p.punti }; for (const k of ['liv', 'resa', 'tm', 'tr', 'err', 'n', 'pm', 'iniziale', 'serie']) if (num(p[k])) r[k] = p[k];
    if (p.vale === false) r.vale = false; for (const k of ['gr', 'd', 'x']) if (typeof p[k] === 'string') r[k] = p[k].slice(0, 80); for (const k of ['sb', 'gi']) { const c = chiavi(p[k]); if (c?.length) r[k] = c; } return r; });
  const og = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, livelli = {}, schedario = {}, segnalibri = {};
  for (const [k, l] of Object.entries(og(d.livelli))) if (ESERCIZI[k] && num(l?.liv)) livelli[k] = { liv: Math.min(ESERCIZI[k].max, Math.max(1, Math.round(l.liv))), buone: +l.buone || 0, cattive: +l.cattive || 0, t: +l.t || 0 };
  for (const [k, s] of Object.entries(og(d.schedario))) if (/^\d(\d[sao]?)?$/.test(k) && typeof s?.p === 'string') schedario[k] = { p: s.p.slice(0, 30), ...(typeof s.i === 'string' && s.i && { i: s.i.slice(0, 120) }), t: +s.t || 0 };
  for (const [k, s] of Object.entries(og(d.segnalibri)).slice(0, 3000)) segnalibri[k.slice(0, 60)] = { t: +s?.t || 0 };
  return { prove, livelli, schedario, segnalibri, azzerato: +d.azzerato || 0, iniziale: +d.iniziale || 0 };
}
export function unisci(altro) {
  const d = sana(altro); if (!d) return false;
  dati.azzerato = Math.max(dati.azzerato, d.azzerato); dati.iniziale = Math.max(dati.iniziale, d.iniziale);
  const m = new Map(); for (const p of [...dati.prove, ...d.prove]) if (p.t > dati.azzerato) m.set(p.id, p);
  dati.prove = [...m.values()].sort((x, y) => x.t - y.t).slice(-LIMITE);
  for (const k of ['livelli', 'segnalibri']) { const r = recente(dati[k], d[k]); for (const j in r) if (r[j].t <= dati.azzerato) delete r[j]; dati[k] = r; }
  dati.schedario = recente(dati.schedario, d.schedario);
  if (dati.iniziale <= dati.azzerato) dati.iniziale = 0;
  a.scrivi(); return true;
}
export function azzera() { Object.assign(dati, { prove: [], livelli: {}, segnalibri: {}, iniziale: 0, azzerato: Date.now() }); scrivi(); }
