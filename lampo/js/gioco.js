import { creaGL, seContestoPerso } from './motore/gl.js';
import { Qualita } from './motore/qualita.js';
import { ciclo } from './motore/ciclo.js';
import { archivio } from './motore/salva.js';
import { comandi } from './motore/comandi.js';
import { Tecniche } from './motore/tecniche.js';
import { RT, lancio } from './fisica.js';
import { SITI, CASI } from './siti.js';
import { scoppio } from './evento.js';
import { Rilievo } from './rilievo.js';
import { Campo } from './campo.js';
import { Suolo } from './suolo.js';
import { materiali } from './motore/materiali.js';
import { Scena, Tabella, rumore3D, rumoreNubi, vista, immagine } from './scena.js';
import { Citta } from './citta.js';
import { Case, sbuffiCasa } from './casa.js';
import { Alberi } from './alberi.js';
import { Mezzi } from './mezzi.js';
import { monumenti, monumenti1945, flotta, CANALI } from './monumenti.js';
import { Sbuffi } from './sbuffi.js';
import { Mappa } from './mappa.js';
import { Foto, FOTO, apre } from './foto.js';
import { Pennacchio } from './pennacchio.js';
import { copione, VISTE } from './regia.js';
import { Audio_ } from './audio.js';

const $ = s => document.getElementById(s), { sin, cos, min, max, hypot, atan2, exp, PI, abs, sqrt, log, tan, floor } = Math;
const lim = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, liscio = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const tela = document.querySelector('canvas'), arch = archivio('lampo-v2', { dettaglio: 'auto', pellicola: false, attenua: matchMedia('(prefers-reduced-motion: reduce)').matches, mappa: false, tecniche: {} }), chiede = new URLSearchParams(location.search);
const ctx = creaGL(tela);
if (!ctx || !ctx.gl.getExtension('EXT_color_buffer_float')) { $('attesa').textContent = 'Questo dispositivo non ha la grafica necessaria: serve WebGL 2 in virgola mobile.'; throw new Error('WebGL2'); }
const gl = ctx.gl, piccolo = matchMedia('(pointer:coarse)').matches || min(screen.width, screen.height) < 700;
const LIVELLI = {
  ultra: { maglia: 120, passi: 120, nube: 0.85, massi: 12000, cumuli: 32, aria: 24, px: 2, citta: 14000, pezzi: 420, alberi: 2600, ombra: 4096 },
  alta: { maglia: 96, passi: 84, nube: 0.66, massi: 9000, cumuli: 22, aria: 18, px: 1.5, citta: 9000, pezzi: 260, alberi: 1700, ombra: 2048 },
  media: { maglia: 72, passi: 60, nube: 0.5, massi: 6000, cumuli: 16, aria: 14, px: 1.3, citta: 6000, pezzi: 130, alberi: 1000, ombra: 2048 },
  bassa: { maglia: 52, passi: 40, nube: 0.4, massi: 2500, cumuli: 10, aria: 10, px: 1.15, citta: 1800, pezzi: 30, alberi: 0, ombra: 1024 },
};
// Ogni tecnica ha il suo interruttore. Il numero nel profilo è quanto lavora: campioni, passi, oppure 1.
const TECNICHE = {
  antialias: { nome: 'Antialias temporale', nota: 'Bordi puliti e dettaglio ricostruito su più fotogrammi' }, ombre: { nome: 'Ombre morbide dei palazzi', nota: 'Penombra secondo il diametro vero del Sole' }, contatto: { nome: 'Ombre di contatto', nota: 'Anche quelle gettate dalla palla di fuoco' },
  occlusione: { nome: 'Occlusione ambientale', nota: 'Scurisce strade strette e fessure' }, rimbalzo: { nome: 'Luce rimbalzata', nota: 'Primo rimbalzo della luce tra superfici visibili' }, riflessi: { nome: 'Riflessi su mare e vetri', nota: 'Scena e nube riflesse, oltre al cielo' },
  foto: { nome: 'Texture fotografiche e rilievo', nota: 'Colore, normal map e ruvidità da materiali veri' }, anisotropo: { nome: 'Filtro anisotropico', nota: 'Superfici nitide anche viste di taglio' },
  nubi: { nome: 'Ombre dentro il fumo', nota: 'Ogni lobo della nube fa ombra a quelli vicini' },
  raggi: { nome: 'Raggi d’ombra nell’aria', nota: 'La nube fa ombra nella foschia' }, cumuli: { nome: 'Nuvole volumetriche', nota: 'Cumuli bassi sul mare' }, rilievi: { nome: 'Dettaglio dei materiali', nota: 'Irregolarità fini del terreno' },
  esposizione: { nome: 'Esposizione automatica', nota: 'Misura la luce come una macchina fotografica' }, bagliore: { nome: 'Alone delle luci forti' }, nitidezza: { nome: 'Nitidezza' },
};
const PROFILI = {
  bassa: { antialias: 0, foto: 1, anisotropo: 2, nubi: 1, ombre: 0, contatto: 0, occlusione: 0, rimbalzo: 0, riflessi: 0, raggi: 0, cumuli: 10, rilievi: 1, esposizione: 1, bagliore: 1, nitidezza: 1 },
  media: { antialias: 1, foto: 1, anisotropo: 4, nubi: 2, ombre: 6, contatto: 6, occlusione: 6, rimbalzo: 0, riflessi: 12, raggi: 1, cumuli: 16, rilievi: 1, esposizione: 1, bagliore: 1, nitidezza: 1 },
  alta: { antialias: 1, foto: 1, anisotropo: 8, nubi: 3, ombre: 10, contatto: 10, occlusione: 12, rimbalzo: 12, riflessi: 20, raggi: 1, cumuli: 22, rilievi: 1, esposizione: 1, bagliore: 1, nitidezza: 1 },
  ultra: { antialias: 1, foto: 1, anisotropo: 16, nubi: 4, ombre: 16, contatto: 16, occlusione: 20, rimbalzo: 20, riflessi: 36, raggi: 1, cumuli: 32, rilievi: 1, esposizione: 1, bagliore: 1, nitidezza: 1 },
};
const tecniche = new Tecniche(TECNICHE, PROFILI, 'media', arch.dati.tecniche ||= {});
function nomeScheda() { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; }
const scegliLivello = () => { const d = chiede.get('dettaglio') || arch.dati.dettaglio; if (LIVELLI[d]) return d; const r = sessionStorage.getItem('lampo-livello'); const g = nomeScheda(); return LIVELLI[r] ? r : piccolo ? (/Adreno.*[78]\d\d|Immortalis|Xclipse|Apple GPU/i.test(g) ? 'media' : 'bassa') : /RTX|Radeon RX|Apple M|Arc/i.test(g) ? 'alta' : 'media'; };

let mat, liv, D, rum, rumN, ril, campo, scena, quali, citta, case_, alberi, mezzi, sbuffi, scarico, globo, nuvole, regione, vuota, tProf, tLanci, pronto = false, serie = 0;
const suono = new Audio_();
// t è il tempo dell'evento, zero allo scoppio; u è il tempo guardato, quello della barra: la scena dipende solo da t e si può scorrere avanti e indietro.
let caso = CASI[0], sito = SITI.newyork, S = null, suoloE = null, t = -5, u = 0, pausa = false, ritmo = 0, K = null, tab = [], giri = 0, boato = 1e9, scossa = 0, esp = 1, film = null, vistaK = 'Regia', meno = false, posa = null, attesaFoto = false;
let sole = {}, soleVecchio = '';
const val = id => +$(id).value;

async function costruisci() {
  liv = scegliLivello(); D = LIVELLI[liv]; tecniche.usa(liv); rifaiCaselle(); rum = rumore3D(gl); rumN = rumoreNubi(gl, { bassa: 64, media: 96, alta: 128, ultra: 128 }[liv]); ril = new Rilievo(gl); campo = new Campo(gl); scena = new Scena(ctx, D); citta = new Citta(gl, D.citta, D.pezzi); case_ = new Case(gl); alberi = new Alberi(gl, D.alberi); mezzi = new Mezzi(gl); mat = await materiali(gl, { colore: 'dati/materia.webp', rilievi: 'dati/rilievi.webp', strati: 14, lato: liv === 'bassa' ? 256 : 512 }); mezzi.mat = mat; citta.mat = mat; sbuffi = new Sbuffi(gl); sbuffi.passi = { bassa: 2, media: 3, alta: 4, ultra: 6 }[liv]; scarico = new Pennacchio(gl);
  tProf = new Tabella(gl, 512, 1, true); tLanci = new Tabella(gl, 64, 1); vuota = new Tabella(gl, 1, 1); vuota.manda(); quali = new Qualita(gl, { min: 0.45, max: 1, inizio: piccolo ? 0.7 : 0.9 });
  [globo, nuvole] = await Promise.all([immagine(gl, `dati/globo${liv === 'bassa' ? '-p' : ''}.webp`), immagine(gl, 'dati/nuvole.webp')]);
}
// ---------- il luogo: lo sottomarino parte dall'oceano aperto, poi la scena passa al bersaglio
const SEGUE = { Regia: 1, 'Segui l’ordigno': 1 }, qui = () => film && film.altrove && t < film.altrove.fino && SEGUE[vistaK] ? film.altrove.sito : sito;
const suRil = () => qui() === sito && ril.sito === sito;
const altezza = (x, z) => { if (qui() !== sito) return 0; const h = ril.sito === sito ? ril.altezza(x, z) : 0, r = hypot(x, z), R = suoloE ? suoloE.raggio(t) : 0; return h * (R > 1 && !S.cratere?.acqua ? liscio(0.55, 1.25, r / R) : 1) + (suoloE && t > 0 ? suoloE.altezza(r) : 0); };

