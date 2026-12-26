// Mattoni dell'interfaccia: elementi, segni, tastierini, attese che si possono interrompere.
import { DISEGNI, SEGNI } from './disegni.js';
export function h(nome, prop = {}, ...figli) {
  const e = document.createElement(nome);
  for (const [k, v] of Object.entries(prop || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'style') for (const [p, x] of Object.entries(v)) e.style.setProperty(p, x);
    else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...figli.flat(9).filter(f => f != null && f !== false)); return e;
}
const disegna = (d, classe, nome) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 256 256'); if (classe) s.setAttribute('class', classe); if (nome) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', nome); } else s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; };
export const segno = (n, nome) => disegna(SEGNI[n], 'segno', nome);
export const oggetto = (n, nome) => disegna(DISEGNI[n], '', nome);
export const bottone = (t, f, c = 'azione', p = {}) => h('button', { type: 'button', class: c, onclick: f, ...p }, t);
export function scelte(titolo, voci, valore, cambia) { // voci: [[valore, nome]]
  const b = voci.map(([v, n]) => h('button', { type: 'button', class: 'scelta', 'aria-pressed': String(v === valore), onclick: () => { b.forEach((x, i) => x.setAttribute('aria-pressed', String(voci[i][0] === v))); cambia(v); } }, n));
  return h('fieldset', { class: 'scelte' }, h('legend', {}, titolo), h('div', { class: 'fila' }, b));
}
let t = 0;
export function avviso(testo, ms = 3200) { const e = document.getElementById('avviso'); e.textContent = testo; clearTimeout(t); t = setTimeout(() => { e.textContent = ''; }, ms); }
export const durata = s => s < 60 ? `${s < 10 ? (Math.round(s * 10) / 10).toLocaleString('it-IT') : Math.round(s)} s` : `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')} min`;
export const numero = n => (+n).toLocaleString('it-IT');
export const giorno = (x, anno) => new Date(x).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', ...(anno && { year: 'numeric' }) });

export class Interrotta extends Error {}
// Attesa legata ai fotogrammi: la durata di ciò che appare è quella voluta, a meno di un fotogramma.
export const attendi = (ms, segnale) => new Promise((ok, no) => {
  const t0 = performance.now(), giro = () => { if (segnale.aborted) return no(new Interrotta()); performance.now() - t0 >= ms - 5 ? ok() : requestAnimationFrame(giro); };
  requestAnimationFrame(giro);
});
// Promessa di un gesto: f riceve la funzione con cui rispondere.
export const gesto = (segnale, f) => new Promise((ok, no) => { if (segnale.aborted) return no(new Interrotta()); segnale.addEventListener('abort', () => no(new Interrotta()), { once: true }); f(ok); });
// Tastierino: anche i tasti veri funzionano, finché l'elemento è nella pagina.
export function tastierino(simboli, { scrivi, cancella, fine, nomeFine = 'Conferma' }) {
  const cifre = simboli.length === 10 && simboli.includes('0'), el = h('div', { class: 'tasti' + (cifre ? '' : ' lettere') });
  const tasto = s => h('button', { type: 'button', onclick: () => scrivi(s) }, s), via = h('button', { type: 'button', 'aria-label': 'Cancella', onclick: cancella }, segno('backspace')), si = h('button', { type: 'button', 'aria-label': nomeFine, onclick: fine }, segno('check'));
  if (cifre) el.append(...'123456789'.split('').map(tasto), via, tasto('0'), si); else el.append(...simboli.map(tasto), via, si);
  const tasti = e => { if (!el.isConnected) return removeEventListener('keydown', tasti); if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toUpperCase(); if (simboli.includes(k)) scrivi(k); else if (e.key === 'Backspace') cancella(); else if (e.key === 'Enter') { e.preventDefault(); fine(); } else return; };
  addEventListener('keydown', tasti); return el;
}
