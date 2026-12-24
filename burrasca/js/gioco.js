import { Mare, beaufort, NOMI, monahan, parametri, jonswap, G } from './mare.js';
import { Scena, QUALITA, mod } from './scena.js';
import { V } from './gl.js';
import { Barca, Galleggiante } from './barca.js';
import { urta } from './urti.js';
import * as Modelli from './modelli.js';
import { Audio_ } from './audio.js';
import { MISSIONI } from './missioni.js';
import { FOTO } from './foto.js';

const $ = id => document.getElementById(id), rad = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), num = (x, n = 1) => x.toLocaleString('it-IT', { minimumFractionDigits: n, maximumFractionDigits: n });
const CHIAVE = 'burrasca-v1' + (location.pathname.includes('playtest') ? '-playtest' : '');
const salva = Object.assign({ stelle: {}, vol: 0.7, q: 'auto', calmo: matchMedia('(prefers-reduced-motion: reduce)').matches }, leggi());
function leggi() { try { return JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch { return {}; } }
function scrivi() { try { localStorage.setItem(CHIAVE, JSON.stringify(salva)); } catch { /* memoria non disponibile: si gioca lo stesso */ } }

let scena, mare, mod_, barca = new Barca(), boa = new Galleggiante('boa', 6, 9, 0), audio = new Audio_();
let modo = 'menu', t = 40, tempoLento = 1, inPausa = false, vista = 'insegui', cond = {}, vento = [0, 0];
let bersagli = [], miss = null, integrita = 100, tempo = 0, recupero = 0, salvati = 0, prossimoTuono = 0, bagnato = 0, scie = [], cam = [0, 6, 0], camV = null, orb = { a: 0, b: 0, r: 1 }, drone = { x: 0, z: 0, yaw: 0.3, pit: -0.09, h: 7 };
const tasti = new Set(), leve = { g: null, t: null };

// ---------- Particelle ----------
const MG = 4200, gp = new Float32Array(MG * 12), gu = new Float32Array(MG * 12); let ng = 0;
function goccia(p, v, r, vita, tipo = 0, a = 0.5) { const i = (ng < MG ? ng++ : Math.floor(Math.random() * MG)) * 12; gp.set([p[0], p[1], p[2], v[0], v[1], v[2], r, vita, vita, tipo, a, Math.random()], i); }
function muoviGocce(dt) {
  for (let i = 0; i < ng; i++) {
    const o = i * 12; gp[o + 7] -= dt; if (gp[o + 7] <= 0 || (gp[o + 9] === 0 && gp[o + 1] < -30)) { ng--; gp.copyWithin(o, ng * 12, ng * 12 + 12); i--; continue; }
    const tipo = gp[o + 9], k = tipo === 1 ? 0.02 : tipo === 2 ? 0.9 : 0.055 / Math.max(0.35, gp[o + 6]) * 0.6, rx = vento[0] - gp[o + 3], ry = -gp[o + 4], rz = vento[1] - gp[o + 5], q = Math.hypot(rx, ry, rz) * k;
    gp[o + 3] += rx * q * dt; gp[o + 4] += (ry * q - (tipo === 2 ? -0.5 : tipo === 1 ? 2.2 : G)) * dt; gp[o + 5] += rz * q * dt; for (let c = 0; c < 3; c++) gp[o + c] += gp[o + 3 + c] * dt; if (tipo !== 1) gp[o + 6] += dt * (tipo === 2 ? 2.2 : 1.1);
    if (tipo === 1 && Math.random() < dt * 30) goccia([gp[o], gp[o + 1], gp[o + 2]], [0, 0.4, 0], 0.5, 6, 2, 0.16);
  }
  for (let i = 0; i < ng; i++) { const o = i * 12, u = o, f = gp[o + 7] / gp[o + 8], tipo = gp[o + 9]; gu[u] = gp[o]; gu[u + 1] = gp[o + 1]; gu[u + 2] = gp[o + 2]; gu[u + 3] = tipo === 1 ? 7 : gp[o + 6]; gu[u + 4] = tipo === 1 ? 40 : gp[o + 11]; gu[u + 5] = tipo === 1 ? 3 : gp[o + 11] * 0.6; gu[u + 6] = tipo === 1 ? 1.4 : tipo === 2 ? 1 : 0; gu[u + 7] = tipo === 1 ? -Math.min(1, f * 6) : gp[o + 10] * Math.min(1, f * 1.6) * Math.min(1, (1 - f) * 12 + 0.2); gu[u + 8] = gp[o + 3]; gu[u + 9] = gp[o + 4]; gu[u + 10] = gp[o + 5]; }
}
function razzo(p) { goccia([p[0], p[1] + 2, p[2]], [vento[0] * 0.05, 46, vento[1] * 0.05], 1, 26, 1); }

// ---------- Condizioni ----------
function visibilita(U, cop) { return Math.max(700, 42000 * Math.exp(-Math.max(0, U - 8) / 11) * (1 - 0.35 * cop)); }
function applica(c, subito) {
  Object.assign(cond, c); const U = cond.U; mare.imposta(U, cond.F, 0); vento = [U, 0]; scena.caricaMare(mare);
  // il mare cambia tutto insieme: la barca si riappoggia sulla nuova superficie, non viene lanciata
  if (barca && modo !== 'gioco') { mare.passo(t); barca.reset(barca.p[0], barca.p[2], barca.rotta, mare); }
  const te = cond.temp ?? clamp((U - 14) / 10, 0, 1); scena.impostaCielo({ cop: cond.cop, base: 1000 - 420 * te, cima: 2700 + 1300 * te, tempesta: te, torbida: 0.45 + 0.7 * te, deriva: [9, 2], altSole: cond.alt * rad, azSole: cond.az * rad, visib: cond.vis || visibilita(U, cond.cop), pioggia: cond.pioggia || 0, clorofilla: cond.clo ?? 0.6 });
}

// ---------- Avvio ----------
const pausa = () => new Promise(r => setTimeout(r, 0));
function qualitaAuto() {
  const p = document.createElement('canvas').getContext('webgl2'), e = p?.getExtension('WEBGL_debug_renderer_info'), n = e ? p.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; p?.getExtension('WEBGL_lose_context')?.loseContext();
  if (/SwiftShader|llvmpipe|Basic Render/i.test(n)) return 'bassa'; if (matchMedia('(pointer: coarse)').matches) return 'bassa'; return /RTX|GTX 1[06]|Apple M\d|RX [5-9]\d{3}|Arc/i.test(n) ? 'alta' : 'media';
}
async function avvia() {
  const passo = (f, s) => { $('avanza').style.width = f * 100 + '%'; if (s) $('stato').textContent = s; };
  try {
    await pausa(); const q = new URLSearchParams(location.search).get('q') || (salva.q === 'auto' ? qualitaAuto() : salva.q);
    scena = new Scena($('mare'), QUALITA[q] ? q : 'media'); passo(0.2, 'Semino 260.000 onde…'); await pausa();
    mare = new Mare(scena.q.N); const scafo = Modelli.motovedetta(); scena.occludi(scafo); mod_ = { barca: scena.modello(scafo), radar: scena.modello(Modelli.radar()), zattera: scena.modello(Modelli.zattera()), naufrago: scena.modello(Modelli.naufrago()), boa: scena.modello(Modelli.boa()) };
    applica({ U: 21, F: 120, alt: 6.5, az: 14, cop: 0.72, temp: 0.8, vis: 19000, clo: 0.8 }); scena.avviaCielo(); scena.tC = scena.tempoN = 0; passo(0.3, 'Accendo il sole e alzo le nubi…'); await pausa();
    while (!scena.pronto) { scena.pezzoCielo(2); scena.gl.flush(); passo(0.3 + 0.7 * scena.pezzo / 64); await new Promise(r => requestAnimationFrame(r)); }
    scena.mescola = 1; mare.passo(t); barca.reset(0, 0, -0.5, mare); disponiUI(); $('avvio').hidden = true; document.body.classList.remove('carica'); vai('menu'); requestAnimationFrame(ciclo);
  } catch (e) { console.error(e); $('stato').textContent = e.message === 'webgl' ? 'Questo browser non offre WebGL 2 con colori in virgola mobile. Prova Chrome, Edge, Firefox o Safari aggiornati.' : 'La scheda grafica non è riuscita ad avviare il mare. Aggiorna il browser o prova un altro dispositivo.'; }
}

// ---------- Navigazione ----------
const schermi = ['menu', 'missioni', 'hud', 'pausa', 'esito', 'libero', 'foto', 'come', 'opzioni']; let torna = 'menu';
function mostra(...ids) { for (const s of schermi) $(s).hidden = !ids.includes(s); }
function vai(d) {
  audio.avvia(); audio.volume(salva.vol); inPausa = false; tempoLento = 1; $('lento').setAttribute('aria-pressed', false);
  if (d === 'opzioni') { mostra('opzioni'); inPausa = modo === 'gioco'; return; }
  const prima = modo; modo = d; if (d !== 'gioco') { bersagli = []; miss = null; scena.ev = 0; }
  if (d === 'menu' || d === 'missioni' || d === 'come') { mostra(d); if (d === 'missioni') elenco(); if (d === 'come') { aprePagina(); } if (prima === 'gioco' || prima === 'libero' || prima === 'foto') { applica({ U: 21, F: 120, alt: 6.5, az: 14, cop: 0.72, temp: 0.8, vis: 19000, clo: 0.8, pioggia: 0 }); barca.reset(0, 0, -0.5, mare); ng = 0; } vista = 'menu'; camV = null; }
  if (d === 'libero') { mostra('libero'); barca.reset(0, 0, Math.PI - 0.5, mare); vista = 'drone'; drone = { x: -30, z: -8, yaw: 0.35, pit: -0.1, h: 7 }; pronto(PRONTI[1]); }
  if (d === 'foto') { mostra('foto'); fotografia(0); }
}
function elenco() {
  const l = $('elenco'); l.textContent = ''; MISSIONI.forEach((m, i) => { const li = document.createElement('li'), b = document.createElement('button'), s = salva.stelle[m.id] || 0, f = document.createElement('span'), n = document.createElement('strong'), st = document.createElement('span'), p = document.createElement('p'); f.className = 'f'; f.textContent = beaufort(m.U); n.textContent = m.nome; st.className = 'st'; const aperta = i === 0 || salva.stelle[MISSIONI[i - 1].id]; st.textContent = s ? '★'.repeat(s) + '☆'.repeat(3 - s) : ''; p.textContent = aperta ? m.testo : 'Si apre completando “' + MISSIONI[i - 1].nome + '”.'; b.disabled = !aperta; b.setAttribute('aria-label', `${m.nome}, forza ${beaufort(m.U)}. ${p.textContent}`); b.append(f, n, st, p); b.onclick = () => inizia(i); li.append(b); l.append(li); });
}
function inizia(i) {
  audio.avvia(); const m = MISSIONI[i]; miss = { ...m, i }; modo = 'gioco'; inPausa = false; vista = 'insegui'; applica({ U: m.U, F: m.F, alt: m.alt, az: m.az, cop: m.cop, temp: m.temp, vis: m.vis, clo: m.clo, pioggia: m.pioggia || 0 });
  mare.passo(t); barca.reset(0, 0, 0.6, mare); integrita = 100; tempo = m.tempo; recupero = 0; salvati = 0; ng = 0; orb = { a: 0, b: 0, r: 1 }; camV = null; bagnato = 0; prossimoTuono = 6;
  // Leeway: circa 4% per una zattera telonata, 1,5% per una persona in acqua
  bersagli = m.b.map(b => { const x = Math.cos(b.a) * b.d, z = Math.sin(b.a) * b.d, k = b.t === 'zattera' ? 0.04 : 0.015, g = new Galleggiante(b.t, x + (b.min || 0) * 60 * m.U * k, z, k); g.nota = b.min ? [x, z] : null; g.min = b.min; g.visto = false; g.preso = false; g.razzo = 3 + Math.random() * 5; g.passo(mare, 0, vento); return g; });
  mostra('hud'); avviso(m.b[0].min ? `Ultima posizione nota: ${m.b[0].min} minuti fa. Il cerchio tratteggiato sul radar la segna, le frecce indicano dove spinge il vento a ${num(m.U, 0)} m/s.` : m.testo, 7);
}
let fineAvviso = 0; function avviso(s, d = 4) { $('avviso').textContent = s; $('avviso').classList.add('su'); fineAvviso = performance.now() + d * 1000; }
function fine(ok, testo) {
  if (inPausa && !$('esito').hidden) return; inPausa = true; const f = tempo / miss.tempo, s = ok ? 1 + (integrita > 60) + (f > 0.45) : 0; if (ok) { salva.stelle[miss.id] = Math.max(salva.stelle[miss.id] || 0, s); scrivi(); audio.nota([392, 494, 587, 784]); } else audio.nota([294, 233, 175]);
  $('e-titolo').textContent = ok ? 'Tutti a bordo' : 'Uscita fallita'; $('e-stelle').textContent = ok ? '★'.repeat(s) + '☆'.repeat(3 - s) : ''; $('e-testo').textContent = testo || `Tempo rimasto ${mmss(tempo)}, scafo ed equipaggio al ${Math.round(integrita)}%. Una stella per il recupero, una sopra il 60% di integrità, una se avanza quasi metà del tempo.`; const u = miss.i === MISSIONI.length - 1; $('e-avanti').hidden = !ok || u; mostra('hud', 'esito');
}
const mmss = s => Math.floor(Math.max(0, s) / 60) + ':' + String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0');

// ---------- Osservatorio ----------
const PRONTI = [{ n: 'Brezza', U: 6, F: 100, alt: 38, az: 60, cop: 0.5, clo: 0.15 }, { n: 'Mare vivo', U: 13, F: 180, alt: 24, az: 40, cop: 0.55, clo: 0.3 }, { n: 'Tramonto', U: 11, F: 150, alt: 3.5, az: 20, cop: 0.62, clo: 0.5 }, { n: 'Burrasca', U: 21, F: 130, alt: 8, az: 24, cop: 0.78, clo: 0.9 }, { n: 'Uragano', U: 34, F: 200, alt: 12, az: 40, cop: 0.93, clo: 1 }, { n: 'Mare lungo', U: 5, F: 60, alt: 12, az: 8, cop: 0.4, clo: 0.2 }];
const REG = ['U', 'F', 'alt', 'cop', 'clo'];
function pronto(p) { applica({ ...p, temp: undefined, vis: undefined, pioggia: p.U > 25 ? 0.4 : 0 }); leggiCursori(); }
function leggiCursori() { for (const k of REG) $('s-' + k).value = k === 'F' || k === 'clo' ? Math.log10(cond[k]) : cond[k]; scritte(); }
function scritte() { $('o-U').textContent = `${num(cond.U)} m/s · forza ${beaufort(cond.U)}`; $('o-F').textContent = num(cond.F, 0) + ' km'; $('o-alt').textContent = num(cond.alt, 0) + '°'; $('o-cop').textContent = num(cond.cop * 100, 0) + '%'; $('o-clo').textContent = num(cond.clo, 2) + ' mg/m³'; }
let attesa = 0; function cursore() { for (const k of REG) { const v = +$('s-' + k).value; cond[k] = k === 'F' || k === 'clo' ? 10 ** v : v; } scritte(); clearTimeout(attesa); attesa = setTimeout(() => applica({ temp: undefined, vis: undefined, pioggia: cond.U > 25 ? 0.4 : 0 }), 90); }
const serie = []; let ultimaMisura = 0, mediaHs = [];
function strumenti() {
  serie.push([t, mare.quota(6, 9)]); while (serie.length && (serie[0][0] < t - 60 || serie[0][0] > t)) serie.shift(); if (performance.now() - ultimaMisura < 250) return; ultimaMisura = performance.now();
  mediaHs.push(mare.misura()); if (mediaHs.length > 20) mediaHs.shift(); $('m-hs').textContent = num(mediaHs.reduce((a, b) => a + b) / mediaHs.length) + ' m'; $('m-ht').textContent = num(mare.Hs) + ' m'; $('m-tp').textContent = `${num(mare.Tp)} s · ${num(mare.lambda, 0)} m`; $('m-c').textContent = num(mare.celerita * 3.6, 0) + ' km/h'; $('m-w').textContent = num(monahan(cond.U) * 100) + '%';
  const c = $('onda'), x = c.getContext('2d'), h = c.height, w = c.width, s = Math.max(1, mare.Hs); x.clearRect(0, 0, w, h); x.strokeStyle = '#33505a'; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); x.strokeStyle = '#eef3ee'; x.lineWidth = 2.5; x.beginPath(); serie.forEach(([a, y], i) => x[i ? 'lineTo' : 'moveTo']((a - t + 60) / 60 * w, h / 2 - y / s * h * 0.42)); x.stroke(); x.fillStyle = '#a9bdc0'; x.font = '20px sans-serif'; x.fillText('+' + num(s) + ' m', 4, 20);
}

