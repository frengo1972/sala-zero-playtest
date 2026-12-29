// Schedario da studiare: numeri da 0 a 9 e da 00 a 99, e carte, con o senza disegni, con le proposte o con le proprie immagini.
import { h, bottone, scelte, avviso, segno } from './ui.js';
import * as R from './regole.js';
import * as P from './progressi.js';
import { pref, metti } from './preferenze.js';
import { SUONI, inCifre, CHIAVI, proposta as propostaDi } from './fonetica.js';
import { CARTE, RUOLI, figura } from './figure.js';
import { carta, nomeCarta } from './memoria.js';

// Una immagine: disegno se c'è e se è voluto, poi la parola e, se serve, il ruolo.
const immagine = (k, r, grande) => { const p = r ? P.schedaCarta(k, r) : P.scheda(k); return h('span', { class: 'immagine' + (grande ? ' grande' : '') }, r && h('small', {}, RUOLI.find(x => x[0] === r)[1]), pref.figure && !P.notaDi(k, r) && figura(k, p), h('b', { style: { '--n': p.length } }, p), (grande || !pref.figure) && h('span', { class: 'tenue' }, P.immagineDi(k, r))); };
export const terna = (chiavi, grande) => h('div', { class: 'terna' }, chiavi.map((k, i) => immagine(k, RUOLI[i][0], grande)));
export const fila = chiavi => h('div', { class: 'terna' }, chiavi.map(k => immagine(k)));

// ---- Cambiare una scheda ----
function cambia(k, r, fatto) {
  const nome = r ? RUOLI.find(x => x[0] === r)[1].toLowerCase() : '', proposta = r ? CARTE[k][r] : propostaDi(k), testo = { type: 'text', autocapitalize: 'off', autocorrect: 'off', autocomplete: 'off' };
  const p = h('input', { ...testo, id: 'sp', value: r ? P.schedaCarta(k, r) : P.scheda(k), spellcheck: 'false', maxlength: '30' }), i = h('input', { ...testo, id: 'si', value: P.notaDi(k, r), maxlength: '120', placeholder: P.immagineDi(k, r) }), n = h('p', { class: 'tenue', 'aria-live': 'polite' });
  const vedi = () => { const v = inCifre(p.value); n.textContent = v === k ? 'I suoni tornano.' : `${p.value.trim() ? `Vale ${v || 'niente'}. ` : ''}Per ${k} i suoni sono ${[...k].map(d => SUONI[d][1]).join(' e poi ')}. Puoi tenere lo stesso la tua parola.`; salva.disabled = !p.value.trim(); };
  const d = h('dialog', { class: 'm scheda-aperta', 'aria-label': `Scheda ${k}` }), chiudi = () => { d.close(); d.remove(); };
  const salva = bottone('Salva', () => { P.mettiScheda(k + (r || ''), p.value.trim().toLowerCase(), i.value.trim()); chiudi(); fatto(); avviso('Scheda salvata.'); });
  d.append(h('div', { class: 'preparazione' }, h('div', { class: 'testata' }, h('button', { type: 'button', class: 'icona', 'aria-label': 'Chiudi', onclick: chiudi }, segno('x')), h('h2', {}, `${k}${nome ? ', ' + nome : ''}`)), h('div', { class: 'centrato' }, immagine(k, r, true)),
    h('div', { class: 'campo' }, h('label', { for: 'sp' }, 'La tua parola'), p, n), h('div', { class: 'campo' }, h('label', { for: 'si' }, 'La tua immagine, descritta in breve'), i),
    h('div', { class: 'fila' }, salva, P.miaScheda(k, r) && bottone(`Torna a «${proposta}»`, () => { P.togliScheda(k + (r || '')); chiudi(); fatto(); avviso('Rimessa la proposta.'); }, 'piatta'))));
  p.addEventListener('input', vedi); d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !salva.disabled) { e.preventDefault(); salva.click(); } }); d.addEventListener('close', () => d.remove());
  vedi(); document.body.append(d); d.showModal(); d.scrollTop = 0; d.querySelector('button').focus({ preventScroll: true });
}

