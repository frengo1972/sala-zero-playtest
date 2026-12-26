import { GIOCHI, MAX_GIOCHI, passo as passoGiochi, avanza, punto } from './giocattoli.js';
import { INGREDIENTI, ORDINE, RICETTE, calcola, fattori, quanto } from './ricetta.js';
import { ciclo } from './motore/ciclo.js';
import { comandi } from './motore/comandi.js';
import { archivio } from './motore/salva.js';
import { Scena } from './scena.js';
import { SimGPU } from './sim-gpu.js';
import { SimCPUPagina } from './sim-cpu.js';
import { Audio_ } from './audio.js';
import { Fili } from './fili.js';
import { tasche } from './aria.js';
import { LATO, ALTO, CIOTOLA, CY, PIANO, MURO, PALA, VASCA, PASSO_GRIGLIA, BOLLE, LIVELLI, attritoDi } from './materia.js';
import { MATERIALI, quote, aCaso, contenuto, porzione, cumulo, particelle } from './miscela.js';
import { posa } from './solidi.js';
import { SFONDI } from './sfondo.js';
import { Telecamera } from './telecamera.js';
import { cordone, foglio, INCHIOSTRI } from './scrivi.js';
import { MAX, LIMITI, vuota, piena, unisci, pulisci, nomi, leggi, esporta, importa, disegna } from './ricettario.js';
import { PALLA, forzaLancio, lancio, schizzo, campione, manciata, lastra, telo } from './muro.js';

const $ = s => document.querySelector(s), tela = $('canvas'), salvo = archivio('pastrocchio-1', { volume: 0.9, dettaglio: 'auto', parete: 'Chiaro', sfondo: 'Lampada' });
// Pigmenti: quanto assorbono di rosso, verde e blu.
const PIGMENTI = { Rosa: [0.03, 0.72, 0.32], Giallo: [0.01, 0.16, 0.92], Turchese: [0.82, 0.14, 0.12], Viola: [0.48, 0.78, 0.08], Verde: [0.62, 0.06, 0.78], Blu: [0.95, 0.6, 0.05] };
// Assorbimenti usati solo dai materiali: metalli, creme, crete.
const TINTE = { ...PIGMENTI, Notte: [0.95, 0.62, 0.22], Petrolio: [0.98, 0.4, 0.42], Prugna: [0.6, 0.9, 0.3], Oro: [0, 0.25, 0.95], Rame: [0.02, 0.5, 1], Argento: [0.10, 0.08, 0.06], Panna: [0, 0.04, 0.16], Pesca: [0, 0.24, 0.34], Lilla: [0.2, 0.32, 0.03], Menta: [0.34, 0.03, 0.2], Cielo: [0.34, 0.12, 0.01], Confetto: [0, 0.28, 0.14], Bianco: [0, 0, 0], Rosso: [0.02, 0.92, 0.8], Arancio: [0, 0.5, 0.92] };
// Perline: colori, raggio in metri, materiale per il disegno (alfa) e colore del suono.
const PASTELLO = [[1, 0.3, 0.5], [0.2, 0.68, 0.95], [1, 0.78, 0.2], [0.95, 0.95, 0.93]];
const PERLINE = {
  'Plastica mista': { c: PASTELLO, r: 0.0024, m: 1, s: 'perline' }, 'Plastica mare': { c: [[0.1, 0.4, 0.85], [0.15, 0.8, 0.8], [0.9, 0.97, 1]], r: 0.0024, m: 1, s: 'perline' },
  Polistirolo: { c: [[0.96, 0.96, 0.95], [0.96, 0.96, 0.95], [1, 0.72, 0.82], [0.74, 0.9, 1]], r: 0.0021, m: 0.8, s: 'schiuma' }, Perle: { c: [[0.95, 0.9, 0.84], [0.96, 0.82, 0.84], [0.9, 0.9, 0.95]], r: 0.0032, m: 0.6, s: 'perline' },
  Vetro: { c: [[0.35, 0.85, 0.95], [0.75, 0.5, 0.98], [0.98, 0.55, 0.7], [0.7, 0.98, 0.75]], r: 0.0029, m: 0.4, s: 'secco' }, Minuscole: { c: [[1, 0.35, 0.3], [1, 0.8, 0.2], [0.3, 0.8, 0.45], [0.25, 0.55, 0.95], [0.95, 0.95, 0.93]], r: 0.0016, m: 1, s: 'secco' },
  Tubetti: { c: [[0.95, 0.25, 0.35], [1, 0.65, 0.2], [0.98, 0.9, 0.3], [0.35, 0.85, 0.5], [0.3, 0.65, 0.98], [0.7, 0.45, 0.95]], r: 0.0034, m: 0.47, s: 'secco' }, 'Sfere grandi': { c: [[0.9, 0.97, 1], [0.85, 0.95, 1], [1, 0.9, 0.96]], r: 0.0068, m: 0.4, s: 'perline' }
};
const BRILLI = { Argento: [1, 'linear-gradient(135deg,#fff,#9aa7b0 45%,#f4f8fa 60%,#8b98a2)'], Oro: [2, 'linear-gradient(135deg,#fff0b8,#c8881c 45%,#ffe08a 60%,#a86c10)'], Arcobaleno: [3, 'conic-gradient(#ff8ad0,#ffe27a,#7af0c0,#7ab8ff,#c98aff,#ff8ad0)'], 'Pagliuzze dorate': [4, 'repeating-linear-gradient(60deg,#e3a62c 0 3px,#fff3cf 3px 5px,#b97a14 5px 8px)'], Stelline: [5, 'radial-gradient(circle,#ffd86b 28%,#ff9ad0 30% 60%,#8fd0ff 62%)'], 'Foglia d’oro': [6, 'linear-gradient(120deg,#b97a14,#fff0b8 40%,#c8881c 55%,#ffe08a)'] };
// Quota di particelle che prendono una scaglia, per tipo.
const QUOTA = [0, 0.6, 0.6, 0.6, 0.34, 0.13, 0.12];
const COLLE = { Trasparente: 'linear-gradient(135deg,#ffffffd0,#bcd3da 60%,#fff)', Bianca: '#fbfaf6' };
const GESTI = ['premi', 'impasta', 'spalma', 'tira', 'piega', 'colla', 'attivatore', 'perline', 'brilli', 'pigmento'], MANI = ['premi', 'impasta', 'tira', 'piega'], SUL_MURO = { mani: ['lancia', 'premi', 'tira', 'svuota'], strumenti: ['spalma', 'pennello', 'svuota'], scrivi: ['stecco', 'beccuccio', 'liscia', 'annulla', 'svuota'], materiali: ['ricette', 'svuota'], decorazioni: null, luce: null }, SUL_VETRO = { ...SUL_MURO, mani: ['premi', 'tira', 'gira', 'lancia', 'svuota'], luce: ['gira', 'svuota'] }, PARETI = { Chiaro: [0.50, 0.545, 0.54], Petrolio: [0.045, 0.14, 0.17], Ardesia: [0.055, 0.062, 0.075], Terracotta: [0.36, 0.13, 0.075] }, STRUMENTI = ['spalma', 'frusta', 'griglia', 'pennello'], PENNE = ['stecco', 'beccuccio'], A_MANO = ['lancia', ...MANI, ...STRUMENTI, ...PENNE], SOLI = [...PENNE, 'impasta', 'spalma', 'frusta', 'griglia', 'pennello'],
  BASI = ['Ciotola', 'Piano', 'Vaschetta', 'Stampo', 'Muro', 'Controluce'], VERSATI = ['attivatore', 'perline', 'pigmento', 'brilli'];
const SUONI = [['Premere', 'raffica', 'premere'], ['Tirare', 'raffica', 'tirare'], ['Strappo', 'raffica', 'strappo'], ['Bolla piccola', 'bolla', 3], ['Bolla grande', 'bolla', 14], ['Scrocchio di perline', 'raffica', 'perline'], ['Aria strizzata', 'raffica', 'aria'], ['Spalmare', 'raffica', 'spalmare'], ['Impastare a mano', 'raffica', 'impastare'], ['Palmo che si posa', 'raffica', 'palmo'], ['Polistirolo', 'raffica', 'polistirolo'], ['Brillantini', 'raffica', 'brillantini'], ['Frusta', 'raffica', 'frusta'], ['Griglia', 'raffica', 'griglia'], ['Pennello', 'raffica', 'pennello'], ['Buco nello stampo', 'raffica', 'stampo'], ['Schianto sul muro', 'raffica', 'schianto'], ['Colata sul muro', 'raffica', 'colata'], ['Distacco dal muro', 'raffica', 'distacco'], ...['Cangiante', 'Oro', 'Burroso', 'Nuvola', 'Neve', 'Argilla', 'Argento'].map(n => [n, 'raffica', n.toLowerCase()])];
const VOCI = { lucido: 'Slime trasparente', pasta: 'Slime bianco', perline: 'Perline' };

const audio = new Audio_(), fili = new Fili(), punti = new Map(), gocce = [];
let scena, sim, attrezzo = 'premi', pigmento = 'Rosa', perle = 'Plastica mista', brillo = 'Oro', colla = 'Trasparente', piatto = 0, muro = false, vetro = false, massa = null, inMano = null, voli = [], lento = 1, raccolto = 0, mobili = {}, ric = null, giochi = [], gioco = 'Paperella', materiale = 'Lucido', volPerle = 0, insieme = { q: {}, media: [0, 0, 0, 0], n: 0 }, coda = [], cucchiaio = null, nBrilli = 0, giocando = false, stat = {}, bolle = [], avanzo = 0, turno = 0, attesaBolle = 0, simMs = [], detto = {}, ultimaTasca = 0;
audio.volume = salvo.dati.volume;

// ---- messaggi e stato
let fineAvviso = 0;
function avvisa(t, s = 4) { const a = $('#avviso'); a.textContent = t; a.style.bottom = innerHeight > 480 && !$('footer').hidden ? $('footer').offsetHeight + 14 + 'px' : ''; a.style.opacity = 1; fineAvviso = performance.now() + s * 1000; }
const unaVolta = (k, t) => { if (!detto[k]) { detto[k] = 1; avvisa(t, 5.5); } };
const vuoto = () => ['Ciotola vuota', 'Piano vuoto', 'Vaschetta vuota', 'Stampo vuoto', 'Muro pulito', 'Vetro pulito'][indice()], indice = () => vetro ? 5 : muro ? 4 : piatto, comandiMuro = () => vetro ? cam.accesa ? { ...SUL_VETRO, luce: ['gira', 'cambia', 'spegni'] } : SUL_VETRO : SUL_MURO, lato4 = () => vetro ? 'vetro' : 'muro';
const occupate = () => sim.n - (sim.liberi || 0);
const tema = () => document.documentElement.classList.toggle('scuro', vetro ? cam.accesa || SFONDI[scena.nomeSfondo].scuro !== 0 : muro && Math.max(...scena.smalto) < 0.4);
function descrivi() {
  if (occupate() < 40) return muro ? [vuoto(), 'Trascina e lascia: parte il lancio'] : [vuoto(), 'Scegli un materiale o versa la colla'];
  const d = stat.dose ?? 1, c = sim.carica, [[a, qa] = ['Lucido', 1], [b, qb] = ['', 0]] = Object.entries(insieme.q).sort((x, y) => y[1] - x[1]);
  if (muro && qb > 0.07) return [`${a} e ${b.toLowerCase()}`, `Insieme sul ${lato4()}`];
  if (!muro && ric && (coda.length || ric.unione < 0.55)) return [ric.R.nome[0] === 'Vuoto' ? 'Ricetta' : 'Da mescolare', coda.length ? 'Verso gli ingredienti' : 'Usa la frusta o le mani'];
  if (qb > 0.07) return [`${a} e ${b.toLowerCase()}`, 'Impasta: si uniscono'];
  if (d > 0.4 && c > 0.05) return c > 0.24 ? ['Si sbriciola', 'Troppe perline'] : [a === 'Lucido' ? 'Slime croccante' : a + ' croccante', 'Premi e ascolta'];
  if (a !== 'Lucido') return [a, MATERIALI[a].t];
  if (d < 0.18) return ['Liquido', 'Serve attivatore']; if (d < 0.6) return ['Appiccicoso', 'Ancora qualche goccia']; if (d < 1.35) return ric && !['Burroso', 'Nuvola'].includes(ric.R.nome[0]) && ric.R.dose >= 0.6 && ric.R.dose < 1.35 ? ric.R.nome : ['Slime', MATERIALI.Lucido.t]; if (d < 1.9) return ['Duro', 'Attivatore abbondante']; return ['Gommoso', 'Troppo attivatore: si strappa'];
}

