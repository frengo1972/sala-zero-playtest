// Ricettario: che cosa c'è in uno slime, come si chiama, come si disegna e dove si salva.
// Il nome nasce sempre dal contenuto: nessun testo scelto da chi gioca entra nel salvataggio.
// Il disegno si fa dai dati, non da una foto: scritte e immagini della telecamera non possono finirci.
import { archivio } from './motore/salva.js';
import { INGREDIENTI, calcola } from './ricetta.js';

export const VERSIONE = 1, MAX = 30, CHIAVE = 'pastrocchio-ricette-1';
const oggetto = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
const numero = (v, min, max, passo = 1) => typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v / passo) * passo)) : 0;
const conti = (o, noti, max) => { const r = {}; for (const k of Object.keys(noti)) { const n = Object.hasOwn(oggetto(o), k) ? numero(o[k], 0, max) : 0; if (n) r[k] = n; } return r; };
export const LIMITI = { mat: 6, colla: 300, gocce: 60, att: 60, perle: 300, brilli: 40, giochi: 4 };
export const vuota = () => ({ dosi: {}, colore: '', forza: 'Pieno', mat: [], colla: {}, gocce: {}, att: 0, perle: {}, brilli: {}, giochi: [] });
export const piena = r => !!(calcola(r.dosi).ml || r.mat.length || Object.keys(r.colla).length);
export function unisci(r, k, g, n = 1) { const m = r.mat.find(q => q[0] === k && q[1] === g); if (m) m[2] = Math.min(LIMITI.mat, m[2] + n); else if (r.mat.length < 8) r.mat.push([k, g, n]); }

// Tiene solo quello che il gioco conosce, dentro i limiti. Torna null se non resta uno slime.
export function pulisci(q, D) {
  if (!q || typeof q !== 'object') return null; const r = vuota();
  for (const [k, I] of Object.entries(INGREDIENTI)) { const v = Object.hasOwn(oggetto(q.dosi), k) ? numero(q.dosi[k], 0, I.max, I.passo) : 0; if (v) r.dosi[k] = v; }
  if (Object.hasOwn(D.PIGMENTI, q.colore)) r.colore = q.colore; if (Object.hasOwn(D.FORZE, q.forza)) r.forza = q.forza;
  if (Array.isArray(q.mat)) for (const m of q.mat.slice(0, 8)) if (Array.isArray(m) && Object.hasOwn(D.MATERIALI, m[0])) { const n = numero(m[2], 0, LIMITI.mat); if (n) unisci(r, m[0], numero(m[1], 0, D.MATERIALI[m[0]].c.length - 1), n); }
  r.colla = conti(q.colla, { Trasparente: 1, Bianca: 1 }, LIMITI.colla); r.gocce = conti(q.gocce, D.PIGMENTI, LIMITI.gocce); r.att = numero(q.att, 0, LIMITI.att); r.perle = conti(q.perle, D.PERLINE, LIMITI.perle); r.brilli = conti(q.brilli, D.BRILLI, LIMITI.brilli);
  if (Array.isArray(q.giochi)) r.giochi = q.giochi.filter(g => typeof g === 'string' && Object.hasOwn(D.GIOCHI, g)).slice(0, LIMITI.giochi);
  return piena(r) ? r : null;
}

// ---- nome: consistenza, colore e decorazione più abbondante. Il numero distingue le ricette uguali.
const DECORI = { 'Plastica mista': 'perline', 'Plastica mare': 'perline mare', Polistirolo: 'polistirolo', Perle: 'perle', Vetro: 'perline di vetro', Minuscole: 'perline minuscole', Tubetti: 'tubetti', 'Sfere grandi': 'sfere grandi', Argento: 'brillantini argento', Oro: 'brillantini oro', Arcobaleno: 'brillantini arcobaleno', 'Pagliuzze dorate': 'pagliuzze dorate', Stelline: 'stelline', 'Foglia d’oro': 'foglia d’oro' };
const FEMMINILI = ['Nuvola', 'Neve', 'Argilla', 'Colla'], primo = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0];
export function titolo(r) {
  const R = calcola(r.dosi), l = [...new Set([...r.mat].sort((a, b) => b[2] - a[2]).map(m => m[0]))]; let n;
  if (R.ml) n = R.C ? R.dose < 0.18 ? 'Liquido' : R.nome[0] : 'Miscuglio'; else n = l.shift() || (r.att ? 'Slime' : 'Colla');
  let c = r.colore || primo(r.gocce); if (c) c = c.toLowerCase(); if (c === 'giallo' && FEMMINILI.includes(n)) c = 'gialla';
  const altro = l.find(k => k !== n), dec = [...Object.entries(r.brilli).map(([k, v]) => [k, v * 12]), ...Object.entries(r.perle)].sort((a, b) => b[1] - a[1])[0]?.[0];
  return n + (c ? ' ' + c : '') + (altro ? ' e ' + altro.toLowerCase() : '') + (dec ? ' con ' + DECORI[dec] : r.giochi.length ? ' con ' + r.giochi[0].toLowerCase() : '');
}
export function nomi(l) { const visti = {}; return l.map(r => { const t = titolo(r); visti[t] = (visti[t] || 0) + 1; return visti[t] > 1 ? `${t} ${visti[t]}` : t; }); }

