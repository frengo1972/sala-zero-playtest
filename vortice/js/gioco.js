import { Tornado, scalaEF, lcl, G, RHO } from './tornado.js';
import { genera, quota, strada, MAGLIA_S } from './mondo.js';
import { Danni } from './danni.js';
import { Veicolo } from './veicolo.js';
import { Scena, QUALITA } from './scena.js';
import { V } from './gl.js';
import { Audio_ } from './audio.js';
import { MISSIONI } from './missioni.js';
import { COME } from './come.js';
import { Qualita } from './motore/qualita.js';
import { comandi as pulsanteComandi } from './motore/comandi.js';

const $ = id => document.getElementById(id), rad = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, num = (x, n = 0) => x.toLocaleString('it-IT', { minimumFractionDigits: n, maximumFractionDigits: n }), kmh = v => Math.round(v * 3.6);
const CHIAVE = 'vortice-v1' + (location.pathname.includes('playtest') ? '-playtest' : '');
const salva = Object.assign({ stelle: {}, vol: 0.7, q: 'auto', sug: true, calmo: matchMedia('(prefers-reduced-motion: reduce)').matches }, leggi());
function leggi() { try { return JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch { return {}; } }
function scrivi() { try { localStorage.setItem(CHIAVE, JSON.stringify(salva)); } catch { /* memoria non disponibile: si gioca lo stesso */ } }

let scena, qualita, mondo, danni, T = new Tornado(), auto = new Veicolo(), audio = new Audio_();
let modo = 'menu', t = 40, tempoLento = 1, inPausa = false, vista = 'menu', cond = {}, cam = [0, 5, 0], camV = {}, orb = { a: 0, b: 0, r: 1 }, uso = 0;
let miss = null, tm = 0, mezzo = 100, sonde = [], restanti = 0, case_ = [], fatti = 0, radarT = 0, fuga = false, fissi = [], prossimoFix = 0, chiusura = 0, pCentro = 1, sirena = 0, prossimoTuono = 4, bagnato = 0, pioggiaQui = 0, vicini = [], prossimiVicini = 0, scossa = 0, terra = null, casaVista = null, vitaT = -1;
const tasti = new Set(), leve = { g: null, t: null }, W = [0, 0, 0, 0], WC = [0, 0, 0, 0];

// ---------- Particelle: posizione e raggio, colore e opacità (negativa = luce), velocità e seme, più vita ----------
const MG = 2400, gp = new Float32Array(MG * 12), gx = new Float32Array(MG * 4); let ng = 0;
function goccia(p, r, col, a, v, vita, tipo = 0) { if (ng >= MG) return; const o = ng * 12, e = ng * 4; ng++; gp.set([p[0], p[1], p[2], r, col[0], col[1], col[2], 0, v[0], v[1], v[2], Math.random()], o); gx.set([vita, vita, a, tipo], e); }
function muoviGocce(dt) {
  for (let i = 0; i < ng; i++) {
    const o = i * 12, e = i * 4; gx[e] -= dt; if (gx[e] <= 0) { ng--; gp.copyWithin(o, ng * 12, ng * 12 + 12); gx.copyWithin(e, ng * 4, ng * 4 + 4); i--; continue; }
    const tipo = gx[e + 3], f = gx[e] / gx[e + 1], q = quota(gp[o], gp[o + 2]); if (tipo !== 2) { T.vento(gp[o], Math.max(0.5, gp[o + 1] - q), gp[o + 2], W); const k = Math.min(1, dt * 2.2); gp[o + 8] += (W[0] - gp[o + 8]) * k; gp[o + 9] += (W[1] * 0.8 + 0.25 - gp[o + 9]) * k; gp[o + 10] += (W[2] - gp[o + 10]) * k; gp[o + 3] += dt * (0.7 + 0.03 * Math.hypot(W[0], W[2])); } else gp[o + 9] -= G * dt;
    for (let c = 0; c < 3; c++) gp[o + c] += gp[o + 8 + c] * dt; gp[o + 1] = Math.max(gp[o + 1], q + 0.05); gp[o + 7] = tipo === 2 ? -gx[e + 2] * f : gx[e + 2] * Math.min(1, f * 2) * Math.min(1, (1 - f) * 6);
  }
}
const TERRA = [.20, .135, .09], R = () => Math.random() - 0.5;
function polvere(dt) {
  // ruote su sterrato e campi
  if (auto.fondo !== 'asfalto' && Math.abs(auto.velocita) > 3) for (const w of [2, 3]) { const p = auto.ruote[w].p; if (p && Math.random() < dt * Math.abs(auto.velocita) * 1.6) goccia([p[0], p[1] + 0.25, p[2]], 0.5, TERRA, 0.34 * (1 - 0.7 * pioggiaQui), [auto.v[0] * 0.3 + R(), 0.9 + Math.random(), auto.v[2] * 0.3 + R()], 2 + Math.random() * 1.5); }
  // terra e foglie spinte dal vento attorno alla camera
  T.vento(cam[0], 3, cam[2], WC); const U = Math.hypot(WC[0], WC[2]); if (U > 14) { const n = dt * Math.min(140, (U - 14) * 3.4) * T.par.polvere; for (let i = 0; i < n || Math.random() < n - i; i++) { if (i > n) break; const x = cam[0] - WC[0] * 0.5 + R() * 70, z = cam[2] - WC[2] * 0.5 + R() * 70; goccia([x, quota(x, z) + Math.random() * 2.5, z], 0.8 + Math.random() * 1.8, TERRA, 0.05 + Math.min(0.13, U * 0.002), [WC[0] * 0.7, 0.5, WC[2] * 0.7], 1.6 + Math.random()); } }
}
function esplodi(e) {
  const d = Math.hypot(e.p[0] - cam[0], e.p[1] - cam[1], e.p[2] - cam[2]);
  if (e.t === 'scarica') { audio.scarica(d); for (let i = 0; i < 3; i++) goccia(e.p, 5 + i * 4, [0.35, 0.85, 1], salva.calmo ? 3 : 14, [0, 0, 0], 0.25 + i * 0.12, 2); for (let i = 0; i < 26; i++) goccia(e.p, 0.12, [1, 0.6, 0.2], 9, [R() * 14, R() * 10 + 3, R() * 14], 0.8 + Math.random(), 2); return; }
  audio.schianto(e.f, d); if (d < 1500) for (let i = 0; i < 2 + e.f * 4; i++) goccia([e.p[0] + R() * 2, e.p[1], e.p[2] + R() * 2], 1.2, [.27, .24, .20], 0.3, [R() * 4, 1 + Math.random() * 2, R() * 4], 2 + Math.random() * 1.5);
}

// ---------- Condizioni ----------
const TORN = ['V', 'rm', 'S', 'T', 'Td', 'vt', 'rotta', 'polvere', 'pioggia', 'tilt'];
function applica(c) {
  Object.assign(cond, c); const p = {}; for (const k of TORN) if (cond[k] !== undefined) p[k] = cond[k]; T.imposta(p); scena.baseN = T.H; const pi = cond.pioggia ?? 0.4;
  if (c.alt !== undefined || c.az !== undefined || c.cop !== undefined || c.vis !== undefined) scena.impostaCielo({ cop: cond.cop ?? 0.34, base: 1900, cima: 4600, tempesta: 0.25 + 0.3 * pi, torbida: 1.5, altSole: cond.alt * rad, azSole: cond.az * rad, visib: cond.vis || 42000 - 12000 * pi });
}
const MENU = { V: 78, rm: 95, S: 0.5, T: 26, Td: 22, vt: 0, rotta: -38, polvere: 0.75, pioggia: 0.35, tilt: 0.25, estesa: 1, alt: 15, az: 150, cop: 0.34, vis: 40000 };
// Pioggia in un punto: la stessa zona dello shader del volume, ma senza dettagli
function pioggiaA(p) { const m = T.asse(T.H), x = p[0] - m[0], z = p[2] - m[1], g = x * T.dir[0] + z * T.dir[1], h = x * T.dir[1] - z * T.dir[0], a = 1 - sm(0.45, 1, Math.hypot((g - 2900) / 3300, (h - 2500) / 2500)); return a * T.par.pioggia; }

// ---------- Avvio ----------
const pausa = () => new Promise(r => setTimeout(r, 0));
function qualitaAuto() {
  const p = document.createElement('canvas').getContext('webgl2'), e = p?.getExtension('WEBGL_debug_renderer_info'), n = e ? p.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; p?.getExtension('WEBGL_lose_context')?.loseContext();
  if (/SwiftShader|llvmpipe|Basic Render/i.test(n) || matchMedia('(pointer: coarse)').matches) return 'bassa'; return /RTX|GTX 1[06]|Apple M\d|RX [5-9]\d{3}|Arc/i.test(n) ? 'alta' : 'media';
}
async function avvia() {
  const passo = (f, s) => { $('avanza').style.width = f * 100 + '%'; if (s) $('stato').textContent = s; };
  try {
    await pausa(); const q = new URLSearchParams(location.search).get('q') || (salva.q === 'auto' ? qualitaAuto() : salva.q), nome = QUALITA[q] ? q : 'media';
    passo(0.05, 'Semino i campi e pianto gli alberi…'); await pausa(); mondo = genera(); passo(0.15, 'Costruisco 26 fattorie, tavola per tavola…'); await pausa(); danni = new Danni(mondo, QUALITA[nome].volanti);
    passo(0.25, 'Preparo la luce…'); await pausa(); scena = new Scena($('scena'), nome, mondo); scena.collegaDanni(danni); scena.calmo = salva.calmo; qualita = new Qualita(scena.gl, { min: 0.5, obiettivo: nome === 'bassa' ? 1000 / 30 : 1000 / 60 });
    passo(0.5, 'Alzo la nube…'); await pausa(); scenaMenu(); scena.avviaCielo(); scena.tC = scena.tempoN = t; while (!scena.pronto) { scena.pezzoCielo(4); scena.gl.flush(); passo(0.5 + 0.45 * scena.pezzo / 64); await new Promise(r => requestAnimationFrame(r)); } scena.mescola = 1; scena.veloce = false;
    disponiUI(); $('avvio').hidden = true; document.body.classList.remove('carica'); vai('menu'); requestAnimationFrame(ciclo);
  } catch (e) { console.error(e); $('stato').textContent = e.message === 'webgl' ? 'Questo browser non offre WebGL 2 con colori in virgola mobile. Prova Chrome, Edge, Firefox o Safari aggiornati.' : 'La scheda grafica non è riuscita ad avviare la scena. Aggiorna il browser o prova un altro dispositivo.'; }
}
function pulisci() { danni.azzera(); scena.azzeraD = 2; scena.nuovoV = true; scena.mesoP = null; ng = 0; sonde = []; fissi = []; prossimoFix = 0; camV = {}; orb = { a: 0, b: 0, r: 1 }; sirena = 0; scossa = 0; prossimiVicini = 0; }
// Menu: auto ferma sul ciglio, vortice a un chilometro e mezzo
function scenaMenu() { if (danni.conto || danni.volanti.length) pulisci(); else if (scena.mesoP) { scena.mesoP = null; scena.nuovoV = true; } T.vita(0.4); T.x = 560; T.z = -1350; applica(MENU); auto.reset(1.9, 0, -Math.PI / 2); vista = 'menu'; camV = {}; orb = { a: 0, b: 0, r: 1 }; ng = 0; }

// ---------- Navigazione ----------
const schermi = ['menu', 'missioni', 'hud', 'pausa', 'esito', 'libero', 'come', 'opzioni']; let torna = 'menu';
function mostra(...ids) { for (const s of schermi) $(s).hidden = !ids.includes(s); }
function vai(d) {
  if (document.body.classList.contains('carica') === false && navigator.userActivation?.hasBeenActive) { audio.avvia(); audio.volume(salva.vol); }
  if (d === 'opzioni') { mostra('opzioni'); return; }
  inPausa = false; tempoLento = 1; $('lento').setAttribute('aria-pressed', false); const prima = modo; modo = d; miss = null; vitaT = -1; $('vita').setAttribute('aria-pressed', false);
  if (d === 'libero') { mostra('libero'); pulisci(); scegli('attorno'); T.vita(0.4); T.x = -900; T.z = 700; pronto(PRONTI[1]); auto.reset(1.9, 900, -Math.PI / 2); return; }
  mostra(d); if (d === 'missioni') elenco(); if (d === 'come') aprePagina(); if (prima === 'gioco' || prima === 'libero') scenaMenu();
}
function elenco() {
  const l = $('elenco'); l.textContent = ''; MISSIONI.forEach((m, i) => { const el = (n, c, x) => { const e = document.createElement(n); if (c) e.className = c; e.textContent = x; return e; }, li = document.createElement('li'), b = document.createElement('button'), s = salva.stelle[m.id] || 0, aperta = i === 0 || salva.stelle[MISSIONI[i - 1].id], te = aperta ? m.testo : 'Si apre completando “' + MISSIONI[i - 1].nome + '”.', ef = scalaEF(m.V); b.disabled = !aperta; b.setAttribute('aria-label', `${m.nome}, EF${ef}. ${te}`); b.append(el('span', 'f', 'EF' + ef), el('strong', '', m.nome), el('span', 'st', s ? '★'.repeat(s) + '☆'.repeat(3 - s) : ''), el('p', '', te)); b.onclick = () => inizia(i); li.append(b); l.append(li); });
}

// ---------- Uscite ----------
function inizia(i) {
  audio.avvia(); audio.volume(salva.vol); const m = MISSIONI[i]; miss = { ...m, i }; modo = 'gioco'; inPausa = false; tempoLento = 1; pulisci(); vista = 'insegui'; applica({ rotta: -38, tilt: 0.25, vis: undefined, cop: 0.34, ...m }); T.vita(0.4); pCentro = T.misura().p; T.vita(0);
  const F = mondo.fattorie[m.centro]; T.t = 0; T.x = F.x - T.dir[0] * m.vt * m.arrivo; T.z = F.z - T.dir[1] * m.vt * m.arrivo;
  // si parte sulla strada della fattoria, dal lato più lontano dal vortice
  const lungoZ = Math.abs(F.via[0] - Math.round(F.via[0] / MAGLIA_S) * MAGLIA_S) < 1, prove = [-1, 1].map(k => { const x = F.via[0] + (lungoZ ? 0 : k * m.parti), z = F.via[1] + (lungoZ ? k * m.parti : 0); return { x, z, k, d: Math.hypot(x - T.x, z - T.z) }; }).sort((a, b) => b.d - a.d)[0], a = lungoZ ? (prove.k > 0 ? -Math.PI / 2 : Math.PI / 2) : (prove.k > 0 ? Math.PI : 0); auto.reset(prove.x - Math.sin(a) * 1.8 * 1, prove.z + Math.cos(a) * 1.8, a);
  tm = 0; mezzo = 100; restanti = m.sonde || 0; radarT = 0; fuga = false; chiusura = 0; prossimoTuono = 5; bagnato = 0; case_ = (m.case || []).map(j => ({ f: mondo.fattorie[j], avvisata: 0, tieni: 0, persa: false })); leve.g = leve.t = null;
  $('hud').classList.remove('grande'); $('b-sonda').hidden = !m.sonde; mostra('hud'); avviso(m.testo, 8); scopi();
}
let fineAvviso = 0; function avviso(s, d = 4, forte) { if (!salva.sug && !forte) return; $('avviso').textContent = s; $('avviso').classList.add('su'); fineAvviso = performance.now() + d * 1000; }
const buone = () => sonde.filter(s => s.pm >= miss.q * pCentro).length;
function scopi() {
  const l = [], m = miss; if (m.sonde) { const b = buone(); l.push([`Misure dal vortice ${Math.min(b, m.buone)} di ${m.buone}`, b >= m.buone, m.sondeP]); } if (case_.length) { const n = case_.filter(c => c.avvisata).length; l.push([`Fattorie avvisate ${n} di ${case_.length}`, n === case_.length, case_.some(c => c.persa)]); } if (m.radar) l.push([`Radar tra ${num(m.radar[0])} e ${num(m.radar[1])} m: ${Math.floor(radarT)} s di ${m.radar[2]}`, radarT >= m.radar[2]]); if (m.fuga) l.push([`Allontanati di ${num(m.fuga)} m`, fuga]);
  const k = l.map(x => x.join()).join('|'); if (k !== scopi.k) { scopi.k = k; $('scopi').replaceChildren(...l.map(([x, f, p]) => { const li = document.createElement('li'); li.textContent = (f ? '✓ ' : '') + x; li.className = f ? 'fatto' : p ? 'perso' : ''; return li; })); } return l;
}
function posa() {
  if (modo !== 'gioco' || inPausa || !miss.sonde) return; if (!restanti) return avviso('Sonde finite.', 2, true); if (Math.abs(auto.velocita) > 8.5) return avviso('Rallenta sotto i 30 km/h per posare la sonda.', 2.5, true);
  const p = auto.punto([-3.3, 0, 0]); restanti--; sonde.push({ x: p[0], y: quota(p[0], p[2]), z: p[2], pm: 0, vm: 0, rec: [], u: 0 }); audio.nota([520, 700]); avviso('Sonda a terra. Ora allontanati.', 3);
}
function fine(ok, testo) {
  if (!$('esito').hidden) return; inPausa = true; const m = miss, b = sonde.reduce((a, s) => s.pm > (a?.pm || 0) ? s : a, null), anticipo = case_.length ? Math.min(...case_.map(c => c.anticipo || 0)) : 0, terza = m.case ? anticipo >= 60 : m.sonde ? b && b.pm > 0.6 * pCentro : mezzo > 95, s = ok ? 1 + (mezzo > 60) + !!terza : 0;
  if (ok) { salva.stelle[m.id] = Math.max(salva.stelle[m.id] || 0, s); scrivi(); audio.nota([392, 494, 587, 784]); } else audio.nota([294, 233, 175]);
  $('e-titolo').textContent = ok ? 'Uscita riuscita' : 'Uscita incompleta'; $('e-stelle').textContent = ok ? '★'.repeat(s) + '☆'.repeat(3 - s) : ''; const pezzi = []; if (testo) pezzi.push(testo); if (case_.length && ok) pezzi.push(`Preavviso minimo ${num(anticipo)} s.`); if (b) pezzi.push(`Sonda migliore: calo di ${num(b.pm / 100)} hPa su ${num(pCentro / 100)} al centro, vento ${kmh(b.vm)} km/h.`); pezzi.push(`Mezzo al ${num(mezzo)}%.`); if (ok) pezzi.push('Seconda stella con il mezzo sopra il 60%, terza ' + (m.case ? 'con 60 secondi di preavviso.' : m.sonde ? 'con una misura oltre il 60% del calo al centro.' : 'con il mezzo sopra il 95%.')); $('e-testo').textContent = pezzi.join(' ');
  $('e-grafico').hidden = !(b && b.rec.length > 8); if (!$('e-grafico').hidden) grafico(b); $('e-avanti').hidden = !ok || m.i === MISSIONI.length - 1; mostra('esito'); (ok ? $('e-avanti').hidden ? $('e-ripeti') : $('e-avanti') : $('e-ripeti')).focus();
}
function grafico(s) {
  const c = $('e-grafico'), x = c.getContext('2d'), w = c.width, h = c.height, r = s.rec, t0 = r[0][0], t1 = r[r.length - 1][0], vm = Math.max(20, s.vm), pm = Math.max(500, s.pm), X = a => 20 + (a - t0) / (t1 - t0 || 1) * (w - 40); x.clearRect(0, 0, w, h); x.lineWidth = 4; x.font = '24px sans-serif';
  for (const [j, col, k] of [[1, '#f3b52b', v => h - 40 - v / vm * (h - 90)], [2, '#8fd0ea', p => 50 + p / pm * (h - 100)]]) { x.strokeStyle = col; x.beginPath(); r.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](X(q[0]), k(q[j]))); x.stroke(); } x.fillStyle = '#f3b52b'; x.fillText(`Vento, massimo ${kmh(s.vm)} km/h`, 20, 26); x.fillStyle = '#8fd0ea'; x.textAlign = 'right'; x.fillText(`Pressione, minimo −${num(s.pm / 100)} hPa`, w - 20, 26); x.textAlign = 'center'; x.fillStyle = '#b4b8b5'; x.fillText(`${num(t1 - t0)} secondi di registrazione`, w / 2, h - 8); x.textAlign = 'left';
}
function regole(dt) {
  const m = miss; tm += dt; T.vita(Math.min(1, tm / m.durata)); const d = Math.hypot(auto.p[0] - T.x, auto.p[2] - T.z);
  for (const s of sonde) { T.raffica(s.x, 1, s.z, t, W); const v = Math.hypot(W[0], W[2]); s.vm = Math.max(s.vm, v); s.pm = Math.max(s.pm, W[3]); const q = Math.hypot(s.x - T.x, s.z - T.z); if (q < T.rm * 7 + 150 && t - s.u > 0.15) { s.u = t; s.rec.push([t, v, W[3]]); } }
  for (const c of case_) { T.vento(c.f.x, 5, c.f.z, W); const v = Math.hypot(W[0], W[2]); if (c.avvisata) { if (!c.anticipo && (v > 29 || tm > m.durata * 0.95)) { c.anticipo = Math.max(1, tm - c.avvisata); c.arrivato = true; } continue; } if (c.persa) continue; if (v > 29) { c.persa = true; avviso('Il vento è arrivato prima di te. La famiglia ha visto il vortice ed è scesa nel rifugio da sola.', 6, true); continue; } const q = Math.hypot(auto.p[0] - c.f.via[0], auto.p[2] - c.f.via[1]), k = Math.hypot(auto.p[0] - c.f.x, auto.p[2] - c.f.z); if (q < 45 || k < 60) { sirena = 2; c.tieni += dt; if (c.tieni > 1.6) { c.avvisata = tm; audio.nota([523, 659, 784]); avviso('Avvisati: scendono nel rifugio interrato.', 4, true); } } }
  if (m.radar && radarT < m.radar[2] && T.intensita > 0.3) { if (d > m.radar[0] && d < m.radar[1]) radarT += dt; else if (tm > 45 && performance.now() > fineAvviso + 6000) avviso(d < m.radar[0] ? `Troppo vicino: ${num(d)} m.` : `Troppo lontano: ${num(d)} m.`, 3); }
  if (m.fuga && !fuga && case_.every(c => c.avvisata || c.persa) && d > m.fuga) fuga = true;
  if (m.sonde && buone() < m.buone) { const viva = sonde.some(s => { const x = s.x - T.x, z = s.z - T.z; return x * T.dir[0] + z * T.dir[1] > -T.rm * 2; }); m.sondeP = !restanti && !viva; }
  // danni al mezzo: urti, detriti
  if (auto.urto > 1.4) { const u = auto.urto; mezzo -= (u - 1.4) * 7; scossa = Math.min(1, u * 0.2); audio.schianto(Math.min(1, u / 5), 1); } auto.urto = 0;
  for (const p of danni.volanti) { if (p.fermo) continue; const x = p.o[0] - auto.p[0], y = p.o[1] - auto.p[1], z = p.o[2] - auto.p[2]; if (x * x + y * y + z * z > 5) continue; const v = Math.hypot(p.v[0] - auto.v[0], p.v[1], p.v[2] - auto.v[2]), e = Math.min(25, 0.004 * p.massa * v + 0.02 * v); if (t - (p.colpo || -9) < 1 || e < 0.4) continue; p.colpo = t; mezzo -= e; scossa = Math.min(1, scossa + e * 0.06); const k = Math.min(3, p.massa * v / 3100); for (const j of [0, 2]) { auto.v[j] += p.v[j] / (v + 1) * k; p.v[j] *= -0.2; } audio.schianto(Math.min(1, 0.3 + e / 14), 1); }
  if (auto.capov > 3.5 && auto.vento && Math.hypot(auto.vento[0], auto.vento[2]) < 32) { mezzo -= 25; auto.reset(auto.p[0], auto.p[2], auto.rotta); avviso('Mezzo raddrizzato con il verricello.', 3, true); }
  mezzo = clamp(mezzo, 0, 100); const l = scopi(); if (mezzo <= 0) return fine(false, 'Il mezzo è fuori uso. La cellula di sicurezza ha tenuto e l’equipaggio sta bene.');
  if (l.some(x => x[2] && !x[1])) { chiusura += dt; if (chiusura > 5) fine(false, case_.some(c => c.persa) ? 'Una famiglia non ha avuto il tuo avviso in tempo. È salva nel rifugio.' : 'Le sonde a terra non hanno toccato il vortice. Posale più avanti, dentro la fascia della mappa.'); return; }
  if (l.every(x => x[1])) { const attesa = case_.some(c => !c.arrivato) ? 9 : sonde.some(s => Math.hypot(s.x - T.x, s.z - T.z) < T.rm * 6 + 200) ? 14 : 4; for (const c of case_) if (!c.arrivato) c.anticipo = Math.max(c.anticipo || 0, tm - c.avvisata + stimaArrivo(c.f)); chiusura += dt; if (chiusura > attesa) fine(true); return; } chiusura = 0;
  if (tm >= m.durata) fine(false, 'Il vortice si è dissolto prima che finissi.');
}
// Quando arriverà il vento forte, a velocità costante
function stimaArrivo(f) { const x = f.x - T.x, z = f.z - T.z, a = x * T.dir[0] + z * T.dir[1]; return Math.max(1, (a - T.rm * 1.5) / T.par.vt); }