// ---- ingredienti
const suSlime = (x, z, da = 0.14) => { for (let y = da; y > 0.009; y -= 0.0015) if (scena.densita(x, y, z) > scena.iso) return y; return 0.009; };
function versa(dt, p, fai) {
  const L = sim.L, v = fai ? 0.32 : 0.55, R = fai ? 0.0105 : 0.0068, flusso = Math.PI * R * R * v, y0 = Math.min(0.128, Math.max(0.075, suSlime(p.x, p.z) + 0.05));
  avanzo += flusso * dt / L.passo ** 3; const n = Math.floor(avanzo); avanzo -= n; const l = [];
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * R, x = p.x + Math.cos(a) * q, y = y0 + Math.random() * v * dt * 1.12, z = p.z + Math.sin(a) * q; l.push({ ...(fai ? fai(x, y, z, Math.floor(a / 2.0944) % 3) : { x, y, z, chim: 0, col: [0, 0, 0, colla === 'Bianca' ? 1 : 0] }), vy: -v }); }
  const k = sim.aggiungi(l); if (k < n && !fai) unaVolta('piena', 'Non ci sta altro. Svuota, oppure scegli un materiale: faccio posto io.');
  if (!fai && k) piu(fatta.colla, colla, k * L.passo ** 3 * 1e6, LIMITI.colla);
  if ((turno & 7) === 0 && k) audio.di('goccia', p.x * 6);
  return n;
}
// ---- ricetta: si versa la colla, poi il resto, e l'attivatore per ultimo. Niente è già mescolato.
function faiRicetta(dosi, da = {}) {
  const nuova = !ric || !Object.keys(da).length, R = calcola(dosi); if (nuova) { azzera(); ric = { dosi: {}, scala: 200 / R.ml, unione: 0, eta: 0, tinta: [0, 0, 0], bianco: 0 }; }
  const vecchia = ric.R?.dose * ric.R?.ml || 0, attivi = ['lenti', 'borace', 'detersivo', 'amidoliq'].filter(k => (dosi[k] || 0) > (da[k] || 0)), mlAtt = attivi.reduce((t, k) => t + dosi[k] - (da[k] || 0), 0);
  const manca = Math.max(0, R.dose * R.ml - vecchia); // la dose tutta nelle particelle di attivatore: si sparge mescolando
  if (!nuova && !mlAtt && manca > 0) sim.goccia(0, 0.03, 0, 0.09, Math.max(0, R.dose - (ric.R?.dose || 0)), [0, 0, 0, 0], 0);
  for (const k of ORDINE) { const v = (dosi[k] || 0) - (da[k] || 0); if (v <= 0) continue; const I = INGREDIENTI[k], chim = attivi.includes(k) ? manca / mlAtt : 0; coda.push({ k, ric: 1, t: 0, forma: I.forma || 'colata', suono_: I.p ? (I.p[0] ? 'Argilla' : 'Neve') : I.forma === 'fiocchi' ? 'Neve' : I.forma ? 'Nuvola' : 'Lucido', resta: v * I.ml * ric.scala * 1e-6 / sim.L.passo ** 3, fai: (x, y, z) => ({ x, y, z, chim, col: I.col, pasta: I.p }) }); }
  if (pigmentoRicetta) coda.push({ ric: 1, t: 0, colore: pigmentoRicetta });
  const C = (dosi.bianca || 0) + (dosi.chiara || 0); ric.bianco = C ? (dosi.bianca || 0) / C : 0; if (pigmentoRicetta) ric.tinta = PIGMENTI[pigmentoRicetta].map(x => x * FORZE[forzaColore]); ric.R = R; ric.dosi = { ...dosi }; fatta.dosi = { ...dosi }; if (pigmentoRicetta) { fatta.colore = pigmentoRicetta; fatta.forza = forzaColore; } ric.unione = nuova ? 0 : ric.unione * 0.5; ric.detto = 0; if (R.aria) ric.eta = nuova || dosi.schiuma > (da.schiuma || 0) ? 0 : ric.eta;
}
let pigmentoRicetta = '', forzaColore = 'Pieno'; const FORZE = { Tenue: 0.32, Pieno: 0.75, Intenso: 1 };
for (const k in FORZE) { const b = document.createElement('button'); b.textContent = k; b.setAttribute('aria-pressed', k === forzaColore); b.onclick = () => { forzaColore = k; for (const o of $('#forzacol').children) o.setAttribute('aria-pressed', o === b); }; $('#forzacol').append(b); }
function versaIngrediente(q, dt) {
  q.t += dt;
  if (q.decoro) { if (q.decoro(q, dt)) finitaRicetta(); return; }
  if (q.colore) { if (!q.via) { q.via = 1; for (let i = 0; i < 14; i++) gocce.push({ x: (i < 5 ? 0.017 : 0.038) * Math.cos(i * 1.26 - (i > 4 ? i * 0.56 : 0)), z: (i < 5 ? 0.017 : 0.038) * Math.sin(i * 1.26 - (i > 4 ? i * 0.56 : 0)), y: 0.115 + i * 0.012, v: 0.3, tipo: 'pigmento', col: PIGMENTI[q.colore] }); } if (q.t > 0.9) finitaRicetta(); return; }
  if (q.resta < 1 || !posti()) { if (q.finita === undefined) q.finita = q.t; if (q.t - q.finita > 0.18) { if (!q.suono) suonaArrivo(q.suono_, 0); finitaRicetta(); } return; }
  const g = q.t * 6, x = 0.024 * Math.cos(g), z = 0.024 * Math.sin(g);
  if (q.forma === 'colata') { const n = versa(dt, { x, z }, q.fai); q.resta -= n; return; }
  if ((q.colpo = (q.colpo || 0) - dt) > 0 || sim.inViaggio) return; q.colpo = 0.32; const s = q.pezzo = (q.pezzo ?? -1) + 1, a = s * 2.4, X = s ? 0.026 * Math.cos(a) : 0, Z = s ? 0.026 * Math.sin(a) : 0; let su = 0.02; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) su = Math.max(su, suSlime(X + i * 0.018, Z + j * 0.018));
  const pezzi = porzione(q.forma, X, Math.min(0.112, su + 0.024), Z), l = particelle(pezzi, sim.L.passo, dentroBase, q.fai).slice(0, Math.ceil(q.resta)).map(p => ({ ...p, vy: -0.35 })); sim.aggiungi(l); q.resta -= Math.max(1, l.length); if (!q.suono) { q.suono = 1; suonaArrivo(q.suono_, X); }
}
function finitaRicetta() { coda.shift(); if (coda.length) return; if (!ric) { scegli('impasta'); return; } ric.n = occupate(); ric.leggi = 0.6; ric.dose = ric.R.dose; ric.gocce = 0; scegli('frusta'); avvisa('Ora mescola: tieni premuto con la frusta e gira in tutta la massa.', 6); }
// Gli effetti che valgono per tutta la massa crescono mentre si mescola. La schiuma perde aria con il tempo.
function curaRicetta(dt) {
  if (!ric) { sim.imp = sim.tin = null; scena.ric = [0, 0, 0]; scena.iso = 0.34; return; }
  if (!coda.length) { ric.eta += dt; if ([...punti.values()].some(p => p.toccato || ['impasta', 'frusta'].includes(p.modo))) { const r = [...punti.values()].some(p => p.modo === 'frusta') ? 0.11 : [...punti.values()].some(p => p.modo === 'impasta') ? 0.08 : 0.025; ric.unione = Math.min(1, ric.unione + dt * r); } }
  if (ric.leggi > 0 && scena.colori && !coda.length) { ric.leggi -= dt; const m = [0, 0, 0, 0]; let n = 0; for (let i = 0; i < scena.dens.length; i += 13) if (scena.dens[i] >= 0x3800) { n++; for (let e = 0; e < 4; e++) m[e] += scena.colori[i * 4 + e] / 255; } ric.tin = n ? m.map(v => v / n) : null; if (ric.tin && Math.max(...ric.tinta) > 0.02) for (let e = 0; e < 3; e++) ric.tin[e] = ric.tinta[e]; }
  sim.tin = coda.length ? null : ric.tin; if (ric.leggi > 0 && ric.gocce) ric.dose = stat.dose || ric.dose; sim.doseR = ric.dose;
  const f = fattori(ric.R, ric.unione, ric.eta, ric.n ? Math.min(1, ric.n / Math.max(1, occupate())) : 1); sim.imp = f.imp; scena.ric = [f.olio, f.mais, Math.min(1, f.aria)]; scena.iso = 0.34 / f.imp[3];
  if (ric.unione >= 0.55 && !ric.detto) { ric.detto = 1; avvisa(`${ric.R.nome[0]}. ${ric.R.nome[1]}${ric.R.dose >= 0.6 && ric.R.dose < 1.35 && !ric.R.argilla && !ric.R.neve && !ric.R.aria ? ' Con le perline diventa croccante.' : ''}`, 6); audio.di('raffica', 'palmo', { forza: 0.8 }); }
}
// ---- materiali: ognuno si posa sopra a quello che c'è. In una ciotola vuota arriva un cumulo intero.
const giri = {}; let motivo = 0;
const dentroBase = (x, y, z) => muro ? Math.abs(x) < MURO.x - 0.004 && z > MURO.su + 0.004 && z < MURO.mensola - 0.003 && y > PIANO.y + 0.001 : piatto > 1 ? Math.abs(x) < VASCA.x - 0.002 && Math.abs(z) < VASCA.z - 0.002 && y > PIANO.y + 0.001 : piatto ? Math.hypot(x, z) < PIANO.r - 0.003 && y > PIANO.y + 0.001 : y > CIOTOLA.orlo ? Math.hypot(x, z) < 0.078 : Math.hypot(x, y - CY, z) < CIOTOLA.R - 0.0015;
// La ricetta di una particella: colori della volta, dose, composizione e, per l'argento, qualche brillantino.
function ingrediente(k) { if (ric && k === 'Lucido') return (x, y, z) => ({ x, y, z, chim: Math.min(3, ric.R.dose), col: [...ric.tinta, ric.bianco] }); const M = MATERIALI[k], g = giri[k] = (giri[k] ?? -1) + 1, col = M.c[g % M.c.length].map(n => [...TINTE[n], M.w]); return (x, y, z, c) => ({ x, y, z, chim: M.d, col: col[c], pasta: M.p, brillo: M.brilli && Math.random() < 0.16 * (sim.L.passo / 0.0023) ** 3 ? 1 : 0 }); }
function pronto(k = materiale) {
  const come = ['Neve', 'Nuvola'].includes(k) ? 'palle' : ['treccia', 'tratti', 'palle'][motivo++ % 3];
  sim.aggiungi(particelle(cumulo(come, piatto), sim.L.passo, dentroBase, ingrediente(k))); segnaMateriale(k, 2); if (MATERIALI[k].brilli) nBrilli += 60; insieme = { q: { [k]: 1 }, media: MATERIALI[k].p, n: 1 };
}
const PORZIONE = 50e-6, quante = () => PORZIONE / sim.L.passo ** 3, posti = () => sim.max - sim.n + (sim.liberi || 0);
function aggiungiMateriale(k) {
  if (muro) { inMano = k; if (k) materiale = k; scegli('lancia'); apriScheda('materiali'); avvisa(k ? `In mano: ${k.toLowerCase()}. Lancialo.` : 'In mano: la tua massa. Lanciala.', 3); return; }
  scordaTratti(); materiale = k; if (!A_MANO.includes(attrezzo)) segna(ultimaMano); apriScheda('materiali');
  if (!coda.length && occupate() < 40) { pronto(k); suonaArrivo(k, 0); avvisa(`${k}. ${MATERIALI[k].t}.`, 3); return; }
  if (coda.length > 2) return; coda.push({ k, t: 0 }); avvisa(posti() < quante() * coda.length ? `Tolgo una cucchiaiata e aggiungo: ${k.toLowerCase()}.` : `Aggiungo: ${k.toLowerCase()}. Impasta per unirli.`, 3.5);
}
const suonaArrivo = (k, x) => audio.di('raffica', MATERIALI[k].g || 'premere', { forza: 0.7, durata: 0.8, pan: x * 6, colore: MATERIALI[k].v || 'lucido' });
let giroAggiunte = 0, fatta = vuota(); // quello che è finito nella massa, per il ricettario
const segnaMateriale = (k, n = 1) => unisci(fatta, k, ric && k === 'Lucido' ? 0 : (giri[k] || 0) % MATERIALI[k].c.length, n), piu = (o, k, n, max) => { o[k] = Math.min(max, (o[k] || 0) + n); };
function aggiunte(dt) {
  const q = coda[0]; if (!q || cucchiaio) return; if (q.ric) { versaIngrediente(q, dt); return; }
  if (!q.via) {
    if (sim.inViaggio) return;
    if (posti() < quante() * 0.92 && (q.prove = (q.prove || 0) + 1) < 4) { cucchiaio = { t: 0, giro: giroAggiunte * 2.1 }; return; }
    const a = giroAggiunte++ * 2.4, R = 0.020; q.via = 1; q.x = Math.cos(a) * R; q.z = Math.sin(a) * R; q.fai = ingrediente(q.k); segnaMateriale(q.k); q.resta = Math.min(posti(), quante());
    if (MATERIALI[q.k].brilli) nBrilli += 25;
    if (MATERIALI[q.k].forma !== 'colata') { let su = 0.02; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) su = Math.max(su, suSlime(q.x + i * 0.018, q.z + j * 0.018)); const l = particelle(porzione(MATERIALI[q.k].forma, q.x, Math.min(0.112, su + 0.024), q.z), sim.L.passo, dentroBase, q.fai).map(p => ({ ...p, vy: -0.35 })); sim.aggiungi(l); q.resta = 0; }
  }
  q.t += dt;
  if (q.resta > 0) { q.resta -= versa(dt, { x: q.x + 0.008 * Math.cos(q.t * 9), z: q.z + 0.008 * Math.sin(q.t * 9) }, q.fai); if (q.resta <= 0) q.t = 0; return; }
  if (!q.suono && q.t > 0.12) { q.suono = 1; suonaArrivo(q.k, q.x); }
  if (q.t > 0.55) coda.shift();
}
// Ciotola piena: un cucchiaio porta via un po' di quello che c'è, e quelle particelle diventano il materiale nuovo.
function muoviCucchiaio(dt, u) {
  const c = cucchiaio; if (c.dito === undefined) { const i = primoLibero(); if (i < 0) return; c.dito = i; const R = piatto ? 0.030 : 0.040; c.x0 = Math.cos(c.giro) * R; c.z0 = Math.sin(c.giro) * R; c.y0 = Math.max(0.030, suSlime(c.x0, c.z0) - 0.008); c.p = { x: c.x0 * 1.3, y: 0.128, z: c.z0 * 1.3 }; }
  c.t += dt; const p = c.p, f = c.t < 0.32 ? [c.x0, c.y0, c.z0] : [c.x0 * 1.5, 0.30, c.z0 * 1.5], giu = c.t < 0.32, k = giu ? Math.min(1, dt / Math.max(dt, 0.32 - c.t + dt)) : 0, vy = giu ? (f[1] - p.y) * k / dt : Math.min(0.42, (c.t - 0.32) * 1.1);
  const v = giu ? [(f[0] - p.x) * k / dt, vy, (f[2] - p.z) * k / dt] : [(f[0] - p.x) * 1.2, vy, (f[2] - p.z) * 1.2];
  if (!giu && !c.presa) { c.presa = 1; audio.di('raffica', 'premere', { forza: 0.8, pan: p.x * 6, colore: tono(p) }); } else if (c.presa === 1 && c.t > 0.5) { c.presa = 2; audio.di('raffica', 'tirare', { forza: 0.8, durata: 0.8, pan: p.x * 6, colore: tono(p) }); }
  if (p.y < 0.134 || giu) u[c.dito] = { x: p.x, y: p.y, z: p.z, r: 0.027, vx: v[0], vy: v[1], vz: v[2], modo: giu ? 0 : c.preso ? 2 : 3 }; if (!giu) c.preso = 1;
  mobili.cucchiaio = posa([p.x, p.y + 0.006, p.z], [0, 1, 0], -Math.atan2(p.z, p.x));
  c.mosso = () => { p.x += v[0] * dt; p.y += v[1] * dt; p.z += v[2] * dt; if (p.y > 0.119 && !giu && !c.tolto) { c.tolto = 1; sim.togli(c.dito); audio.di('raffica', 'strappo', { forza: 0.5, pan: p.x * 6 }); } if (p.y > 0.24) { cucchiaio = null; delete mobili.cucchiaio; } };
}
function svuota() { const f = fatta; azzera(); if (muro && massa) fatta = f; avvisa(vuoto() + '.', 3); audio.di('raffica', 'aria', { forza: 0.5 }); }
function lascia(p) { // una goccia o una perlina ogni tanto, finché si tiene premuto
  const x = p.x + (Math.random() - 0.5) * 0.012, z = p.z + (Math.random() - 0.5) * 0.012, l = Math.hypot(x, z), k = l > 0.066 ? 0.066 / l : 1;
  if (attrezzo === 'perline') {
    const q = PERLINE[perle], r = q.r * (sim.livello === 'cpu' ? 1.45 : 1), lim = piatto ? 0.055 : 0.07, limZ = piatto > 1 ? 0.042 : lim;
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * 6.283, s = Math.sqrt(Math.random()) * 0.016, n = sim.perlina(Math.max(-lim, Math.min(lim, x * k + Math.cos(a) * s)), 0.09 + Math.random() * 0.025, Math.max(-limZ, Math.min(limZ, z * k + Math.sin(a) * s)), r, muro ? [0, -1.6, 0] : undefined);
      if (n < 0) { unaVolta('perlinefinite', 'Le perline sono finite.'); return; }
      const c = q.c[Math.random() * q.c.length | 0]; volPerle += 4.18879 * r ** 3; suonoPerle[q.s] = (suonoPerle[q.s] || 0) + 1; piu(fatta.perle, perle, 1, LIMITI.perle); scena.tinta(n, ...c, q.m); if (q.r > 0.005) break; // le sfere grandi cadono una alla volta
    }
    audio.di('tic', x * 6, q.m === 0.8 ? 0.25 : q.m === 0.4 ? 1.1 : 0.8); return;
  }
  if (attrezzo === 'brilli') { const y = suSlime(x * k, z * k), [tipo] = BRILLI[brillo]; if (y > 0.0095) { sim.brillantini(x * k, y, z * k, 0.018, tipo, Math.min(1, QUOTA[tipo] * (sim.L.passo / 0.0023) ** 3)); nBrilli += tipo > 4 ? 14 : 40; piu(fatta.brilli, brillo, 1, LIMITI.brilli); } audio.di('getto', 'semina', { colore: 'brilli', ritmo: 60, forza: 0.09, pan: x * 6, vita: 0.12 }); return; }
  if (attrezzo === 'attivatore') fatta.att = Math.min(LIMITI.att, fatta.att + 1); else piu(fatta.gocce, pigmento, 1, LIMITI.gocce);
  gocce.push({ x: x * k, z: z * k, y: 0.125, v: 0.4, tipo: attrezzo, col: PIGMENTI[pigmento] });
}
function cadute(dt) {
  for (let i = gocce.length - 1; i >= 0; i--) {
    const g = gocce[i]; g.v += 9.81 * dt; g.y -= g.v * dt; const s = suSlime(g.x, g.z, Math.max(0.02, g.y));
    if (g.y > s + 0.002) continue;
    gocce.splice(i, 1); if (ric && !coda.length) { ric.leggi = 0.6; if (g.tipo === 'attivatore') ric.gocce = 1; else ric.tinta = ric.tinta.map((v, e) => v + (g.col[e] * 0.85 - v) * 0.2); } audio.di('goccia', g.x * 6);
    if (g.tipo === 'attivatore') sim.goccia(g.x, s - 0.003, g.z, 0.016, 3, [0, 0, 0, 0], 0); else sim.goccia(g.x, s - 0.002, g.z, (scena.impastoIn(g.x, s - 0.005, g.z)?.[4] || 0) > 0.5 ? 0.0195 : 0.0145, 0, [...g.col, 0], 1.6);
  }
  const g = gocce[0]; scena.goccia = g ? [g.x, g.y, g.z, 0.0034] : [0, 0, 0, 0]; scena.gocciaT = g?.tipo === 'pigmento' ? [...g.col.map(c => Math.exp(-c * 3)), 1] : [0.95, 0.98, 1, 1];
}

