// Occhio e Mente: pagine, preparazione delle prove, esiti, progressi, preferenze e conto.
import { h, segno, bottone, scelte, avviso, numero, giorno, durata, Interrotta } from './ui.js';
import * as R from './regole.js';
import * as P from './progressi.js';
import { applica, metti, pref, CARATTERI, SFONDI, tavolozza } from './preferenze.js';
import { SUONI } from './fonetica.js';
import { AIUTO } from './aiuto.js';
import * as S from './studio.js';
import { DOMINI } from './parole.js';
import * as lv from './lettura.js';
import * as mm from './memoria.js';
import { metodo, PASSI } from './metodo.js';
import * as T from './testi.js';
import { grafico, perGiorno } from './grafici.js';
import { conto } from './motore/conto.js';

export const VERSIONE = '0.5.0';
const { ESERCIZI: E } = R, GIOCA = { ...lv, ...mm, metodo }, $ = q => document.querySelector(q), pagina = $('#pagina'), prova = $('#prova');
let serie = null, abort = null;

// ---- Conto Sala Zero ----
// Acceso anche nel catalogo: il proprietario lo ha chiesto il 29 dicembre 2026. Finché non si entra non parte nessuna richiesta.
const CATALOGO = true, CONTO = CATALOGO || !location.pathname.startsWith('/sala-zero/');
let statoConto = 'fuori';
const cz = !CONTO ? { utente: null, cambiato() {}, avvia: async () => null } : conto({ url: 'https://tgmwoabfbucvmbqtjilh.supabase.co', chiave: 'sb_publishable_aAWdgTZFYd6tsCqR0H8gtQ_XlDUm7Ez', gioco: 'occhio-e-mente' + (location.pathname.includes('playtest') ? '-playtest' : ''), libreria: 'js/vendor/supabase.js', leggi: P.daSalvare, unisci: P.unisci, stato: s => { statoConto = s; document.dispatchEvent(new Event('conto')); } });
P.quandoCambia(cz.cambiato);

// ---- Pagine ----
const testata = (t, su = '#/', altro) => h('header', { class: 'testata' }, h('a', { class: 'icona', href: su, 'aria-label': 'Indietro' }, segno('arrow-left')), h('h1', {}, t), altro);
const mostra = (...x) => { pagina.className = 'stretta'; pagina.replaceChildren(...x.flat(9).filter(Boolean)); };
const vai = h => { if (location.hash === h) disegna(); else location.hash = h; };
const marchio = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 54 20'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<g fill="var(--lv)"><circle cx="4" cy="10" r="3"/><circle cx="14" cy="10" r="4"/><circle cx="26" cy="10" r="5.5"/></g><circle cx="43" cy="10" r="9" fill="var(--m)"/>'; return h('div', { class: 'marchio' }, s, 'Occhio e Mente'); };
// Il livello con la sua barra: sempre uguale nella preparazione, nell'esito e nei progressi. Con «prima» la barra parte da dov'era.
function barraLivello(es, prima) {
  const liv = P.livello(es), b = P.barra(es), i = h('i', { style: { width: b + '%' } }), ultimo = liv >= E[es].max;
  if (prima) { i.style.width = (prima.liv === liv ? prima.barra : prima.liv < liv ? 0 : 100) + '%'; requestAnimationFrame(() => requestAnimationFrame(() => { i.style.width = b + '%'; })); }
  return h('div', { class: 'avanzata ' + E[es].area }, h('div', { class: 'num' }, h('b', {}, `Livello ${liv} di ${E[es].max}`), h('span', { class: 'tenue' }, ultimo ? 'Ultimo livello' : `${b} su 100`)), h('div', { class: 'pista', role: 'progressbar', 'aria-label': `Verso il livello ${Math.min(liv + 1, E[es].max)}`, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(b) }, i));
}
const livelloBreve = es => h('span', { class: 'liv num' }, `Livello ${P.livello(es)}`, h('span', { class: 'pista' }, h('i', { style: { width: P.barra(es) + '%' } })));

function casa() {
  const a = P.allenamento(), prime = !P.dati.prove.length;
  const giornata = P.oggi().filter(p => p.serie), area = k => h('section', { class: 'area ' + k }, h('h2', {}, k === 'lv' ? 'Lettura veloce' : 'Memoria'), Object.entries(E).filter(([, e]) => e.area === k).map(([es, e]) => { return h('a', { class: 'voce', href: '#/es/' + es }, segno(e.segno), h('b', {}, e.nome), h('small', {}, e.cosa), livelloBreve(es)); }));
  const frase = h('p', { class: 'sguardi lv' }, [['Leggi', 'di più'], ['con meno', 'sguardi.']].map((r, i) => h('b', { style: { display: 'block' } }, r.map((p, j) => h('span', { style: { '--i': i * 2 + j } }, p)))));
  const p7 = P.andamento(7);
  mostra(h('div', { class: 'cima' }, marchio(), CONTO && h('a', { href: '#/conto' }, cz.utente ? 'Conto attivo' : 'Entra')), h('div', { class: 'testa-casa' }, h('h1', { style: { font: 'inherit' } }, frase),
    prime ? h('section', { class: 'giorno' }, h('p', {}, 'Una prova iniziale di circa 10 minuti fissa il tuo punto di partenza e i livelli. Puoi anche saltarla e scegliere un esercizio qui sotto.'), bottone('Fai la prova iniziale', () => avviaSerie('iniziale')))
      : h('section', { class: 'giorno' }, h('h2', {}, giornata.length >= 3 ? 'Allenamento di oggi completato' : 'Allenamento di oggi'), h('ol', {}, a.map(es => h('li', { class: E[es].area }, segno(E[es].segno), h('b', {}, E[es].nome), h('span', { class: 'tenue num' }, `Livello ${P.livello(es)}`)))), bottone(giornata.length >= 3 ? 'Fanne un altro' : 'Comincia, circa 10 minuti', () => avviaSerie('oggi')))),
    !prime && h('a', { class: 'punteggio num', href: '#/progressi' }, h('b', {}, `Punteggio ${numero(P.punteggio().tutto)} su 1000`), h('span', {}, `${giudizio(p7)[0]}. Vedi i progressi`)),
    h('a', { class: 'piatta guida', href: '#/aiuto' }, 'Guida agli esercizi e al metodo'),
    h('div', { class: 'aree' }, area('lv'), area('m')));
  pagina.className = '';
}

