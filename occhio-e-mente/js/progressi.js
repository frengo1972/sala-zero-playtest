// Progressi: prove, livelli, schedario e segnalibri. Tutto sul dispositivo; con il conto Sala Zero si uniscono anche altrove.
import { archivio } from './motore/salva.js';
import { avanza, livelloIniziale, parametri, votoDi, votoPassato, ESERCIZI, INGRESSO, RITORNO, SUPERATA, ORDINE_PASSI } from './regole.js';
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
export const barra = es => dati.livelli[es]?.barra || 0;
const stato = es => ({ liv: livello(es), barra: barra(es) }), posto = s => Math.round((s.liv + s.barra / 100) * 100) / 100;
const segna = (es, s, t) => { dati.livelli[es] = { liv: s.liv, barra: s.barra, buone: 0, cattive: 0, t }; }; // buone e cattive servono solo alle versioni prima della 0.5.0
export function mettiLivello(es, liv) { segna(es, { liv, barra: INGRESSO }, Date.now()); scrivi(); }
export function registra(p) { // p: { es, liv, resa, punti, tm, tr, err, n, ... }
  const prova = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), ...p, voto: p.voto ?? votoDi(p.es, p.resa) }, prima = stato(p.es), record = migliore(p.es, p.gr);
  const s = p.iniziale ? { liv: livelloIniziale(p.es, p.liv, p.resa, p.pm), barra: INGRESSO, motivo: 'iniziale', punti: 0 } : p.libera ? { ...prima, motivo: 'ripasso', punti: 0 } : avanza(prima, p.es, p.liv, prova.voto);
  prova.pos = posto(s); segna(p.es, s, prova.t); dati.prove.push(prova); if (dati.prove.length > LIMITE) dati.prove.splice(0, dati.prove.length - LIMITE);
  return { prova, salvata: scrivi(), prima, dopo: stato(p.es), motivo: s.motivo, punti: s.punti, record: valida(prova) && record && prova.punti > record.punti };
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

