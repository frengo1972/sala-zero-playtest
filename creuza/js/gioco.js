// Regia: caricamento, menu, officina, gara, visuali, comandi, esito.
import * as THREE from './vendor/three.module.js';
import { ciclo } from './motore/ciclo.js';
import { comandi } from './motore/comandi.js';
import { Qualita } from './motore/qualita.js';
import { archivio } from './motore/salva.js';
import luogo from './percorsi/genova.js';
import { Pista } from './pista.js';
import { PEZZI, REGOLE, ASSETTI, monta } from './bici.js';
import { Corsa, pilota, banco, COMANDI, PASSO } from './fisica.js';
import { Mondo } from './mondo.js';
import { Scena } from './scena.js';
import { Mezzo } from './mezzo.js';
import { Foto } from './foto.js';
import { Suoni } from './audio.js';

const $ = id => document.getElementById(id), lim = (x, a, b) => x < a ? a : x > b ? b : x, tocca = matchMedia('(pointer:coarse)').matches, par = new URLSearchParams(location.search);
const A = archivio('creuza-v1', { bici: { ...ASSETTI.enduro }, assetto: 'enduro', aiuto: 85, tieni: true, auto: tocca, scia: !matchMedia('(prefers-reduced-motion:reduce)').matches, suono: true, qual: tocca ? 0 : 1, record: null, ombra: null, vista: 0 }), D = A.dati;
D.bici = { ...ASSETTI.enduro, ...D.bici }; if (par.has('qual')) D.qual = +par.get('qual');
const tempo = t => { const s = Math.max(0, t), m = Math.floor(s / 60); return `${m}:${(s % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`; }, segno = d => (d > 0 ? '+' : '−') + Math.abs(d).toFixed(1).replace('.', ',') + ' s';
let S, P, W, bike, ombra, corsa, stato = 'carica', demo = false, vista = 0, regia = null, sway = 0, sforzo = .2, fiato = { t: 0, giro: 0, dentro: 0 }, q, ora = 0, acc = 0, t0 = 0, suoni = new Suoni(), com = COMANDI(), registro = [], fermo = 0, rel = { a: 1.25, b: .12, d: 2.7 }, trattoPrima = null, giriP = 0;
// Inquadrature. Soggettive: dx, dy dal manubrio verso l'occhio (metri, nel verso della pendenza), guarda = inclinazione in basso, fov verticale (a schermo largo, alto), testa = quanta piega della bici segue
const VISTE = [
  { id: 'occhi', nome: 'dagli occhi', dx: .37, dy: .40, guarda: .40, fov: [72, 88], testa: .55 },
  { id: 'petto', nome: 'dal petto', dx: .40, dy: .27, guarda: .24, fov: [86, 98], testa: .72, braccia: true },
  { id: 'casco', nome: 'dal casco', dx: .20, dy: .56, guarda: .50, fov: [80, 92], testa: .4 },
  { id: 'forcella', nome: 'dalla forcella', forcella: true, fov: [80, 90] },
  { id: 'dietro', nome: 'inseguimento', d: 3.3, al: 1.25, fov: [66, 84] },
  { id: 'alta', nome: 'dall’alto', d: 5.6, al: 2.3, fov: [66, 84] },
  { id: 'regia', nome: 'da bordo strada', regia: true, fov: [40, 60] }];
const MOSTRA = luogo.mostra, cam = { y: 0, vy: 0, roll: 0, psi: 0, fov: 78, pit: 0 };