// ---------- Osservatorio ----------
const BASE = { T: 26, Td: 22, vt: 12, rotta: -38, polvere: 0.7, pioggia: 0.35, tilt: 0.25, estesa: 1, alt: 28, az: 150, cop: 0.34, vis: undefined };
const PRONTI = [{ n: 'Corda', V: 56, rm: 27, S: 0.4, T: 26, Td: 22.5, vt: 8, tilt: 0.6, pioggia: 0.1, estesa: 0.7, alt: 24 }, { n: 'Cono', V: 74, rm: 95, S: 0.5 }, { n: 'Cuneo', V: 96, rm: 420, S: 0.75, Td: 23, vt: 15, pioggia: 0.5, estesa: 1.35, alt: 14, polvere: 0.95 }, { n: 'Vortici multipli', V: 84, rm: 190, S: 1.35, Td: 23, polvere: 0.95, alt: 20 }, { n: 'Tramonto', V: 66, rm: 85, S: 0.5, alt: 3.5, az: 215, vis: 34000 }, { n: 'Aria secca', V: 86, rm: 75, S: 0.5, T: 31, Td: 17.5, polvere: 1, pioggia: 0, alt: 40 }];
const REG = ['V', 'rm', 'S', 'T', 'Td', 'vt', 'polvere', 'pioggia', 'tilt', 'alt', 'az', 'estesa'];
function pronto(p) { applica({ ...BASE, ...p }); leggiCursori(); scena.nuovoV = true; }
function leggiCursori() { for (const k of REG) $('s-' + k).value = k === 'rm' ? Math.log10(cond.rm) : k === 'tilt' ? cond.tilt / rad : cond[k]; scritte(); }
function scritte() { const c = cond, o = (k, s) => $('o-' + k).textContent = s, ef = scalaEF(c.V); o('V', `${kmh(c.V)} km/h · ${ef < 0 ? 'sotto EF0' : 'EF' + ef}`); o('rm', num(c.rm) + ' m'); o('S', num(c.S, 2)); o('vt', kmh(c.vt) + ' km/h'); o('tilt', num(c.tilt / rad) + '°'); o('T', num(c.T, 1) + ' °C'); o('Td', num(c.Td, 1) + ' °C'); o('polvere', num(c.polvere * 100) + '%'); o('pioggia', num(c.pioggia * 100) + '%'); o('alt', num(c.alt, 1) + '°'); o('az', num(c.az) + '°'); o('estesa', num(c.estesa * 100) + '%'); }
let attesa = 0; const nuovi = {}; function cursore(k) { const v = +$('s-' + k).value; let x = k === 'rm' ? 10 ** v : k === 'tilt' ? v * rad : v; cond[k] = nuovi[k] = x; if (k === 'T' && cond.Td > x) { cond.Td = nuovi.Td = x; $('s-Td').value = x; } if (k === 'Td' && x > cond.T) { cond.T = nuovi.T = x; $('s-T').value = x; } if (k === 'pioggia') nuovi.vis = cond.vis = undefined; scritte(); clearTimeout(attesa); attesa = setTimeout(() => { applica({ ...nuovi }); for (const j in nuovi) delete nuovi[j]; }, 60); }
let ultimaMisura = 0;
function strumenti() {
  if (performance.now() - ultimaMisura < 400) return; ultimaMisura = performance.now(); const m = T.misura(), ef = scalaEF(m.v), i = T.imbuto(); $('m-v').textContent = `${kmh(m.v)} km/h${ef < 0 ? '' : ' · EF' + ef}`; $('m-p').textContent = num(m.p / 100) + ' hPa'; $('m-h').textContent = num(T.H) + ' m'; $('m-i').textContent = i < 1 ? 'tocca il suolo' : i > T.H * 0.97 ? 'assente' : num(i) + ' m dal suolo'; $('m-n').textContent = T.nSub || 'nessuno'; $('m-d').textContent = num(danni.conto);
  const c = $('profilo'), x = c.getContext('2d'), w = c.width, h = c.height, Rm = T.rm * 6, n = 90, v = [], p = [], a = T.asse(10); for (let k = 0; k <= n; k++) { let s = 0, q = 0; const r = k / n * Rm; for (let j = 0; j < 8; j++) { const g = j * 0.7854; T.vento(a[0] + Math.cos(g) * r, 10, a[1] + Math.sin(g) * r, W); s += Math.hypot(W[0], W[2]) / 8; q += W[3] / 8; } v.push(s); p.push(q); }
  const mv = Math.max(...v, 10), mp = Math.max(...p, 100); x.clearRect(0, 0, w, h); x.lineWidth = 3; for (const [L, col, f] of [[v, '#f3b52b', q => h - 30 - q / mv * (h - 50)], [p, '#8fd0ea', q => 16 + q / mp * (h - 50)]]) { x.strokeStyle = col; x.beginPath(); L.forEach((q, k) => x[k ? 'lineTo' : 'moveTo'](k / n * w, f(q))); x.stroke(); } x.fillStyle = '#b4b8b5'; x.font = '20px sans-serif'; x.fillText('0', 2, h - 6); x.textAlign = 'right'; x.fillText(num(Rm) + ' m', w - 2, h - 6); x.textAlign = 'left';
}
function scegli(v) {
  vista = v; camV = {}; orb = { a: 0, b: 0, r: 1 }; terra = null; [...$('viste').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.vista === v)); scena.nuovoV = true;
  if (v === 'fattoria') { danni.azzera(); scena.azzeraD = 2; const c = mondo.fattorie.map(f => [f, Math.cos(f.a) * T.dir[0] + Math.sin(f.a) * T.dir[1]]).filter(q => q[0] !== casaVista && Math.hypot(q[0].x, q[0].z) < 5200).sort((a, b) => b[1] - a[1]).slice(0, 5), f = casaVista = c[Math.floor(Math.random() * c.length)][0], d = Math.max(560, T.rm * 3 + 260); T.x = f.x - T.dir[0] * d; T.z = f.z - T.dir[1] * d; T.t = 0; if (cond.vt < 6) { applica({ vt: 10 }); leggiCursori(); } scena.mesoP = null; }
  if (v === 'occhio' && cond.S < 1) { applica({ S: 1.1 }); leggiCursori(); } // solo con la corrente discendente centrale l'occhio è sgombro
  if (v === 'insegui') { const x = Math.round((T.x + T.dir[0] * 1300) / 3218.688) * 3218.688, z = T.z + 500; auto.reset(x + 1.9, z, Math.atan2(T.z - z, 0.001)); }
}