// ---- Pagina dello schedario ----
const METODI = [['una', 'Una per carta'], ['tre', 'Soggetto, azione, oggetto']], MAZZI = [['francesi', 'Francesi, 52'], ['italiani', 'Italiane, 40']];
export const cifreSemi = () => R.SEMI[pref.semi].map((n, i) => `${n} ${i + 1}`).join(', ') + `. ${pref.semi === 'italiani' ? 'Fante 5, cavallo 6, re 7' : 'J 5, Q 6, K 7'}: nelle figure viene prima questa cifra, poi quella del seme.`;
export function sceltaMetodo(dopo) { return scelte('Metodo per le carte', METODI, pref.metodoCarte, v => { metti('metodoCarte', v); dopo(); }); }
export function schedario(cosa, mostra, vai) {
  const carte = cosa === 'carte', corpo = h('div', { class: 'preparazione m' });
  const rifai = () => {
    const y = scrollY, tre = pref.metodoCarte === 'tre', mie = P.mieSchede(carte && tre);
    corpo.replaceChildren(...[
      scelte('Che cosa studi', [['numeri', 'Numeri'], ['carte', 'Carte']], carte ? 'carte' : 'numeri', v => vai('#/schedario/' + v)),
      carte && [scelte('Mazzo', MAZZI, pref.semi, v => { metti('semi', v); rifai(); }), sceltaMetodo(rifai)],
      scelte('Disegni', [[true, 'Con i disegni'], [false, 'Solo parole']], pref.figure, v => { metti('figure', v); rifai(); }),
      h('p', {}, carte ? (tre ? 'Tre carte di seguito formano una scena: chi agisce, che cosa fa, con che cosa.' : 'Ogni carta è un numero dello schedario, e ne usa la stessa immagine.') : 'Ogni numero diventa una parola con i suoi suoni, e la parola diventa un’immagine.'),
      carte && h('p', { class: 'tenue' }, `Prima cifra dal seme: ${cifreSemi()}`),
      bottone('Studia le schede', () => vai('#/studia/' + (carte ? 'carte' : 'numeri')), 'azione larga'),
      h('p', { class: 'tenue' }, 'Le immagini sono proposte. Tocca una scheda per mettere la tua.'),
      mie.length > 0 && bottone(`Rimetti tutte le proposte (${mie.length})`, () => { if (!confirm(`Togliere le tue ${mie.length} schede ${carte && tre ? 'delle carte' : 'dei numeri'} e rimettere le proposte? Le prove, i livelli e i record restano.`)) return; mie.forEach(P.togliScheda); rifai(); avviso('Rimesse le proposte.'); }, 'piatta'),
      ...(carte ? R.SEMI[pref.semi].map((s, i) => h('section', { class: 'seme' }, h('h2', {}, s[0].toUpperCase() + s.slice(1)), h('div', { class: tre ? 'righe-carte' : 'schede con decine' + (pref.semi === 'italiani' ? '' : ' tredici') }, R.mazzo(pref.semi).filter(x => Math.floor(x / 100) === i).map(x => { const k = R.numeroCarta(x, pref.semi);
        return tre ? h('div', { class: 'riga-carta' }, h('span', { class: 'chi' }, carta(x, pref.semi), h('b', { class: 'num' }, k)), RUOLI.map(([r]) => h('button', { type: 'button', onclick: () => cambia(k, r, rifai) }, immagine(k, r))))
          : h('button', { type: 'button', onclick: () => cambia(k, null, rifai) }, h('span', { class: 'chi' }, carta(x, pref.semi), h('b', { class: 'num' }, k)), immagine(k)); }))))
        : [h('div', { class: 'schede con decine' }, CHIAVI.map(k => h('button', { type: 'button', onclick: () => cambia(k, null, rifai) }, h('b', { class: 'num' }, k), immagine(k))))])].flat().filter(Boolean)); scrollTo(0, y);
  };
  rifai(); mostra(h('h1', {}, 'Schedario'), corpo);
}

