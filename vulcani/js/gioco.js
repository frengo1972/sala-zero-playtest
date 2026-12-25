import { creaGL, seContestoPerso } from './motore/gl.js';
import { Qualita } from './motore/qualita.js';
import { ciclo } from './motore/ciclo.js';
import { archivio } from './motore/salva.js';
import { comandi } from './motore/comandi.js';
import { SITI, TIPI } from './siti.js';
import { Rilievo } from './rilievo.js';
import { Nube } from './nube.js';
import { Lava } from './lava.js';
import { Scena, rumore3D, vista } from './scena.js';
import { Bombe } from './bombe.js';
import { Audio_ } from './audio.js';
import { SFIDE } from './sfide.js';

const $ = s => document.getElementById(s), { sin, cos, min, max, hypot, atan2, exp, PI, abs, random } = Math;
const lim = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, liscio = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const tela = document.querySelector('canvas'), arch = archivio('vulcani-v3', { sfide: {}, dettaglio: 'auto' }), chiede = new URLSearchParams(location.search);
const ctx = creaGL(tela);
if (!ctx || !ctx.gl.getExtension('EXT_color_buffer_float')) { $('attesa').innerHTML = '<span>Questo dispositivo non ha la grafica necessaria (WebGL 2 in virgola mobile). <a href="foto.html" style="color:#ffb27a">Apri i panorami fotografici</a></span>'; throw new Error('WebGL2'); }
const gl = ctx.gl, piccolo = matchMedia('(pointer:coarse)').matches || min(screen.width, screen.height) < 700;
const LIVELLI = { alta: { maglia: 80, passi: 84, nube: 0.6, alberi: 150, case_: 150, lava: 768, bombe: 7000, px: 1.5, giriLava: 2 }, media: { maglia: 64, passi: 60, nube: 0.5, alberi: 110, case_: 110, lava: 768, bombe: 5000, px: 1.3, giriLava: 2 }, bassa: { maglia: 48, passi: 40, nube: 0.42, alberi: 70, case_: 70, lava: 512, bombe: 2600, px: 1.15, giriLava: 1 } };
const scegliLivello = () => { const d = chiede.get('dettaglio') || arch.dati.dettaglio; if (LIVELLI[d]) return d; const r = sessionStorage.getItem('vulcani-livello'); return LIVELLI[r] ? r : piccolo ? 'bassa' : /RTX|Radeon RX|Apple M|Arc/i.test(nomeScheda()) ? 'alta' : 'media'; };
function nomeScheda() { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; }

let liv, D, rum, ril, nube, lava, scena, bombe, quali, pronto = false, serie = 0;
const suono = new Audio_();
let sito, tipo, chiave, bocca, bocca2 = null, t = 0, T = 0, pausa = false, ritmo = 1, resto = 0, frazione = 0, fuoco = 0, scoppio = 0, prossimo = 0, manuale = false, forza = 0, sfida = null, raggioK = 1, attrezzo = '';
let sole = {}, soleVecchio = null, fulmine = null, scossa = 0, passi = 0, tLava = 0, velo = 0;
const val = id => +$(id).value;

function costruisci() {
  liv = scegliLivello(); D = LIVELLI[liv];
  rum = rumore3D(gl); ril = new Rilievo(gl); nube = new Nube(gl, liv, rum); scena = new Scena(ctx, D); bombe = new Bombe(D.bombe); lava = new Lava(gl, D.lava, 7680 / D.lava);
  quali = new Qualita(gl, { min: 0.45, max: 1, inizio: piccolo ? 0.75 : 0.9 });
}