// ---------- Camera ----------
function base(av) { const d = V.norma([-av[2], 0, av[0]]), s = V.croce(d, av); return [d, s, av]; }
function inquadra(dt) {
  const liscia = (k, v, f) => { camV[k] = camV[k] === undefined ? v : camV[k].map ? camV[k].map((x, i) => x + (v[i] - x) * f) : camV[k] + (v - camV[k]) * f; return camV[k]; }, alto = innerWidth < innerHeight; let av, fov = (alto ? 74 : 52) * rad, p; const c = vista, tz = Math.hypot(T.x - auto.p[0], T.z - auto.p[2]);
  if (c === 'menu') { const o = 0.05 * Math.sin(t * 0.04); p = [auto.p[0] - 6.4 + o * 20, 0, auto.p[2] + 9.6]; p[1] = quota(p[0], p[2]) + 1.55; const y = Math.atan2(T.z - p[2], T.x - p[0]) - (alto ? 0 : 0.16) + o * 0.4; av = V.norma([Math.cos(y), alto ? 0.12 : 0.17, Math.sin(y)]); fov = (alto ? 80 : 56) * rad; }
  else if (c === 'insegui' || c === 'verso') {
    let y; if (c === 'insegui') { const yaw = liscia('yaw', [Math.cos(auto.rotta), Math.sin(auto.rotta)], Math.min(1, dt * 3.2)); y = Math.atan2(yaw[1], yaw[0]) + orb.a; } else { const u = [(T.x - auto.p[0]) / tz, (T.z - auto.p[2]) / tz], yaw = liscia('yv', u, Math.min(1, dt * 2)); y = Math.atan2(yaw[1], yaw[0]) + orb.a; }
    const d = 7.6 * orb.r, el = clamp(0.15 + orb.b, -0.04, 1.3), al = liscia('alt', auto.p[1], Math.min(1, dt * (salva.calmo ? 3 : 7))); p = [auto.p[0] - Math.cos(y) * Math.cos(el) * d, al + 1.35 + Math.sin(el) * d, auto.p[2] - Math.sin(y) * Math.cos(el) * d]; p[1] = Math.max(p[1], quota(p[0], p[2]) + 0.6); const g = [auto.p[0] + Math.cos(y) * 3, al + 1.55 + (c === 'verso' ? 0.7 : 0.25), auto.p[2] + Math.sin(y) * 3]; av = V.norma(V.meno(g, p)); if (!uso && dt) { const k = Math.exp(-dt * 0.8 * Math.min(1, Math.abs(auto.velocita) / 8)); orb.a *= k; }
  } else if (c === 'guida') { p = auto.punto([-0.12, 1.50, -0.40]); av = V.norma(auto.ruota([Math.cos(orb.a), 0.015 + orb.b * 0.7, Math.sin(orb.a)])); const Ry = [auto.R[3], auto.R[4], auto.R[5]], k = salva.calmo ? 0.3 : 0.8, u = V.norma([Ry[0] * k, 1 - k + Ry[1] * k, Ry[2] * k]), d = V.norma(V.croce(av, u)); fov = (alto ? 84 : 66) * rad; cam = p; return { b: [d, V.croce(d, av), av], fov }; }
  else if (c === 'drone') { const y = Math.atan2(T.z - auto.p[2], T.x - auto.p[0]) + 0.25 + orb.a, d = 95 * orb.r, h = Math.max(6, 34 * orb.r * (1 + orb.b * 2.5)); p = [auto.p[0] - Math.cos(y) * d, auto.p[1] + h, auto.p[2] - Math.sin(y) * d]; av = V.norma([Math.cos(y) * d, (alto ? 8 : 24) * orb.r - h - 0.2 * h, Math.sin(y) * d]); fov = (alto ? 78 : 58) * rad; }
  else if (c === 'attorno') { const y = 1.15 + orb.a + t * 0.006, hv = Math.min(T.H, 900), d = (520 + hv * 0.9 + T.rm * 4) * orb.r, h = Math.max(3, d * 0.045 + (orb.b > 0 ? orb.b * d * 0.9 : orb.b * d * 0.05)); p = [T.x - Math.cos(y) * d, 0, T.z - Math.sin(y) * d]; p[1] = quota(p[0], p[2]) + Math.min(h, T.H * 0.5 + Math.max(0, d - 9000) * 2); /* la camera non entra nella nube */ const m = T.asse(hv * 0.4), lat = innerWidth > 900 && !document.documentElement.classList.contains('senza-comandi') ? 0.17 * d : 0; av = V.norma([m[0] - p[0] - Math.sin(y) * lat, hv * (alto ? 0.2 : 0.36) - p[1], m[1] - p[2] + Math.cos(y) * lat]); fov = (alto ? 82 : 58) * rad; }
  else if (c === 'terra') { const d0 = terra ? Math.hypot(T.x - terra[0], T.z - terra[1]) : 1e9, a = terra ? (terra[0] - T.x) * T.dir[0] + (terra[1] - T.z) * T.dir[1] : -1e9; if (d0 > 2600 && a < 0 || !terra) { const l = 260 + T.rm * 2; terra = [T.x + T.dir[0] * 1100 - T.dir[1] * l, T.z + T.dir[1] * 1100 + T.dir[0] * l]; scena.nuovoV = true; } p = [terra[0], quota(...terra) + 1.7, terra[1]]; const y = Math.atan2(T.z - p[2], T.x - p[0]) - orb.a * 0.7 + (innerWidth > 900 ? 0.13 : 0), e = clamp(0.17 + orb.b * 0.6, -0.5, 1.4); av = [Math.cos(e) * Math.cos(y), Math.sin(e), Math.cos(e) * Math.sin(y)]; fov = clamp(60 * orb.r, 20, 85) * rad; }
  else if (c === 'fattoria') { const f = casaVista, s = f.loc(0, 0), y = Math.atan2(T.dir[1], T.dir[0]) + 0.2 + orb.a, d = 47 * orb.r; p = [s[0] + Math.cos(y) * d, 0, s[1] + Math.sin(y) * d]; p[1] = quota(p[0], p[2]) + 3.2 + Math.max(0, orb.b) * d; av = V.norma([s[0] - p[0] + (innerWidth > 900 ? -Math.sin(y) * 9 : 0), f.y + 9 - p[1], s[1] - p[2] + (innerWidth > 900 ? Math.cos(y) * 9 : 0)]); fov = (alto ? 80 : 62) * rad; }
  else { const a = T.asse(20 + 60 * orb.r); p = [a[0], quota(...a) + 20 + 60 * orb.r, a[1]]; const y = t * 0.05 - orb.a, e = clamp(1.0 + orb.b, -0.7, 1.5); av = [Math.cos(e) * Math.cos(y), Math.sin(e), Math.cos(e) * Math.sin(y)]; fov = 86 * rad; }
  // il vento e gli urti scuotono la camera
  const U = Math.hypot(WC[0], WC[2]), k = salva.calmo ? 0 : c === 'occhio' ? 0.002 : Math.min(0.012, Math.max(0, U - 18) * 0.00022) + scossa * 0.02; if (k) av = V.norma([av[0] + k * Math.sin(t * 31), av[1] + k * Math.sin(t * 37 + 1), av[2] + k * Math.sin(t * 29 + 2)]); cam = p; return { b: base(av), fov };
}

