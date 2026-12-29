// Regole pure: generazione delle prove, livelli, errori e punteggi. Nessun accesso alla pagina, così si provano con Node.
import { FASCE, DOMINI, OGGETTI, BREVI } from './parole.js';
import { pulisci } from './fonetica.js';

export const caso = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export function mescola(v) { const r = [...v]; for (let i = r.length - 1; i > 0; i--) { const j = caso(0, i); [r[i], r[j]] = [r[j], r[i]]; } return r; }
export const pesca = (v, n) => mescola(v).slice(0, n);
const stringi = (x, a, b) => Math.min(b, Math.max(a, x));

export const ESERCIZI = {
  campo: { area: 'lv', nome: 'Campo visivo', segno: 'arrows-out-line-horizontal', max: 36, cosa: 'Fissa il punto al centro e cogli che cosa appare ai lati.', unita: '% di larghezza' },
  fissita: { area: 'lv', nome: 'Punti di fissità', segno: 'path', max: 36, cosa: 'Leggi una riga con 4, 3, 2 e 1 sguardi.', unita: 'parole al minuto, comprese' },
  lampo: { area: 'lv', nome: 'Numeri lampo', segno: 'lightning', max: 30, cosa: 'Leggi un numero che appare per un istante.', unita: 'punti' },
  schulte: { area: 'lv', nome: 'Tabella di Schulte', segno: 'grid-nine', max: 24, cosa: 'Tocca i numeri in ordine, con lo sguardo al centro.', unita: 'numeri al minuto' },
  parolampo: { area: 'lv', nome: 'Parole lampo', segno: 'eye', max: 40, cosa: 'Leggi da una a quattro parole che appaiono per un istante.', unita: 'punti' },
  cerca: { area: 'lv', nome: 'Parole nascoste', segno: 'lente', max: 16, cosa: 'Trova le parole in una tabella di lettere.', unita: 'punti' },
  trova: { area: 'lv', nome: 'Numeri nascosti', segno: 'number-circle-seven', max: 24, cosa: 'Trova il numero giusto tra coppie o triplette di cifre.', unita: 'punti' },
  rombo: { area: 'lv', nome: 'Righe a rombo', segno: 'rombo', max: 24, cosa: 'Fissa il centro: le righe si allargano e si stringono.', unita: 'parole al minuto, comprese' },
  lettura: { area: 'lv', nome: 'Lettura con verifica', segno: 'book-open-text', max: 24, cosa: 'Leggi un brano al tuo passo e rispondi alle domande.', unita: 'parole al minuto, comprese' },
  parole: { area: 'm', nome: 'Parole', segno: 'text-aa', max: 28, cosa: 'Sequenze di parole, da concrete e corte ad astratte e lunghe.', unita: 'elementi al minuto' },
  domini: { area: 'm', nome: 'Domini', segno: 'globe-hemisphere-west', max: 27, cosa: 'Città, alberi, animali e altri elenchi da ripetere in ordine.', unita: 'elementi al minuto' },
  numeri: { area: 'm', nome: 'Numeri', segno: 'hash', max: 32, cosa: 'Da 6 a 200 cifre, poi contro il tempo.', unita: 'cifre al minuto' },
  carte: { area: 'm', nome: 'Carte', segno: 'cards', max: 22, cosa: 'Da 5 carte al mazzo intero, poi contro il tempo.', unita: 'carte al minuto' },
  tabelle: { area: 'm', nome: 'Tabelle', segno: 'grid-four', max: 36, cosa: 'Celle piene e vuote, poi numeri e oggetti, fino a 10×10.', unita: 'celle al minuto' },
  metodo: { area: 'm', nome: 'Scuola del metodo', segno: 'graduation-cap', max: 20, cosa: 'Suoni, cifre, schedario dei numeri e carte.', unita: 'risposte giuste al minuto' },
};