// ---------- Foto ----------
let fotoN = 0; function fotografia(i) {
  const f = FOTO[i]; if (!f) return; fotoN = i; $('f-img').src = f.file; $('f-img').alt = f.alt; $('f-testo').textContent = ''; $('f-testo').append(f.testo + ' '); const a = document.createElement('a'); a.href = f.fonte; a.target = '_blank'; a.rel = 'noopener'; a.textContent = f.credito; $('f-testo').append(a);
  [...$('f-elenco').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); applica({ temp: undefined, vis: undefined, pioggia: 0, ...f.cond }); scena.ev = f.ev || 0; vista = 'foto'; mare.passo(t); camV = null;
}

// ---------- Camera ----------
function base(av) { const d = V.norma([-av[2], 0, av[0]]), s = V.croce(d, av); return [d, s, av]; }
function inquadra(dt) {
  const R = barca.R, liscia = (k, v, f) => { if (!camV) camV = {}; camV[k] = camV[k] === undefined ? v : camV[k].map ? camV[k].map((x, i) => x + (v[i] - x) * f) : camV[k] + (v - camV[k]) * f; return camV[k]; }; let av, su, fov = 50 * rad;
  if (innerWidth < innerHeight) fov = 66 * rad;
  const c = vista;
  if (c === 'menu' || c === 'insegui') {
    const m = c === 'menu', yaw = liscia('yaw', [Math.cos(barca.rotta), Math.sin(barca.rotta)], Math.min(1, dt * 1.6)), y = Math.atan2(yaw[1], yaw[0]) + orb.a + (m ? 2.55 + 0.12 * Math.sin(t * 0.05) : 0), d = (m ? (innerWidth < innerHeight ? 38 : 21) : 23) * orb.r, el = m ? 0.075 : clamp(0.21 + orb.b, -0.05, 1.3), alt = liscia('alt', barca.p[1], Math.min(1, dt * (salva.calmo ? 0.8 : 1.7)));
    const lat = m && innerWidth > innerHeight ? [Math.sin(y) * 6.5, 0, -Math.cos(y) * 6.5] : [0, 0, 0]; let p = [barca.p[0] - Math.cos(y) * Math.cos(el) * d + lat[0], alt + 1.6 + Math.sin(el) * d, barca.p[2] - Math.sin(y) * Math.cos(el) * d + lat[2]];
    p[1] = Math.max(p[1], mare.quota(p[0], p[2]) + (m ? 1.5 : 1.7)); p[1] = liscia('py', p[1], Math.min(1, dt * 5)); p[1] = Math.max(p[1], mare.quota(p[0], p[2]) + 0.7); cam = p; const g = [barca.p[0] + Math.cos(y) * 5 + lat[0], alt + (m && innerWidth < innerHeight ? -4 : 2.6), barca.p[2] + Math.sin(y) * 5 + lat[2]]; av = V.norma(V.meno(g, p)); if (m) fov *= 0.86;
  } else if (c === 'ponte') {
    cam = barca.punto([2.0, 3.72, 0]); const a = V.norma(barca.ruota([Math.cos(orb.a), -0.03 + orb.b * 0.6, Math.sin(orb.a)])), k = salva.calmo ? 0.25 : 0.7; let u = V.norma([R[3] * k, 1 - k + R[4] * k, R[5] * k]); av = a; const d = V.norma(V.croce(av, u)); fov = 62 * rad; const w = mare.quota(cam[0], cam[2]); if (cam[1] < w + 0.4) cam[1] = w + 0.4; return { b: [d, V.croce(d, av), av], fov };
  } else if (c === 'elica') { const y = -0.6 + orb.a, h = 46; cam = [barca.p[0] - Math.cos(y) * 62, Math.max(h, 30) + orb.b * 30, barca.p[2] - Math.sin(y) * 62]; av = V.norma(V.meno([barca.p[0], barca.p[1] + 1, barca.p[2]], cam)); fov = 34 * rad; }
  else {
    let q = drone, f = 48; if (c === 'foto') { const k = FOTO[fotoN].cam; q = { x: k.x || 0, z: k.z || 0, yaw: (k.yaw || 0) * rad, pit: (k.pit || 0) * rad, h: k.h }; f = k.fov || 45; }
    const pelo = c === 'pelo', w = mare.quota(q.x, q.z), y0 = pelo ? w + 0.75 : Math.max(liscia('w', w, Math.min(1, dt * 0.5)) * (q.h < 15 ? 0.6 : 0.2) + q.h, w + 0.8); cam = [q.x, y0, q.z]; const p = pelo ? q.pit * 0.6 + 0.02 : q.pit; av = [Math.cos(p) * Math.cos(q.yaw), Math.sin(p), Math.cos(p) * Math.sin(q.yaw)]; fov = f * rad * (innerWidth < innerHeight && c !== 'foto' ? 1.3 : 1);
  }
  return { b: base(av), fov };
}