// ---- memoria. Si rilegge prima di ogni scrittura: un'altra scheda può avere salvato nel frattempo.
export function leggi(D) {
  const a = archivio(CHIAVE, { v: VERSIONE, l: [] }); let grezzo = null, rotto = false, negata = false;
  try { grezzo = localStorage.getItem(a.chiave); } catch { negata = true; }
  if (grezzo !== null) try { const t = JSON.parse(grezzo); rotto = !t || typeof t !== 'object' || !Array.isArray(t.l); } catch { rotto = true; }
  const futura = !rotto && a.dati.v > VERSIONE, prima = Array.isArray(a.dati.l) ? a.dati.l : [], l = prima.map(q => pulisci(q, D)).filter(Boolean).slice(0, MAX);
  return { l, negata, futura, guaste: rotto || l.length < prima.length, scrivi(nuova) {
    if (futura) return false; if (this.guaste) try { localStorage.setItem(a.chiave + '-guaste', grezzo); } catch { /* la copia è un di più */ }
    a.dati.v = VERSIONE; a.dati.l = nuova; return a.scrivi();
  } };
}
export const esporta = l => JSON.stringify({ gioco: 'pastrocchio', v: VERSIONE, l }, null, 1);
export function importa(testo, D) { let t; try { t = JSON.parse(testo); } catch { return null; } return t?.gioco === 'pastrocchio' && t.v <= VERSIONE && Array.isArray(t.l) ? t.l.slice(0, 200).map(q => pulisci(q, D)).filter(Boolean) : null; }