async function carica() {
  try { vista = Math.max(0, VISTE.findIndex(v => v.id === D.inq));
    const dati = await (await fetch(luogo.dati)).json(); P = new Pista(luogo, dati); S = new Scena($('scena'), D.qual); const dice = (t, f) => { $('c-testo').textContent = t; $('c-barra').value = f; };
    const F = new Foto(D.qual, S.R); await Promise.all([F.carica(['asfalto', 'gradoni', 'mattoni', 'coste', 'ciottoli', 'pietra', 'muro', 'concio', 'intonaco', 'umido', 'legno', 'ardesia', 'coppi', 'erba', 'foglie', 'corteccia', 'tessuto', 'tela', 'facciate', 'piante'].flatMap(n => [n + '_c', n + '_n']).concat('cielo', 'persone', 'ciclista'), f => dice('Texture', f * .6)), F.modelli(['persone.json', 'ciclista.json', 'guanto.bin', 'casco.bin', 'cockpit.bin'])]); S.luce(luogo.sole, F.T.cielo);
    W = await new Mondo(P, dati, D.qual, F, (t, f) => dice(t, .6 + f * .4)).crea(); S.s.add(W.g);
    bike = new Mezzo(F); bike.monta(monta(D.bici)); S.s.add(bike.g); ombra = new Mezzo(F); ombra.monta(monta(D.bici)); ombra.g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = velo; } else if (o.isLineSegments) o.visible = false; }); ombra.g.visible = false; S.s.add(ombra.g);
    q = new Qualita(S.R.getContext(), { min: .45, max: 1, inizio: tocca ? .75 : 1 }); if (par.has('scala')) q.fissa = +par.get('scala'); misura(); addEventListener('resize', misura);
    prepara(); S.R.compile(S.s, S.cam); $('carica').hidden = true; menu(); ciclo(giro, { massimo: .05 }); window.creuza = { bike, get corsa() { return corsa; }, S, W, P, via, guarda, menu, fine, get stato() { return stato; }, vista: v => { vista = v; cam.y = 0; regia = null; }, rel, officina, giro, suoni, VISTE, get sforzo() { return sforzo; } };
  } catch (e) { console.error(e); $('c-testo').textContent = 'Non riesco ad avviare la grafica 3D su questo dispositivo. Prova ad aggiornare il browser.'; $('c-barra').hidden = true; }
}
const velo = new THREE.MeshBasicMaterial({ color: '#bfe6f2', transparent: true, opacity: .22, depthWrite: false });
let sc = 1; function misura() { const w = innerWidth, h = innerHeight; S.taglia(w, h, Math.min(devicePixelRatio || 1, D.qual > 1 ? 2 : 1.5) * sc); }
function prepara() { corsa = new Corsa(P, monta(D.bici), { aiuto: D.aiuto / 100, tieni: D.tieni }); registro = []; acc = 0; trattoPrima = null; cam.y = 0; giriP = 0; }

// --- schermate
const mostra = n => { for (const i of ['menu', 'officina', 'gara']) $(i).hidden = i !== n; for (const d of document.querySelectorAll('dialog[open]')) d.close(); };
function menu() { stato = 'menu'; demo = false; ombra.g.visible = false; prepara(); corsa.metti(MOSTRA, -.9, 0); mostra('menu'); assetti(); $('m-record').textContent = D.record ? `Il tuo tempo migliore: ${tempo(D.record)}` : `Tempo di riferimento, stimato: ${tempo(luogo.riferimento.at(-1)[0])}`; }
function assetti() { $('m-assetti').replaceChildren(...Object.entries(ASSETTI).map(([k, a]) => { const b = document.createElement('button'); b.setAttribute('aria-pressed', D.assetto === k); b.innerHTML = `<b></b><span></span>`; b.firstChild.textContent = a.nome; b.lastChild.textContent = a.testo; b.onclick = () => { const kg = D.bici.ciclista; D.bici = { ...a, ciclista: kg }; D.assetto = k; A.scrivi(); bike.monta(monta(D.bici)); assetti(); }; return b; }), ...(D.assetto ? [] : [Object.assign(document.createElement('p'), { textContent: 'In uso: il tuo assetto dell’officina.' })])); }
function via() { suoni.avvia(); suoni.muto(!D.suono); demo = false; prepara(); bike.monta(corsa.b); stato = 'conto'; t0 = 3; mostra('gara'); $('tocco').hidden = !tocca; document.body.classList.toggle('toccabile', tocca); $('t-pedala').hidden = D.auto; avviso(tocca ? 'Trascina a sinistra per sterzare. Tieni Salta e lascia per staccarti da terra.' : 'Frecce per guidare, spazio per raccoglierti e saltare, C per cambiare visuale.', 7); ombra.g.visible = !!D.ombra; if (D.ombra) ombra.monta(corsa.b), ombra.g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = velo; } else if (o.isLineSegments) o.visible = false; }); $('scena').focus({ preventScroll: true }); }
function guarda() { via(); demo = true; ombra.g.visible = false; $('tocco').hidden = true; avviso('Guida automatica con la tua bici. Premi Pausa per uscire.', 6); }
let tA; function avviso(t, s = 3) { const p = $('g-aiuti'); p.textContent = t; p.style.opacity = 1; clearTimeout(tA); tA = setTimeout(() => p.style.opacity = 0, s * 1000); }
let tL; function cartello(t, s = 2) { const p = $('g-luogo'); p.textContent = t; p.classList.add('su'); clearTimeout(tL); tL = setTimeout(() => p.classList.remove('su'), s * 1000); }
function pausa() { if (stato !== 'gara' && stato !== 'conto') return; pausa.da = stato; stato = 'pausa'; $('d-pausa').showModal(); suoni.passo({ v: 0, terra: 0, ruvido: 0, freno: 0, slitta: 0, folla: 0 }); }
const riprendi = () => { $('d-pausa').close(); if (stato === 'pausa') stato = pausa.da || 'gara'; };

