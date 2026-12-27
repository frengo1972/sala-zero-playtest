// Occhio e Mente: pagine, preparazione delle prove, esiti, progressi, preferenze e conto.
import { h, segno, bottone, scelte, avviso, numero, giorno, durata, Interrotta } from './ui.js';
import * as R from './regole.js';
import * as P from './progressi.js';
import { applica, metti, pref, CARATTERI, SFONDI, tavolozza } from './preferenze.js';
import { SUONI, inCifre } from './fonetica.js';
import { DOMINI } from './parole.js';
import * as lv from './lettura.js';
import * as mm from './memoria.js';
import { metodo, PASSI } from './metodo.js';
import * as T from './testi.js';
import { grafico } from './grafici.js';
import { conto } from './motore/conto.js';

export const VERSIONE = '0.2.2';
const { ESERCIZI: E } = R, GIOCA = { ...lv, ...mm, metodo }, $ = q => document.querySelector(q), pagina = $('#pagina'), prova = $('#prova');
const ISTRUZIONI = {
  campo: ['Tieni lo sguardo sul punto al centro per tutto il tempo.', 'Due cose appaiono ai lati e spariscono subito.', 'Scrivi o tocca che cosa hai visto, prima a sinistra e poi a destra.'],
  fissita: ['Un punto si accende sopra ogni gruppo di parole.', 'Guarda il punto e cogli tutto il gruppo in un colpo d’occhio.', 'Alla fine rispondi alle domande: conta anche quanto hai capito.'],
  lampo: ['Guarda il centro. Il numero appare per un istante.', 'Scrivilo. Si passa da soli al successivo.'],
  schulte: ['Tieni lo sguardo sul punto al centro e cerca i numeri con la coda dell’occhio.', 'Toccali nell’ordine richiesto, più in fretta che puoi. In alto leggi sempre il prossimo.'],
  lettura: ['Leggi al tuo passo, senza correre.', 'Tocca «Ho finito di leggere» in fondo, poi rispondi alle domande.'],
  parole: ['Memorizza le parole nell’ordine in cui le vedi. Collega ogni parola alla successiva con un’immagine.', 'Quando sei pronto, ripetile in ordine.', 'Un piccolo errore di battitura costa mezzo punto.'],
  domini: ['Memorizza l’elenco nell’ordine in cui lo vedi.', 'Quando sei pronto, ripetilo in ordine.'],
  numeri: ['Trasforma ogni coppia di cifre in una parola del tuo schedario e collega le parole in una storia.', 'Quando sei pronto, scrivi le cifre.'],
  carte: ['Ogni carta ha un numero dello schedario. Il seme dà la prima cifra, il valore la seconda.', 'Quando sei pronto, rimetti le carte in ordine.'],
  tabelle: ['Memorizza quali celle sono piene e che cosa contengono.', 'Quando sei pronto, ricostruisci la tabella.'],
  metodo: ['Prima impara i dieci suoni, poi passa alle parole e infine allo schedario.'],
};
let serie = null, abort = null;

// ---- Conto Sala Zero ----
// Nel catalogo pubblico il conto resta spento finché la registrazione non è provata e l'informativa non è riletta:
// per accenderlo basta togliere questa riga e gli usi di CONTO. Senza conto non parte nessuna richiesta.
const CONTO = !location.pathname.startsWith('/sala-zero/');
let statoConto = 'fuori';
const cz = !CONTO ? { utente: null, cambiato() {}, avvia: async () => null } : conto({ url: 'https://tgmwoabfbucvmbqtjilh.supabase.co', chiave: 'sb_publishable_aAWdgTZFYd6tsCqR0H8gtQ_XlDUm7Ez', gioco: 'occhio-e-mente' + (location.pathname.includes('playtest') ? '-playtest' : ''), libreria: 'js/vendor/supabase.js', leggi: P.daSalvare, unisci: P.unisci, stato: s => { statoConto = s; document.dispatchEvent(new Event('conto')); } });
P.quandoCambia(cz.cambiato);

// ---- Pagine ----
const testata = (t, su = '#/') => h('header', { class: 'testata' }, h('a', { class: 'icona', href: su, 'aria-label': 'Indietro' }, segno('arrow-left')), h('h1', {}, t));
const mostra = (...x) => { pagina.className = 'stretta'; pagina.replaceChildren(...x.flat(9).filter(Boolean)); };
const vai = h => { if (location.hash === h) disegna(); else location.hash = h; };
const marchio = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 54 20'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<g fill="var(--lv)"><circle cx="4" cy="10" r="3"/><circle cx="14" cy="10" r="4"/><circle cx="26" cy="10" r="5.5"/></g><circle cx="43" cy="10" r="9" fill="var(--m)"/>'; return h('div', { class: 'marchio' }, s, 'Occhio e Mente'); };
let fraseVista = false;

function casa() {
  const a = P.allenamento(), prime = !P.dati.prove.length;
  const giornata = P.oggi().filter(p => p.serie), area = k => h('section', { class: 'area ' + k }, h('h2', {}, k === 'lv' ? 'Lettura veloce' : 'Memoria'), Object.entries(E).filter(([, e]) => e.area === k).map(([es, e]) => { const u = P.proveDi(es).at(-1); return h('a', { class: 'voce', href: '#/es/' + es }, segno(e.segno), h('b', {}, e.nome), h('small', {}, e.cosa), h('span', { class: 'liv num' }, e.max > 1 ? `Livello ${P.livello(es)}` : u ? numero(u.pm || u.punti) : '')); }));
  const frase = h('p', { class: 'sguardi lv' }, [['Leggi', 'di più'], ['con meno', 'sguardi.']].map((r, i) => h('b', { style: { display: 'block' } }, r.map((p, j) => h('span', { style: { '--i': i * 2 + j } }, p)))));
  mostra(marchio(), h('div', { class: 'testa-casa' }, h('h1', { style: { font: 'inherit' } }, frase),
    prime ? h('section', { class: 'giorno' }, h('p', {}, 'Una prova iniziale di circa 10 minuti fissa il tuo punto di partenza e i livelli. Puoi anche saltarla e scegliere un esercizio qui sotto.'), bottone('Fai la prova iniziale', () => avviaSerie('iniziale')))
      : h('section', { class: 'giorno' }, h('h2', {}, giornata.length >= 3 ? 'Allenamento di oggi completato' : 'Allenamento di oggi'), h('ol', {}, a.map(es => h('li', { class: E[es].area }, segno(E[es].segno), h('b', {}, es === 'metodo' ? 'Ripasso dello schedario' : E[es].nome), h('span', { class: 'tenue num' }, E[es].max > 1 ? `Livello ${P.livello(es)}` : '')))), bottone(giornata.length >= 3 ? 'Fanne un altro' : 'Comincia, circa 10 minuti', () => avviaSerie('oggi')))),
    h('div', { class: 'aree' }, area('lv'), area('m')));
  pagina.className = '';
}