// ---- Livelli ----
export const NOMI_FASCE = ['Concrete e corte', 'Concrete e lunghe', 'Miste', 'Astratte e corte', 'Astratte e lunghe'];
const CONTI = [5, 10, 20, 40];
// Livelli in cima, aggiunti dopo i primi: quelli di prima non cambiano, così i progressi salvati restano validi.
const PAROLE_ALTE = [[2, 60], [4, 60], [2, 80], [4, 80], [2, 100, 600], [4, 80, 480], [2, 120, 600], [4, 80, 300]]; // fascia, quante, secondi
// parole lampo: quante insieme, lunghezze da brevi a lunghe, i due tempi di partenza in millisecondi
const LAMPO_PAROLE = [
  [1, [[3, 4], [5, 5], [6, 6], [7, 7], [8, 8], [9, 10], [11, 12], [13, 20]], [150, 80]],
  [2, [[3, 4], [5, 6], [7, 8], [9, 10], [11, 20]], [200, 100]],
  [3, [[3, 4], [5, 6], [7, 8], [9, 20]], [250, 120]],
  [4, [[3, 4], [5, 6], [7, 9]], [300, 150]],
].flatMap(([quante, lunghe, tempi]) => lunghe.flatMap((lettere, g) => tempi.map(ms => ({ quante, lettere, ms: Math.round(ms * .92 ** g), prove: 8 }))));
const TABELLE_LETTERE = [[6, 3, 0, 1], [6, 4, 0, 1], [7, 4, 0, 2], [7, 4, 1, 2], [7, 5, 1, 2], [8, 5, 1, 2], [8, 5, 2, 4], [8, 6, 2, 4], [9, 6, 2, 4], [9, 7, 2, 4], [9, 7, 3, 8], [10, 7, 3, 8], [10, 8, 3, 8], [10, 8, 4, 8], [10, 9, 4, 8], [10, 10, 4, 8]]; // lato, parole, parole in più, direzioni
const NUMERI_ALTI = [[100, 180], [100, 150], [100, 120], [120, 120], [140, 120], [160, 120], [180, 120], [200, 120]]; // cifre, secondi
const CARTE_ALTE = [240, 180, 150, 120, 90, 60], DOMINI_ALTI = [[50, 2], [60, 2], [70, 2], [80, 3], [90, 3], [100, 3], [100, 3, 900], [100, 3, 600]]; // quanti, elenchi, secondi
const TABELLE_ALTE = { posti: [[50], [50, 120], [50, 90], [50, 60]], numeri: [[45], [60], [80], [100]], oggetti: [[45], [60], [80], [100]] };
export const TIPI_TABELLA = { posti: 'Solo celle piene o vuote', numeri: 'Numeri', oggetti: 'Oggetti' };
export function parametri(es, liv) {
  const e = ESERCIZI[es], l = stringi(liv, 1, e.max), i = l - 1;
  switch (es) {
    // ogni tre livelli la distanza cresce; a parità di distanza cambia il contenuto
    case 'campo': if (i >= 24) return { distanza: 93, tipo: ['cifre', 'lettere', 'parole'][i % 3], quanti: 3, ms: [130, 110, 95, 80][Math.floor(i / 3) - 8], prove: 10 }; else { const g = Math.floor(i / 3); return { distanza: 30 + g * 9, tipo: ['cifre', 'lettere', 'parole'][i % 3], ms: Math.round(300 - g * 22), prove: 10 }; }
    case 'fissita': { if (i >= 24) return { punti: 1, parole: 455 + (i - 23) * 20, colonna: 24 + i - 23 }; const punti = 4 - Math.floor(i / 6), k = i % 6; return { punti, parole: [170, 210, 250, 280][4 - punti] + k * [20, 25, 30, 35][4 - punti], colonna: punti === 1 ? 14 + k * 2 : 0 }; }
    // un livello accorcia il tempo, il successivo aggiunge una cifra
    case 'lampo': { const passi = [1000, 600]; const cifre = 3 + Math.floor(i / 2); return { cifre, ms: Math.max(100, Math.round(passi[i % 2] * Math.pow(0.93, Math.floor(i / 2)))), prove: 8 }; }
    // in cima: la tabella 8×8, poi i due estremi alternati (1, 25, 2, 24...), poi i numeri che cambiano posto a ogni tocco
    case 'schulte': if (i >= 12) return { lato: 5 + i % 4, verso: 1, alterna: i < 16 || i >= 20, mescola: i >= 16, buono: i < 16 ? 2.2 : i < 20 ? 2.5 : 3 }; if (i >= 10) return { lato: 8, verso: i === 10 ? 1 : -1, buono: 1.8 }; return { lato: 3 + (i % 5), verso: i < 5 ? 1 : -1 };
    case 'parolampo': return { ...LAMPO_PAROLE[i] };
    // prima solo in orizzontale, poi anche in verticale, in diagonale e al contrario
    case 'cerca': { const [lato, quante, inganni, versi] = TABELLE_LETTERE[i]; return { lato, quante, inganni, versi }; }
    // un livello con le coppie, il successivo con le triplette
    case 'trova': { const g = Math.floor(i / 2), [colonne, righe] = [[4, 4], [4, 5], [5, 5], [5, 6], [6, 6], [6, 7], [6, 8], [7, 8], [6, 7], [6, 8], [7, 8], [7, 10]][g]; return { cifre: 2 + i % 2, colonne, righe, simili: g >= 3, mescola: g >= 8, prove: 10 }; }
    case 'rombo': { const g = Math.floor(i / 4); return { punti: 1, stretta: 9, colonna: 18 + g * 4, giro: g < 2 ? 7 : 9, parole: 170 + g * 35 + (i % 4) * 25 }; }
    case 'parole': if (i >= 20) { const [fascia, quante, limite] = PAROLE_ALTE[i - 20]; return { fascia, quante, limite }; } return { fascia: Math.floor(i / 4), quante: CONTI[i % 4] };
    case 'domini': if (i >= 19) { const [quante, elenchi, limite] = DOMINI_ALTI[i - 19]; return { quante, elenchi, limite }; } return { quante: Math.min(40, 5 + i * 2) };
    case 'numeri': if (i >= 24) return { cifre: NUMERI_ALTI[i - 24][0], limite: NUMERI_ALTI[i - 24][1], gruppo: 2 }; return { cifre: i < 8 ? 6 + i * 2 : Math.min(100, 20 + (i - 7) * 5), gruppo: 2 };
    case 'carte': if (i >= 16) return { quante: 52, limite: CARTE_ALTE[i - 16] }; return { quante: i < 15 ? 5 + i * 3 : 52 };
    case 'tabelle': { const lato = 3 + Math.floor(i / 3), tipo = ['posti', 'numeri', 'oggetti'][i % 3]; if (i >= 24) { const [piene, limite] = TABELLE_ALTE[tipo][lato - 11]; return { lato: 10, tipo, piene, limite }; } const piene = tipo === 'posti' ? Math.round(lato * lato * 0.42) : Math.round(lato * lato * (lato < 5 ? 0.4 : 0.3)); return { lato, tipo, piene }; }
    // la velocità è un traguardo: si legge comunque al proprio passo
    case 'lettura': return { ritmo: 120 + i * 20 };
    // cinque passi, e per ognuno quattro ritmi di risposta sempre più rapidi
    case 'metodo': { const passo = ORDINE_PASSI[Math.floor(i / 4)]; return { passo, secondi: RITMI_PASSI[passo][i % 4] }; }
    default: return {};
  }
}
export const ORDINE_PASSI = ['suoni', 'cifre', 'trova', 'schede', 'carte'];
const RITMI_PASSI = { suoni: [6, 4, 3, 2], cifre: [15, 10, 7, 5], trova: [30, 20, 14, 10], schede: [9, 6, 4, 3], carte: [10, 7, 5, 3.5] };
const tempo = s => s >= 120 && s % 60 === 0 ? `${s / 60} minuti` : `${s} secondi`, entro = p => p.limite ? `, da memorizzare in ${tempo(p.limite)}` : '';
export function descrivi(es, p) {
  switch (es) {
    case 'campo': return `${p.quanti === 3 && p.tipo !== 'parole' ? { cifre: 'Tre cifre', lettere: 'Tre lettere' }[p.tipo] : { cifre: 'Cifre', lettere: 'Lettere', parole: 'Parole' }[p.tipo]} al ${p.distanza}% della larghezza, per ${p.ms} ms`;
    case 'fissita': return `${p.punti} ${p.punti === 1 ? 'punto' : 'punti'} per riga, ${p.parole} parole al minuto`;
    case 'lampo': return `${p.cifre} cifre per ${p.ms < 1000 ? p.ms + ' ms' : '1 secondo'}`;
    case 'schulte': return `${p.lato}×${p.lato}, ${p.alterna ? 'un numero dal basso e uno dall’alto: 1, ' + p.lato ** 2 + ', 2, ' + (p.lato ** 2 - 1) : p.verso > 0 ? 'dal più piccolo al più grande' : 'dal più grande al più piccolo'}${p.mescola ? '. I numeri cambiano posto a ogni tocco' : ''}`;
    case 'parolampo': return `${['Una parola', 'Due parole', 'Tre parole', 'Quattro parole'][p.quante - 1]} ${p.lettere[1] > 13 ? `di ${p.lettere[0]} lettere e più` : p.lettere[0] === p.lettere[1] ? `di ${p.lettere[0]} lettere` : p.lettere[1] - p.lettere[0] > 1 ? `da ${p.lettere[0]} a ${p.lettere[1]} lettere` : `di ${p.lettere.join(' o ')} lettere`}, per ${p.ms} ms`;
    case 'cerca': return `${p.quante} parole in una tabella ${p.lato}×${p.lato}, ${{ 1: 'in orizzontale', 2: 'in orizzontale e in verticale', 4: 'anche in diagonale', 8: 'in ogni direzione, anche al contrario' }[p.versi]}${p.inganni ? `. ${p.inganni === 1 ? 'Una parola' : p.inganni + ' parole'} in più per confonderti` : ''}`;
    case 'trova': return `${p.cifre === 2 ? 'Coppie' : 'Triplette'} di cifre, ${p.colonne * p.righe} caselle${p.simili ? ', con numeri che si somigliano' : ''}${p.mescola ? '. I numeri cambiano posto a ogni tocco' : ''}`;
    case 'rombo': return `Righe fino a ${p.colonna} lettere, ${p.parole} parole al minuto`;
    case 'parole': return `${p.quante} parole${entro(p)}. ${NOMI_FASCE[p.fascia]}`;
    case 'domini': return `${p.quante} elementi${p.elenchi ? ` da ${p.elenchi} elenchi mescolati` : ''}${entro(p)}${p.dominio && !p.elenchi ? '. ' + p.dominio : ''}`;
    case 'numeri': return `${p.cifre} cifre a gruppi di ${p.gruppo}${entro(p)}`;
    case 'carte': return `${p.quante} carte${entro(p)}`;
    case 'tabelle': return `${p.lato}×${p.lato}, ${p.piene} celle piene${entro(p)}. ${TIPI_TABELLA[p.tipo]}`;
    case 'lettura': return `Almeno ${p.ritmo} parole al minuto, con tre risposte giuste su quattro`;
    case 'metodo': return `${{ suoni: 'Suoni e cifre', cifre: 'Da parola a numero', trova: 'Da numero a parola', schede: 'Schedario a memoria', carte: 'Carte a memoria' }[p.passo]}, entro ${p.secondi.toLocaleString('it-IT')} secondi a risposta`;
    default: return '';
  }
}

