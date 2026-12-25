import { ciclo } from './motore/ciclo.js';
import { comandi } from './motore/comandi.js';
import { archivio } from './motore/salva.js';
import { Scena } from './scena.js';
import { SimGPU } from './sim-gpu.js';
import { SimCPUPagina } from './sim-cpu.js';
import { Audio_ } from './audio.js';
import { Fili } from './fili.js';
import { tasche } from './aria.js';
import { CIOTOLA, CY, BOLLE, RAGGIO_PERLINA, LIVELLI } from './materia.js';

const $ = s => document.querySelector(s), tela = $('canvas'), salvo = archivio('pastrocchio-1', { volume: 0.9, dettaglio: 'auto' });
// Pigmenti: quanto assorbono di rosso, verde e blu.
const PIGMENTI = { Rosa: [0.03, 0.72, 0.32], Giallo: [0.01, 0.16, 0.92], Turchese: [0.82, 0.14, 0.12], Viola: [0.48, 0.78, 0.08], Verde: [0.62, 0.06, 0.78], Blu: [0.95, 0.6, 0.05] };
const PERLINE = { Miste: [[1, 0.3, 0.5], [0.2, 0.68, 0.95], [1, 0.78, 0.2], [0.95, 0.95, 0.93]], Bianche: [[0.95, 0.95, 0.93]], Rosse: [[0.9, 0.12, 0.15], [1, 0.4, 0.4]], Mare: [[0.1, 0.4, 0.85], [0.15, 0.8, 0.8], [0.9, 0.97, 1]] };
const GESTI = ['impasta', 'tira', 'piega', 'colla', 'bianca', 'attivatore', 'perline', 'pigmento'];
const SUONI = [['Premere', 'raffica', 'premere'], ['Tirare', 'raffica', 'tirare'], ['Strappo', 'raffica', 'strappo'], ['Bolla piccola', 'bolla', 3], ['Bolla grande', 'bolla', 14], ['Scrocchio di perline', 'raffica', 'perline'], ['Aria strizzata', 'raffica', 'aria']];
const VOCI = { lucido: 'Slime trasparente', pasta: 'Slime bianco', perline: 'Perline' };

const audio = new Audio_(), fili = new Fili(), punti = new Map(), gocce = [];
let scena, sim, attrezzo = 'impasta', pigmento = 'Rosa', perle = 'Miste', giocando = false, stat = {}, bolle = [], avanzo = 0, turno = 0, attesaBolle = 0, simMs = [], detto = {}, bianco = 0, versato = 0, ultimaTasca = 0;
audio.volume = salvo.dati.volume;

