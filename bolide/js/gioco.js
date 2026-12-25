import { creaGL, seContestoPerso } from './motore/gl.js';
import { Qualita } from './motore/qualita.js';
import { ciclo } from './motore/ciclo.js';
import { archivio } from './motore/salva.js';
import { comandi } from './motore/comandi.js';
import { impatto, MATERIE, MT, RT, vento as ventoDa, KT } from './fisica.js';
import { SITI, EVENTI } from './siti.js';
import { INDAGINI } from './indagini.js';
import { Rilievo } from './rilievo.js';
import { Nube } from './nube.js';
import { Scena, Tabella, rumore3D, vista, immagine } from './scena.js';
import { Detriti, Scia, Suolo, raggioPalla } from './evento.js';
import { Alberi } from './alberi.js';
import { Citta } from './citta.js';
import { Audio_ } from './audio.js';

const $ = s => document.getElementById(s), { sin, cos, min, max, hypot, atan2, exp, PI, abs, random, sqrt, log } = Math;
const lim = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, liscio = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const tela = document.querySelector('canvas'), arch = archivio('bolide-v1', { indagini: {}, dettaglio: 'auto' }), chiede = new URLSearchParams(location.search);
const ctx = creaGL(tela);
if (!ctx || !ctx.gl.getExtension('EXT_color_buffer_float')) { $('attesa').textContent = 'Questo dispositivo non ha la grafica necessaria: serve WebGL 2 in virgola mobile.'; throw new Error('WebGL2'); }
const gl = ctx.gl, piccolo = matchMedia('(pointer:coarse)').matches || min(screen.width, screen.height) < 700;
const LIVELLI = { alta: { maglia: 96, passi: 72, nube: 0.6, massi: 9000, aria: 18, alberi: 90, px: 1.5, citta: 9000 }, media: { maglia: 72, passi: 54, nube: 0.5, massi: 6000, aria: 14, alberi: 70, px: 1.3, citta: 5000 }, bassa: { maglia: 52, passi: 36, nube: 0.4, massi: 2500, aria: 10, alberi: 46, px: 1.15, citta: 1500 } };
function nomeScheda() { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; }
const scegliLivello = () => { const d = chiede.get('dettaglio') || arch.dati.dettaglio; if (LIVELLI[d]) return d; const r = sessionStorage.getItem('bolide-livello'); return LIVELLI[r] ? r : piccolo ? 'bassa' : /RTX|Radeon RX|Apple M|Arc/i.test(nomeScheda()) ? 'alta' : 'media'; };

let liv, D, rum, ril, nube, scena, quali, alberi, citta, globo, nuvole, regione, vuota, tDetr, tScia, tProf, tLanci, pronto = false, serie = 0;
const suono = new Audio_();
// fase: 'scelta' (si regola l'asteroide, visto da vicino) oppure 'evento'
let sito = SITI.arizona, chiave = 'arizona', S = null, fase = 'scelta', t = -20, T = 0, pausa = false, ritmo = 0, fatto = {}, det = null, scia = null, suoloE = null, dir = [1, 0], indagine = null, evento = EVENTI[0], fluido = false, Rb = 0, tPalla = 1, restoN = 0, frazN = 0, dtN = 0.05, scossa = 0, esp = 1, dopo = 0, tFine = 900, boato = false, meta = null, mare = 0;
let sole = {}, soleVecchio = '';
const val = id => +$(id).value, L = () => 10 ** val('diam');

async function costruisci() {
  liv = scegliLivello(); D = LIVELLI[liv]; rum = rumore3D(gl); ril = new Rilievo(gl); nube = new Nube(gl, liv, rum); scena = new Scena(ctx, D); alberi = new Alberi(gl, D.alberi); citta = new Citta(gl, D.citta);
  tDetr = new Tabella(gl, 160, 96); tScia = new Tabella(gl, 256, 2); tProf = new Tabella(gl, 512, 1, true); tLanci = new Tabella(gl, 64, 1);
  quali = new Qualita(gl, { min: 0.45, max: 1, inizio: piccolo ? 0.7 : 0.9 }); vuota = new Tabella(gl, 1, 1); vuota.manda();
  [globo, nuvole] = await Promise.all([immagine(gl, `dati/globo${liv === 'bassa' ? '-p' : ''}.webp`), immagine(gl, 'dati/nuvole.webp')]);
}
const altezza = (x, z) => { const h = ril.sito === sito ? ril.altezza(x, z) : 0, r = hypot(x, z), R = suoloE ? suoloE.raggio(t) : 0; return h * (R > 1 && !S?.cratere?.acqua ? liscio(0.55, 1.25, r / R) : 1) + (suoloE ? suoloE.altezza(r) : 0); };

// ---------- sole ed esposizione
function calcolaSole() {
  const h = val('ora'), f = sito.lat * PI / 180, d = 23.44 * PI / 180 * sin(2 * PI * (sito.giorno - 80) / 365), H = (h - 12) * PI / 12;
  const s = [-cos(d) * sin(H), sin(f) * sin(d) + cos(f) * cos(d) * cos(H), -(cos(f) * sin(d) - sin(f) * cos(d) * cos(H))], notte = liscio(0, -0.2, s[1]);
  sole = { dir: s, notte, esp: 0.62 * exp(mix(0, 3.0, notte) + 0.75 * liscio(0.35, 0, s[1]) * (1 - notte)) };
}
const geo = () => { const a = sito.lat * PI / 180, o = sito.lon * PI / 180, E = [-sin(o), cos(o), 0], U = [cos(a) * cos(o), cos(a) * sin(o), sin(a)], N = [-sin(a) * cos(o), -sin(a) * sin(o), cos(a)]; return [...E, ...U, ...N.map(v => -v)]; };