// ---- Preparazione ----
const scelta = {}; // ultime scelte per esercizio, finché la pagina resta aperta
function prepara(es) {
  const e = E[es]; if (!e) return vai('#/');
  const s = scelta[es] ??= {}, corpo = h('div', { class: 'preparazione ' + e.area });
  s.liv = P.livello(es);
  const calcola = () => { const p = { ...R.parametri(es, s.liv) }; if (es === 'numeri') p.gruppo = s.gruppo || 2; if (es === 'domini') p.dominio = s.dominio && s.dominio !== 'caso' ? s.dominio : null; if (es === 'parole' || es === 'domini') p.riordina = s.modo ? s.modo === 'riordina' : s.liv <= 2; if (es === 'fissita' && s.parole) p.parole = s.parole; if (es === 'lettura') Object.assign(p, { min: T.LUNGHEZZE[s.minuti || 1][0], max: T.LUNGHEZZE[s.minuti || 1][1], gr: s.gr || '', testo: s.testo }); if (es === 'metodo') p.passo = s.passo || 'suoni'; return es === 'carte' ? R.perMazzo(p, pref.semi) : p; };
  const rifai = () => {
    const p = calcola(), passo = d => { s.liv = Math.min(e.max, Math.max(1, s.liv + d)); s.parole = null; rifai(); }, ultimo = P.proveDi(es).at(-1), m = P.migliore(es);
    corpo.replaceChildren(...[
      h('ul', { class: 'istruzioni' }, ISTRUZIONI[es].map(x => h('li', {}, x))),
      e.max > 1 && h('div', { class: 'campo' }, h('span', { class: 'nome' }, 'Livello'), h('div', { class: 'passo' }, bottone('−', () => passo(-1), 'piatta', { 'aria-label': 'Livello più basso', disabled: s.liv <= 1 }), h('output', { class: 'num' }, `${s.liv} di ${e.max}`), bottone('+', () => passo(1), 'piatta', { 'aria-label': 'Livello più alto', disabled: s.liv >= e.max })), h('p', { class: 'tenue', style: { 'padding-top': '.6rem' } }, R.descrivi(es, p) + '.')),
      es === 'fissita' && [scelte('Punti per riga', [4, 3, 2, 1].map(x => [x, String(x)]), p.punti, v => { s.liv = (4 - v) * 6 + 1; s.parole = null; rifai(); }), velocita(p, v => { s.parole = v; rifai(); })],
      es === 'parole' && scelte('Tipo di parole', R.NOMI_FASCE.map((x, i) => [i, x]), p.fascia, v => { s.liv = v * 4 + (s.liv - 1) % 4 + 1; rifai(); }),
      es === 'domini' && h('div', { class: 'campo' }, h('label', { for: 'dominio' }, 'Dominio'), h('select', { id: 'dominio', onchange: x => { s.dominio = x.target.value; rifai(); } }, h('option', { value: 'caso' }, 'A sorpresa'), Object.keys(DOMINI).map(d => h('option', { value: d, selected: d === s.dominio }, d)))),
      (es === 'parole' || es === 'domini') && scelte('Come rispondi', [['riordina', 'Riordino le parole'], ['scrivi', 'Scrivo le parole']], p.riordina ? 'riordina' : 'scrivi', v => { s.modo = v; }),
      es === 'numeri' && scelte('Cifre per gruppo', [[2, '2'], [3, '3'], [4, '4']], p.gruppo, v => { s.gruppo = v; rifai(); }),
      es === 'carte' && [scelte('Mazzo', [['francesi', 'Francese, 52'], ['italiani', 'Italiano, 40']], pref.semi, v => { metti('semi', v); rifai(); }), h('p', { class: 'tenue' }, R.SEMI[pref.semi].map((n, i) => `${n} ${i + 1}`).join(', ') + `. ${pref.semi === 'italiani' ? 'Fante 5, cavallo 6, re 7' : 'J 5, Q 6, K 7'}: nelle figure il seme diventa la seconda cifra.`)],
      es === 'tabelle' && scelte('Contenuto', Object.entries(R.TIPI_TABELLA), p.tipo, v => { s.liv = Math.floor((s.liv - 1) / 3) * 3 + Object.keys(R.TIPI_TABELLA).indexOf(v) + 1; rifai(); }),
      es === 'lettura' && [scelte('Durata circa', Object.entries(T.LUNGHEZZE).map(([k, v]) => [+k, v[2]]), s.minuti || 1, v => { s.minuti = v; s.testo = null; }), scelte('Lingua', [['', 'Qualsiasi'], ['oggi', 'Italiano di oggi'], ['classico', 'Classici']], s.gr || '', v => { s.gr = v; s.testo = null; }), h('a', { class: 'piatta', href: '#/testi', style: { 'text-decoration': 'none', 'text-align': 'center' } }, 'Scegli dall’archivio o incolla un testo')],
      es === 'metodo' && [scelte('Passo', Object.entries(PASSI).map(([k, v]) => [k, v[0]]), p.passo, v => { s.passo = v; rifai(); }), h('p', { class: 'tenue' }, PASSI[p.passo][1]), tavolaSuoni(), h('a', { class: 'piatta', href: '#/schedario', style: { 'text-decoration': 'none', 'text-align': 'center' } }, 'Apri lo schedario da 00 a 99')],
      h('div', { class: 'fila' }, bottone('Comincia', () => gioca(es, s.liv, calcola()), 'azione larga')),
      ultimo && h('p', { class: 'tenue' }, `Ultima prova: ${numero(ultimo.punti)} ${e.unita}.${m ? ` Record: ${numero(m.punti)}.` : ''} `, h('a', { href: '#/progressi/' + es }, 'Vedi i progressi'))].flat(9).filter(Boolean));
  };
  rifai(); mostra(testata(e.nome), corpo);
}
const velocita = (p, f) => { const o = h('output', { class: 'num' }, `${p.parole} parole al minuto`); return h('div', { class: 'campo' }, h('label', { for: 'vel' }, 'Velocità'), h('input', { id: 'vel', type: 'range', min: '100', max: '800', step: '10', value: String(p.parole), oninput: e => { o.textContent = `${e.target.value} parole al minuto`; }, onchange: e => f(+e.target.value) }), o); };
const tavolaSuoni = () => h('table', { class: 'suoni' }, h('tbody', {}, SUONI.map(([c, s, e]) => h('tr', {}, h('td', {}, c), h('td', {}, s), h('td', { class: 'tenue' }, e)))));