// --- officina
let tB; function officina() {
  stato = 'officina'; prepara(); corsa.metti(MOSTRA, -.9, 0); mostra('officina'); const L = $('o-lista'); L.replaceChildren();
  for (const [k, v] of Object.entries(PEZZI)) { const l = document.createElement('label'), s = document.createElement('select'), n = document.createElement('small'); l.append(v.nome, s, n); for (const [i, x] of Object.entries(v.scelte)) s.add(new Option(`${x.nome}${x.kg ? `, ${x.kg.toLocaleString('it')} kg` : ''}`, i)); s.value = D.bici[k]; const nota = () => { n.textContent = v.scelte[s.value].nota || ''; n.hidden = !n.textContent; }; nota(); s.onchange = () => { D.bici[k] = s.value; nota(); cambiata(); }; L.append(l); }
  const h = document.createElement('h3'); h.textContent = 'Regolazioni'; L.append(h);
  for (const [k, [a, b, p, u, nome]] of Object.entries(REGOLE)) { const l = document.createElement('label'), o = document.createElement('output'), r = document.createElement('input'), t = document.createElement('span'); r.type = 'range'; r.min = a; r.max = b; r.step = p; r.value = D.bici[k]; const sc = () => o.textContent = `${(+r.value).toLocaleString('it')} ${u}`; sc(); t.append(nome, o); l.append(t, r); r.oninput = () => { D.bici[k] = +r.value; sc(); cambiata(); }; L.append(l); }
  prova();
}
function cambiata() { D.assetto = null; A.scrivi(); bike.monta(monta(D.bici)); prepara(); corsa.metti(MOSTRA, -.9, 0); clearTimeout(tB); tB = setTimeout(prova, 180); }
let prima = null; function prova() { const b = banco(P, monta(D.bici)), r = [['kg', 'Peso bici', 'kg', 1, -1], ['contatto', 'Ruota a terra sui gradoni', '%', 0, 1], ['colpo', 'Colpo più forte', 'g', 1, -1], ['frenata', 'Frenata da 50 km/h', 'm', 1, -1], ['curva', 'Curva di 12 m', 'km/h', 0, 1], ['agile', 'Rapidità in piega', '%', 0, 1]]; $('o-banco').replaceChildren(...r.map(([k, n, u, c]) => { const d = document.createElement('div'), e = document.createElement('b'), v = b[k].toFixed(c); e.textContent = v.replace('.', ',') + ' ' + u; const x = prima ? +(b[k] - prima[k]).toFixed(c) : 0; d.append(e, n); if (x) { const i = document.createElement('i'); i.textContent = ' ' + (x > 0 ? '+' : '−') + Math.abs(x).toFixed(c).replace('.', ','); d.append(i); } return d; })); prima = b; }

// --- comandi
const tasti = new Set(), MAPPA = { ArrowLeft: 'sx', a: 'sx', ArrowRight: 'dx', d: 'dx', ArrowUp: 'su', w: 'su', ArrowDown: 'giu', s: 'giu', ' ': 'molla', Shift: 'dietro' }; let analogico = 0;
addEventListener('keydown', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (document.querySelector('dialog[open]')) return; if (stato === 'gara' || stato === 'conto') { if (MAPPA[k]) { tasti.add(MAPPA[k]); e.preventDefault(); } if (e.repeat) return; if (k === 'c') cambiaVista(); else if (k >= '1' && k <= String(VISTE.length)) cambiaVista(+k - 1); else if (k === 'r') demo ? guarda() : via(); else if (k === 'p' || k === 'Escape') { e.preventDefault(); pausa(); } } });
addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; tasti.delete(MAPPA[k]); }); addEventListener('blur', () => { tasti.clear(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(); });
const cambiaVista = n => { vista = n ?? (vista + 1) % VISTE.length; D.inq = VISTE[vista].id; A.scrivi(); cam.y = 0; regia = null; avviso('Visuale: ' + VISTE[vista].nome, 1.6); };
for (const [id, k] of [['t-freno', 'giu'], ['t-pedala', 'su'], ['t-salta', 'molla']]) { const b = $(id); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); tasti.add(k); e.preventDefault(); }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => tasti.delete(k)); b.oncontextmenu = e => e.preventDefault(); }
{ const z = $('t-sterzo'), i = z.firstElementChild; let id = null, x0 = 0; z.addEventListener('pointerdown', e => { id = e.pointerId; z.setPointerCapture(id); x0 = e.clientX; z.classList.add('su'); const r = z.getBoundingClientRect(); i.style.top = e.clientY - r.top + 'px'; i.style.left = e.clientX - r.left + 'px'; }); z.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const d = lim((e.clientX - x0) / 70, -1, 1); analogico = -Math.sign(d) * Math.abs(d) ** 1.4; i.style.left = e.clientX - z.getBoundingClientRect().left + 'px'; }); for (const t of ['pointerup', 'pointercancel']) z.addEventListener(t, () => { id = null; analogico = 0; z.classList.remove('su'); }); }
{ let g = null; const c = $('scena'); c.addEventListener('pointerdown', e => { if (stato !== 'officina' && stato !== 'menu') return; g = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (!g) return; rel.a -= (e.clientX - g[0]) * .008; rel.b = lim(rel.b + (e.clientY - g[1]) * .005, -.05, 1.2); g = [e.clientX, e.clientY]; }); for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => g = null); c.addEventListener('wheel', e => { if (stato === 'officina') rel.d = lim(rel.d * (1 + e.deltaY * .001), 1.3, 5); }, { passive: true }); }
let sterzoDolce = 0; function leggi(dt) { const c = COMANDI(), T = tasti, v = (T.has('sx') ? 1 : 0) - (T.has('dx') ? 1 : 0), gp = navigator.getGamepads?.()?.find?.(g => g?.connected); let bersaglio = v || analogico; if (gp) { const x = Math.abs(gp.axes[0]) > .12 ? -gp.axes[0] : 0; bersaglio = bersaglio || x; c.freno = gp.buttons[6]?.value || 0; c.pedala = gp.buttons[7]?.value || 0; if (gp.buttons[0]?.pressed) c.molla = 1; } const k = Math.abs(bersaglio) > Math.abs(sterzoDolce) ? 8 : 11; sterzoDolce += lim(bersaglio - sterzoDolce, -k * dt, k * dt); c.sterzo = sterzoDolce; if (T.has('giu')) c.freno = 1; if (T.has('dietro')) c.frenoDietro = 1; if (T.has('su') || (D.auto && !c.freno && !c.frenoDietro && corsa.v < 13)) c.pedala = 1; if (T.has('molla')) c.molla = 1; if (corsa.volo > .05) c.avanti = (T.has('su') ? 1 : 0) - (T.has('giu') ? 1 : 0); return c; }