// ---------- evento
function parametri() { const m = $('materia').value; return { L: L(), materia: m, v: val('vel') * 1000, ang: val('ang'), suolo: sito.suolo, fondale: mare || sito.fondale || 4000 }; }
function prepara() { S = impatto(parametri()); etichette(); }
function torna() {
  fase = 'scelta'; prepara(); azzera(); t = -1e3; cam.modo = 'Asteroide'; calcolaSole(); { const u = su(corpo().p), e = base(u), d = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0); cam.yaw = atan2(d(sole.dir, e.x), d(sole.dir, e.z)) + 0.85; } cam.alza = 0.12; cam.dist = cam.meta = 5.2; document.body.dataset.fase = fase; $('esiti').hidden = true; suono.aggiorna(0, 0, 0); esp = 1; aggiornaViste();
}
function azzera() {
  det = scia = null; fatto = {}; dopo = 0; boato = false; fluido = false; scossa = 0; suoloE = new Suolo({ cratere: null }, tProf); tDetr.d.fill(0); tDetr.manda(); tScia.d.fill(0); tScia.manda(); nube.azzera(); nube.quota = 0; scena.nuova = true; restoN = 0; pausa = false; $('pausa').textContent = 'Ⅱ'; T = 0;
}
function lancia() {
  prepara(); azzera(); fase = 'evento'; document.body.dataset.fase = fase; const a = val('azi') * PI / 180; dir = [sin(a), -cos(a)]; t = -S.ingresso.durata - 3.5;
  scia = new Scia(S, tScia, dir); suoloE = new Suolo(S, tProf); Rb = min(raggioPalla(S.Eo), 7500, S.cratere ? S.cratere.Dt * (S.cratere.acqua ? 0.3 : 0.6) : 1e9); tPalla = lim(0.45 * (S.Eo / MT) ** 0.36, 0.05, 12); fluido = !S.ingresso.radente && (!S.cratere || S.cratere.D < 30000);
  const z = S.ingresso.hScoppio; tFine = lim(240 + S.cima / 45, 260, 1500) + (S.cratere ? S.cratere.tempo * 12 : 0);
  const H = max(Rb * 7, S.cima * 0.12); if (fluido) nube.prepara({ centro: [0, z, 0], H, giu: z > 0 ? z + Rb * 0.3 : Rb * 0.35, L: max(Rb * 6, H * 0.8) }, z > Rb * 4 ? () => 0 : (x, y) => ril.altezza(x, y) * 0.6);
  svuota(); scena.nuova = true; $('esiti').hidden = true; if ($('cam').value === 'Asteroide' || cam.modo === 'Asteroide') { $('cam').value = 'Regia'; } aggiornaViste(); inquadra($('cam').value); avvisa('');
}
// ---------- riavvolgere: una fotografia dello stato ogni due secondi guardati; quelle vecchie si diradano
let album = [], visto = 0; const PASSO = 2;
function svuota() { for (const f of album) nube.lascia(f.nube); album = []; visto = 0; }
function fotografa() {
  album.push({ visto, t, T, fatto: { ...fatto }, dopo, boato, scossa, restoN, frazN, esp, cam: { ...cam, o: [...cam.o], p: [...cam.p] }, det: det && det.foto(), nube: nube.fotografa(fluido && t > 0) });
  for (let i = 1; i < album.length - 1; i++) if (visto - album[i].visto > 13 && album[i + 1].visto - album[i - 1].visto < 11) { nube.lascia(album[i].nube); album.splice(i, 1); break; }
  if (album.length > 12) nube.lascia(album.splice(1, 1)[0].nube);
}
function riavvolgi(s = 10) {
  if (fase !== 'evento' || !album.length) return; const a = max(0, visto - s); let i = 0; album.forEach((f, j) => { if (abs(f.visto - a) < abs(album[i].visto - a)) i = j; }); const f = album[i];
  for (const g of album.splice(i + 1)) nube.lascia(g.nube); ({ visto, t, T, dopo, boato, scossa, restoN, frazN, esp } = f); fatto = { ...f.fatto };
  if (f.det) det.riprendi(f.det); else if (det) { det = null; tDetr.d.fill(0); tDetr.manda(); } suoloE.fermo = false; tProf.d.fill(0); tProf.manda(); suoloE.aggiorna(t, det); nube.riprendi(f.nube, S.ingresso.hScoppio > Rb * 4 ? () => 0 : altezza);
  if (cam.regista) Object.assign(cam, f.cam, { o: [...f.cam.o], p: [...f.cam.p], regista: true }); else if ($('cam').value !== 'Regia') { monta($('cam').value); cam.dist = cam.meta; }
  if (!fatto.esiti) $('esiti').hidden = true; scena.nuova = true; scena.ombrePronte = false; avvisa('');
}
function colpisci() { // istante zero: scoppio in aria o al suolo
  fatto.zero = true; if (S.cratere) { det = new Detriti(S, tDetr, tLanci); } scossa = S.cratere ? 1 : 0.3;
}
function avanza(dt) {
  T += dt; t += dt; if (t >= 0 && !fatto.zero) colpisci(); if (det) det.passo(min(dt, t)); suoloE.aggiorna(t, det);
  const d = cam.testimone ? hypot(cam.o[0], cam.o[1] - S.ingresso.hScoppio, cam.o[2]) : cam.dist * 0.7; if (!boato && t > 0 && !S.ingresso.radente && S.fronte.raggio(t) > d) { boato = true; const p = S.p(max(100, hypot(cam.o[0], cam.o[2]))); suono.boato(lim(0.15 + 0.25 * Math.log10(max(p, 10) / 100), 0.1, 1)); scossa = max(scossa, lim(p / 2e4, 0.1, 1.2)); }
}
function uniformNube() {
  const e = t, acceso = e > 0 && e < tPalla * 1.6, k = min(1, e / tPalla) ** 0.4, r = max(Rb * k, nube.cella * 1.6), v = e < tPalla ? 0.4 * Rb / tPalla * max(0.08, e / tPalla) ** -0.6 : 0, A = det?.arrivo, acqua = S.cratere?.acqua || (!S.cratere && sito.suolo === 'mare') ? 1 : 0, terra = S.ingresso.hScoppio < Rb * 2.5;
  const px = S.raggioPer(6000), R = S.fronte.raggio(max(t, 0));
  return { uSole: sole.dir, uK: 2.6 / Rb, uVento: sito.vento, uPalla: [0, S.ingresso.hScoppio + (S.ingresso.hScoppio ? 0 : Rb * 0.25 * k), 0, r], uPallaV: acceso ? [min(v, 700), 17 * spinta(), terra && !acqua ? 0.34 : 0.05, acqua && terra ? 0.55 : 0.02] : [0, 0, 0, 0],
    uAnello: A && !acqua && !sito.citta && A.forza > 0.03 ? [A.r, max(S.cratere.D * 0.16, nube.cella * 2), min(A.v * 0.55, 160), 0.7 * A.forza * lim(1.4 - A.r / (S.cratere.D * 4))] : [0, 1, 0, 0], uPolv: [min(R, terra ? px : px * 0.8, Rb * 5), acqua ? 0 : sito.citta ? 0.003 : 0.012, acqua, sito.umido] };
}
const lam = () => Rb * 1.25 * (1 + 0.8 * max(0, nube.quota - S.ingresso.hScoppio) / (Rb * 3));
const spinta = () => lim(S.cima / 9000, 1, 5);
function passoNube(dt) {
  nube.passo(dt, uniformNube()); const f = nube.forma; if ((nube.quota - f.centro[1] > f.H * 0.72 || nube.lato > 0.8) && f.H < 1.6e5) { nube.lato = 0; nube.allarga({ ...f, H: f.H * 1.28, L: f.L * 1.28 }, S.ingresso.hScoppio > Rb * 4 ? () => 0 : altezza); }
}
// Tempo automatico: reale durante la caduta, poi sempre più veloce, perché la nube impiega minuti a salire.
function velocita() { if (ritmo) return ritmo; if (t < 0) return 1; const c = S.cratere ? S.cratere.tempo : 1; return max(1, c / 7, t / (S.cratere ? max(9, c * 0.9) : 10)); }