// ---- Studio a schede: si guarda, si pensa, si scopre. Quelle da rivedere tornano poco dopo ----
const st = { gruppo: 10, mescola: false, verso: 'avanti' };
export function studia(cosa, mostra, testata, gioca) {
  const carte = cosa === 'carte', tre = carte && pref.metodoCarte === 'tre', corpo = h('div', { class: 'preparazione m' });
  const gruppi = carte ? [...R.SEMI[pref.semi].map((s, i) => [i, s[0].toUpperCase() + s.slice(1)]), [-1, 'Tutte']] : [[10, '0-9'], ...Array.from({ length: 10 }, (_, i) => [i, `${i}0-${i}9`]), [-1, 'Tutti']]; if (!gruppi.some(g => g[0] === st.gruppo)) st.gruppo = 0;
  const elenco = () => { const v = carte ? R.mazzo(pref.semi).filter(x => st.gruppo < 0 || Math.floor(x / 100) === st.gruppo) : CHIAVI.filter(k => st.gruppo < 0 || (k.length === 1 ? 10 : +k[0]) === st.gruppo); return st.mescola ? R.mescola(v) : v; };
  const prepara = () => corpo.replaceChildren(scelte('Gruppo', gruppi, st.gruppo, v => { st.gruppo = v; }), scelte('Ordine', [[false, 'In ordine'], [true, 'Mescolate']], st.mescola, v => { st.mescola = v; }), scelte('Vedi prima', [['avanti', carte ? 'La carta' : 'Il numero'], ['indietro', 'L’immagine']], st.verso, v => { st.verso = v; }), scelte('Disegni', [[true, 'Con i disegni'], [false, 'Solo parole']], pref.figure, v => metti('figure', v)), carte ? sceltaMetodo(() => studia(cosa, mostra, testata, gioca)) : '', bottone('Comincia', giro, 'azione larga'));
  const giro = () => {
    const coda = elenco(), n = coda.length, riviste = new Set(); let sapute = 0;
    const passo = (fuoco) => {
      if (!coda.length) { corpo.replaceChildren(h('h2', { tabindex: '-1' }, 'Gruppo completato'), h('p', {}, riviste.size ? `${n - riviste.size} schede su ${n} al primo colpo.` : `Tutte le ${n} schede al primo colpo.`), h('div', { class: 'fila' }, bottone('Mettiti alla prova', () => gioca('metodo', 1, { passo: carte ? 'carte' : 'schede' })), bottone('Ripeti', giro, 'piatta'), bottone('Cambia gruppo', prepara, 'piatta'))); corpo.querySelector('h2').focus({ preventScroll: true }); return; }
      const x = coda[0], k = carte ? R.numeroCarta(x, pref.semi) : x, davanti = carte ? h('div', { class: 'chi grande' }, carta(x, pref.semi), h('span', { class: 'tenue' }, nomeCarta(x, pref.semi))) : h('div', { class: 'lampo num' }, k);
      const dietro = tre ? h('div', { class: 'terna' }, RUOLI.map(([r]) => immagine(k, r, true))) : immagine(k, null, true), avanti = st.verso === 'avanti', retro = h('div', { class: 'retro' });
      const suoni = h('p', { class: 'tenue' }, `${k}: ${[...k].map(d => SUONI[d][1]).join('  +  ')}`), sotto = h('div', { class: 'fila sotto' });
      const scopri = () => { retro.replaceChildren(avanti ? dietro : davanti, suoni); sotto.replaceChildren(bottone('Da rivedere', () => { riviste.add(x); coda.shift(); coda.splice(Math.min(4, coda.length), 0, x); passo(true); }, 'piatta'), bottone('La so', () => { sapute++; coda.shift(); passo(true); })); sotto.lastChild.focus({ preventScroll: true }); };
      sotto.append(bottone('Scopri', scopri, 'azione larga'));
      corpo.replaceChildren(h('p', { class: 'tenue num' }, `${sapute} su ${n}`), h('div', { class: 'carta-studio' }, h('div', { class: 'retro' }, avanti ? davanti : dietro), retro), sotto); if (fuoco) sotto.firstChild.focus({ preventScroll: true });
    };
    passo();
  };
  prepara(); mostra(testata(carte ? 'Studia le carte' : 'Studia i numeri', '#/schedario/' + (carte ? 'carte' : 'numeri')), corpo);
}