// ---- gesti. Ogni puntatore ha un dito con posizione vera nella ciotola.
const piano = (px, py, y) => { const { o, d } = scena.raggio(px, py), t = (y - o[1]) / d[1]; return { x: o[0] + d[0] * t, z: o[2] + d[2] * t }; };
const dentro = (p, m = 0.074) => { if (muro) { const s = Math.min(0.082, m + 0.010); p.x = Math.min(s, Math.max(-s, p.x)); p.z = Math.min(s - 0.006, Math.max(-s, p.z)); return p; } if (piatto > 1) { const s = 0.082 - Math.min(m, 0.072); p.x = Math.min(VASCA.x - s, Math.max(s - VASCA.x, p.x)); p.z = Math.min(VASCA.z - s, Math.max(s - VASCA.z, p.z)); return p; } const l = Math.hypot(p.x, p.z); if (l > m) { p.x *= m / l; p.z *= m / l; } return p; };
const primoLibero = () => { for (let i = 0; i < 4; i++) if (!voli.some(v => v.dito === i) && !(cucchiaio?.dito === i) && ![...punti.values()].some(p => p.dito === i)) return i; return -1; };
function giu(id, px, py) {
  if (!giocando || punti.size > (cucchiaio ? 2 : 3) || cucchiaio && ['impasta', 'frusta'].includes(attrezzo) || punti.size && (SOLI.includes(attrezzo) || [...punti.values()].some(p => SOLI.includes(p.modo)))) return;
  if (attrezzo === 'gira') { punti.set(id, { id, dito: -1, px, py, qx: px, qy: py, x: 0, y: 0, z: 0, vel: 0, t: 0, modo: 'gira' }); return; }
  if (!PENNE.includes(attrezzo)) scordaTratti();
  if (attrezzo === 'gioco') { giuGioco(id, px, py); return; } if (attrezzo === 'lancia') { giuLancio(id, px, py); return; }
  const b = bollaSotto(px, py); if (b >= 0) { scoppia(b, 1); }
  const t = scena.tocco(px, py); if (!t) return;
  const p = { id, dito: primoLibero(), px, py, x0: t.x, z0: t.z, sy: t.y, slime: t.slime, d: t.d, t: 0, x: t.x, y: t.y + 0.012, z: t.z, vx: 0, vy: 0, vz: 0, vel: 0, modo: attrezzo, preso: false };
  dentro(p, 0.08); if (PENNE.includes(attrezzo)) { conta(sim.ricorda()); p.via = [[px, py]]; } punti.set(id, p);
  if (['premi', 'tira', 'piega'].includes(attrezzo) && [...punti.values()].filter(q => q.slime).length > 1) for (const q of punti.values()) if (q.modo === 'premi') { q.modo = 'tira'; q.preso = false; q.px0 = undefined; }
}
// ---- muro: una manciata in mano, poi il lancio. Durante il volo il tempo rallenta, così l'impatto si vede.
const VOLO = 0.34;
function giuLancio(id, px, py) {
  const i = primoLibero(), q = dentro(piano(px, py, PALLA.y), 0.054); if (i < 0) return;
  const p = { id, dito: i, px, py, x: q.x, y: PALLA.y, z: q.z, vx: 0, vy: 0, vz: 0, vel: 0, t: 0, modo: 'lancia', preso: false, storia: [[performance.now(), px, py]] }; punti.set(id, p); audio.di('raffica', 'premere', { forza: 0.5, pan: p.x * 6 });
}
function riempiMano(p) {
  const serve = 4.18879 * PALLA.r ** 3 / sim.L.passo ** 3; if (sim.inViaggio) return false;
  if (posti() < serve * 1.05) { if (!p.tolto) { p.tolto = 1; sim.libera(MURO.mensola - 0.05); return false; } if (p.tolto === 1) { p.tolto = 2; sim.libera(MURO.mensola - 0.11); return false; } avvisa(`Il ${lato4()} è pieno. Premi Pulisci.`); punti.delete(p.id); return false; }
  const P = [p.x, p.y, p.z], daMassa = !inMano && massa, base = daMassa ? manciata(massa, LATO / massa.vx) : ingrediente(inMano || materiale), fai = daMassa ? (x, y, z) => ({ x, y, z, ...base(x, y, z, ...P) }) : base;
  const l = particelle([{ a: P, b: P, r: PALLA.r, c: -1, s: Math.random() * 0.07 }], sim.L.passo, () => true, fai), m = [0, 0, 0, 0]; for (const o of l) (o.pasta || m).forEach((v, e) => { m[e] += v / l.length; });
  sim.aggiungi(l); if (l.some(o => o.brillo)) nBrilli += 12; p.pasta = m; p.col = l[l.length >> 1].col; p.chim = l[0].chim; return true;
}
function tieni(p, dt, u) { // la palla segue il dito, un po' in ritardo
  if (!p.preso) { if (!riempiMano(p)) return; p.preso = p.nuovo = true; }
  const q = dentro(piano(p.px, p.py, PALLA.y), 0.054); verso(p, q.x, PALLA.y, q.z, dt, 1.1); p.vel = Math.hypot(p.vx, p.vz);
  u[p.dito] = { x: p.x, y: p.y, z: p.z, r: 0.030, vx: p.vx, vy: p.vy, vz: p.vz, modo: p.nuovo ? 3 : 2 }; p.mosso = () => { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.nuovo = false; };
}
function lascialo(p) {
  if (!p.preso) return; const ora = performance.now(), s = p.storia.filter(q => ora - q[0] < 110), a = s[0] || [ora, p.px, p.py], T = Math.max(0.03, (ora - a[0]) / 1000), lato = Math.min(tela.clientWidth, tela.clientHeight), dx = (p.px - a[1]) / T, dy = (p.py - a[2]) / T, v = p.id === 'tasti' ? 0 : Math.hypot(dx, dy) / lato, f = forzaLancio(v, p.t);
  // Mira: il punto del muro sotto il dito, spostato nel verso dello strappo.
  const k = v > 0.25 ? 0.055 * lato / Math.hypot(dx, dy) * f : 0, m = piano(p.px + dx * k, p.py + dy * k, PIANO.y + 0.01), P = { x: p.x, y: p.y, z: p.z };
  voli.push({ dito: p.dito, ...P, ...lancio(P, m, f, suSlime(Math.max(-0.08, Math.min(0.08, m.x)), Math.max(-0.08, Math.min(0.08, m.z)))), f, t: 0, spinta: 2, pasta: p.pasta, col: p.col, chim: p.chim }); audio.di('raffica', 'aria', { forza: 0.25, durata: 0.4, pan: p.x * 6 });
}
function muoviVoli(dt, u) {
  for (const o of voli) { if (o.dito >= 0) { if (o.spinta > 0) u[o.dito] = { x: o.x, y: o.y, z: o.z, r: 0.030, vx: o.vx, vy: o.vy, vz: o.vz, modo: 2 }; else o.dito = -1; } }
}
// I bracci crescono in un decimo di secondo, dal centro in fuori, stretti a metà e tondi in punta.
function allungaGetti(o) {
  const P = sim.L.passo, k = Math.min(1, (o.t - o.colpito) / 0.085), k0 = o.lungo, l = []; if (k <= k0) return; o.lungo = k;
  for (const g of o.getti) { const L = g.a - g.da, d0 = g.da + L * k0, d1 = g.da + L * k; for (let d = Math.ceil(d0 / P) * P; d < d1; d += P) { const q = (d - g.da) / L, w = Math.max(P * 0.75, g.w * (1 - 0.62 * Math.sin(Math.min(1, q * 1.25) * 1.57)) + (q > 0.8 ? g.w * 0.62 * Math.sqrt(1 - ((q - 0.9) / 0.1) ** 2 || 0) : 0)); for (let u = -Math.floor(w / P); u <= w / P; u++) for (let h = 0; h <= w * 1.5 / P; h++) { const x = o.x + g.x * d - g.z * u * P, z = o.z + g.z * d + g.x * u * P; if (Math.abs(x) < 0.085 && z > -0.085 && z < 0.079) l.push({ x, y: PIANO.y + P * (h + 0.5), z, vx: g.x * 0.25, vy: -0.05, vz: g.z * 0.25, chim: o.chim, col: o.col, pasta: o.pasta }); } } }
  if (l.length < posti()) sim.aggiungi(l);
}
function finitiVoli(dt) {
  voli = voli.filter(o => {
    o.spinta--; o.t += dt; if (o.colpito) { if (o.getti?.length) allungaGetti(o); return o.t < o.colpito + 0.12; } o.x += o.vx * dt; o.y += o.vy * dt; o.vz += 9.81 * dt; o.z += o.vz * dt; if (o.t < o.T) return true;
    const s = schizzo(o.f, o.pasta), y = suSlime(o.x, o.z), pan = o.x * 6; o.colpito = o.t; o.molle = s.molle; o.getti = s.getti; o.lungo = 0; o.dito = -1; sim.schizzo({ x: o.x, z: o.z, r: PALLA.r, ...s });
    const l = [], P = sim.L.passo; for (const g of s.gocce) { const n = Math.max(1, Math.round(4.19 * g.r ** 3 / P ** 3 * 2)), R = PALLA.r * g.da, x = o.x + g.x * R, z = o.z + g.z * R; for (let i = 0; i < n; i++) { const w = [0, 1, 2].map(() => (Math.random() - 0.5) * Math.min(2 * g.r, P * n)); if (Math.abs(x + w[0]) < 0.085 && Math.abs(z + w[2]) < 0.08) l.push({ x: x + w[0], y: Math.max(PIANO.y + 0.004, 0.014 + w[1]), z: z + w[2], vx: g.x * g.v, vy: -0.12, vz: g.z * g.v, chim: o.chim, col: o.col, pasta: o.pasta }); } }
    if (l.length < posti()) sim.aggiungi(l);
    const F = 0.45 + 0.6 * o.f, creta = s.q.Argilla + s.q.Argento * 0.5; if (creta > 0.5) { audio.di('raffica', 'palmo', { forza: F * 1.3, pan }); audio.di('raffica', 'argilla', { forza: F, durata: 0.7, pan }); } else { audio.di('raffica', 'schianto', { forza: F * (1 - 0.5 * s.danno), durata: 0.8 + 0.5 * o.f, pan }); if (s.q.Neve + s.q.Nuvola > 0.3) audio.di('raffica', s.q.Neve > 0.3 ? 'neve' : 'nuvola', { forza: F, pan }); else for (let i = 0; i < Math.min(5, s.gocce.length); i++) setTimeout(() => audio.di('goccia', pan), 90 + i * 70 + Math.random() * 60); }
    if (y > 0.012) audio.di('raffica', 'premere', { forza: 0.5, pan }); return true;
  });
}
// Rumori lenti del muro: la massa che scende e quello che arriva sulla mensola.
function ascoltaMuro() {
  if (!muro || occupate() < 40) { raccolto = 0; return; } const v = scena.vol, k0 = Math.floor(((MURO.mensola - 0.012) / LATO + 0.5) * v.vz); let m = 0; for (let i = k0 * v.vy * v.vx; i < scena.dens.length; i += 3) if (scena.dens[i] >= 0x3400) m++; m *= 3 * (LATO / v.vx) ** 3;
  if (m > raccolto + 1.2e-7 && raccolto >= 0) audio.di('goccia', (Math.random() - 0.5) * 0.8); raccolto = m;
  const mv = stat.moto || 0; if (!punti.size && !voli.length && mv > 0.25 && Math.random() < 0.09) audio.di('raffica', 'colata', { forza: Math.min(1, 0.3 + mv * 0.25), pan: (Math.random() - 0.5) * 0.8 });
}
// ---- giocattoli: si prendono, si lasciano cadere, affondano, si ripescano.
function giuGioco(id, px, py) {
  let g = null, m = 1e9; for (const o of giochi) { const q = scena.proietta(o.x, o.y, o.z), l = Math.hypot(q.x - px, q.y - py), R = 0.015 * tela.clientHeight / (2 * scena.cam.campo[1] * q.w) + 8; if (!o.preso && l < R && l < m) { m = l; g = o; } }
  const nuovo = !g; if (nuovo) { if (giochi.length >= MAX_GIOCHI) { avvisa('Ce ne stanno quattro. Ripesca questi, oppure usa Togli.'); return; } const q = dentro(piano(px, py, 0.095), 0.062); giochi.push(g = { nome: gioco, x: q.x, y: 0.10, z: q.z, vx: 0, vy: 0, vz: 0, giro: 0.7 + Math.random() * 1.5, dir: Math.random() * 6.28, tilt: 0.1, cade: 0.3 + Math.random() * 0.9, f: 0 }); }
  const p = { id, dito: -1, px, py, px0: px, py0: py, x: g.x, y: g.y, z: g.z, x0: g.x, y0: g.y, z0: g.z, vx: 0, vy: 0, vz: 0, vel: 0, t: 0, modo: 'gioco', nuovo, gioco: g }; g.preso = p; punti.set(id, p); audio.di('tic', g.x * 6, 0.5);
}
const ambiente = {
  superficie: (x, z) => suSlime(x, z), impasto: (x, y, z) => scena.impastoIn(x, y, z, 0.008) || insieme.media, verso: (...a) => verso(...a), fondo: (x, z, r) => fondo(x, z, r),
  dentro: (p, r, y) => { if (piatto > 1) { p.x = Math.min(VASCA.x - r, Math.max(r - VASCA.x, p.x)); p.z = Math.min(VASCA.z - r, Math.max(r - VASCA.z, p.z)); return p; } const m = piatto ? PIANO.r - 0.012 : y < CIOTOLA.orlo ? Math.sqrt(Math.max(1e-6, (CIOTOLA.R - r - 0.002) ** 2 - Math.min(0, y - CY) ** 2)) : 0.072, l = Math.hypot(p.x, p.z); if (l > m && l > 0) { p.x *= m / l; p.z *= m / l; } return p; },
  posa: (g, alto) => { const s = Math.sin(g.tilt), k = [s * Math.cos(g.dir), Math.cos(g.tilt), s * Math.sin(g.dir)]; return posa([g.x - k[0] * alto / 2, g.y - k[1] * alto / 2, g.z - k[2] * alto / 2], k, g.giro); }
};
function muoviGiochi(dt, dita) {
  if (gocceVelo.length) cadonoGocce(dt);
  if (!giochi.length) { sim.giochi = null; return; }
  for (const p of punti.values()) if (p.gioco) {
    if (p.nuovo) { const q = dentro(piano(p.px, p.py, 0.095), 0.064); p.X = q.x; p.Y = 0.10; p.Z = q.z; }
    else { const c = scena.cam, dist = Math.hypot(p.x0 - c.o[0], p.y0 - c.o[1], p.z0 - c.o[2]), k = 2 * c.campo[1] * dist / tela.clientHeight, q = dentro({ x: p.x0 + (p.px - p.px0) * k, z: p.z0 }, 0.064); p.X = q.x; p.Z = q.z; p.Y = Math.min(0.122, p.y0 + (p.py0 - p.py) * k * 1.3); }
    while (p.Y > 0.07 && scena.proietta(p.X, p.Y + GIOCHI[p.gioco.nome].alto / 2, p.Z).y < scena.margini[0] + 6) p.Y -= 0.003; // resta in vista, sotto i pulsanti
  }
  Object.assign(ambiente, { dita, dose: stat.dose || 0, imp: sim.imp || [1, 1, 1, 1] }); sim.giochi = passoGiochi(giochi, dt, ambiente);
  for (const g of giochi) {
    const pan = g.x * 6, v = Math.hypot(...g.corsa), n = Math.max(0, stat.dose || 0);
    if (g.urto) audio.di('tic', pan, 1.2);
    if (g.prima < 0.05 && g.f >= 0.05 && !g.preso) audio.di('raffica', 'palmo', { forza: Math.min(1, 0.4 + Math.abs(g.vy)), pan });
    if (g.f > 0.97 && !g.sotto && occupate() > 40) { g.sotto = true; gonfia({ x: g.x, y: Math.min(g.s, g.y + GIOCHI[g.nome].alto / 2) - 0.002, z: g.z, r: 0.0055 }); audio.di('bolla', 7, 0.7, pan); }
    if (g.preso && g.f > 0.35) g.bagnato = true;
    curaVelo(g, dt);
    if (g.preso && v > 0.012 && g.f > 0.05) audio.di('getto', 'gioco', { colore: n < 0.4 ? 'lucido' : 'pasta', ritmo: Math.min(220, 40 + v * 700), forza: Math.min(0.36, 0.1 + v), pan, pausa: 0.08, vita: 0.12 });
    if (g.preso && g.bagnato && g.f < 0.12) { g.bagnato = false; g.sotto = false; audio.di('raffica', 'strappo', { forza: 0.8, pan }); if (n > 0.15) { const y = Math.max(0.014, g.s - 0.006); let col = null; for (let i = 0; i < 12 && !col; i++) col = scena.coloreIn(g.x + 0.012 * Math.cos(i * 1.047), y - (i > 5 ? 0.006 : 0), g.z + 0.012 * Math.sin(i * 1.047), 0.004); g.filo = 'g' + ++numeroFilo; fili.nasci(g.filo, { x: g.x, y: g.s, z: g.z }, 0.007, col || [...g.vc]); } }
    if (g.filo && (!g.preso || g.f > 0.3)) { fili.lascia(g.filo); g.filo = null; }
  }
}
// Velo di slime sul giocattolo: si forma dove affonda, poi cola verso il basso e si stacca a gocce che tornano nella massa.
function curaVelo(g, dt) {
  const G = GIOCHI[g.nome]; g.velo ??= [0, G.alto, 0, Math.random() * 50]; g.vc ??= [0, 0, 0, 0];
  if (g.f > 0.08) {
    const v = scena.vol, y = Math.max(0.012, g.s - 0.006), m = scena.impastoIn(g.x, y, g.z, 0.011), presa = m ? (1 - 0.92 * m[0]) * (1 - 0.6 * m[1]) : 0, max = 0.55 + 0.45 * collosita();
    if (v && m) { const c = [0, 0, 0]; let n = 0; for (let q = 0; q < 12; q++) { const i = Math.floor(((g.x + 0.013 * Math.cos(q * 1.047)) / LATO + 0.5) * v.vx), j = Math.floor((y - (q > 5 ? 0.007 : 0)) / ALTO * v.vy), k = Math.floor(((g.z + 0.013 * Math.sin(q * 1.047)) / LATO + 0.5) * v.vz), o = (k * v.vy + j) * v.vx + i; if (j < 0 || !(scena.dens[o] >= 0x3400)) continue; n++; for (let e = 0; e < 3; e++) c[e] += scena.colori[o * 4 + e] / 255; }
      if (n) { const a = Math.min(1, dt * 6), A = Math.max(...c) / n, B = Math.min(...c) / n * 0.85; for (let e = 0; e < 3; e++) g.vc[e] += ((A > 0.02 ? (c[e] / n - B) * A / (A - B) : 0) - g.vc[e]) * a; g.vc[3] += (m[4] - g.vc[3]) * a; g.pasta = m.slice(0, 4); } }
    g.velo[2] = Math.max(g.velo[2], g.f * 1.08); g.velo[0] += (Math.max(g.velo[0], presa * max) - g.velo[0]) * Math.min(1, dt * 4); g.cola = 0.5; g.goccia = 0; return;
  }
  if (!(g.velo[0] > 0.02)) return;
  g.velo[0] *= Math.exp(-dt * 0.035); // un velo sottile resta a lungo
  if (g.velo[0] < 0.3) { g.goccia = 0; return; }
  g.cola -= dt; if (g.cola > 0) return;
  g.goccia = (g.goccia || 0) + dt * 1.5; if (g.goccia < 1) return;
  const q = piede(g); g.goccia = 0; g.velo[0] -= 0.06; g.cola = 0.3 + 0.6 * (1 - g.velo[0]) * (0.6 + Math.random()); g.piede = (g.piede || 0) + 1;
  gocceVelo.push({ x: q[0], y: q[1] - 0.004, z: q[2], v: 0.05, vc: [...g.vc], pasta: g.pasta });
}
// Gocce in volo: arrivate sulla massa tornano slime.
let gocceVelo = [];
function cadonoGocce(dt) {
  gocceVelo = gocceVelo.filter(o => {
    o.v += 9.81 * dt; o.y -= o.v * dt; const s = suSlime(o.x, o.z); if (o.y - 0.002 > s) return true;
    const n = Math.round(4e-8 / sim.L.passo ** 3) + 2; if (posti() > n) sim.aggiungi(Array.from({ length: n }, () => ({ x: o.x + (Math.random() - 0.5) * 0.004, y: s + 0.001 + Math.random() * 0.002, z: o.z + (Math.random() - 0.5) * 0.004, vy: -0.2, chim: stat.dose || 0, col: o.vc, pasta: o.pasta })));
    audio.di('goccia', o.x * 6); return false;
  });
}
// Punto da cui cola: uno dei piedi, a turno tra i due più bassi.
const piede = g => { const M = ambiente.posa(g, GIOCHI[g.nome].alto), l = GIOCHI[g.nome].piedi.map(q => punto(M, q)).sort((a, b) => a[1] - b[1]); return l[(g.piede || 0) % Math.min(2, l.length)]; };
let numeroFilo = 0;
function togliGioco() { const g = giochi.filter(o => !o.preso).pop(); if (!g) { avvisa('Non ci sono giocattoli da togliere.', 2.5); return; } if (g.filo) fili.lascia(g.filo); giochi.splice(giochi.indexOf(g), 1); audio.di('raffica', 'tirare', { forza: 0.5, pan: g.x * 6 }); }
function muovi(id, px, py) { const p = punti.get(id); if (p) { if (p.via && (px !== p.px || py !== p.py)) p.via.push([px, py]); p.px = px; p.py = py; if (p.storia) { p.storia.push([performance.now(), px, py]); if (p.storia.length > 40) p.storia.shift(); } } }
// Girare la lastra: il dito la inclina, lo sfondo resta fermo.
function giraLastra(dt) {
  for (const p of punti.values()) if (p.modo === 'gira') { const k = 2.4 / Math.min(tela.clientWidth, tela.clientHeight); mira3[0] -= (p.px - p.qx) * k; mira3[1] += (p.py - p.qy) * k; p.qx = p.px; p.qy = p.py; }
  mira3[0] = Math.min(0.95, Math.max(-0.95, mira3[0])); mira3[1] = Math.min(0.6, Math.max(-0.75, mira3[1])); for (let i = 0; i < 2; i++) scena.gira[i] += (mira3[i] - scena.gira[i]) * Math.min(1, dt * 12);
}
const mira3 = [0, 0];
function su(id) {
  const p = punti.get(id); if (!p) return; punti.delete(id); if (p.gioco) { p.gioco.preso = null; p.gioco.vx *= 0.3; p.gioco.vz *= 0.3; p.gioco.vy = Math.min(0, p.gioco.vy); return; } if (p.modo === 'lancia') { lascialo(p); return; } if (muro && p.preso && p.staccato) audio.di('raffica', 'distacco', { forza: 0.7, pan: p.x * 6 });
  if (PENNE.includes(p.modo)) { if (p.via.length) ATTREZZI[p.modo](p, 1 / 60); if (!p.segno) conta(sim.scorda()); return; }
  if (p.modo === 'griglia' && mobili.griglia) { mobili.griglia.sale = 0; audio.di('raffica', 'griglia', { forza: 0.6, pan: p.x * 6 }); return; }
  if (p.preso) { fili.lascia(p.id); if (p.modo === 'piega') { audio.di('raffica', 'premere', { forza: 0.8, durata: 1.2, pan: p.x * 6, colore: tono(p) }); } }
  else if (p.toccato) audio.di('raffica', !STRUMENTI.includes(p.modo) && quale(p).g || (p.modo === 'impasta' ? 'impastare' : 'tirare'), { forza: 0.5 + 0.3 * collosita(), durata: 0.7, pan: p.x * 6, colore: tono(p) });
}
const collosita = () => { const d = stat.dose || 0; return d < 0.15 ? 0.7 : d < 0.7 ? 1 : d < 1.4 ? 0.55 : 0.2; };
// Che cosa c'è sotto il dito: ogni suono pesca tra i materiali secondo quanto ce n'è lì.
const sotto = p => scena.impastoIn(p.x, p.y, p.z) || scena.impastoIn(p.x, p.y - 0.012, p.z) || [...insieme.media, 0.3], quale = p => MATERIALI[aCaso(quote(sotto(p)))];
const tono = p => { const m = sotto(p); return MATERIALI[aCaso(quote(m))].v || (Math.random() < scena.ric[2] * 0.6 ? 'nube' : Math.random() < scena.ric[1] * 0.5 ? 'creta' : m[4] > 0.5 ? 'pasta' : 'lucido'); };
const fondo = (x, z, r) => piatto ? PIANO.y + r + 0.001 : CY - Math.sqrt(Math.max(1e-6, (CIOTOLA.R - r - 0.0015) ** 2 - x * x - z * z));
const verso = (p, X, Y, Z, dt, max) => { let vx = (X - p.x) / dt, vy = (Y - p.y) / dt, vz = (Z - p.z) / dt; const l = Math.hypot(vx, vy, vz), k = l > max ? max / l : 1, a = 1 - Math.exp(-dt * 30); p.vx += (vx * k - p.vx) * a; p.vy += (vy * k - p.vy) * a; p.vz += (vz * k - p.vz) * a; };
// Mano intera: tre dita e un pollice si chiudono sulla massa, la strizzano, si alzano e ruotano di un poco.
function mano(p, dt, u) {
  const q = dentro(piano(p.px, p.py, p.sy), piatto ? 0.058 : 0.054); p.x += (q.x - p.x) * Math.min(1, dt * 9); p.z += (q.z - p.z) * Math.min(1, dt * 9); p.fase = (p.fase ?? 0) + dt * 0.95; p.vel = 0;
  const giro = Math.floor(p.fase), f = p.fase - giro, k = f < 0.55 ? 0.5 - 0.5 * Math.cos(Math.PI * f / 0.55) : 0.5 + 0.5 * Math.cos(Math.PI * (f - 0.55) / 0.45), sale = f < 0.55 ? 1 - Math.min(1, f / 0.22) : (f - 0.55) / 0.45, R = 0.036 - 0.023 * k;
  p.h ||= [0, 1, 2, 3].map(() => ({ x: p.x, y: p.sy + 0.03, z: p.z, vx: 0, vy: 0, vz: 0 }));
  p.h.forEach((h, i) => {
    const a = giro * 0.9 + 0.5 * k + [-0.85, 0, 0.85, Math.PI][i], c = { x: p.x + Math.cos(a) * R, z: p.z + Math.sin(a) * R }; dentro(c, 0.066);
    const Y = Math.max(fondo(c.x, c.z, 0.0095), fondo(c.x, c.z, 0.0095) + 0.004 + 0.042 * sale * sale); verso(h, c.x, Y, c.z, dt, 0.42); p.vel = Math.max(p.vel, Math.hypot(h.vx, h.vy, h.vz));
    u[i] = { x: h.x, y: h.y, z: h.z, r: i === 3 ? 0.011 : 0.0095, vx: h.vx, vy: h.vy, vz: h.vz, modo: 1.25 };
  });
  p.vx = p.vy = p.vz = 0; p.stretta = k; p.apre = f > 0.55; p.giro = giro; p.mosso = () => { for (const h of p.h) { h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt; } };
}
// Spatola: resta a pochi millimetri dalla superficie e si mette di traverso al movimento.
function spatola(p, dt, u) {
  const q = dentro(piano(p.px, p.py, PIANO.y + 0.008), piatto ? 0.074 : 0.04), l = Math.hypot(p.x, p.z), giu = piatto ? PIANO.y + 0.0035 + PALA.r : fondo(p.x + (l ? p.x / l : 0) * 0.02, p.z + (l ? p.z / l : 0) * 0.02, PALA.r + 0.004);
  p.scesa = Math.min(1, (p.scesa || 0) + dt * 4); verso(p, q.x, giu + (1 - p.scesa) * 0.03, q.z, dt, 0.4); p.vel = Math.hypot(p.vx, p.vz);
  if (p.vel > 0.02) { const a = Math.atan2(p.vz, p.vx) + Math.PI / 2; let d = a - (p.ang ?? a); d -= Math.PI * Math.round(d / Math.PI); p.ang = (p.ang ?? a) + d * Math.min(1, dt * 9); }
  p.ang ??= 0; const an = (p.ang % Math.PI + Math.PI) % Math.PI; u[p.dito] = { x: p.x, y: p.y, z: p.z, r: PALA.r, vx: p.vx, vy: p.vy, vz: p.vz, modo: 4 + an / 6.4 };
  scena.pala = [p.x, p.y, p.z, an]; p.mosso = () => { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; };
}
// Frusta: quattro fili verticali che girano attorno al punto toccato, mentre la mano la porta in giro.
function frusta(p, dt, u) {
  const q = dentro(piano(p.px, p.py, 0.03), piatto ? 0.062 : 0.050); p.x += (q.x - p.x) * Math.min(1, dt * 10); p.z += (q.z - p.z) * Math.min(1, dt * 10); p.scesa = Math.min(1, (p.scesa || 0) + dt * 4); p.fase = (p.fase || 0) + dt * 12.5;
  const y = Math.max(0.017, fondo(p.x, p.z, 0.006)) + (1 - p.scesa) * 0.05; p.y = y; p.h ||= [0, 1, 2, 3].map(i => ({ x: p.x + 0.0125 * Math.cos(i * Math.PI / 2), y, z: p.z + 0.0125 * Math.sin(i * Math.PI / 2), vx: 0, vy: 0, vz: 0 })); p.vel = 0;
  p.h.forEach((h, i) => { const a = p.fase + i * Math.PI / 2; verso(h, p.x + 0.0125 * Math.cos(a), y, p.z + 0.0125 * Math.sin(a), dt, 0.45); p.vel = Math.max(p.vel, Math.hypot(h.vx, h.vz)); u[i] = { x: h.x, y: h.y, z: h.z, r: 0.0052, vx: h.vx, vy: h.vy, vz: h.vz, modo: 1.25 }; });
  mobili.frusta = { M: posa([p.x, y - 0.006, p.z], [0.30, 0.9, -0.06], p.fase) }; p.mosso = () => { for (const h of p.h) { h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt; } };
}
// Griglia: scende dritta fino al piano e taglia a quadretti. Si solleva quando si lascia.
function griglia(p, dt, u) {
  const lato = PASSO_GRIGLIA * 2, q = piatto === 2 ? { x: Math.min(0.027, Math.max(-0.027, p.x0)), z: Math.min(0.007, Math.max(-0.007, p.z0)) } : dentro({ x: p.x0, z: p.z0 }, piatto ? 0.05 : 0.02), cima = p.cima ??= [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => suSlime(q.x + (i % 3 - 1) * 0.025, q.z + ((i / 3 | 0) - 1) * 0.025)).sort((a, b) => a - b)[6], giu = piatto === 3 ? 0.027 : piatto ? PIANO.y + 0.002 : Math.max(0.022, cima - 0.016);
  if (!p.pronta) { p.pronta = 1; p.x = q.x; p.z = q.z; p.y = Math.min(0.12, Math.max(0.05, cima + 0.012)); } p.vy = p.y > giu ? -Math.min(p.y > cima + 0.004 ? 0.22 : 0.06, (p.y - giu) / dt) : 0; p.vx = p.vz = 0; p.vel = -p.vy; if (p.y < giu + 0.002) p.fermo = (p.fermo || 0) + dt; // arrivate in fondo, le lame allargano ancora un poco il taglio
  u[p.dito] = { x: p.x, y: p.y, z: p.z, r: lato, vx: 0, vy: p.fermo < 0.3 ? Math.min(p.vy, -0.03) : p.vy, vz: 0, modo: 6 }; mobili.griglia = { M: posa([p.x, p.y, p.z]), p: [p.x, p.y, p.z] }; p.mosso = () => { p.y += p.vy * dt; mobili.griglia = { M: posa([p.x, p.y, p.z]), p: [p.x, p.y, p.z] }; };
}
// Pennello: sfiora la superficie e ci lascia un velo di colore.
function pennello(p, dt, u) {
  const q = dentro(piano(p.px, p.py, p.sy), piatto ? 0.076 : 0.062), s = Math.max(fondo(p.x, p.z, 0.004), suSlime(p.x, p.z)); p.alt = (p.alt ?? s) + (s - (p.alt ?? s)) * Math.min(1, dt * 14); verso(p, q.x, p.alt + 0.0035, q.z, dt, 0.4); p.vel = Math.hypot(p.vx, p.vz);
  u[p.dito] = { x: p.x, y: p.y, z: p.z, r: 0.0065, vx: p.vx, vy: p.vy, vz: p.vz, modo: 1.25 }; const v = Math.max(0.05, p.vel), i = Math.min(0.5, p.vel * 1.6); p.piega = [(p.piega?.[0] || 0) * 0.85 - 0.15 * p.vx / v * i, (p.piega?.[1] || 0) * 0.85 - 0.15 * p.vz / v * i];
  mobili.pennello = { M: posa([p.x + p.piega[0] * 0.01, p.alt - 0.001, p.z + p.piega[1] * 0.01], [0.32 - p.piega[0], 0.9, -0.12 - p.piega[1]], Math.PI / 2 - Math.atan2(p.vz, p.vx || 1e-6)) };
  p.rit = (p.rit || 0) - dt; if (p.rit <= 0 && p.slime !== undefined && p.vel > 0.015) { p.rit = 0.03; sim.goccia(p.x, p.alt - 0.001, p.z, 0.0105, 0, [...PIGMENTI[pigmento], 0.55], 0.32); }
  p.mosso = () => { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; };
}
// Quello che si vede: vaschetta o stampo, cucchiaio e strumenti in mano. La griglia lasciata sale ed esce.
// Spazio coperto dai comandi: la ciotola si sistema in quello che resta. Con i comandi nascosti torna al centro.
function misuraMargini(dt) {
  const via = !giocando || document.documentElement.classList.contains('senza-comandi'), pie = $('footer'), sotto = via || pie.hidden ? 0 : tela.clientHeight - pie.getBoundingClientRect().top, sopra = via ? 0 : 56;
  misuraMargini.max = Math.max(sotto, (misuraMargini.max || 0) * (innerHeight === misuraMargini.h && innerWidth === misuraMargini.w && !via ? 1 : 0)); misuraMargini.h = innerHeight; misuraMargini.w = innerWidth; // le schede non fanno saltare la vista
  const a = 1 - Math.exp(-dt * 7); [sopra, misuraMargini.max].forEach((v, i) => scena.margini[i] += (v - scena.margini[i]) * a);
}
function mostra(dt) {
  misuraMargini(dt);
  // I giocattoli stanno nello stesso elenco di vaschetta e strumenti.
  const vivi = new Set([...punti.values()].map(p => p.modo)), g = mobili.griglia; if (!vivi.has('frusta')) delete mobili.frusta; if (!vivi.has('pennello')) delete mobili.pennello; for (const k of PENNE) if (!vivi.has(k)) delete mobili[k];
  if (g && !vivi.has('griglia')) { g.sale = (g.sale || 0) + dt; g.p[1] += dt * (0.1 + g.sale * 1.2); g.M = posa(g.p); if (g.sale > 0.5) delete mobili.griglia; }
  scena.oggetti = giochi.filter(g => g.M).flatMap(g => { const l = [[g.nome, ambiente.posa(g, GIOCHI[g.nome].alto), g.velo, g.vc]]; if (g.goccia > 0.05) { const q = piede(g), k = Math.min(1, g.goccia), M = posa(q); for (const i of [0, 2, 8, 10]) M[i] *= 0.4 + 0.6 * k; for (const i of [4, 5, 6]) M[i] *= 0.3 + 1.0 * k * k; l.push(['goccia', M, [2, 1, 1, 0], g.vc]); } return l; }); for (const o of gocceVelo) scena.oggetti.push(['goccia', posa([o.x, o.y + 0.003, o.z]), [2, 1, 1, 0], o.vc]); if (muro && !cam.accesa) scena.oggetti.push(['mensola', posa([0, 0, 0])]); if (piatto > 1) scena.oggetti.push([piatto > 2 ? 'stampo' : 'vasca', posa([0, 0, 0])]); if (mobili.cucchiaio) scena.oggetti.push(['cucchiaio', mobili.cucchiaio]); for (const k of ['frusta', 'griglia', 'pennello']) if (mobili[k]) scena.oggetti.push([k, mobili[k].M]);
}
// ---- scrivere. Stecco: incide un solco. Beccuccio: depone un cordone colorato. Prima di ogni tratto si copia la massa, per poterlo annullare.
let inchiostro = 'Bianco', annullabili = 0;
const conta = n => { annullabili = n; $('#barra [data-a=annulla]').disabled = !n; }, scordaTratti = () => { if (annullabili) sim.scorda(true); conta(0); };
const quotaIntorno = (x, z, R) => { let y = suSlime(x, z, 0.06); for (let i = 0; i < 6; i++) y = Math.max(y, suSlime(x + R * Math.cos(i * 1.047), z + R * Math.sin(i * 1.047), 0.06)); return y; };
// Le posizioni del dito dall'ultimo fotogramma, sul piano toccato: un gesto svelto non perde le curve.
const strada = p => { const l = p.via?.length ? p.via : [[p.px, p.py]]; p.via = []; return l.map(([a, b]) => dentro(piano(a, b, p.sy), piatto ? 0.076 : 0.062)); };
function stecco(p, dt) {
  const x0 = p.x, z0 = p.z, w = Math.max(0.0055, 1.55 * LATO / sim.L.nx); let giuPunta = 0;
  for (const q of strada(p)) {
    const s = quotaIntorno(q.x, q.z, w + 0.005); p.alt = p.fin ? p.alt + (s - p.alt) * Math.min(1, Math.hypot(q.x - p.x, q.z - p.z) / 0.012) : s; giuPunta = Math.max(PIANO.y + 0.0022, p.alt - Math.max(0.0085, 2.5 * LATO / sim.L.nx)); p.x = q.x; p.z = q.z; const ora = [q.x, q.z];
    if (s > 0.0105 && (!p.fin || Math.hypot(ora[0] - p.fin[0], ora[1] - p.fin[1]) > 0.0008)) { sim.incidi(p.fin || ora, ora, w, p.alt, giuPunta); p.segno = p.toccato = scena.scavo = 1; p.fin = ora; } else if (s <= 0.0105) p.fin = null;
  }
  p.y = giuPunta; p.vel = Math.hypot(p.x - x0, p.z - z0) / dt; mobili.stecco = { M: posa([p.x, p.y, p.z], [0.34, 0.9, muro ? 0.42 : 0.12]) };
}
function beccuccio(p, dt) {
  const x0 = p.x, z0 = p.z, tutte = [];
  for (const q of strada(p)) {
    const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l > 1e-5 && p.tratto) { p.vx = dx / l; p.vz = dz / l; } const ax = q.x + p.vx * 0.008, az = q.z + p.vz * 0.008, s = p.tratto && l < 1e-5 ? p.alt : Math.max(suSlime(ax, az, 0.06), suSlime(ax - p.vz * 0.003, az + p.vx * 0.003, 0.06), suSlime(ax + p.vz * 0.003, az - p.vx * 0.003, 0.06)); // davanti alla punta, dove il cordone non c'è ancora
    p.alt = p.tratto ? p.alt + (s - p.alt) * Math.min(1, l / 0.005) : s; p.tratto ||= {}; p.x = q.x; p.z = q.z; tutte.push(...cordone(p.tratto, q.x, q.z, p.alt, sim.L.passo, undefined, muro && p.alt > 0.0105 ? 0.2 : 0.85));
  }
  const l2 = tutte.filter(o => dentroBase(...o)); if (l2.length) { if (l2.length < posti()) { sim.aggiungi(l2.map(([x, y, z]) => ({ x, y, z, vy: muro ? -0.12 : 0, chim: 1, col: [...INCHIOSTRI[inchiostro], 0.85], pasta: [0.5, 0, 0, 0] }))); p.segno = p.toccato = 1; } else unaVolta('pieno-tratto', 'Non ci sta altro. Annulla un tratto o svuota.'); }
  p.vel = Math.hypot(p.x - x0, p.z - z0) / dt; p.y = p.alt + 0.004; mobili.beccuccio = { M: posa([p.x, p.alt + 0.0085, p.z], [0.30, 0.9, muro ? 0.42 : 0.12]) };
}
function annulla() { for (const k of [...punti.keys()]) su(k); if (!annullabili) return; conta(sim.ritorna()); audio.di('raffica', 'aria', { forza: 0.3, durata: 0.4 }); }
// Un foglio liscio su cui scrivere, fatto con la massa che c'è. Le perline restano dov'erano.
function liscia() {
  for (const k of [...punti.keys()]) su(k); const c = scena.corpi.slice(), nC = sim.m, m = occupate() > 40 && campione(scena, stat.dose || 1) || muro && !inMano && massa, l = foglio(muro ? 4 : piatto, sim.L.passo); conta(sim.ricorda()); coda = []; voli = []; bolle = []; sim.vuota();
  const base = m ? manciata(m, LATO / m.vx * 0.9) : ingrediente(muro && inMano || materiale), B = muro ? 0.07 : 0.056; sim.aggiungi(l.map(([x, y, z]) => m ? { x, y, z, ...base(x * 0.6, (y - 0.014) * 0.6, z * 0.6) } : base(x, y, z, Math.floor((Math.sin(x * 60 + z * 25) + Math.sin(z * 75 - x * 18) + 2) * 0.74) % 3)));
  for (let i = BOLLE; i < nC; i++) { const o = i * 8, r = c[o + 3]; sim.perlina(r > 0 ? Math.max(-B, Math.min(B, c[o])) : 0, r > 0 ? PIANO.y + 0.008 : -1, r > 0 ? Math.max(muro ? -0.062 : -0.038, Math.min(muro ? 0.026 : 0.038, c[o + 2])) : 0, r, [0, 0, 0]); }
  if (!m) segnaMateriale(muro && inMano || materiale, 2);
  if (nBrilli) sim.brillantini(0, PIANO.y + 0.006, 0, 0.09, 1, Math.min(0.2, nBrilli / 3000)); audio.di('raffica', 'palmo', { forza: 0.7 }); if (!PENNE.includes(attrezzo)) scegli('stecco');
}
const ATTREZZI = { stecco, beccuccio, lancia: tieni, impasta: mano, spalma: spatola, frusta, griglia, pennello };
function dita(dt) {
  const u = [];
  for (const p of punti.values()) {
    p.t += dt; let r = 0.0108, modo = 1, X, Y, Z;
    if (!A_MANO.includes(p.modo)) continue;
    if (ATTREZZI[p.modo]) { ATTREZZI[p.modo](p, dt, u); continue; }
    if (p.modo === 'premi') {
      const q = dentro(piano(p.px, p.py, p.sy)); X = q.x; Z = q.z;
      Y = Math.max(fondo(X, Z, r), p.sy + 0.006 - 0.03 * (1 - Math.exp(-p.t * 4)));
    } else if (!p.slime) continue;
    else {
      if (!p.preso) { p.preso = true; p.nuovo = true; p.px0 = p.px; p.py0 = p.py; p.x = p.x0; p.z = p.z0; p.y = p.gy = muro ? Math.max(0.0115, p.sy - 0.003) : Math.max(0.016, p.sy - 0.006); p.r = p.modo === 'piega' ? 0.022 : 0.0135; const c = { x: p.x, y: p.y, z: p.z }; if (p.modo === 'tira') fili.nasci(p.id, { x: p.x, y: p.sy, z: p.z }, p.r, scena.coloreIn(p.x, p.y, p.z)); }
      r = p.r; modo = p.nuovo ? 3 : 2;
      if (p.modo === 'piega') { // segue il piano della massa e passa sopra ad arco
        const q = dentro(piano(p.px, p.py, p.gy), 0.066), corsa = Math.hypot(q.x - p.x0, q.z - p.z0); X = q.x; Z = q.z; Y = p.gy + 0.034 * Math.sin(Math.min(1, corsa / 0.085) * Math.PI) + 0.008 * Math.min(1, corsa / 0.02);
      } else { // piano parallelo allo schermo: in su è in alto
        const c = scena.cam, h = tela.clientHeight, dist = Math.hypot(p.x0 - c.o[0], p.gy - c.o[1], p.z0 - c.o[2]), s = 2 * c.campo[1] * dist / h; const q = dentro({ x: p.x0 + (p.px - p.px0) * s, z: p.z0 + (muro ? (p.py - p.py0) * s : 0) }, 0.07); X = q.x; Z = q.z; Y = muro ? p.gy + 0.95 * Math.hypot(p.px - p.px0, p.py - p.py0) * s : p.gy + (p.py0 - p.py) * s * 1.25; // dal muro si tira verso chi guarda
        if (muro && p.y > 0.05 && !p.staccato) { p.staccato = 1; audio.di('raffica', 'distacco', { forza: 0.6 + 0.4 * collosita(), pan: p.x * 6, colore: tono(p) }); }
      }
      Y = Math.min(0.126, Math.max(muro ? 0.0115 : 0.014, Y));
    }
    const max = p.modo === 'piega' ? 0.45 : 0.9; let vx = (X - p.x) / dt, vy = (Y - p.y) / dt, vz = (Z - p.z) / dt; const l = Math.hypot(vx, vy, vz), k = l > max ? max / l : 1;
    // Un po' di inerzia: il dito non scatta da un fotogramma all'altro.
    const a = 1 - Math.exp(-dt * 38); p.vx += (vx * k - p.vx) * a; p.vy += (vy * k - p.vy) * a; p.vz += (vz * k - p.vz) * a; p.vel = Math.hypot(p.vx, p.vy, p.vz);
    u[p.dito] = { x: p.x, y: p.y, z: p.z, r, vx: p.vx, vy: p.vy, vz: p.vz, modo };
    p.mosso = () => { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.nuovo = false; };
  }
  if (cucchiaio) muoviCucchiaio(dt, u); if (voli.length) muoviVoli(dt, u);
  for (let i = 0; i < 4; i++) u[i] ||= { x: 0, y: -1, z: 0, r: 0.001, vx: 0, vy: 0, vz: 0, modo: 0 };
  return u;
}