// ---- Andamento ----
// Le prove di prima della 0.5.0 non hanno voto e posizione. Si rigiocano in ordine con la regola nuova: il livello può solo salire.
function sistema() {
  for (const es in ESERCIZI) {
    const v = proveDi(es).sort((x, y) => x.t - y.t), l = dati.livelli[es], max = ESERCIZI[es].max; if (!v.length && (!l || l.barra != null)) continue;
    if (l?.barra != null && v.every(p => p.pos != null)) continue;
    let s = { liv: 1, barra: 0 };
    for (const p of v) {
      if (p.pos != null) { s = { liv: Math.min(max, Math.floor(p.pos)), barra: 0 }; s.barra = Math.round((p.pos - s.liv) * 100); continue; }
      const primo = es === 'metodo' ? ORDINE_PASSI.indexOf(p.gr) * 4 + 1 : 0, liv = es === 'lettura' ? s.liv : primo > 0 ? (parametri(es, s.liv).passo === p.gr ? s.liv : primo) : p.liv || 1;
      p.voto ??= votoPassato(es, p, liv);
      s = p.iniziale ? { liv: livelloIniziale(es, liv, p.resa || 0, p.pm), barra: INGRESSO } : avanza(s, es, liv, p.voto); p.pos = posto(s);
    }
    if (l?.barra != null) continue;
    if (l && l.liv > s.liv) { s = { liv: l.liv, barra: l.buone ? RITORNO : INGRESSO }; if (v.length) v.at(-1).pos = posto(s); }
    segna(es, s, l?.t || v.at(-1).t);
  }
}
// Quota di strada fatta in un esercizio, da 0 a 1; poi il punteggio: media degli esercizi, da 0 a 1000. Quelli mai provati valgono 0.
const strada = (es, pos) => pos == null ? 0 : (pos - 1) / ESERCIZI[es].max;
const punteggi = pos => { const r = {}; for (const a of ['lv', 'm']) { const v = Object.keys(ESERCIZI).filter(e => ESERCIZI[e].area === a); r[a] = v.reduce((s, e) => s + strada(e, pos[e]), 0) / v.length * 1000; } r.tutto = Math.round((r.lv + r.m) / 2); r.lv = Math.round(r.lv); r.m = Math.round(r.m); return r; };
const inOrdine = () => dati.prove.filter(p => p.pos != null).sort((x, y) => x.t - y.t);
const adesso = () => Object.fromEntries(Object.keys(ESERCIZI).filter(es => dati.livelli[es]).map(es => [es, posto(stato(es))]));
export const punteggio = () => punteggi(adesso());
export function storia() { const pos = {}, r = inOrdine().map(p => { pos[p.es] = p.pos; return { t: p.t, ...punteggi(pos) }; }); if (r.length) Object.assign(r.at(-1), punteggio()); return r; }
// Che cosa è cambiato negli ultimi giorni (0 = da sempre). Il confronto è dentro ogni esercizio: provarne uno nuovo non conta come miglioramento.
export const MINIME = 3;
export function andamento(giorni) {
  const da = giorni ? Date.now() - giorni * GIORNO : 0, v = inOrdine(), dentro = v.filter(p => p.t > da), fuori = v.filter(p => p.t <= da), es = {}, pos = {}; for (const p of fuori) pos[p.es] = p.pos;
  for (const k in ESERCIZI) { const q = dentro.filter(p => p.es === k); if (!q.length) continue; const cambio = Math.round((posto(stato(k)) - (pos[k] ?? q[0].pos)) * 10) / 10; es[k] = { prove: q.length, cambio, verso: q.length < MINIME ? 'poche' : cambio >= .5 ? 'su' : cambio <= -.5 ? 'giu' : 'pari' }; }
  const somma = q => { const c = q.filter(p => p.voto != null); return { prove: q.length, giorni: new Set(q.map(p => giornoDi(p.t))).size, superate: c.length ? Math.round(c.filter(p => p.voto >= SUPERATA).length / c.length * 100) : null, voto: c.length ? Math.round(c.reduce((s, p) => s + p.voto, 0) / c.length) : null }; };
  return { es, conta: Object.values(es).reduce((r, x) => (r[x.verso]++, r), { su: 0, giu: 0, pari: 0, poche: 0 }), ora: somma(dentro), prima: giorni ? somma(fuori.filter(p => p.t > da - giorni * GIORNO)) : null, livelli: Math.round(Object.values(es).reduce((s, x) => s + x.cambio, 0) * 10) / 10, punti: punteggio().tutto - punteggi(pos).tutto, daZero: !fuori.length };
}
// Risultati in unità vere: la media delle prime tre prove accanto a quella delle ultime tre.
const ricordati = p => p.n ? Math.round(p.n * p.resa * 10) / 10 : null, capito = p => p.resa >= .7 && p.pm > 0 && p.pm <= 1200 ? p.pm : null;
export const MISURE = {
  lettura: ['Velocità di lettura, capendo', 'parole al minuto', capito], fissita: ['Velocità con i punti di fissità, capendo', 'parole al minuto', capito],
  lampo: ['Cifre colte in un istante', 'cifre', p => p.liv ? parametri('lampo', p.liv).cifre * p.resa : null], parolampo: ['Parole colte in un istante', 'parole', p => p.liv ? parametri('parolampo', p.liv).quante * p.resa : null],
  campo: ['Ampiezza dello sguardo', '% di larghezza', p => p.punti], schulte: ['Numeri trovati in tabella', 'al minuto', p => p.punti],
  numeri: ['Cifre ricordate in una prova', 'cifre', ricordati], parole: ['Parole ricordate in una prova', 'parole', ricordati], domini: ['Elementi di un elenco ricordati', 'elementi', ricordati], carte: ['Carte ricordate in una prova', 'carte', ricordati], tabelle: ['Celle ricordate in una tabella', 'celle', ricordati],
};
export function risultati() {
  const media = v => v.reduce((s, x) => s + x, 0) / v.length, tondo = x => x < 20 ? Math.round(x * 10) / 10 : Math.round(x);
  return Object.entries(MISURE).flatMap(([es, [nome, unita, f]]) => { const v = proveDi(es).sort((x, y) => x.t - y.t).map(f).filter(x => x != null); if (v.length < 4) return []; const k = Math.min(3, Math.floor(v.length / 2)); return [{ es, nome, unita, inizio: tondo(media(v.slice(0, k))), ora: tondo(media(v.slice(-k))), massimo: tondo(Math.max(...v)) }]; });
}