// ---------- Simulazione ----------
function guida(dt) {
  const su = tasti.has('KeyW') || tasti.has('ArrowUp'), giu = tasti.has('KeyS') || tasti.has('ArrowDown'), sx = tasti.has('KeyA') || tasti.has('ArrowLeft'), dx = tasti.has('KeyD') || tasti.has('ArrowRight'), g = leve.g !== null ? leve.g : (su ? 1 : 0) - (giu ? 1 : 0); auto.gas = g; auto.freno = tasti.has('ShiftLeft') ? 1 : 0; auto.sterzo += ((leve.t !== null ? leve.t : (dx ? 1 : 0) - (sx ? 1 : 0)) - auto.sterzo) * Math.min(1, dt * 7); if (modo !== 'gioco' && !g) auto.freno = Math.abs(auto.velocita) < 1 ? 1 : 0;
}
function solidiVicini() { if (t < prossimiVicini && t > prossimiVicini - 1) return vicini; prossimiVicini = t + 0.4; const [x, , z] = auto.p, k = 55; vicini = danni.solidi.filter(s => Math.abs(s.x - x) < k && Math.abs(s.z - z) < k); for (const a of mondo.alberi) if (a.giu < 0.3 && Math.abs(a.x - x) < k && Math.abs(a.z - z) < k) vicini.push({ x: a.x, z: a.z, r: 0.35 }); for (const a of mondo.pali) if (a.giu < 0.3 && Math.abs(a.x - x) < k && Math.abs(a.z - z) < k) vicini.push({ x: a.x, z: a.z, r: 0.2 }); return vicini; }
function temporale(dt) { const f = modo === 'gioco' ? miss.fulmini || 0 : modo === 'libero' ? 0.05 * cond.pioggia : 0; if (!f) return; prossimoTuono -= dt; if (prossimoTuono < 0) { prossimoTuono = -Math.log(1 - Math.random()) / f + 2; folgore(); } }
function folgore(davanti) { const av = scena.guarda || [1, 0, 0], az = Math.atan2(av[2], av[0]) + R() * (davanti ? 0.6 : 2.4), d = 1600 + Math.random() * 4200; scena.calmo = salva.calmo; const r = scena.fulmine(t, cam, az, d, !davanti && Math.random() < 0.5); audio.tuono(d, r / tempoLento); }
function aggiorna(dt) {
  t += dt; if (modo === 'gioco' || modo === 'libero') T.passo(dt); else { T.passo(dt); T.x = 560; T.z = -1350; }
  if (modo === 'libero') { if (vitaT >= 0) { vitaT += dt / 150; if (vitaT > 1.04) vitaT = 0; T.vita(Math.min(1, vitaT)); } if (Math.abs(T.x) > 5200 || Math.abs(T.z) > 5200) { T.x = -T.dir[0] * 3800; T.z = -T.dir[1] * 3800; scena.mesoP = null; terra = null; if (vista === 'fattoria') scegli('fattoria'); } }
  if (modo === 'gioco' || modo === 'libero' && vista === 'insegui') { guida(dt); auto.passo(dt, T, t, solidiVicini(), bagnato); }
  danni.passo(T, t, dt, scena.nomeQ === 'bassa' ? 0.35 : 1); for (const e of danni.eventi.splice(0)) esplodi(e); muoviGocce(dt); polvere(dt); scossa *= Math.exp(-dt * 3); sirena = Math.max(0, sirena - dt * 0.35);
  pioggiaQui = pioggiaA(cam); bagnato += (Math.min(1, pioggiaQui * 1.4) - bagnato) * Math.min(1, dt * 0.3); if (modo === 'gioco') regole(dt); temporale(dt); if (modo === 'libero') { auto.urto = 0; strumenti(); }
  if (t > prossimoFix) { prossimoFix = t + 8; fissi.push([t, T.x + R() * 50, T.z + R() * 50]); if (fissi.length > 14) fissi.shift(); }
}