// ---- Preparazione ----
const scelta = {}; // ultime scelte per esercizio, finché la pagina resta aperta
function prepara(es) {
  const e = E[es]; if (!e) return vai('#/');
  const s = scelta[es] ??= {}, corpo = h('div', { class: 'preparazione ' + e.area });
  s.liv = P.livello(es);
  const calcola = () => { const p = { ...R.parametri(es, s.liv) }; if (es === 'numeri') p.gruppo = s.gruppo || 2; if (es === 'domini') p.dominio = s.dominio && s.dominio !== 'caso' ? s.dominio : null; if (es === 'parole' || es === 'domini') p.riordina = s.modo ? s.modo === 'riordina' : s.liv <= 2; if ((es === 'fissita' || es === 'rombo') && s.parole) p.parole = s.parole; if (es === 'parolampo') p.scrivi = s.modo === 'scrivi'; if (es === 'lettura') Object.assign(p, { min: T.LUNGHEZZE[s.minuti || 1][0], max: T.LUNGHEZZE[s.minuti || 1][1], gr: s.gr || '', testo: s.testo }); return es === 'carte' ? R.perMazzo(p, pref.semi) : p; };
  const rifai = () => {
    const p = calcola(), passo = d => { s.liv = Math.min(e.max, Math.max(1, s.liv + d)); s.parole = null; rifai(); }, ultimo = P.proveDi(es).at(-1), m = P.migliore(es), mio = P.livello(es), lento = p.parole && p.parole < R.parametri(es, s.liv).parole;
    corpo.replaceChildren(...[
      h('p', {}, h('b', {}, 'Obiettivo. '), AIUTO[es].scopo), h('ul', { class: 'istruzioni' }, AIUTO[es].come.map(x => h('li', {}, x))), h('a', { class: 'piatta guida', href: '#/aiuto/' + es }, 'Leggi il metodo e un esempio'),
      barraLivello(es), h('div', { class: 'campo' }, h('span', { class: 'nome' }, 'Livello di questa prova'), h('div', { class: 'passo' }, bottone('−', () => passo(-1), 'piatta', { 'aria-label': 'Livello più basso', disabled: s.liv <= 1 }), h('output', { class: 'num' }, `${s.liv} di ${e.max}`), bottone('+', () => passo(1), 'piatta', { 'aria-label': 'Livello più alto', disabled: s.liv >= e.max })), h('p', { class: 'tenue', style: { 'padding-top': '.6rem' } }, R.descrivi(es, p) + '.'), h('p', { class: 'tenue' }, s.liv < mio ? `Più facile del tuo livello, che è il ${mio}: vale come ripasso e non sposta la barra.` : lento ? 'Più lento del ritmo del livello: vale come ripasso e non sposta la barra.' : s.liv > mio ? `Più difficile del tuo livello, che è il ${mio}. Se superi la prova passi qui, se sbagli non perdi niente.` : 'Con un voto di almeno 80 su 100 avanzi. Se sbagli molto torni indietro.')),
      es === 'fissita' && [scelte('Punti per riga', [4, 3, 2, 1].map(x => [x, String(x)]), p.punti, v => { s.liv = (4 - v) * 6 + 1; s.parole = null; rifai(); }), velocita(p, v => { s.parole = v; rifai(); })],
      es === 'rombo' && velocita(p, v => { s.parole = v; rifai(); }),
      es === 'parolampo' && scelte('Come rispondi', [['scegli', 'Scelgo tra parole simili'], ['scrivi', 'Scrivo']], p.scrivi ? 'scrivi' : 'scegli', v => { s.modo = v; }),
      es === 'parole' && scelte('Tipo di parole', R.NOMI_FASCE.map((x, i) => [i, x]), p.fascia, v => { s.liv = v * 4 + (s.liv - 1) % 4 + 1; rifai(); }),
      es === 'domini' && h('div', { class: 'campo' }, h('label', { for: 'dominio' }, 'Dominio'), h('select', { id: 'dominio', onchange: x => { s.dominio = x.target.value; rifai(); } }, h('option', { value: 'caso' }, 'A sorpresa'), Object.keys(DOMINI).map(d => h('option', { value: d, selected: d === s.dominio }, d)))),
      (es === 'parole' || es === 'domini') && scelte('Come rispondi', [['riordina', 'Riordino le parole'], ['scrivi', 'Scrivo le parole']], p.riordina ? 'riordina' : 'scrivi', v => { s.modo = v; }),
      es === 'numeri' && [scelte('Cifre per gruppo', [[2, '2'], [3, '3'], [4, '4']], p.gruppo, v => { s.gruppo = v; rifai(); }), h('a', { class: 'piatta guida', href: '#/schedario/numeri' }, 'Studia lo schedario dei numeri')],
      es === 'carte' && [scelte('Mazzo', [['francesi', 'Francese, 52'], ['italiani', 'Italiano, 40']], pref.semi, v => { metti('semi', v); rifai(); }), S.sceltaMetodo(rifai), h('p', { class: 'tenue' }, 'Prima cifra dal seme: ' + S.cifreSemi()), h('a', { class: 'piatta guida', href: '#/schedario/carte' }, 'Studia lo schedario delle carte')],
      es === 'tabelle' && scelte('Contenuto', Object.entries(R.TIPI_TABELLA), p.tipo, v => { s.liv = Math.floor((s.liv - 1) / 3) * 3 + Object.keys(R.TIPI_TABELLA).indexOf(v) + 1; rifai(); }),
      es === 'lettura' && [scelte('Durata circa', Object.entries(T.LUNGHEZZE).map(([k, v]) => [+k, v[2]]), s.minuti || 1, v => { s.minuti = v; s.testo = null; }), scelte('Lingua', [['', 'Qualsiasi'], ['oggi', 'Italiano di oggi'], ['classico', 'Classici']], s.gr || '', v => { s.gr = v; s.testo = null; }), h('a', { class: 'piatta', href: '#/testi', style: { 'text-decoration': 'none', 'text-align': 'center' } }, 'Scegli dall’archivio o incolla un testo')],
      es === 'metodo' && [scelte('Passo', Object.entries(PASSI).map(([k, v]) => [k, v[0]]), p.passo, v => { s.liv = livelloPasso(v); rifai(); }), h('p', { class: 'tenue' }, PASSI[p.passo][1]), tavolaSuoni(), h('a', { class: 'piatta guida', href: '#/schedario/' + (p.passo === 'carte' ? 'carte' : 'numeri') }, p.passo === 'carte' ? 'Studia lo schedario delle carte' : 'Studia lo schedario dei numeri')],
      h('div', { class: 'fila' }, bottone('Comincia', () => gioca(es, s.liv, calcola()), 'azione larga')),
      ultimo && h('p', { class: 'tenue' }, `Ultimo voto: ${ultimo.voto}.${m ? ` Record: ${numero(m.punti)} ${e.unita}.` : ''} `, h('a', { href: '#/progressi/' + es }, 'Vedi i progressi'))].flat(9).filter(Boolean));
  };
  rifai(); mostra(testata(e.nome), corpo);
}
const velocita = (p, f) => { const o = h('output', { class: 'num' }, `${p.parole} parole al minuto`); return h('div', { class: 'campo' }, h('label', { for: 'vel' }, 'Velocità'), h('input', { id: 'vel', type: 'range', min: '100', max: '800', step: '10', value: String(p.parole), oninput: e => { o.textContent = `${e.target.value} parole al minuto`; }, onchange: e => f(+e.target.value) }), o); };
const tavolaSuoni = () => h('table', { class: 'suoni' }, h('tbody', {}, SUONI.map(([c, s, e]) => h('tr', {}, h('td', {}, c), h('td', {}, s), h('td', { class: 'tenue' }, e)))));