// ---- Generazione ----
export function paroleDi(fascia, n) {
  const F = FASCE, gruppi = [[F.concrete], [F.concreteLunghe], [F.concrete, F.concreteLunghe, F.astratte], [F.astratte], [F.astratteLunghe]][fascia];
  return pesca(gruppi.flatMap(g => pesca(g, Math.ceil(n / gruppi.length))), n);
}
// Più elenchi si mescolano tra loro; una parola che sta in due elenchi, come «rame», compare una volta sola.
export const elementiDi = (elenchi, n) => pesca([...new Set([].concat(elenchi).flatMap(d => DOMINI[d]))], n);
// Ordine della tabella di Schulte.
export const ordineSchulte = (n, { verso, alterna }) => Array.from({ length: n }, (_, i) => alterna ? (i % 2 ? n - (i - 1) / 2 : 1 + i / 2) : verso > 0 ? i + 1 : n - i);
export const cifreCasuali = n => Array.from({ length: n }, () => caso(0, 9)).join('');
export const gruppi = (s, n) => s.match(new RegExp(`.{1,${n}}`, 'g')) || [];
export const SEMI = { francesi: ['cuori', 'quadri', 'fiori', 'picche'], italiani: ['coppe', 'denari', 'bastoni', 'spade'] };
export function mazzo(tipo) { const n = tipo === 'italiani' ? 10 : 13; return SEMI[tipo].flatMap((_, s) => Array.from({ length: n }, (_, v) => s * 100 + v + 1)); }
// Il mazzo italiano ha 40 carte: anche il tempo massimo si accorcia in proporzione.
export const perMazzo = (p, tipo) => { const n = tipo === 'italiani' ? 40 : 52; return p.quante <= n ? p : { ...p, quante: n, ...(p.limite && { limite: Math.round(p.limite * n / p.quante) }) }; };
export const nomeValore = (c, tipo) => { const v = c % 100; return tipo === 'italiani' ? (v < 8 ? String(v) : ['F', 'C', 'R'][v - 8]) : v === 1 ? 'A' : v < 11 ? String(v) : ['J', 'Q', 'K'][v - 11]; };
// Ogni carta ha un numero dello schedario: seme 1-4 come prima cifra, valore come seconda (il 10 vale 0). Figure in 5, 6, 7.
export const numeroCarta = (c, tipo) => { const s = Math.floor(c / 100) + 1, v = c % 100, prima = tipo === 'italiani' ? 8 : 11; return v >= prima ? `${5 + v - prima}${s}` : `${s}${v % 10}`; };
export function tabella({ lato, tipo, piene }) {
  const celle = Array(lato * lato).fill(null), posti = pesca([...celle.keys()], piene), nomi = Object.keys(OGGETTI);
  const cosa = tipo === 'oggetti' ? pesca(nomi, Math.min(piene, nomi.length)) : [];
  posti.forEach((p, i) => { celle[p] = tipo === 'posti' ? 1 : tipo === 'numeri' ? String(caso(0, 99)).padStart(2, '0') : cosa[i % cosa.length]; });
  return celle;
}
export const LETTERE = [...'BCDFHLMNRS'];
export function lampoLaterale(tipo, quanti = 2) {
  if (tipo === 'parole') { const s = pesca(BREVI, 2); return s; }
  const uno = () => tipo === 'cifre' ? String(caso(10 ** (quanti - 1), 10 ** quanti - 1)) : pesca(LETTERE, quanti).join('');
  return [uno(), uno()];
}
export function simili(parola, n) { // alternative che somigliano: stessa iniziale o stessa finale
  const voto = w => (w[0] === parola[0] ? 2 : 0) + (w.at(-1) === parola.at(-1) ? 1 : 0) + (w[2] === parola[2] ? 1 : 0) + Math.random();
  return mescola([parola, ...BREVI.filter(w => w !== parola).sort((a, b) => voto(b) - voto(a)).slice(0, n - 1)]);
}