// ---------- sole
function calcolaSole() {
  const s0 = qui(), h = val('ora'), f = s0.lat * PI / 180, d = 23.44 * PI / 180 * sin(2 * PI * (s0.giorno - 80) / 365), H = (h - 12) * PI / 12;
  const s = [-cos(d) * sin(H), sin(f) * sin(d) + cos(f) * cos(d) * cos(H), -(cos(f) * sin(d) - sin(f) * cos(d) * cos(H))], notte = liscio(0, -0.2, s[1]);
  sole = { dir: s, notte, esp: 0.62 * exp(mix(0, 3.0, notte) + 0.75 * liscio(0.35, 0, s[1]) * (1 - notte)) * (s0.neve ? 0.72 : 1) };
}
const geo = s => { const a = s.lat * PI / 180, o = s.lon * PI / 180, E = [-sin(o), cos(o), 0], U = [cos(a) * cos(o), cos(a) * sin(o), sin(a)], N = [-sin(a) * cos(o), -sin(a) * sin(o), cos(a)]; return [...E, ...U, ...N.map(v => -v)]; };

// ---------- tempo: reale allo scoppio, poi sempre più svelto perché la nube impiega minuti a salire
function tempi() {
  const v = x => x < 0 ? film.passo(x) : S.casa && x > S.casa.arrivo - 0.12 && x < S.casa.arrivo + 1.5 ? 0.2 : x < 12 || S.dopo && x >= S.dopo ? 1 : x / 12; tab = [[0, film.da]]; let x = film.da, w = 0; while (x < S.dura) { const h = 0.05 * (x < 0 ? 1 : 1), r = v(x); let n = x + h * r; if (x < 0 && n > 0) n = 0; w += (n - x) / r; x = n; tab.push([w, x]); } S.durata = w; $('barra').max = w; const z = tab.find(a => a[1] >= 0); S.uZero = z[0]; $('barra').style.setProperty('--zero', z[0] / w * 100 + '%');
}
const cercaT = (k, v) => { let a = 0, b = tab.length - 1; if (v >= tab[b][k]) return tab[b]; while (b - a > 1) { const m = (a + b) >> 1; tab[m][k] > v ? b = m : a = m; } const f = lim((v - tab[a][k]) / max(tab[b][k] - tab[a][k], 1e-9)); return [mix(tab[a][0], tab[b][0], f), mix(tab[a][1], tab[b][1], f)]; };
function vaiU(w) { [u, t] = cercaT(0, lim(w, 0, S.durata)); }
function vaiT(w) { [u, t] = cercaT(1, w); }