// ---- bolle d'aria
function bollaSotto(px, py) { let k = -1, m = 1e9; bolle.forEach((b, i) => { if (!b) return; const c = scena.corpi, y = c[i * 8 + 1], x = c[i * 8], z = c[i * 8 + 2], q = scena.proietta(x, y, z), R = b.r * tela.clientHeight / (2 * scena.cam.campo[1] * q.w), l = Math.hypot(q.x - px, q.y - py); if (l < R + 12 && l < m && scena.densita(x, y + b.r + 0.009, z) < 0.6) { m = l; k = i; } }); return k; }
function scoppia(i, forza) { const b = bolle[i]; if (!b) return; audio.di('bolla', b.r * 2000, forza, scena.corpi[i * 8] * 6); bolle[i] = null; sim.bolla(i, 0, 0.02, 0, 0); }
function gonfia(t) {
  if (t.r < 0.0021) return; const r = Math.min(0.0085, t.r);
  for (let i = 0; i < BOLLE; i++) if (bolle[i]) { const c = scena.corpi, o = i * 8; if (Math.hypot(c[o] - t.x, c[o + 1] - t.y, c[o + 2] - t.z) < bolle[i].r + r + 0.004) return; }
  const i = Array.from({ length: BOLLE }, (_, k) => k).find(k => !bolle[k]); if (i === undefined) return;
  bolle[i] = { r, eta: 0 }; sim.bolla(i, t.x, t.y, t.z, r); scena.tinta(i, 1, 1, 1, 0);
  unaVolta('bolle', 'Aria intrappolata: tocca le bolle.');
}
function ariaChiusa(dt) {
  const attivo = [...punti.values()].some(p => p.toccato || p.preso); ultimaTasca = attivo ? 1.2 : ultimaTasca - dt; attesaBolle -= dt;
  if (ultimaTasca > 0 && attesaBolle < 0) { attesaBolle = 0.13; const v = scena.vol; let tot = 0; for (const t of tasche(scena.dens, v.vx, v.vy, v.vz, 0x3400, piatto).sort((a, b) => b.r - a.r).slice(0, 5)) { gonfia(t); tot += t.r ** 3; } if (tot > 0.0045 ** 3) audio.di('raffica', 'aria', { forza: Math.min(1, 0.35 + tot / 0.008 ** 3), durata: Math.min(1.1, 0.45 + tot / 0.007 ** 3) }); }
  bolle.forEach((b, i) => {
    if (!b) return; b.eta += dt; const o = i * 8, c = scena.corpi; if (b.eta < 0.2 || !(c[o + 3] > 0)) return;
    const vicino = [...punti.values()].some(p => p.toccato && Math.hypot(p.x - c[o], p.y - c[o + 1], p.z - c[o + 2]) < 0.0085 + b.r * 0.7);
    if (vicino && Math.random() < dt * 14) scoppia(i, 1); else if (scena.densita(c[o], c[o + 1] + b.r + 0.004, c[o + 2]) < 0.12 && Math.random() < dt * ((stat.dose || 0) < 0.3 ? 4 : 0.35)) scoppia(i, 0.7);
  });
}