// Parole lampo: vocabolario di parole intere, senza spazi né apostrofi.
export const VOCABOLARIO = [...new Set([...Object.values(FASCE).flat(), ...BREVI, ...['Animali', 'Cibi', 'Alberi', 'Mestieri', 'Materiali', 'Strumenti musicali'].flatMap(d => DOMINI[d])])].filter(w => /^\p{Ll}{3,}$/u.test(w));
export const paroleLunghe = ([a, b]) => VOCABOLARIO.filter(w => w.length >= a && w.length <= b);
// Singolare e plurale: la coppia si distingue solo dall'ultima lettera. Restano fuori le parole con un plurale irregolare.
const SENZA_COPPIA = new Set(['uovo', 'paracadute', 'sete', 'koala', 'panda', 'pilota', 'cassaforte', 'forbicine', 'banjo', 'fame']);
export const coppia = w => SENZA_COPPIA.has(w) || /(?:[cgi]|sc|gl)[aoe]$|[^aoe]$|ista$|[em]ma$/.test(w) ? null : w.slice(0, -1) + { a: 'e', o: 'i', e: 'i' }[w.at(-1)];
const SOLE = new Set(VOCABOLARIO.filter(w => !coppia(w)));
// Una prova: le parole da cogliere e le scelte. Ogni parola ha accanto la sua coppia e altre coppie simili,
// così la risposta non si indovina né dall'iniziale né da quali parole compaiono due volte.
export function provaLampo({ lettere, quante }, gia = new Set()) {
  const giuste = [], scelte = [], usate = new Set(), nuove = w => [w, coppia(w)].filter(Boolean).every(x => !usate.has(x)), prendi = w => { const v = [w, coppia(w)].filter(Boolean); v.forEach(x => { usate.add(x); scelte.push(x); }); return v; };
  const lunghe = mescola(paroleLunghe(lettere)), pronte = [...lunghe.filter(w => !gia.has(w)), ...lunghe.filter(w => gia.has(w))];
  for (const w of pronte) { if (giuste.length === quante) break; if (nuove(w)) { gia.add(w); giuste.push(pesca(prendi(w), 1)[0]); } }
  for (const g of giuste) {
    const doppia = !SOLE.has(g), voto = w => distanza(w, g) - (w.slice(0, 2) === g.slice(0, 2) ? 2 : w[0] === g[0] ? 1.5 : 0) - (w.slice(-3, -1) === g.slice(-3, -1) ? 1.5 : 0) + Math.abs(w.length - g.length) + Math.random();
    const simili = VOCABOLARIO.filter(w => !!coppia(w) === doppia && Math.abs(w.length - g.length) < 3).map(w => [voto(w), w]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    let mancano = (quante === 1 ? 6 : quante === 4 ? 3 : 4) - (doppia ? 2 : 1);
    for (const w of simili) { if (mancano <= 0) break; if (nuove(w)) mancano -= prendi(w).length; }
  }
  return { giuste, scelte: mescola(scelte) };
}
// Tabella di lettere: le parole da trovare, altre parole che non si devono toccare, poi lettere a caso con la frequenza dell'italiano.
const VERSI = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]], ALFABETO = 'AAAAAEEEEEIIIIOOOONNNRRRLLLTTTSSCCDDUUPPMMVGBFHZQ', rovescia = s => [...s].reverse().join('');
export function schema({ lato, quante, inganni, versi }) {
  const adatte = [...FASCE.concrete, ...FASCE.concreteLunghe].filter(w => /^[a-z]+$/.test(w) && w.length >= 4 && w.length <= Math.min(9, lato));
  for (let giro = 0; ; giro++) {
    const scelte = [], celle = Array(lato * lato).fill(''), posti = [];
    for (const w of mescola(adatte)) { const W = w.toUpperCase(); if (!scelte.some(x => x.includes(W) || W.includes(x) || x.includes(rovescia(W)) || W.includes(rovescia(x)))) scelte.push(W); if (scelte.length === quante + inganni) break; }
    scelte.sort((a, b) => b.length - a.length);
    const tutte = scelte.every(W => {
      const liberi = []; for (const [dx, dy] of VERSI.slice(0, versi)) for (let y = 0; y < lato; y++) for (let x = 0; x < lato; x++) { const fx = x + dx * (W.length - 1), fy = y + dy * (W.length - 1); if (fx < 0 || fy < 0 || fx >= lato || fy >= lato) continue; const c = [...W].map((_, k) => (y + dy * k) * lato + x + dx * k); if (c.every((q, k) => !celle[q] || celle[q] === W[k])) liberi.push(c); }
      if (!liberi.length) return false; const c = liberi[caso(0, liberi.length - 1)]; c.forEach((q, k) => { celle[q] = W[k]; }); posti.push([W, c]); return true;
    });
    if (!tutte && giro < 400) continue; if (!tutte) throw new Error('tabella di lettere troppo piena');
    const m = mescola(posti); return { celle: celle.map(x => x || ALFABETO[caso(0, ALFABETO.length - 1)]), parole: m.slice(0, quante), inganni: m.slice(quante).map(x => x[0]) };
  }
}
// Le caselle tra due punti, sulla direzione più vicina tra le otto possibili.
export function linea(a, b, lato) {
  const ax = a % lato, ay = Math.floor(a / lato), x = b % lato - ax, y = Math.floor(b / lato) - ay, n = Math.max(Math.abs(x), Math.abs(y)), v = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * Math.PI / 4, dx = Math.round(Math.cos(v)), dy = Math.round(Math.sin(v)), r = [];
  for (let k = 0; k <= n; k++) { const qx = ax + dx * k, qy = ay + dy * k; if (qx < 0 || qy < 0 || qx >= lato || qy >= lato) break; r.push(qy * lato + qx); }
  return r;
}
// Coppie o triplette tutte diverse. Con «simili» ci sono anche le cifre scambiate e i numeri vicini.
export function numeriSparsi({ cifre, colonne, righe, simili, prove }) {
  const n = colonne * righe, scrivi = x => String(x).padStart(cifre, '0'), tutti = mescola(Array.from({ length: 10 ** cifre }, (_, i) => scrivi(i))), cerca = tutti.slice(0, prove), v = new Set(cerca);
  if (simili) for (const w of mescola(cerca.flatMap(s => [rovescia(s), s.slice(1) + s[0], scrivi((+s + 1) % 10 ** cifre), scrivi((+s + 10) % 10 ** cifre)]))) if (v.size < n) v.add(w);
  for (const w of tutti) { if (v.size >= n) break; v.add(w); }
  return { celle: mescola([...v]), cerca };
}