// ---------- Strumenti di bordo ----------
let cont = 0; function hud() {
  $('h-vel').textContent = kmh(Math.hypot(auto.v[0], auto.v[2])); $('h-vento').textContent = kmh(Math.hypot(auto.vento[0], auto.vento[2])); $('h-stato').textContent = num(mezzo) + '%'; $('p-stato').classList.toggle('poco', mezzo < 40); $('h-sonde').textContent = restanti; if (performance.now() > fineAvviso) $('avviso').classList.remove('su'); if (leve.g === null) $('leva-g').firstElementChild.style.top = '50%'; if (leve.t === null) $('leva-t').firstElementChild.style.left = '50%';
  const c = $('mappa'), g = c.getContext('2d'), Rr = 200, gr = $('hud').classList.contains('grande'), d = Math.hypot(T.x - auto.p[0], T.z - auto.p[2]), mx = gr ? 3600 : clamp(Math.ceil(d * 1.25 / 500) * 500, 1000, 3000), k = Rr / mx, P = (x, z) => [(x - auto.p[0]) * k, (z - auto.p[2]) * k];
  g.clearRect(0, 0, 400, 400); g.save(); g.translate(200, 200); g.rotate(-auto.rotta - Math.PI / 2); g.lineCap = 'round';
  const s0 = Math.floor((auto.p[0] - mx * 1.5) / MAGLIA_S), s1 = Math.ceil((auto.p[0] + mx * 1.5) / MAGLIA_S), z0 = Math.floor((auto.p[2] - mx * 1.5) / MAGLIA_S), z1 = Math.ceil((auto.p[2] + mx * 1.5) / MAGLIA_S), linea = (a, b, asf) => { g.strokeStyle = asf ? '#e9e6dc' : '#a08c70'; g.lineWidth = asf ? 5 : 3; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }; for (let i = s0; i <= s1; i++) linea(P(i * MAGLIA_S, auto.p[2] - mx * 1.5), P(i * MAGLIA_S, auto.p[2] + mx * 1.5), i % 4 === 0); for (let i = z0; i <= z1; i++) linea(P(auto.p[0] - mx * 1.5, i * MAGLIA_S), P(auto.p[0] + mx * 1.5, i * MAGLIA_S), i % 4 === 0);
  // fascia prevista dalle ultime due posizioni radar: si allarga con il tempo
  if (fissi.length) { const u = fissi[fissi.length - 1], v = fissi[Math.max(0, fissi.length - 4)], q = P(u[1], u[2]); if (u !== v) { const a = Math.atan2(u[2] - v[2], u[1] - v[1]), l = Math.hypot(u[1] - v[1], u[2] - v[2]) / (u[0] - v[0]) * 240 * k, w = T.rm * k; g.fillStyle = '#ff5a3c55'; g.beginPath(); g.moveTo(q[0] - Math.sin(a) * w, q[1] + Math.cos(a) * w); g.lineTo(q[0] + Math.cos(a + 0.16) * l - Math.sin(a) * w, q[1] + Math.sin(a + 0.16) * l + Math.cos(a) * w); g.lineTo(q[0] + Math.cos(a - 0.16) * l + Math.sin(a) * w, q[1] + Math.sin(a - 0.16) * l - Math.cos(a) * w); g.lineTo(q[0] + Math.sin(a) * w, q[1] - Math.cos(a) * w); g.fill(); g.strokeStyle = '#ffd0c4'; g.lineWidth = 2; for (let j = 1; j < 4; j++) { const e = l * j / 4; g.beginPath(); g.arc(q[0], q[1], e, a - 0.18, a + 0.18); g.stroke(); } } g.fillStyle = '#ff5a3c'; for (const f of fissi) { const e = P(f[1], f[2]); g.beginPath(); g.arc(e[0], e[1], f === u ? Math.max(9, T.rm * k) : 3.5, 0, 7); g.fill(); } }
  if (miss?.radar) { const e = P(T.x, T.z); g.strokeStyle = '#8fd0ea'; g.lineWidth = 3; g.setLineDash([9, 8]); for (const r of miss.radar.slice(0, 2)) { g.beginPath(); g.arc(e[0], e[1], r * k, 0, 7); g.stroke(); } g.setLineDash([]); }
  for (const f of mondo.fattorie) { const e = P(f.x, f.z), q = case_.find(x => x.f === f); g.fillStyle = q ? q.avvisata ? '#9fe0b4' : '#f3b52b' : '#8d9290'; const l = q ? 11 : 6; g.fillRect(e[0] - l, e[1] - l, l * 2, l * 2); } g.fillStyle = '#fff'; for (const s of sonde) { const e = P(s.x, s.z); g.beginPath(); g.arc(e[0], e[1], 5, 0, 7); g.fill(); } g.restore();
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(200, 186); g.lineTo(190, 212); g.lineTo(200, 206); g.lineTo(210, 212); g.closePath(); g.fill(); g.stroke(); g.font = '600 24px sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; const te = num(d) + ' m'; g.strokeText(te, 200, 376); g.fillText(te, 200, 376);
}