// --- fotogramma
function giro(dt, t, ms) {
  ora += dt; W.u.uOra.value = ora; W.vicinanza(corsa.s); if (q) { const s = q.passo(ms); if (s !== sc) { sc = s; misura(); } } q.inizio();
  if (stato === 'conto') { const p = Math.ceil(t0); t0 -= dt; if (Math.ceil(t0) !== p || !conta) { conta = true; if (t0 > 0) { cartello(String(Math.ceil(t0)), .8); suoni.tono(440, .15); } } if (t0 <= 0) { stato = 'gara'; conta = false; cartello('Via', 1); suoni.tono(880, .4); } }
  if (stato === 'gara') gara(dt);
  const prim = (stato === 'gara' || stato === 'conto' || stato === 'pausa') && VISTE[vista].dx ? (VISTE[vista].braccia ? 2 : 1) : 0; disponi(prim, dt); const v = corsa.v, corre = stato === 'gara'; camera(dt, prim);
  S.disegna(new THREE.Vector3(...P.punto(Math.min(P.lunga, corsa.s + S.q * .55 * (stato === 'gara' || stato === 'conto' ? 1 : 0)), 0, P.val(P.y, corsa.s))), D.scia && corre && !VISTE[vista].regia ? lim((v - 5) / 15, 0, 1) : 0, ora, corsa.caduta ? Math.min(.85, fermo * 1.1) : 0); q.fine();
}
let conta = false;
function gara(dt) {
  if (corsa.caduta) { fermo += dt; corsa.t += dt; if (fermo > 1) { const s = Math.max(luogo.partenza, corsa.s - 9), b = P.strutture.find(f => f.t !== 'sponda' && f.t !== 'tappeto' && s > f.a - 6 && s < f.a + f.lung + (f.vuoto || 0) + (f.scende || 0)); corsa.metti(b && b.t !== 'lancio' ? Math.max(6, b.a - 14) : s, 0, 4); if (corsa.bucata) { corsa.bucata = 0; corsa.danno = .6; } fermo = 0; cam.y = 0; } hud(); return; }
  acc += dt; const c = com = demo ? pilota(corsa, .8) : leggi(dt); let n = 0; while (acc >= PASSO) { corsa.passo(c); acc -= PASSO; if (demo && ++n % 10 === 0) Object.assign(c, pilota(corsa, .8)); if (corsa.caduta) break; }
  for (const [t, f] of corsa.eventi.splice(0)) { suoni.evento(t, f); if (t === 'caduta') { fermo = 0; avviso({ muro: 'Hai preso il bordo troppo forte.', scivolata: 'Le gomme hanno perso aderenza.', muso: 'Atterraggio di muso: tieni la bici parallela alla discesa.', ribaltato: 'Ribaltato.', schiacciato: 'Colpo troppo forte per le gambe.' }[corsa.caduta] || 'Caduta.', 2.5); } else if (t === 'foratura') avviso('Hai forato: più pressione o inserti, la prossima volta.', 4); if (navigator.vibrate && tocca && (t === 'caduta' || t === 'cerchio')) navigator.vibrate(40); }
  pedalata(dt); if (!registro.length || corsa.t - registro.at(-1)[0] >= .15) registro.push([+corsa.t.toFixed(2), +corsa.s.toFixed(2), +corsa.n.toFixed(2), +corsa.pie.toFixed(2), +corsa.zb.toFixed(2), +corsa.th.toFixed(2)]);
  const tr = P.tratto(corsa.s); if (tr !== trattoPrima) { if (trattoPrima || corsa.t < 1) if (corsa.t > 1.2 || !trattoPrima) cartello(tr.nome); trattoPrima = tr; }
  const f = P.fondo(corsa.s, corsa.n); suoni.passo({ v: corsa.v, terra: corsa.terra, ruvido: f.ruvido[0], freno: com.freno, slitta: corsa.slitR * 2 + corsa.slitF * .1, pedala: com.pedala, folla: ['Largo della Zecca', 'Via Raggio', 'Curva del Chiodo', 'Tornante dei cipressi', 'Piazza Villa'].includes(tr.nome) ? 1 : .15 }); hud();
  if (corsa.s >= luogo.arrivo) fine();
}
// Gambe, dondolio e respiro. In piedi sui pedali la bici si inclina sotto chi spinge, dalla parte opposta al piede che scende; il fiato va a tempo con le gambe.
function pedalata(dt) {
  const C = corsa, spinge = com.pedala && C.terra && C.cadenza > 0; let mezzi = 0;
  if (spinge) { const p = giriP; giriP += Math.max(C.v / C.b.sviluppo, .35) * 6.283 * dt; mezzi = Math.floor(giriP / Math.PI) - Math.floor(p / Math.PI); }
  else { const m = Math.ceil(giriP / Math.PI - .2) * Math.PI; giriP += (m - giriP) * Math.min(1, dt * 5); } // si torna coi pedali in piano, senza scatti
  sway += ((spinge ? .068 * com.pedala * (1 - .035 * lim(C.v, 0, 14)) : 0) - sway) * Math.min(1, dt * (spinge ? 3 : 4)); sforzo += ((spinge ? 1 : .22) - sforzo) * dt / (spinge ? 5 : 11);
  fiato.t += dt; const pausa = 60 / (24 + 36 * sforzo); if (fiato.dentro && fiato.t >= fiato.dentro) { suoni.respiro(false, sforzo, pausa * .42); fiato.dentro = 0; }
  if (fiato.t >= pausa * .9 && (mezzi > 0 || !spinge) || fiato.t > pausa * 1.5) { fiato.t = 0; fiato.dentro = pausa * .48; suoni.respiro(true, sforzo, pausa * .46); }
}
let delta = null, cx; function hud() {
  $('t-ora').textContent = tempo(corsa.t); $('t-vel').textContent = Math.round(corsa.v * 3.6); $('g-punto').style.top = lim(corsa.s / luogo.arrivo, 0, 1) * 100 + '%'; let rifT; const O = D.ombra; if (O && !demo) { let i = hud.i || 0; if (O[i]?.[1] > corsa.s) i = 0; while (i < O.length - 1 && O[i][1] < corsa.s) i++; hud.i = i; rifT = O[i][0]; } else rifT = P.tempoRif(corsa.s); delta = corsa.t - rifT; const e = $('t-delta'); e.textContent = corsa.s > 60 ? `${segno(delta)} ${O && !demo ? 'sul tuo record' : 'sul riferimento'}` : ''; e.style.color = delta > 0 ? '#ffb59b' : '#a9e4b8';
  if (!tocca) { cx ??= $('g-sosp').getContext('2d'); cx.clearRect(0, 0, 120, 120); [[corsa.xr / corsa.b.post.T, '#7fc3d8', 'dietro', corsa.b.front], [corsa.xf / corsa.b.ant.T, '#e8b04a', 'davanti']].forEach(([v, c, n, no], i) => { const x = 14 + i * 56; cx.fillStyle = 'rgba(16,32,44,.6)'; cx.fillRect(x, 6, 26, 88); cx.fillStyle = no ? 'rgba(127,195,216,.3)' : c; const h = no ? 0 : lim(v, 0, 1) * 88; cx.fillRect(x, 94 - h, 26, h); cx.fillStyle = '#f6f1e6'; cx.font = '600 14px system-ui'; cx.textAlign = 'center'; cx.fillText(n, x + 13, 112); }); }
}
const tmp = [0, 0, 0]; function posa(m, C, prim) { P.punto(C.s, C.n, 0, tmp); m.aggiorna({ x: tmp[0], z: tmp[2], y: C.y0, dir: P.val(P.dir, C.s) + C.psi, pie: C.pie, th: C.th, zb: C.zb, xf: C.xf, xr: C.xr, giri: C.giri, giriP, pedala: C.pedala, l: C.l, sterzo: C.ster, arretra: C.arretra, dondola: C.dondola }, prim); }
function disponi(prim, dt) {
  const C = corsa, y0 = (C.zf + C.zr) / 2 - C.b.raggio, ster = lim(1.25 * (C.v > .5 ? C.ay / Math.max(6, C.v * C.v) : 0) + C.pie * .05 - C.w * .05, -.5, .5); C.ster = (C.ster ?? 0) + (ster - (C.ster ?? 0)) * Math.min(1, dt * 12); const dondola = C.dondola = sway * Math.cos(giriP); posa(bike, { s: C.s, n: C.n, y0, psi: C.psi + C.w * .06, dondola, pie: C.pie + dondola, th: C.th, zb: C.zb, xf: C.xf, xr: C.xr, giri: C.giri, pedala: com.pedala && stato === 'gara', l: C.l, ster: C.ster - dondola * .45, arretra: lim(-C.ax * .02, 0, .2) + (C.terra ? 0 : .06) }, prim);
  if (ombra.g.visible && D.ombra) { const O = D.ombra, t = corsa.t; let i = disponi.i || 1; if (O[i - 1]?.[0] > t) i = 1; while (i < O.length - 1 && O[i][0] < t) i++; disponi.i = i; const a = O[i - 1], b = O[i], f = lim((t - a[0]) / (b[0] - a[0] || 1), 0, 1), m = k => a[k] + (b[k] - a[k]) * f, B = ombra.b; posa(ombra, { s: m(1), n: m(2), y0: m(4) - .5, psi: 0, pie: m(3), th: m(5), zb: m(4), xf: B.ant.T * .3, xr: B.post.T * .3, giri: m(1) / B.raggio, pedala: false, l: 0, ster: 0, arretra: 0 }, false); ombra.g.visible = Math.abs(m(1) - corsa.s) > 1.2 || !VISTE[vista].dx; if (!ombra.g.visible) disponi.torna = true; } else if (disponi.torna && D.ombra && stato === 'gara') { ombra.g.visible = true; disponi.torna = false; }
}
function camera(dt, prim) {
  const VI = VISTE[vista], C = corsa, c = S.cam, dir = P.val(P.dir, C.s) + C.psi, p = P.punto(C.s, C.n, 0, [0, 0, 0]), k = Math.min(1, dt * 7), scossa = D.scia ? 1 : .25; cam.roll += ((-C.pie) * (VI.testa ?? .12) - cam.roll) * k;
  if (stato === 'menu' || stato === 'officina') { const an = rel.a + (stato === 'menu' ? Math.sin(ora * .13) * .35 : 0), h = P.val(P.dir, C.s) + an, y = C.zb + .12, lato = Math.sin(an), d = Math.min(stato === 'menu' ? 3.3 : rel.d, lato > 0 ? 3.6 / lato : 2.1 / Math.max(.01, -lato)), stretto = innerWidth < 700; c.position.set(p[0] + Math.cos(h) * Math.cos(rel.b) * d, y + Math.sin(rel.b) * d + .2, p[2] - Math.sin(h) * Math.cos(rel.b) * d); c.up.set(0, 1, 0); c.lookAt(p[0], y + (stretto ? (stato === 'officina' ? -.75 : -.35) : 0), p[2]); c.fov = stretto ? 62 : 46; if (!stretto) c.setViewOffset(innerWidth, innerHeight, innerWidth * (stato === 'menu' ? -.17 : .17), 0, innerWidth, innerHeight); else c.clearViewOffset(); bike.g.visible = true; return; }
  c.clearViewOffset(); const largo = innerWidth / innerHeight, base = VI.fov[largo < 1 ? 1 : 0]; cam.fov += (base + lim((C.v - 3) / 16, 0, 1) * 15 - cam.fov) * k; c.fov = cam.fov; const gir = lim(P.val(P.k, C.s + 2 + C.v * .55) * C.v * .55 + P.val(P.k, C.s + 2) * 1.5, -.7, .7); cam.psi += (gir - cam.psi) * Math.min(1, dt * 5);
  if (VI.dx) { // dagli occhi: la testa segue il busto, ma smorza le vibrazioni
    const pt = Math.atan(P.val(P.pend, C.s + 3 + C.v * .4)); cam.pit += ((C.th * .55 + pt * .45) - cam.pit) * Math.min(1, dt * 8);
    // l'occhio sta sempre alla stessa distanza dal manubrio, misurata nel verso della discesa: mani e leve restano in basso nell'inquadratura
    const ma = bike.sterzo.localToWorld(bike.mani[0].clone().add(bike.mani[1]).multiplyScalar(.5)), cp = Math.cos(cam.pit), sp = Math.sin(cam.pit), batte = sway * .16 * Math.cos(giriP * 2), dx = VI.dx + (largo < 1 ? .13 : 0), dy = VI.dy + (largo < 1 ? .07 : 0) + batte, zt = ma.y - sp * dx + cp * dy - C.l * .25; if (!cam.y || Math.abs(cam.y - zt) > 1.5) { cam.y = zt; cam.vy = C.vzb; } cam.vy += ((zt - cam.y) * 900 * (.4 + .6 * scossa) - (cam.vy - C.vzb) * 48) * dt; cam.y += cam.vy * dt; if (Math.abs(cam.y - zt) > .07) cam.y = zt + Math.sign(cam.y - zt) * .07;
    const av = -cp * dx - sp * dy, lat = Math.sin(C.pie) * .22 - (C.dondola || 0) * .85; c.position.set(ma.x + Math.cos(dir) * av - Math.sin(dir) * lat, cam.y, ma.z - Math.sin(dir) * av - Math.cos(dir) * lat); const g = dir + cam.psi * .55, b = cam.pit - VI.guarda; c.up.set(0, 1, 0); c.lookAt(c.position.x + Math.cos(g) * Math.cos(b), c.position.y + Math.sin(b), c.position.z - Math.sin(g) * Math.cos(b)); c.rotateZ(-cam.roll);
    if (VI.braccia) { c.updateMatrixWorld(); bike.spalle([-1, 1].map(l => c.localToWorld(new THREE.Vector3(l * .30, -.10, .14)))); }
  } else if (VI.forcella) { // attaccata alla testa della forcella: ruota davanti e strada a pochi centimetri
    const a = bike.sterzo.localToWorld(new THREE.Vector3(.13, .02, .13)), g = dir + cam.psi * .5; cam.pit += (C.th - cam.pit) * Math.min(1, dt * 14); const b = cam.pit - .22; c.position.copy(a); c.up.set(0, 1, 0); c.lookAt(a.x + Math.cos(g) * Math.cos(b), a.y + Math.sin(b), a.z - Math.sin(g) * Math.cos(b)); c.rotateZ(C.pie * .8);
  } else if (VI.regia) { // telecamere ferme a bordo strada, una ogni tratto: seguono la bici e passano alla successiva
    if (!regia || C.s > regia.s + 9 || C.s < regia.s - 60) { const s = Math.min(P.lunga - 2, C.s + 26), l = P.val(P.k, s) >= 0 ? 1 : -1, w = P.val(P.largo, s) / 2; regia = { s, p: P.punto(s, l * (w - .35), P.val(P.y, s) + P.rialzo(s, l * (w - .35)) + 1.55, [0, 0, 0]), f: 50 }; }
    const m = new THREE.Vector3(p[0], C.zb + .15, p[2]); c.position.set(...regia.p); const dist = c.position.distanceTo(m); regia.f += (lim(130 / (dist + 1.2), largo < 1 ? 20 : 11, largo < 1 ? 78 : 62) - regia.f) * Math.min(1, dt * 6); c.fov = regia.f; c.up.set(0, 1, 0); c.lookAt(m);
  } else { const d = VI.d, al = VI.al, s2 = Math.max(0, C.s - d), pp = P.punto(s2, C.n * .75, 0, [0, 0, 0]), pend = P.val(P.y, s2); cam.yy = cam.yy && Math.abs(cam.yy - pend) < 3 ? cam.yy + (pend - cam.yy) * Math.min(1, dt * 9) : pend; c.position.set(pp[0], Math.max(cam.yy, (cam.yy + C.zb - .62) / 2) + al + .25, pp[2]); c.up.set(0, 1, 0); const f = P.punto(Math.min(P.lunga, C.s + 4), C.n * .8, 0, [0, 0, 0]); c.lookAt(f[0], (P.val(P.y, Math.min(P.lunga, C.s + 4)) + C.zb - .6) / 2 + .75, f[2]); c.rotateZ(-cam.roll); }
  c.updateMatrixWorld();
}

