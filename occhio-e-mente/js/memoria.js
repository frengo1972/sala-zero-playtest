// Esercizi di memoria: due fasi con due tempi, memorizzare e richiamare in ordine.
import { h, segno, oggetto, bottone, gesto, tastierino, durata } from './ui.js';
import { OGGETTI } from './parole.js';
import * as R from './regole.js';
import { scheda, schedaCarta } from './progressi.js';
import { RUOLI } from './figure.js';
import { pref } from './preferenze.js';

const ESITI = { giusto: '', battitura: 'errore di battitura', posto: 'fuori posto', mancante: 'mancante', sbagliato: 'sbagliato' };
const cronometro = (c, limite) => { const t0 = performance.now(), segna = () => { const s = Math.floor((performance.now() - t0) / 1000); c.tempo(limite ? `Restano ${durata(Math.max(0, limite - s))}` : durata(s)); }, i = setInterval(segna, 250); segna(); c.segnale.addEventListener('abort', () => clearInterval(i)); return () => { clearInterval(i); c.tempo(''); return (performance.now() - t0) / 1000; }; };

async function memorizza(c, vista, titolo) {
  // con un tempo massimo il cronometro va all'indietro e a zero si passa da soli al richiamo
  const limite = c.p.limite, ferma = cronometro(c, limite); c.fase(titolo || 'Memorizza'); let scade;
  await gesto(c.segnale, ok => { if (limite) { scade = setTimeout(ok, limite * 1000); c.segnale.addEventListener('abort', () => clearTimeout(scade)); } c.el.replaceChildren(vista, h('div', { class: 'basso' }, bottone('Ho memorizzato', ok, 'azione larga'))); c.el.scrollTop = 0; });
  clearTimeout(scade); return Math.min(ferma(), limite || Infinity);
}
function chiudi(giuste, esiti, tm, tr, extra = {}) {
  const k = R.conta(esiti), giusti = k.giusto + k.battitura / 2, n = giuste.length;
  return { resa: giusti / n, punti: R.punteggioM(extra.gara ?? giusti, tm, tr), tm, tr, n, err: n - k.giusto, conti: k, ...extra };
}
const gara = (esiti, riga) => pref.gara ? { gara: R.puntiGara(esiti, riga) } : {};
const correzione = righe => h('ol', { class: 'correzione' }, righe.map(([i, giusta, data, esito, nota]) => h('li', { class: esito === 'giusto' ? 'ok' : '' }, h('i', {}, String(i)), h('span', {}, h('b', {}, giusta), data && esito !== 'giusto' ? [' ', h('s', {}, data)] : null, nota ? h('span', { class: 'tenue' }, ' ' + nota) : null), h('span', { class: 'tipo' }, ESITI[esito]))));

// ---- Parole e domini ----
async function sequenza(c, parole, riordina) {
  const lista = h('ol', { class: 'elenco' }, parole.map((p, i) => h('li', {}, h('i', {}, String(i + 1)), h('b', {}, p))));
  const tm = await memorizza(c, lista), date = Array(parole.length).fill(''), ferma = cronometro(c); c.fase('Ripeti in ordine');
  let qui = 0;
  await gesto(c.segnale, ok => {
    const posti = h('div', { class: 'posti' }), ids = riordina ? Array(parole.length).fill(-1) : null, sciolte = riordina ? R.mescola(parole.map((p, i) => [p, i])) : null;
    const scritta = riordina ? null : h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': 'Parola' });
    const cassetto = h('div', { class: 'posti' }), prossimo = () => { const v = date.findIndex((d, i) => !d && i > qui); qui = v >= 0 ? v : Math.min(qui + 1, parole.length - 1); };
    const mostra = () => {
      posti.replaceChildren(...date.map((d, i) => h('button', { type: 'button', class: 'posto' + (i === qui ? ' qui' : ''), onclick: () => { if (!riordina) salva(); qui = i; if (riordina && ids[i] >= 0) { ids[i] = -1; date[i] = ''; } mostra(); if (scritta) { scritta.value = date[i]; scritta.focus(); } } }, h('small', {}, String(i + 1)), d || '…')));
      posti.children[qui]?.scrollIntoView({ block: 'nearest' });
      if (riordina) cassetto.replaceChildren(...sciolte.map(([p, i]) => h('button', { type: 'button', class: 'posto', disabled: ids.includes(i), style: { opacity: ids.includes(i) ? .25 : 1 }, onclick: () => { ids[qui] = i; date[qui] = p; prossimo(); mostra(); } }, p)));
    };
    const salva = () => { date[qui] = scritta.value.trim(); };
    const avanti = () => { salva(); prossimo(); scritta.value = date[qui]; mostra(); scritta.focus(); };
    if (scritta) scritta.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); avanti(); } });
    const fine = bottone('Ho finito', () => { if (scritta) salva(); ok(); }, 'piatta');
    c.el.replaceChildren(h('div', { style: { flex: 1 } }, posti), h('div', { class: 'basso' }, riordina ? [cassetto, fine] : [scritta, h('div', { class: 'fila' }, bottone('Avanti', avanti), fine)]));
    mostra(); scritta?.focus();
  });
  const tr = ferma(), esiti = R.confronta(parole, date, true);
  return chiudi(parole, esiti, tm, tr, { ...gara(esiti, 20), dettagli: correzione(parole.map((p, i) => [i + 1, p, date[i], esiti[i]])) });
}
export const parole = c => sequenza(c, R.paroleDi(c.p.fascia, c.p.quante), c.p.riordina);
export const domini = c => sequenza(c, R.elementiDi(c.p.elenco || c.p.dominio, c.p.quante), c.p.riordina);