// ---------- Simulazione ----------
function comandi(dt) {
  const su = tasti.has('KeyW') || tasti.has('ArrowUp'), giu = tasti.has('KeyS') || tasti.has('ArrowDown'), sx = tasti.has('KeyA') || tasti.has('ArrowLeft'), dx = tasti.has('KeyD') || tasti.has('ArrowRight');
  if (leve.g !== null) barca.gas = leve.g; else if (su || giu) barca.gas = clamp(barca.gas + (su ? 1 : -1) * dt * 1.1, -1, 1); else if (Math.abs(barca.gas) < 0.06) barca.gas = 0;
  if (tasti.has('Space')) barca.gas *= Math.exp(-dt * 5); barca.timone = leve.t !== null ? leve.t : (dx ? 1 : 0) - (sx ? 1 : 0);
}
function autopilota(rotta, gas) { const e = Math.atan2(Math.sin(rotta - barca.rotta), Math.cos(rotta - barca.rotta)); barca.timone = clamp(e * 2 - barca.w[1] * -0.6, -1, 1); barca.gas = gas; }
let ultimoUrto = 0;
function spruzza(dt) {
  const u = barca.urto, v = barca.velocita, R = barca.R, d = [R[6], R[7], R[8]], a = [R[0], R[1], R[2]];
  if (u > 0.5) { const n = Math.min(70, u * u * 5) * dt * 44; for (let i = 0; i < n; i++) { const g = Math.random() < 0.5 ? 1 : -1, k = 0.35 + Math.random() * 0.9, x = 6.6 - Math.random() * 3.4, o = barca.punto([x, 0.2, g * (0.5 + (6.6 - x) * 0.35)]), y = mare.quota(o[0], o[2]), l = g * (1.5 + u * 1.5) * k; goccia([o[0], y + 0.1, o[2]], [barca.v[0] * 0.75 + d[0] * l + a[0] * u * 0.3, Math.min(12, 1.5 + u * 1.55) * k * (0.3 + 1.1 * Math.random()), barca.v[2] * 0.75 + d[2] * l + a[2] * u * 0.3], 0.14 + Math.random() * 0.5, 0.7 + Math.random() * 1.4, 0, 0.34); } if (u > 2.4 && t - ultimoUrto > 0.7) { ultimoUrto = t; audio.urto(clamp(u / 7, 0.2, 1)); if (vista === 'ponte' || u > 4.5) bagnato = Math.min(1, bagnato + u * 0.13); } }
  if (barca.frangente > 1) { for (let i = 0; i < barca.frangente * dt * 90; i++) { const o = barca.punto([(Math.random() - 0.5) * 12, 1, 0]); goccia([o[0] - 2, o[1], o[2] + (Math.random() - 0.5)], [vento[0] * 0.35 + 4 * Math.random(), 3 + Math.random() * 6, (Math.random() - 0.5) * 4], 0.3 + Math.random() * 0.5, 0.8 + Math.random(), 0, 0.32); } if (t - ultimoUrto > 0.9) { ultimoUrto = t; audio.urto(clamp(barca.frangente / 8, 0.3, 1)); bagnato = Math.min(1, bagnato + 0.35); } }
  const g = Math.abs(barca.gasV) * barca.presa; if (g > 0.25) for (let i = 0; i < g * dt * 60; i++) { const o = barca.punto([-7.7, -0.1, (Math.random() - 0.5) * 2.4]), y = mare.quota(o[0], o[2]); goccia([o[0], y + 0.05, o[2]], [barca.v[0] * 0.3 - a[0] * g * 3, 1 + Math.random() * 2.2 * g, barca.v[2] * 0.3 - a[2] * g * 3], 0.25, 0.8, 0, 0.3); }
  // scia di schiuma, in coordinate materiali
  scie = []; const q = [0, 0, 0, 0, 0], st = (p, r, f) => { const o = barca.punto(p); if (o[1] - 1.8 > mare.quota(o[0], o[2], q)) return; scie.push([q[3], q[4], r, f]); }, f = clamp(v / 9, 0, 1);
  if (v > 1 || g > 0.3) { st([-7.4, -0.3, 0], 1.7 + g, 0.25 + 0.72 * Math.max(f, g * 0.8)); st([-9, -0.3, 0], 1.6 + g, 0.7 * Math.max(f, g)); } if (v > 3) for (const s of [1, -1]) { st([2.5, 0, s * 2.5], 0.8, 0.8 * f); st([-3, 0, s * 2.7], 0.8, 0.7 * f); } if (u > 1.5) for (const s of [1, -1]) st([4.8, 0, s * 2.2], 1.2 + u * 0.2, clamp(u / 4, 0, 1));
}
// Contatto con zattere, naufraghi e boa: un colpo forte costa tempo, un accosto lento no
function urti() {
  for (const g of modo === 'libero' ? [boa] : bersagli) {
    if (g.preso) continue; const c = urta(barca, g); if (!c || c.v < 0.7 || t - (g.colpo ?? -9) < 1.2) continue;
    g.colpo = t; audio.urto(clamp(c.v / 9, 0.12, 0.9)); const y = mare.quota(c.p[0], c.p[2]);
    for (let i = 0; i < Math.min(60, c.v * 12); i++) { const a = Math.random() * 6.2832, l = Math.random() * c.v * 0.6; goccia([c.p[0], y + 0.1, c.p[2]], [barca.v[0] * 0.5 + Math.cos(a) * l, 1 + Math.random() * c.v * 0.7, barca.v[2] * 0.5 + Math.sin(a) * l], 0.14 + Math.random() * 0.3, 0.6 + Math.random() * 0.7, 0, 0.32); }
    const persona = g.tipo === 'naufrago', soglia = persona ? 1.5 : 2.5; if (modo !== 'gioco' || c.v < soglia) continue;
    const s = Math.round(Math.min(60, (persona ? 10 : 5) + (c.v - soglia) * (persona ? 10 : 6))); tempo -= s; recupero = 0; avviso(`${persona ? 'Hai urtato il naufrago' : 'Hai urtato la zattera'} a ${num(c.v * 1.9438, 0)} nodi: ${s} secondi persi.`, 4);
  }
}
function regole(dt) {
  tempo -= dt; const c = barca.carico; if (c > 2.3) integrita -= (c - 2.3) * dt * 9; if (barca.frangente > 4) integrita -= dt * 5;
  if (barca.capovolta > 0.8 && !barca.giu) { barca.giu = true; integrita -= 30; barca.motore = false; barca.riavvio = 6; avviso('Capovolti! La timoneria stagna ci raddrizza, tieni duro.', 5); } if (barca.capovolta > 7) barca.w[0] += dt * 2.2; if (barca.capovolta === 0 && barca.giu) { barca.riavvio -= dt; if (barca.riavvio < 0) { barca.giu = false; barca.motore = true; avviso('Motori ripartiti.'); } }
  let vicino = null; for (const b of bersagli) { if (b.preso) continue; const dx = b.p[0] - barca.p[0], dz = b.p[2] - barca.p[2], d = b.dist = Math.hypot(dx, dz); if (!b.visto && d < Math.min(cond.vis * 0.5, b.tipo === 'zattera' ? 330 : 240)) { b.visto = true; avviso(b.tipo === 'zattera' ? 'Zattera in vista.' : 'Naufrago in vista.'); audio.nota([660, 880]); } b.razzo -= dt; if (b.razzo < 0) { b.razzo = 38 + Math.random() * 12; if (b.tipo === 'zattera' || d < 700) razzo(b.p); } if (!vicino || d < vicino.dist) vicino = b; }
  if (vicino && vicino.dist < 16) { const r = Math.hypot(barca.v[0] - vicino.v[0], barca.v[2] - vicino.v[2]); vicino.vr = (vicino.vr ?? r) + (r - (vicino.vr ?? r)) * Math.min(1, dt * 2); if (vicino.vr < 3.2) recupero += dt / (vicino.tipo === 'zattera' ? 6 : 4.5); else { recupero = Math.max(0, recupero - dt * 0.3); if (recupero === 0 && performance.now() > fineAvviso) avviso('Troppo veloce: togli gas e affiancati.', 2); } if (recupero >= 1) { vicino.preso = true; recupero = 0; salvati++; audio.nota([523, 659, 784]); avviso(salvati === bersagli.length ? 'Tutti a bordo.' : `A bordo. Ne mancano ${bersagli.length - salvati}.`); } } else recupero = Math.max(0, recupero - dt * 0.5);
  $('recupero').hidden = recupero <= 0; $('b-rec').style.width = recupero * 100 + '%'; integrita = clamp(integrita, 0, 100);
  if (salvati === bersagli.length) fine(true); else if (integrita <= 0) fine(false, 'Lo scafo ha ceduto sotto i colpi. Riduci il gas prima della cresta: è l’impatto con il cavo a fare i danni.'); else if (tempo <= 0) fine(false, 'Il freddo è arrivato prima di te. In acqua a 10 °C una persona resta cosciente per meno di un’ora.');
}
function temporale(dt) { const f = modo === 'gioco' ? miss.fulmini : modo === 'libero' && cond.U > 27 ? 0.05 : 0; if (!f) return; prossimoTuono -= dt; if (prossimoTuono < 0) { prossimoTuono = -Math.log(1 - Math.random()) / f + 2; folgore(); } }
function folgore(davanti) { const av = scena.guarda || [1, 0, 0], az = Math.atan2(av[2], av[0]) + (Math.random() - 0.5) * (davanti ? 0.6 : 2.4), d = Math.min(cond.vis ? cond.vis * 1.6 : 9000, 1400 + Math.random() * 4200), r = (scena.calmo = salva.calmo, scena.fulmine(t, cam, az, d, !davanti && Math.random() < 0.35)); audio.tuono(d, r / tempoLento); }