// ---------- sole, luna, esposizione
function calcolaSole() {
  const h = val('ora'), f = 40.8 * PI / 180;
  const dir = (ora, dec) => { const H = (ora - 13) * PI / 12, d = dec * PI / 180, e = -cos(d) * sin(H), n = cos(f) * sin(d) - sin(f) * cos(d) * cos(H), y = sin(f) * sin(d) + cos(f) * cos(d) * cos(H); return [e, y, -n]; };
  const s = dir(h, 17), l = dir(h - 9.5, -6), notte = liscio(0.0, -0.2, s[1]), el = max(s[1], -0.03), aria = 1 / (el + 0.15 * (el * 57.3 + 3.9) ** -1.253);
  const tr = [5.8, 13.5, 33.1].map((b, i) => 3.1 * exp(-(b * 8e-3 * 1.05 + 0.0085 + [0.004, 0.011, 0.0005][i]) * aria) * liscio(-0.035, 0.05, s[1])), k = liscio(-0.16, 0.42, s[1]), cre = exp(-(((s[1] + 0.02) / 0.1) ** 2));
  const luna = max(0, l[1]) ** 0.5 * notte, diNotte = tr[0] < 0.004;
  sole = { vero: s, lunaD: l, notte, dir: diNotte ? l : s, luce: diNotte ? [0.017 * luna, 0.021 * luna, 0.031 * luna] : tr, lunaK: 0.0022 * luna,
    amb: [0.33 * k + 0.07 * cre + 0.0011, 0.42 * k + 0.06 * cre + 0.0016, 0.58 * k + 0.085 * cre + 0.0028], esp: 0.6 * exp(mix(0, 3.05, notte) + 0.75 * liscio(0.35, 0.0, s[1]) * (1 - notte)), fuoco: exp(mix(1.25, -2.0, liscio(0.22, -0.2, s[1]))) };
}
// ---------- eruzione
function azzera() {
  t = 0; T = 0; resto = 0; fuoco = 0; prossimo = 2.5; bocca2 = null; bocca[1] = ril.fondo; raggioK = 1; fulmine = null; velo = 0; tLava = 0;
  nube.prepara(bocca, tipo, (x, z) => ril.altezza(x, z)); bombe.azzera();
  const c = sfida?.campo || [bocca[0] + sito.colata[0], bocca[2] + sito.colata[1]], r = max(500, tipo.vb ** 2 / 9.81 * 1.25);
  lava.prepara(c[0], c[1], (x, z) => ril.altezza(x, z), [bocca[0], bocca[2], r * 2]);
  if (sfida?.bocche) lava.bocche = sfida.bocche.map(b => [...b]);
  else if (tipo.lava) {
    // la lava esce dal punto più basso dell'orlo, verso il lato della colata
    const R = sito.raggio * 1.75, a0 = atan2(sito.colata[1], sito.colata[0]); let m = 1e9, a = a0;
    for (let i = -12; i <= 12; i++) { const b = a0 + i * 0.1, h = ril.altezza(bocca[0] + cos(b) * R, bocca[2] + sin(b) * R) + abs(i) * 1.2; if (h < m) { m = h; a = b; } }
    for (const [d, q] of tipo.lava > 1 ? [[0, 1], [0.7, 0.55]] : [[0, 1]]) lava.bocche.push([bocca[0] + cos(a + d) * R, bocca[2] + sin(a + d) * R, 24, 0.018 * tipo.lava * q]);
  }
  scena.nuova = true; scena.ombPronta = false; pausa = false; $('pausa').textContent = 'Ⅱ';
}
function scoppia(k = 1) {
  scoppio = k; fuoco = min(2.2, fuoco + 1.3 * k); scossa = k;
  if (tipo.vb) bombe.lancia((chiave === 'b' ? 170 : 260) * k | 0, [bocca[0], bocca[1] + 8, bocca[2]], tipo.vb * Math.sqrt(val('energia') / 100) * mix(0.9, 1.12, random()), chiave === 'b' ? 0.42 : 0.62, sito.raggio * 0.16);
  suono.colpo(k, hypot(cam.o[0] - bocca[0], cam.o[1] - bocca[1], cam.o[2] - bocca[2]));
}
function lampo() {
  const h = nube.quota; if (h < 500) return;
  const R = tipo.L * 0.09, y = bocca[1] + sito.raggio + h * (0.05 + random() * 0.35), a = random() * 6.28, A = [bocca[0] + cos(a) * R * random() + val('vento') * 8, y, bocca[2] + sin(a) * R * random()], B = [A[0] + (random() - 0.5) * R * 2.2, y + (random() - 0.35) * h * 0.22, A[2] + (random() - 0.5) * R * 2.2], seg = [];
  const ramo = (p, q, n, w, i) => { if (!n) { seg.push(...p, w, ...q, i); return; } const l = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * 0.24, m = p.map((v, k) => (v + q[k]) / 2 + (random() - 0.5) * l); ramo(p, m, n - 1, w, i); ramo(m, q, n - 1, w, i); if (random() < 0.3 && n > 1) ramo(m, m.map((v, k) => v + (q[k] - p[k]) * 0.35 + (random() - 0.5) * l * 2.4), n - 1, w * 0.6, i * 0.4); };
  ramo(A, B, 6, tipo.L / 5200, 1); fulmine = { d: new Float32Array(seg), t: 0, p: A.map((v, i) => (v + B[i]) / 2), ritmo: 24 + random() * 30, dura: 0.22 + random() * 0.3 };
  suono.colpo(0.45, hypot(cam.o[0] - A[0], cam.o[1] - A[1], cam.o[2] - A[2]), 1.8);
}
function avanza(dt) {
  T += dt; t += dt; const e = Math.sqrt(val('energia') / 100), colpi = tipo.colpi, avvio = liscio(0.5, 5, t);
  // i tipi esplosivi pulsano, gli altri sono sostenuti
  forza = tipo.nome === 'Fumarole' ? 0.75 + 0.25 * sin(t * 0.7) : colpi ? (chiave === 'b' ? 0.28 : 0.5) * avvio : avvio * (0.86 + 0.1 * sin(t * 0.9) + 0.07 * sin(t * 2.3));
  // le eruzioni sostenute allargano la bocca: dopo un po' la colonna non regge più, crolla, si spegne e ricomincia
  if ('ps'.includes(chiave) && !sfida) { const f = t % 300; raggioK = 1 + 0.0095 * lim(f - 95, 0, 130); forza *= f > 235 ? liscio(262, 236, f) : f < 5 ? liscio(0, 5, f) : 1; }
  if (sfida?.spenta) forza = 0.12;
  scoppio = max(0, scoppio - dt * 2.4);
  if (manuale || (t > prossimo && (colpi || prossimo < 3) && tipo.vb && !sfida?.spenta)) { scoppia(manuale ? 1.25 : chiave === 'b' ? 0.7 + random() * 0.5 : 0.9); manuale = false; prossimo = colpi ? t + colpi * (0.55 + random() * 0.9) : 1e9; }
  if (forza > 0.2 && tipo.bombe && !sfida?.spenta) { const n = tipo.bombe * forza * e * dt * (D.bombe / 7000) * (0.7 + 0.5 * sin(t * 1.7) ** 2); bombe.lancia(Math.floor(n + random()), [bocca[0], bocca[1] + 6, bocca[2]], tipo.vb * e * (0.86 + 0.14 * sin(t * 1.1)), chiave === 'f' ? 0.2 : 0.34, sito.raggio * 0.14); }
  if (lava.bocche.length) for (const b of lava.bocche) if (b[4] && random() < dt * 60) bombe.lancia(1 + random() * 2 | 0, [b[0], ril.altezza(b[0], b[1]), b[1]], 34 * e, 0.3, 6);
  bombe.passo(dt, val('vento'), ril, lava.nuove); lava.scalda(dt);
  fuoco *= exp(-dt * 1.5);
  if (sole && 'psm'.includes(chiave) && !fulmine && random() < dt * 0.42 * lim(nube.quota / 2500)) lampo();
  if (fulmine) { fulmine.t += dt; if (fulmine.t > fulmine.dura) fulmine = null; }
  const q = D.giriLava, dl = dt * 40; if (lava.bocche.length) { for (let i = 0; i < q; i++) lava.passo(dl / q, val('mu') + (sfida?.mu || 0), T); tLava += dl; } else if (lava.tratti.length) lava.passo(0.01, 3, T);
}
// Magma rimasto nel getto dopo i primi metri: con poco gas, poca spinta o bocca larga entra meno aria e la miscela resta pesante.
const miscela = () => min(0.93, tipo.q * ('psm'.includes(chiave) ? (100 / val('gas')) ** 0.95 * (100 / val('energia')) ** 0.5 * raggioK ** 1.35 : 1));
function passoNube(dt) {
  const q = miscela(), w = tipo.v * Math.sqrt(val('energia') / 100) * (tipo.q ? min(1, tipo.q / q) ** 0.5 : 1), secondo = bocca2 && [bocca2[0], bocca2[1], bocca2[2]];
  nube.passo(dt, { uGas: lim(tipo.gas * val('gas') / 100, 0.01, 0.95), uStrat: tipo.strat, uVento: val('vento'), uRaggio: tipo.R * raggioK, uGetto: w, uFini: tipo.q ? min(1, tipo.q / q) ** 1.25 : 1, uQ: q, uVap: tipo.vapore, uForza: max(forza, scoppio * 0.9), uScoppio: scoppio > 0.45 ? w * 0.55 * scoppio * dt * 6 : 0, uBocca: [bocca[0], bocca[1] + sito.raggio * 0.25, bocca[2]], uBocca2: secondo || [0, -1000, 0], uSole: sole.dir, uK: 2400 / tipo.L });
}
function fase() {
  if (sfida?.fase) return sfida.fase; if (chiave === 'v') return 'Fumarole'; if (t < 2.5) return 'Degassamento'; if (nube.sotto > 0.012 && 'psm'.includes(chiave)) return 'Collasso e correnti piroclastiche';
  if (scoppio > 0.1) return 'Esplosione'; if (chiave === 'l') return 'Colata'; if (chiave === 'f') return 'Fontana di lava'; if (chiave === 'b') return 'Attività stromboliana'; return nube.quota > tipo.H * 0.62 ? 'Ombrello in quota' : 'Colonna in salita';
}