// ---- Numeri ----
export async function numeri(c) {
  const { cifre, gruppo } = c.p, s = R.cifreCasuali(cifre), g = R.gruppi(s, gruppo);
  const tm = await memorizza(c, h('div', { class: 'cifre num' }, g.map(x => h('span', {}, x))));
  const date = Array(cifre).fill(''), ferma = cronometro(c); let qui = 0; c.fase('Ripeti le cifre');
  await gesto(c.segnale, ok => {
    const vista = h('div', { class: 'cifre num', style: { flex: 1 } });
    const mostra = () => { vista.replaceChildren(...g.map((x, k) => { const da = k * gruppo, testo = date.slice(da, da + x.length).map(d => d || '·').join(''); return h('button', { type: 'button', class: qui >= da && qui < da + x.length ? 'qui' : '', 'aria-label': `Gruppo ${k + 1}: ${testo}`, onclick: () => { qui = da; mostra(); } }, testo); })); vista.querySelector('.qui')?.scrollIntoView({ block: 'nearest' }); };
    const t = tastierino([...'0123456789'], { scrivi: d => { if (qui < cifre) { date[qui] = d; qui = Math.min(cifre, qui + 1); mostra(); } }, cancella: () => { if (qui === cifre || !date[qui]) qui = Math.max(0, qui - 1); date[qui] = ''; mostra(); }, fine: () => { qui = Math.min(cifre, qui + 1); mostra(); }, nomeFine: 'Salta una cifra' });
    t.lastChild.replaceChildren('Salta'); t.lastChild.style.fontSize = '1rem';
    c.el.replaceChildren(vista, h('div', { class: 'basso' }, t, bottone('Ho finito', ok, 'azione larga'))); mostra();
  });
  // la cifra giusta al posto sbagliato non dice nulla, perché le cifre si ripetono: per i numeri esistono solo giusto, sbagliato e mancante
  const tr = ferma(), esiti = R.confronta([...s], date).map(e => e === 'posto' ? 'sbagliato' : e), sb = [], gi = [];
  const coppie = R.gruppi(s, 2), righe = coppie.map((x, k) => { const e = esiti.slice(k * 2, k * 2 + 2), d = date.slice(k * 2, k * 2 + 2), bene = e.every(y => y === 'giusto'); if (x.length === 2) (bene ? gi : sb).push(x); return [k + 1, x, d.map(y => y || '·').join(''), bene ? 'giusto' : d.some(Boolean) ? 'sbagliato' : 'mancante', x.length === 2 ? scheda(x) : '']; });
  return chiudi([...s], esiti, tm, tr, { ...gara(esiti, 40), sb, gi, dettagli: correzione(righe) });
}