// ---- suoni dagli eventi della simulazione
let quieteStrappi = 0, suonoPerle = {};
function suona(dt, r) {
  const s = r.stat, nP = sim.m - BOLLE;
  for (const p of punti.values()) {
    if (p.modo === 'lancia') continue; const f = p.modo === 'impasta' || p.modo === 'frusta' ? s.dita.reduce((a, b) => a + b, 0) : s.dita[p.dito] || 0, tocca = ['tira', 'piega'].includes(p.modo) ? p.preso : f > 1.5, pan = p.x * 6, col = tocca || p.toccato ? tono(p) : 'lucido';
    if (tocca && !p.toccato) { p.toccato = true; if (p.modo === 'impasta' || p.modo === 'spalma') audio.di('raffica', 'palmo', { forza: 0.8, pan }); else if (p.modo === 'griglia' || p.modo === 'frusta') audio.di('raffica', p.modo, { forza: 0.9, pan }); else if (p.modo === 'premi' && piatto === 3) audio.di('raffica', 'stampo', { forza: 0.9, pan }); else if (p.modo === 'pennello') audio.di('raffica', 'pennello', { forza: 0.6, pan }); else audio.di('raffica', 'premere', { forza: 0.55 + Math.min(0.6, p.vel), pan, colore: col }); if (nP > 60) audio.di('raffica', suonoPerle.schiuma > nP / 2 ? 'polistirolo' : 'perline', { forza: Math.min(1, nP / 500), durata: 0.6, pan }); }
    if (!p.toccato) continue; const chi = quale(p);
    const v = p.vel, q = p.modo === 'premi' ? 1 : 0.75;
    if (nBrilli && v > 0.02) audio.di('getto', 'b' + p.dito, { colore: 'brilli', ritmo: Math.min(150, nBrilli * 0.12 * Math.min(1, v * 5)), forza: Math.min(0.2, 0.05 + v * 0.35), pan, pausa: 0.05, vita: 0.12 });
    if (p.modo === 'griglia') { audio.di('getto', 'd' + p.dito, { colore: 'griglia', ritmo: v < 0.02 ? 0 : 240, forza: 0.3, pan, pausa: 0.03, vita: 0.1 }); continue; }
    if (p.modo === 'stecco') { audio.di('getto', 'd' + p.dito, { colore: Math.random() < 0.6 && chi.v || 'spalmo', ritmo: v < 0.012 ? 0 : Math.min(260, 40 + v * 1100), forza: Math.min(0.2, 0.05 + v * 0.5), pan, pausa: 0.03, taglio: 0.7, vita: 0.1 }); continue; }
    if (p.modo === 'beccuccio') { audio.di('getto', 'd' + p.dito, { colore: Math.random() < 0.5 ? 'burro' : 'spalmo', ritmo: v < 0.01 ? 0 : Math.min(200, 50 + v * 700), forza: Math.min(0.17, 0.06 + v * 0.35), pan, pausa: 0.05, taglio: 0.4, vita: 0.12 }); continue; }
    if (p.modo === 'pennello') { audio.di('getto', 'd' + p.dito, { colore: 'setole', ritmo: v < 0.015 ? 0 : Math.min(420, 80 + v * 1600), forza: Math.min(0.2, 0.05 + v * 0.5), pan, pausa: 0.02, vita: 0.1 }); continue; }
    if (p.modo === 'frusta') { // un giro di fili ogni quarto di secondo, come nella scena misurata
      p.colpo = (p.colpo || 0) - dt; if (p.colpo <= 0 && f > 0.5) { p.colpo = 0.24 + Math.random() * 0.05; audio.di('raffica', 'frusta', { forza: 0.45 + 0.4 * Math.random(), pan }); } audio.di('getto', 'd0', { colore: Math.random() < 0.6 ? 'frusta' : tono(p), ritmo: f < 0.5 ? 0 : 120, forza: 0.14, pan, pausa: 0.08, vita: 0.12 }); continue;
    }
    if (p.modo === 'spalma') { audio.di('getto', 'd' + p.dito, { colore: Math.random() < 0.5 && chi.v || 'spalmo', ritmo: f < 1 || v < 0.012 ? 0 : Math.min(420, 60 + v * 1500), forza: Math.min(0.36, 0.08 + v * 0.9), pan, pausa: 0.03, taglio: 0.4 + Math.min(0.6, v * 2.5), vita: 0.12 }); continue; }
    if (p.modo === 'impasta') { // una presa: il palmo si posa, le dita stringono, la massa si stacca
      const t = p.apre ? 2 : p.stretta > 0.3 ? 1 : 0; if (t !== p.tempo && f > 0.5) { if (t === 1) audio.di('raffica', chi.g || 'impastare', { forza: 0.75 + 0.35 * Math.random(), durata: 0.8 + 0.7 * Math.random(), pan }); else if (t === 2) audio.di('raffica', 'tirare', { forza: 0.4 + 0.6 * collosita(), pan, colore: chi.v || (Math.random() < 0.5 ? 'pasta' : 'impasto') }); else audio.di('raffica', 'palmo', { forza: 0.5 + 0.4 * Math.random(), pan }); } p.tempo = t;
      audio.di('getto', 'd0', { colore: chi.v || 'impasto', ritmo: f < 0.5 ? 0 : 40 + 160 * p.stretta, forza: 0.1 + 0.14 * p.stretta, pan, pausa: 0.14, vita: 0.12 }); continue;
    }
    audio.di('getto', 'd' + p.dito, { colore: p.modo === 'tira' && !chi.v ? 'pasta' : col, ritmo: v < 0.012 ? 0 : Math.min(260, 30 + v * 620) * q, forza: Math.min(0.42, 0.1 + v * 0.7) * (0.6 + 0.5 * collosita()), pan, pausa: 0.09 + 0.1 / (1 + v * 12), taglio: 0.5 + Math.min(0.5, v * 1.6), vita: 0.12 });
  }
  if (nP > 0 && s.urti > 0) { const m = Math.min(1, s.forzaUrti * 5); audio.di('getto', 'perline', { colore: Object.entries(suonoPerle).sort((a, b) => b[1] - a[1])[0]?.[0] || 'perline', ritmo: Math.min(190, s.urti * 2.4 * (0.4 + m)), forza: 0.12 + 0.36 * m, pan: s.xUrti * 6, pausa: 0.05, vita: 0.1 }); }
  quieteStrappi -= dt; if (s.strappi > 25 * (occupate() / 46000) && quieteStrappi < 0) { quieteStrappi = 0.11; audio.di('raffica', 'strappo', { forza: Math.min(1, 0.25 + s.strappi / 900), pan: s.xStrappo * 6 }); }
  const capi = new Map(); for (const p of punti.values()) if (p.preso && p.modo === 'tira') capi.set(p.id, { x: p.x, y: p.y, z: p.z, r: p.r }); for (const g of giochi) if (g.filo) capi.set(g.filo, { x: g.x, y: g.y - GIOCHI[g.nome].alto * 0.42, z: g.z, r: 0.002 });
  const suolo = (x, z, y) => { let j = y - 0.004, aria = false; for (; j > 0.009; j -= 0.0014) { const pieno = scena.densita(x, j, z) > scena.iso; if (!pieno) aria = true; else if (aria) return j; } return aria ? 0.01 : y - 0.012; };
  for (const f of fili.passo(dt, capi, suolo, s.dose || 0, sim.carica)) audio.di('raffica', 'strappo', { forza: 0.3 + 0.7 * f.forza, durata: f.principale ? 1 : 0.5, pan: f.x * 6 });
  scena.nFili = fili.dati(scena.A, scena.B, scena.FC);
}

// ---- simulazione
// 1 il muro, con il peso intero; sul vetro il peso è un terzo, così la lastra resta da guardare.
const quotaMuro = () => muro && PENNE.includes(attrezzo) ? 1.98 : vetro ? cam.accesa ? 1.88 : 1.66 : muro ? 1 : 0;
async function nuovaSim(come) {
  sim?.distruggi(); sim = null;
  if (come !== 'cpu') { try { sim = await SimGPU.crea(come === 'auto' ? (matchMedia('(pointer:coarse)').matches ? 'medio' : 'alto') : come); } catch (e) { console.warn('WebGPU non utilizzabile: ' + e.message); } }
  sim ||= new SimCPUPagina(); sim.alPerso = () => { avvisa('La scheda grafica si è fermata. Riparto.'); nuovaSim('cpu').then(pronto); };
  sim.muro = quotaMuro(); scena.muro = muro; sim.piatto = scena.piatto = piatto; azzera(); $('#motore').textContent = `Pastrocchio 0.3.4 · simulazione: ${sim.nome}, dettaglio ${sim.livello}`;
}
function azzera() { fatta = vuota(); scordaTratti(); scena.scavo = 0; coda = []; voli = []; lento = 1; cucchiaio = null; mobili = {}; insieme = { q: {}, media: [0, 0, 0, 0], n: 0 }; sim.vuota(); fili.vuota(); scena.nFili = 0; ric = null; giochi = []; gocceVelo = []; if (sim) sim.giochi = null; bolle = []; gocce.length = 0; punti.clear(); volPerle = nBrilli = 0; suonoPerle = {}; stat = {}; ultimaTasca = 0; }
const unPasso = dt => new Promise(ok => { const d = dita(dt), vai = () => sim.passo(dt, d, r => { scena.carica(r); stat = r.stat; ok(); }) || setTimeout(vai, 1); vai(); });