// ---- messaggi e stato
let fineAvviso = 0;
function avvisa(t, s = 4) { const a = $('#avviso'); a.textContent = t; a.style.opacity = 1; fineAvviso = performance.now() + s * 1000; }
const unaVolta = (k, t) => { if (!detto[k]) { detto[k] = 1; avvisa(t, 5.5); } };
function descrivi() {
  const d = stat.dose || 0, c = sim.carica; if (!sim.n) return ['Ciotola vuota', 'Versa la colla'];
  if (d > 0.4 && c > 0.05) return c > 0.24 ? ['Si sbriciola', 'Troppe perline'] : ['Slime croccante', 'Premi e ascolta'];
  if (d < 0.18) return ['Liquido', 'Serve attivatore']; if (d < 0.6) return ['Appiccicoso', 'Ancora qualche goccia']; if (d < 1.35) return ['Slime', 'Elastico e lucido']; if (d < 1.9) return ['Duro', 'Attivatore abbondante']; return ['Gommoso', 'Troppo attivatore: si strappa'];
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
function pronto() {
  const P = sim.L.passo, l = [];
  for (let x = -0.08; x < 0.08; x += P) for (let z = -0.08; z < 0.08; z += P) for (let y = 0.0115; y < 0.047; y += P) if (Math.hypot(x, y - CY, z) < CIOTOLA.R - 0.0015) l.push({ x: x + (Math.random() - 0.5) * P * 0.5, y, z: z + (Math.random() - 0.5) * P * 0.5, chim: 1, col: [0, 0, 0, 0] });
  versato += sim.aggiungi(l);
}
function lascia(p) { // una goccia o una perlina ogni tanto, finché si tiene premuto
  const x = p.x + (Math.random() - 0.5) * 0.012, z = p.z + (Math.random() - 0.5) * 0.012, l = Math.hypot(x, z), k = l > 0.066 ? 0.066 / l : 1;
  if (attrezzo === 'perline') { for (let i = 0; i < 5; i++) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * 0.016; const n = sim.perlina(Math.max(-0.07, Math.min(0.07, x * k + Math.cos(a) * q)), 0.09 + Math.random() * 0.025, Math.max(-0.07, Math.min(0.07, z * k + Math.sin(a) * q)), RAGGIO_PERLINA * (sim.livello === 'cpu' ? 1.45 : 1)); if (n < 0) { unaVolta('perlinefinite', 'Le perline sono finite.'); return; } const c = PERLINE[perle]; scena.tinta(n, ...c[Math.random() * c.length | 0], 1); } audio.di('tic', x * 6, 0.8); return; }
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
  if (!giocando || punti.size > 3) return;
  const b = bollaSotto(px, py); if (b >= 0) { scoppia(b, 1); }
  const t = scena.tocco(px, py); if (!t) return;
  const p = { id, dito: primoLibero(), px, py, x0: t.x, z0: t.z, sy: t.y, slime: t.slime, d: t.d, t: 0, x: t.x, y: t.y + 0.012, z: t.z, vx: 0, vy: 0, vz: 0, vel: 0, modo: attrezzo, preso: false };
  dentro(p, 0.08); punti.set(id, p);
  if (['impasta', 'tira', 'piega'].includes(attrezzo) && [...punti.values()].filter(q => q.slime).length > 1) for (const q of punti.values()) if (q.modo === 'impasta') { q.modo = 'tira'; q.preso = false; q.px0 = undefined; }
}
function muovi(id, px, py) { const p = punti.get(id); if (p) { p.px = px; p.py = py; } }
function su(id) {
  const p = punti.get(id); if (!p) return; punti.delete(id);
  if (p.preso) { fili.lascia(p.id); if (p.modo === 'piega') { audio.di('raffica', 'premere', { forza: 0.8, durata: 1.2, pan: p.x * 6, colore: tono() }); } }
  else if (p.toccato) audio.di('raffica', 'tirare', { forza: 0.5 + 0.3 * collosita(), durata: 0.7, pan: p.x * 6, colore: tono() });
}
const collosita = () => { const d = stat.dose || 0; return d < 0.15 ? 0.7 : d < 0.7 ? 1 : d < 1.4 ? 0.55 : 0.2; };
const tono = () => bianco > versato * 0.5 ? 'pasta' : 'lucido';
function dita(dt) {
  const u = [];
  for (const p of punti.values()) {
    p.t += dt; let r = 0.0108, modo = 1, X, Y, Z;
    if (!['impasta', 'tira', 'piega'].includes(p.modo)) continue;
    if (p.modo === 'impasta') {
      const q = dentro(piano(p.px, p.py, p.sy)); X = q.x; Z = q.z;
      const fondo = CY - Math.sqrt(Math.max(1e-6, (CIOTOLA.R - r - 0.0015) ** 2 - X * X - Z * Z)); Y = Math.max(fondo, p.sy + 0.006 - 0.03 * (1 - Math.exp(-p.t * 4)));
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
  if (ultimaTasca > 0 && attesaBolle < 0) { attesaBolle = 0.13; const v = scena.vol; let tot = 0; for (const t of tasche(scena.dens, v.vx, v.vy, v.vz, 0x3400).sort((a, b) => b.r - a.r).slice(0, 5)) { gonfia(t); tot += t.r ** 3; } if (tot > 0.0045 ** 3) audio.di('raffica', 'aria', { forza: Math.min(1, 0.35 + tot / 0.008 ** 3), durata: Math.min(1.1, 0.45 + tot / 0.007 ** 3) }); }
  bolle.forEach((b, i) => {
    if (!b) return; b.eta += dt; const o = i * 8, c = scena.corpi; if (b.eta < 0.2 || !(c[o + 3] > 0)) return;
    const vicino = [...punti.values()].some(p => p.toccato && Math.hypot(p.x - c[o], p.y - c[o + 1], p.z - c[o + 2]) < 0.0085 + b.r * 0.7);
    if (vicino && Math.random() < dt * 14) scoppia(i, 1); else if (scena.densita(c[o], c[o + 1] + b.r + 0.004, c[o + 2]) < 0.12 && Math.random() < dt * ((stat.dose || 0) < 0.3 ? 4 : 0.35)) scoppia(i, 0.7);
  });
}

// ---- suoni dagli eventi della simulazione
let quieteStrappi = 0;
function suona(dt, r) {
  const s = r.stat, nP = sim.m - BOLLE, col = tono();
  for (const p of punti.values()) {
    const f = s.dita[p.dito] || 0, tocca = p.modo === 'impasta' ? f > 1.5 : p.preso, pan = p.x * 6;
    if (tocca && !p.toccato) { p.toccato = true; audio.di('raffica', 'premere', { forza: 0.55 + Math.min(0.6, p.vel), pan, colore: col }); if (nP > 60) audio.di('raffica', 'perline', { forza: Math.min(1, nP / 500), durata: 0.6, pan }); }
    if (!p.toccato) continue;
    const v = p.vel, q = p.modo === 'impasta' ? 1 : 0.75;
    audio.di('getto', 'd' + p.dito, { colore: p.modo === 'tira' ? 'pasta' : col, ritmo: v < 0.012 ? 0 : Math.min(260, 30 + v * 620) * q, forza: Math.min(0.42, 0.1 + v * 0.7) * (0.6 + 0.5 * collosita()), pan, pausa: 0.09 + 0.1 / (1 + v * 12), taglio: 0.5 + Math.min(0.5, v * 1.6), vita: 0.12 });
  }
  if (nP > 0 && s.urti > 0) { const m = Math.min(1, s.forzaUrti * 5); audio.di('getto', 'perline', { colore: bianco > versato * 0.5 ? 'perline' : 'secco', ritmo: Math.min(190, s.urti * 2.4 * (0.4 + m)), forza: 0.12 + 0.36 * m, pan: s.xUrti * 6, pausa: 0.05, vita: 0.1 }); }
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
  azzera(); $('#motore').textContent = `Pastrocchio 0.1.0 · simulazione: ${sim.nome}, dettaglio ${sim.livello}`;
}
function azzera() { sim.vuota(); fili.vuota(); scena.nFili = 0; bolle = []; gocce.length = 0; punti.clear(); bianco = versato = 0; stat = {}; ultimaTasca = 0; }
const unPasso = dt => new Promise(ok => { const d = dita(dt), vai = () => sim.passo(dt, d, r => { scena.carica(r); stat = r.stat; ok(); }) || setTimeout(vai, 1); vai(); });

let accumulo = 0;
function fotogramma(dt, ora, ms) {
  turno++; if (!sim || !scena.vol) return;
  accumulo = Math.min(accumulo + dt, { alto: 1 / 45, medio: 1 / 45, basso: 1 / 30, cpu: 1 / 24 }[sim.livello]);
  if (!inProva && accumulo >= 1 / 130) {
    const h = accumulo, volB = 4.18879 * (RAGGIO_PERLINA * (sim.livello === 'cpu' ? 1.45 : 1)) ** 3 * (sim.m - BOLLE), volS = sim.n * sim.L.passo ** 3;
    sim.carica = Math.min(0.45, sim.L.peso * volB / (volB + volS + 1e-7)); sim.colla = 0.15 + collosita(); sim.scambio = 0.004 + 0.04 * Math.min(1, (stat.moto || 0) / 3); sim.spinta = (stat.dose || 0) < 0.5 ? 0.004 + 0.2 * (stat.dose || 0) ** 2 : 0.4;
    const d = dita(h);
    if (sim.passo(h, d, r => { scena.carica(r); stat = r.stat; suona(r.dt, r); ariaChiusa(r.dt); })) { accumulo = 0; for (const p of punti.values()) p.mosso?.(); }
    if (giocando) for (const p of punti.values()) { if (p.modo === 'colla' || p.modo === 'bianca') { const q = dentro(piano(p.px, p.py, 0.03), 0.055); versa(h, q, p.modo === 'bianca'); } else if (['attivatore', 'perline', 'pigmento'].includes(p.modo)) { p.rit = (p.rit || 0) - h; if (p.rit <= 0) { p.rit = p.modo === 'pigmento' ? 0.16 : p.modo === 'perline' ? 0.045 : 0.13; lascia(dentro(piano(p.px, p.py, 0.035), 0.066)); } } }
    cadute(h);
  }
  scena.disegna(ora / 1000, ms);
  if (tasti.size || conTasti) tastiera(dt);
  if (ora > fineAvviso && fineAvviso) { $('#avviso').style.opacity = 0; fineAvviso = 0; setTimeout(() => { if (!fineAvviso) $('#avviso').textContent = ''; }, 400); }
  if (giocando && turno % 15 === 0) { const [a, b] = descrivi(), s = $('#stato'); if (s.dataset.t !== a) { s.dataset.t = a; s.children[0].textContent = a; s.children[1].textContent = b; if (a === 'Slime' && detto.partita === 'colla') unaVolta('fatto', 'Ecco lo slime. Ora tiralo piano.'); } }
}

// ---- comandi a schermo
function scegli(a) {
  attrezzo = a; document.querySelectorAll('#barra button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === a));
  const s = $('#scelte'), l = a === 'pigmento' ? PIGMENTI : a === 'perline' ? PERLINE : null; s.hidden = !l; s.replaceChildren();
  if (l) for (const [n, c] of Object.entries(l)) { const b = document.createElement('button'), p = document.createElement('span'); b.setAttribute('aria-label', n); b.title = n; b.setAttribute('aria-pressed', n === (a === 'pigmento' ? pigmento : perle)); const css = v => `rgb(${v.map(x => Math.round(255 * Math.min(1, x))).join(' ')})`; p.style.background = a === 'pigmento' ? css(c.map(x => Math.exp(-x * 2) ** 0.75)) : c.length > 1 ? `conic-gradient(${c.map((v, i) => `${css(v)} ${i / c.length * 100}% ${(i + 1) / c.length * 100}%`).join(',')})` : css(c[0]); b.append(p); b.onclick = () => { if (a === 'pigmento') pigmento = n; else perle = n; scegli(a); }; s.append(b); }
  if (['colla', 'bianca', 'attivatore', 'perline', 'pigmento'].includes(a)) unaVolta('versa', 'Tieni premuto sulla ciotola per versare.');
}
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
  if (k >= '1' && k <= '8') scegli(GESTI[k - 1]); else if (k === 'r') ricomincia(); else if (k === 's') apriSuoni(); else if (k === 'escape') finisciTasti();
});
addEventListener('keyup', e => tasti.delete(e.key)); addEventListener('blur', () => { tasti.clear(); for (const k of [...punti.keys()]) su(k); });
function ricomincia() { azzera(); detto = { versa: 1 }; detto.partita = 'colla'; scegli('colla'); avvisa('Ciotola nuova. Tieni premuto per versare la colla.'); }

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
  scena.camera(tela.clientWidth, tela.clientHeight); scegli('impasta');
  await prepara(salvo.dati.dettaglio);
  for (let i = 0; i < 14; i++) await unPasso(1 / 60);
  inProva = false; ciclo(fotogramma);
  $('#carico').textContent = 'Un laboratorio di slime. Impasta, tira, buca le bolle e ascolta.'; $('#pronto').hidden = $('#dacolla').hidden = false; $('#pronto').focus({ preventScroll: true });
}
function comincia(come) { audio.accendi(); $('#inizio').hidden = true; $('footer').hidden = $('#stato').hidden = false; giocando = true; detto.partita = come; if (come === 'colla') { azzera(); detto.versa = 1; scegli('colla'); avvisa('Tieni premuto sulla ciotola per versare la colla.', 6); } else avvisa('Premi e trascina. Con due dita tiri.', 6); }
$('#pronto').onclick = () => comincia('pronto'); $('#dacolla').onclick = () => comincia('colla');
comandi({ dove: 'header', nascondi: 'header,footer,#stato,#avviso,#mira', attivo: () => giocando });
// Per le prove automatiche.
window.pastrocchio = { get sim() { return sim; }, get scena() { return scena; }, get stat() { return stat; }, get simMs() { return simMs; }, get bolle() { return bolle.filter(Boolean).length; }, fili, audio, punti, gonfia, scoppia, scegli, LIVELLI };
avvia().catch(e => { console.error(e); $('#carico').textContent = 'Qualcosa non è partito: ' + e.message; });