// ---- Carte ----
const DISEGNO = { picche: 'spade', cuori: 'heart', fiori: 'club', quadri: 'diamond' }, ROSSI = ['cuori', 'quadri'];
// Semi italiani: figure semplici disegnate qui.
const ITALIANI = { spade: 'M118 16h20l10 24v112h32v24h-40v56h-24v-56H76v-24h32V40z', coppe: 'M56 32h144c0 64-20 104-60 114v42h40v28H76v-28h40v-42C76 136 56 96 56 32z', bastoni: 'M176 20l44 44-28 12 8 28-28-2-76 76 6 26-30-6-20 42-32-32 42-20-6-30 26 6 76-76-2-28 28 8z', denari: 'M128 24a104 104 0 1 0 .1 0zM128 60a68 68 0 1 1-.1 0zM128 88l12 28 28 12-28 12-12 28-12-28-28-12 28-12z' };
export function segnoSeme(nome) { if (DISEGNO[nome]) return segno(DISEGNO[nome], nome); const s = segno('spade', nome); s.firstChild.setAttribute('d', ITALIANI[nome]); s.firstChild.setAttribute('fill-rule', 'evenodd'); return s; }
const nomeSeme = (x, tipo) => R.SEMI[tipo][Math.floor(x / 100)];
const TINTE = { spade: '#1f5fa8', coppe: '#b3261e', bastoni: '#2c7038', denari: '#96660a' };
export const nomeCarta = (x, tipo) => { const v = x % 100, f = tipo === 'italiani' ? ['fante', 'cavallo', 're'][v - 8] : ['jack', 'donna', 're'][v - 11]; return `${f || (v === 1 ? 'asso' : v)} di ${nomeSeme(x, tipo)}`; };
export const carta = (x, tipo, el = 'div', p = {}) => { const s = nomeSeme(x, tipo), e = h(el, { ...p, class: 'carta' + (ROSSI.includes(s) ? ' rossa' : '') + (p.class || '') }, R.nomeValore(x, tipo), segnoSeme(s)); if (TINTE[s]) e.style.color = TINTE[s]; return e; };
export async function carte(c) {
  const tipo = pref.semi, tutte = R.mazzo(tipo), giuste = R.pesca(tutte, Math.min(c.p.quante, tutte.length));
  const tm = await memorizza(c, h('div', { class: 'carte' + (pref.metodoCarte === 'tre' ? ' terne' : '') }, giuste.map(x => carta(x, tipo)))), date = Array(giuste.length).fill(null), ferma = cronometro(c); let qui = 0, seme = 0; c.fase('Rimetti le carte in ordine');
  await gesto(c.segnale, ok => {
    const posti = h('div', { class: 'carte' + (pref.metodoCarte === 'tre' ? ' terne' : ''), style: { flex: 1, 'align-content': 'start' } }), semi = h('div', { class: 'semi' }), valori = h('div', { class: 'valori' }), perSeme = tutte.length / 4;
    const mostra = () => {
      posti.replaceChildren(...date.map((x, i) => { const p = { type: 'button', onclick: () => { qui = i; date[i] = null; mostra(); }, 'aria-label': `Posto ${i + 1}` }; return x == null ? h('button', { ...p, class: 'carta vuota' + (i === qui ? ' qui' : '') }, String(i + 1)) : carta(x, tipo, 'button', { ...p, class: i === qui ? ' qui' : '' }); }));
      posti.children[qui]?.scrollIntoView({ block: 'nearest' });
      semi.replaceChildren(...R.SEMI[tipo].map((s, i) => { const b = h('button', { type: 'button', class: 'scelta', 'aria-pressed': String(i === seme), onclick: () => { seme = i; mostra(); } }, segnoSeme(s), s); return b; }));
      valori.replaceChildren(...Array.from({ length: perSeme }, (_, v) => { const x = seme * 100 + v + 1; return h('button', { type: 'button', disabled: date.includes(x), onclick: () => { date[qui] = x; const v2 = date.findIndex((d, i) => d == null && i > qui); qui = v2 >= 0 ? v2 : Math.max(0, date.indexOf(null)); mostra(); } }, R.nomeValore(x, tipo)); }));
    };
    c.el.replaceChildren(posti, h('div', { class: 'basso' }, semi, valori, bottone('Ho finito', ok, 'azione larga'))); mostra();
  });
  const tr = ferma(), esiti = R.confronta(giuste, date), nome = x => nomeCarta(x, tipo), sb = [], gi = [];
  giuste.forEach((x, i) => (esiti[i] === 'giusto' ? gi : sb).push(R.numeroCarta(x, tipo)));
  return chiudi(giuste, esiti, tm, tr, { ...gara(esiti, 52), sb, gi, dettagli: correzione(giuste.map((x, i) => { const k = R.numeroCarta(x, tipo); return [i + 1, nome(x), date[i] == null ? '' : nome(date[i]), esiti[i], `${k} ${pref.metodoCarte === 'tre' ? schedaCarta(k, RUOLI[i % 3][0]) : scheda(k)}`]; })) });
}