// ---- Una prova ----
async function gioca(es, liv, p, opz = {}) {
  abort?.abort(); const a = abort = new AbortController(), e = E[es]; let sveglia = null;
  const barra = h('i'), tempo = h('span', { class: 'tempo num' }), fase = h('b', { 'aria-live': 'polite' }), el = h('div', { class: 'campo-prova' });
  prova.className = e.area; prova.hidden = false; pagina.inert = $('#barra').inert = true; document.body.style.overflow = 'hidden';
  prova.replaceChildren(h('div', { class: 'sopra' }, h('button', { type: 'button', class: 'icona', 'aria-label': 'Interrompi la prova', onclick: () => esci() }, segno('x')), h('div', { style: { flex: 1, display: 'grid', gap: '.35rem' } }, fase, h('div', { class: 'avanti' }, barra)), tempo), el);
  navigator.wakeLock?.request('screen').then(w => { sveglia = w; if (a.signal.aborted) w.release(); }).catch(() => {});
  const c = { p, el, segnale: a.signal, avanti: q => { barra.style.width = Math.round(q * 100) + '%'; }, tempo: t => { tempo.textContent = t; }, fase: t => { fase.textContent = t; } };
  if (es === 'carte') p = c.p = R.perMazzo(p, pref.semi);
  if (es === 'domini') { const altri = R.mescola(Object.keys(DOMINI).filter(d => d !== p.dominio)); p.dominio ||= altri.pop(); p.elenco = [p.dominio, ...altri].slice(0, p.elenchi || 1); }
  try {
    const r = await GIOCA[es](c); if (a.signal.aborted) return; c.avanti(1);
    const { dettagli, misure, nota, conti, gara, ...dato } = r; for (const k of ['resa', 'tm', 'tr']) dato[k] = Math.round(dato[k] * 100) / 100;
    if (es === 'domini') dato.d = p.elenco.join(', '); if (es === 'parole' || es === 'domini') dato.gr = p.riordina ? 'riordina' : 'scrivi';
    const reg = P.registra({ es, liv: e.max > 1 ? liv : 0, ...dato, ...opz.segni }); esito(c, es, liv, p, r, reg, opz);
  } catch (x) { if (x instanceof Interrotta || a.signal.aborted) return; console.error(x); esci(); avviso(x.message === 'testi' ? 'Testi non raggiungibili. Collegati alla rete e riprova.' : 'La prova si è interrotta per un errore. Riprova.'); }
  finally { sveglia?.release().catch(() => {}); }
}
function esci() { abort?.abort(); abort = null; serie = null; prova.hidden = true; prova.replaceChildren(); pagina.inert = $('#barra').inert = false; document.body.style.overflow = ''; disegna(); }
function esito(c, es, liv, p, r, reg, opz) {
  const e = E[es], k = r.conti, m = r.misure || [['Memorizzazione', durata(r.tm)], ['Richiamo', durata(r.tr)], ['Errori', r.err > r.n ? r.err : `${r.err} su ${r.n}`]];
  const parti = k ? [k.sbagliato && `${k.sbagliato} ${k.sbagliato === 1 ? 'sbagliato' : 'sbagliati'}`, k.mancante && `${k.mancante} ${k.mancante === 1 ? 'mancante' : 'mancanti'}`, k.posto && `${k.posto} fuori posto`, k.battitura && `${k.battitura} di battitura`].filter(Boolean) : [];
  const titolo = reg.record ? 'Nuovo record' : r.resa >= .999 ? 'Tutto giusto' : r.resa >= (R.SOGLIE[es]?.[0] || .75) ? 'Buona prova' : 'Prova finita', cambio = reg.dopo > reg.prima ? `Sali al livello ${reg.dopo}.` : reg.dopo < reg.prima ? `Scendi al livello ${reg.dopo}, per consolidare.` : '';
  c.fase(e.nome); c.tempo(''); const altro = serie?.coda.length;
  c.el.replaceChildren(h('div', { class: 'esito' }, h('div', { style: { display: 'grid', gap: '.4rem' } }, h('h1', { tabindex: '-1' }, titolo), h('p', {}, h('b', { class: 'num' }, numero(r.punti)), ` ${e.unita}. `, cambio), parti.length ? h('p', { class: 'tenue' }, 'Errori: ' + parti.join(', ') + '.') : null, r.gara != null ? h('p', { class: 'tenue' }, `Con la regola delle gare valgono ${r.gara} punti su ${r.n}.`) : null, r.nota ? h('p', {}, r.nota) : null, reg.salvata ? null : h('p', {}, 'Il telefono non ha salvato la prova: la memoria del browser è piena o bloccata.')),
    h('dl', { class: 'misure' }, m.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', { class: 'num' }, String(b))))), r.dettagli),
    h('div', { class: 'basso', style: { 'margin-top': 'auto' } }, serie ? bottone(altro ? `Avanti: ${E[serie.coda[0].es].nome}` : 'Concludi', () => prossima(r), 'azione larga') : [bottone('Ancora', () => { const l = reg.dopo; scelta[es] && (scelta[es].testo = null); gioca(es, l === reg.prima ? liv : l, l === reg.prima ? { ...p, testo: null, ...(es === 'domini' && (scelta.domini?.dominio || 'caso') === 'caso' ? { dominio: null } : {}) } : { ...R.parametri(es, l), ...tieni(es, p, l) }); }, 'azione larga'), bottone('Torna agli esercizi', () => { esci(); vai('#/'); }, 'piatta')]));
  c.el.scrollTop = 0; c.el.querySelector('h1').focus({ preventScroll: true });
  if (serie) serie.ultimo = { es, liv, resa: r.resa };
}
const tieni = (es, p, l) => es === 'numeri' ? { gruppo: p.gruppo } : es === 'domini' ? { dominio: scelta.domini?.dominio && scelta.domini.dominio !== 'caso' ? p.dominio : null, riordina: p.riordina } : es === 'parole' ? { riordina: scelta.parole?.modo ? p.riordina : l <= 2 } : {};

// ---- Serie: prova iniziale e allenamento del giorno ----
function avviaSerie(tipo) {
  const voce = (es, liv) => ({ es, liv, p: { ...R.parametri(es, liv), ...(es === 'numeri' ? { gruppo: 2 } : es === 'metodo' ? { passo: P.proveDi('metodo').filter(x => x.gr === 'suoni' && x.resa >= .9).length < 2 ? 'suoni' : 'schede' } : es === 'lettura' ? { min: tipo === 'iniziale' ? 150 : 0, max: 330, domande: true } : es === 'parole' || es === 'domini' ? { riordina: liv <= 2 } : {}) } });
  serie = { tipo, coda: tipo === 'iniziale' ? R.INIZIALE.map(([es, l]) => voce(es, l)) : P.allenamento().map(es => voce(es, P.livello(es))) }; avanza();
}
function avanza() { const v = serie.coda.shift(); gioca(v.es, v.liv, v.p, { segni: serie.tipo === 'iniziale' ? { iniziale: 1 } : { serie: 1 } }); }
function prossima() {
  const { es, liv, resa } = serie.ultimo; if (serie.tipo === 'iniziale' && E[es].max > 1) P.mettiLivello(es, R.livelloIniziale(es, liv, resa));
  if (serie.coda.length) return avanza();
  const t = serie.tipo; if (t === 'iniziale') { P.dati.iniziale = Date.now(); P.scrivi(); } esci(); vai('#/' + (t === 'iniziale' ? 'progressi' : '')); avviso(t === 'iniziale' ? 'Punto di partenza salvato. I livelli sono pronti.' : 'Allenamento di oggi completato.');
}

// ---- Progressi ----
function progressi(es) {
  if (es && E[es]) return progressiDi(es);
  const v = P.dati.prove, giorni = new Set(v.map(p => P.giornoDi(p.t))).size, deboli = P.deboli().slice(0, 12);
  mostra(h('h1', {}, 'Progressi'), v.length ? h('p', {}, `${numero(v.length)} ${v.length === 1 ? 'prova' : 'prove'} in ${giorni} ${giorni === 1 ? 'giorno' : 'giorni'}.`) : h('p', {}, 'Qui compaiono le tue prove. Comincia da un esercizio.'),
    h('div', { class: 'aree', style: { 'grid-template-columns': '1fr' } }, ['lv', 'm'].map(k => { const c = Object.entries(E).filter(([es, e]) => e.area === k && P.proveDi(es).length); return c.length ? h('section', { class: 'area ' + k }, h('h2', {}, k === 'lv' ? 'Lettura veloce' : 'Memoria'), c.map(([es, e]) => { const m = P.migliore(es); return h('a', { class: 'voce', href: '#/progressi/' + es }, segno(e.segno), h('b', {}, e.nome), h('small', {}, m ? `Record ${numero(m.punti)} ${e.unita}` : 'Ancora nessun record'), h('span', { class: 'liv num' }, e.max > 1 ? `Livello ${P.livello(es)}` : '')); })) : null; })),
    deboli.length ? h('section', { class: 'm giorno' }, h('h2', {}, 'Da ripassare'), h('p', { class: 'tenue' }, 'I numeri dello schedario che sbagli più spesso.'), h('div', { class: 'schede' }, deboli.map(d => h('button', { type: 'button', onclick: () => vai('#/schedario') }, h('b', { class: 'num' }, d.k), P.scheda(d.k)))), bottone('Ripassa adesso', () => { gioca('metodo', 1, { passo: 'schede' }); })) : null,
    h('section', { class: 'giorno' }, h('h2', {}, 'Copia dei progressi'), h('p', { class: 'tenue' }, 'Salva un file per tenerlo al sicuro o per passare a un altro telefono. Caricarlo unisce le prove, senza cancellare quelle che hai.'), h('div', { class: 'fila' }, bottone('Salva il file', esporta, 'piatta'), bottone('Carica un file', importa, 'piatta')), CONTO && h('a', { href: '#/conto' }, cz.utente ? 'Gestisci il conto Sala Zero' : 'Ritrova i progressi su ogni dispositivo con il conto Sala Zero')));
}
function progressiDi(es) {
  const e = E[es], tutte = P.proveDi(es), gruppi = [...new Set(tutte.map(p => p.gr).filter(Boolean))], nomi = { oggi: 'Italiano di oggi', classico: 'Classici', miei: 'I miei testi', riordina: 'Riordinate', scrivi: 'Scritte', ...Object.fromEntries(Object.entries(PASSI).map(([k, v]) => [k, v[0]])) }, corpo = h('div', { class: 'preparazione ' + e.area }); let gr = gruppi.length > 1 ? tutte.at(-1).gr : null;
  const lettura = es === 'lettura' || es === 'fissita', rifai = () => {
    const v = tutte.filter(p => !gr || p.gr === gr), buone = v.filter(P.valida), m = [...buone].sort((a, b) => b.punti - a.punti)[0], prima = v[0];
    corpo.replaceChildren(...[gruppi.length > 1 && scelte('Mostra', gruppi.map(g => [g, nomi[g] || g]), gr, x => { gr = x; rifai(); }),
      h('dl', { class: 'misure' }, [['Record', m ? numero(m.punti) : 'nessuno'], ['Prima prova', prima ? numero(prima.punti) : ''], ['Prove', numero(v.length)]].map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', { class: 'num' }, b)))),
      v.length > 1 && h('div', {}, h('p', { class: 'tenue' }, `Miglior risultato di ogni giorno, in ${e.unita}`), grafico(v)),
      h('div', { class: 'scorri' }, h('table', { class: 'num' }, h('thead', {}, h('tr', {}, (lettura ? ['Giorno', 'Punti', 'Parole/min', 'Capito'] : e.area === 'm' && es !== 'metodo' ? ['Giorno', 'Punti', 'Livello', 'Memoria', 'Richiamo', 'Errori'] : ['Giorno', 'Punti', 'Livello', 'Errori']).map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, v.slice(-40).reverse().map(p => h('tr', {}, (lettura ? [giorno(p.t), numero(p.punti), numero(p.pm || 0), Math.round(p.resa * 100) + '%'] : e.area === 'm' && es !== 'metodo' ? [giorno(p.t), numero(p.punti), p.liv, durata(p.tm), durata(p.tr), `${p.err}/${p.n}`] : [giorno(p.t), numero(p.punti), p.liv || '', `${p.err}/${p.n}`]).map(x => h('td', {}, String(x)))))))),
      bottone('Fai una prova', () => vai('#/es/' + es))].filter(Boolean));
  };
  if (tutte.length) rifai(); else corpo.append(h('p', {}, 'Ancora nessuna prova.'), bottone('Fai la prima', () => vai('#/es/' + es)));
  mostra(testata(e.nome, '#/progressi'), corpo);
}
function esporta() { const u = URL.createObjectURL(new Blob([JSON.stringify(P.daSalvare())], { type: 'application/json' })), d = new Date(), a = h('a', { href: u, download: `occhio-e-mente_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5e3); }
function importa() { const i = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => { const f = i.files[0]; if (!f) return; let ok = false; try { ok = f.size < 5e6 && P.unisci(JSON.parse(await f.text())); } catch { /* file non valido */ } if (ok) P.scrivi(); avviso(ok ? 'Progressi uniti.' : 'Questo file non contiene progressi di Occhio e Mente.'); disegna(); } }); i.click(); }

// ---- Schedario ----
function schedario() {
  const griglia = h('div', { class: 'schede m' }), una = h('div', { class: 'preparazione m', hidden: true });
  const tutte = () => griglia.replaceChildren(...Array.from({ length: 100 }, (_, i) => String(i).padStart(2, '0')).map(k => h('button', { type: 'button', onclick: () => apri(k) }, h('b', { class: 'num' }, k), P.scheda(k))));
  const apri = k => { const i = h('input', { type: 'text', id: 'nuova', value: P.scheda(k), autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: '24' }), n = h('p', { class: 'tenue', 'aria-live': 'polite' }), salva = bottone('Salva', () => { P.mettiScheda(k, i.value.trim().toLowerCase()); una.hidden = true; tutte(); avviso(`${k} è ${P.scheda(k)}.`); }), vedi = () => { const v = inCifre(i.value), ok = v === k; salva.disabled = !ok; n.textContent = ok ? 'I suoni tornano.' : `${i.value.trim() ? `Vale ${v || 'niente'}. ` : ''}Servono i suoni ${[...k].map(d => SUONI[d][1]).join(' e poi ')}.`; }; i.addEventListener('input', vedi); i.addEventListener('keydown', e => { if (e.key === 'Enter' && !salva.disabled) salva.click(); }); una.replaceChildren(h('div', { class: 'campo' }, h('label', { for: 'nuova' }, `La tua parola per ${k}`), i, n), h('div', { class: 'fila' }, salva, bottone('Annulla', () => { una.hidden = true; }, 'piatta'))); una.hidden = false; vedi(); una.scrollIntoView({ block: 'center' }); i.select(); };
  tutte(); mostra(testata('Schedario', '#/es/metodo'), h('p', {}, 'Una parola per ogni numero. Tocca una scheda per mettere la tua: il gioco controlla che i suoni tornino.'), una, griglia);
}

// ---- Archivio ----
async function testi() {
  const lista = h('div', { class: 'testi lv' }, h('p', { class: 'tenue' }, 'Carico l’archivio.')), cerca = h('input', { type: 'text', 'aria-label': 'Cerca per titolo, autore o opera', placeholder: 'Titolo, autore o opera' }); let gr = '', tutti = [];
  const leggi = id => { scelta.lettura = { ...scelta.lettura, testo: id }; gioca('lettura', 1, { testo: id }); };
  const rifai = () => { const q = cerca.value.trim().toLowerCase(), miei = P.dati.miei.map(T.mioBrano), v = (gr === 'miei' ? miei : [...miei, ...tutti].filter(x => !gr || x.gr === gr)).filter(x => !q || `${x.t} ${x.a} ${x.o}`.toLowerCase().includes(q)); lista.replaceChildren(h('p', { class: 'tenue', style: { 'padding-bottom': '.6rem' } }, `${numero(v.length)} ${v.length === 1 ? 'brano' : 'brani'}`), ...v.slice(0, 260).map(x => h('div', { style: { display: 'flex', 'align-items': 'center' } }, h('button', { type: 'button', style: { flex: 1 }, onclick: () => leggi(x.id) }, h('b', {}, x.t), h('small', {}, [x.mio ? 'Un tuo testo' : `${x.a}, ${x.o}`, `. ${numero(x.w)} parole`, x.l ? `. ${x.l}` : '', x.q ? '. Domande sul contenuto' : '', P.dati.segnalibri[x.id] ? '. Letto' : ''].join(''))), x.mio ? h('button', { type: 'button', class: 'icona', 'aria-label': `Elimina ${x.t}`, onclick: () => { if (confirm(`Eliminare «${x.t}»?`)) { P.dati.miei = P.dati.miei.filter(m => m.id !== x.id); P.scrivi(false); rifai(); } } }, segno('trash')) : null))); };
  const titolo = h('input', { type: 'text', id: 'tit', maxlength: '80' }), area = h('textarea', { id: 'tes' });
  const nuovo = h('details', {}, h('summary', { style: { 'min-height': '44px', 'font-weight': 700, cursor: 'pointer' } }, 'Aggiungi un tuo testo'), h('div', { class: 'preparazione lv' }, h('div', { class: 'campo' }, h('label', { for: 'tit' }, 'Titolo'), titolo), h('div', { class: 'campo' }, h('label', { for: 'tes' }, 'Testo'), area), h('p', { class: 'tenue' }, 'Resta solo su questo dispositivo. Servono almeno 60 parole.'), bottone('Aggiungi', () => { const p = area.value.split(/\n+/).map(x => x.trim()).filter(Boolean), n = R.quanteParole(p.join(' ')); if (n < 60) return avviso(`Il testo ha ${n} parole: ne servono almeno 60.`); if (n > 6000) return avviso('Il testo supera le 6000 parole: dividilo in parti.'); P.dati.miei.push({ id: 'mio-' + Date.now().toString(36), t: titolo.value.trim() || 'Senza titolo', p }); if (!P.scrivi(false)) avviso('Memoria del browser piena: il testo non resterà salvato.'); titolo.value = area.value = ''; nuovo.open = false; rifai(); avviso('Testo aggiunto.'); })));
  cerca.addEventListener('input', rifai);
  mostra(testata('Archivio', '#/es/lettura'), nuovo, h('div', { class: 'preparazione lv' }, cerca, scelte('Mostra', [['', 'Tutti'], ['oggi', 'Italiano di oggi'], ['classico', 'Classici'], ['miei', 'I miei']], '', v => { gr = v; rifai(); })), lista);
  try { tutti = await T.elenco(); rifai(); } catch { lista.replaceChildren(h('p', {}, 'Archivio non raggiungibile. Collegati alla rete e riprova.')); }
}

// ---- Preferenze ----
function preferenze() {
  const fermo = f => { const y = scrollY; f(); preferenze(); scrollTo(0, y); }, corpo = h('output', { class: 'num' }), inter = h('output', { class: 'num' });
  const scrivi = () => { corpo.textContent = `${pref.corpo} punti`; inter.textContent = pref.interlinea.toLocaleString('it-IT'); }; scrivi();
  const sfondo = (k, nome, colore) => { const t = tavolozza(colore); return h('button', { type: 'button', class: 'sfondo', 'aria-pressed': String(pref.sfondo === k), style: { background: colore, color: t.testo }, onclick: () => fermo(() => metti('sfondo', k)) }, nome); };
  const mio = h('label', { class: 'sfondo', 'aria-pressed': String(pref.sfondo === 'mio'), style: { background: pref.colore, color: tavolozza(pref.colore).testo } }, 'Il tuo colore', h('input', { type: 'color', value: pref.colore, 'aria-label': 'Scegli il tuo colore', oninput: e => { metti('colore', e.target.value); metti('sfondo', 'mio'); mio.style.background = pref.colore; mio.style.color = tavolozza(pref.colore).testo; }, onchange: () => fermo(() => {}), onclick: () => { metti('sfondo', 'mio'); } }));
  mostra(h('h1', {}, 'Preferenze'),
    h('div', { class: 'anteprima brano' }, h('p', {}, 'Quel ramo del lago di Como, che volge a mezzogiorno, tra due catene non interrotte di monti, tutto a seni e a golfi, vien, quasi a un tratto, a ristringersi. Numeri: 0 1 2 3 4 5 6 7 8 9.')),
    h('fieldset', { class: 'scelte' }, h('legend', {}, 'Carattere'), h('div', { class: 'caratteri' }, Object.entries(CARATTERI).map(([k, [n, d, f]]) => h('button', { type: 'button', class: 'scelta', 'aria-pressed': String(pref.carattere === k), style: { 'font-family': f }, onclick: () => fermo(() => metti('carattere', k)) }, n, h('small', {}, d))))),
    h('fieldset', { class: 'scelte' }, h('legend', {}, 'Colore dello sfondo'), h('div', { class: 'sfondi' }, Object.entries(SFONDI).map(([k, [n, c]]) => sfondo(k, n, c || (matchMedia('(prefers-color-scheme: dark)').matches ? SFONDI.notte[1] : SFONDI.chiaro[1]))), mio), h('p', { class: 'tenue' }, 'Il colore del testo si adatta da solo allo sfondo. «Automatico» segue il telefono.')),
    h('div', { class: 'campo' }, h('label', { for: 'corpo' }, 'Dimensione del testo'), h('input', { id: 'corpo', type: 'range', min: '15', max: '36', step: '1', value: String(pref.corpo), oninput: e => { metti('corpo', +e.target.value); scrivi(); } }), corpo),
    h('div', { class: 'campo' }, h('label', { for: 'inter' }, 'Spazio tra le righe'), h('input', { id: 'inter', type: 'range', min: '1.2', max: '2.2', step: '0.1', value: String(pref.interlinea), oninput: e => { metti('interlinea', +e.target.value); scrivi(); } }), inter),
    scelte('Righe già lette, nei punti di fissità', [[true, 'Coperte'], [false, 'Visibili']], pref.copri, v => metti('copri', v)),
    scelte('Punteggio di memoria', [[false, 'Elementi giusti'], [true, 'Regola delle gare']], pref.gara, v => metti('gara', v)), h('p', { class: 'tenue' }, 'Regola delle gare: su una riga di 40 cifre, 20 parole o un mazzo, un errore dimezza i punti e due li azzerano.'),
    h('div', { class: 'fila' }, bottone('Torna alle preferenze di partenza', () => fermo(() => { P.dati.pref = {}; P.scrivi(false); applica(); }), 'piatta')),
    h('section', { class: 'giorno' }, h('h2', {}, 'Dati'), CONTO && h('a', { href: '#/conto' }, 'Conto Sala Zero'), h('a', { href: '#/info' }, 'Metodo, fonti e crediti'), bottone('Cancella tutti i progressi', () => { if (confirm(`Cancellare tutte le prove, i livelli e i record${cz.utente ? ', anche dal conto Sala Zero' : ''}? Non si può annullare. Lo schedario resta.`)) { P.azzera(); avviso('Progressi cancellati.'); } }, 'piatta pericolo')));
}

// ---- Conto ----
const CHIUSO = 'Sei uscito dal conto: l’accesso non è più valido, forse perché il conto è stato eliminato da un altro dispositivo. I progressi restano qui.';
async function paginaConto() {
  const corpo = h('div', { class: 'preparazione' }); mostra(testata('Conto Sala Zero', '#/preferenze'), corpo);
  const errore = (x, dove) => { const m = String(x?.message || '').toLowerCase(), t = x?.code === 'user_already_exists' || m.includes('already') ? 'Questo indirizzo è già registrato. Usa «Entra» con la tua password.' : x?.code === 'invalid_credentials' || m.includes('invalid login') ? 'Indirizzo o password non corretti.' : x?.status === 429 || m.includes('rate') ? 'Troppi tentativi. Riprova tra qualche minuto.' : 'Il servizio non risponde. Riprova tra poco: i progressi restano sul telefono.'; dove.textContent = t; };
  if (cz.utente) {
    const s = h('p', { 'aria-live': 'polite' }), dillo = () => { s.textContent = { salvo: 'Sto salvando.', salvato: 'Progressi salvati.', errore: 'Salvataggio non riuscito. I progressi restano su questo dispositivo e riprovo alla prossima prova.' }[statoConto] || ''; }; dillo(); document.addEventListener('conto', () => { if (s.isConnected) dillo(); });
    const nuova = h('input', { type: 'text', id: 'np', autocomplete: 'new-password', autocapitalize: 'off', spellcheck: 'false', minlength: '10' }), e2 = h('p', { 'aria-live': 'polite' });
    corpo.append(h('p', {}, 'Sei dentro come ', h('b', {}, cz.utente.email), '.'), s, h('div', { class: 'fila' }, bottone('Salva adesso', () => cz.sincronizza().then(() => { })), bottone('Esci', async () => { await cz.esci(); avviso('Sei uscito. I progressi restano su questo dispositivo.'); disegna(); }, 'piatta')),
      ...(cz.utente.google ? [] : [h('details', {}, h('summary', { style: { 'min-height': '44px', cursor: 'pointer' } }, 'Cambia la password'), h('div', { class: 'preparazione' }, h('div', { class: 'campo' }, h('label', { for: 'np' }, 'Nuova password, almeno 10 caratteri'), nuova), bottone('Cambia', async () => { if (nuova.value.trim().length < 10) { e2.textContent = 'Servono almeno 10 caratteri.'; return; } try { await cz.cambiaPassword(nuova.value.trim()); nuova.value = ''; e2.textContent = 'Password cambiata.'; } catch (x) { errore(x, e2); } }), e2))]),
      bottone('Elimina il conto', async () => { if (!confirm('Eliminare il conto Sala Zero e i progressi salvati online, per tutti i giochi? Non si può annullare. I progressi su questo dispositivo restano.')) return; try { await cz.elimina(); avviso('Conto eliminato.'); disegna(); } catch (x) { if (cz.utente) errore(x, s); } }, 'piatta pericolo')); return;
  }
  if (statoConto === 'chiuso') corpo.append(h('p', { role: 'status', style: { 'font-weight': 700 } }, CHIUSO + ' Se il conto esiste ancora, entra di nuovo con la tua password.'));
  corpo.append(h('p', {}, 'Il conto è facoltativo. Serve a ritrovare i progressi su ogni dispositivo e vale per tutti i giochi di Sala Zero che lo useranno. Senza conto giochi allo stesso modo e tutto resta sul telefono.'));
  const attesa = h('p', { class: 'tenue' }, 'Controllo il servizio.'); corpo.append(attesa); let d; try { d = await cz.disponibile(); } catch { attesa.textContent = 'Il servizio non risponde. Riprova tra poco: i progressi restano sul telefono.'; return; }
  if (!attesa.isConnected) return; if (!d.google && !d.email) { attesa.textContent = 'La registrazione non è ancora aperta. Intanto puoi salvare i progressi in un file, dalla pagina Progressi.'; return; }
  attesa.remove(); const err = h('p', { 'aria-live': 'polite', style: { color: 'var(--male)' } }), eta = h('input', { type: 'checkbox', id: 'eta', style: { width: '24px', height: '24px', flex: 'none' } }), pronto = f => async () => { err.textContent = ''; if (!eta.checked) { err.textContent = anni === null ? 'Prima rispondi: hai almeno 14 anni?' : anni ? 'Conferma di aver letto come vengono trattati i dati.' : 'Serve la conferma di un genitore.'; return; } try { await f(); } catch (x) { errore(x, err); } };
  const mail = h('input', { type: 'email', id: 'mail', name: 'username', autocomplete: 'username', autocapitalize: 'off' }), pw = h('input', { type: 'text', id: 'pw', name: 'password', autocomplete: 'current-password', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' }), scritta = () => /^\S+@\S+\.\S+$/.test(mail.value.trim()) || (err.textContent = 'Scrivi un indirizzo email completo.', false);
  const registrati = pronto(async () => { if (!scritta()) return; const r = await cz.registra(mail.value); const chiaro = h('input', { type: 'text', readonly: true, value: r.password, name: 'password', autocomplete: 'new-password', 'aria-label': 'La tua password', style: { 'font-size': '1.35rem', 'font-weight': 700, 'text-align': 'center' }, onfocus: e => e.target.select() }); corpo.replaceChildren(h('h2', {}, 'Questa è la tua password'), chiaro, h('p', {}, 'Salvala adesso: la vedi solo questa volta. Per ora Sala Zero non manda email, quindi una password persa non si recupera.'), h('div', { class: 'fila' }, bottone('Copia', () => navigator.clipboard.writeText(r.password).then(() => avviso('Password copiata.'), () => { chiaro.select(); avviso('Copia a mano la password selezionata.'); })), bottone('L’ho salvata', async () => { await r.entra(); avviso('Conto creato.'); disegna(); }, 'piatta'))); });
  let anni = null; const riga = h('span', {}), conferma = h('label', { class: 'fila', for: 'eta', hidden: true, style: { 'flex-wrap': 'nowrap', 'min-height': '48px' } }, eta, riga), dati = h('a', { href: 'pagine/dati-conto.html' }, 'come vengono trattati i dati');
  const chiedi = v => { anni = v; eta.checked = false; err.textContent = ''; conferma.hidden = false; riga.replaceChildren(...(v ? ['Ho letto ', dati, '.'] : ['Chiedi a un genitore di leggere ', dati, ' e di confermare per te. Sono il genitore, ho letto e do il consenso.'])); };
  corpo.append(scelte('Hai almeno 14 anni?', [[true, 'Sì'], [false, 'No']], null, chiedi), conferma,
    ...(d.google ? [bottone(h('span', { class: 'fila', style: { 'justify-content': 'center' } }, segno('google-logo'), 'Continua con Google'), pronto(() => cz.conGoogle()), 'azione larga')] : []),
    ...(d.email ? [h('form', { class: 'preparazione', onsubmit: e => e.preventDefault() }, h('div', { class: 'campo' }, h('label', { for: 'mail' }, 'Email'), mail), bottone('Registrati e ricevi la password', registrati, d.google ? 'piatta' : 'azione larga'), h('div', { class: 'campo' }, h('label', { for: 'pw' }, 'Hai già una password?'), pw), h('button', { type: 'submit', class: 'piatta', onclick: async () => { err.textContent = ''; if (!scritta()) return; try { await cz.conPassword(mail.value, pw.value); disegna(); } catch (x) { errore(x, err); } } }, 'Entra'))] : []), err);
}

// ---- Metodo, fonti e crediti ----
const info = () => mostra(testata('Metodo, fonti e crediti', '#/preferenze'), h('div', { class: 'info' },
  h('h2', {}, 'Che cosa aspettarsi'), h('p', {}, 'La velocità di lettura cresce un poco con la pratica, ma oltre un certo punto la comprensione cala. Per questo il gioco conta la velocità solo insieme alle risposte giuste. ', h('a', { href: 'https://www.psychologicalscience.org/publications/speed_reading.html', target: '_blank', rel: 'noopener' }, 'Sintesi degli studi')), h('p', {}, 'Le tabelle di Schulte allenano l’attenzione. Non ci sono prove solide che rendano più veloce la lettura.'),
  h('h2', {}, 'Conversione fonetica'), h('p', {}, 'Conta il suono, non la lettera. Le vocali e la H non valgono nulla, una doppia vale una cifra. «Scatola» comincia con 07, perché la C è dura; «sci» vale 0.'), tavolaSuoni(),
  h('h2', {}, 'Punteggi'), h('p', {}, 'Memoria: elementi giusti al minuto. Il tempo di richiamo pesa un quarto di quello di memorizzazione. Lettura: parole al minuto per la quota di risposte giuste. Due prove buone di fila alzano il livello, due cattive lo abbassano. Nei livelli più alti di parole, elenchi, numeri, carte e tabelle il tempo per memorizzare è limitato.'),
  h('h2', {}, 'Testi'), h('p', {}, 'I classici sono di pubblico dominio e vengono da ', h('a', { href: 'https://it.wikisource.org/', target: '_blank', rel: 'noopener' }, 'Wikisource'), ', con licenza CC BY-SA 4.0 per la trascrizione. I testi di oggi vengono da ', h('a', { href: 'https://it.wikipedia.org/', target: '_blank', rel: 'noopener' }, 'Wikipedia'), ', con licenza ', h('a', { href: 'https://creativecommons.org/licenses/by-sa/4.0/deed.it', target: '_blank', rel: 'noopener' }, 'CC BY-SA 4.0'), ', e da ', h('a', { href: 'https://it.wikinews.org/', target: '_blank', rel: 'noopener' }, 'Wikinotizie'), ', con licenza ', h('a', { href: 'https://creativecommons.org/licenses/by/4.0/deed.it', target: '_blank', rel: 'noopener' }, 'CC BY 4.0'), '. Sono estratti, senza note né immagini: ogni brano rimanda alla versione esatta da cui viene, con l’elenco dei suoi autori.'),
  h('h2', {}, 'Caratteri e disegni'), h('p', {}, 'Atkinson Hyperlegible, Literata, Lexend e OpenDyslexic: licenza SIL Open Font. Disegni di Phosphor Icons: licenza MIT.'), h('p', { class: 'tenue' }, `Occhio e Mente ${VERSIONE}, Sala Zero. `, CONTO ? h('a', { href: 'pagine/dati-conto.html' }, 'Dati e privacy') : 'Prove, preferenze e testi restano su questo dispositivo.')));

// ---- Indirizzi ----
const PAGINE = { '': casa, es: prepara, progressi, schedario, testi, preferenze, ...(CONTO && { conto: paginaConto }), info }, BARRA = [['', 'Esercizi', 'target'], ['progressi', 'Progressi', 'chart-line-up'], ['preferenze', 'Preferenze', 'text-aa']];
function disegna() {
  const [, a = '', b] = location.hash.split('/'), casella = ['conto', 'info'].includes(a) ? 'preferenze' : a === 'progressi' || a === 'preferenze' ? a : '';
  $('#barra').replaceChildren(...BARRA.map(([k, n, s]) => h('a', { href: '#/' + k, 'aria-current': k === casella ? 'page' : null }, segno(s), n))); (PAGINE[a] || casa)(b);
}
addEventListener('hashchange', () => { if (!prova.hidden) { abort?.abort(); abort = null; serie = null; prova.hidden = true; prova.replaceChildren(); pagina.inert = $('#barra').inert = false; document.body.style.overflow = ''; } disegna(); scrollTo(0, 0); pagina.focus({ preventScroll: true }); });
applica(); disegna(); window.pronto = true;
document.addEventListener('conto', () => { if (statoConto !== 'chiuso' || !prova.hidden) return; if (location.hash.startsWith('#/conto')) disegna(); else avviso(CHIUSO, 9000); });
document.addEventListener('conto', () => { if (statoConto === 'dentro' || statoConto === 'salvato') { const [, a = ''] = location.hash.split('/'); if (prova.hidden && ['', 'progressi'].includes(a)) disegna(); } });
cz.avvia().then(u => { if (u && location.hash.startsWith('#/conto')) disegna(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