// ---------- camera
const cam = { o: [0, 5e5, 0], yaw: 0, alza: 0.2, dist: 3000, meta: 3000, p: [0, 0, 0], giro: false, modo: 'Asteroide', suolo: [0, 0], quota: 0, vyaw: 0, valza: 0 };
const VISTE = ['Regia', 'Inseguimento', 'Panorama', 'Testimone', 'Cratere', 'Dall’alto', 'Dallo spazio'];
const scalaEv = () => S.cratere ? max(S.cratere.D * (S.cratere.acqua ? 0.6 : 0.9), Rb * 1.6) : max(Rb * 2, S.ingresso.hScoppio * 0.8);
function aggiornaViste() { const v = fase === 'scelta' ? ['Asteroide'] : VISTE.filter(k => k !== 'Cratere' || S.cratere); const c = $('cam').value; $('cam').replaceChildren(...v.map(k => new Option(k, k))); $('cam').value = v.includes(c) ? c : v[0]; $('cam').disabled = fase === 'scelta'; }
function inquadra(k) {
  cam.regista = k === 'Regia'; if (cam.regista) k = t < 0 && S.ingresso.durata > 4 ? 'Inseguimento' : 'Panorama'; monta(k); cam.dist = cam.meta; if (scena) scena.nuova = true;
}
function monta(k) {
  const a = atan2(dir[0], -dir[1]), E = scalaEv(), z = S.ingresso.hScoppio; cam.modo = k; cam.giro = false; cam.testimone = false; cam.segue = false; cam.p = [0, z, 0]; cam.yaw = PI - a + 1.9; cam.tShot = 0;
  if (k === 'Inseguimento') { cam.meta = 9; cam.yaw = PI - a + 2.5; cam.alza = 0.28; }
  else if (k === 'Panorama') { cam.alza = z ? 0.06 : 0.16; const hv = t < 0 ? corpo()?.h || 0 : 0; cam.meta = max(z ? z * 2.6 + Rb * 4 : E * 5.2, hv * 1.9); cam.giro = true; cam.segue = true; cam.p = [0, hv ? max(hv * 0.48, z * 0.62) : z ? z * 0.62 : E * 0.45, 0]; }
  else if (k === 'Testimone') { cam.testimone = true; const d = val('dist') * 1000; cam.yaw = sito.riva ?? PI - a + 1.7; cam.o = [sin(cam.yaw) * d, 0, cos(cam.yaw) * d]; cam.vyaw = 0; cam.valza = z ? atan2(z, d) * 0.75 : 0.1; }
  else if (k === 'Cratere') { cam.alza = 0.42; cam.meta = S.cratere.D * 1.9; cam.giro = true; cam.p = [0, 0, 0]; }
  else if (k === 'Dall’alto') { cam.alza = 1.35; cam.meta = max(E * 5, nube.quota * 3.5, S.cratere ? min(S.alberi * 1.6, E * 9) : S.alberi * 1.6, 4000); cam.p = [0, 0, 0]; }
  else if (k === 'Dallo spazio') { cam.alza = 0.62; cam.meta = max(9e5, min(E * 9, 9e6)); cam.p = [0, 0, 0]; cam.giro = true; }
}
function regia(dt) { // sequenza di inquadrature
  if (!cam.regista) return; cam.tShot += dt; const grande = S.cratere && S.cratere.D > 25000, c = S.cratere?.tempo || tPalla;
  const vuole = t < -max(2.4, S.ingresso.durata * 0.34) ? 'Inseguimento' : grande ? (t < c * 0.35 ? 'Panorama' : t < c * 9 ? 'Dallo spazio' : t < tFine ? 'Dall’alto' : 'Cratere') : t < tFine ? 'Panorama' : S.cratere ? 'Cratere' : 'Dall’alto';
  if (vuole !== cam.scena) { cam.scena = vuole; if (cam.modo !== vuole) { monta(vuole); cam.dist = cam.meta; scena.nuova = true; } }
}
function muovi(dt) {
  if (fase === 'evento') regia(dt); const c = corpo(); scossa *= exp(-dt * 1.6);
  if (cam.modo === 'Asteroide' || cam.modo === 'Inseguimento') {
    if (fase === 'scelta') cam.yaw += dt * 0.05; if (!c || c.via_ || (fase === 'evento' && (t > (S.cratere ? -0.02 : S.ingresso.radente ? 1e9 : 0.6)))) { if (fase === 'evento') { monta('Panorama'); cam.dist = cam.meta; scena.nuova = true; } }
    else { cam.dist = mix(cam.dist, cam.meta, 1 - exp(-dt * 5)); const r = c.r, u = su(c.p), e = base(u); const d = [0, 1, 2].map(i => e.x[i] * sin(cam.yaw) * cos(cam.alza) + u[i] * sin(cam.alza) + e.z[i] * cos(cam.yaw) * cos(cam.alza)); cam.o = c.p.map((v, i) => v + d[i] * r * cam.dist); cam.mira = c.p; if (fase === 'scelta') { const alto = innerWidth < innerHeight, f = d.map(v => -v), l = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]], n = hypot(...l) || 1, k = r * cam.dist; cam.mira = c.p.map((v, i) => v + (alto ? -u[i] * 0.3 : l[i] / n * 0.12) * k); } cam.alto = u; cam.d = r * cam.dist; cam.quota = quota(cam.o); cam.suolo = arcoS(cam.o); return; }
  }
  cam.alto = [0, 1, 0]; if (cam.giro) cam.yaw += dt * 0.018;
  if (cam.testimone) { const d = val('dist') * 1000, q = [sin(cam.yaw) * d, cos(cam.yaw) * d], h = altezza(...q) + (sito.citta ? tetto(q) : 14), o = nello(q, h), u = su(o), e = base(u), a = atan2(-o[0], -o[2]) + cam.vyaw, v = scossa * 0.012; const b = cam.valza + (random() - 0.5) * v; cam.o = o; cam.suolo = q; cam.quota = h; cam.alto = u; cam.d = d; cam.mira = [0, 1, 2].map(i => o[i] + (e.x[i] * sin(a) * cos(b) + u[i] * sin(b) + e.z[i] * cos(a) * cos(b)) * 1000); return; }
  if (cam.segue && fase === 'evento') { const E = scalaEv(), q = fluido ? nube.quota : 0, Q = det ? det.Zm : 0, m = max(E * 5.2, q * 3.3, S.ingresso.hScoppio * 2.6 + Rb * 4, S.cratere ? min(Q * 2.2, E * 9) : 0); const hv = t < 0 ? corpo()?.h || 0 : 0; cam.meta = max(m, hv * 1.9); const y = hv ? max(hv * 0.48, S.ingresso.hScoppio * 0.62) : max(S.ingresso.hScoppio * 0.62, E * 0.45, q * 0.44); cam.p[1] = mix(cam.p[1], y, 1 - exp(-dt * (t < 0 ? 4 : 1))); }
  cam.dist = mix(cam.dist, cam.meta, 1 - exp(-dt * (cam.segue ? (t < 0 ? 4 : 0.9) : 5)));
  let o = [cam.p[0] + sin(cam.yaw) * cos(cam.alza) * cam.dist, cam.p[1] + sin(cam.alza) * cam.dist, cam.p[2] + cos(cam.yaw) * cos(cam.alza) * cam.dist]; const q = arcoS(o), g = altezza(...q), alt = max(g + max(12, cam.dist * 0.012), quota(o)); o = nello(q, alt);
  const v = scossa * cam.dist * 0.0016; o[1] += (random() - 0.5) * v; o[0] += (random() - 0.5) * v; cam.o = o; cam.suolo = q; cam.quota = alt; cam.mira = cam.p; cam.d = cam.dist;
}
let tettoQ = '', tettoH = 14; const tetto = q => { const k = q.map(v => Math.round(v / 8)).join(); if (k !== tettoQ) { tettoQ = k; tettoH = max(70, citta.tetto(...q) + 8); } return tettoH; };
const su = p => { const a = [p[0], RT + p[1], p[2]], l = hypot(...a); return a.map(v => v / l); }, quota = p => hypot(p[0], RT + p[1], p[2]) - RT, arcoS = p => { const l = hypot(p[0], p[2]); if (l < 1) return [p[0], p[2]]; const r = RT * atan2(l, RT + p[1]); return [p[0] / l * r, p[2] / l * r]; };
const nello = (q, h) => { const r = hypot(...q), a = r / RT, s = r > 1e-3 ? sin(a) * (RT + h) / r : 1; return [q[0] * s, h - 2 * sin(a / 2) ** 2 * (RT + h), q[1] * s]; };
const base = u => { const k = abs(u[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1], d = k.reduce((s, v, i) => s + v * u[i], 0), x = k.map((v, i) => v - u[i] * d), l = hypot(...x), X = x.map(v => v / l); return { x: X, z: [X[1] * u[2] - X[2] * u[1], X[2] * u[0] - X[0] * u[2], X[0] * u[1] - X[1] * u[0]] }; };
function corpo() {
  if (fase === 'scelta') { const p = [2.2e5, 5.2e5, 1.6e5], l = hypot(...p); return { p, via: p.map(v => -v / l), r: L() / 2, v: 0, h: quota(p), q: 0 }; }
  const c = scia?.dove(t); if (!c) return null; if (c.fine || t > (S.cratere ? 0 : S.ingresso.radente ? 1e9 : 0.8)) c.via_ = true; c.r = max(c.r, S.L / 2); return c;
}
function matrice() { const a = innerWidth / innerHeight, fov = (cam.testimone ? (a < 1 ? 78 : 62) : a < 1 ? 60 : 44) * PI / 180, v = max(0.02, min(cam.quota > 3e5 && cam.modo !== 'Asteroide' && cam.modo !== 'Inseguimento' ? cam.quota * 0.2 : 1e9, cam.d * 0.02, cam.testimone ? 1.5 : 1e9)); const m = vista(cam.o, cam.mira, fov, a, v, max(4e7, v * 10), cam.alto); return Object.assign(m, { suolo: cam.suolo, quota: cam.quota }); }

// ---------- comandi
const it = (v, c = 0) => v.toLocaleString('it', { maximumFractionDigits: c });
export const metri = v => v >= 1e5 ? it(v / 1000) + ' km' : v >= 1000 ? it(v / 1000, 1) + ' km' : v >= 20 ? it(Math.round(v)) + ' m' : it(v, 1) + ' m';
const energia = E => { const k = E / KT; return k < 0.01 ? it(k * 1e6) + ' kg di tritolo' : k < 1 ? it(k * 1000) + ' tonnellate' : k < 1000 ? it(k, k < 10 ? 1 : 0) + ' chilotoni' : k < 1e6 ? it(k / 1000, k < 1e4 ? 1 : 0) + ' megatoni' : k < 1e9 ? it(k / 1e6, k < 1e7 ? 1 : 0) + ' mila megatoni' : it(k / 1e9, k < 1e10 ? 1 : 0) + ' milioni di megatoni'; };
const anni = a => a < 1 ? 'più volte l’anno' : a < 2 ? 'ogni anno' : a < 1e4 ? `ogni ${it(+a.toPrecision(2))} anni` : a < 1e6 ? `ogni ${it(+(a / 1e3).toPrecision(2))} mila anni` : `ogni ${it(+(a / 1e6).toPrecision(2))} milioni di anni`;
const massa = kg => kg < 1e6 ? it(+(kg / 1000).toPrecision(2)) + ' t' : kg < 1e9 ? it(+(kg / 1e6).toPrecision(2)) + ' mila t' : kg < 1e12 ? it(+(kg / 1e9).toPrecision(2)) + ' milioni di t' : it(+(kg / 1e12).toPrecision(2)) + ' miliardi di t';
function etichette() {
  if (!S) return; $('o-diam').value = metri(L()); $('o-vel').value = it(val('vel'), 1) + ' km/s'; $('o-ang').value = val('ang') + '°'; $('o-azi').value = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'][Math.round(val('azi') / 45) % 8];
  const h = val('ora'); $('o-ora').value = `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; $('o-dist').value = val('dist') + ' km'; $('massa').textContent = massa(S.ingresso.m0); $('energia').textContent = energia(S.E); $('freq').textContent = anni(S.ogni);
}
const chiaro = () => { $('evento').value = 'libero'; evento = null; mare = 0; };
for (const k of ['diam', 'vel', 'ang', 'materia']) $(k).addEventListener('input', () => { chiaro(); prepara(); });
for (const k of ['azi', 'ora', 'dist']) $(k).oninput = etichette;
$('sito').replaceChildren(...Object.entries(SITI).map(([k, s]) => new Option(s.nome, k))); $('sito').onchange = () => { chiaro(); caricaSito($('sito').value).then(torna); };
$('materia').replaceChildren(...Object.entries(MATERIE).map(([k, m]) => new Option(m.nome, k)));
$('evento').replaceChildren(new Option('Asteroide su misura', 'libero'), ...EVENTI.map(e => new Option(e.nome, e.id)));
$('evento').onchange = () => { const e = EVENTI.find(e => e.id === $('evento').value); if (e) scegli(e); };
async function scegli(e) { indagine = null; $('indizi').hidden = true; await caricaSito(e.sito); evento = e; $('evento').value = e.id; mare = e.mare || 0; $('sito').value = e.sito; $('diam').value = Math.log10(e.L); $('vel').value = e.v; $('ang').value = e.ang; $('dist').value = e.dist || 30; $('materia').value = e.materia; torna(); $('nota').textContent = e.testo; }
$('lancia').onclick = lancia; $('nuovo').onclick = torna; $('capo').onclick = lancia;
$('indietro').onclick = () => riavvolgi();
$('pausa').onclick = () => { pausa = !pausa; $('pausa').textContent = pausa ? '▶' : 'Ⅱ'; };
$('tempo').onclick = () => { const v = [0, 0.1, 1, 10, 60]; ritmo = v[(v.indexOf(ritmo) + 1) % v.length]; };
$('cam').onchange = () => { inquadra($('cam').value); $('distanza').hidden = $('cam').value !== 'Testimone'; };
$('audio').onclick = e => { suono.attiva(!suono.acceso); e.currentTarget.setAttribute('aria-pressed', suono.acceso); };
$('opz').onclick = () => $('pannello').showModal(); $('sfide').onclick = elenco; for (const b of document.querySelectorAll('.chiudi')) b.onclick = () => b.closest('dialog').close();
$('dettaglio').value = arch.dati.dettaglio; $('dettaglio').onchange = () => { arch.dati.dettaglio = $('dettaglio').value; arch.scrivi(); location.reload(); };
function elenco() { $('lista').replaceChildren(...INDAGINI.map(s => { const b = document.createElement('button'); b.className = 'sfida'; b.innerHTML = `${arch.dati.indagini[s.id] ? '<em>Risolta</em>' : ''}${s.nome}<span>${s.testo}</span>`; b.onclick = () => { $('elenco').close(); avviaIndagine(s); }; return b; })); $('elenco').showModal(); }
async function avviaIndagine(s) { indagine = { ...s, prove: 0 }; await caricaSito(s.sito); chiaro(); $('sito').value = s.sito; Object.assign($('diam'), { value: 1.7 }); $('vel').value = 20; $('ang').value = 45; $('materia').value = 'roccia'; torna(); $('indizi').hidden = false; $('indizi').innerHTML = `<b>${s.nome}</b>${s.indizi.map(i => `<span>${i}</span>`).join('')}`; $('nota').textContent = 'Trova un asteroide che spieghi tutti gli indizi, poi lancialo.'; }
let tAvviso = 0; function avvisa(s, dura = 5) { $('avviso').textContent = s; $('avviso').style.opacity = s ? 1 : 0; tAvviso = dura; }
const dita = new Map();
tela.onpointerdown = e => { dita.set(e.pointerId, e); tela.setPointerCapture(e.pointerId); cam.giro = false; };
tela.onpointermove = e => { const v = dita.get(e.pointerId); if (!v) return; const dx = e.clientX - v.clientX, dy = e.clientY - v.clientY; dita.set(e.pointerId, e); if (dita.size > 1) { const o = [...dita.values()].find(p => p.pointerId !== e.pointerId), d = p => max(8, hypot(p.clientX - o.clientX, p.clientY - o.clientY)); zoom(d(v) / d(e)); return; } if (cam.testimone) { cam.vyaw += dx * 0.003; cam.valza = lim(cam.valza + dy * 0.003, -0.6, 1.4); } else { cam.yaw -= dx * 0.005; cam.alza = lim(cam.alza + dy * 0.004, cam.modo === 'Asteroide' || cam.modo === 'Inseguimento' ? -1.4 : 0.01, 1.54); } };
tela.onpointerup = tela.onpointercancel = e => dita.delete(e.pointerId); tela.oncontextmenu = e => e.preventDefault();
function zoom(k) { if (cam.testimone) { $('dist').value = lim(val('dist') * k, 1, 400); etichette(); return; } cam.segue = false; cam.meta = cam.modo === 'Asteroide' || cam.modo === 'Inseguimento' ? lim(cam.meta * k, 2.6, 60) : lim(cam.meta * k, 60, 2.6e7); }
tela.addEventListener('wheel', e => { e.preventDefault(); zoom(exp(lim(e.deltaY, -200, 200) * 0.0013)); }, { passive: false });
addEventListener('keydown', e => { if (e.target.matches('select,input') || document.querySelector('dialog[open]') || !pronto) return; if (e.key === ' ' && !e.target.matches('button')) { e.preventDefault(); $('pausa').click(); } else if (e.key === 'Enter' && !e.target.matches('button')) lancia(); else if (e.key === 'ArrowLeft') riavvolgi(); else if (e.key === '+' || e.key === '-') zoom(e.key === '+' ? 0.8 : 1.25); });
comandi({ dove: 'header', nascondi: 'header,footer,#dati,#avviso,#scelta,#esiti,#indizi' });

// ---------- esiti
function esiti() {
  fatto.esiti = true; const c = S.cratere, i = S.ingresso, r = [], d = (a, b) => r.push(`<div><span>${a}</span><b>${b}</b></div>`); d('Energia', energia(S.E));
  if (i.radente) { d('Quota minima', metri(i.hScoppio)); d('Energia lasciata nell’aria', i.persa < 1e-3 ? 'meno dello 0,1%' : it(i.persa * 100, 1) + '%'); } else if (i.inAria) d('Scoppio in aria', metri(i.hScoppio)); else { d(c.acqua ? 'Cavità nell’acqua' : 'Cratere', metri(c.D)); if (!c.acqua) d('Profondità', metri(c.prof)); if (S.fondo) d('Cratere sul fondale', metri(S.fondo.D)); d('Velocità al suolo', it(i.vSuolo / 1000, 1) + ' km/s'); if (S.magnitudo > 1) d('Terremoto equivalente', 'magnitudo ' + it(S.magnitudo, 1)); }
  if (S.onda) d('Onda a 500 km', metri(S.onda(5e5))); if (!c?.acqua) d('Alberi abbattuti fino a', S.alberi > 100 ? metri(S.alberi) : 'nessuno'); d('Vetri rotti fino a', S.vetri > 100 ? metri(S.vetri) : 'nessuno'); d('Frequenza media', anni(S.ogni));
  let testa = c ? c.acqua ? 'Impatto in mare' : c.semplice ? 'Cratere semplice' : c.D < 5e4 ? 'Cratere con picco centrale' : 'Bacino con anelli' : 'Esploso in aria', nota = evento?.testo || '';
  if (i.radente) { testa = 'Ha sfiorato la Terra'; nota = 'Troppo radente e veloce: attraversa l’aria alta e torna nello spazio.'; }
  if (indagine) { if (!S.contata) { S.contata = true; indagine.prove++; } const m = indagine.giudica(S).filter(x => !x[1]), ok = !m.length; if (ok) { arch.dati.indagini[indagine.id] = 1; arch.scrivi(); } testa = ok ? 'Caso risolto' : 'Non torna ancora'; nota = ok ? indagine.soluzione : 'Non corrisponde: ' + m.map(x => x[0]).join('; ') + '.'; }
  $('esiti').innerHTML = `<button id="piega" aria-expanded="true"><b>${testa}</b><span aria-hidden="true"></span></button><div class="corpo"><p>${nota}</p>${r.join('')}</div>`; const apri = v => { $('esiti').classList.toggle('chiuso', !v); $('piega').setAttribute('aria-expanded', v); }; $('piega').onclick = () => apri($('esiti').classList.contains('chiuso')); apri(!!indagine || min(innerWidth, innerHeight) > 560); $('esiti').hidden = false;
}

// ---------- caricamento
async function caricaSito(k) {
  if (chiave === k && ril.sito === SITI[k] || (chiave === k && !SITI[k].file && regione === globo)) { sito = SITI[k]; return; } const q = ++serie; pronto = false; $('attesa').hidden = false; const s = SITI[k];
  try {
    let r = globo; if (s.file) { [r] = await Promise.all([immagine(gl, `dati/${s.file}r.webp`, false), ril.carica(s)]); if (s.citta && !citta.pronta) await citta.carica(`dati/${s.file}-citta.gz`, ril); } else { ril.sito = null; ril.h = null; } if (q !== serie) return; if (regione && regione !== globo) gl.deleteTexture(regione); regione = r; sito = s; chiave = k; $('ora').value = s.ora; soleVecchio = ''; $('attesa').hidden = true; pronto = true;
  } catch (e) { console.error(e); $('attesa').innerHTML = 'Il luogo non si è caricato. <a href="./">Riprova</a>'; throw e; }
}
const REG = { arizona: [-117, -105, 30.5, 39.5], tunguska: [92, 112, 56.5, 65.5], newyork: [-80, -68, 36.25, 45.25] };
const uReg = () => { const r = REG[chiave]; return r ? [(r[0] + 180) / 360, (90 - r[3]) / 180, 360 / (r[1] - r[0]), 180 / (r[3] - r[2])] : [2, 2, 1, 1]; };

// ---------- fotogramma
let lento = 0, giri = 0;
function alleggerisci(ms) {
  if (arch.dati.dettaglio !== 'auto' || liv === 'bassa' || chiede.has('dettaglio') || ms > 400) return; lento = ms > 42 && quali.scala <= quali.min + 0.01 ? lento + ms : max(0, lento - ms * 2);
  if (lento > 5000) { lento = 0; try { sessionStorage.setItem('bolide-livello', liv === 'alta' ? 'media' : 'bassa'); } catch { return; } location.reload(); }
}
export function fotogramma(dt, ora, ms) {
  if (!pronto) return; alleggerisci(ms); const scala = quali.passo(ms), px = min(devicePixelRatio, D.px), W = Math.round(innerWidth * px), H = Math.round(innerHeight * px);
  if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; } calcolaSole(); giri++;
  const ev = fase === 'evento', k = ev ? velocita() : 1, ds = pausa ? 0 : dt * k;
  if (ev && ds) {
    if (!album.length || visto - album[album.length - 1].visto >= PASSO) fotografa(); visto += dt;
    if (dopo < 1 || t < tFine) { let r = ds; while (r > 1e-6) { const s = min(r, max(0.05, t > 0 ? t * 0.05 : 0.1)); avanza(s); r -= s; } } else t += ds * 6;
    if (fluido && t > 0 && t < tFine) { restoN += ds; dtN = lim(nube.cella / max(60, min(500, sqrt(9.8 * Rb * spinta()) * 1.6)) * 0.9, 0.012, 1.2); if (t < tPalla * 1.6) dtN = min(dtN, tPalla / 14); if (restoN > dtN * 2) dtN = min(restoN / 2, dtN * 2.2); let n = 0; while (restoN >= dtN && n < 2) { passoNube(dtN); restoN -= dtN; n++; } if (restoN > dtN) restoN = dtN; frazN = restoN / dtN; if (giri % 5 === 0) nube.misura(); }
    if (t > tFine) dopo = min(1, dopo + dt / 5); if (t > (S.cratere ? max(S.cratere.tempo * 5, 30) : 25) && !fatto.esiti) esiti();
  } else if (!ev) T += dt;
  muovi(dt); const m = matrice(), c = corpo(), R = ev && t > 0 ? S.fronte.raggio(t) : 0;
  // luce dell'evento
  let lume = [0, 0, 0, 1], colore = [0, 0, 0]; const cal = T => [22130, 26160, 31970].map(a => 900 * exp(-a * (1 / T - 1 / 6000))), P = p => sqrt(p / (4 * PI * PI * 900 * 425));
  if (ev && c && !c.via_ && (t < 0.8 || S.ingresso.radente)) { const w = P(c.q * c.v * 0.17); if (w > 0.5) { lume = [...c.p, min(max(w, 1), S.Rf)]; colore = cal(6300); } }
  let temp = 0; if (ev && t >= 0 && !S.ingresso.radente) { const mr = S.cratere?.acqua, tau = tPalla * (mr ? 2.2 : 7), pot = 0.0045 * S.Eo / tau * exp(-t / tau) * (1 + 5 * exp(-t / (tau * 0.08))), z = S.ingresso.hScoppio, w = P(pot); temp = 6800 / (1 + t / (tPalla * (mr ? 1.6 : 5))) ** 0.62; if (w > 1 && t < tau * 9) { const y = z ? z : max(Rb * 0.5, 0) + min(t * 0.35 * sqrt(9.8 * Rb), Rb * 5); lume = [0, y, 0, min(w, S.Rf * 0.5)]; colore = cal(lim(6600 - t / tau * 900, 2600, 6600)); } }
  const dl = max(hypot(cam.o[0] - lume[0], cam.o[1] - lume[1], cam.o[2] - lume[2]), 1), irr = colore[1] * PI * min(1, (lume[3] / dl / 0.3) ** 2), vicinoC = cam.modo === 'Inseguimento' && c ? lim(c.v * c.v * aria_(c.h) / 5e3, 0, 120) : 0;
  const spazio = liscio(3e4, 2e5, cam.quota), vuole = sole.esp * mix(1, 0.8, spazio) / (1 + (irr * 0.16 * (1 + 14 * sole.notte)) ** 0.85 + vicinoC); esp += (vuole - esp) * (1 - exp(-dt * (vuole < esp ? 14 : 0.8))); if (!ev) esp = vuole;
  if (suoloE && ev) scia?.disegna(t); if (det && ev && (t < (S.cratere?.tempo || 0) * 40)) det.disegna();
  const firma = sole.dir.map(v => v.toFixed(3)).join(), cal2 = sito.suolo === 'mare' ? 1 : chiave === 'arizona' ? 0.8 : 1.3;
  const cr = S.cratere, tr = ev ? scia : null, Rk = suoloE.raggio(t), chia = 1 - dopo, dw = det && det.attivi ? (cr.acqua ? 40 : 9) / det.R * chia * sgombra : 0; sgombra += ((cam.modo === 'Cratere' ? 0 : 1) - sgombra) * (1 - exp(-dt * 2));
  const U = { ...(ril.h ? ril.uniform : { uH0: vuota, uH1: vuota, uH2: vuota, uM0: vuota, uM1: vuota, uM2: vuota, uC0: vuota, uC1: vuota, uC2: vuota }), uRum: rum, uSole: sole.dir, uTempo: T, uNotte: sole.notte, uCaligine: cal2, uPassiA: D.aria, uLume: lume, uLumeC: colore, uGlobo: globo, uNuvole: nuvole, uRegione: regione, uReg: uReg(), uGeo: geo(), uTinta: sito.tinta, uPolvereC: sito.polvere, uBase: ril.base || 0, uRilievo: ril.h ? 1 : 0, uProf: tProf, uCrat: [Rk, suoloE.max, cr?.acqua ? 1 : 0, t], uLiscia: 1, uAcqueV: sito.citta ? 1 : 0, uPolverone: [R, max(S.case_, 1), max(t, 0), sito.citta && ev && t > 0 && S.case_ > 100 ? exp(-t / 90) * chia : 0],
    uAstro: ev && c && !c.via_ && (t < 0.8 || S.ingresso.radente) && cam.modo !== 'Inseguimento' ? 1 : 0, uFronte: [R, max(R * 0.02, 25), R && t < 400 && sito.suolo !== 'mare' ? lim(S.p(R) / 25000) * 0.42 : 0, R > S.Rf * 1.5 && t < 200 ? lim(S.p(R) / 90000, 0, 1) * 0.6 : 0], uScoppio: [0, S.ingresso.hScoppio, 0], uBruciato: ev && t > 0 ? [bruciato(), lim(t / tPalla / 3) * (sito.suolo === 'mare' ? 0 : 0.75), min(R, S.raggioPer(18000)), lim(t / 30) * exp(-t / 900) * (sito.citta ? 0.12 : cr || Rb > S.ingresso.hScoppio * 0.3 ? 1 : 0.35)] : [1, 0, 1, 0], uAlte: liscio(1.2e4, 4e4, cam.quota) * 0.9, uVarco: max(ev && S.ingresso.radente ? 7e5 : ril.h ? 1.1e5 : 0, ev && t > 0 ? min(R, S.raggioPer(4500), scalaEv() * 14) : 0),
    uOmbraC: [0, 0, ombraLato()], uLam: lam(), uTc: lim(0.45 * lam() / sqrt(9.8 * Rb * spinta()), 1, 40), uEst: 5.2 / Rb * chia * sgombra, uK: 2.6 / Rb, uTK: temp, uDetr: tDetr, uScia: tScia, uDet: det ? [det.Rm, det.Zm, 1, dw] : [1, 1, 1, 0], uDet2: [dir[0], dir[1], lim((50 - S.ang) / 50) * 0.75, cr?.acqua ? 1 : 0], uTr0: tr ? tr.A : [0, 0, 0], uTr1: tr ? tr.B : [0, 1, 0], uTrN: tr ? tr.N : [0, 1, 0], uTr: tr && t > tr.ta ? [tr.largo, tr.curva, tr.testa, chia > 0.02 ? 1 : 0] : [1, 1, 0, 0], uFluido: fluido && t > 0 && chia * sgombra > 0.05 ? 1 : 0 };
  const nu = nube.base.uGX ? nube.uniform(frazN) : { uBMin: [0, 0, 0], uBMax: [1, 1, 1], uGX: [0, 1, 1, 0], uGY: [0, 1, 1, 0], uGZ: [0, 1, 1, 0], ...nube.base, uS: vuota, uS0: vuota, uL: vuota, uL0: vuota, uVel: vuota };
  quali.inizio(); if (firma !== soleVecchio) { soleVecchio = firma; scena.cielo(U); }
  if (giri % (ev ? 3 : 30) === 1 || !scena.ombrePronte) { scena.ombre(U, nu, { uCam: cam.o, uTras: scena.tras, uCielo: scena.lut }); scena.ombrePronte = true; }
  const mostraC = c && !c.via_ && (hypot(...c.p.map((v, i) => v - cam.o[i])) < c.r * 4000), rel = mostraC && cam.o.map((v, i) => (v - c.p[i]) / c.r), pc = c && c.v ? 0.00012 * c.v * c.v * sqrt(max(1e-9, aria_(c.h))) : 0, caldo = mostraC && ev ? min(6200, 900 + 5600 * lim(pc / 3500) ** 0.4) : 0;
  scena.disegna({ w: Math.round(W * scala), h: Math.round(H * scala), W, H, cam: m, U, nube: nu, esposizione: esp, volumi: ev && (t > (tr?.ta ?? 0)) && (chia * sgombra > 0.02), misto: cam.modo === 'Inseguimento' ? 0.4 : 0.16, velo: 0, bagliore: 0.4,
    corpo: mostraC ? { uCorpo: [...c.p, c.r], uRel: rel, uVia: c.via, uGiroC: [T * 0.11, T * 0.17, 1], uRoccia: ROCCE[$('materia').value], uCaldo: pc > 6 ? caldo : 0, uCoda: 16, uRotto: ev && c.h < S.ingresso.hRotto * 0.55 && S.ingresso.inAria ? 1 : 0 } : null,
    massi: det && !cr.acqua && t < cr.tempo * 14 ? { uMas: [det.R, cr.tempo, t, max(0.02, k / 50)], uMas2: [dir[0], dir[1], lim((50 - S.ang) / 50) * 0.5, det.R * 0.006], uLanci: tLanci, uMassoL: [1.2 + sole.dir[1] * 2, 1.2 + sole.dir[1] * 1.9, 1.3 + sole.dir[1] * 1.7] } : null,
    citta: sito.citta && cam.quota < 6e4 ? (b, u) => citta.disegna(b, u, cam, m.vp, { uUrto: [R, S.case_, S.torri, S.vetri], uUrto2: [Rk, max(t, 0), 0, 0], uAccese: liscio(0.12, -0.08, sole.dir[1]) }) : null,
    alberi: sito.alberi && ril.h && cam.quota < 6000 ? (b, u) => alberi.disegna(b, u, cam, { S, t: ev ? t : -1, R, Rk }) : null });
  quali.fine(); if ((tAvviso -= dt) < 0) $('avviso').style.opacity = 0;
  if (ev) suono.aggiorna(t > 0 && boato ? lim(1.2 * exp(-(t - S.fronte.arrivo(cam.d)) / 60)) * 0.6 : 0, cam.modo === 'Inseguimento' ? lim(pc / 2500) : 0, cam.testimone ? 0.05 : 0.02);
  if (giri % 8 === 0 && ev) strumenti(c, k, R);
}
const ROCCE = { ghiaccio: [0.075, 0.07, 0.066], porosa: [0.085, 0.078, 0.07], roccia: [0.2, 0.17, 0.14], ferro: [0.2, 0.185, 0.17] };
const aria_ = h => exp(-h / 7200) * 1.225, ombraLato = () => fase !== 'evento' ? 16000 : max(12000, scalaEv() * 12);
let sgombra = 1, bruC = null; const bruciato = () => { if (bruC?.S !== S) { let a = 1, b = 5e6; for (let i = 0; i < 40; i++) { const k = sqrt(a * b); S.calore(k) * (S.ingresso.inAria ? 1 : 0.8) > 2.5e5 ? a = k : b = k; } bruC = { S, r: a }; } return bruC.r; };
function strumenti(c, k, R) {
  const s = abs(t), o = s < 90 ? it(s, s < 10 ? 1 : 0) + ' s' : s < 5400 ? it(s / 60, 0) + ' min' : 'ore dopo'; $('orologio').textContent = dopo ? 'Quando la polvere si posa' : (t < 0 ? '− ' : '+ ') + o; $('tempo').textContent = ritmo ? (ritmo < 1 ? '1/10×' : ritmo + '×') : `Auto ${k < 1.05 ? 1 : it(k, k < 10 ? 1 : 0)}×`;
  let r; if (t < 0) r = [['Quota', metri(max(0, c.h))], ['Velocità', it(c.v / 1000, 1) + ' km/s'], ['Aria davanti', it(aria_(c.h) * c.v * c.v / 101325, c.h > 6e4 ? 1 : 0) + ' atm']];
  else if (S.ingresso.radente && !c?.fine) r = [['Quota', metri(c.h)], ['Velocità', it(c.v / 1000, 1) + ' km/s']];
  else { r = S.ingresso.radente ? [] : [['Fronte d’urto', metri(R)]]; if (fluido && nube.quota > 50) r.push(['Nube', metri(nube.quota)]); if (S.cratere) r.push([S.cratere.acqua ? 'Cavità' : 'Cratere', metri(S.cratere.acqua ? S.cratere.D * min(1, t / S.cratere.tempo) ** 0.42 : suoloE.raggio(t) * 2)]); }
  if (cam.testimone) { const d = val('dist') * 1000, p = S.p(d), a = S.fronte.arrivo(d); r.push(['Da qui', t < 0 ? metri(d) : S.ingresso.radente ? 'nessun boato' : t < a ? `boato tra ${it(a - t)} s` : `vento ${it(ventoDa(p) * 3.6)} km/h`]); }
  $('righe').innerHTML = r.map(x => `<div>${x[0]} <i>${x[1]}</i></div>`).join('');
}
seContestoPerso(tela, () => { pronto = false; }, () => location.reload());
document.body.dataset.fase = fase;
await costruisci(); await scegli(EVENTI.find(e => e.id === chiede.get('evento')) || EVENTI[0]);
if (chiede.has('prova')) window.B = { get pronto() { return pronto; }, get S() { return S; }, get t() { return t; }, set t(v) { t = v; }, get stato() { return { t, quota: nube.quota, cella: nube.cella, Rb, tPalla, cima: S.cima, fluido, liv, esp, cam: cam.modo, tFine, det: det && { a: det.attivi, Rm: det.Rm, Zm: det.Zm } }; }, cam, nube, scena, quali, lancia, scegli, inquadra, torna, riavvolgi, get album() { return album.map(f => [f.visto, f.t, !!f.nube.m]); }, get visto() { return visto; }, fotogramma, val, avviaIndagine, INDAGINI, ritmo: v => { ritmo = v; }, pausa: v => { pausa = v; } };
if (!chiede.has('fermo')) ciclo(fotogramma);