// ---- Tabelle ----
const dentro = (x, tipo) => x == null ? null : tipo === 'oggetti' ? oggetto(x, OGGETTI[x]) : tipo === 'numeri' ? x : null;
export async function tabelle(c) {
  const { lato, tipo } = c.p, giusta = R.tabella(c.p), colonne = { 'grid-template-columns': `repeat(${lato}, 1fr)`, '--lato': lato };
  const griglia = (celle, extra = () => '') => h('div', { class: 'tabella num', style: colonne }, celle.map((x, i) => h('div', { class: (x == null ? '' : tipo === 'posti' ? 'posti-si' : 'piena') + extra(i) }, dentro(x, tipo))));
  const tm = await memorizza(c, h('div', { style: { margin: 'auto 0', width: '100%' } }, griglia(giusta))), date = Array(lato * lato).fill(null), ferma = cronometro(c), quante = giusta.filter(x => x != null).length; let qui = -1; c.fase('Ricostruisci la tabella');
  await gesto(c.segnale, ok => {
    const t = h('div', { class: 'tabella num', style: colonne }), quanti = h('p', { class: 'tenue', style: { 'text-align': 'center' } });
    const riempi = v => { if (qui < 0) return; date[qui] = v; mostra(); };
    const celle = date.map((_, i) => h('button', { type: 'button', onclick: () => { if (tipo === 'posti') date[i] = date[i] ? null : 1; else { qui = i; nuovo = true; } mostra(); } })); let nuovo = true;
    const mostra = () => { celle.forEach((b, i) => { b.className = (date[i] == null ? '' : tipo === 'posti' ? 'posti-si' : 'piena') + (i === qui ? ' qui' : ''); b.replaceChildren(...[dentro(date[i], tipo)].filter(Boolean)); b.setAttribute('aria-label', `Riga ${Math.floor(i / lato) + 1}, colonna ${i % lato + 1}: ${date[i] == null ? 'vuota' : tipo === 'oggetti' ? OGGETTI[date[i]] : tipo === 'posti' ? 'piena' : date[i]}`); }); quanti.textContent = `${date.filter(x => x != null).length} celle su ${quante}` + (tipo !== 'posti' && qui < 0 ? '. Tocca una cella.' : ''); };
    t.append(...celle); let sotto = null;
    if (tipo === 'numeri') sotto = tastierino([...'0123456789'], { scrivi: d => { if (qui < 0) return; riempi(nuovo || (date[qui] || '').length >= 2 ? d : date[qui] + d); nuovo = false; }, cancella: () => { riempi(null); nuovo = true; }, fine: () => { qui = -1; mostra(); } });
    if (tipo === 'oggetti') { const usati = new Set(giusta.filter(Boolean)), altri = R.pesca(Object.keys(OGGETTI).filter(o => !usati.has(o)), Math.max(4, Math.round(usati.size * .5))); sotto = h('div', { class: 'oggetti' }, h('button', { type: 'button', 'aria-label': 'Svuota la cella', onclick: () => riempi(null) }, segno('backspace')), R.mescola([...usati, ...altri]).map(o => h('button', { type: 'button', onclick: () => riempi(o) }, oggetto(o, OGGETTI[o])))); }
    c.el.replaceChildren(h('div', { style: { margin: 'auto 0', width: '100%', display: 'grid', gap: '.5rem' } }, t, quanti), h('div', { class: 'basso' }, sotto, bottone('Ho finito', ok, 'azione larga'))); mostra();
  });
  const tr = ferma(), k = { giusto: 0, battitura: 0, posto: 0, mancante: 0, sbagliato: 0 }, valori = giusta.filter(x => x != null), sb = [], gi = [];
  giusta.forEach((g, i) => { const d = date[i]; if (g == null && d == null) return; const e = d === g ? 'giusto' : g == null ? (tipo !== 'posti' && valori.includes(d) ? 'posto' : 'sbagliato') : d == null ? 'mancante' : valori.includes(d) ? 'posto' : 'sbagliato'; k[e]++; if (tipo === 'numeri' && g != null) (e === 'giusto' ? gi : sb).push(g); });
  // chi riempie celle a caso non guadagna: ogni cella di troppo toglie un punto
  const troppe = giusta.filter((g, i) => g == null && date[i] != null).length, giusti = Math.max(0, k.giusto - troppe), male = i => date[i] !== giusta[i] ? ' male' : '';
  const nomi = i => date[i] !== giusta[i];
  return { resa: giusti / quante, punti: R.punteggioM(giusti, tm, tr), tm, tr, n: quante, err: k.posto + k.mancante + k.sbagliato, conti: k, sb, gi, dettagli: h('div', { style: { display: 'grid', gap: '1rem' } }, h('p', {}, 'La tabella giusta. In rosso le celle da rivedere.'), griglia(giusta, male), giusta.some((_, i) => nomi(i)) ? [h('p', {}, 'La tua'), griglia(date, male)] : null) };
}