// ---------- Strumenti di bordo ----------
function motori() {
  const g = barca.motore ? barca.gasV : 0, p = Math.round(Math.abs(g) * 100), fuori = barca.motore && p > 20 && barca.presa < 0.3, m = $('b-mot');
  $('h-mot').textContent = p + '%'; $('t-mot').textContent = !barca.motore ? 'Motori spenti' : fuori ? 'Getti fuori dall’acqua' : p < 2 ? 'Motori in folle' : g > 0 ? 'Motori avanti' : 'Motori indietro';
  m.style.width = p / 2 + '%'; m.style.left = (g < 0 ? 50 - p / 2 : 50) + '%'; $('r-mot').style.left = 50 + barca.gas * 50 + '%'; $('motori').classList.toggle('poco', !barca.motore || fuori);
}
let cont = 0; function hud() {
  motori();
  const kn = barca.velocita * 1.9438; $('h-vel').textContent = Math.round(kn); $('h-forza').textContent = beaufort(cond.U); $('h-vento').textContent = 'forza, ' + NOMI[beaufort(cond.U)].toLowerCase(); $('h-hs').textContent = num(mare.Hs); $('h-tempo').textContent = mmss(tempo); $('b-tempo').style.width = clamp(tempo / miss.tempo, 0, 1) * 100 + '%'; $('h-scafo').textContent = Math.round(integrita) + '%'; $('b-scafo').style.width = integrita + '%'; $('h-tempo').parentNode.classList.toggle('poco', tempo < 60); $('h-scafo').parentNode.classList.toggle('poco', integrita < 35);
  const r = $('rosa'), x = r.getContext('2d'), w = r.width, h = r.height, ro = barca.rotta; x.clearRect(0, 0, w, h); x.font = '600 30px sans-serif'; x.textAlign = 'center'; x.shadowColor = '#000'; x.shadowBlur = 6; const pos = a => { const e = Math.atan2(Math.sin(a - ro), Math.cos(a - ro)); return Math.abs(e) < 1.25 ? w / 2 + e / 1.25 * w / 2 : null; };
  // Il vento soffia da ovest verso est: nord = -z
  for (let i = 0; i < 24; i++) { const a = i * 15 * rad, p = pos(a); if (p === null) continue; const n = { 0: 'E', 90: 'S', 180: 'O', 270: 'N' }[i * 15]; x.fillStyle = '#eef3ee'; if (n) x.fillText(n, p, 26); else x.fillRect(p - 1, i % 3 ? 14 : 8, 2, i % 3 ? 8 : 16); }
  x.fillStyle = '#ff7a2b'; const seg = a => { const p = pos(a); if (p !== null) { x.beginPath(); x.moveTo(p, 38); x.lineTo(p - 9, 54); x.lineTo(p + 9, 54); x.fill(); } }; for (const b of bersagli) if (!b.preso) { const m = b.visto || !b.nota ? [b.p[0], b.p[2]] : b.nota; seg(Math.atan2(m[1] - barca.p[2], m[0] - barca.p[0])); } x.fillStyle = '#fff'; x.fillRect(w / 2 - 1.5, 30, 3, 32);
  const c = $('radar'), g = c.getContext('2d'), R = 150; g.clearRect(0, 0, 320, 320); g.save(); g.translate(160, 160); g.fillStyle = '#0b1a20c0'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.strokeStyle = '#ffffff55'; g.lineWidth = 2; for (const k of [0.5, 1]) { g.beginPath(); g.arc(0, 0, R * k, 0, 7); g.stroke(); } g.rotate(-ro - Math.PI / 2); let max = 300; for (const b of bersagli) if (!b.preso) { const m = b.visto || !b.nota ? b.p : [b.nota[0], 0, b.nota[1]]; max = Math.max(max, Math.hypot(m[0] - barca.p[0], m[2] - barca.p[2]) * 1.15); } max = Math.ceil(max / 200) * 200;
  g.strokeStyle = '#a9bdc0'; g.lineWidth = 3; for (const y of [-60, 0, 60]) { g.beginPath(); g.moveTo(-R * 0.92 + Math.abs(y) * 0.25, y * 0.5); g.lineTo(-R * 0.68 + Math.abs(y) * 0.25, y * 0.5); g.lineTo(-R * 0.74 + Math.abs(y) * 0.25, y * 0.5 - 7); g.stroke(); }
  for (const b of bersagli) { if (b.preso) continue; const n = !b.visto && b.nota, m = n ? [b.nota[0], 0, b.nota[1]] : b.p, X = (m[0] - barca.p[0]) / max * R, Y = (m[2] - barca.p[2]) / max * R; g.fillStyle = g.strokeStyle = '#ff7a2b'; g.beginPath(); if (n) { g.setLineDash([7, 6]); g.arc(X, Y, 13, 0, 7); g.stroke(); g.setLineDash([]); } else { g.arc(X, Y, 8, 0, 7); g.fill(); } } g.restore(); g.fillStyle = '#eef3ee'; g.beginPath(); g.moveTo(160, 148); g.lineTo(152, 170); g.lineTo(168, 170); g.fill(); g.font = '600 22px sans-serif'; g.textAlign = 'center'; g.fillText(max + ' m', 160, 306);
  if (performance.now() > fineAvviso) $('avviso').classList.remove('su'); $('leva-g').firstElementChild.style.top = 50 - barca.gas * 32 + '%'; if (leve.t === null) $('leva-t').firstElementChild.style.left = '50%';
}