// ---------- camera
const cam = { o: [0, 0, 0], yaw: 0, alza: 0.2, dist: 3000, meta: 3000, p: [0, 0, 0], giro: false, modo: 'Panorama', yawM: 0 };
const VISTE = ['Regia', 'Panorama', 'Cratere', 'Colata', 'Bomba', 'Dall’alto'];
function inquadra(k = $('cam').value) {
  cam.modo = k; cam.giro = false; cam.segue = false; bombe.scelta = -1; const b = bocca, r = sito.raggio; cam.p = [b[0], b[1], b[2]]; cam.yaw = sito.sguardo; cam.alza = 0.1; cam.meta = tipo.vista;
  if (k === 'Panorama' || k === 'Regia') { cam.p[1] += tipo.vista * (chiave === 'l' ? 0 : 0.11); cam.giro = true; if (tipo.H > 5000 && chiave !== 'f') { cam.segue = true; cam.meta *= 0.36; } }
  else if (k === 'Cratere') { cam.alza = 0.42; cam.meta = r * 4.2 + 150; cam.p[1] += r * 0.5; }
  else if (k === 'Colata') { cam.alza = 0.5; cam.meta = 900; }
  else if (k === 'Bomba') { cam.alza = 0.1; cam.meta = 16; }
  else if (k === 'Dall’alto') { cam.alza = 1.5; cam.meta = 7000; }
  else if (sfida?.vista && k === 'Sfida') Object.assign(cam, structuredClone(sfida.vista));
  else { const l = sito.luoghi[k]; if (l) { const y = max(0, ril.altezza(l[0], l[1])) + l[2]; cam.p = [b[0], b[1] + min(tipo.H * 0.13, hypot(l[0] - b[0], l[1] - b[2]) * 0.12), b[2]]; const dx = l[0] - cam.p[0], dy = y - cam.p[1], dz = l[1] - cam.p[2]; cam.meta = hypot(dx, dy, dz); cam.alza = Math.asin(dy / cam.meta); cam.yaw = atan2(dx, dz); } }
  cam.dist = cam.meta; cam.regia = 0; if (scena) scena.nuova = true;
}
function regia(dt) {
  if (cam.modo !== 'Regia') return; cam.regia -= dt; if (cam.regia > 0) return;
  const S = ['Panorama', ...Object.keys(sito.luoghi), 'Cratere', ...(tipo.bombe > 400 ? ['Bomba'] : []), ...(tipo.lava ? ['Colata'] : [])]; cam.n = ((cam.n ?? -1) + 1) % S.length; const k = S[cam.n]; inquadra(k); cam.modo2 = k; cam.modo = 'Regia'; cam.regia = 13; cam.giro = true;
}
function muovi(dt) {
  regia(dt); const modo = cam.modo === 'Regia' ? cam.modo2 : cam.modo;
  if (cam.giro) cam.yaw += dt * (cam.modo === 'Regia' && sito.luoghi[modo] ? 0.004 : 0.022);
  // la ripresa si allontana mentre la colonna cresce
  if (cam.segue) { cam.meta = lim(nube.quota * 1.75 + tipo.vista * 0.22, tipo.vista * 0.36, tipo.vista); cam.p[1] = bocca[1] + cam.dist * (0.1 + 0.135 * lim(nube.quota / 6000)); }
  let masso = null;
  if (modo === 'Bomba') { let i = bombe.scelta; if (i < 0 || i >= bombe.n) i = bombe.scegli(); if (i >= 0) { cam.p = [bombe.x[i], bombe.y[i], bombe.z[i]]; const s = max(1.6, bombe.d[i] * 1.2); masso = { uMasso: [...cam.p, s], uGiroM: [bombe.t[i] * 1.9, bombe.t[i] * 1.1, i], uCaldo: bombe.calore(i) }; } }
  if (modo === 'Colata' && lava.fronte) { const f = lava.fronte, k = 1 - exp(-dt * 0.8); cam.p[0] += (f[0] - cam.p[0]) * k; cam.p[2] += (f[1] - cam.p[2]) * k; cam.p[1] = ril.altezza(cam.p[0], cam.p[2]) + 20; }
  cam.dist = mix(cam.dist, cam.meta, 1 - exp(-dt * (cam.segue ? 0.35 : 7)));
  const o = [cam.p[0] + sin(cam.yaw) * cos(cam.alza) * cam.dist, cam.p[1] + sin(cam.alza) * cam.dist, cam.p[2] + cos(cam.yaw) * cos(cam.alza) * cam.dist], g = max(0, ril.altezza(o[0], o[2]));
  o[1] = max(o[1], g + 7, modo === 'Bomba' ? 0 : g + min(40, cam.dist * 0.05)); scossa *= exp(-dt * 2.2); const v = scossa * lim(1500 / cam.dist) * cam.dist * 0.0022; o[1] += (random() - 0.5) * v; o[0] += (random() - 0.5) * v;
  cam.mosso = hypot(o[0] - cam.o[0], o[1] - cam.o[1], o[2] - cam.o[2]) / max(20, cam.dist); cam.o = o; cam.suolo = g; return masso;
}
function matrice() { const a = innerWidth / innerHeight, fov = (a < 1 ? 62 : 46) * PI / 180, m = vista(cam.o, cam.p, fov, a, max(0.6, min(40, cam.dist * 0.01)), 1.3e5); return Object.assign(m, { occhio: cam.o, suolo: cam.suolo }); }
function zoom(k) { cam.segue = false; cam.meta = lim(cam.meta * k, 14, 42000); }
function sposta(dx, dy) { cam.segue = false; if (cam.modo !== 'Panorama') cam.modo = 'Libera'; bombe.scelta = -1; const k = cam.dist * 0.0013, c = cos(cam.yaw), s = sin(cam.yaw); cam.p[0] = lim(cam.p[0] - (c * dx + s * dy) * k, -40000, 40000); cam.p[2] = lim(cam.p[2] + (s * dx - c * dy) * k, -40000, 40000); cam.p[1] = max(0, ril.altezza(cam.p[0], cam.p[2])) + min(200, cam.dist * 0.1); }
// Punto del terreno sotto il dito
function tocca(x, y) {
  const m = matrice(), u = x / innerWidth * 2 - 1, v = 1 - y / innerHeight * 2, q = [0, 1, 2, 3].map(i => m.inv[i] * u + m.inv[4 + i] * v + m.inv[8 + i] + m.inv[12 + i]), d = [0, 1, 2].map(i => q[i] / q[3] - cam.o[i]), l = hypot(...d);
  let a = 0; for (let k = 0; k < 900; k++) { const p = cam.o.map((c, i) => c + d[i] / l * a), h = p[1] - max(0, ril.altezza(p[0], p[2])); if (h < 1.5) return [p[0], p[2]]; a += max(2, h * 0.5); if (a > 40000) return null; } return null;
}
// ---------- attrezzi
let traccia = null, punta = [0, 0, 0];
function usaAttrezzo(x, y, inizio) {
  const p = tocca(x, y); if (!p) return; const [cx, cz, L] = lava.campo;
  if (max(abs(p[0] - cx), abs(p[1] - cz)) > L / 2 - 80) { if (inizio) avvisa('Fuori dall’area della colata: avvicinati al vulcano'); return; }
  if (ril.altezza(...p) < 2) return;
  if (attrezzo === 'bocca' && inizio) { if (lava.bocche.length >= 8) lava.bocche.splice(lava.bocche.findIndex(b => b[4]), 1); lava.bocche.push([p[0], p[1], 24, 0.03, 1]); bocca2 = [p[0], ril.altezza(...p), p[1]]; scossa = 0.8; suono.colpo(0.7, cam.dist); bombe.lancia(90, [p[0], bocca2[1] + 3, p[1]], 48, 0.4, 8); $('bocca').click(); avvisa('Nuova bocca aperta: la lava scende da qui'); }
  if (attrezzo === 'argine') { if (!inizio && traccia) { const l = hypot(p[0] - traccia[0], p[1] - traccia[1]); if (l < 9) return; if (sfida?.metri != null) { if (sfida.metri < l) { avvisa('Terra finita'); return; } sfida.metri -= l; } lava.tratti.push([...traccia, ...p]); } traccia = p; }
}
let tAvviso = 0; function avvisa(s, dura = 4.5) { $('avviso').textContent = s; $('avviso').style.opacity = 1; tAvviso = dura; }

