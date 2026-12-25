import { ciclo } from './motore/ciclo.js';
import { comandi } from './motore/comandi.js';
import { archivio } from './motore/salva.js';
import { Scena } from './scena.js';
import { SimGPU } from './sim-gpu.js';
import { SimCPUPagina } from './sim-cpu.js';
import { Audio_ } from './audio.js';
import { Fili } from './fili.js';
import { tasche } from './aria.js';
import { CIOTOLA, CY, PIANO, PALA, BOLLE, LIVELLI, FISICA } from './materia.js';

const $ = s => document.querySelector(s), tela = $('canvas'), salvo = archivio('pastrocchio-1', { volume: 0.9, dettaglio: 'auto' });
// Pigmenti: quanto assorbono di rosso, verde e blu.
const PIGMENTI = { Rosa: [0.03, 0.72, 0.32], Giallo: [0.01, 0.16, 0.92], Turchese: [0.82, 0.14, 0.12], Viola: [0.48, 0.78, 0.08], Verde: [0.62, 0.06, 0.78], Blu: [0.95, 0.6, 0.05] };
// Assorbimenti usati solo dai materiali: metalli, creme, crete.
const TINTE = { ...PIGMENTI, Notte: [0.95, 0.62, 0.22], Petrolio: [0.98, 0.4, 0.42], Prugna: [0.6, 0.9, 0.3], Oro: [0, 0.25, 0.95], Rame: [0.02, 0.5, 1], Argento: [0.10, 0.08, 0.06], Panna: [0, 0.04, 0.16], Pesca: [0, 0.24, 0.34], Lilla: [0.2, 0.32, 0.03], Menta: [0.34, 0.03, 0.2], Cielo: [0.34, 0.12, 0.01], Confetto: [0, 0.28, 0.14], Bianco: [0, 0, 0], Rosso: [0.02, 0.92, 0.8], Arancio: [0, 0.5, 0.92] };
// Materiali: fisica (vedi FISICA), aspetto (metallo, cangiante, ruvidezza, grana; velluto, passo della grana), bianco, colori, colore del suono.
const MATERIALI = {
  Lucido: { f: FISICA, a: [0, 0, 0.012, 0], b: [0, 1, 0, 0], w: 0.22, c: [['Rosa', 'Turchese', 'Giallo'], ['Viola', 'Rosa', 'Turchese'], ['Blu', 'Verde', 'Giallo'], ['Turchese', 'Viola', 'Rosa']], t: 'Elastico e lucido' },
  Cangiante: { f: [0.8, 1.4, 1.5, 1, 1e6, 1], a: [1, 1, 0.02, 0], b: [0, 1, 0, 0], w: 1, c: [['Notte', 'Petrolio', 'Prugna'], ['Petrolio', 'Verde', 'Notte']], v: 'cangio', g: 'cangiante', t: 'Cambia colore con la luce' },
  Oro: { f: [0.35, 0.35, 2, 1, 1e6, 0.6], a: [1, 0, 0.03, 0], b: [0, 1, 0, 0], w: 1, c: [['Oro', 'Oro', 'Rame'], ['Oro', 'Oro', 'Oro']], v: 'oro', g: 'oro', t: 'Quasi liquido, cola' },
  Burroso: { f: [1.9, 14, 1, 0.9, 0.05, 1.2], a: [0, 0, 0.22, 0.10], b: [0.55, 420, 0, 0], w: 1, c: [['Pesca', 'Panna', 'Confetto'], ['Menta', 'Panna', 'Cielo'], ['Lilla', 'Confetto', 'Panna']], v: 'burro', g: 'burroso', t: 'Si spalma e resta fermo' },
  Nuvola: { f: [0.9, 3, 0.4, 0.75, 0.3, 1], a: [0, 0, 0.35, 0.45], b: [1, 520, 0, 0], w: 1, c: [['Bianco', 'Confetto', 'Cielo'], ['Bianco', 'Lilla', 'Menta']], v: 'nube', g: 'nuvola', t: 'Soffice, si apre in fibre' },
  Neve: { f: [1.5, 20, 0.3, 0.1, 0.03, 1.4], a: [0, 0, 0.4, 0.95], b: [0.8, 900, 0, 0], w: 1, c: [['Bianco', 'Bianco', 'Bianco'], ['Bianco', 'Cielo', 'Bianco']], v: 'neve', g: 'neve', t: 'Si sgretola' },
  Argilla: { f: [3.2, 25, 0.8, 0.9, 0.05, 1.4], a: [0, 0, 0.3, 0.14], b: [0.4, 700, 0, 0], w: 1, c: [['Rosso', 'Giallo', 'Blu'], ['Arancio', 'Viola', 'Verde']], v: 'creta', g: 'argilla', t: 'Tiene ogni impronta' },
  Argento: { f: [1.7, 6, 0.7, 0.9, 0.08, 1.2], a: [1, 0, 0.12, 0.09], b: [0, 700, 0, 0], w: 1, c: [['Argento', 'Argento', 'Argento'], ['Argento', 'Argento', 'Lilla']], v: 'latta', g: 'argento', t: 'Pasta di metallo con glitter', brilli: 1 }
};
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
const GESTI = ['premi', 'impasta', 'spalma', 'tira', 'piega', 'colla', 'attivatore', 'perline', 'brilli', 'pigmento'], A_MANO = ['premi', 'impasta', 'spalma', 'tira', 'piega'], VERSATI = ['attivatore', 'perline', 'pigmento', 'brilli'];
const SUONI = [['Premere', 'raffica', 'premere'], ['Tirare', 'raffica', 'tirare'], ['Strappo', 'raffica', 'strappo'], ['Bolla piccola', 'bolla', 3], ['Bolla grande', 'bolla', 14], ['Scrocchio di perline', 'raffica', 'perline'], ['Aria strizzata', 'raffica', 'aria'], ['Spalmare', 'raffica', 'spalmare'], ['Impastare a mano', 'raffica', 'impastare'], ['Palmo che si posa', 'raffica', 'palmo'], ['Polistirolo', 'raffica', 'polistirolo'], ['Brillantini', 'raffica', 'brillantini'], ...['Cangiante', 'Oro', 'Burroso', 'Nuvola', 'Neve', 'Argilla', 'Argento'].map(n => [n, 'raffica', n.toLowerCase()])];
const VOCI = { lucido: 'Slime trasparente', pasta: 'Slime bianco', perline: 'Perline' };