// ---------- Ciclo ----------
let ultimo = 0, media = 16, cambio = 0, manuale = false; const Z = [0, 0, 0];
function aggiorna(dt) {
  t += dt; if (cont++ % (scena.nomeQ === 'bassa' ? 2 : 1) === 0 || dt > 0.03) mare.passo(t);
  if (modo === 'gioco') comandi(dt); else if (modo === 'libero') { if (tasti.size) { comandi(dt); manuale = true; } else if (!manuale) autopilota(Math.PI - 0.45 + Math.sin(t * 0.03) * 0.3, 0.42); } else if (modo !== 'foto') autopilota(-0.5 + 0.2 * Math.sin(t * 0.04), clamp(0.55 - Math.max(0, barca.beccheggio) * 0.5, 0.2, 0.6));
  if (modo !== 'foto') { barca.passo(mare, dt, vento); spruzza(dt); } else scie = []; for (const b of bersagli) if (!b.preso) b.passo(mare, dt, vento); if (modo === 'libero') boa.passo(mare, dt, vento); if (modo !== 'foto') urti(); muoviGocce(dt); bagnato = Math.max(0, bagnato - dt * 0.12); if (cond.pioggia && vista === 'ponte') bagnato = Math.max(bagnato, 0.55 * cond.pioggia); if (modo === 'gioco') regole(dt); temporale(dt); if (modo === 'libero') strumenti();
}
function rende(dt) {
  scena.ridimensiona(innerWidth * dpr(), innerHeight * dpr()); const { b, fov } = inquadra(Math.max(dt, 0.001)); scena.guarda = b[2]; const conBarca = modo !== 'foto', B = barca.matrice(), ogg = []; if (conBarca) { ogg.push({ mod: mod_.barca, Mo: B, barca: 1 }); const a = t * 2.6, c = Math.cos(a), s = Math.sin(a), l = [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, -1.3, 5.25, 0, 1], m = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) m[i * 4 + j] = B[j] * l[i * 4] + B[4 + j] * l[i * 4 + 1] + B[8 + j] * l[i * 4 + 2] + B[12 + j] * l[i * 4 + 3]; ogg.push({ mod: mod_.radar, Mo: m }); }
  for (const g of bersagli) if (!g.preso) ogg.push({ mod: mod_[g.tipo], Mo: g.matrice() }); if (modo === 'libero') ogg.push({ mod: mod_.boa, Mo: boa.matrice() });
  if (dt > 0) scena.aggiornaOnde(t, dt, cam, scie); scena.disegna({ cam, base: b, fov, dt: dt || 0.016, t, oggetti: ogg, gocce: gu, nGocce: ng, bagnato: vista === 'foto' ? 0 : bagnato, lampeggio: Math.pow(Math.max(0, Math.sin(t * 7)), 6) * 1.4 });
}
const dpr = () => Math.min(devicePixelRatio || 1, scena.nomeQ === 'alta' ? 1.6 : 1.35);
function ciclo(ora) {
  if (scena.gl.isContextLost()) { $('avvio').hidden = false; $('stato').textContent = 'La scheda grafica ha interrotto il disegno. Ricarica la pagina.'; return; }
  requestAnimationFrame(ciclo); const reale = Math.min(0.2, (ora - ultimo) / 1000 || 0.016); ultimo = ora; if (document.hidden) return; const dt = inPausa ? 0 : Math.min(0.05, reale) * tempoLento;
  if (dt) aggiorna(dt); scena.aggiornaCielo(reale, t); rende(dt); if (modo === 'gioco' && cont % 3 === 0) hud();
  audio.aggiorna(cond.U, mare.Hs, t, inPausa ? null : { vel: barca.velocita, gas: barca.gasV, motore: barca.motore && modo !== 'foto' && (modo === 'gioco' || vista === 'insegui' || vista === 'ponte'), presa: barca.presa, pioggia: cond.pioggia });
  // Risoluzione adattiva
  media += (reale * 1000 - media) * 0.05; if (ora - cambio > 2500) { if (media > 24 && scena.scala > 0.5) { scena.scala = Math.max(0.5, scena.scala * 0.86); cambio = ora; } else if (media < 14 && scena.scala < 1) { scena.scala = Math.min(1, scena.scala * 1.1); cambio = ora; } }
}