// ---------- caricamento
async function carica(tieni) {
  const q = ++serie; pronto = false; $('attesa').hidden = false; $('attesa').firstChild.textContent = 'Carico il rilievo del ' + SITI[$('sito').selectedIndex].nome + '…';
  try {
    const s = SITI[$('sito').selectedIndex]; await ril.carica(s); if (q !== serie) return; sito = s; bocca = [s.bocca[0], ril.fondo, s.bocca[1]];
    $('tipo').replaceChildren(...[...s.tipi].map(k => new Option(TIPI[k].nome, k))); if (sfida) $('tipo').value = sfida.tipo;
    if (!tieni) $('ora').value = sfida?.ora ?? s.ora; cambia(true); $('attesa').hidden = true; pronto = true;
  } catch (e) { console.error(e); $('attesa').innerHTML = '<span>Il rilievo non si è caricato. <a href="./" style="color:#ffb27a">Riprova</a></span>'; }
}
function cambia(nuovo) {
  chiave = $('tipo').value; tipo = TIPI[chiave]; ritmo = sfida ? 1 : { p: 3, s: 3, m: 2, f: 1, b: 1, l: 1, v: 1 }[chiave]; $('tempo').textContent = ritmo + '×'; $('erutta').disabled = chiave === 'v'; etichette(); azzera();
  const c = $('cam').value, viste = [...(sfida ? ['Sfida'] : []), ...VISTE.filter(k => k !== 'Colata' || tipo.lava).filter(k => k !== 'Bomba' || tipo.vb), ...Object.keys(sito.luoghi)]; $('cam').replaceChildren(...viste.map(k => new Option(k, k))); $('cam').value = !nuovo && viste.includes(c) ? c : sfida ? 'Sfida' : 'Panorama'; inquadra();
}
// ---------- sfide
function avviaSfida(s) { sfida = { ...structuredClone({ ...s, passo: undefined, esito: undefined }), passo: s.passo, t: 0 }; for (const k of ['energia', 'gas']) $(k).value = 100; $('mu').value = 3.2; $('vento').value = 7; $('sito').selectedIndex = s.sito; $('obiettivo').hidden = false; $('elenco').close(); carica().then(() => avvisa(s.avvio, 9)); }
function finisci(vinta, testo) { if (!sfida) return; pausa = true; if (vinta) { arch.dati.sfide[sfida.id] = max(arch.dati.sfide[sfida.id] || 0, sfida.punti || 1); arch.scrivi(); } const d = $('esito'); d.children[0].textContent = vinta ? 'Sfida vinta' : 'Sfida persa'; d.children[1].textContent = testo; d.showModal(); }
const libera = () => { sfida = null; $('obiettivo').hidden = true; };
function elenco() { $('lista').replaceChildren(...SFIDE.map(s => { const b = document.createElement('button'); b.className = 'sfida'; b.innerHTML = `${arch.dati.sfide[s.id] ? '<em>Vinta</em>' : ''}${s.nome}<span>${s.testo}</span>`; b.onclick = () => avviaSfida(s); return b; })); $('elenco').showModal(); }