// ---------- evento
const parametri = () => ({ ...caso, kt: 10 ** val('potenza'), quota: caso.modo === 'aria' ? val('quota') : caso.quota });
function prepara() {
  const c = parametri(); S = scoppio(c, sito); S.caso = c; suoloE = new Suolo(S, tProf); S.dura = (c.modo === 'acqua' ? 240 : c.modo === 'terra' ? 360 : c.kt > 500 ? 600 : 720) + S.tP * 0.5; S.dopo = sito.citta && S.case_ > 300 ? S.dura : 0; if (S.dopo) S.dura += 32;
  for (let i = 0; i < 64; i++) tLanci.d[i * 4] = S.cratere ? lancio(S.cratere, (i + 0.5) / 64 * S.cratere.Dt / 2) * (c.modo === 'terra' ? 1.25 : 1) : 0; tLanci.manda();
  S.casa = trovaCasa(); scaldaCase(); if (!posa) $('pellicola').checked = S.casa?.sola ? true : arch.dati.pellicola; film = copione(S, sito, { altezza: (x, z) => ril.altezza(x, z), $ }); tempi(); campo.avvia({ kt: c.kt, quota: c.quota, modo: c.modo, umido: sito.umido, base: sito.base, secco: sito.secco, tropopausa: sito.tropo, polvere: sito.sabbia });
  etichette(); aggiornaViste(); scenaPrima = '-'; boato = 1e9; if (scena) scena.nuova = true; cerca = 0;
}
function daCapo() { vaiU(0); pausa = false; scena.nuova = true; scossa = 0; $('pausa').textContent = 'Ⅱ'; }
// La casa da guardare da vicino: quella di prova del 1953, oppure nelle città del 1945 una con la visuale libera, dove l'onda ha ancora circa 5 psi.
function trovaCasa() {
  if (S.coperto || ril.sito !== sito) return null;
  if (sito.casa) { const [a, d] = sito.casa, e = [sin(a), cos(a)], x = e[0] * d, z = e[1] * d, g = ril.altezza(x, z), f = 46 * PI / 180, D = 40, q = [x + (-e[0] * cos(f) - e[1] * sin(f)) * D, z + (-e[1] * cos(f) + e[0] * sin(f)) * D]; return { sola: 1, x, z, suolo: g, angolo: atan2(-e[0], e[1]), q, h: 12.5, verso: [x + e[1] * 1.5 + e[0] * 2.5, g + 3.6, z - e[0] * 1.5 + e[1] * 2.5], fov: 27, arrivo: S.fronte.arrivo(hypot(d, S.z)) }; }
  if (sito.citta !== '1945' || !citta.pronta || citta.di && citta.di !== sito) return null;
  const r0 = S.case_ * 0.8; let meglio = null; for (let j = 0; j < 3; j++) for (let i = 0; i < 40; i++) { const a = sito.guarda + i * PI / 20, d = r0 * (1 - j * 0.07), e = [sin(a), cos(a)], L = citta.vicine(e[0] * d, e[1] * d, 75); if (L.length < 12) continue; for (const c of L.slice(0, 4)) { const [x, z, w, p, , , H, , g] = c.r; if (w < 6 || p < 4.5) continue; for (const lato of [-1, 1]) { const f = 42 * PI / 180, q = [x + (-e[0] * cos(f) + e[1] * sin(f) * lato) * 42, z + (-e[1] * cos(f) - e[0] * sin(f) * lato) * 42], hq = ril.altezza(...q); let v = abs(hq - g) * 3 - L.length * 0.12; for (const o of L) { if (o === c) continue; const s = lim(((o.r[0] - q[0]) * (x - q[0]) + (o.r[1] - q[1]) * (z - q[1])) / 1764), dd = hypot(q[0] + (x - q[0]) * s - o.r[0], q[1] + (z - q[1]) * s - o.r[1]), alto = o.r[6] + o.r[8] - mix(hq + 17, g + 3, s); if (dd < 7 && s < 0.85) v += s < 0.12 ? 25 : max(alto, 0) * 4; } if (!meglio || v < meglio.v) meglio = { v, x, z, suolo: g, q, h: 17, verso: [x, g + 2.5, z], fov: 35, arrivo: S.fronte.arrivo(hypot(x, z, S.z)) }; } } }
  return meglio;
}
// il moto dei pezzi si calcola una volta sola, un tipo di casa per volta, mentre si guarda altro
let prontaCasa = 0;
function scaldaCase() { const io = ++prontaCasa, L = S.casa?.sola ? [{ tipo: 'nevada' }] : sito.citta === '1945' ? Array.from({ length: versi }, (_, b) => giapponese(b)) : [], via = () => { if (io !== prontaCasa || !L.length) return; case_.ricetta(L.shift()); setTimeout(via, 250); }; setTimeout(via, 400); }
const giapponese = b => ({ tipo: 'giappone', verso: (b + 0.5) * PI / versi, q0: 80, td: 1.3 });
// le case da disegnare a pezzi in questo fotogramma: quella di prova, o le più vicine alla camera quando la camera è bassa
const versi = 4; let vicino = [0, 0, 0], chiaveV = '', vicineL = [];
function caseVicine() {
  vicino = [0, 0, 0]; if (t > S.dopo && S.dopo || qui() !== sito || ril.sito !== sito) return []; const c = S.casa; if (c?.sola) return cam.quota > 2500 ? [] : [{ ...c, ricetta: { tipo: 'nevada' }, tau: t - c.arrivo, caldo: liscio(0.05, 0.9, t), vernice: 1, posa: 0.032 }];
  if (sito.citta !== '1945' || !citta.pronta || cam.quota > 400) return []; const n = { bassa: 12, media: 26, alta: 46, ultra: 80 }[liv], P = cam.primo && c ? [c.x, c.z] : cam.suolo, k = [Math.round(P[0] / 4), Math.round(P[1] / 4), n, S.case_].join(); if (k !== chiaveV) { chiaveV = k; vicineL = citta.vicine(P[0], P[1], 130).slice(0, n + 1); vicineL.P = P; }
  const L = vicineL, R = L.length > n ? L[n].d - 0.01 : 130; vicino = [...L.P || P, R];
  return L.slice(0, n).map(({ r: [x, z, w, d, a, hm, H, , g] }) => { const rr = hypot(x, z), caso = abs(sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, cade = rr < S.case_ * (0.86 + 0.3 * caso), e = [x / rr, z / rr], co = cos(a), s = sin(a); let v = atan2(e[0] * co + e[1] * s, -e[0] * s + e[1] * co), A = a; if (v < 0) { v += PI; A += PI; } const b = min(versi - 1, floor(v / PI * versi)); return { ricetta: giapponese(b), x, z, lx: w, lz: d, angolo: A, sy: H / 5.5, suolo: g, tau: cade ? t - S.fronte.arrivo(hypot(rr, S.z)) : -1, arso: liscio(25, 420, t) * 0.9, seme: caso, caldo: 0, vernice: 0, posa: cam.primo ? 0.012 : 0 }; });
}
// calcolo della nube finito o no: la scena aspetta solo se arriva prima lei
const inAttesa = () => t > 0 && !campo.finito && !campo.errore && campo.fino < tNube() + 0.5;
// da dove guarda il testimone: la direzione più vicina a quella voluta da cui i monti non coprono il punto zero
let libera = { k: '' };
function vistaLibera(D) {
  const k = [ril.sito?.file, Math.round(D / 100), sito.file].join(); if (libera.k === k) return libera; let meglio = [1e9, sito.guarda, 0];
  if (sito.file && ril.sito === sito) for (let i = 0; i < 64; i++) { const a = sito.guarda + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 0.1, q = [sin(a) * D, cos(a) * D], h0 = ril.altezza(...q) + 12; let p = 0; for (let j = 1; j < 90; j++) { const f = (j / 90) ** 1.6; p = max(p, (ril.altezza(q[0] * (1 - f), q[1] * (1 - f)) + 4 - mix(h0, 60, f)) / (1 - f)); } const c = max(p, 0) * 3 + Math.ceil(i / 2) * 2; if (c < meglio[0]) meglio = [c, a, p]; }
  libera = { k, a: meglio[1], h: min(meglio[2], 250) }; return libera;
}
const lontano = () => caso.modo === 'terra' ? 5 : caso.modo === 'acqua' ? 8 : sito.citta === '1945' ? 6 : 15; // km: da dove guarda il testimone all'inizio
const rovine = () => S.dopo > 0 && t > S.dopo; // il giorno dopo: aria limpida, incendi spenti
const tNube = (x = t) => max(0, (S.dopo ? min(x, S.dopo) : x) - (S.coperto ? 0 : S.tP * 0.5));

// ---------- camera
const cam = { yaw: 0, alza: 0, zoom: 1, o: [0, 1000, 5000], mira: [0, 0, 0], alto: [0, 1, 0], fov: 44, d: 1000, suolo: [0, 0], quota: 1000 };
const su = p => { const a = [p[0], RT + p[1], p[2]], l = hypot(...a); return a.map(v => v / l); }, quota = p => { const a = p[0] ** 2 + p[1] ** 2 + p[2] ** 2 + 2 * RT * p[1]; return a / (sqrt(RT * RT + a) + RT); }, arcoS = p => { const l = hypot(p[0], p[2]); if (l < 1) return [p[0], p[2]]; const r = RT * atan2(l, RT + p[1]); return [p[0] / l * r, p[2] / l * r]; };
const nello = (q, h) => { const r = hypot(...q), a = r / RT, s = r > 1e-3 ? sin(a) * (RT + h) / r : 1; return [q[0] * s, h - 2 * sin(a / 2) ** 2 * (RT + h), q[1] * s]; };
const base = v => { const k = abs(v[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1], d = k.reduce((s, x, i) => s + x * v[i], 0), x = k.map((a, i) => a - v[i] * d), l = hypot(...x), X = x.map(a => a / l); return { x: X, z: [X[1] * v[2] - X[2] * v[1], X[2] * v[0] - X[0] * v[2], X[0] * v[1] - X[1] * v[0]] }; };
const sgombra = (q, P, h, y) => { for (let f = 0.2; f < 1; f += 0.04) h = max(h, (altezza(q[0] * f + P[0] * (1 - f), q[1] * f + P[2] * (1 - f)) + 25 - y * (1 - f)) / f); return h; };
let scenaPrima = '';
function inquadra() {
  const a = innerWidth / innerHeight, alto = a < 1, m0 = t > 0 ? campo.liscia(tNube()) : null, m = m0 ? { ...m0, testa: m0.testa * larga(tNube()), tutto: max(m0.tutto, m0.testa * 1.15 * larga(tNube())) } : { cima: 0, tutto: 0, testa: 0 }, P0 = posa?.posa(t, { film, S, sito, m }), r = P0 ? { ...P0, id: 'foto' + posa.id, tieni: 1 } : film.ripresa(vistaK, t, { u, m, aspetto: a, testimone: val('dist') * 1000, vista: vistaLibera(val('dist') * 1000), S }), fov = P0 ? apre(r.fov, innerHeight / posa.libero[2]) : (r.fov || 44) * (alto ? 1.28 : 1), fy = tan(fov * PI / 360), fx = fy * a; cam.chi = r.nome || vistaK;
  if (r.id !== scenaPrima) { if (scenaPrima !== '') scena.nuova = true; scenaPrima = r.id; if (!r.tieni) { cam.yaw = cam.alza = 0; cam.zoom = 1; } }
  cam.fov = fov; cam.segue = r.segue; cam.primo = !!r.casa;
  if (r.tipo === 'guarda') { // occhio fermo in un punto, sguardo verso l'evento
    const q = r.q, h0 = max((r.h ?? 14) + altezza(...q), 2), h = r.id === 'terra' ? sgombra(q, [0, 0, 0], h0, S.quotaPalla * 0.4) : h0, o = nello(q, h), U = su(o), e = base(U), P = r.verso, f = [0, 1, 2].map(i => P[i] - o[i]), n = hypot(...f), y = atan2(f.reduce((s, v, i) => s + v * e.x[i], 0), f.reduce((s, v, i) => s + v * e.z[i], 0)) + cam.yaw, b = Math.asin(f.reduce((s, v, i) => s + v * U[i], 0) / n) + cam.alza, v = scossa * 0.012; const bb = b + (Math.random() - 0.5) * v, yy = y + (Math.random() - 0.5) * v;
    cam.o = o; cam.alto = U; cam.mira = [0, 1, 2].map(i => o[i] + (e.x[i] * sin(yy) * cos(bb) + U[i] * sin(bb) + e.z[i] * cos(yy) * cos(bb)) * 1000); cam.d = n; cam.fov = fov * cam.zoom; cam.fermo = true;
  } else { // gira attorno a un punto
    const P = r.p, U = r.p[1] > 2e4 || hypot(...r.p) > 3e5 ? su(P) : [0, 1, 0], e = base(U), y = r.yaw + cam.yaw, al = lim(r.alza + cam.alza, r.libera ? -1.4 : 0.005, 1.54); let d = r.dist ?? max(r.alta / 2 / fy * 1.12, (r.larga || 0) / 2 / fx * 1.08); d *= cam.zoom;
    let o = [0, 1, 2].map(i => P[i] + (e.x[i] * sin(y) * cos(al) + U[i] * sin(al) + e.z[i] * cos(y) * cos(al)) * d); const q = arcoS(o); if (!r.libera) { const g = altezza(...q), yT = max(S.quotaPalla * 0.5, P[1] * 0.4); let h = max(g + max(12, d * 0.01), quota(o)); if (d < 6e4) h = sgombra(q, P, h, yT); o = nello(q, h); } // le colline non coprono mai lo scoppio
    const v = scossa * d * 0.0012; o = o.map(x => x + (Math.random() - 0.5) * v); cam.o = o; cam.mira = r.mira || P; cam.alto = r.alto || (r.libera ? U : su(o)); cam.d = d; cam.fermo = false;
  }
  if (P0 && (posa.libero[0] || posa.libero[1])) { // il soggetto al centro dello spazio che la finestra della foto lascia libero
    const f = cam.mira.map((v, i) => v - cam.o[i]), n = hypot(...f), d = f.map(v => v / n), A = cam.alto, x = [d[1] * A[2] - d[2] * A[1], d[2] * A[0] - d[0] * A[2], d[0] * A[1] - d[1] * A[0]], l = hypot(...x) || 1, e = x.map(v => v / l), h = [e[1] * d[2] - e[2] * d[1], e[2] * d[0] - e[0] * d[2], e[0] * d[1] - e[1] * d[0]], ky = tan(cam.fov * PI / 360), kx = ky * a; cam.mira = cam.mira.map((v, i) => v - (e[i] * posa.libero[0] * kx + h[i] * posa.libero[1] * ky) * n); if (abs(d[0] * A[0] + d[1] * A[1] + d[2] * A[2]) > 0.85) cam.alto = h; // a picco sull’asse verticale la ripresa non deve ruotare
  }
  cam.suolo = arcoS(cam.o); cam.quota = quota(cam.o); cam.sotto = qui().suolo === 'mare' && cam.quota < 0;
}
// successione di Halton: sposta la scena di una frazione di pixel sempre diversa
const alone = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; }; let scalaOra = 1;
let lumeOra = [0, 91, 0];
function mappaOmbra(L, P, R) { const k = hypot(L[0], L[2]) || 1, r = [L[2] / k, 0, -L[0] / k], u = [L[1] * r[2], L[2] * r[0] - L[0] * r[2], -L[1] * r[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], Z = 2 * R; return { c: [P[0], P[2]], r: R, m: new Float32Array([r[0] / R, u[0] / R, -L[0] / Z, 0, r[1] / R, u[1] / R, -L[1] / Z, 0, r[2] / R, u[2] / R, -L[2] / Z, 0, -dot(P, r) / R, -dot(P, u) / R, dot(P, L) / Z, 1]) }; }
// la scena vista dal Sole, attorno a ciò che la camera guarda; agganciata ai punti della mappa perché le ombre non tremino
function daSole(m) {
  const K = S.casa; if (K?.sola && cam.quota < 3000 && t > 0 && tecniche.accesa('ombre')) { const P = [K.x, K.suolo, K.z], a = [lumeOra[0] - K.x, max(lumeOra[1], 91) - K.suolo, lumeOra[2] - K.z], l = hypot(...a); return { ...mappaOmbra(a.map(v => v / l), P, 42), fuoco: 1 }; }
  if (K && cam.primo && tecniche.accesa('ombre') && sole.dir[1] > 0.02) return mappaOmbra(sole.dir, [K.x, K.suolo, K.z], 110);
  const L = sole.dir; if (L[1] < 0.02 || !tecniche.accesa('ombre')) return null; const n = D.ombra, R = lim(cam.quota * 2.2 + 900, 1100, 9000), h = hypot(m.f[0], m.f[2]), av = h > 1e-3 ? min(R * 0.75, m.f[1] < -0.05 ? cam.quota * h / -m.f[1] : 1e9) : 0, k = hypot(L[0], L[2]) || 1, r = [L[2] / k, 0, -L[0] / k], u = [L[1] * r[2], L[2] * r[0] - L[0] * r[2], -L[1] * r[0]], P = [cam.suolo[0] + m.f[0] / max(h, 1e-3) * av, 0, cam.suolo[1] + m.f[2] / max(h, 1e-3) * av], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], q = 2 * R / n, a = Math.round(dot(P, r) / q) * q, b = Math.round(dot(P, u) / q) * q, c = dot(P, L), Z = 2 * R;
  return { c: [P[0], P[2]], r: R, m: new Float32Array([r[0] / R, u[0] / R, -L[0] / Z, 0, r[1] / R, u[1] / R, -L[1] / Z, 0, r[2] / R, u[2] / R, -L[2] / Z, 0, -a / R, -b / R, c / Z, 1]) };
}
function matrice() { const a = innerWidth / innerHeight, v = max(0.05, min(cam.quota > 3e5 && !cam.segue ? cam.quota * 0.2 : 1e9, cam.d * 0.02, cam.fermo ? 1.5 : 1e9)); const k = giri % 16 + 1, s = tecniche.accesa('antialias') ? [(alone(k, 2) - 0.5) * 2 / (tela.width * scalaOra), (alone(k, 3) - 0.5) * 2 / (tela.height * scalaOra)] : [0, 0]; const m = vista(cam.o, cam.mira, cam.fov * PI / 180, a, v, v > 7 ? max(4e7, v * 10) : v * 5.6e6, cam.alto, s); return Object.assign(m, { suolo: cam.suolo, quota: abs(cam.quota) }); }

// ---------- comandi
const it = (v, c = 0) => v.toLocaleString('it', { maximumFractionDigits: c }), metri = v => v >= 1e5 ? it(v / 1000) + ' km' : v >= 1000 ? it(v / 1000, 1) + ' km' : v >= 20 ? it(Math.round(v)) + ' m' : it(v, 1) + ' m';
const potenza = k => k < 1000 ? it(k, k < 10 ? 1 : 0) + ' chilotoni' : it(k / 1000, k < 1e4 ? 1 : 0) + ' megatoni';
function etichette() { const c = S.caso; $('o-potenza').value = potenza(c.kt); $('o-quota').value = metri(c.quota); $('r-quota').hidden = c.modo !== 'aria'; const h = val('ora'); $('o-ora').value = `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; $('o-dist').value = val('dist') + ' km'; $('nota').textContent = caso.testo; }
let tPrep = 0; const rifai = () => { clearTimeout(tPrep); S.caso = parametri(); etichette(); tPrep = setTimeout(() => { prepara(); vaiT(-0.5); pausa = false; }, 350); };
for (const k of ['potenza', 'quota']) $(k).addEventListener('input', rifai); for (const k of ['ora', 'dist']) $(k).oninput = etichette;
$('caso').replaceChildren(...CASI.map(c => new Option(c.nome, c.id))); $('caso').onchange = () => { lasciaFoto(); scegli(CASI.find(c => c.id === $('caso').value)); };
const VETTORI = { b29: 'B-29, da 9.450 m', tu95: 'Tu-95 con paracadute', sottomarino: 'Missile da sottomarino', posto: 'Ordigno sul posto' };
$('vettore').onchange = () => { caso = { ...caso, vettore: $('vettore').value }; $('dist').value = lontano(); prepara(); daCapo(); };
const aggiornaViste = () => { const v = VISTE.filter(k => (k !== 'Cratere' || S.cratere && !S.cratere.acqua) && (k !== 'Segui l’ordigno' || S.caso.vettore !== 'posto') && (k !== 'Il giorno dopo' || S.dopo) && (k !== 'Una casa' || S.casa)); $('cam').replaceChildren(...v.map(k => new Option(k, k))); if (!v.includes(vistaK)) vistaK = 'Regia'; $('cam').value = vistaK; if (posa) conFoto(); };
const conFoto = () => { if (!$('cam').querySelector('[value=foto]')) $('cam').prepend(new Option('Come la foto', 'foto')); $('cam').value = 'foto'; $('distanza').hidden = true; };
$('cam').onchange = () => { if ($('cam').value === 'foto') return foto.mostra(foto.f); lasciaFoto(); vistaK = $('cam').value; $('distanza').hidden = vistaK !== 'Testimone'; scenaPrima = '-'; if (vistaK === 'Il giorno dopo' && !rovine()) { vaiT(S.dopo + 0.05); pausa = false; } };
async function scegli(c) { caso = c; $('caso').value = c.id; await caricaSito(c.sito); $('potenza').value = Math.log10(c.kt); $('quota').max = c.kt > 5000 ? 8000 : 4000; $('quota').value = max(0, c.quota); const v = c.modo === 'aria' ? ['b29', 'tu95', 'sottomarino'] : ['posto']; if (c.modo === 'suolo' && c.sito === 'newyork') v.push('sottomarino'); $('vettore').replaceChildren(...v.map(k => new Option(VETTORI[k], k))); $('vettore').value = c.vettore; $('dist').value = lontano(); prepara(); daCapo(); }
$('capo').onclick = daCapo; $('zero').onclick = () => { vaiT(-1); scena.nuova = true; }; $('pausa').onclick = () => { if (u >= S.durata) daCapo(); else pausa = !pausa; $('pausa').textContent = pausa ? '▶' : 'Ⅱ'; $('pausa').setAttribute('aria-label', pausa ? 'Riprendi' : 'Pausa'); };
$('tempo').onclick = () => { const v = [0, 0.1, 1, 10, 60]; ritmo = v[(v.indexOf(ritmo) + 1) % v.length]; };
$('barra').oninput = () => { const prima = t; vaiU(val('barra')); if (abs(t - prima) > 2) scena.nuova = true; scossa = 0; boato = 1e9; };
$('audio').onclick = e => { suono.attiva(!suono.acceso); e.currentTarget.setAttribute('aria-pressed', suono.acceso); };
$('attenua').checked = arch.dati.attenua; $('attenua').onchange = () => { arch.dati.attenua = $('attenua').checked; arch.scrivi(); };
$('pellicola').checked = arch.dati.pellicola; $('pellicola').onchange = () => { arch.dati.pellicola = $('pellicola').checked; arch.scrivi(); };
$('opz').onclick = () => $('pannello').showModal(); $('info').onclick = () => $('guida').showModal(); for (const b of document.querySelectorAll('.chiudi')) b.onclick = () => b.closest('dialog').close();
// la mappa degli effetti: parte da luogo, potenza e quota della scena, e può riportarle indietro
const scenaPer = q => q < 1 ? CASI.find(c => c.id === 'newyork-suolo') : caso.modo === 'aria' ? caso : CASI[0];
const mappa = new Mappa({ dati: arch.dati, scrivi: () => arch.scrivi(), scena: scenaPer, usa: async (kt, q) => { const c = scenaPer(q); await scegli(CASI.find(x => x.id === c.id)); $('potenza').value = Math.log10(kt); $('quota').max = max(+$('quota').max, q); $('quota').value = q; prepara(); vaiT(-1); pausa = false; $('pausa').textContent = 'Ⅱ'; } });
$('b-mappa').onclick = () => mappa.apri({ kt: S.caso.kt, quota: S.caso.quota, lat: sito.lat, lon: sito.lon, nome: sito.nome });
// le foto vere: la scena va in pausa nello stesso punto, con la stessa apertura di ripresa della foto
function lasciaFoto() { if (!posa) return; posa = null; attesaFoto = false; $('cam').querySelector('[value=foto]')?.remove(); cam.yaw = cam.alza = 0; cam.zoom = 1; $('pellicola').checked = arch.dati.pellicola; $('ora').value = sito.ora; etichette(); scenaPrima = '-'; $('cam').value = vistaK; }
let turno = 0;
async function comeFoto(f) {
  const io = ++turno, c = CASI.find(x => x.id === f.caso), kt = f.kt || c.kt, uguale = S.caso.id === c.id && sito === SITI[c.sito] && abs(S.caso.kt / kt - 1) < 2e-3 && abs(S.caso.quota - c.quota) < 6 && S.caso.vettore === c.vettore;
  if (!uguale) { posa = null; await scegli(c); if (io !== turno) return; if (f.kt) { $('potenza').value = Math.log10(kt); prepara(); } }
  const quando = f.dopo ? S.dopo + f.dopo : f.t; vistaK = f.vista; cam.yaw = cam.alza = 0; cam.zoom = 1; posa = { ...f, libero: foto.libero(f.lati) }; $('ora').value = f.ora ?? sito.ora; $('pellicola').checked = !!f.pellicola; ritmo = 0; vaiT(quando); pausa = true; $('pausa').textContent = '▶'; $('pausa').setAttribute('aria-label', 'Riprendi'); scossa = 0; boato = 1e9; scenaPrima = '-'; scena.nuova = attesaFoto = true; aggiornaViste(); etichette();
  const a = abs(quando), e = a < 10 ? it(a, 1) + ' s' : a < 90 ? it(a) + ' s' : Math.floor(a / 60) + ' min' + (Math.round(a % 60) ? ' ' + Math.round(a % 60) + ' s' : '');
  foto.scena(`${c.nome.split(',')[0]}, ${potenza(kt)}${c.modo === 'aria' ? ', scoppio a ' + metri(c.quota) : c.quota < 0 ? ', ' + metri(-c.quota) + ' sotto' : ''}. ${f.dopo ? 'Il giorno dopo' : e + (quando < 0 ? ' prima dello scoppio' : ' dopo lo scoppio')}, in pausa.`);
}
const foto = new Foto({ mostra: comeFoto, chiusa: () => { turno++; } });
$('b-foto').onclick = () => foto.aperta ? foto.chiudi() : foto.elenco(); $('g-foto').onclick = () => { $('guida').close(); foto.elenco(); }; addEventListener('resize', () => { if (posa) posa.libero = foto.libero(posa.lati); });
const rifaiCaselle = tecniche.pannello($('tecniche'), () => { arch.scrivi(); if (scena) scena.nuova = true; }); $('ripristina').onclick = () => { tecniche.ripristina(); arch.scrivi(); rifaiCaselle(); };
$('dettaglio').value = arch.dati.dettaglio; $('dettaglio').onchange = () => { arch.dati.dettaglio = $('dettaglio').value; tecniche.ripristina(); arch.scrivi(); location.reload(); };
const dita = new Map();
tela.onpointerdown = e => { dita.set(e.pointerId, e); tela.setPointerCapture(e.pointerId); };
tela.onpointermove = e => { const v = dita.get(e.pointerId); if (!v) return; const dx = e.clientX - v.clientX, dy = e.clientY - v.clientY; dita.set(e.pointerId, e); if (dita.size > 1) { const o = [...dita.values()].find(p => p.pointerId !== e.pointerId), d = p => max(8, hypot(p.clientX - o.clientX, p.clientY - o.clientY)); zoom(d(v) / d(e)); return; } const k = cam.fermo ? cam.fov / 15000 : 1; if (cam.fermo) { cam.yaw += dx * k; cam.alza += dy * k; } else { cam.yaw -= dx * 0.005; cam.alza += dy * 0.004; } };
tela.onpointerup = tela.onpointercancel = e => dita.delete(e.pointerId); tela.oncontextmenu = e => e.preventDefault();
function zoom(k) { cam.zoom = lim(cam.zoom * k, cam.fermo ? 0.2 : 0.05, cam.fermo ? 1.8 : 40); }
tela.addEventListener('wheel', e => { e.preventDefault(); zoom(exp(lim(e.deltaY, -200, 200) * 0.0013)); }, { passive: false });
addEventListener('keydown', e => { if (e.target.matches('select,input') && e.key !== 'n' || document.querySelector('dialog[open]') || !pronto) return; const k = e.key; if (k === ' ' && !e.target.matches('button')) { e.preventDefault(); $('pausa').click(); } else if (k === 'r') daCapo(); else if (k === 'ArrowLeft' || k === 'ArrowRight') { vaiU(u + (k === 'ArrowLeft' ? -3 : 3)); scena.nuova = true; } else if (k === '+' || k === '-') zoom(k === '+' ? 0.8 : 1.25); else if (k === 'c') { const c = $('cam'); c.selectedIndex = (c.selectedIndex + 1) % c.options.length; c.onchange(); } });
comandi({ dove: 'header', nascondi: 'header,footer,#dati,#scritta,#f-barra,#f-testo,#f-tasti,#f-angolo' });

// ---------- caricamento
async function caricaSito(k) {
  const s = SITI[k]; if (s.citta === 'oggi') s.canali = CANALI; if (ril.sito === s) { sito = s; $('ora').value = s.ora; return; } const q = ++serie; pronto = false; $('attesa').hidden = false;
  try { let r = globo; await Promise.all([s.file && ril.carica(s), s.regione && immagine(gl, `dati/${s.regione[0]}.webp`, false).then(x => { r = x; })]); if (!s.file) { ril.sito = null; ril.h = null; } if (s.citta && citta.di !== s) { const u = `dati/${s.file}-citta.gz`; citta.libera(); alberi.pronti = false; await Promise.all([s.citta === 'oggi' ? citta.carica(u, ril) : citta.carica1945(u, ril), alberi.carica(`dati/${s.file}0.webp`, ril, s.citta === '1945' ? 9 : 0.6)]); citta.di = q === serie ? s : null; } if (q !== serie) return; if (regione && regione !== globo) gl.deleteTexture(regione); regione = r; sito = s; $('ora').value = s.ora; soleVecchio = ''; $('attesa').hidden = true; pronto = true;
  } catch (e) { console.error(e); $('attesa').innerHTML = 'Il luogo non si è caricato. <a href="./">Riprova</a>'; throw e; }
}
const uReg = s => { const r = s.regione?.slice(1); return r ? [(r[0] + 180) / 360, (90 - r[3]) / 180, 360 / (r[1] - r[0]), 180 / (r[3] - r[2])] : [2, 2, 1, 1]; };

// ---------- uniform della nube: tutto funzione di t
let cerca = 0;
const larga = tf => S.coperto || S.caso.kt >= 1000 ? 1 : 1 + (0.15 * liscio(70, 220, tf) + 0.75 * liscio(300, 650, tf)) * (sito.spande ?? 0.5); // quanto si allarga la testa: lo sanno anche le riprese
function uniformNube() {
  const tf = tNube(), c = S.caso, k = S.coperto ? 1 : lim(t / S.tP) ** 0.4, m = campo.liscia(tf), ok = t > 0 && campo.K.length > 0, h = 0.02 * (tf + 2);
  const lam = q => { const a = campo.liscia(q); return S.coperto ? max(a.tutto * (c.modo === 'terra' ? 0.5 : 0.62), 120) : max(a.testa * (c.kt < 1000 ? 1.75 : 1.15), S.Rb * 1.2); }, centro = q => { const a = campo.liscia(q); return S.coperto ? a.cima * 0.5 : max(a.cima - a.testa * 0.8, S.quotaPalla); };
  const L = lam(tf), v = (centro(tf + h) - centro(max(0, tf - h))) / (tf + h - max(0, tf - h)), cr = log(lam(tf + h) / lam(max(0, tf - h))) / (tf + h - max(0, tf - h)), ven = sito.vento * tf, a = 0.55, T0 = S.coperto ? 3 : 2 + S.Rb / 200, tc = 0.34;
  const kc = Math.cbrt(c.kt / 23), cor = c.modo === 'acqua' && t > 0 && t < 9 ? [540 * kc * (0.62 + 0.38 * liscio(0, 2.6, t)), 75 * kc, mix(1330 * kc * (1 - exp(-t / 1.7)), m.cima * 0.96, liscio(4, 8, t)), 0.34 * liscio(0.1, 0.5, t) * liscio(8.5, 4, t)] : [1, 1, 1, 0];
  const gg = gettiU(), H = max(gg[1] ? min(gg[2] * 95 * gg[1], gg[2] ** 2 * 900) : 0, cor[3] ? cor[2] * 1.3 : 0, m.cima * 1.08, S.quotaPalla + S.Rb * 1.5), largo = larga(tf), R = max(m.tutto * 1.1, m.testa * 1.25 * largo, S.Rb * 1.5, gg[1] ? gg[0] * 1.3 + min(gg[2] * 92 * gg[1], gg[2] ** 2 * 1350) : 0);
  const cam_ = campo.K.length ? campo.uniform(tf) : { uK0: vuota, uK1: vuota, uW0: vuota, uW1: vuota, uG0: [1, 1, 1, 0], uG1: [1, 1, 1, 0], uMix: 0 };
  return { ...cam_, uCorona: cor, uNubeSi: ok ? 1 : 0, uCoppa: !S.coperto && c.kt < 1000 ? 1 : 0, uVento: [cos(a) * ven, sin(a) * ven, 1.3, 9000], uBox: [max(R, cor[3] ? cor[0] * 1.3 + 3 * cor[1] : 0), H, max(m.testa, S.Rb)], uCentro: [0, ok ? centro(tf) : 0, 0], uMoto: [v, cr, S.z, 0], uNasce: [k, S.quotaPalla, S.Rb * (1 + 0.25 * lim((3 - Math.log10(max(c.kt, 1))) / 2))], uLam: L, uTc: tc * (tf + T0), uFase: log((tf + T0) / T0) / tc, uEst: S.coperto ? (c.modo === 'terra' ? 48 : 16) / max(m.tutto, 200) * (c.modo === 'terra' ? mix(1, 0.015, liscio(120, 235, tf)) : 1) : 9 / max(min(m.testa, max(m.cima - S.quotaPalla, S.Rb) * 0.75), S.Rb), uStorto: liscio(0, S.tP * 3, tf), uBianca: !S.coperto && c.kt < 1000 ? 0.92 * liscio(35, 130, tf) : 0, uMossa: !S.coperto && c.kt < 1000 ? mix(0.55, 0.9 + 0.25 * (sito.spande ?? 0), liscio(200, 520, tf)) : 1, uForma: [largo, 1 + 0.35 * liscio(70, 220, tf) * (sito.spande ?? 0.5) + 0.35 * liscio(300, 650, tf) * (sito.spande ?? 0.5), m.cima, (0.55 * liscio(150, 240, tf) + 0.45 * liscio(300, 600, tf)) * (sito.spande ?? 0) * (sito.spande > 0.5 ? 1 : 0)], uDuro: S.coperto ? 2.5 : mix(1.5, 5, liscio(S.tP, S.tP * 5, tf)), ...gonne(m, tf) };
}
// Campane di condensa: l'aria umida trascinata in su attorno al gambo supera la quota di rugiada (Bravo, Romeo, Mike).
function gonne(m, tf) { const c = S.caso; if (!sito.mare || c.kt < 300 || S.coperto) return { uGonna: [0, 1, 1, 0], uGonna2: [0, 1, 1, 0] }; const f = (q, d, r) => { const s = liscio(1.25, 1.9, m.cima / q) * liscio(d, d * 0.45, tf); return [q * (0.92 + 0.1 * s), max(m.testa * r, S.Rb), S.Rb * 0.07, 0.5 * s]; }; return { uGonna: f(5600, 150, 0.9), uGonna2: f(10500, 230, 0.66) }; }
// Strati umidi che condensano in dischi orizzontali sopra e attorno alla palla di fuoco, e restano un paio di minuti.
function strati() { const k = Math.cbrt(S.caso.kt / 15000), f = qui() === sito && sito.mare && !S.coperto && S.caso.kt > 300 && t > 0 ? 1 : 0; return [[5200, 13000, 0.2], [9400, 9500, 0.3], [12600, 17500, 0.42], [16400, 12500, 0.5]].flatMap(([h, r, a], i) => [h, r * (0.55 + 0.45 * k) * liscio(-12, 30, t), f * a * liscio(h / 620, h / 300, t) * liscio(240, 120, t), 0.13 + i * 0.21]); }
// Guscio di Wilson: dietro il fronte la pressione scende, l'aria umida si raffredda e per pochi secondi si fa nebbia.
function wilson() { const c = S.caso, k = Math.cbrt(c.kt / 23); if (!sito.mare || c.modo === 'terra' || t <= 0) return [0, 1, 0.5, 0]; const a = 0.75 * k, b = (c.modo === 'acqua' ? 3.6 : 4.2) * k, R = S.fronte.raggio(t); const acq = c.modo === 'acqua', E = R * (acq ? 0.84 : 0.97); return [S.z, max(E, 10), E * mix(0.9, 0.5, liscio(a, b, t)), liscio(a * 0.6, a * 1.5, t) * (acq ? liscio(5.6 * k, 3 * k, t) : liscio(b, a * 2, t)) * (k > 2.5 ? 0 : 1)]; }

// Getti di terra dello scoppio sotterraneo: raggio del cratere in formazione, tempo dalla rottura, scala delle velocità, spessore
function gettiU() { const c = S.cratere; if (S.modo !== 'terra' || !c || t <= c.ritardo || t > 90) return [1, 0, 1, 0]; const k = Math.sqrt(c.D / 390); return [c.Dt / 2, t - c.ritardo, k, 21 * k * k]; }

// ---------- fotogramma
let lento = 0, autoE = 1, espBase = 1;
function alleggerisci(ms) {
  if (arch.dati.dettaglio !== 'auto' || liv === 'bassa' || chiede.has('dettaglio') || ms > 400) return; lento = ms > 42 && quali.scala <= quali.min + 0.01 ? lento + ms : max(0, lento - ms * 2);
  if (lento > 5000) { lento = 0; try { sessionStorage.setItem('lampo-livello', liv === 'ultra' ? 'alta' : liv === 'alta' ? 'media' : 'bassa'); } catch { return; } location.reload(); }
}
const calore = T => [22130, 26160, 31970].map(a => 900 * exp(-a * (1 / max(T, 300) - 1 / 6000)));
export function fotogramma(dt, ora, ms) {
  if ($('mappa').open) { suono.aggiorna(0, 0, 0.03); return; } // sotto la mappa la scena resta ferma
  if (!pronto) return; alleggerisci(ms); contaMs += (ms - contaMs) * 0.05; const scala = quali.passo(ms), px = min(devicePixelRatio, D.px), W = Math.round(innerWidth * px), H = Math.round(innerHeight * px), ferma = inAttesa(); if (attesaFoto && !ferma) { attesaFoto = false; scena.nuova = true; }
  if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; } giri++;
  $('calcolo').hidden = !ferma; if (!pausa && !ferma) { const p = t; if (ritmo) vaiT(min(t + dt * ritmo, S.dura)); else vaiU(u + dt); if (u >= S.durata) { pausa = true; $('pausa').textContent = '▶'; } if (p < 0 && t >= 0) boato = 1e9; }
  const altrove = qui() !== sito; calcolaSole(); scossa *= exp(-dt * 1.6); inquadra(); scalaOra = scala; const m = matrice(), dopo = t > 0 && !altrove, R = dopo ? S.fronte.raggio(t) : 0, cr = S.cratere, s0 = qui();
  if (!altrove) suoloE.aggiorna(t, null);
  if (dopo) { const d = hypot(cam.o[0], cam.o[1] - S.z, cam.o[2]), ar = S.fronte.arrivo(d); if (t < ar) boato = ar; else if (boato < 1e9 && !pausa) { boato = 1e9; if (cam.quota < 3e4) { const p = S.p(max(100, hypot(cam.o[0], cam.o[2]))); suono.boato(lim(0.15 + 0.25 * Math.log10(max(p, 10) / 100), 0.1, 1)); scossa = lim(p / 2e4, 0.1, 1.2); } } }
  // luce della palla di fuoco
  const w = dopo ? sqrt(S.potenza(t) / (4 * PI * PI * 900 * 425)) : 0, nu = rovine() || posa?.pulita ? { ...uniformNube(), uNubeSi: 0 } : uniformNube(), temp = dopo ? S.temperatura(t) : 0, sal = dopo ? max(S.quotaPalla, nu.uCentro[1]) : S.quotaPalla; let lume = [0, 0, 0, 1], colore = [0, 0, 0];
  if (w > 1) { lume = [0, sal, 0, max(min(w, S.Rb * 2), 1)]; colore = calore(lim(temp * 0.92, 1500, 6900)); }
  const luceV = film.luce?.(t); if (luceV) { lume = [...luceV.p, luceV.r]; colore = calore(luceV.T).map(v => v * luceV.k); }
  const dl = max(hypot(cam.o[0] - lume[0], cam.o[1] - lume[1], cam.o[2] - lume[2]), 1), irr = luceV ? 0 : colore[1] * PI * min(1, (lume[3] / dl / 0.3) ** 2), spazio = liscio(3e4, 2e5, cam.quota);
  const vuole = sole.esp * mix(1, 0.66, spazio) * ($('pellicola').checked && dopo ? [1, 0.72, 0.4, 1][sito.pellicola] : 1) / (1 + (irr * 0.26 * (1 + 14 * sole.notte)) ** 0.88) * (cam.sotto ? 3 : 1); esp = pausa || ms > 300 ? vuole : esp + (vuole - esp) * (1 - exp(-dt * (vuole < esp ? 40 : 2.5)));
  // esposimetro: corregge la stima con la luminanza misurata sul fotogramma prima, entro un diaframma e mezzo
  const mis = tecniche.accesa('esposizione') ? scena.misura * esp / espBase : 0, corr = mis > 0 && !cam.sotto ? lim((0.17 / mis) ** 0.5, 0.62, 2.6) : 1; autoE += (corr - autoE) * (pausa || ms > 300 ? 0.6 : 1 - exp(-dt * (corr < autoE ? 5 : 1.3)));
  const firma = sole.dir.map(v => v.toFixed(3)).join(), L0 = S.caso.modo, br = dopo ? lim(t / (S.tM * 6)) : 0, Rk = altrove ? 0 : suoloE.raggio(t), lato = altrove ? 4000 : max(14000, nu.uBox[0] * 2.4, nu.uBox[1] * 1.6), rl = suRil(), mare = s0.mare ? 1 : 0;
  const volP = s0.citta && dopo && !rovine() && cam.quota < 6e4 ? { bassa: 0, media: 34, alta: 56, ultra: 90 }[liv] : 0;
  const oggi = s0.citta === 'oggi';
  lumeOra = lume; const U = { ...(rl ? ril.uniform : { uH0: vuota, uH1: vuota, uH2: vuota, uM0: vuota, uM1: vuota, uM2: vuota, uC0: vuota, uC1: vuota, uC2: vuota }), ...nu, uRum: rum, uRumN: rumN, uSole: sole.dir, uTempo: t, uOnda: u, uAng: 2 * tan(cam.fov * PI / 360) / (H * scala), uNotte: sole.notte, uCaligine: mare ? 1 : sito.neve ? 0.9 : 1.2, uPassiA: D.aria, uPassiO: max(4, D.aria * 0.42), uLume: lume, uLumeC: colore, uGlobo: globo, uNuvole: nuvole, uRegione: regione, uReg: uReg(s0), uGeo: geo(s0), uTinta: s0.tinta, uChiazza: dopo && L0 === 'acqua' ? [min(R, 1500 * Math.cbrt(S.caso.kt / 23)), liscio(0.1, 0.5, t) * liscio(6, 2.8, t)] : [0, 0], uPolvereC: L0 === 'terra' ? [0.43, 0.395, 0.37] : s0.polvere, uBase: ril.base || 0, uRilievo: rl ? 1 : 0, uNeve: 0, uAsfalto: oggi ? 0.9 : s0.acqua && !s0.mare && !s0.neve ? 0.5 : 0,
    uProf: tProf, uCrat: altrove || !cr ? [0, 1, 0, 0] : [Rk, suoloE.max, cr.acqua ? 1 : 0, max(t, 0)], uLiscia: tecniche.misura('rilievi') * (mat && tecniche.accesa('foto') ? 0.45 : 1), uChiome: s0.citta && alberi.pronti && cam.quota < 12000 ? 1 : 0, uAcqueV: !rl && s0.mare ? 2 : rl && (oggi || s0.acqua) ? 1 : 0, uPassiP: volP, uPassiP_: volP ? 1 : 0, uPolv2: [S.case_ > 100 ? 60 + 34 * Math.log10(max(S.kt, 1)) : 0, 0, 0, 0], uPolverone: [R, max(S.case_, 1), max(t, 0), s0.citta && dopo && !rovine() && S.case_ > 100 ? exp(-t / 140) : 0],
    uAstro: 0, uFronte: [R, max(R * 0.02, 25), R && !mare && t < 200 ? lim(S.p(R) / 25000) * 0.42 : 0, R > S.Rb * 1.3 && t < 90 ? lim(S.p(R) / 90000) * 0.6 : 0], uSbianca: R && t < 90 ? lim(S.p(R) / 30000) * 0.9 : 0, uScoppio: [0, S.z, 0],
    uBruciato: dopo && !S.coperto ? [max(S.incendi, 1), br * (mare || s0.neve ? 0.25 : oggi ? 0.5 : 0.7), min(R, S.raggioPer(40000)), lim(t / 30) * exp(-t / 900) * (oggi ? 0.1 : s0.neve ? 0.2 : 0.55)] : dopo && L0 === 'terra' ? [1, 0, min(R, cr.D * 2.6), lim(t / 20) * 0.8] : [1, 0, 1, 0], uAlte: liscio(1.2e4, 4e4, cam.quota) * 0.9, uVarco: max(rl ? (oggi ? 2.2e5 : 7e4) : 0, dopo ? min(R, 9e4) : 0), uQNuvole: s0.nubi,
    uOmbraC: [0, 0, lato], uTK: temp, ...(mat ? { uFoto: mat.uFoto, uRilF: mat.uRilF } : {}), uSuoloF: [s0.foto ?? 10, mat && tecniche.accesa('foto') && !s0.neve ? oggi ? 0.35 : 0.85 : 0], uLisciaF: 1, uMacerie: s0.citta && dopo && S.case_ > 200 ? [min(R, S.case_ * (oggi ? 0.95 : 1.02)), oggi ? 0.75 : 0.55 + 0.4 * liscio(20, 300, t)] : [0, 0], uAcquaN: L0 === 'acqua' ? 1 : 0, uCoppaT: L0 === 'terra' ? 1 : 0.4, uPassiL: tecniche.misura('nubi'), uGetti: gettiU(), uTerra: L0 === 'suolo' && !sito.mare ? 0.3 : 1, uRosso: S.coperto ? 0 : 1, uRuvido: 1, uStrati: strati(), uPassiC: max(tecniche.misura('cumuli'), 1), uCumuli: tecniche.accesa('cumuli') && s0.cumuli && cam.quota < 6e4 && !cam.sotto ? s0.cumuli : [0, 1, 0, 0], uWil: dopo ? wilson() : [0, 1, 0.5, 0], uSotto: cam.sotto ? 1 : 0 };
  quali.inizio(); if (firma !== soleVecchio) { soleVecchio = firma; scena.cielo(U); }
  if (giri % (dopo ? 3 : 30) === 1 || !scena.ombrePronte || scena.nuova) { scena.ombre(U, { uCam: cam.o, uTras: scena.tras, uCielo: scena.lut }); scena.ombrePronte = true; }
  if (dopo && nu.uNubeSi && (giri % 2 === 1 || scena.nuova)) scena.illumina(campo.luce, { ...U, uTras: scena.tras, uCielo: scena.lut, uCam: cam.o });
  const attori = [...film.attori(t, vistaK), ...(s0.flotta && cam.quota < 3e4 ? flotta(t, altezza) : []), ...(s0.citta === 'oggi' && rl && cam.quota < 4e4 ? monumenti(S, t, ril.base, altezza, nello) : []), ...(s0.citta === '1945' && rl && cam.quota < 1e4 ? monumenti1945(S, t, altezza, nello, s0) : [])];
  const urto = { uUrto: [R, S.case_, S.torri, S.vetri], uUrto2: [Rk, max(t, 0), 0, s0.citta === '1945' ? liscio(25, 420, t) : 0], uRum: rum }, conCitta = s0.citta && rl && cam.quota < 6e4, LC = caseVicine(); urto.uVicino = vicino; let ombra = (conCitta || S.casa?.sola) && cam.quota < 2e4 ? daSole(m) : null;
  if (ombra) { const chiave = [...ombra.m].map(v => v.toPrecision(7)).join() + (dopo ? t.toFixed(2) : ''); if (chiave !== scena.chiaveO) { scena.chiaveO = chiave; scena.ombrePalazzi(() => { if (conCitta) citta.ombre(ombra.m, ombra.c, ombra.r, cam, urto); if (LC.length) case_.ombre(LC, ombra.m); }); } }
  const fumi = t > 0 && cam.quota < 400 && S.casa && LC.length ? S.casa.sola ? sbuffiCasa({ ...S.casa, fuma: 1 }, t, S.casa.arrivo) : LC.slice(0, 7).filter(c => c.tau > 0 && c.tau < 2.2).flatMap(c => { const e = atan2(-c.x, c.z); return sbuffiCasa({ x: c.x, z: c.z, suolo: c.suolo, angolo: e }, c.tau, 0, c.lx, c.lz, 5 * c.sy).filter((p, i) => i % 2 && i < 300 && (p[4] *= 1 - liscio(0.7, 2.2, c.tau)) > 0.03); }) : [];
  const radi = { bassa: 3, media: 2 }[liv]; if (radi) for (let i = fumi.length - 1; i >= 0; i--) if (i % radi) fumi.splice(i, 1); else fumi[i][3] *= radi ** 0.3; // meno sbuffi, più grandi, sui telefoni
  const F = {}; for (const k in TECNICHE) F[k] = tecniche.misura(k); mezzi.mat?.nitidi(F.anisotropo || 1); if (film.senzaSpecchio?.(t)) F.riflessi = 0; espBase = esp;
  scena.disegna({ tecniche: F, ombra, base: esp, segue: cam.segue, w: Math.round(W * scala), h: Math.round(H * scala), W, H, cam: m, U, nube: {}, esposizione: esp * autoE * (posa?.luce ?? 1) * (cam.primo && S.casa ? S.casa.sola ? 1.2 + 2 * liscio(0.5, 1.6, t) + 1.6 * liscio(3, 9, t) : 1 + 1.9 * liscio(0, 0.4, t) : 1), volumi: dopo || U.uCumuli[2] > 0, misto: cam.segue ? 0.4 : pausa ? 0.1 : 0.18, velo: 0, pellicola: $('pellicola').checked ? sito.pellicola : 0, abbaglio: abbaglio(irr) * (S.casa?.sola && cam.primo ? 0.25 : 1), bagliore: dopo && temp > 1500 ? 0.55 : 0.4, luceN: campo.luce,
    massi: dopo && L0 === 'terra' && t > cr.ritardo && t < 90 ? { uMas: [cr.Dt / 2, cr.tempo, t - cr.ritardo, 0.03], uMas2: [1, 0, 0, cr.Dt / 2 * 0.003], uLanci: tLanci, uMassoL: [0.9 + sole.dir[1] * 1.3, 0.9 + sole.dir[1] * 1.3, 0.92 + sole.dir[1] * 1.25] } : null,
    alberi: conCitta && cam.quota < 12000 ? (b, x) => alberi.disegna(b, x, cam, m.vp, urto) : null,
    citta: conCitta || LC.length ? (b, x) => { if (LC.length) case_.disegna(LC, b, x, { ...(mat || {}), uFotoSi: mat && F.foto ? 1 : 0 }); if (conCitta) citta.disegna(b, x, cam, m.vp, { ...urto, uAccese: liscio(0.12, -0.08, sole.dir[1]) }, F.foto); } : null,
    mezzi: attori.length ? (b, x) => (mezzi.disegna(b, x, attori, t, F.foto), 0) : null, eliche: (b, x, q) => attori.length && mezzi.eliche(b, x, q), motori: film.motori ? (b, x, q) => scarico.disegna(b, x, q, film.motori(t, vistaK), t, { bassa: 14, media: 24, alta: 36, ultra: 52 }[liv]) : null, sbuffi: (b, x, q) => sbuffi.disegna(b, x, q, [...(film.sbuffi?.(t, vistaK) || []), ...fumi], m), ridotti: fumi.length ? { bassa: 0.6, media: 0.5 }[liv] || 0.45 : 0 });
  quali.fine(); suono.aggiorna(dopo && t > S.fronte.arrivo(cam.d) ? lim(1.2 * exp(-(t - S.fronte.arrivo(cam.d)) / 60)) * 0.6 : 0, film.rombo?.(t) || 0, 0.03);
  if (giri % 6 === 0) strumenti(R, nu); if (giri % 30 === 0 && $('pannello').open) $('misure').textContent = `${NOMI[liv]}: ${Math.round(1000 / max(contaMs, 1))} fotogrammi al secondo${quali.ms ? `, scheda grafica ${it(quali.ms, 1)} ms` : ''}, risoluzione ${Math.round(scala * 100)}%`;
}
const NOMI = { bassa: 'Basso', media: 'Medio', alta: 'Alto', ultra: 'Ultra' }; let contaMs = 16;
// Abbaglio: per qualche decimo di secondo l'occhio e la pellicola vedono solo bianco. Dura di più se la luce che arriva è tanta.
function abbaglio(irr) { if (t <= 0 || S.modo === 'terra' || S.modo === 'acqua' || irr < 0.5) return 0; const d = lim(0.16 + 0.11 * Math.log10(irr + 1) + 0.05 * Math.log10(S.kt), 0.15, 0.9), k = liscio(0, 0.03, t) * exp(-((t / d) ** 2) * 1.6) * lim(irr / 3); return k * ($('attenua').checked ? 0.42 : 1); }
function strumenti(R) {
  const s = abs(t), v = ritmo || (tab.length ? cercaT(0, min(u + 0.1, S.durata))[1] - cercaT(0, u)[1] : 0) * 10; $('barra').value = u; $('orologio').textContent = rovine() ? 'Il giorno dopo' : (t < 0 ? '− ' : '+ ') + (s < 90 ? it(s, s < 10 ? 1 : 0) + ' s' : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`); $('tempo').textContent = ritmo ? (ritmo < 1 ? '1/10×' : ritmo + '×') : `Auto ${v < 1.05 ? 1 : it(v, v < 10 ? 1 : 0)}×`; $('scritta').textContent = rovine() ? 'Il giorno dopo' : film.testo?.(t) || '';
  const r = t < 0 ? film.dati(t, metri) : [['Fronte d’urto', metri(R)], ['Cima della nube', metri(campo.liscia(tNube()).cima)]]; if (t >= 0 && S.cratere && t > (S.cratere.ritardo || 0)) r.push([S.cratere.acqua ? 'Cavità' : 'Cratere', metri(S.cratere.acqua ? S.cratere.D * min(1, t / S.cratere.tempo) ** 0.42 : suoloE.raggio(t) * 2)]);
  if (t >= 0 && vistaK === 'Testimone') { const a = S.fronte.arrivo(hypot(val('dist') * 1000, S.z)); r.push(['Da qui', t < a ? `boato tra ${it(a - t)} s` : 'onda passata']); } const h = r.map(x => `<div>${x[0]} <i>${x[1]}</i></div>`).join(''); if (h !== strumenti.h) $('righe').innerHTML = strumenti.h = h;
}
seContestoPerso(tela, () => { pronto = false; }, () => location.reload());
await costruisci(); await scegli(CASI.find(c => c.id === chiede.get('caso')) || CASI[0]); { const f = FOTO.find(x => x.id === chiede.get('foto')); if (f) foto.apri(f); }
if (chiede.has('prova')) window.L = { foto, FOTO, get posa() { return posa; }, inquadra, get alberi() { return alberi; }, get pronto() { return pronto; }, get S() { return S; }, get t() { return t; }, get u() { return u; }, get film() { return film; }, campo, cam, scena, ril, tecniche, quali, get autoE() { return autoE; },  vaiT: v => { vaiT(v); scena.nuova = true; }, vaiU, fotogramma, val, scegli, CASI, vista: v => { $('cam').value = v; $('cam').onchange(); }, pausa: v => { pausa = v; }, get stato() { return { t, u, durata: S.durata, K: campo.K.length, fino: campo.fino, m: campo.liscia(tNube()), cam: [cam.o.map(Math.round), cam.chi], esp, liv }; } };
if (!chiede.has('fermo')) ciclo(fotogramma);