// ---------- Come funziona ----------
function aprePagina() { if (!$('c-corpo').firstChild) { $('c-corpo').innerHTML = COME; for (const k of ['c-U', 'c-F']) $(k).oninput = spettro; } spettro(); }
function spettro() {
  const U = +$('c-U').value, F = 10 ** +$('c-F').value, p = parametri(U, F), c = $('c-spettro'), x = c.getContext('2d'), w = c.width, h = c.height; let v = 0, mx = 0; const S = []; for (let i = 1; i <= 400; i++) { const o = i / 400 * 2.5, s = jonswap(o, p); S.push(s); v += s * 2.5 / 400; mx = Math.max(mx, s); }
  x.clearRect(0, 0, w, h); x.fillStyle = '#ff7a2b'; x.beginPath(); x.moveTo(50, h - 44); S.forEach((s, i) => x.lineTo(50 + (i + 1) / 400 * (w - 70), h - 44 - s / mx * (h - 80))); x.lineTo(w - 20, h - 44); x.fill(); x.fillStyle = '#a9bdc0'; x.font = '30px sans-serif'; x.textAlign = 'center'; for (const o of [0.5, 1, 1.5, 2, 2.5]) { x.fillText(num(o), 50 + o / 2.5 * (w - 70), h - 12); } x.textAlign = 'left'; x.fillText('Energia', 12, 34); x.textAlign = 'right'; x.fillText('rad/s', w - 14, h - 60);
  const T = 2 * Math.PI / p.wp; $('c-esito').textContent = `Vento ${num(U, 0)} m/s su ${num(F, 0)} km: onde alte ${num(4 * Math.sqrt(v))} m, una ogni ${num(T)} s, lunghe ${num(G * T * T / 2 / Math.PI, 0)} m, veloci ${num(G * T / 2 / Math.PI * 3.6, 0)} km/h.`;
}
const COME = `
<p>Burrasca parte da un solo dato, il vento. Da lì lo spettro dice quanta energia c’è in ogni onda, la dispersione dice a che velocità corre, e la superficie che ne esce decide i riflessi, la schiuma e il moto della barca.</p>
<h3>1. Dal vento alle onde</h3>
<p>Lo spettro JONSWAP, misurato nel Mare del Nord nel 1973, lega l’energia di ogni frequenza al vento <i>U</i> e al fetch <i>F</i>, cioè al tratto di mare libero su cui il vento ha soffiato.</p>
<div class="formula">S(ω) = α g² ω<sup>−5</sup> exp[−5⁄4 (ω<sub>p</sub>⁄ω)⁴] γ<sup>r</sup></div>
<div class="formula">α = 0,076 (U²⁄F g)<sup>0,22</sup> &nbsp; ω<sub>p</sub> = 22 (g²⁄U F)<sup>1⁄3</sup> &nbsp; γ = 3,3 &nbsp; r = exp[−(ω − ω<sub>p</sub>)² ⁄ 2σ²ω<sub>p</sub>²]</div>
<label>Vento <input id="c-U" type="range" min="4" max="36" value="21" aria-label="Vento"></label><label>Fetch <input id="c-F" type="range" min="1" max="3.3" step="0.02" value="2.1" aria-label="Fetch"></label>
<canvas id="c-spettro" width="1200" height="380" aria-label="Spettro delle onde"></canvas><p id="c-esito" role="status"></p>
<p>Con un fetch molto lungo il mare smette di crescere: è il mare “completamente sviluppato” di Pierson e Moskowitz, H<sub>s</sub> ≈ 0,22 U²⁄g. Il mare scelto dal gioco non supera quel limite. Attorno alla direzione del vento le onde si aprono a ventaglio con la distribuzione di Donelan e Banner.</p>
<h3>2. Le onde lunghe corrono di più</h3>
<div class="formula">ω² = g k + (σ⁄ρ) k³ &nbsp;&nbsp;&nbsp; c = ω⁄k</div>
<p>È la dispersione in acqua profonda, con il termine della tensione superficiale per le increspature. Un’onda di 200 metri viaggia a 64 km/h, una di 2 metri a 6 km/h. Il simulatore somma fino a 260.000 onde con una trasformata di Fourier, quattro volte a scale diverse da 1.400 metri a 5 metri.</p>
<h3>3. Creste aguzze e schiuma</h3>
<div class="formula">x = x₀ + Σ i (k⁄|k|) ĥ e<sup>i k·x₀</sup> &nbsp;&nbsp;&nbsp; J = det(∂x⁄∂x₀)</div>
<p>L’acqua non va solo su e giù: ogni particella descrive un cerchio. Per questo le creste sono strette e i cavi larghi. Dove <i>J</i> diventa troppo piccolo la superficie si ripiega e l’onda frange. La soglia è regolata perché la schiuma copra la frazione di mare osservata da Monahan e O’Muircheartaigh:</p>
<div class="formula">W = 3,84·10⁻⁶ U<sup>3,41</sup></div>
<h3>4. La luce</h3>
<ul><li>Cielo: diffusione di Rayleigh (∝ λ⁻⁴), di Mie e assorbimento dell’ozono, con diffusione multipla. Il rosso del tramonto viene dal percorso più lungo nell’aria, non da una tinta scelta.</li><li>Riflesso: equazioni di Fresnel. L’acqua riflette il 2% della luce guardata dall’alto e quasi tutta quella radente.</li><li>Scintillio del sole: pendenze gaussiane delle increspature, varianza di Cox e Munk 0,003 + 0,00512 U.</li><li>Colore: luce che risale dall’acqua, R = 0,33 b<sub>b</sub>⁄a. L’acqua assorbe il rosso venti volte più del blu. Il plancton sposta il blu verso il verde.</li></ul>
<h3>5. Il fulmine</h3>
<p>Il canale è una linea spezzata frattale: ogni tratto si divide a metà e il punto medio si sposta in proporzione alla sua lunghezza, così le pieghe si ripetono a ogni scala. Prima scende una scarica guida fioca con i suoi rami, poi il colpo di ritorno accende il canale, spesso più volte nello stesso percorso. La luce illumina la nube da dentro, si riflette sulle onde e si diffonde nella foschia. Il tuono parte insieme al lampo ma viaggia a 343 metri al secondo: conta i secondi e dividi per tre, ottieni i chilometri.</p>
<h3>6. La barca</h3>
<p>Lo scafo da 25 tonnellate è diviso in celle. Ogni cella immersa riceve la spinta di Archimede e una resistenza rispetto all’acqua che si muove sotto di lei. Il centro di gravità basso e la timoneria stagna la raddrizzano se si capovolge, come le vere barche di soccorso.</p>
<p>Zattera, naufraghi e boa non si attraversano. Al contatto lo scafo scambia con loro un impulso che conserva la quantità di moto: 25 tonnellate contro meno di una, quindi è la zattera a partire, poi l’acqua la frena. Accostati piano: sopra i 5 nodi con la zattera, o 3 con una persona, l’urto costa secondi preziosi.</p>
<div class="formula">F = ρ g V &nbsp;&nbsp;&nbsp; m a = ΣF &nbsp;&nbsp;&nbsp; I α = Σ r × F</div>
<h3>Dove il modello semplifica</h3>
<ul><li>Le onde sono lineari: non ci sono tubi, risacca né fondale. I rami del fulmine sono casuali e non seguono un campo elettrico calcolato. Il colpo del frangente sulla fiancata e l’elica in aria sono modelli semplificati.</li><li>Le nubi hanno una forma procedurale, ma la luce le attraversa con l’attenuazione di Beer-Lambert.</li><li>Lo spettro JONSWAP è affidabile fino a circa forza 10. Oltre, le altezze sono un’estrapolazione.</li></ul>
<h3>Fonti</h3>
<ul><li><a href="https://airsea.ucsd.edu/wp-content/uploads/sites/10/2019/10/Jonswap-Hasselmann1973.pdf" target="_blank" rel="noopener">Hasselmann e altri, JONSWAP, 1973</a></li><li><a href="https://geo.libretexts.org/Bookshelves/Oceanography/Introduction_to_Physical_Oceanography_(Stewart)/16:_Ocean_Waves/16.4:_Ocean-Wave_Spectra" target="_blank" rel="noopener">Stewart, Introduction to Physical Oceanography, cap. 16.4</a></li><li><a href="https://jtessen.people.clemson.edu/reports/papers_files/Os2022_tessendorf_reinhardt_gao.pdf" target="_blank" rel="noopener">Tessendorf e altri, superficie del mare con FFT</a></li><li><a href="https://arxiv.org/pdf/2210.05456" target="_blank" rel="noopener">Pendenze di Cox e Munk riviste con dati IASI</a></li><li>Hillaire, 2020, atmosfera in tempo reale; Bruneton e altri, 2010, Fresnel medio su mare ruvido; Monahan e O’Muircheartaigh, 1980, copertura di schiuma.</li></ul>
<h3>Crediti</h3><p>Codice, modelli 3D, suoni e grafica originali di Sala Zero, generati per via procedurale. Le foto del confronto hanno autore e licenza indicati sotto ciascuna. I salvataggi restano sul dispositivo. Naufragi e missioni sono inventati.</p>`;