// ---- miniatura: una pozza di slime con i colori e le decorazioni della ricetta. Stessa ricetta, stesso disegno.
const css = (c, a = 1) => `rgba(${c.map(v => Math.round(255 * Math.min(1, Math.max(0, v)))).join(',')},${a})`, passa = c => c.map(x => Math.exp(-x * 1.6));
export function disegna(tela, r, D) {
  const c = tela.getContext('2d'), L = tela.width, u = L / 96; let s = 7; for (const o of JSON.stringify(r)) s = (s * 31 + o.charCodeAt(0)) >>> 0; const caso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const R = calcola(r.dosi), col = [], bianca = (r.dosi.bianca || 0) / Math.max(1, R.C);
  if (R.ml) { const p = r.colore ? D.PIGMENTI[r.colore].map(x => x * D.FORZE[r.forza]) : null; for (let i = 0; i < 3; i++) col.push(p ? passa(p) : bianca > 0.3 || !R.C ? [0.97, 0.95, 0.92] : [0.80, 0.90, 0.92]); }
  for (const [k, g, n] of r.mat) for (let i = 0; i < n; i++) for (const t of D.MATERIALI[k].c[g]) col.push(D.MATERIALI[k].p?.[3] ? [[0.25, 0.3, 0.75], [0.15, 0.65, 0.62], [0.55, 0.3, 0.75]][col.length % 3] : passa(D.TINTE[t]));
  for (const k in r.colla) col.push(k === 'Bianca' ? [0.97, 0.95, 0.92] : [0.80, 0.90, 0.92]); for (const [k, n] of Object.entries(r.gocce)) for (let i = 0; i < Math.min(6, 1 + n / 5); i++) col.push(passa(D.PIGMENTI[k]));
  c.clearRect(0, 0, L, L); c.fillStyle = '#a9c0c8'; c.fillRect(0, 0, L, L); c.fillStyle = '#efece6'; c.beginPath(); c.ellipse(48 * u, 53 * u, 45 * u, 38 * u, 0, 0, 7); c.fill();
  const lobi = 9, giro = [...Array(lobi)].map((_, i) => { const a = i / lobi * 6.283, q = 27 + caso() * 9; return [48 + Math.cos(a) * q, 51 + Math.sin(a) * q * 0.82]; }), medio = (a, b) => [(a[0] + b[0]) / 2 * u, (a[1] + b[1]) / 2 * u];
  const forma = () => { c.beginPath(); c.moveTo(...medio(giro[lobi - 1], giro[0])); for (let i = 0; i < lobi; i++) c.quadraticCurveTo(giro[i][0] * u, giro[i][1] * u, ...medio(giro[i], giro[(i + 1) % lobi])); c.closePath(); };
  c.save(); c.shadowColor = '#1e2c3666'; c.shadowBlur = 6 * u; c.shadowOffsetY = 3 * u; c.fillStyle = css(col[0]); forma(); c.fill(); c.restore(); c.save(); forma(); c.clip();
  for (let i = 0; i < 16; i++) { const x = (14 + caso() * 68) * u, y = (20 + caso() * 62) * u, q = (13 + caso() * 12) * u, t = col[caso() * col.length | 0], g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, css(t)); g.addColorStop(0.55, css(t, 0.8)); g.addColorStop(1, css(t, 0)); c.fillStyle = g; c.fillRect(0, 0, L, L); }
  const posto = () => { const a = caso() * 6.283, q = Math.sqrt(caso()) * 26; return [(48 + Math.cos(a) * q) * u, (51 + Math.sin(a) * q * 0.8) * u]; };
  const SCAGLIE = { Argento: ['#fff', '#aab6bf'], Oro: ['#ffe08a', '#c8881c'], Arcobaleno: ['#ff8ad0', '#7af0c0', '#7ab8ff', '#ffe27a'], 'Pagliuzze dorate': ['#e3a62c', '#fff0b8'], Stelline: ['#ffd86b', '#ff9ad0', '#8fd0ff'], 'Foglia d’oro': ['#e0ab3c', '#fff0b8'] };
  for (const [k, n] of Object.entries(r.brilli)) for (let i = 0; i < Math.min(60, 14 + n * 4) / (['Stelline', 'Foglia d’oro'].includes(k) ? 3 : 1); i++) { const [x, y] = posto(), S = SCAGLIE[k]; c.save(); c.translate(x, y); c.rotate(caso() * 6.283); c.fillStyle = S[caso() * S.length | 0]; if (k === 'Stelline') { c.beginPath(); for (let e = 0; e < 10; e++) { const a = e * 0.6283, q = (e % 2 ? 1.6 : 3.6) * u; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); } else if (k === 'Pagliuzze dorate') c.fillRect(-3 * u, -0.45 * u, 6 * u, 0.9 * u); else if (k === 'Foglia d’oro') c.fillRect(-2.6 * u, -2 * u, 5.2 * u, 4 * u); else c.fillRect(-0.8 * u, -0.8 * u, 1.6 * u, 1.6 * u); c.restore(); }
  for (const [k, n] of Object.entries(r.perle)) { const P = D.PERLINE[k], q = Math.max(1.5, P.r * 800) * u; for (let i = 0; i < Math.min(k === 'Sfere grandi' ? 9 : 70, 5 + n / 2); i++) { const [x, y] = posto(), t = P.c[caso() * P.c.length | 0]; c.fillStyle = css(t.map(v => v * 0.6)); c.beginPath(); c.arc(x, y + q * 0.15, q, 0, 7); c.fill(); c.fillStyle = css(t); c.beginPath(); c.arc(x, y, q * 0.9, 0, 7); c.fill(); c.fillStyle = '#ffffffcc'; c.beginPath(); c.arc(x - q * 0.3, y - q * 0.35, q * 0.24, 0, 7); c.fill(); } }
  const opaco = r.mat.some(m => ['Argilla', 'Neve', 'Burroso', 'Nuvola'].includes(m[0])) || R.argilla > 0.25 || R.neve > 0.25, g = c.createLinearGradient(0, 14 * u, 0, 88 * u); g.addColorStop(0, '#ffffff30'); g.addColorStop(0.5, '#ffffff00'); g.addColorStop(1, '#10203038'); c.fillStyle = g; c.fillRect(0, 0, L, L);
  if (!opaco) { c.strokeStyle = '#ffffffb8'; c.lineCap = 'round'; c.lineWidth = 3.2 * u; c.beginPath(); c.ellipse(46 * u, 49 * u, 24 * u, 18 * u, 0, 3.5, 4.5); c.stroke(); c.lineWidth = 2.4 * u; c.beginPath(); c.ellipse(46 * u, 49 * u, 24 * u, 18 * u, 0, 4.75, 4.9); c.stroke(); }
  c.restore();
}