let accumulo = 0;
function fotogramma(dt, ora, ms) {
  turno++; if (!sim || !scena.vol) return;
  accumulo = Math.min(accumulo + dt, { alto: 1 / 45, medio: 1 / 45, basso: 1 / 30, cpu: 1 / 24 }[sim.livello]);
  if (!inProva && accumulo >= 1 / 130) {
    const h = accumulo * lento, volB = volPerle, volS = occupate() * sim.L.passo ** 3;
    sim.carica = Math.min(0.45, sim.L.peso * volB / (volB + volS + 1e-7)); sim.colla = 0.15 + collosita(); sim.scambio = 0.004 + 0.04 * Math.min(1, (stat.moto || 0) / 3); sim.spinta = (stat.dose || 0) < 0.5 ? 0.004 + 0.2 * (stat.dose || 0) ** 2 : 0.4;
    const d = dita(h); muoviGiochi(h, d); const pugno = [...punti.values()].find(p => (p.modo === 'impasta' || p.modo === 'frusta') && p.toccato);
    sim.pugno = pugno ? scena.impastoIn(pugno.x, Math.max(0.022, pugno.y - 0.012), pugno.z, 0.016)?.slice(0, 4) : null;
    if (sim.passo(h, d, r => { scena.carica(r); stat = r.stat; suona(r.dt, r); ariaChiusa(r.dt); })) { accumulo = 0; for (const p of punti.values()) p.mosso?.(); cucchiaio?.mosso?.(); avanza(giochi, h); if (voli.length) finitiVoli(h); }
    if (giocando) for (const p of punti.values()) { if (p.modo === 'colla') { const q = dentro(piano(p.px, p.py, 0.03), 0.055); versa(h, q); } else if (VERSATI.includes(p.modo)) { p.rit = (p.rit || 0) - h; if (p.rit <= 0) { p.rit = p.modo === 'pigmento' ? 0.16 : p.modo === 'perline' ? (PERLINE[perle].r > 0.005 ? 0.3 : 0.045) : 0.13; lascia(dentro(piano(p.px, p.py, 0.035), 0.066)); } } }
    cadute(h); aggiunte(h); curaRicetta(h); if (muro) { const m = sim.imp || [1, 1, 1, 1]; const urto = voli.some(v => v.colpito && v.molle > 0.4); sim.imp = [m[0] * (urto ? 0.015 : 0.55), m[1] * (urto ? 0.03 : 0.16), m[2] * 1.6, m[3]]; } // steso sul muro lo slime è più cedevole: cola in decine di secondi, non in ore
  }
  lento += ((voli.length ? VOLO : 1) - lento) * Math.min(1, dt * (voli.length ? 60 : 9));
  const pala = [...punti.values()].some(p => p.modo === 'spalma'); scena.palaOn += ((pala ? 1 : 0) - scena.palaOn) * Math.min(1, dt * 14); if (scena.palaOn < 0.01) scena.palaOn = 0;
  if (vetro) giraLastra(dt); if (cam.accesa) { const v = cam.pronto(); if (v) scena.sfondo?.vivo(v, cam.specchio, ora); } mostra(dt); scena.disegna(ora / 1000, ms);
  if (tasti.size || conTasti) tastiera(dt);
  if (ora > fineAvviso && fineAvviso) { $('#avviso').style.opacity = 0; fineAvviso = 0; setTimeout(() => { if (!fineAvviso) $('#avviso').textContent = ''; }, 400); }
  if (turno % 15 === 0) { ascoltaMuro(); insieme = contenuto(scena); sim.attrito = attritoDi(insieme.media[0], insieme.media[1]); }
  if (giocando && turno % 15 === 0) { const [a, b] = descrivi(), s = $('#stato'); if (s.dataset.t !== a + b) { s.dataset.t = a + b; s.children[0].textContent = a; s.children[1].textContent = b; if (a === 'Slime' && detto.partita === 'colla') unaVolta('fatto', 'Ecco lo slime. Ora tiralo piano.'); } }
}

// ---- comandi a schermo
const SCHEDE = { scrivi: ['stecco', 'beccuccio', 'liscia', 'annulla'], mani: MANI, strumenti: STRUMENTI, ricetta: ['dosi', 'ricette', 'colla', 'attivatore', 'pigmento', 'svuota'], materiali: ['svuota'], giocattoli: ['togli'] };
const css = v => `rgb(${v.map(x => Math.round(255 * Math.min(1, x))).join(' ')})`, giro = c => c.length > 1 ? `conic-gradient(${c.map((v, i) => `${css(v)} ${i / c.length * 100}% ${(i + 1) / c.length * 100}%`).join(',')})` : css(c[0]), dipinto = c => css(c.map(x => Math.exp(-x * 2) ** 0.75));
// Figurine per le scelte, disegnate qui.
const figura = d => `#fffdf6 url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28'>${d}</svg>`)}") center/cover`, FIGURE = {
  Omino: figura("<path fill='#d62a24' d='M9 5h10v3H9z'/><path fill='#e5a870' d='M9 8h10v6H9z'/><path fill='#f2ad1f' d='M8 14h12v5H8z'/><path fill='#295cc7' d='M9 19h4v5H9zM15 19h4v5h-4z'/>"),
  Pony: figura("<path fill='#a86130' d='M7 13h9l3-6 5 4-3 2-2 5v6h-3v-5H11v5H8z'/><path fill='#f2e0b8' d='M15 13l3-7 1 2-2 6zM7 13l-3 7 1-7z'/>"),
  Paperella: figura("<circle cx='17' cy='10' r='5' fill='#fac214'/><path fill='#fac214' d='M4 14c4 2 6 1 9 0h8c1 6-4 9-9 9s-8-4-8-9z'/><path fill='#f26b0f' d='M21 9l5 1-5 2z'/><circle cx='18.500' cy='9' r='1'/>"),
  Dinosauro: figura("<path fill='#388f4d' d='M2 20c4 0 4-7 10-7 5 0 5-3 6-8 4-1 7 1 7 3h-4c0 6-1 9-3 10v5h-3v-4h-4v4H8v-4c-2 1-4 1-6 1z'/><path fill='#e6732e' d='M8 13l2-4 2 4zM12 12l2-4 1 4z'/>") };
let scheda = 'mani'; const LUCI = { Telecamera: figura("<rect x='4' y='8' width='20' height='13' rx='3' fill='#22303a'/><path d='M10 8l2-3h4l2 3z' fill='#22303a'/><circle cx='14' cy='14.5' r='4' fill='#7fd0f0'/>"), Lampada: 'radial-gradient(circle at 50% 42%,#fff 24%,#d9c7a6 34%,#0b0d10 72%)', Chiaro: 'radial-gradient(circle,#fff,#aebac0)', Finestra: 'linear-gradient(#4a4037 14%,#dff0ff 15% 46%,#4a4037 47% 53%,#9fc3a2 54% 84%,#4a4037 85%)', Luci: 'radial-gradient(circle at 30% 35%,#ffb347 16%,#0000 18%),radial-gradient(circle at 68% 30%,#6fc3ff 13%,#0000 15%),radial-gradient(circle at 60% 68%,#ff8fc8 17%,#0000 19%),#0d0b16' };
// Una riga di scelte: [nome, sfondo, misura, è quella attiva, che cosa fa].
function scelte(l) {
  const s = $('#scelte'), prima = s.scrollLeft; s.hidden = !l; s.replaceChildren(); const attiva = l?.find(q => q[3])?.[0] || ''; $('#nome-scelta').textContent = attiva; $('#nome-scelta').hidden = !attiva;
  for (const [n, sfondo, misura, si, fai] of l || []) { const b = document.createElement('button'), p = document.createElement('span'); b.setAttribute('aria-label', n); b.title = n; b.setAttribute('aria-pressed', !!si); p.style.background = sfondo; if (misura) p.style.width = p.style.height = misura + 'px'; b.append(p); b.onclick = fai; s.append(b); }
  s.scrollLeft = prima; const q = s.querySelector('[aria-pressed=true]'); if (q && (q.offsetLeft < s.scrollLeft || q.offsetLeft + q.offsetWidth > s.scrollLeft + s.clientWidth)) s.scrollLeft = q.offsetLeft - s.clientWidth / 2;
}
function apriScheda(n) {
  scheda = n; document.querySelectorAll('#schede button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === n));
  const l = muro ? comandiMuro()[n] : SCHEDE[n]; $('#barra').hidden = !l; document.querySelectorAll('#schede button').forEach(b => { b.hidden = muro ? !(b.dataset.s in SUL_MURO) : b.dataset.s === 'luce' || b.dataset.s === 'scrivi' && (!piatto || piatto === 3); }); $('#barra [data-a=svuota]').lastChild.data = muro ? 'Pulisci' : 'Svuota'; document.querySelectorAll('#barra button').forEach(b => { b.hidden = !l?.includes(b.dataset.a); });
  requestAnimationFrame(() => { if ($('#avviso').style.bottom) $('#avviso').style.bottom = $('footer').offsetHeight + 14 + 'px'; }); // la scheda aperta può essere più alta
  if (n === 'materiali') scelte([...(muro && massa ? [['La tua massa', giro(massa.tinte), 0, !inMano, () => aggiungiMateriale(null)]] : []), ...Object.entries(MATERIALI).map(([k, m]) => [k, m.p[3] ? 'conic-gradient(#2b3f9c,#1f8f8a,#7a3fae,#2f7fd0,#2b3f9c)' : m.p[2] ? BRILLI[k][1] : giro(m.c[0].map(t => TINTE[t].map(x => Math.exp(-x * 1.6)))), 0, muro ? k === inMano : k === materiale, () => aggiungiMateriale(k)])]);
  else if (n === 'decorazioni') scelte([...Object.entries(PERLINE).map(([k, p]) => [k, giro(p.c), Math.min(30, Math.round(p.r * 8000 + 6)), attrezzo === 'perline' && k === perle, () => { perle = k; scegli('perline'); }]), ...Object.entries(BRILLI).map(([k, b]) => [k, b[1], 0, attrezzo === 'brilli' && k === brillo, () => { brillo = k; scegli('brilli'); }])]);
  else if (n === 'luce') scelte(vetro ? [['Telecamera', LUCI.Telecamera, 0, cam.accesa, () => { if (!cam.accesa) chiediCam(); }], ...Object.keys(SFONDI).map(k => [k, LUCI[k], 0, !cam.accesa && k === salvo.dati.sfondo, () => { cam.ferma('scelta'); salvo.dati.sfondo = scena.nomeSfondo = k; salvo.scrivi(); scena.sfondo.scegli(k); tema(); apriScheda('luce'); }])] : Object.entries(PARETI).map(([k, c]) => [k, css(c.map(x => x ** 0.45)), 0, k === salvo.dati.parete, () => { salvo.dati.parete = k; salvo.scrivi(); scena.smalto = c; tema(); apriScheda('luce'); }]));
  else if (n === 'giocattoli') scelte(Object.keys(GIOCHI).map(k => [k, FIGURE[k], 0, k === gioco && attrezzo === 'gioco', () => { gioco = k; scegli('gioco'); avvisa(`${k}. ${GIOCHI[k].t}.`, 2.5); }]));
  else if (attrezzo === 'beccuccio') scelte(Object.entries(INCHIOSTRI).map(([k, c]) => [k, css(c.map(x => Math.exp(-x * 1.6))), 0, k === inchiostro, () => { inchiostro = k; scegli('beccuccio'); }]));
  else if (attrezzo === 'pigmento' || attrezzo === 'pennello') scelte(Object.entries(PIGMENTI).map(([k, c]) => [k, dipinto(c), 0, k === pigmento, () => { pigmento = k; scegli(attrezzo); }]));
  else if (attrezzo === 'colla') scelte(Object.entries(COLLE).map(([k, c]) => [k, c, 0, k === colla, () => { colla = k; scegli('colla'); }]));
  else scelte(null);
}
let ultimaMano = 'premi'; const ultimo = { scrivi: 'stecco', mani: 'premi', strumenti: 'spalma', ricetta: 'colla' };
const pesa = () => { const q = quotaMuro(); if (sim && muro && sim.muro !== q) { sim.muro = q; sim.piatto = piatto; } }; // mentre si scrive sul muro la massa quasi non pesa: riparte quando si cambia gesto
function segna(a) { attrezzo = a; pesa(); if (A_MANO.includes(a)) ultimaMano = a; for (const k in ultimo) if (SCHEDE[k].includes(a) && !muro) ultimo[k] = a; document.querySelectorAll('#barra button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === a)); }
const DICE = { stecco: 'Scrivi con lo stecco. Liscia prepara un foglio nuovo.', beccuccio: 'Trascina: esce un cordone di slime.', gira: 'Trascina: la lastra si inclina davanti alla luce.', lancia: 'Tieni premuto, trascina e lascia. Più svelto è il gesto, più forte è il lancio.', gioco: 'Tocca e lascialo cadere. Per ripescarlo, prendilo e tiralo in su.', frusta: 'Tieni premuto: la frusta gira. Portala in tutta la massa.', griglia: 'Tocca e tieni: la griglia scende e taglia a quadretti.', pennello: 'Passa il pennello: lascia un velo di colore.' };
function scegli(a) {
  if (muro && a !== 'perline' && a !== 'brilli' && !Object.values(comandiMuro()).some(l => l?.includes(a))) a = vetro ? 'premi' : 'lancia'; else if (!muro && a === 'gira') { vaiSu(5); return; } else if (!muro && a === 'lancia') { vaiSu(4); return; } else if (PENNE.includes(a) && (!piatto || piatto === 3)) vaiSu(1);
  segna(a); apriScheda(a === 'perline' || a === 'brilli' ? 'decorazioni' : a === 'gioco' ? 'giocattoli' : SCHEDE.ricetta.includes(a) ? 'ricetta' : STRUMENTI.includes(a) ? 'strumenti' : PENNE.includes(a) ? 'scrivi' : 'mani');
  if (DICE[a]) unaVolta(a, DICE[a]); if (muro && PENNE.includes(a)) unaVolta('fermo', 'Mentre scrivi lo slime resta fermo. Passa a Mani e la scritta cola.');
  if (a === 'colla' || VERSATI.includes(a)) unaVolta('versa', 'Tieni premuto per versare.');
}
document.querySelectorAll('#schede button').forEach(b => { b.onclick = () => { const n = b.dataset.s; if (muro && n === 'mani') scegli(comandiMuro().mani.includes(attrezzo) ? attrezzo : vetro ? 'premi' : 'lancia'); else if (muro && n === 'scrivi') scegli(PENNE.includes(attrezzo) ? attrezzo : 'stecco'); else if (muro && n === 'strumenti') scegli(SUL_MURO.strumenti.includes(attrezzo) ? attrezzo : 'spalma'); else if (n !== 'materiali' && n !== 'giocattoli' && SCHEDE[n] && !SCHEDE[n].includes(attrezzo)) scegli(ultimo[n]); else if (n === 'giocattoli' && attrezzo !== 'gioco') scegli('gioco'); else if (n === 'decorazioni' && !['perline', 'brilli'].includes(attrezzo)) scegli('perline'); else apriScheda(n); }; });
document.querySelectorAll('#barra button').forEach(b => { b.onclick = () => b.dataset.a === 'svuota' ? svuota() : b.dataset.a === 'annulla' ? annulla() : b.dataset.a === 'liscia' ? liscia() : b.dataset.a === 'cambia' ? cambiaCam() : b.dataset.a === 'spegni' ? cam.ferma('scelta') : b.dataset.a === 'dosi' ? apriDosi() : b.dataset.a === 'ricette' ? apriRicette() : b.dataset.a === 'togli' ? togliGioco() : scegli(b.dataset.a); });
tela.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); try { tela.setPointerCapture(e.pointerId); } catch { /* puntatore già finito */ } finisciTasti(); giu(e.pointerId, e.clientX, e.clientY); });
tela.addEventListener('pointermove', e => muovi(e.pointerId, e.clientX, e.clientY));
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) tela.addEventListener(t, e => su(e.pointerId));
tela.addEventListener('contextmenu', e => e.preventDefault());
tela.addEventListener('wheel', e => { e.preventDefault(); scena.zoom = Math.min(1.7, Math.max(0.75, scena.zoom * Math.exp(-e.deltaY * 0.001))); }, { passive: false });