// ---------- comandi
$('sito').replaceChildren(...SITI.map(s => new Option(s.nome)));
$('sito').onchange = () => { libera(); carica(); }; $('tipo').onchange = () => { libera(); cambia(); }; $('cam').onchange = () => inquadra();
$('pausa').onclick = () => { pausa = !pausa; $('pausa').textContent = pausa ? '▶' : 'Ⅱ'; };
$('tempo').onclick = () => { ritmo = { 1: 3, 2: 3, 3: 8, 8: 0.25, 0.25: 1 }[ritmo]; $('tempo').textContent = (ritmo === 0.25 ? '¼' : ritmo) + '×'; };
$('erutta').onclick = () => { manuale = true; if (pausa) $('pausa').click(); };
$('capo').onclick = () => { if (sfida) avviaSfida(SFIDE.find(s => s.id === sfida.id)); else azzera(); };
$('audio').onclick = e => { suono.attiva(!suono.acceso); e.currentTarget.setAttribute('aria-pressed', suono.acceso); };
let posa = false; $('posa').onclick = e => { posa = !posa; e.currentTarget.setAttribute('aria-pressed', posa); avvisa(posa ? 'Posa lunga: i frammenti lasciano la scia, come nelle foto notturne' : 'Posa normale', 3); };
for (const k of ['bocca', 'argine']) $(k).onclick = () => { attrezzo = attrezzo === k ? '' : k; for (const j of ['bocca', 'argine']) $(j).setAttribute('aria-pressed', attrezzo === j); tela.classList.toggle('mira', !!attrezzo); if (attrezzo) { cam.giro = false; avvisa(k === 'bocca' ? 'Tocca il fianco del vulcano dove aprire la bocca' : 'Trascina sul terreno per alzare un argine'); } };
$('opz').onclick = () => $('pannello').showModal(); $('sfide').onclick = elenco; for (const b of document.querySelectorAll('.chiudi')) b.onclick = () => b.closest('dialog').close();
$('ancora').onclick = () => { $('esito').close(); avviaSfida(SFIDE.find(s => s.id === sfida.id)); }; $('libero').onclick = () => { $('esito').close(); libera(); cambia(true); };
$('esito').oncancel = () => { libera(); pausa = false; };
const etichette = () => { for (const i of document.querySelectorAll('input[type=range]')) { const o = i.previousElementSibling, v = +i.value; o.value = i.id === 'ora' ? `${String(Math.floor(v) % 24).padStart(2, '0')}:${String(Math.floor(v % 1 * 60)).padStart(2, '0')}` : i.id === 'vento' ? v + ' m/s' : i.id === 'mu' ? Math.round(10 ** v).toLocaleString('it') + ' Pa·s' : i.id === 'gas' && tipo ? (tipo.gas * v).toLocaleString('it', { maximumFractionDigits: 1 }) + '%' : v + '%'; } };
for (const i of document.querySelectorAll('input[type=range]')) i.oninput = etichette;
$('dettaglio').value = arch.dati.dettaglio; $('dettaglio').onchange = () => { arch.dati.dettaglio = $('dettaglio').value; arch.scrivi(); location.reload(); };
const dita = new Map();
tela.onpointerdown = e => { dita.set(e.pointerId, e); tela.setPointerCapture(e.pointerId); if (attrezzo && dita.size === 1 && e.button === 0) { traccia = null; usaAttrezzo(e.clientX, e.clientY, true); } else { cam.giro = false; if (cam.modo === 'Regia') { cam.modo = cam.modo2 || 'Panorama'; $('cam').value = [...$('cam').options].some(o => o.value === cam.modo) ? cam.modo : 'Panorama'; } } };
tela.onpointermove = e => {
  if (attrezzo && e.pointerType === 'mouse' && pronto) { const p = tocca(e.clientX, e.clientY); punta = p ? [...p, attrezzo === 'bocca' ? 40 : 18] : [0, 0, 0]; }
  const v = dita.get(e.pointerId); if (!v || !pronto) return; const dx = e.clientX - v.clientX, dy = e.clientY - v.clientY; dita.set(e.pointerId, e);
  if (dita.size > 1) { const o = [...dita.values()].find(p => p.pointerId !== e.pointerId), d = p => max(8, hypot(p.clientX - o.clientX, p.clientY - o.clientY)); zoom(d(v) / d(e)); sposta(dx * 0.5, dy * 0.5); traccia = null; }
  else if (attrezzo) usaAttrezzo(e.clientX, e.clientY, false); else if (e.buttons === 2 || e.shiftKey) sposta(dx, dy); else { cam.yaw -= dx * 0.005; cam.alza = lim(cam.alza + dy * 0.004, -0.5, 1.54); }
};
tela.onpointerup = tela.onpointercancel = tela.onlostpointercapture = e => { dita.delete(e.pointerId); if (!dita.size) traccia = null; }; tela.oncontextmenu = e => e.preventDefault();
tela.addEventListener('wheel', e => { e.preventDefault(); zoom(exp(lim(e.deltaY, -200, 200) * 0.0013)); }, { passive: false });
addEventListener('keydown', e => { if (e.target.matches('select,input') || document.querySelector('dialog[open]') || !pronto) return; const k = e.key; if (k === ' ' && !e.target.matches('button')) { e.preventDefault(); $('pausa').click(); } else if (k === 'e' || k === 'E') $('erutta').click(); else if (k === '+' || k === '-') zoom(k === '+' ? 0.8 : 1.25); else if (k.startsWith('Arrow')) sposta(45 * ((k === 'ArrowLeft') - (k === 'ArrowRight')), 45 * ((k === 'ArrowUp') - (k === 'ArrowDown'))); });
comandi({ dove: 'header', nascondi: 'header,footer,#dati,#avviso' });