// ---- Una prova ----
// Un passo della scuola del metodo: il livello giusto è il proprio, se sta in quel passo, altrimenti il primo di quel passo.
const livelloPasso = v => { const l = P.livello('metodo'); return R.parametri('metodo', l).passo === v ? l : R.ORDINE_PASSI.indexOf(v) * 4 + 1; };
async function gioca(es, liv, p, opz = {}) {
  if (es === 'metodo' && !p.secondi) { liv = livelloPasso(p.passo); p = R.parametri(es, liv); }
  abort?.abort(); const a = abort = new AbortController(), e = E[es]; let sveglia = null;
  const barra = h('i'), tempo = h('span', { class: 'tempo num' }), fase = h('b', { 'aria-live': 'polite' }), el = h('div', { class: 'campo-prova' });
  prova.className = e.area; prova.hidden = false; pagina.inert = $('#barra').inert = true; document.body.style.overflow = 'hidden';
  prova.replaceChildren(h('div', { class: 'sopra' }, h('button', { type: 'button', class: 'icona', 'aria-label': 'Interrompi la prova', onclick: () => esci() }, segno('x')), h('div', { style: { flex: 1, display: 'grid', gap: '.35rem' } }, fase, h('div', { class: 'avanti' }, barra)), tempo), el);
  navigator.wakeLock?.request('screen').then(w => { sveglia = w; if (a.signal.aborted) w.release(); }).catch(() => {});
  const c = { p, liv, el, segnale: a.signal, avanti: q => { barra.style.width = Math.round(q * 100) + '%'; }, tempo: t => { tempo.textContent = t; }, fase: t => { fase.textContent = t; } };
  if (es === 'carte') p = c.p = R.perMazzo(p, pref.semi);
  if (es === 'domini') { const altri = R.mescola(Object.keys(DOMINI).filter(d => d !== p.dominio)); p.dominio ||= altri.pop(); p.elenco = [p.dominio, ...altri].slice(0, p.elenchi || 1); }
  try {
    const r = await GIOCA[es](c); if (a.signal.aborted) return; c.avanti(1);
    const { dettagli, misure, nota, conti, gara, ...dato } = r; for (const k of ['resa', 'tm', 'tr']) dato[k] = Math.round(dato[k] * 100) / 100;
    if (es === 'domini') dato.d = p.elenco.join(', '); if (es === 'parole' || es === 'domini') dato.gr = p.riordina ? 'riordina' : 'scrivi';
    if (p.parole && p.parole < R.parametri(es, liv).parole) dato.libera = 1;
    const reg = P.registra({ es, liv, ...dato, ...opz.segni }); esito(c, es, liv, p, r, reg, opz);
  } catch (x) { if (x instanceof Interrotta || a.signal.aborted) return; console.error(x); esci(); avviso(x.message === 'testi' ? 'Testi non raggiungibili. Collegati alla rete e riprova.' : 'La prova si è interrotta per un errore. Riprova.'); }
  finally { sveglia?.release().catch(() => {}); }
}
function esci() { abort?.abort(); abort = null; serie = null; prova.hidden = true; prova.replaceChildren(); pagina.inert = $('#barra').inert = false; document.body.style.overflow = ''; disegna(); }
function esito(c, es, liv, p, r, reg, opz) {
  const e = E[es], k = r.conti, m = r.misure || [['Memorizzazione', durata(r.tm)], ['Richiamo', durata(r.tr)], ['Errori', r.err > r.n ? r.err : `${r.err} su ${r.n}`]];
  const parti = k ? [k.sbagliato && `${k.sbagliato} ${k.sbagliato === 1 ? 'sbagliato' : 'sbagliati'}`, k.mancante && `${k.mancante} ${k.mancante === 1 ? 'mancante' : 'mancanti'}`, k.posto && `${k.posto} fuori posto`, k.battitura && `${k.battitura} di battitura`].filter(Boolean) : [];
  const { voto } = reg.prova, D = reg.dopo, su = D.liv - reg.prima.liv, titolo = voto >= R.OTTIMA ? 'Ottima prova' : voto >= R.SUPERATA ? 'Prova superata' : voto >= 65 ? 'Ci sei quasi' : 'Prova non superata';
  const cambio = { ripasso: 'Era un ripasso: il tuo livello non cambia.', tentativo: 'Era più difficile del tuo livello. Non perdi niente: riprova quando vuoi.', iniziale: `Il tuo punto di partenza è il livello ${D.liv}.` }[reg.motivo] || (su > 0 ? `Sali al livello ${D.liv}.` : su < 0 ? `Torni al livello ${D.liv}, per consolidare.` : D.liv >= e.max && D.barra === 100 ? 'Sei in cima all’ultimo livello.' : reg.punti > 0 ? `+${reg.punti} punti. Ne mancano ${100 - D.barra} ${D.liv < e.max ? `per il livello ${D.liv + 1}` : 'per riempire la barra'}.` : `−${reg.prima.barra - D.barra || -reg.punti} punti. Resti al livello ${D.liv}.`);
  c.fase(e.nome); c.tempo(''); const altro = serie?.coda.length;
  c.el.replaceChildren(h('div', { class: 'esito' }, h('div', { style: { display: 'grid', gap: '.4rem' } }, h('h1', { tabindex: '-1' }, titolo), h('p', { class: 'grande num' }, h('b', {}, String(voto)), ' su 100'), barraLivello(es, reg.prima), h('p', { style: { 'font-weight': 700 } }, cambio), h('p', { class: 'tenue num' }, `${numero(r.punti)} ${e.unita}.${reg.record ? ' Nuovo record.' : ''}`), parti.length ? h('p', { class: 'tenue' }, 'Errori: ' + parti.join(', ') + '.') : null, r.gara != null ? h('p', { class: 'tenue' }, `Con la regola delle gare valgono ${r.gara} punti su ${r.n}.`) : null, r.nota ? h('p', {}, r.nota) : null, reg.salvata ? null : h('p', {}, 'Il telefono non ha salvato la prova: la memoria del browser è piena o bloccata.')),
    h('dl', { class: 'misure' }, m.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', { class: 'num' }, String(b))))), r.dettagli),
    h('div', { class: 'basso', style: { 'margin-top': 'auto' } }, serie ? bottone(altro ? `Avanti: ${E[serie.coda[0].es].nome}` : 'Concludi', prossima, 'azione larga') : [bottone('Ancora', () => { const l = D.liv; scelta[es] && (scelta[es].testo = null); gioca(es, su ? l : liv, !su ? { ...p, testo: null, ...(es === 'domini' && (scelta.domini?.dominio || 'caso') === 'caso' ? { dominio: null } : {}) } : { ...R.parametri(es, l), ...tieni(es, p, l) }); }, 'azione larga'), bottone('Torna agli esercizi', () => { esci(); vai('#/'); }, 'piatta')]));
  c.el.scrollTop = 0; c.el.querySelector('h1').focus({ preventScroll: true });
}
const tieni = (es, p, l) => es === 'parolampo' ? { scrivi: p.scrivi } : es === 'numeri' ? { gruppo: p.gruppo } : es === 'domini' ? { dominio: scelta.domini?.dominio && scelta.domini.dominio !== 'caso' ? p.dominio : null, riordina: p.riordina } : es === 'parole' ? { riordina: scelta.parole?.modo ? p.riordina : l <= 2 } : {};

// ---- Serie: prova iniziale e allenamento del giorno ----
function avviaSerie(tipo) {
  const voce = (es, liv) => ({ es, liv, p: { ...R.parametri(es, liv), ...(es === 'numeri' ? { gruppo: 2 } : es === 'lettura' ? { min: tipo === 'iniziale' ? 150 : 0, max: 330, domande: true } : es === 'parole' || es === 'domini' ? { riordina: liv <= 2 } : {}) } });
  serie = { tipo, coda: tipo === 'iniziale' ? R.INIZIALE.map(([es, l]) => voce(es, l)) : P.allenamento().map(es => voce(es, P.livello(es))) }; avanza();
}
function avanza() { const v = serie.coda.shift(); gioca(v.es, v.liv, v.p, { segni: serie.tipo === 'iniziale' ? { iniziale: 1 } : { serie: 1 } }); }
function prossima() {
  if (serie.coda.length) return avanza();
  const t = serie.tipo; if (t === 'iniziale') { P.dati.iniziale = Date.now(); P.scrivi(); } esci(); vai('#/' + (t === 'iniziale' ? 'progressi' : '')); avviso(t === 'iniziale' ? 'Punto di partenza salvato. I livelli sono pronti.' : 'Allenamento di oggi completato.');
}

// ---- Progressi ----
const AREE = { lv: 'Lettura veloce', m: 'Memoria' }, segnoPiu = n => (n > 0 ? '+' : n < 0 ? '−' : '') + numero(Math.abs(n)), quanti = (n, uno, piu) => `${numero(n)} ${n === 1 ? uno : piu}`;
let periodo = 7;
function giudizio(a) {
  const { su, giu, pari } = a.conta, n = su + giu + pari; if (!n) return ['Ancora poche prove per dirlo', `Servono almeno ${P.MINIME} prove dello stesso esercizio nel periodo scelto.`];
  const parti = [su && `${su} in salita`, pari && `${pari} ${pari === 1 ? 'stabile' : 'stabili'}`, giu && `${giu} in calo`].filter(Boolean).join(', ');
  return [su > giu ? 'Stai migliorando' : giu > su ? 'Sei in calo' : 'Sei stabile', `Su ${quanti(n, 'esercizio provato', 'esercizi provati')} almeno ${P.MINIME} volte: ${parti}.`];
}
function progressi(es) {
  if (es && E[es]) return progressiDi(es);
  const v = P.dati.prove, deboli = P.deboli().slice(0, 12), corpo = h('div', { class: 'preparazione' });
  const rifai = () => {
    const a = P.andamento(periodo), tot = P.punteggio(), [titolo, frase] = giudizio(a), st = P.storia(), taglio = periodo ? Date.now() - periodo * P.GIORNO : 0, prima = st.filter(p => p.t <= taglio).at(-1), nel = st.filter(p => p.t > taglio), linea = k => perGiorno([...(prima ? [{ ...prima, t: taglio }] : []), ...nel].map(p => ({ t: p.t, y: p[k] }))), lv = linea('lv');
    const o = a.ora, q = a.prima?.prove ? a.prima : null, conf = (x, y, u = '') => y == null ? null : h('small', { class: 'tenue' }, `prima ${numero(y)}${u}`), risultati = P.risultati();
    corpo.replaceChildren(...[
      h('section', { class: 'sintesi' }, h('div', {}, h('p', { class: 'tenue' }, 'Il tuo punteggio'), h('p', { class: 'grande num' }, h('b', {}, numero(tot.tutto)), ' su 1000')), h('div', {}, h('h2', {}, titolo), h('p', {}, frase)), h('p', { class: 'tenue num' }, `Lettura ${tot.lv}, memoria ${tot.m}. ${a.daZero || !periodo ? 'Hai cominciato da 0.' : `${segnoPiu(a.punti)} punti in ${periodo} giorni.`}`)),
      scelte('Periodo', [[7, '7 giorni'], [30, '30 giorni'], [0, 'Da sempre']], periodo, x => { periodo = x; rifai(); }),
      lv.length > 1 && h('section', { class: 'blocco' }, h('h2', {}, 'Punteggio nel tempo'), h('div', { class: 'legenda' }, h('span', { class: 'lv' }, h('i'), 'Lettura'), h('span', { class: 'm' }, h('i', { class: 'tratti' }), 'Memoria')), grafico([{ nome: 'Lettura', area: 'lv', v: lv }, { nome: 'Memoria', area: 'm', v: linea('m') }], { nome: 'Punteggio nel tempo', minimo: 20 })),
      h('section', { class: 'blocco' }, h('h2', {}, periodo ? `Ultimi ${periodo} giorni` : 'Da sempre'), h('dl', { class: 'misure' }, [
        ['Prove fatte', numero(o.prove), conf(o.prove, q?.prove)], ['Giorni di allenamento', periodo ? `${o.giorni} su ${periodo}` : numero(o.giorni), conf(o.giorni, q?.giorni)],
        ['Livelli guadagnati', segnoPiu(a.livelli)], ['Prove superate', o.superate == null ? '0%' : o.superate + '%', conf(o.superate, q?.superate, '%')], ['Voto medio', o.voto == null ? '0' : numero(o.voto), conf(o.voto, q?.voto)]].map(([x, y, z]) => h('div', {}, h('dt', {}, x), h('dd', { class: 'num' }, y, z)))),
        h('p', { class: 'tenue' }, 'Se il voto medio resta tra 70 e 90 l’allenamento è giusto: quando migliori gli esercizi diventano più difficili, quindi il voto non cresce. Guarda i livelli.')),
      risultati.length ? h('section', { class: 'blocco' }, h('h2', {}, 'Risultati veri'), h('p', { class: 'tenue' }, 'La media delle tue prime tre prove accanto a quella delle ultime tre.'), h('div', { class: 'scorri' }, h('table', { class: 'num confronto' }, h('thead', {}, h('tr', {}, ['', 'Inizio', 'Adesso', 'Massimo'].map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, risultati.map(r => h('tr', {}, h('th', { scope: 'row' }, h('a', { href: '#/progressi/' + r.es }, r.nome), h('small', {}, r.unita)), h('td', {}, numero(r.inizio)), h('td', {}, h('b', {}, numero(r.ora))), h('td', {}, numero(r.massimo)))))))) : null,
      h('div', { class: 'aree', style: { 'grid-template-columns': '1fr' } }, Object.keys(AREE).map(k => { const c = Object.entries(E).filter(([es, e]) => e.area === k && P.proveDi(es).length), mai = Object.entries(E).filter(([es, e]) => e.area === k && !P.proveDi(es).length); return h('section', { class: 'area ' + k }, h('h2', {}, AREE[k]), c.map(([es, e]) => { const x = a.es[es]; return h('a', { class: 'voce', href: '#/progressi/' + es }, segno(e.segno), h('b', {}, e.nome), h('small', {}, !x ? 'Nessuna prova nel periodo' : x.verso === 'poche' ? quanti(x.prove, 'prova', 'prove') : `${{ su: 'In salita', giu: 'In calo', pari: 'Stabile' }[x.verso]}: ${segnoPiu(x.cambio)} ${Math.abs(x.cambio) === 1 ? 'livello' : 'livelli'} in ${quanti(x.prove, 'prova', 'prove')}`), livelloBreve(es)); }), mai.length ? h('p', { class: 'tenue mai' }, `Mai provati: ${mai.map(([, e]) => e.nome).join(', ')}.`) : null); })),
      h('details', { class: 'regola' }, h('summary', {}, 'Come si calcola il punteggio'), regolaPunti())].filter(Boolean));
  };
  if (v.length) rifai(); else corpo.append(h('p', {}, 'Qui vedi se stai migliorando. Comincia da un esercizio, oppure dalla prova iniziale.'), bottone('Fai la prova iniziale', () => avviaSerie('iniziale')), h('details', { class: 'regola' }, h('summary', {}, 'Come si calcola il punteggio'), regolaPunti()));
  mostra(h('h1', {}, 'Progressi'), corpo,
    deboli.length ? h('section', { class: 'm giorno' }, h('h2', {}, 'Da ripassare'), h('p', { class: 'tenue' }, 'I numeri dello schedario che sbagli più spesso.'), h('div', { class: 'schede' }, deboli.map(d => h('button', { type: 'button', onclick: () => vai('#/schedario/numeri') }, h('b', { class: 'num' }, d.k), P.scheda(d.k)))), bottone('Ripassa adesso', () => { gioca('metodo', 1, { passo: 'schede' }); })) : null,
    h('section', { class: 'giorno' }, h('h2', {}, 'Gli stessi progressi su ogni dispositivo'), CONTO && [h('p', {}, cz.utente ? `Conto attivo: ${cz.utente.email}. Ogni prova si salva anche online.` : 'Con il conto Sala Zero entri da telefono, tablet e computer e ritrovi livelli e risultati. È facoltativo.'), h('a', { class: cz.utente ? 'piatta guida' : 'azione', href: '#/conto' }, cz.utente ? 'Gestisci il conto' : 'Registrati o entra')],
      P.haProva() && [h('p', {}, 'Su questo dispositivo ci sono anche progressi fatti nella versione di prova del gioco.'), bottone('Uniscili a questi', () => { P.prendiProva(); P.scrivi(); avviso('Progressi uniti.'); disegna(); }, 'piatta')],
      h('p', { class: 'tenue' }, 'Puoi anche salvare un file e caricarlo altrove. Caricarlo unisce le prove, senza cancellare quelle che hai.'), h('div', { class: 'fila' }, bottone('Salva il file', esporta, 'piatta'), bottone('Carica un file', importa, 'piatta'))));
}
const regolaPunti = () => h('div', { class: 'info' }, h('p', {}, 'Ogni prova riceve un voto da 0 a 100, uguale per tutti gli esercizi. Con 80 la prova è superata. Se l’esercizio chiede anche velocità, conta il più basso tra precisione e velocità.'),
  h('table', { class: 'num' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Voto'), h('th', { scope: 'col' }, 'Barra del livello'))), h('tbody', {}, [['95 o più', 'livello superato subito'], ['da 80 a 94', '+50'], ['da 65 a 79', '+15'], ['da 50 a 64', '−25'], ['meno di 50', '−50']].map(r => h('tr', {}, r.map(x => h('td', {}, x)))))),
  h('ul', {}, h('li', {}, 'A 100 passi al livello successivo. Sotto 0 torni al livello precedente.'), h('li', {}, 'Un livello più facile del tuo è un ripasso: non cambia niente.'), h('li', {}, 'Un livello più difficile conta solo se superi la prova. In quel caso diventa il tuo livello.'), h('li', {}, 'Il punteggio su 1000 dice quanta strada hai fatto in tutti gli esercizi. Metà viene dalla lettura e metà dalla memoria. Un esercizio mai provato vale 0.')));
function progressiDi(es) {
  const e = E[es], tutte = P.proveDi(es), gruppi = [...new Set(tutte.map(p => p.gr).filter(Boolean))], nomi = { oggi: 'Italiano di oggi', classico: 'Classici', miei: 'I miei testi', riordina: 'Riordinate', scegli: 'Scelte', scrivi: 'Scritte', ...Object.fromEntries(Object.entries(PASSI).map(([k, v]) => [k, v[0]])) }, corpo = h('div', { class: 'preparazione ' + e.area }), parte = h('div', { class: 'preparazione' }); let gr = gruppi.length > 1 ? tutte.at(-1).gr : null;
  const lettura = es === 'lettura' || es === 'fissita' || es === 'rombo', livelli = perGiorno(tutte.filter(p => p.pos != null).map(p => ({ t: p.t, y: p.pos }))), rifai = () => {
    const v = tutte.filter(p => !gr || p.gr === gr), buone = v.filter(P.valida), m = [...buone].sort((a, b) => b.punti - a.punti)[0], prima = v[0];
    parte.replaceChildren(...[gruppi.length > 1 && scelte('Mostra', gruppi.map(g => [g, nomi[g] || g]), gr, x => { gr = x; rifai(); }),
      h('dl', { class: 'misure' }, [['Record', m ? numero(m.punti) : 'nessuno'], ['Prima prova', prima ? numero(prima.punti) : ''], ['Prove', numero(v.length)]].map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', { class: 'num' }, b)))),
      v.length > 1 && h('div', {}, h('p', { class: 'tenue' }, `Miglior risultato di ogni giorno, in ${e.unita}`), grafico([{ v: perGiorno(v.map(p => ({ t: p.t, y: p.punti, nota: p.liv ? `, livello ${p.liv}` : '' })), true) }], { nome: 'Miglior risultato di ogni giorno' })),
      h('div', { class: 'scorri' }, h('table', { class: 'num' }, h('thead', {}, h('tr', {}, (lettura ? ['Giorno', 'Voto', 'Livello', 'Parole/min', 'Capito'] : e.area === 'm' && es !== 'metodo' ? ['Giorno', 'Voto', 'Livello', 'Memoria', 'Richiamo', 'Errori'] : ['Giorno', 'Voto', 'Livello', 'Punti', 'Errori']).map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, v.slice(-40).reverse().map(p => h('tr', {}, [giorno(p.t), p.voto ?? '', p.liv || '', ...(lettura ? [numero(p.pm || 0), Math.round(p.resa * 100) + '%'] : e.area === 'm' && es !== 'metodo' ? [durata(p.tm), durata(p.tr), `${p.err}/${p.n}`] : [numero(p.punti), `${p.err}/${p.n}`])].map(x => h('td', {}, String(x)))))))),
      bottone('Fai una prova', () => vai('#/es/' + es))].filter(Boolean));
  };
  if (tutte.length) { corpo.append(barraLivello(es), livelli.length > 1 ? h('div', {}, h('p', { class: 'tenue' }, 'Il tuo livello nel tempo'), grafico([{ v: livelli }], { nome: 'Livello nel tempo', minimo: 2 })) : '', parte); rifai(); } else corpo.append(h('p', {}, 'Ancora nessuna prova.'), bottone('Fai la prima', () => vai('#/es/' + es)));
  mostra(testata(e.nome, '#/progressi'), corpo);
}
function esporta() { const u = URL.createObjectURL(new Blob([JSON.stringify(P.daSalvare())], { type: 'application/json' })), d = new Date(), a = h('a', { href: u, download: `occhio-e-mente_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5e3); }
function importa() { const i = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => { const f = i.files[0]; if (!f) return; let ok = false; try { ok = f.size < 5e6 && P.unisci(JSON.parse(await f.text())); } catch { /* file non valido */ } if (ok) P.scrivi(); avviso(ok ? 'Progressi uniti.' : 'Questo file non contiene progressi di Occhio e Mente.'); disegna(); } }); i.click(); }

// ---- Aiuto ----
const voceAiuto = es => { const a = AIUTO[es]; return [h('h2', {}, 'Obiettivo'), h('p', {}, a.scopo), h('h2', {}, 'Come si svolge'), h('ol', {}, a.come.map(x => h('li', {}, x))), h('h2', {}, 'Metodo'), h('ul', {}, a.metodo.map(x => h('li', {}, x))),
  a.esempio && [h('h2', {}, 'Esempio'), a.terna ? S.terna(a.terna) : a.figure ? S.fila(a.figure) : null, h('p', {}, a.esempio)], es === 'metodo' && tavolaSuoni(), h('h2', {}, 'Punteggio'), h('p', {}, a.misura)]; };
function aiuto(es) {
  if (es && AIUTO[es]) { const usa = ['numeri', 'carte', 'metodo'].includes(es); return mostra(testata(E[es].nome, '#/es/' + es), h('div', { class: 'info ' + E[es].area }, voceAiuto(es), h('div', { class: 'fila' }, h('a', { class: 'azione', href: '#/es/' + es }, 'Vai all’esercizio'), usa && h('a', { class: 'piatta guida', href: '#/schedario/' + (es === 'carte' ? 'carte' : 'numeri') }, 'Apri lo schedario')))); }
  mostra(testata('Guida agli esercizi'), h('p', {}, 'Tocca un esercizio per leggere obiettivo, metodo ed esempio.'), h('div', { class: 'aree', style: { 'grid-template-columns': '1fr' } }, ['lv', 'm'].map(k => h('section', { class: 'area ' + k }, h('h2', {}, k === 'lv' ? 'Lettura veloce' : 'Memoria'), Object.entries(E).filter(([, e]) => e.area === k).map(([x, e]) => h('a', { class: 'voce', href: '#/aiuto/' + x }, segno(e.segno), h('b', {}, e.nome), h('small', {}, AIUTO[x].scopo)))))), h('a', { href: '#/info' }, 'Metodo, fonti e crediti'));
}

// ---- Archivio ----
async function testi() {
  const lista = h('div', { class: 'testi lv' }, h('p', { class: 'tenue' }, 'Carico l’archivio.')), cerca = h('input', { type: 'text', 'aria-label': 'Cerca per titolo, autore o opera', placeholder: 'Titolo, autore o opera' }); let gr = '', tutti = [];
  const leggi = id => { scelta.lettura = { ...scelta.lettura, testo: id }; gioca('lettura', P.livello('lettura'), { testo: id }); };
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
    scelte('Righe già lette, nei punti di fissità e nel rombo', [[true, 'Coperte'], [false, 'Visibili']], pref.copri, v => metti('copri', v)),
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
  h('h2', {}, 'Punteggi'), h('p', {}, 'Memoria: elementi giusti al minuto. Il tempo di richiamo pesa un quarto di quello di memorizzazione. Lettura: parole al minuto per la quota di risposte giuste. Queste misure danno il record. I livelli seguono invece il voto della prova. Nei livelli più alti di parole, elenchi, numeri, carte e tabelle il tempo per memorizzare è limitato.'), regolaPunti(),
  h('h2', {}, 'Testi'), h('p', {}, 'I classici sono di pubblico dominio e vengono da ', h('a', { href: 'https://it.wikisource.org/', target: '_blank', rel: 'noopener' }, 'Wikisource'), ', con licenza CC BY-SA 4.0 per la trascrizione. I testi di oggi vengono da ', h('a', { href: 'https://it.wikipedia.org/', target: '_blank', rel: 'noopener' }, 'Wikipedia'), ', con licenza ', h('a', { href: 'https://creativecommons.org/licenses/by-sa/4.0/deed.it', target: '_blank', rel: 'noopener' }, 'CC BY-SA 4.0'), ', e da ', h('a', { href: 'https://it.wikinews.org/', target: '_blank', rel: 'noopener' }, 'Wikinotizie'), ', con licenza ', h('a', { href: 'https://creativecommons.org/licenses/by/4.0/deed.it', target: '_blank', rel: 'noopener' }, 'CC BY 4.0'), '. Sono estratti, senza note né immagini: ogni brano rimanda alla versione esatta da cui viene, con l’elenco dei suoi autori.'),
  h('h2', {}, 'Caratteri e disegni'), h('p', {}, 'Atkinson Hyperlegible, Literata, Lexend e OpenDyslexic: licenza SIL Open Font. Icone di Phosphor Icons: licenza MIT. Disegni dello schedario generati con ChatGPT.'), h('p', { class: 'tenue' }, `Occhio e Mente ${VERSIONE}, Sala Zero. `, CONTO ? h('a', { href: 'pagine/dati-conto.html' }, 'Dati e privacy') : 'Prove, preferenze e testi restano su questo dispositivo.')));

// ---- Indirizzi ----
const PAGINE = { '': casa, es: prepara, progressi, aiuto, schedario: x => S.schedario(x, mostra, vai), studia: x => S.studia(x, mostra, testata, gioca), testi, preferenze, ...(CONTO && { conto: paginaConto }), info }, BARRA = [['', 'Esercizi', 'target'], ['schedario', 'Schedario', 'cards'], ['progressi', 'Progressi', 'chart-line-up'], ['preferenze', 'Preferenze', 'text-aa']];
function disegna() {
  const [, a = '', b] = location.hash.split('/'), casella = ['conto', 'info'].includes(a) ? 'preferenze' : a === 'studia' ? 'schedario' : ['progressi', 'preferenze', 'schedario'].includes(a) ? a : '';
  $('#barra').replaceChildren(...BARRA.map(([k, n, s]) => h('a', { href: '#/' + k, 'aria-current': k === casella ? 'page' : null }, segno(s), n))); (PAGINE[a] || casa)(b);
}
addEventListener('hashchange', () => { if (!prova.hidden) { abort?.abort(); abort = null; serie = null; prova.hidden = true; prova.replaceChildren(); pagina.inert = $('#barra').inert = false; document.body.style.overflow = ''; } disegna(); scrollTo(0, 0); pagina.focus({ preventScroll: true }); });
applica(); disegna(); window.pronto = true;
document.addEventListener('conto', () => { if (statoConto !== 'chiuso' || !prova.hidden) return; if (location.hash.startsWith('#/conto')) disegna(); else avviso(CHIUSO, 9000); });
document.addEventListener('conto', () => { if (statoConto === 'dentro' || statoConto === 'salvato') { const [, a = ''] = location.hash.split('/'); if (prova.hidden && ['', 'progressi'].includes(a)) disegna(); } });
cz.avvia().then(u => { if (u && location.hash.startsWith('#/conto')) disegna(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