const audio = new Audio_(), fili = new Fili(), punti = new Map(), gocce = [];
let scena, sim, attrezzo = 'premi', pigmento = 'Rosa', perle = 'Plastica mista', brillo = 'Oro', colla = 'Trasparente', piatto = false, materiale = 'Lucido', volPerle = 0, nBrilli = 0, giocando = false, stat = {}, bolle = [], avanzo = 0, turno = 0, attesaBolle = 0, simMs = [], detto = {}, bianco = 0, versato = 0, ultimaTasca = 0;
audio.volume = salvo.dati.volume;

// ---- messaggi e stato
let fineAvviso = 0;
function avvisa(t, s = 4) { const a = $('#avviso'); a.textContent = t; a.style.opacity = 1; fineAvviso = performance.now() + s * 1000; }
const unaVolta = (k, t) => { if (!detto[k]) { detto[k] = 1; avvisa(t, 5.5); } };
function descrivi() {
  if (stat.dose === undefined && sim.n) return [materiale === 'Lucido' ? 'Slime' : materiale, MATERIALI[materiale].t];
  const d = stat.dose || 0, c = sim.carica; if (!sim.n) return ['Ciotola vuota', 'Versa la colla'];
  if (d > 0.4 && c > 0.05) return c > 0.24 ? ['Si sbriciola', 'Troppe perline'] : ['Slime croccante', 'Premi e ascolta'];
  if (d < 0.18) return ['Liquido', 'Serve attivatore']; if (d < 0.6) return ['Appiccicoso', 'Ancora qualche goccia']; if (d < 1.35) return [materiale === 'Lucido' ? 'Slime' : materiale, MATERIALI[materiale].t]; if (d < 1.9) return ['Duro', 'Attivatore abbondante']; return ['Gommoso', 'Troppo attivatore: si strappa'];
}