// Se la risoluzione è già al minimo e il gioco resta lento, si passa al dettaglio inferiore.
let lento = 0;
function alleggerisci(ms) {
  if (arch.dati.dettaglio !== 'auto' || liv === 'bassa' || chiede.has('dettaglio') || ms > 400) return; lento = ms > 42 && quali.scala <= quali.min + 0.01 ? lento + ms : max(0, lento - ms * 2);
  if (lento > 5000) { lento = 0; try { sessionStorage.setItem('vulcani-livello', liv === 'alta' ? 'media' : 'bassa'); } catch { return; } smonta(); costruisci(); carica(true); }
}
function smonta() { nube.elimina(); lava.elimina(); scena.elimina(); ril.tex.forEach(x => gl.deleteTexture(x)); gl.deleteTexture(rum); soleVecchio = null; }
// ---------- fotogramma
const metri = v => v >= 1000 ? (v / 1000).toLocaleString('it', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' km' : Math.round(v / 10) * 10 + ' m';
export function fotogramma(dt, ora, ms) {
  if (!pronto) return; alleggerisci(ms); if (!pronto) return; const scala = quali.passo(ms), px = min(devicePixelRatio, D.px), W = Math.round(innerWidth * px), H = Math.round(innerHeight * px);
  if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; }
  calcolaSole(); const firma = sole.vero.map(v => v.toFixed(3)).join(); if (firma !== soleVecchio) { soleVecchio = firma; scena.cielo({ uSoleVero: sole.vero, uLunaD: sole.lunaD, uLunaK: sole.lunaK }); }
  if (!pausa) {
    const passo = lim(ritmo * 0.05, 0.05, 0.28); let r = dt * ritmo; resto += r; while (r > 1e-6) { const s = min(r, 0.12); avanza(s); r -= s; }
    let n = 0; while (resto >= passo && n < 2) { passoNube(passo); resto -= passo; n++; passi++; } if (resto > passo) resto = passo; frazione = resto / passo;
    if (n && passi % 4 === 0) scena.pronteOmbre = false; if (passi % 7 === 0 && n) nube.misura(); if (passi % 9 === 0 && n) lava.misura();
    if (sfida) { sfida.t += dt * ritmo; sfida.passo(sfida, { nube, miscela, lava, val, metri, finisci, avvisa, dt: dt * ritmo, raggio: k => { raggioK = k; }, imposta: (k, v) => { $(k).value = v; etichette(); }, scrivi: s => { $('obiettivo').innerHTML = s; } }); }
  }
  const masso = muovi(dt), m = matrice(), lam = tipo.L * 0.15, w = tipo.v;
  const caldo = tipo.nome === 'Fumarole' ? 0 : chiave === 'm' ? 0.25 : chiave === 'l' ? 0.6 : chiave === 'b' ? 0.28 : chiave === 'f' ? 1.35 : 0.8, luceB = (caldo * (0.3 + 0.7 * forza) * (0.9 + 0.1 * sin(T * 9) * sin(T * 5.3)) + fuoco * 1.1) * sole.fuoco * (sfida?.spenta ? 0.15 : 1), lam2 = fulmine ? abs(sin(fulmine.t * fulmine.ritmo)) * exp(-fulmine.t * 4) : 0;
  const nu = nube.uniform(frazione), om = max(12000, tipo.L * 2.2);
  const U = { ...ril.uniform, uRum: rum, uSole: sole.dir, uLuce: sole.luce, uAmb: sole.amb, uSoleVero: sole.vero, uLunaD: sole.lunaD, uTempo: T, uTL: T, uNotte: sole.notte, uFuoco: sole.fuoco, uCaligine: [0.55e-5, 0, 0], uLume: [bocca[0], bocca[1] + sito.raggio * 0.9 + (chiave === 'f' ? 170 : chiave === 'b' ? 25 : 40), bocca[2], luceB], uLampo: fulmine ? [...fulmine.p, lam2 * mix(2.5, 0.35, sole.notte)] : [0, 0, 0, 0], uNubi: 0.4,
    uLava: lava.b[0], uCampo: lava.campo, uBraci: lava.braci, uCampoB: lava.campoB, uCenere: nube.cenere, uCenK: 0.09, uBocca: [bocca[0], caldo > 0 ? min(1, 0.5 + forza * 0.5) : 0, bocca[2], sito.raggio], uOmbraC: [bocca[0], bocca[2], om], uPunta: attrezzo ? punta : [0, 0, 0], uSalva: sfida?.meta || [0, 0, 0],
    uLam: lam, uTc: lim(1.1 * lam / w, 3, 16), uEst: 460 / tipo.L, uK: 2400 / tipo.L, uCopre: tipo.L * 0.5 };
  if (!scena.ombPronta || !scena.pronteOmbre) { const tutte = scena.solOmbre !== firma; scena.ombre({ ...U, ...nu }, tutte); scena.solOmbre = firma; scena.pronteOmbre = true; }
  suono.aggiorna(pausa ? 0 : lim(forza * tipo.v / 160 + 0.05), cam.dist, val('vento'));
  quali.inizio();
  scena.disegna({ w: Math.round(W * scala), h: Math.round(H * scala), W, H, cam: m, U, nube: nu, dt: pausa ? 0 : dt, bombe: bombe.riempi(), nBombe: pausa ? 0 : bombe.n, masso, posa: posa ? 3.2 : mix(0.09, 0.3, sole.notte), mosso: posa ? lim(cam.mosso * 6) : lim(cam.mosso * 3), esposizione: sole.esp, saetta: fulmine && lam2 > 0.02 ? { d: fulmine.d, k: lam2 * mix(6, 0.9, sole.notte) } : null });
  quali.fine();
  if ((tAvviso -= dt) < 0) $('avviso').style.opacity = 0;
  if (scena.giro % 12 === 0) { $('fase').textContent = fase(); $('quota').textContent = metri(nube.quota); $('area').textContent = Math.round(lava.area / 1e4) + ' ha'; $('imp').textContent = bombe.impatti.toLocaleString('it'); }
}
seContestoPerso(tela, () => { pronto = false; }, () => { costruisci(); soleVecchio = null; carica(true); });
costruisci();
{ const s = SITI.findIndex(s => s.file === chiede.get('sito')); if (s >= 0) $('sito').selectedIndex = s; }
carica().then(() => { tAvviso = 7; });
// Aggancio per le prove automatiche: fa avanzare la scena a comando.
if (chiede.has('prova')) window.V = { get pronto() { return pronto; }, get stato() { return { t, quota: nube.quota, sotto: nube.sotto, area: lava.area, fronte: lava.fronte, bombe: bombe.n, impatti: bombe.impatti, liv, sfida: sfida?.t }; }, cam, nube, lava, bombe, scena, quali, ril, fotogramma, inquadra, tocca, async passi(n, dt = 0.1) { for (let i = 0; i < n; i++) { calcolaSole(); avanza(dt); passoNube(dt); if (sfida) { sfida.t += dt; sfida.passo(sfida, { nube, miscela, lava, val, metri, finisci, avvisa, dt, raggio: k => { raggioK = k; }, imposta() {}, scrivi() {} }); } if (i % 8 === 7) { nube.misura(); lava.misura(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); await new Promise(r => setTimeout(r, 0)); } } }, avviaSfida: i => avviaSfida(SFIDE[i]), sfida: () => sfida };
else ciclo(fotogramma);