// --- esito
function fine() {
  stato = 'fine'; suoni.passo({ v: 0, terra: 0, ruvido: 0, freno: 0, slitta: 0, folla: 1 }); const t = corsa.t, X = corsa.stat, b = corsa.b, rec = !demo && (!D.record || t < D.record), vecchio = D.record; if (rec) { D.record = +t.toFixed(2); D.ombra = registro; A.scrivi(); }
  $('f-titolo').textContent = demo ? 'Arrivo della guida automatica' : rec ? 'Nuovo record' : 'Arrivo'; $('f-tempo').textContent = tempo(t); $('f-conf').textContent = `${segno(t - luogo.riferimento.at(-1)[0])} sul riferimento stimato${!demo && vecchio ? `, ${segno(t - vecchio)} sul tuo record precedente` : ''}.`;
  const dati = [['Velocità massima', Math.round(X.vmax * 3.6) + ' km/h'], ['Cadute', corsa.cadute], ['Tempo in aria', X.aria.toFixed(1).replace('.', ',') + ' s'], ['Salto più lungo', X.salto.toFixed(1).replace('.', ',') + ' m'], ['Forcella usata', Math.round(X.usoAnt * 100) + ' %'], ['Ammortizzatore usato', b.front ? 'non c’è' : Math.round(X.usoPost * 100) + ' %'], ['Fine corsa', X.fondoAnt + X.fondoPost], ['Colpi sul cerchio', X.stall], ['Colpi sui bordi', X.urti]]; $('f-dati').replaceChildren(...dati.map(([a, v]) => { const d = document.createElement('div'), x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = v; d.append(x, y); return d; })); $('f-consiglio').textContent = consiglio(X, b); grafico(X.campioni); setTimeout(() => { if (stato === 'fine') { mostra(''); $('d-fine').showModal(); } }, 900);
}
function consiglio(X, b) { if (corsa.bucata || X.stall > 3) return 'La gomma ha toccato il cerchio più volte: alza la pressione o monta gli inserti.'; if (X.fondoAnt > 2) return 'La forcella arriva a fine corsa: riduci l’affondamento o chiudi la compressione.'; if (X.fondoPost > 2) return 'L’ammortizzatore arriva a fine corsa: riduci l’affondamento o chiudi la compressione.'; if (X.usoAnt < .62) return 'La forcella lavora poco: prova più affondamento o meno compressione per far seguire meglio la ruota.'; if (!b.front && X.usoPost < .62) return 'L’ammortizzatore lavora poco: prova più affondamento o meno compressione.'; if (X.urti > 8) return 'Hai toccato spesso i bordi: frena prima della curva e lascia correre in uscita.'; return 'Assetto equilibrato per questo percorso. Per scendere ancora, lavora su frenate più corte e linee più larghe.'; }
function grafico(C) { const c = $('f-graf').getContext('2d'), w = 900, h = 260, x = s => 40 + s / luogo.arrivo * (w - 50); c.clearRect(0, 0, w, h); c.font = '15px system-ui'; c.fillStyle = 'rgba(246,241,230,.8)'; c.strokeStyle = 'rgba(246,241,230,.2)'; for (const v of [0, 30, 60]) { const y = 140 - v * 1.6; c.beginPath(); c.moveTo(40, y); c.lineTo(w - 10, y); c.stroke(); c.fillText(v, 8, y + 5); } const L = (f, col, sp) => { c.beginPath(); C.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](x(p[0]), f(p))); c.strokeStyle = col; c.lineWidth = sp; c.stroke(); }; L(p => 140 - p[2] * 1.6, '#f6f1e6', 3); L(p => 250 - p[4] * 90, '#7fc3d8', 2); L(p => 250 - p[3] * 90, '#e8b04a', 2); c.lineWidth = 1; }