// ---------- Eventi ----------
function disponiUI() {
  document.querySelectorAll('[data-vai]').forEach(b => b.onclick = () => { if (b.dataset.vai === 'opzioni') torna = b.dataset.torna || 'menu'; vai(b.dataset.vai); }); document.querySelector('[data-vai=foto]').hidden = !FOTO.length;
  const chiudiP = () => { mostra('hud'); inPausa = false; }; $('riprendi').onclick = chiudiP; $('b-pausa').onclick = () => { inPausa = true; mostra('hud', 'pausa'); $('riprendi').focus(); }; $('ripeti').onclick = $('e-ripeti').onclick = () => inizia(miss.i); $('e-avanti').onclick = () => inizia(miss.i + 1);
  const V_ = ['insegui', 'ponte', 'elica'], cambia = () => { vista = V_[(V_.indexOf(vista) + 1) % 3]; orb = { a: 0, b: 0, r: 1 }; camV = null; }; $('b-vista').onclick = cambia;
  $('op-vol').value = salva.vol; $('op-vol').oninput = e => { salva.vol = +e.target.value; audio.volume(salva.vol); scrivi(); }; $('op-q').value = salva.q; $('op-q').onchange = e => { salva.q = e.target.value; scrivi(); location.reload(); }; $('op-mov').checked = salva.calmo; $('op-mov').onchange = e => { salva.calmo = e.target.checked; scrivi(); }; $('op-ok').onclick = () => torna === 'pausa' && modo === 'gioco' ? mostra('hud', 'pausa') : mostra('menu');
  for (const p of PRONTI) { const b = document.createElement('button'); b.textContent = p.n; b.onclick = () => pronto(p); $('pronti').append(b); } for (const k of REG) $('s-' + k).oninput = cursore; $('viste').onclick = e => { const v = e.target.dataset.vista; if (v) { vista = v; camV = null; orb = { a: 0, b: 0, r: 1 }; [...$('viste').children].forEach(b => b.setAttribute('aria-pressed', b === e.target)); } }; $('lento').onclick = e => { tempoLento = tempoLento === 1 ? 0.25 : 1; e.target.setAttribute('aria-pressed', tempoLento !== 1); }; $('fulmina').onclick = () => folgore(true);
  $('nascondi').onclick = e => { const c = $('libero').classList.toggle('chiuso'); e.target.textContent = c ? 'Comandi' : 'Nascondi'; e.target.setAttribute('aria-expanded', !c); };
  FOTO.forEach((f, i) => { const b = document.createElement('button'); b.textContent = f.nome; b.onclick = () => fotografia(i); $('f-elenco').append(b); });
  const riga = $('f-riga'), metti = x => { x = clamp(x, 2, 98); $('foto').style.setProperty('--x', x + '%'); riga.setAttribute('aria-valuenow', Math.round(x)); }; riga.onpointerdown = e => { riga.setPointerCapture(e.pointerId); riga.onpointermove = m => metti(m.clientX / innerWidth * 100); }; riga.onpointerup = riga.onpointercancel = () => riga.onpointermove = null; riga.onkeydown = e => { const d = { ArrowLeft: -4, ArrowRight: 4 }[e.key]; if (d) { metti(+riga.getAttribute('aria-valuenow') + d); e.stopPropagation(); } };
  addEventListener('keydown', e => { if (e.target.matches('input,select')) return; if (/^Arrow|Space/.test(e.code) && (modo === 'gioco' || modo === 'libero') && !e.target.matches('button')) e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyC' && modo === 'gioco') cambia(); if (e.code === 'Escape') { if (modo === 'gioco') { if (!$('esito').hidden) return; inPausa ? chiudiP() : $('b-pausa').click(); } else vai('menu'); } if (/^(Key[WASD]|Arrow\w+|Space)$/.test(e.code)) tasti.add(e.code); });
  addEventListener('keyup', e => tasti.delete(e.code)); addEventListener('blur', () => { tasti.clear(); if (modo === 'gioco' && !inPausa) $('b-pausa').click(); });
  // Trascinamento della visuale, pizzico e rotella
  const dita = new Map(), cv = $('mare'); let pz = 0; cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); dita.set(e.pointerId, [e.clientX, e.clientY]); document.activeElement?.blur?.(); }; cv.onpointerup = cv.onpointercancel = e => { dita.delete(e.pointerId); pz = 0; };
  cv.onpointermove = e => { const p = dita.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; dita.set(e.pointerId, [e.clientX, e.clientY]); if (dita.size === 2) { const [a, b] = [...dita.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pz) zoom(pz / d); pz = d; return; } if (vista === 'drone' || vista === 'pelo') { drone.yaw -= dx * 0.0035; drone.pit = clamp(drone.pit + dy * 0.003, -1.45, 0.8); } else { orb.a += dx * 0.005 * (vista === 'ponte' ? -0.7 : 1); orb.b = clamp(orb.b + dy * 0.004, -0.6, 1.1); } };
  const zoom = f => { if (vista === 'drone') drone.h = clamp(drone.h * f, 1, 500); else orb.r = clamp(orb.r * f, 0.55, 3); }; cv.onwheel = e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); };
  const leva = (id, k) => { const el = $(id), i = el.firstElementChild, agg = e => { const r = el.getBoundingClientRect(); if (k === 't') { const v = clamp((e.clientX - r.left - r.width / 2) / (r.width / 2 - 30), -1, 1); leve.t = v; i.style.left = 50 + v * (50 - 2800 / r.width) + '%'; } else leve.g = clamp(-(e.clientY - r.top - r.height / 2) / (r.height / 2 - 30), -1, 1); }; el.onpointerdown = e => { el.setPointerCapture(e.pointerId); el.onpointermove = agg; agg(e); }; el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; if (k === 't') leve.t = null; else { if (Math.abs(barca.gas) < 0.12) barca.gas = 0; leve.g = null; } }; }; leva('leva-t', 't'); leva('leva-g', 'g');
  if (matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('tocco')) document.body.classList.add('tocco'); addEventListener('touchstart', () => document.body.classList.add('tocco'), { once: true, passive: true });
}
// Accesso per le verifiche automatiche
window.burrasca = { get s() { return { modo, t, tempo, integrita, salvati, vista, inPausa, scala: scena?.scala, media, barca, bersagli, mare, scena, cond }; }, aggiorna, rende, hud, inizia, vai, fotografia, applica, drone: d => Object.assign(drone, d), vista: v => { vista = v; camV = null; }, foto: FOTO, prova: f => { FOTO[0] = f; fotografia(0); } };
avvia();