// ---------- Ciclo ----------
let ultimo = 0, media = 16;
function rende(dt) {
  scena.ridimensiona(innerWidth * dpr(), innerHeight * dpr()); const { b, fov } = inquadra(Math.max(dt, 0.001)); scena.guarda = b[2]; const vic = vista === 'insegui' || vista === 'verso' || vista === 'guida' || vista === 'menu', f = vista === 'fattoria'; T.vento(cam[0], Math.max(1, cam[1] - quota(cam[0], cam[2])), cam[2], WC);
  scena.disegna({ cam, base: b, fov, dt: dt || 0.0001, t, T, auto: modo === 'libero' && !vic ? null : auto, sonde, gocce: gp, nGocce: ng, pioggia: vista === 'guida' ? 0 : pioggiaQui, ventoP: WC, bagnato, fuoco: vic || modo === 'gioco' ? auto.p : f ? [casaVista.x, casaVista.y, casaVista.z] : cam, raggioOmbra: vic ? 22 : f ? 62 : vista === 'drone' ? 60 : 90, dentro: vista === 'guida', luci: cond.alt < 10 || T.par.pioggia > 0.6 ? 1 : 0.35, frena: auto.freno > 0 || auto.gas < 0 && auto.velocita > 1 || modo === 'menu', estesa: cond.estesa ?? 1, vetro: vista === 'guida' ? pioggiaQui : 0 });
}
const dpr = () => Math.min(devicePixelRatio || 1, scena.nomeQ === 'alta' ? 1.6 : 1.35);
function ciclo(ora) {
  if (scena.gl.isContextLost()) { $('avvio').hidden = false; $('stato').textContent = 'La scheda grafica ha interrotto il disegno. Ricarica la pagina.'; return; }
  requestAnimationFrame(ciclo); const reale = Math.min(0.2, (ora - ultimo) / 1000 || 0.016); ultimo = ora; if (document.hidden) return; const dt = inPausa ? 0 : Math.min(0.05, reale) * tempoLento; cont++;
  if (dt) aggiorna(dt); qualita.inizio(); scena.aggiornaCielo(reale, t); rende(dt); qualita.fine(); if (modo === 'gioco' && cont % 3 === 0) hud();
  const dx = T.x - cam[0], dz = T.z - cam[2], d = Math.hypot(dx, dz), de = scena.guarda ? [-scena.guarda[2], scena.guarda[0]] : [1, 0], conAuto = modo === 'gioco' || modo === 'libero' && vista === 'insegui'; audio.aggiorna({ U: Math.hypot(WC[0], WC[2]) * (vista === 'guida' ? 0.6 : 1), d, Vm: T.Vm, rm: T.rm, lato: d > 1 ? (dx * de[0] + dz * de[1]) / d : 0, t, pioggia: pioggiaQui, m: conAuto ? { vel: Math.abs(auto.velocita), gas: auto.gas, fondo: auto.fondo, slitta: auto.slitta } : null, sirena: Math.min(1, sirena), muto: inPausa });
  media += (reale * 1000 - media) * 0.05; scena.scala = qualita.passo(reale * 1000);
}