// --- collegamenti
const su = (id, f) => $(id).addEventListener('click', f); su('b-via', via); su('b-guarda', guarda); su('b-officina', officina); su('o-esci', menu); su('g-pausa', pausa); su('g-vista', e => { cambiaVista(); e.currentTarget.blur(); }); su('p-riprendi', riprendi); su('p-ripeti', () => demo ? guarda() : via()); su('p-menu', menu); su('f-ripeti', () => demo ? guarda() : via()); su('f-officina', officina); su('f-menu', menu); su('b-come', () => $('d-come').showModal()); su('co-ok', () => $('d-come').close()); $('d-pausa').addEventListener('cancel', e => { e.preventDefault(); riprendi(); }); $('d-fine').addEventListener('cancel', e => { e.preventDefault(); menu(); });
su('b-opzioni', () => { $('i-aiuto').value = D.aiuto; $('v-aiuto').textContent = D.aiuto + ' %'; $('i-tieni').checked = D.tieni; $('i-auto').checked = D.auto; $('i-scia').checked = D.scia; $('i-suono').checked = D.suono; $('i-qual').value = D.qual; $('d-opzioni').showModal(); }); $('i-aiuto').oninput = e => { D.aiuto = +e.target.value; $('v-aiuto').textContent = D.aiuto + ' %'; };
su('op-ok', () => { const v = D.qual; D.tieni = $('i-tieni').checked; D.auto = $('i-auto').checked; D.scia = $('i-scia').checked; D.suono = $('i-suono').checked; D.qual = +$('i-qual').value; A.scrivi(); suoni.muto(!D.suono); $('d-opzioni').close(); if (v !== D.qual) location.reload(); });
comandi({ dove: '#g-alto', nascondi: '#g-alto > button:not(.sz-comandi),#g-tempo,#g-luogo,#g-vel,#g-sosp,#g-corsa,#g-aiuti,#tocco button', attivo: () => !$('gara').hidden });
carica();