// ---- ingredienti
const suSlime = (x, z, da = 0.14) => { for (let y = da; y > 0.009; y -= 0.0015) if (scena.densita(x, y, z) > scena.iso) return y; return 0.009; };
function versa(dt, p, colBianco) {
  const L = sim.L, v = 0.55, R = 0.0068, flusso = Math.PI * R * R * v, y0 = Math.min(0.128, Math.max(0.075, suSlime(p.x, p.z) + 0.05));
  avanzo += flusso * dt / L.passo ** 3; const n = Math.floor(avanzo); avanzo -= n; const l = [];
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * R; l.push({ x: p.x + Math.cos(a) * q, y: y0 + Math.random() * v * dt * 1.12, z: p.z + Math.sin(a) * q, vy: -v, chim: 0, col: [0, 0, 0, colBianco ? 1 : 0] }); }
  const k = sim.aggiungi(l); if (colBianco) bianco += k; versato += k;
  if (k < n) unaVolta('piena', 'La ciotola è piena.');
  if ((turno & 7) === 0 && k) audio.di('goccia', p.x * 6);
}
// Slime pronto: colori vivi a spirale, a strisce o a spicchi. Si cambia combinazione a ogni giro.
const giri = {}; let motivo = 0;
function pronto() {
  const M = MATERIALI[materiale], g = giri[materiale] = (giri[materiale] ?? -1) + 1, colori = M.c[g % M.c.length].map(n => TINTE[n]), come = motivo++ % 3, base = g * 0.7;
  const spicchio = (x, z) => { const a = Math.atan2(z, x) / 6.2832 + 4 + base, q = come === 0 ? (a + 1.43 * Math.hypot(x, z) / 0.066) * 3 : come === 1 ? (x * 0.8 + z * 0.6 + 0.2) / 0.0145 : a * 6; return [...colori[Math.floor(q) % 3], M.w]; };
  const P = sim.L.passo, l = [], dove = piatto ? (x, y, z) => (x * x + z * z) / 0.0022 + ((y - 0.011) / 0.036) ** 2 < 1 : (x, y, z) => Math.hypot(x, y - CY, z) < CIOTOLA.R - 0.0015;
  for (let x = -0.08; x < 0.08; x += P) for (let z = -0.08; z < 0.08; z += P) for (let y = 0.0115; y < 0.047; y += P) if (dove(x, y, z)) l.push({ x: x + (Math.random() - 0.5) * P * 0.5, y, z: z + (Math.random() - 0.5) * P * 0.5, chim: 1, col: spicchio(x, z) });
  versato += sim.aggiungi(l); if (M.w > 0.5) bianco = versato;
  if (M.brilli) { for (const [x, z] of [[-0.03, 0], [0.03, 0], [0, 0.03], [0, -0.03], [0, 0]]) sim.brillantini(x, 0.028, z, 0.06, 1, 0.16); nBrilli = 60; }
}
function lascia(p) { // una goccia o una perlina ogni tanto, finché si tiene premuto
  const x = p.x + (Math.random() - 0.5) * 0.012, z = p.z + (Math.random() - 0.5) * 0.012, l = Math.hypot(x, z), k = l > 0.066 ? 0.066 / l : 1;
  if (attrezzo === 'perline') {
    const q = PERLINE[perle], r = q.r * (sim.livello === 'cpu' ? 1.45 : 1), lim = piatto ? 0.055 : 0.07;
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * 6.283, s = Math.sqrt(Math.random()) * 0.016, n = sim.perlina(Math.max(-lim, Math.min(lim, x * k + Math.cos(a) * s)), 0.09 + Math.random() * 0.025, Math.max(-lim, Math.min(lim, z * k + Math.sin(a) * s)), r);
      if (n < 0) { unaVolta('perlinefinite', 'Le perline sono finite.'); return; }
      const c = q.c[Math.random() * q.c.length | 0]; volPerle += 4.18879 * r ** 3; suonoPerle[q.s] = (suonoPerle[q.s] || 0) + 1; scena.tinta(n, ...c, q.m); if (q.r > 0.005) break; // le sfere grandi cadono una alla volta
    }
    audio.di('tic', x * 6, q.m === 0.8 ? 0.25 : q.m === 0.4 ? 1.1 : 0.8); return;
  }
  if (attrezzo === 'brilli') { const y = suSlime(x * k, z * k), [tipo] = BRILLI[brillo]; if (y > 0.0095) { sim.brillantini(x * k, y, z * k, 0.018, tipo, Math.min(1, QUOTA[tipo] * (sim.L.passo / 0.0023) ** 3)); nBrilli += tipo > 4 ? 14 : 40; } audio.di('getto', 'semina', { colore: 'brilli', ritmo: 60, forza: 0.09, pan: x * 6, vita: 0.12 }); return; }
  gocce.push({ x: x * k, z: z * k, y: 0.125, v: 0.4, tipo: attrezzo, col: PIGMENTI[pigmento] });
}
function cadute(dt) {
  for (let i = gocce.length - 1; i >= 0; i--) {
    const g = gocce[i]; g.v += 9.81 * dt; g.y -= g.v * dt; const s = suSlime(g.x, g.z, Math.max(0.02, g.y));
    if (g.y > s + 0.002) continue;
    gocce.splice(i, 1); audio.di('goccia', g.x * 6);
    if (g.tipo === 'attivatore') sim.goccia(g.x, s - 0.003, g.z, 0.016, 3, [0, 0, 0, 0], 0); else sim.goccia(g.x, s - 0.002, g.z, 0.0145, 0, [...g.col, 0], 1.6);
  }
  const g = gocce[0]; scena.goccia = g ? [g.x, g.y, g.z, 0.0034] : [0, 0, 0, 0]; scena.gocciaT = g?.tipo === 'pigmento' ? [...g.col.map(c => Math.exp(-c * 3)), 1] : [0.95, 0.98, 1, 1];
}