// ---------- Come funziona ----------
function aprePagina() { if (!$('c-corpo').firstChild) { $('c-corpo').innerHTML = COME; for (const k of ['c-V', 'c-R', 'c-T', 'c-Td']) $(k).oninput = formula; } formula(); }
function formula() {
  const Vm = +$('c-V').value, rm = +$('c-R').value, Te = +$('c-T').value, Td = Math.min(Te, +$('c-Td').value), H = lcl(Te, Td), c = $('c-profilo'), x = c.getContext('2d'), w = c.width, h = c.height, X = r => 40 + r / (rm * 5) * (w - 60); x.clearRect(0, 0, w, h);
  // sagoma dell'imbuto: quota in cui |Δp| basta a raggiungere la condensazione
  const Y = y => h - 40 - y / (H * 1.08) * (h - 80), cx = w / 2, sx = (w - 60) / (rm * 10); x.fillStyle = '#5d666a'; x.fillRect(20, 0, w - 40, Y(H)); x.fillStyle = '#c9cdca'; x.beginPath(); x.moveTo(cx - rm * 5 * sx, Y(H)); const q = r => Math.max(0, H - Vm * Vm * (Math.PI / 2 - Math.atan((r / rm) ** 2)) / G); for (let i = -100; i <= 100; i++) { const r = i / 100 * rm * 5; x.lineTo(cx + r * sx, Y(q(Math.abs(r)))); } x.fill(); x.fillStyle = '#5b4a37'; x.fillRect(20, h - 40, w - 40, 40); x.strokeStyle = '#f3b52b'; x.lineWidth = 5; x.beginPath(); for (let i = -100; i <= 100; i++) { const r = Math.abs(i) / 20, v = Math.SQRT2 * r / Math.sqrt(1 + r ** 4); x[i > -100 ? 'lineTo' : 'moveTo'](cx + i / 20 * rm * sx, h - 40 - v * h * 0.45); } x.stroke(); x.fillStyle = '#fff'; x.font = '28px sans-serif'; x.fillText('Base della nube ' + num(H) + ' m', 34, 38);
  const p = RHO * Vm * Vm * Math.PI / 2; $('c-esito').textContent = `Vento ${kmh(Vm)} km/h a ${num(rm)} m dal centro: la pressione cala di ${num(p / 100)} hPa. ${q(0) <= 0 ? 'L’imbuto tocca il suolo.' : `L’imbuto si ferma a ${num(q(0))} m dal suolo; sotto si vede solo la terra sollevata.`}`;
}