// Tastiera: un dito in più, mosso con le frecce.
const tasti = new Set(); let conTasti = null;
function finisciTasti() { if (conTasti) { su('tasti'); conTasti = null; $('#mira').hidden = true; } }
function tastiera(dt) {
  if (!conTasti) { const q = scena.proietta(0, 0.036, 0.01); conTasti = { x: q.x, y: q.y }; }
  const v = Math.min(innerWidth, innerHeight) * 0.42 * dt; conTasti.x += ((tasti.has('ArrowRight') ? 1 : 0) - (tasti.has('ArrowLeft') ? 1 : 0)) * v; conTasti.y += ((tasti.has('ArrowDown') ? 1 : 0) - (tasti.has('ArrowUp') ? 1 : 0)) * v;
  conTasti.x = Math.min(innerWidth - 5, Math.max(5, conTasti.x)); conTasti.y = Math.min(innerHeight - 5, Math.max(5, conTasti.y));
  const m = $('#mira'); m.hidden = !!punti.get('tasti') && document.documentElement.classList.contains('senza-comandi'); m.style.left = conTasti.x + 'px'; m.style.top = conTasti.y + 'px';
  if (tasti.has(' ')) { if (!punti.has('tasti')) giu('tasti', conTasti.x, conTasti.y); else muovi('tasti', conTasti.x, conTasti.y); } else if (punti.has('tasti')) su('tasti');
}
addEventListener('keydown', e => {
  if (!giocando || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  if (e.key.startsWith('Arrow') || e.key === ' ') { if (e.key === ' ' && e.target.matches?.('button,a')) { if (!conTasti) return; e.target.blur(); } e.preventDefault(); tasti.add(e.key); return; }
  if (e.repeat) return; const k = e.key.toLowerCase();
  if (k >= '0' && k <= '9') scegli(GESTI[(+k + 9) % 10]); else if (k === 'b') vaiSu((indice() + 1) % 6); else if (k === 'l') scegli('lancia'); else if (k === 'v') { if (!vetro) vaiSu(5); } else if (k === 't') scegli('gira'); else if (k === 'c') { if (muro) apriScheda('luce'); } else if (k === 'f') scegli('frusta'); else if (k === 'g') scegli('griglia'); else if (k === 'p') scegli('pennello'); else if (k === 'e') scegli('stecco'); else if (k === 'u') scegli('beccuccio'); else if (k === 'z') annulla(); else if (k === 'i') { if (!muro) apriDosi(); } else if (k === 'q') apriRicette(); else if (k === 'o') { if (!muro) scegli('gioco'); } else if (k === 'm') apriScheda('materiali'); else if (k === 'd') scegli('perline'); else if (k === 'r') ricomincia(); else if (k === 's') apriSuoni(); else if (k === 'escape') finisciTasti();
});
addEventListener('keyup', e => tasti.delete(e.key)); addEventListener('blur', () => { tasti.clear(); for (const k of [...punti.keys()]) su(k); });
function ricomincia() { if (muro) base(0); massa = null; azzera(); detto = { versa: 1 }; detto.partita = 'colla'; scegli('colla'); avvisa('Ciotola nuova. Tieni premuto per versare la colla.'); }

// ---- ciotola o piano di lavoro
function scriviBase() { $('#b-base').textContent = BASI[indice()]; $('#b-base').setAttribute('aria-label', `Contenitore: ${BASI[indice()].toLowerCase()}. Cambia`); document.querySelectorAll('#d-base [data-b]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.b === indice())); }
function base(p) { if (p !== 5) cam.ferma('uscita'); vetro = p === 5; muro = p >= 4; piatto = muro ? 1 : p; if (vetro) { scena.vetro = true; scena.preparaVetro(); } scena.vetro = vetro; mira3[0] = mira3[1] = 0; scena.gira = [0, 0]; scena.smalto = PARETI[salvo.dati.parete] || PARETI.Chiaro; sim.muro = quotaMuro(); scena.muro = muro; sim.piatto = scena.piatto = piatto; tema(); scriviBase(); }
// La massa e le decorazioni passano da un contenitore all'altro. Lo stampo vuoto o pieno di solo slime si riempie cella per cella.
function vaiSu(b) { const f = fatta; passaSu(b); if (piena(f)) fatta = f; }
function passaSu(b) {
  if (!giocando || b === indice()) return; const daMuro = muro; for (const k of [...punti.keys()]) su(k); scordaTratti(); coda = []; cucchiaio = null; mobili = {};
  for (const g of giochi) { g.preso = null; g.goccia = 0; g.y = 0.10; g.vx = g.vy = g.vz = 0; if (b > 1) { g.x *= 0.7; g.z *= 0.5; } }
  if (b > 3 && daMuro) { const c = indice(); base(b); if (vetro && occupate() < 40 && massa) stendi(); scegli(vetro ? 'gira' : 'lancia'); if (c !== b) avvisa(vetro ? 'Lo stesso slime, con la luce dietro. Trascina per girare la lastra.' : 'Lo stesso slime, sulle piastrelle.', 5); return; }
  if (b > 3) { // sul muro ci si porta una copia della massa: le manciate escono da lì
    const r0 = ric; massa = campione(scena, stat.dose || 0) || massa; if (massa && !massa.tinte) massa.tinte = [0, 1, 2].map(i => { const o = massa.pieni[Math.floor((i + 0.5) / 3 * massa.pieni.length)] * 4; return [0, 1, 2].map(e => Math.exp(-massa.col[o + e] / 255 * 1.6)); });
    azzera(); ric = r0; coda = []; base(b); if (vetro) { inMano = massa ? null : materiale; if (massa) stendi(); audio.di('raffica', 'spalmare', { forza: 0.6 }); scegli('gira'); avvisa('Trascina per girare la lastra. In Luce cambi lo sfondo.', 6); return; } inMano = massa ? null : materiale; audio.di('raffica', 'palmo', { forza: 0.6 }); scegli('lancia'); avvisa('Prendi una manciata e lanciala. Più svelto è il gesto, più forte è il lancio.', 6); return;
  }
  if (daMuro && occupate() < 40 && b !== 3 && massa) { const r0 = ric; base(b); azzera(); ric = r0; const come = cumulo('treccia', piatto), m = manciata(massa, LATO / massa.vx * 0.8); sim.aggiungi(particelle(come, sim.L.passo, dentroBase, (x, y, z) => ({ x, y, z, ...m(x * 0.6, y * 0.6, z * 0.6, 0, 0.02, 0) }))); scegli(b === 1 ? 'spalma' : b === 2 ? 'griglia' : 'premi'); avvisa('Ecco di nuovo la tua massa.'); return; }
  const c = scena.corpi; base(b);
  if (b === 3) { // ogni cella riceve uno dei materiali presenti, in proporzione a quanto ce n'era
    const q = Object.entries(insieme.q).filter(([k, v]) => MATERIALI[k] && v > 0.05), tot = q.reduce((t, [, v]) => t + v, 0), r = ric, gi = giochi; azzera(); ric = r; giochi = gi;
    if (q.length < 2) pronto(q[0]?.[0]); else { const celle = cumulo('palle', 3), resto = q.map(() => 0), gruppi = q.map(() => []); celle.sort(() => Math.random() - 0.5).forEach(o => { let i = 0; resto.forEach((_, k) => { resto[k] += q[k][1] / tot; if (resto[k] > resto[i]) i = k; }); resto[i]--; gruppi[i].push(o); }); q.forEach(([k], i) => sim.aggiungi(particelle(gruppi[i], sim.L.passo, dentroBase, ingrediente(k)))); insieme.q = Object.fromEntries(q.map(([k, v]) => [k, v / tot])); insieme.n = 1; }
  }
  else if (b !== 1 || daMuro) { sim.travasa(b, daMuro); if (b !== 1) for (let i = 0; i < scena.nCorpi; i++) { const o = i * 8, r = c[o + 3]; if (!(r > 0)) continue; if (b > 1) sim.bolla(i, Math.max(r - VASCA.x, Math.min(VASCA.x - r, c[o] * 0.76)), Math.min(0.12, PIANO.y + (c[o + 1] - PIANO.y) * 1.5), Math.max(r - VASCA.z, Math.min(VASCA.z - r, c[o + 2] * 0.54)), r); else { const l = Math.hypot(c[o], c[o + 2]), s = Math.min(l, 0.066 * (1 - Math.exp(-l / 0.05))), k = s / Math.max(l, 1e-5); sim.bolla(i, c[o] * k, Math.min(0.12, c[o + 1] + CY - Math.sqrt(CIOTOLA.R ** 2 - s * s) - PIANO.y + r * 0.3), c[o + 2] * k, r); } } }
  audio.di('raffica', 'palmo', { forza: 0.9 }); scegli(b === 1 ? 'spalma' : b === 2 ? 'griglia' : 'premi'); avvisa(['Tutto nella ciotola.', 'Trascina la spatola per spalmare.', 'Premi la griglia sulla massa.', 'Buca le celle una a una.'][b]);
}
// ---- telecamera: si chiede solo dopo un tocco, e si spegne appena non serve.
const cam = new Telecamera((si, perche) => {
  $('#cam').hidden = !si; pesa(); if (!si && scena.sfondo) { scena.sfondo.scegli(scena.nomeSfondo); if (perche === 'sfondo' || perche === 'persa') avvisa('Telecamera spenta. In Luce la riaccendi.', 5); } tema(); if (vetro) apriScheda(scheda);
}), MOTIVI = { negata: 'Senza permesso la telecamera resta spenta. Usa gli sfondi disegnati.', occupata: 'La telecamera è usata da un’altra app. Usa gli sfondi disegnati.', assente: 'Qui non trovo una telecamera. Usa gli sfondi disegnati.', una: 'C’è una sola telecamera.' };
function chiediCam() { $('#d-cam').showModal(); }
async function accendiCam(lato) {
  $('#d-cam').close(); if (!vetro) { const daMuro = muro; vaiSu(5); if (!daMuro && massa) { sim.vuota(); stendi(telo()); } }
  const e = await cam.accendi(lato); if (e) { if (MOTIVI[e]) avvisa(MOTIVI[e], 6); } else { scegli('premi'); apriScheda('luce'); avvisa('Guarda attraverso lo slime. Punta una luce o una finestra.', 6); }
}
let cambio = false; async function cambiaCam() { if (cambio) return; cambio = true; const e = await cam.cambia(); cambio = false; if (MOTIVI[e]) avvisa(MOTIVI[e], 5); }
$('#cam-dietro').onclick = () => accendiCam('environment'); $('#cam-davanti').onclick = () => accendiCam('user'); $('#b-attraverso').onclick = () => { $('#d-base').close(); chiediCam(); };
// Una parte della massa, stesa sulla lastra di vetro.
function stendi(forma = lastra()) { const m = manciata(massa, LATO / massa.vx * 0.9); sim.aggiungi(particelle(forma, sim.L.passo, dentroBase, (x, y, z) => ({ x, y, z, ...m(x * 0.55, y - 0.012, (z + 0.04) * 0.55) }))); }
$('#b-base').onclick = () => $('#d-base').showModal(); document.querySelectorAll('#d-base [data-b]').forEach(b => { b.onclick = () => { $('#d-base').close(); vaiSu(+b.dataset.b); }; });

// ---- finestra delle dosi
let dosi = { ...RICETTE.Detersivo };
function scriviDosi() {
  const R = calcola(dosi), pari = q => { const k = new Set([...Object.keys(q), ...Object.keys(dosi)]); return [...k].every(n => (q[n] || 0) === (dosi[n] || 0)); };
  $('#esito').innerHTML = ''; const b = document.createElement('b'); b.textContent = R.nome[0]; $('#esito').append(b, ' ' + R.nome[1]);
  document.querySelectorAll('#ricette button').forEach(e => e.setAttribute('aria-pressed', pari(RICETTE[e.textContent])));
  document.querySelectorAll('#dosi [data-i]').forEach(e => { const k = e.dataset.i, v = dosi[k] || 0; e.classList.toggle('zero', !v); e.querySelector('output').textContent = v ? quanto(k, v) : '–'; const [meno, piu] = e.querySelectorAll('button'); meno.disabled = !v; piu.disabled = v >= INGREDIENTI[k].max; });
  document.querySelectorAll('#coloreric button').forEach(e => e.setAttribute('aria-pressed', e.dataset.c === pigmentoRicetta));
  $('#versa').disabled = !R.ml; const piu = ric && !coda.length && occupate() > 40 && Object.keys(dosi).some(k => dosi[k] > (ric.dosi[k] || 0)) && !Object.keys(ric.dosi).some(k => (dosi[k] || 0) < ric.dosi[k]); $('#aggiungi').hidden = !piu;
}
for (const k in RICETTE) { const b = document.createElement('button'); b.textContent = k; b.onclick = () => { dosi = { ...RICETTE[k] }; scriviDosi(); }; $('#ricette').append(b); }
{ let g = ''; for (const [k, I] of Object.entries(INGREDIENTI)) {
  if (I.g !== g) { g = I.g; const h = document.createElement('h3'); h.textContent = g; $('#dosi').append(h); }
  const r = document.createElement('div'), n = document.createElement('span'), o = document.createElement('output'), cambia = s => { dosi[k] = Math.min(I.max, Math.max(0, s > 0 ? Math.floor((dosi[k] || 0) / I.passo + 1) * I.passo : Math.ceil((dosi[k] || 0) / I.passo - 1) * I.passo)); if (!dosi[k]) delete dosi[k]; scriviDosi(); }; r.dataset.i = k; n.textContent = I.n;
  const [m, p] = [['−', 'Meno', -1], ['+', 'Più', 1]].map(([t, d, s]) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-label', `${d}: ${I.n}`); b.onclick = () => cambia(s); return b; }); r.append(n, m, o, p); $('#dosi').append(r); } }
for (const [k, c] of [['', null], ...Object.entries(PIGMENTI)]) { const b = document.createElement('button'), p = document.createElement('span'); b.dataset.c = k; b.title = k || 'Nessun colore'; b.setAttribute('aria-label', b.title); p.style.background = c ? dipinto(c) : 'linear-gradient(135deg,#fff 46%,#b33 47%,#b33 53%,#fff 54%)'; b.append(p); b.onclick = () => { pigmentoRicetta = k; scriviDosi(); }; $('#coloreric').append(b); }
function apriDosi() { scriviDosi(); $('#d-dosi').showModal(); $('#d-dosi').scrollTop = 0; }
$('#versa').onclick = () => { $('#d-dosi').close(); if (piatto === 3) base(0); faiRicetta(dosi); avvisa('Verso gli ingredienti. Poi tocca a te mescolare.', 5); };
$('#aggiungi').onclick = () => { $('#d-dosi').close(); faiRicetta(dosi, ric.dosi); avvisa('Aggiungo quello che manca.', 4); };

// ---- ricettario: salva quello che c'è nella massa, lo riapre versando tutto di nuovo, lo cambia o lo elimina.
const FONTI = { MATERIALI, TINTE, PIGMENTI, PERLINE, BRILLI, GIOCHI, FORZE };
const crea = (t, testo = '', classe = '') => { const e = document.createElement(t); e.textContent = testo; if (classe) e.className = classe; return e; };
const tasto = (testo, fai, classe) => { const b = crea('button', testo, classe); b.onclick = fai; return b; };
function adesso() { const f = structuredClone(fatta); if (!piena(f) && muro && inMano) unisci(f, inMano, 0, 2); f.giochi = giochi.map(g => g.nome); return pulisci(f, FONTI); }
const PERCHE = { negata: 'Questo browser non lascia salvare nulla. Prova fuori dalla navigazione privata.', futura: 'Queste ricette vengono da una versione più nuova del gioco. Ricarica la pagina.', colma: `Il ricettario è pieno: ${MAX} ricette. Eliminane una.`, spazio: 'La memoria del browser è piena. Elimina qualche ricetta.' };
function dillo(t = '') { $('#ricnota').textContent = t; }
function tieni_(l, m = leggi(FONTI)) { if (m.negata) dillo(PERCHE.negata); else if (m.futura) dillo(PERCHE.futura); else if (l.length > MAX) dillo(PERCHE.colma); else if (!m.scrivi(l)) dillo(PERCHE.spazio); else return true; return false; }
// L'altra scheda può avere cambiato l'elenco: la ricetta si ritrova dal contenuto, non dal posto.
const trova = (l, r) => { const s = JSON.stringify(r); return l.findIndex(q => JSON.stringify(q) === s); };
const contenutoDi = r => [...Object.entries(r.dosi).map(([k, v]) => `${INGREDIENTI[k].n.toLowerCase()} ${quanto(k, v)}`), ...new Set(r.mat.map(m => m[0].toLowerCase())), ...Object.keys(r.colla).map(k => `colla ${k.toLowerCase()}`), ...[r.colore, ...Object.keys(r.gocce)].filter(Boolean).map(k => `colore ${k.toLowerCase()}`), ...Object.keys(r.perle).map(k => 'perline: ' + k.toLowerCase()), ...Object.keys(r.brilli).map(k => k.toLowerCase()), ...r.giochi.map(k => k.toLowerCase())].join(', ');
const quadro = (r, l = 96) => { const c = document.createElement('canvas'); c.width = c.height = l * Math.min(2, Math.ceil(devicePixelRatio || 1)); c.setAttribute('aria-hidden', 'true'); disegna(c, r, FONTI); return c; };
function apriRicette() { for (const k of [...punti.keys()]) su(k); dillo(); elenco(); if (!$('#d-ricette').open) $('#d-ricette').showModal(); $('#d-ricette').scrollTop = 0; }
function elenco() {
  const m = leggi(FONTI), n = nomi(m.l), ora = adesso(); if (m.negata) dillo(PERCHE.negata); else if (m.futura) dillo(PERCHE.futura); else if (m.guaste) dillo('Alcune ricette erano rovinate. Ho tenuto quelle leggibili.');
  const salva = tasto('Salva questo slime', () => { const m = leggi(FONTI); if (tieni_([...m.l, ora], m)) { elenco(); dillo(`Salvata: ${nomi([...m.l, ora]).at(-1)}.`); audio.di('raffica', 'palmo', { forza: 0.5 }); } }, 'primo'); salva.disabled = !ora || coda.length > 0 || m.negata || m.futura;
  const testa = crea('div', '', 'fatta'); if (ora) testa.append(quadro(ora)); const d = crea('div'); d.append(crea('b', ora ? nomi([...m.l, ora]).at(-1) : 'Niente da salvare'), crea('small', ora ? contenutoDi(ora) : 'Prepara uno slime, poi torna qui.'), salva); testa.append(d);
  const righe = m.l.map((r, i) => { const a = crea('article'), d = crea('div'), b = crea('div', '', 'gettoni'); a.dataset.nome = n[i]; d.append(crea('b', n[i]), crea('small', contenutoDi(r)), b); a.append(quadro(r), d);
    const normali = () => b.replaceChildren(tasto('Apri', () => { $('#d-ricette').close(); apriRicetta(r, n[i]); }), tasto('Modifica', () => modifica(r)), tasto('Elimina', () => { b.replaceChildren(tasto('Elimina davvero', () => { const m = leggi(FONTI), p = trova(m.l, r); if (p < 0 || tieni_(m.l.toSpliced(p, 1), m)) { elenco(); dillo(`Eliminata: ${n[i]}.`); $('#d-ricette .chiudi').focus(); } }, 'pericolo'), tasto('Tieni', () => { normali(); b.lastChild.focus(); })); b.lastChild.focus(); })); normali(); return a; }).reverse();
  const file = crea('input'); file.type = 'file'; file.accept = '.json,application/json'; file.hidden = true; file.onchange = async () => { const f = file.files[0]; if (!f) return; const l = f.size < 300000 ? importa(await f.text().catch(() => ''), FONTI) : null; if (!l?.length) { dillo('In questo file non trovo ricette di Pastrocchio.'); return; } const m = leggi(FONTI), nuove = l.filter(r => trova(m.l, r) < 0), posto = nuove.slice(0, MAX - m.l.length); if (!nuove.length) dillo('Queste ricette ci sono già.'); else if (!posto.length) dillo(PERCHE.colma); else if (tieni_([...m.l, ...posto], m)) { elenco(); dillo(posto.length < nuove.length ? `Aggiunte ${posto.length} ricette su ${nuove.length}: il ricettario è pieno.` : posto.length > 1 ? `Aggiunte ${posto.length} ricette.` : 'Aggiunta una ricetta.'); } };
  const fuori = tasto('Esporta in un file', () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([esporta(leggi(FONTI).l)], { type: 'application/json' })); a.href = u; a.download = 'pastrocchio-ricette.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }), dentro_ = tasto('Importa', () => file.click()); fuori.disabled = !m.l.length; dentro_.disabled = m.negata || m.futura; const piede = crea('div', '', 'gettoni'); piede.append(fuori, dentro_, file);
  $('#ricettario').replaceChildren(testa, ...(righe.length ? [crea('h3', 'Le tue ricette'), ...righe] : []), crea('h3', 'File'), piede, crea('p', 'Le ricette restano in questo browser. Se cancelli i dati del sito, spariscono.', 'nota'));
}
// Modifica: ogni cosa ha meno e più. In fondo si aggiunge altro.
function modifica(vecchia, r = structuredClone(vecchia)) {
  const righe = [], riga = (nome, valore, meno, piu, pieno) => { const e = crea('div', '', 'riga2'), [a, b] = [['−', 'Meno', meno], ['+', 'Più', piu]].map(([t, d, f]) => { const b = tasto(t, () => { f(); modifica(vecchia, r); const uguale = [...document.querySelectorAll('#ricettario [aria-label]')].find(x => x.getAttribute('aria-label') === `${d}: ${nome}`); (uguale && !uguale.disabled ? uguale : $('#ricettario select')).focus({ preventScroll: true }); }); b.setAttribute('aria-label', `${d}: ${nome}`); return b; }); b.disabled = pieno; e.append(crea('span', nome), a, crea('output', valore), b); righe.push(e); };
  const conto = (o, k, passo, max, nome, dice) => riga(nome, dice, () => { o[k] -= passo; if (o[k] < 1) delete o[k]; }, () => { o[k] = Math.min(max, o[k] + passo); }, o[k] >= max);
  for (const [k, v] of Object.entries(r.dosi)) { const I = INGREDIENTI[k]; riga(I.n, quanto(k, v), () => { r.dosi[k] = v - I.passo; if (r.dosi[k] <= 0) delete r.dosi[k]; }, () => { r.dosi[k] = Math.min(I.max, v + I.passo); }, v >= I.max); }
  for (const m of r.mat) { const c = MATERIALI[m[0]].c[m[1]], t = [...new Set(c)].join(', ').toLowerCase(); riga(m[0] + (MATERIALI[m[0]].c.length > 1 ? ` (${t})` : ''), m[2] > 1 ? m[2] + ' porzioni' : '1 porzione', () => { if (!--m[2]) r.mat.splice(r.mat.indexOf(m), 1); }, () => m[2]++, m[2] >= LIMITI.mat); }
  for (const k in r.colla) conto(r.colla, k, 20, LIMITI.colla, 'Colla ' + k.toLowerCase(), Math.round(r.colla[k]) + ' ml'); for (const k in r.gocce) conto(r.gocce, k, 3, LIMITI.gocce, 'Colore ' + k.toLowerCase(), r.gocce[k] + ' gocce'); if (r.att) conto(r, 'att', 3, LIMITI.att, 'Attivatore', r.att + ' gocce'); r.att ||= 0;
  for (const k in r.perle) conto(r.perle, k, k === 'Sfere grandi' ? 2 : 15, LIMITI.perle, 'Perline: ' + k.toLowerCase(), String(r.perle[k])); for (const k in r.brilli) conto(r.brilli, k, 2, LIMITI.brilli, k, r.brilli[k] + ' pizzichi'); r.giochi.forEach((g, i) => riga(g, 'uno', () => r.giochi.splice(i, 1), () => {}, true));
  const colori = []; if (calcola(r.dosi).ml) { const c = crea('select'); c.setAttribute('aria-label', 'Colore della ricetta'); c.append(new Option('Nessun colore', '')); for (const k in PIGMENTI) c.append(new Option(k, k)); c.value = r.colore; c.onchange = () => { r.colore = c.value; modifica(vecchia, r); }; const f = crea('select'); f.setAttribute('aria-label', 'Quanto colore'); for (const k in FORZE) f.append(new Option(k, k)); f.value = r.forza; f.onchange = () => { r.forza = f.value; modifica(vecchia, r); }; const e = crea('div', '', 'gettoni'); e.append(c, f); colori.push(crea('h3', 'Colore della ricetta'), e); }
  const s = crea('select'); s.setAttribute('aria-label', 'Aggiungi'); s.append(new Option('Aggiungi…', '')); const voci_ = (g, l, fai) => { const e = document.createElement('optgroup'); e.label = g; for (const k of l) { const o = new Option(k[1], g + k[0]); o.fai = () => fai(k[0]); e.append(o); } if (l.length) s.append(e); };
  voci_('Ingredienti', Object.entries(INGREDIENTI).filter(([k]) => !r.dosi[k]).map(([k, I]) => [k, I.n]), k => { r.dosi[k] = Math.max(INGREDIENTI[k].passo, INGREDIENTI[k].g === 'Colla' ? 120 : 0); });
  if (r.mat.length < 8) voci_('Materiali', Object.entries(MATERIALI).flatMap(([k, M]) => M.c.map((c, g) => [k + '|' + g, k + (M.c.length > 1 ? ` (${[...new Set(c)].join(', ').toLowerCase()})` : '')])).filter(([k]) => !r.mat.some(m => m[0] + '|' + m[1] === k)), k => { const [a, g] = k.split('|'); unisci(r, a, +g); });
  voci_('Gocce di colore', Object.keys(PIGMENTI).filter(k => !r.gocce[k]).map(k => [k, k]), k => { r.gocce[k] = 9; }); voci_('Perline', Object.keys(PERLINE).filter(k => !r.perle[k]).map(k => [k, k]), k => { r.perle[k] = k === 'Sfere grandi' ? 6 : 45; }); voci_('Brillantini', Object.keys(BRILLI).filter(k => !r.brilli[k]).map(k => [k, k]), k => { r.brilli[k] = 8; }); if (r.giochi.length < LIMITI.giochi) voci_('Giocattoli', Object.keys(GIOCHI).map(k => [k, k]), k => r.giochi.push(k)); if (!r.att) voci_('Attivatore a gocce', [['att', 'Attivatore']], () => { r.att = 9; });
  s.onchange = () => { s.selectedOptions[0].fai?.(); modifica(vecchia, r); $('#ricettario select[aria-label=Aggiungi]').focus({ preventScroll: true }); };
  const buona = pulisci(r, FONTI), testa = crea('div', '', 'fatta'), d = crea('div'); if (buona) testa.append(quadro(buona)); d.append(crea('b', buona ? nomi([buona])[0] : 'Manca lo slime'), crea('small', buona ? 'Il nome cambia con il contenuto.' : 'Aggiungi un materiale o la colla.')); testa.append(d);
  const conserva = copia => () => { const m = leggi(FONTI), p = copia ? -1 : trova(m.l, vecchia); if (tieni_(p < 0 ? [...m.l, buona] : m.l.with(p, buona), m)) { elenco(); dillo('Ricetta salvata.'); $('#d-ricette').scrollTop = 0; } }, piede = crea('div', '', 'fondo'), si = tasto('Salva', conserva(0), 'primo'), copia = tasto('Salva copia', conserva(1)); si.disabled = copia.disabled = !buona; piede.append(tasto('Lascia stare', () => { dillo(); elenco(); }), copia, si); const su_ = $('#d-ricette').scrollTop; dillo(); $('#ricettario').replaceChildren(testa, ...righe, s, ...colori, piede); $('#d-ricette').scrollTop = su_;
}
// Riapre una ricetta: prima le dosi e i materiali, poi colore, attivatore, decorazioni e giocattoli.
function apriRicetta(r, nome) {
  if (muro || piatto === 3) { base(0); scegli('premi'); } massa = null; pigmentoRicetta = r.colore; forzaColore = r.forza; for (const o of $('#forzacol').children) o.setAttribute('aria-pressed', o.textContent === forzaColore);
  if (calcola(r.dosi).ml) { dosi = { ...r.dosi }; faiRicetta(dosi); } else azzera(); const decoro = f => coda.push({ ric: 1, t: 0, decoro: f }), giro_ = (i, R) => [Math.cos(i * 2.4) * R * Math.sqrt((i % 13 + 0.5) / 13), Math.sin(i * 2.4) * R * Math.sqrt((i % 13 + 0.5) / 13)], R0 = piatto > 1 ? 0.034 : 0.044;
  const ogni = (q, dt, s) => { q.conto = (q.conto || 0) + dt; if (q.conto < s) return false; q.conto = 0; q.i = (q.i ?? -1) + 1; return true; };
  for (const [k, ml] of Object.entries(r.colla)) decoro((q, dt) => { q.ml ??= 0; if (q.ml >= ml || !posti()) return true; colla = k; const a = q.t * 6; q.ml += Math.max(0.01, versa(dt, { x: 0.02 * Math.cos(a), z: 0.02 * Math.sin(a) }) * sim.L.passo ** 3 * 1e6); return false; });
  const nuda = !ric && !Object.keys(r.colla).length;
  r.mat.forEach(([k, g, n], j) => { // la prima, se non c'è altro, arriva come cumulo intero e vale due porzioni
    const intera = !j && nuda, colori = () => { giri[k] = g - 1; return true; }; if (intera) decoro(() => { colori(); pronto(k); suonaArrivo(k, 0); return true; }); for (let i = intera ? 2 : 0; i < n; i++) { decoro(colori); coda.push({ k, t: 0 }); }
  });
  const versate = (o, tipo) => { for (const [k, n] of Object.entries(o)) decoro((q, dt) => { if (ogni(q, dt, 0.05)) { if (q.i >= n) return gocce.length === 0; const [x, z] = giro_(q.i, R0); gocce.push({ x, z, y: 0.125, v: 0.4, tipo, col: PIGMENTI[k] }); if (tipo === 'attivatore') fatta.att++; else piu(fatta.gocce, k, 1, LIMITI.gocce); } return false; }); };
  versate(r.gocce, 'pigmento'); if (r.att) versate({ att: r.att }, 'attivatore');
  const con = (a, f) => { const prima = attrezzo; attrezzo = a; f(); attrezzo = prima; };
  for (const [k, n] of Object.entries(r.perle)) decoro((q, dt) => { if (ogni(q, dt, 0.05)) { if ((fatta.perle[k] || 0) >= n || q.i > n) return true; perle = k; const [x, z] = giro_(q.i, R0); con('perline', () => lascia({ x, z })); } return false; });
  for (const [k, n] of Object.entries(r.brilli)) decoro((q, dt) => { if (ogni(q, dt, 0.07)) { if ((fatta.brilli[k] || 0) >= n || q.i > n * 3) return true; brillo = k; const [x, z] = giro_(q.i, R0 * 0.8); con('brilli', () => lascia({ x, z })); } return false; });
  r.giochi.forEach((g, i) => decoro((q, dt) => { if (!q.via) { q.via = 1; const a = i * 1.57 + 0.6, R = piatto > 1 ? 0.024 : 0.03; giochi.push({ nome: g, x: Math.cos(a) * R, y: 0.10, z: Math.sin(a) * R, vx: 0, vy: 0, vz: 0, giro: 0.7 + Math.random() * 1.5, dir: Math.random() * 6.28, tilt: 0.1, cade: 0.3 + Math.random() * 0.9, f: 0 }); } return q.t > 0.35; }));
  decoro(() => { fatta = structuredClone(r); return true; }); avvisa(`${nome}. Rimetto tutto insieme.`, 4);
}

// ---- finestre
function apriSuoni() {
  audio.accendi().then(() => { voci(); $('#latenza').textContent = audio.c ? `Ritardo dichiarato dal dispositivo: ${Math.round(audio.latenza)} ms.` : 'Questo browser non ha il suono.'; }); $('#volume').value = audio.volume; $('#d-suoni').showModal();
}
for (const [n, ...c] of SUONI) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => audio.accendi().then(() => audio.di(...c)); $('#prove').append(b); }
function voci() {
  $('#voci').replaceChildren(...Object.entries(VOCI).map(([k, n]) => {
    const d = document.createElement('div'), q = audio.registrazioni[k]; d.className = 'voce';
    const b = document.createElement('b'), s = document.createElement('small'), l = document.createElement('label'), i = document.createElement('input'); b.textContent = n; s.textContent = q ? `${q} schiocchi dalla tua registrazione` : 'suono del gioco'; b.append(s); l.append(q ? 'Cambia' : 'Carica', i); i.type = 'file'; i.accept = 'audio/*'; i.setAttribute('aria-label', 'Registrazione: ' + n);
    i.onchange = async () => { if (!i.files[0]) return; s.textContent = 'Leggo il file…'; try { await audio.carica(k, i.files[0]); voci(); } catch { s.textContent = 'Nessuno schiocco trovato in questo file.'; } };
    d.append(b); if (q) { const t = document.createElement('button'); t.textContent = 'Togli'; t.onclick = () => audio.togli(k).then(voci); d.append(t); } d.append(l); return d;
  }));
}
$('#volume').oninput = e => { audio.imposta(+e.target.value); salvo.dati.volume = +e.target.value; salvo.scrivi(); };
$('#b-suoni').onclick = apriSuoni; $('#b-info').onclick = () => $('#d-info').showModal(); $('#nuova').onclick = () => { $('#d-info').close(); ricomincia(); };
document.querySelectorAll('dialog').forEach(d => { d.querySelector('.chiudi').onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close(); }); });
$('#dettaglio').value = salvo.dati.dettaglio;
$('#dettaglio').onchange = async e => { salvo.dati.dettaglio = e.target.value; salvo.scrivi(); inProva = true; await prepara(e.target.value); inProva = false; };

// ---- avvio: mentre si legge il benvenuto la ciotola è già lì, e si misura quanto regge il dispositivo
let inProva = true;
// In automatico si scende di un gradino finché la simulazione sta al passo del tempo vero.
async function prepara(come) {
  const misura = async () => { for (let i = 0; i < 4; i++) await unPasso(1 / 60); const t = performance.now(); for (let i = 0; i < 12; i++) await unPasso(1 / 60); return (performance.now() - t) / 12; };
  await nuovaSim(come); pronto(); simMs = await misura();
  if (come === 'auto') for (const giu of ['medio', 'basso']) if (sim.livello !== 'cpu' && simMs > 24 && LIVELLI[giu].nx < sim.L.nx) { await nuovaSim(giu); pronto(); simMs = await misura(); }
}
async function avvia() {
  try { scena = new Scena(tela); } catch { $('#carico').textContent = 'Questo browser non ha WebGL2. Prova con una versione recente di Chrome, Edge, Firefox o Safari.'; return; }
  scena.nomeSfondo = salvo.dati.sfondo in SFONDI ? salvo.dati.sfondo : salvo.dati.sfondo = 'Lampada'; scena.camera(tela.clientWidth, tela.clientHeight); scegli('premi');
  await prepara(salvo.dati.dettaglio);
  for (let i = 0; i < 14; i++) await unPasso(1 / 60);
  inProva = false; ciclo(fotogramma);
  $('#carico').textContent = 'Un laboratorio di slime. Impasta, tira, buca le bolle e ascolta.'; $('#pronto').hidden = $('#alpiano').hidden = $('#dacolla').hidden = false; $('#pronto').focus({ preventScroll: true });
}
function comincia(come) { audio.accendi(); $('#inizio').hidden = true; $('footer').hidden = $('#stato').hidden = $('#b-base').hidden = false; giocando = true; scriviBase(); detto.partita = come; if (come === 'colla') { azzera(); detto.versa = 1; scegli('colla'); avvisa('Tieni premuto sulla ciotola per versare la colla.', 6); } else if (come === 'piano') { scegli('spalma'); avvisa('Trascina la spatola per spalmare.', 6); } else avvisa('Premi e trascina. Con due dita tiri.', 6); }
$('#pronto').onclick = () => comincia('pronto'); $('#alpiano').onclick = () => { base(1); azzera(); pronto(); comincia('piano'); }; $('#dacolla').onclick = () => comincia('colla');
$('#schede').hidden = false;
comandi({ dove: 'header', nascondi: 'header,footer,#stato,#avviso,#mira', attivo: () => giocando });
// Per le prove automatiche.
window.pastrocchio = { get fatta() { return fatta; }, get coda() { return coda.length; }, adesso, apriRicette, apriRicetta, cam, liscia, annulla, get sim() { return sim; }, get scena() { return scena; }, get stat() { return stat; }, get simMs() { return simMs; }, get bolle() { return bolle.filter(Boolean).length; }, get voli() { return voli; }, get massa() { return massa; }, get muro() { return muro; }, set inMano(k) { inMano = k; }, fili, audio, punti, gonfia, scoppia, scegli, apriScheda, aggiungiMateriale, svuota, vaiSu, faiRicetta, apriDosi, get giochi() { return giochi; }, get gocceVelo() { return gocceVelo; }, get ric() { return ric; }, get piatto() { return piatto; }, get mobili() { return mobili; }, get insieme() { return insieme; }, get coda() { return coda.length; }, get cucchiaio() { return cucchiaio; }, occupate, MATERIALI, LIVELLI };
avvia().catch(e => { console.error(e); $('#carico').textContent = 'Qualcosa non è partito: ' + e.message; });