// ---- gesti. Ogni puntatore ha un dito con posizione vera nella ciotola.
const piano = (px, py, y) => { const { o, d } = scena.raggio(px, py), t = (y - o[1]) / d[1]; return { x: o[0] + d[0] * t, z: o[2] + d[2] * t }; };
const dentro = (p, m = 0.074) => { const l = Math.hypot(p.x, p.z); if (l > m) { p.x *= m / l; p.z *= m / l; } return p; };
const primoLibero = () => { for (let i = 0; i < 4; i++) if (![...punti.values()].some(p => p.dito === i)) return i; return -1; };
function giu(id, px, py) {
  if (!giocando || punti.size > 3 || punti.size && ['impasta', 'spalma'].includes(attrezzo)) return;
  const b = bollaSotto(px, py); if (b >= 0) { scoppia(b, 1); }
  const t = scena.tocco(px, py); if (!t) return;
  const p = { id, dito: primoLibero(), px, py, x0: t.x, z0: t.z, sy: t.y, slime: t.slime, d: t.d, t: 0, x: t.x, y: t.y + 0.012, z: t.z, vx: 0, vy: 0, vz: 0, vel: 0, modo: attrezzo, preso: false };
  dentro(p, 0.08); punti.set(id, p);
  if (['premi', 'tira', 'piega'].includes(attrezzo) && [...punti.values()].filter(q => q.slime).length > 1) for (const q of punti.values()) if (q.modo === 'premi') { q.modo = 'tira'; q.preso = false; q.px0 = undefined; }
}
function muovi(id, px, py) { const p = punti.get(id); if (p) { p.px = px; p.py = py; } }
function su(id) {
  const p = punti.get(id); if (!p) return; punti.delete(id);
  if (p.preso) { fili.lascia(p.id); if (p.modo === 'piega') { audio.di('raffica', 'premere', { forza: 0.8, durata: 1.2, pan: p.x * 6, colore: tono() }); } }
  else if (p.toccato) audio.di('raffica', MATERIALI[materiale].g || (p.modo === 'impasta' ? 'impastare' : 'tirare'), { forza: 0.5 + 0.3 * collosita(), durata: 0.7, pan: p.x * 6, colore: tono() });
}
const collosita = () => { const d = stat.dose || 0; return d < 0.15 ? 0.7 : d < 0.7 ? 1 : d < 1.4 ? 0.55 : 0.2; };
const tono = () => MATERIALI[materiale].v || (bianco > versato * 0.5 ? 'pasta' : 'lucido');
const fondo = (x, z, r) => piatto ? PIANO.y + r + 0.001 : CY - Math.sqrt(Math.max(1e-6, (CIOTOLA.R - r - 0.0015) ** 2 - x * x - z * z));
const verso = (p, X, Y, Z, dt, max) => { let vx = (X - p.x) / dt, vy = (Y - p.y) / dt, vz = (Z - p.z) / dt; const l = Math.hypot(vx, vy, vz), k = l > max ? max / l : 1, a = 1 - Math.exp(-dt * 30); p.vx += (vx * k - p.vx) * a; p.vy += (vy * k - p.vy) * a; p.vz += (vz * k - p.vz) * a; };
// Mano intera: tre dita e un pollice si chiudono sulla massa, la strizzano, si alzano e ruotano di un poco.
function mano(p, dt, u) {
  const q = dentro(piano(p.px, p.py, p.sy), piatto ? 0.055 : 0.042); p.x += (q.x - p.x) * Math.min(1, dt * 9); p.z += (q.z - p.z) * Math.min(1, dt * 9); p.fase = (p.fase ?? 0) + dt * 0.95; p.vel = 0;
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
function dita(dt) {
  const u = [];
  for (const p of punti.values()) {
    p.t += dt; let r = 0.0108, modo = 1, X, Y, Z;
    if (!A_MANO.includes(p.modo)) continue;
    if (p.modo === 'impasta') { mano(p, dt, u); continue; } if (p.modo === 'spalma') { spatola(p, dt, u); continue; }
    if (p.modo === 'premi') {
      const q = dentro(piano(p.px, p.py, p.sy)); X = q.x; Z = q.z;
      Y = Math.max(fondo(X, Z, r), p.sy + 0.006 - 0.03 * (1 - Math.exp(-p.t * 4)));
    } else if (!p.slime) continue;
    else {
      if (!p.preso) { p.preso = true; p.nuovo = true; p.px0 = p.px; p.py0 = p.py; p.x = p.x0; p.z = p.z0; p.y = p.gy = Math.max(0.016, p.sy - 0.006); p.r = p.modo === 'piega' ? 0.022 : 0.0135; const c = { x: p.x, y: p.y, z: p.z }; scena.campiona = c; if (p.modo === 'tira') fili.nasci(p.id, { x: p.x, y: p.sy, z: p.z }, p.r); }
      r = p.r; modo = p.nuovo ? 3 : 2;
      if (p.modo === 'piega') { // segue il piano della massa e passa sopra ad arco
        const q = dentro(piano(p.px, p.py, p.gy), 0.066), corsa = Math.hypot(q.x - p.x0, q.z - p.z0); X = q.x; Z = q.z; Y = p.gy + 0.034 * Math.sin(Math.min(1, corsa / 0.085) * Math.PI) + 0.008 * Math.min(1, corsa / 0.02);
      } else { // piano parallelo allo schermo: in su è in alto
        const c = scena.cam, h = tela.clientHeight, dist = Math.hypot(p.x0 - c.o[0], p.gy - c.o[1], p.z0 - c.o[2]), s = 2 * c.campo[1] * dist / h; const q = dentro({ x: p.x0 + (p.px - p.px0) * s, z: p.z0 }, 0.07); X = q.x; Z = q.z; Y = p.gy + (p.py0 - p.py) * s * 1.25;
      }
      Y = Math.min(0.126, Math.max(0.014, Y));
    }
    const max = p.modo === 'piega' ? 0.45 : 0.9; let vx = (X - p.x) / dt, vy = (Y - p.y) / dt, vz = (Z - p.z) / dt; const l = Math.hypot(vx, vy, vz), k = l > max ? max / l : 1;
    // Un po' di inerzia: il dito non scatta da un fotogramma all'altro.
    const a = 1 - Math.exp(-dt * 38); p.vx += (vx * k - p.vx) * a; p.vy += (vy * k - p.vy) * a; p.vz += (vz * k - p.vz) * a; p.vel = Math.hypot(p.vx, p.vy, p.vz);
    u[p.dito] = { x: p.x, y: p.y, z: p.z, r, vx: p.vx, vy: p.vy, vz: p.vz, modo };
    p.mosso = () => { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.nuovo = false; };
  }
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
  const s = r.stat, nP = sim.m - BOLLE, col = tono();
  for (const p of punti.values()) {
    const f = p.modo === 'impasta' ? s.dita.reduce((a, b) => a + b, 0) : s.dita[p.dito] || 0, tocca = ['tira', 'piega'].includes(p.modo) ? p.preso : f > 1.5, pan = p.x * 6;
    if (tocca && !p.toccato) { p.toccato = true; if (p.modo === 'impasta' || p.modo === 'spalma') audio.di('raffica', 'palmo', { forza: 0.8, pan }); else audio.di('raffica', 'premere', { forza: 0.55 + Math.min(0.6, p.vel), pan, colore: col }); if (nP > 60) audio.di('raffica', suonoPerle.schiuma > nP / 2 ? 'polistirolo' : 'perline', { forza: Math.min(1, nP / 500), durata: 0.6, pan }); }
    if (!p.toccato) continue;
    const v = p.vel, q = p.modo === 'premi' ? 1 : 0.75;
    if (nBrilli && v > 0.02) audio.di('getto', 'b' + p.dito, { colore: 'brilli', ritmo: Math.min(150, nBrilli * 0.12 * Math.min(1, v * 5)), forza: Math.min(0.2, 0.05 + v * 0.35), pan, pausa: 0.05, vita: 0.12 });
    if (p.modo === 'spalma') { audio.di('getto', 'd' + p.dito, { colore: Math.random() < 0.5 && MATERIALI[materiale].v || 'spalmo', ritmo: f < 1 || v < 0.012 ? 0 : Math.min(420, 60 + v * 1500), forza: Math.min(0.36, 0.08 + v * 0.9), pan, pausa: 0.03, taglio: 0.4 + Math.min(0.6, v * 2.5), vita: 0.12 }); continue; }
    if (p.modo === 'impasta') { // una presa: il palmo si posa, le dita stringono, la massa si stacca
      const t = p.apre ? 2 : p.stretta > 0.3 ? 1 : 0; if (t !== p.tempo && f > 0.5) { if (t === 1) audio.di('raffica', MATERIALI[materiale].g || 'impastare', { forza: 0.75 + 0.35 * Math.random(), durata: 0.8 + 0.7 * Math.random(), pan }); else if (t === 2) audio.di('raffica', 'tirare', { forza: 0.4 + 0.6 * collosita(), pan, colore: MATERIALI[materiale].v || (Math.random() < 0.5 ? 'pasta' : 'impasto') }); else audio.di('raffica', 'palmo', { forza: 0.5 + 0.4 * Math.random(), pan }); } p.tempo = t;
      audio.di('getto', 'd0', { colore: MATERIALI[materiale].v || 'impasto', ritmo: f < 0.5 ? 0 : 40 + 160 * p.stretta, forza: 0.1 + 0.14 * p.stretta, pan, pausa: 0.14, vita: 0.12 }); continue;
    }
    audio.di('getto', 'd' + p.dito, { colore: p.modo === 'tira' && !MATERIALI[materiale].v ? 'pasta' : col, ritmo: v < 0.012 ? 0 : Math.min(260, 30 + v * 620) * q, forza: Math.min(0.42, 0.1 + v * 0.7) * (0.6 + 0.5 * collosita()), pan, pausa: 0.09 + 0.1 / (1 + v * 12), taglio: 0.5 + Math.min(0.5, v * 1.6), vita: 0.12 });
  }
  if (nP > 0 && s.urti > 0) { const m = Math.min(1, s.forzaUrti * 5); audio.di('getto', 'perline', { colore: Object.entries(suonoPerle).sort((a, b) => b[1] - a[1])[0]?.[0] || 'perline', ritmo: Math.min(190, s.urti * 2.4 * (0.4 + m)), forza: 0.12 + 0.36 * m, pan: s.xUrti * 6, pausa: 0.05, vita: 0.1 }); }
  quieteStrappi -= dt; if (s.strappi > 25 * (sim.n / 46000) && quieteStrappi < 0) { quieteStrappi = 0.11; audio.di('raffica', 'strappo', { forza: Math.min(1, 0.25 + s.strappi / 900), pan: s.xStrappo * 6 }); }
  const capi = new Map(); for (const p of punti.values()) if (p.preso && p.modo === 'tira') capi.set(p.id, { x: p.x, y: p.y, z: p.z, r: p.r });
  const suolo = (x, z, y) => { let j = y - 0.004, aria = false; for (; j > 0.009; j -= 0.0014) { const pieno = scena.densita(x, j, z) > scena.iso; if (!pieno) aria = true; else if (aria) return j; } return aria ? 0.01 : y - 0.012; };
  for (const f of fili.passo(dt, capi, suolo, s.dose || 0, sim.carica)) audio.di('raffica', 'strappo', { forza: 0.3 + 0.7 * f.forza, durata: f.principale ? 1 : 0.5, pan: f.x * 6 });
  scena.nFili = fili.dati(scena.A, scena.B);
}

// ---- simulazione
async function nuovaSim(come) {
  sim?.distruggi(); sim = null;
  if (come !== 'cpu') { try { sim = await SimGPU.crea(come === 'auto' ? (matchMedia('(pointer:coarse)').matches ? 'medio' : 'alto') : come); } catch (e) { console.warn('WebGPU non utilizzabile: ' + e.message); } }
  sim ||= new SimCPUPagina(); sim.alPerso = () => { avvisa('La scheda grafica si è fermata. Riparto.'); nuovaSim('cpu').then(pronto); };
  sim.piatto = scena.piatto = piatto; azzera(); $('#motore').textContent = `Pastrocchio 0.2.1 · simulazione: ${sim.nome}, dettaglio ${sim.livello}`;
}
function azzera() { const M = MATERIALI[materiale]; sim.fisica = M.f; scena.mat = M.a; scena.mat2 = M.b; sim.vuota(); fili.vuota(); scena.nFili = 0; bolle = []; gocce.length = 0; punti.clear(); bianco = versato = volPerle = nBrilli = 0; suonoPerle = {}; stat = {}; ultimaTasca = 0; }
const unPasso = dt => new Promise(ok => { const d = dita(dt), vai = () => sim.passo(dt, d, r => { scena.carica(r); stat = r.stat; ok(); }) || setTimeout(vai, 1); vai(); });

let accumulo = 0;
function fotogramma(dt, ora, ms) {
  turno++; if (!sim || !scena.vol) return;
  accumulo = Math.min(accumulo + dt, { alto: 1 / 45, medio: 1 / 45, basso: 1 / 30, cpu: 1 / 24 }[sim.livello]);
  if (!inProva && accumulo >= 1 / 130) {
    const h = accumulo, volB = volPerle, volS = sim.n * sim.L.passo ** 3;
    sim.carica = Math.min(0.45, sim.L.peso * volB / (volB + volS + 1e-7)); sim.colla = 0.15 + collosita(); sim.scambio = 0.004 + 0.04 * Math.min(1, (stat.moto || 0) / 3); sim.spinta = (stat.dose || 0) < 0.5 ? 0.004 + 0.2 * (stat.dose || 0) ** 2 : 0.4;
    const d = dita(h);
    if (sim.passo(h, d, r => { scena.carica(r); stat = r.stat; suona(r.dt, r); ariaChiusa(r.dt); })) { accumulo = 0; for (const p of punti.values()) p.mosso?.(); }
    if (giocando) for (const p of punti.values()) { if (p.modo === 'colla') { const q = dentro(piano(p.px, p.py, 0.03), 0.055); versa(h, q, colla === 'Bianca'); } else if (VERSATI.includes(p.modo)) { p.rit = (p.rit || 0) - h; if (p.rit <= 0) { p.rit = p.modo === 'pigmento' ? 0.16 : p.modo === 'perline' ? (PERLINE[perle].r > 0.005 ? 0.3 : 0.045) : 0.13; lascia(dentro(piano(p.px, p.py, 0.035), 0.066)); } } }
    cadute(h);
  }
  const pala = [...punti.values()].some(p => p.modo === 'spalma'); scena.palaOn += ((pala ? 1 : 0) - scena.palaOn) * Math.min(1, dt * 14); if (scena.palaOn < 0.01) scena.palaOn = 0;
  scena.disegna(ora / 1000, ms);
  if (tasti.size || conTasti) tastiera(dt);
  if (ora > fineAvviso && fineAvviso) { $('#avviso').style.opacity = 0; fineAvviso = 0; setTimeout(() => { if (!fineAvviso) $('#avviso').textContent = ''; }, 400); }
  if (giocando && turno % 15 === 0) { const [a, b] = descrivi(), s = $('#stato'); if (s.dataset.t !== a) { s.dataset.t = a; s.children[0].textContent = a; s.children[1].textContent = b; if (a === 'Slime' && detto.partita === 'colla') unaVolta('fatto', 'Ecco lo slime. Ora tiralo piano.'); } }
}

// ---- comandi a schermo
const SCHEDE = { mani: A_MANO, ricetta: ['colla', 'attivatore', 'pigmento'] };
const css = v => `rgb(${v.map(x => Math.round(255 * Math.min(1, x))).join(' ')})`, giro = c => c.length > 1 ? `conic-gradient(${c.map((v, i) => `${css(v)} ${i / c.length * 100}% ${(i + 1) / c.length * 100}%`).join(',')})` : css(c[0]), dipinto = c => css(c.map(x => Math.exp(-x * 2) ** 0.75));
let scheda = 'mani';
// Una riga di scelte: [nome, sfondo, misura, è quella attiva, che cosa fa].
function scelte(l) {
  const s = $('#scelte'), prima = s.scrollLeft; s.hidden = !l; s.replaceChildren(); const attiva = l?.find(q => q[3])?.[0] || ''; $('#nome-scelta').textContent = attiva; $('#nome-scelta').hidden = !attiva;
  for (const [n, sfondo, misura, si, fai] of l || []) { const b = document.createElement('button'), p = document.createElement('span'); b.setAttribute('aria-label', n); b.title = n; b.setAttribute('aria-pressed', !!si); p.style.background = sfondo; if (misura) p.style.width = p.style.height = misura + 'px'; b.append(p); b.onclick = fai; s.append(b); }
  s.scrollLeft = prima; const q = s.querySelector('[aria-pressed=true]'); if (q && (q.offsetLeft < s.scrollLeft || q.offsetLeft + q.offsetWidth > s.scrollLeft + s.clientWidth)) s.scrollLeft = q.offsetLeft - s.clientWidth / 2;
}
function apriScheda(n) {
  scheda = n; document.querySelectorAll('#schede button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === n));
  const l = SCHEDE[n]; $('#barra').hidden = !l; document.querySelectorAll('#barra button').forEach(b => { b.hidden = !l?.includes(b.dataset.a); });
  if (n === 'materiali') scelte(Object.entries(MATERIALI).map(([k, m]) => [k, m.a[1] ? 'conic-gradient(#2b3f9c,#1f8f8a,#7a3fae,#2f7fd0,#2b3f9c)' : m.a[0] ? BRILLI[k][1] : giro(m.c[0].map(t => TINTE[t].map(x => Math.exp(-x * 1.6)))), 0, k === materiale, () => nuovoMateriale(k)]));
  else if (n === 'decorazioni') scelte([...Object.entries(PERLINE).map(([k, p]) => [k, giro(p.c), Math.min(30, Math.round(p.r * 8000 + 6)), attrezzo === 'perline' && k === perle, () => { perle = k; scegli('perline'); }]), ...Object.entries(BRILLI).map(([k, b]) => [k, b[1], 0, attrezzo === 'brilli' && k === brillo, () => { brillo = k; scegli('brilli'); }])]);
  else if (attrezzo === 'pigmento') scelte(Object.entries(PIGMENTI).map(([k, c]) => [k, dipinto(c), 0, k === pigmento, () => { pigmento = k; scegli('pigmento'); }]));
  else if (attrezzo === 'colla') scelte(Object.entries(COLLE).map(([k, c]) => [k, c, 0, k === colla, () => { colla = k; scegli('colla'); }]));
  else scelte(null);
}
function nuovoMateriale(k) { materiale = k; azzera(); pronto(); if (!A_MANO.includes(attrezzo)) segna('premi'); apriScheda('materiali'); avvisa(MATERIALI[k].t + '.', 3); }
let ultimaMano = 'premi';
function segna(a) { attrezzo = a; if (A_MANO.includes(a)) ultimaMano = a; document.querySelectorAll('#barra button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === a)); }
function scegli(a) {
  segna(a); apriScheda(a === 'perline' || a === 'brilli' ? 'decorazioni' : SCHEDE.ricetta.includes(a) ? 'ricetta' : 'mani');
  if (a === 'colla' || VERSATI.includes(a)) unaVolta('versa', 'Tieni premuto per versare.');
}
document.querySelectorAll('#schede button').forEach(b => { b.onclick = () => { const n = b.dataset.s; if (SCHEDE[n] && !SCHEDE[n].includes(attrezzo)) scegli(n === 'mani' ? ultimaMano : 'colla'); else if (n === 'decorazioni' && !['perline', 'brilli'].includes(attrezzo)) scegli('perline'); else apriScheda(n); }; });
document.querySelectorAll('#barra button').forEach(b => { b.onclick = () => scegli(b.dataset.a); });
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
  if (k >= '0' && k <= '9') scegli(GESTI[(+k + 9) % 10]); else if (k === 'b') cambiaBase(); else if (k === 'm') apriScheda('materiali'); else if (k === 'd') scegli('perline'); else if (k === 'r') ricomincia(); else if (k === 's') apriSuoni(); else if (k === 'escape') finisciTasti();
});
addEventListener('keyup', e => tasti.delete(e.key)); addEventListener('blur', () => { tasti.clear(); for (const k of [...punti.keys()]) su(k); });
function ricomincia() { azzera(); detto = { versa: 1 }; detto.partita = 'colla'; scegli('colla'); avvisa('Ciotola nuova. Tieni premuto per versare la colla.'); }

// ---- ciotola o piano di lavoro
function scriviBase() { $('#b-base').textContent = piatto ? 'Ciotola' : 'Piano'; $('#b-base').setAttribute('aria-label', piatto ? 'Passa alla ciotola' : 'Passa al piano di lavoro'); }
function base(p) { piatto = p; sim.piatto = scena.piatto = p; scriviBase(); azzera(); }
function cambiaBase() { if (!giocando) return; base(!piatto); pronto(); scegli(piatto ? 'spalma' : 'premi'); avvisa(piatto ? 'Trascina la spatola per spalmare.' : 'Slime nuovo nella ciotola.'); }
$('#b-base').onclick = cambiaBase;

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
  scena.camera(tela.clientWidth, tela.clientHeight); scegli('premi');
  await prepara(salvo.dati.dettaglio);
  for (let i = 0; i < 14; i++) await unPasso(1 / 60);
  inProva = false; ciclo(fotogramma);
  $('#carico').textContent = 'Un laboratorio di slime. Impasta, tira, buca le bolle e ascolta.'; $('#pronto').hidden = $('#alpiano').hidden = $('#dacolla').hidden = false; $('#pronto').focus({ preventScroll: true });
}
function comincia(come) { audio.accendi(); $('#inizio').hidden = true; $('footer').hidden = $('#stato').hidden = $('#b-base').hidden = false; giocando = true; scriviBase(); detto.partita = come; if (come === 'colla') { azzera(); detto.versa = 1; scegli('colla'); avvisa('Tieni premuto sulla ciotola per versare la colla.', 6); } else if (come === 'piano') { scegli('spalma'); avvisa('Trascina la spatola per spalmare.', 6); } else avvisa('Premi e trascina. Con due dita tiri.', 6); }
$('#pronto').onclick = () => comincia('pronto'); $('#alpiano').onclick = () => { base(true); pronto(); comincia('piano'); }; $('#dacolla').onclick = () => comincia('colla');
$('#schede').hidden = false;
comandi({ dove: 'header', nascondi: 'header,footer,#stato,#avviso,#mira', attivo: () => giocando });
// Per le prove automatiche.
window.pastrocchio = { get sim() { return sim; }, get scena() { return scena; }, get stat() { return stat; }, get simMs() { return simMs; }, get bolle() { return bolle.filter(Boolean).length; }, fili, audio, punti, gonfia, scoppia, scegli, apriScheda, nuovoMateriale, MATERIALI, LIVELLI };
avvia().catch(e => { console.error(e); $('#carico').textContent = 'Qualcosa non è partito: ' + e.message; });