// ---------- Eventi ----------
function disponiUI() {
  document.querySelectorAll('[data-vai]').forEach(b => b.onclick = () => { if (b.dataset.vai === 'opzioni') torna = b.dataset.torna || 'menu'; vai(b.dataset.vai); });
  const chiudiP = () => { mostra('hud'); inPausa = false; }; $('riprendi').onclick = chiudiP; $('b-pausa').onclick = () => { inPausa = true; mostra('hud', 'pausa'); $('riprendi').focus(); }; $('ripeti').onclick = $('e-ripeti').onclick = () => inizia(miss.i); $('e-avanti').onclick = () => inizia(miss.i + 1);
  const V_ = ['insegui', 'verso', 'guida', 'drone'], cambia = () => { vista = V_[(V_.indexOf(vista) + 1) % V_.length]; orb = { a: 0, b: 0, r: 1 }; camV = {}; scena.nuovoV = true; }; $('b-vista').onclick = e => { cambia(); if (e.detail) e.target.blur(); }; $('b-mappa').onclick = e => { $('hud').classList.toggle('grande'); if (e.detail) $('b-mappa').blur(); }; $('b-sonda').onclick = e => { posa(); if (e.detail) $('b-sonda').blur(); };
  $('op-vol').value = salva.vol; $('op-vol').oninput = e => { salva.vol = +e.target.value; audio.volume(salva.vol); scrivi(); }; $('op-q').value = salva.q; $('op-q').onchange = e => { salva.q = e.target.value; scrivi(); location.reload(); }; $('op-mov').checked = salva.calmo; $('op-mov').onchange = e => { scena.calmo = salva.calmo = e.target.checked; scrivi(); }; $('op-sug').checked = salva.sug; $('op-sug').onchange = e => { salva.sug = e.target.checked; scrivi(); }; $('op-ok').onclick = () => torna === 'pausa' && modo === 'gioco' ? mostra('hud', 'pausa') : mostra('menu');
  for (const p of PRONTI) { const b = document.createElement('button'); b.textContent = p.n; b.onclick = () => pronto(p); $('pronti').append(b); } for (const k of REG) $('s-' + k).oninput = () => cursore(k); $('viste').onclick = e => { const v = e.target.dataset.vista; if (v) scegli(v); };
  $('lento').onclick = e => { tempoLento = tempoLento === 1 ? 0.25 : 1; e.target.setAttribute('aria-pressed', tempoLento !== 1); }; $('fulmina').onclick = () => folgore(true); $('ripara').onclick = () => { danni.azzera(); scena.azzeraD = 2; }; $('vita').onclick = e => { vitaT = vitaT < 0 ? 0 : -1; if (vitaT < 0) T.vita(0.4); e.target.setAttribute('aria-pressed', vitaT >= 0); };
  pulsanteComandi({ dove: '#b-comandi,#libero header', nascondi: '#hud,#libero', attivo: () => (!$('hud').hidden && $('pausa').hidden) || !$('libero').hidden });
  addEventListener('keydown', e => { if (e.target.matches('input:not([type=range]),select')) return; const gioca = modo === 'gioco' && !inPausa; if (/^Arrow|Space/.test(e.code) && gioca) e.preventDefault(); if (e.repeat) return; if (gioca) { if (e.code === 'KeyC') cambia(); if (e.code === 'KeyM') $('hud').classList.toggle('grande'); if (e.code === 'Space') posa(); } if (e.code === 'Escape') { if (modo === 'gioco') { if (!$('esito').hidden) return; inPausa ? chiudiP() : $('b-pausa').click(); } else if (modo !== 'menu' || !$('opzioni').hidden) vai('menu'); } if (/^(Key[WASD]|Arrow\w+|ShiftLeft)$/.test(e.code) && !e.target.matches('input')) tasti.add(e.code); });
  addEventListener('keyup', e => tasti.delete(e.code)); addEventListener('blur', () => { tasti.clear(); if (modo === 'gioco' && !inPausa) $('b-pausa').click(); });
  // Trascinamento della visuale, pizzico e rotella
  const dita = new Map(), cv = $('scena'); let pz = 0; cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); dita.set(e.pointerId, [e.clientX, e.clientY]); uso = 1; document.activeElement?.blur?.(); }; cv.onpointerup = cv.onpointercancel = e => { dita.delete(e.pointerId); pz = 0; uso = dita.size; };
  const zoom = f => { orb.r = clamp(orb.r * f, vista === 'attorno' ? 0.35 : 0.5, vista === 'attorno' ? 5 : 3); };
  cv.onpointermove = e => { const p = dita.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; dita.set(e.pointerId, [e.clientX, e.clientY]); if (dita.size === 2) { const [a, b] = [...dita.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pz) zoom(pz / d); pz = d; return; } orb.a += dx * 0.005 * (vista === 'guida' ? -0.7 : 1); orb.b = clamp(orb.b + dy * 0.004, -0.6, 1.1); }; cv.onwheel = e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); };
  const leva = (id, k) => { const el = $(id), i = el.firstElementChild, agg = e => { const r = el.getBoundingClientRect(); if (k === 't') { const v = clamp((e.clientX - r.left - r.width / 2) / (r.width / 2 - 30), -1, 1); leve.t = Math.sign(v) * Math.abs(v) ** 1.4; i.style.left = 50 + v * (50 - 2800 / r.width) + '%'; } else { const v = clamp(-(e.clientY - r.top - r.height / 2) / (r.height / 2 - 30), -1, 1); leve.g = v; i.style.top = 50 - v * 32 + '%'; } }; el.onpointerdown = e => { el.setPointerCapture(e.pointerId); el.onpointermove = agg; agg(e); }; el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; leve[k] = null; }; }; leva('leva-t', 't'); leva('leva-g', 'g');
  if (matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('tocco')) document.body.classList.add('tocco'); addEventListener('touchstart', () => document.body.classList.add('tocco'), { once: true, passive: true });
}
// Accesso per le verifiche automatiche
window.vortice = { get q() { return qualita; }, get s() { return { modo, t, tm, mezzo, vista, inPausa, scala: scena?.scala, gpu: qualita?.ms, media, auto, T, danni, mondo, scena, cond, sonde, case_, radarT, restanti, miss, ng, pCentro, cam }; }, aggiorna, rende, hud, inizia, vai, applica, pronto, scegli, posa, tasti, leve, salva, vista: v => { vista = v; camV = {}; }, orb: o => Object.assign(orb, o) };
avvia();
