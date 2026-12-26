// Scuola del metodo: quattro esercizi sulla conversione fonetica e lo schedario personale.
import { h, bottone, gesto, attendi, tastierino, avviso, durata } from './ui.js';
import * as R from './regole.js';
import { TESSERE, inCifre, SUONI } from './fonetica.js';
import { FASCE } from './parole.js';
import { deboli, scheda } from './progressi.js';

export const PASSI = { suoni: ['Suoni e cifre', 'Vedi un suono, tocca la cifra.'], cifre: ['Da parola a numero', 'Vedi una parola, scrivi le sue cifre.'], trova: ['Da numero a parola', 'Vedi un numero, trova una parola con quei suoni.'], schede: ['Schedario a memoria', 'Vedi un numero, scegli la tua parola. Tornano più spesso quelle che sbagli.'] };
const due = n => String(n).padStart(2, '0');
// Metà delle domande dai punti deboli, il resto a caso.
const numeri = n => { const d = deboli().map(x => x.k).slice(0, Math.ceil(n / 2)), altri = R.mescola(Array.from({ length: 100 }, (_, i) => due(i)).filter(k => !d.includes(k))); return R.mescola([...d, ...altri.slice(0, n - d.length)]); };

export async function metodo(c) {
  const passo = c.p.passo, n = { suoni: 20, cifre: 12, trova: 8, schede: 16 }[passo], t0 = performance.now(), righe = [], sb = [], gi = []; let bene = 0, attese = 0;
  const lista = passo === 'suoni' ? Array.from({ length: n }, () => R.pesca(TESSERE, 1)[0]) : passo === 'cifre' ? R.pesca([...FASCE.concrete, ...FASCE.concreteLunghe].filter(w => { const k = inCifre(w); return k && k.length >= 1 && k.length <= 4; }), n) : numeri(n);
  c.fase(PASSI[passo][0]);
  for (let k = 0; k < n; k++) {
    c.avanti(k / n); const x = lista[k]; let ok, giusta, data;
    if (passo === 'suoni') { giusta = String(x[1]); data = await gesto(c.segnale, r => c.el.replaceChildren(h('div', { class: 'centro' }, h('div', { class: 'lampo' }, x[0])), h('div', { class: 'basso' }, tastierino([...'0123456789'], { scrivi: r, cancella() {}, fine() {} })))); ok = data === giusta; }
    if (passo === 'cifre') { giusta = inCifre(x); data = await gesto(c.segnale, r => { let s = ''; const q = h('div', { class: 'scritto num' }), m = () => { q.textContent = s; }; c.el.replaceChildren(h('div', { class: 'centro' }, h('div', { class: 'lampo', style: { '--n': x.length } }, x), q), h('div', { class: 'basso' }, tastierino([...'0123456789'], { scrivi: d => { if (s.length < 6) { s += d; m(); } }, cancella: () => { s = s.slice(0, -1); m(); }, fine: () => r(s) }))); }); ok = data === giusta; }
    if (passo === 'trova') { giusta = scheda(x); data = await gesto(c.segnale, r => { const i = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', 'aria-label': `Una parola per ${x}` }), via = () => { const v = i.value.trim(); if (!v) return r(''); if (inCifre(v) === x) r(v); else { avviso(inCifre(v) == null ? 'Usa solo lettere italiane.' : `${v} vale ${inCifre(v) || 'niente'}, non ${x}.`); i.select(); } }; i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); via(); } }); c.el.replaceChildren(h('div', { class: 'centro' }, h('div', { class: 'lampo num' }, x), h('p', { class: 'tenue' }, [...x].map(d => SUONI[d][1]).join('  +  '))), h('div', { class: 'basso' }, i, h('div', { class: 'fila' }, bottone('Controlla', via), bottone('Non la trovo', () => r(''), 'piatta')))); i.focus(); }); ok = !!data; }
    if (passo === 'schede') { giusta = scheda(x); const alt = R.pesca(Array.from({ length: 100 }, (_, i) => due(i)).filter(j => j !== x && (j[0] === x[0] || j[1] === x[1])), 3).map(scheda); data = await gesto(c.segnale, r => c.el.replaceChildren(h('div', { class: 'centro' }, h('div', { class: 'lampo num' }, x)), h('div', { class: 'basso' }, R.mescola([giusta, ...alt]).map(w => bottone(w, () => r(w), 'opzione'))))); ok = data === giusta; }
    if (ok) bene++; if (passo === 'schede' || passo === 'trova') (ok ? gi : sb).push(x);
    righe.push([Array.isArray(x) ? x[0] : x, giusta, data, ok]);
    if (!ok) { c.fase('Era questo'); c.el.replaceChildren(h('div', { class: 'centro' }, h('div', { class: 'lampo', style: { '--n': 10 } }, righe.at(-1)[0]), h('h2', {}, giusta))); const a = performance.now(); await attendi(1300, c.segnale); attese += performance.now() - a; c.fase(PASSI[passo][0]); }
  }
  const s = (performance.now() - t0 - attese) / 1000;
  return { resa: bene / n, punti: Math.round(bene / s * 600) / 10, tm: 0, tr: s, n, err: n - bene, sb, gi, gr: passo, d: PASSI[passo][0], misure: [['Giuste', `${bene} su ${n}`], ['Tempo', durata(s)], ['Per risposta', durata(s / n)]], dettagli: h('ol', { class: 'correzione' }, righe.filter(r => !r[3]).map(([x, g, d]) => h('li', {}, h('i', {}), h('span', {}, h('b', {}, `${x}: ${g} `), d ? h('s', {}, d) : null)))) };
}