// ---- Errori ----
export function distanza(a, b) {
  let r = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let d = r[0]; r[0] = i; for (let j = 1; j <= b.length; j++) { const t = r[j]; r[j] = Math.min(r[j] + 1, r[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } }
  return r[b.length];
}
// Battitura: una lettera di differenza dalle 5 lettere in su, due dalle 9, purché la parola scritta non sia un'altra della lista.
export function battitura(scritta, giusta, lista) {
  const a = pulisci(scritta), b = pulisci(giusta);
  if (a === b || !a || lista.some(x => pulisci(x) === a)) return false;
  return distanza(a, b) <= (b.length >= 9 ? 2 : b.length >= 5 ? 1 : 0);
}
// Esiti: giusto, battitura, posto (elemento della sequenza in un'altra posizione), mancante, sbagliato.
export function confronta(giuste, date, parole = false) {
  const n = x => x == null ? '' : parole ? pulisci(String(x)) : String(x), tutte = new Set(giuste.map(n));
  return giuste.map((g, i) => { const d = n(date[i]); if (!d) return 'mancante'; if (d === n(g)) return 'giusto'; if (parole && battitura(date[i], g, giuste)) return 'battitura'; return tutte.has(d) ? 'posto' : 'sbagliato'; });
}
export function conta(esiti) { const c = { giusto: 0, battitura: 0, posto: 0, mancante: 0, sbagliato: 0 }; for (const e of esiti) if (e) c[e]++; return c; }
// Regola delle gare: riga intera giusta = tutti i punti, un errore = metà, due o più = zero.
export function puntiGara(esiti, riga) {
  let t = 0;
  for (let i = 0; i < esiti.length; i += riga) { const r = esiti.slice(i, i + riga), male = r.filter(e => e !== 'giusto' && e !== 'battitura').length, b = r.filter(e => e === 'battitura').length; t += Math.max(0, (male === 0 ? r.length : male === 1 ? r.length / 2 : 0) - b); }
  return Math.round(t);
}
// Elementi giusti al minuto: il tempo di richiamo pesa un quarto di quello di memorizzazione. Una battitura toglie mezzo punto.
export const punteggioM = (giusti, tm, tr) => Math.round(600 * giusti / Math.max(1, tm + 0.25 * tr)) / 10;
export const punteggioLV = (parole, secondi, comprensione) => Math.round(parole / Math.max(1, secondi) * 60 * comprensione);

// ---- Voto e livelli: la stessa regola per tutti gli esercizi ----
// Per ogni esercizio, la quota di risposte giuste che vale 80 (prova superata) e quella che vale 50.
export const SOGLIE = { campo: [0.85, 0.6], fissita: [0.75, 0.5], lampo: [0.75, 0.5], schulte: [0.99, 0.5], parolampo: [0.85, 0.5], cerca: [0.9, 0.55], trova: [0.99, 0.5], rombo: [0.75, 0.5], lettura: [0.75, 0.5], parole: [0.9, 0.6], domini: [0.9, 0.6], numeri: [0.9, 0.6], carte: [0.9, 0.6], tabelle: [0.9, 0.6], metodo: [0.85, 0.6] };
export const SUPERATA = 80, OTTIMA = 95, INGRESSO = 25, RITORNO = 50;
// Precisione: da quota di risposte giuste a voto 0-100.
export const votoDi = (es, resa) => { const [a, b] = SOGLIE[es], q = stringi(resa, 0, 1); return Math.round(q >= a ? 80 + 20 * (q - a) / (1 - a || 1) : q >= b ? 50 + 30 * (q - b) / (a - b) : 50 * q / b); };
// Velocità: 80 se si va al ritmo richiesto, 100 se si è un quarto più veloci, 50 alla metà del ritmo.
export const votoRitmo = r => Math.round(r >= 1 ? Math.min(100, 80 + 80 * (r - 1)) : 20 + 60 * Math.max(0, r));
// Punti che la prova dà o toglie alla barra del livello, che va da 0 a 100.
export const puntiBarra = voto => voto >= OTTIMA ? 100 : voto >= SUPERATA ? 50 : voto >= 65 ? 15 : voto >= 50 ? -25 : -50;
// Barra piena: livello successivo. Barra sotto zero: livello precedente. Un livello più facile del proprio è un ripasso e non conta;
// uno più difficile conta solo se la prova è superata, e in quel caso diventa il proprio livello.
export function avanza(stato, es, liv, voto) {
  const max = ESERCIZI[es].max, s = { liv: 1, barra: 0, ...stato }; let motivo = 'conta';
  if (liv < s.liv) return { ...s, motivo: 'ripasso', punti: 0 };
  if (liv > s.liv) { if (voto < SUPERATA) return { ...s, motivo: 'tentativo', punti: 0 }; s.liv = Math.min(max, liv); s.barra = INGRESSO; motivo = 'salto'; }
  const punti = puntiBarra(voto); s.barra = voto >= OTTIMA ? 100 : s.barra + punti;
  if (s.barra >= 100) { if (s.liv < max) { s.liv++; s.barra = INGRESSO; } else s.barra = 100; } else if (s.barra < 0) { if (s.liv > 1) { s.liv--; s.barra = RITORNO; } else s.barra = 0; }
  return { ...s, motivo, punti };
}
// Prova iniziale: esercizi e livelli fissi, poi il livello di partenza dipende dalla resa. Per la lettura conta la velocità, se il testo è capito.
export const INIZIALE = [['lettura', 1], ['lampo', 5], ['schulte', 3], ['parole', 2], ['numeri', 5], ['tabelle', 4]];
export const livelloIniziale = (es, liv, resa, pm) => es === 'lettura' ? (resa >= SOGLIE.lettura[0] ? livelloLettura(pm) : 1) : stringi(resa >= SOGLIE[es][0] ? liv + 2 : resa >= SOGLIE[es][1] ? liv : liv - 2, 1, ESERCIZI[es].max);
export const livelloLettura = pm => stringi(Math.floor(((pm || 0) - 100) / 20), 1, ESERCIZI.lettura.max);
// Le prove salvate prima della 0.5.0 non hanno il voto: si ricava da ciò che è rimasto. Quelle a tempo avevano solo tre esiti.
export function votoPassato(es, p, liv) {
  const q = p.resa || 0;
  if (es === 'lettura') return Math.min(votoDi(es, q), votoRitmo((p.pm || 0) / parametri('lettura', liv).ritmo));
  if (es === 'metodo') return Math.min(votoDi(es, q), p.n && p.tr ? votoRitmo(parametri('metodo', liv).secondi / (p.tr / p.n)) : 0);
  return ['schulte', 'cerca', 'trova'].includes(es) ? Math.min(85, votoDi(es, q)) : votoDi(es, q);
}

// ---- Testi ----
export const quanteParole = t => (t.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) || []).length;
// Riga divisa in gruppi di parole di larghezza simile, uno per punto di fissità.
export function dividi(parole, punti) {
  const tot = parole.join(' ').length, r = Array.from({ length: punti }, () => []); let x = 0;
  for (const w of parole) { r[Math.min(punti - 1, Math.floor((x + w.length / 2) / tot * punti))].push(w); x += w.length + 1; }
  return r.filter(g => g.length).map(g => g.join(' '));
}
const VUOTE = new Set('questo questa quello quella quando dove come perche anche ancora sempre della delle degli dello nella nelle negli nello alla alle agli allo dalla dalle dagli dallo sulla sulle sono erano stato stata essere aveva avevano hanno abbia molto poco tutto tutti tutta tutte altro altra altri altre ogni senza dopo prima verso mentre pero quindi dunque proprio cosi loro suoi sue miei mie tuoi tue nostro vostro qualche qualcuno niente nulla quasi forse appena sopra sotto contro fino intanto'.split(' '));
const frasi = t => t.replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]+[»”"]?/g)?.map(s => s.trim()).filter(s => /^[«“”"—–\s]*\p{Lu}/u.test(s)) || [];
// Domande ricavate dal testo: la parola mancante, e la frase che c'era davvero tra frasi di altri brani.
export function domandeAutomatiche(testo, altri, n = 4) {
  const buone = frasi(testo).filter(f => { const k = quanteParole(f); return k >= 6 && k <= 34; }), fuori = altri.flatMap(frasi).filter(f => { const k = quanteParole(f); return k >= 7 && k <= 20 && !/[—–]/.test(f); });
  const piene = f => (f.match(/(?<!\p{L})\p{Ll}{5,}(?!\p{L})/gu) || []).filter(w => !VUOTE.has(pulisci(w))), tutte = [...new Set(frasi(testo).flatMap(piene))], r = [], scelte = mescola(buone);
  while (r.length < n && scelte.length) {
    const f = scelte.pop();
    if (r.length % 2 && fuori.length >= 3 && quanteParole(f) <= 20) { r.push({ d: 'Quale di queste frasi era nel brano?', o: mescola([f, ...pesca(fuori, 3)]), g: f }); continue; }
    const c = piene(f); if (!c.length) continue;
    const g = pesca(c, 1)[0], fine = w => w.slice(-1), vicine = tutte.filter(w => w !== g && !f.includes(w)), alt = [...mescola(vicine.filter(w => fine(w) === fine(g))), ...mescola(vicine.filter(w => fine(w) !== fine(g)))].slice(0, 3);
    if (alt.length < 3) continue;
    r.push({ d: 'Quale parola manca?', f: f.replace(new RegExp(`(?<!\\p{L})${g}(?!\\p{L})`, 'u'), '_____'), o: mescola([g, ...alt]), g });
  }
  // brani brevi o tutti a dialogo: si chiede quale parola c'era davvero
  const estranee = [...new Set(altri.flatMap(frasi).flatMap(piene))].filter(w => !testo.toLowerCase().includes(w)), usate = new Set(r.map(x => x.g)), viste = mescola(tutte.filter(w => !usate.has(w)));
  while (r.length < n && viste.length && estranee.length >= 3) { const g = viste.pop(); r.push({ d: 'Quale parola compariva nel brano?', o: mescola([g, ...pesca(estranee, 3)]), g }); }
  return r;
}