// ---- Unione tra dispositivi e copia in un file ----
const recente = (x = {}, y = {}) => { const r = { ...x }; for (const k in y) if (!r[k] || (y[k].t || 0) > (r[k].t || 0)) r[k] = y[k]; return r; };
export const daSalvare = () => ({ v: 1, prove: dati.prove, livelli: dati.livelli, schedario: dati.schedario, segnalibri: dati.segnalibri, azzerato: dati.azzerato, iniziale: dati.iniziale });
function sana(d) { // accetta solo ciò che ha la forma giusta: il file può venire da fuori
  if (!d || typeof d !== 'object' || d.v !== 1 || !Array.isArray(d.prove)) return null;
  const num = x => typeof x === 'number' && isFinite(x), chiavi = v => Array.isArray(v) ? v.filter(k => /^\d\d?$/.test(k)).slice(0, 60) : undefined;
  const prove = d.prove.filter(p => p && typeof p.id === 'string' && p.id.length < 40 && ESERCIZI[p.es] && num(p.t) && num(p.punti)).map(p => {
    const r = { id: p.id, es: p.es, t: p.t, punti: p.punti }; for (const k of ['liv', 'resa', 'tm', 'tr', 'err', 'n', 'pm', 'iniziale', 'serie', 'voto', 'pos', 'libera']) if (num(p[k])) r[k] = p[k];
    if (p.vale === false) r.vale = false; for (const k of ['gr', 'd', 'x']) if (typeof p[k] === 'string') r[k] = p[k].slice(0, 80); for (const k of ['sb', 'gi']) { const c = chiavi(p[k]); if (c?.length) r[k] = c; } return r; });
  const og = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, livelli = {}, schedario = {}, segnalibri = {};
  for (const [k, l] of Object.entries(og(d.livelli))) if (ESERCIZI[k] && num(l?.liv)) livelli[k] = { liv: Math.min(ESERCIZI[k].max, Math.max(1, Math.round(l.liv))), buone: +l.buone || 0, cattive: +l.cattive || 0, ...(num(l.barra) && { barra: Math.min(100, Math.max(0, l.barra)) }), t: +l.t || 0 };
  for (const [k, s] of Object.entries(og(d.schedario))) if (/^\d(\d[sao]?)?$/.test(k) && typeof s?.p === 'string') schedario[k] = { p: s.p.slice(0, 30), ...(typeof s.i === 'string' && s.i && { i: s.i.slice(0, 120) }), t: +s.t || 0 };
  for (const [k, s] of Object.entries(og(d.segnalibri)).slice(0, 3000)) segnalibri[k.slice(0, 60)] = { t: +s?.t || 0 };
  return { prove, livelli, schedario, segnalibri, azzerato: +d.azzerato || 0, iniziale: +d.iniziale || 0 };
}
export function unisci(altro) {
  const d = sana(altro); if (!d) return false;
  dati.azzerato = Math.max(dati.azzerato, d.azzerato); dati.iniziale = Math.max(dati.iniziale, d.iniziale);
  // Di solito vince il livello più recente. Se però ognuno dei due ha giocato senza conoscere le prove dell'altro, resta il più alto:
  // così un telefono nuovo, che parte dal livello 1, non fa perdere quelli del conto.
  const miei = new Set(dati.prove.map(p => p.id)), suoi = new Set(d.prove.map(p => p.id)), nuove = (v, noti, es) => v.some(p => p.es === es && p.t > dati.azzerato && !noti.has(p.id)), alti = {};
  for (const es in d.livelli) { const x = dati.livelli[es], y = d.livelli[es]; if (x && nuove(dati.prove, suoi, es) && nuove(d.prove, miei, es)) alti[es] = { ...(posto({ barra: 0, ...x }) >= posto({ barra: 0, ...y }) ? x : y), t: Math.max(x.t, y.t) }; }
  const m = new Map(); for (const p of [...dati.prove, ...d.prove]) if (p.t > dati.azzerato) m.set(p.id, { ...m.get(p.id), ...p }); // una versione vecchia può aver tolto voto e posizione: restano quelli già noti
  dati.prove = [...m.values()].sort((x, y) => x.t - y.t).slice(-LIMITE);
  for (const k of ['livelli', 'segnalibri']) { const r = recente(dati[k], d[k]); for (const j in r) if (r[j].t <= dati.azzerato) delete r[j]; dati[k] = r; }
  for (const es in alti) if (alti[es].t > dati.azzerato) dati.livelli[es] = alti[es];
  dati.schedario = recente(dati.schedario, d.schedario);
  if (dati.iniziale <= dati.azzerato) dati.iniziale = 0;
  sistema(); a.scrivi(); return true;
}
export function azzera() { Object.assign(dati, { prove: [], livelli: {}, segnalibri: {}, iniziale: 0, azzerato: Date.now() }); scrivi(); }
// Il sito di prova e il catalogo stanno sulla stessa origine, con salvataggi separati: dal catalogo si possono riprendere quelli di prova.
const daProva = () => { try { return location.pathname.includes('playtest') ? null : JSON.parse(localStorage.getItem(CHIAVE + '-playtest')); } catch { return null; } };
export const haProva = () => { const d = daProva(), miei = new Set(dati.prove.map(p => p.id)); return !!d?.prove?.some?.(p => p?.t > dati.azzerato && !miei.has(p.id)); };
export const prendiProva = () => unisci({ v: 1, ...daProva(), azzerato: 0 });
sistema();
