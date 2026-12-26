// Slancio: collega volo, città, disegno, suono, comandi e schermate.
import { ciclo } from './motore/ciclo.js';
import { archivio } from './motore/salva.js';
import { Qualita } from './motore/qualita.js';
import { Scena, tinta } from './scena.js';
import { Ragazzo, PERSONE } from './ragazzo.js';
import { Citta, caso, velocita } from './citta.js';
import { Volo, Pilota, PASSO } from './fisica.js';
import { QUARTIERI, LUNGO, GRANDE, quale } from './quartieri.js';
import { Suono } from './audio.js';
import { SCIARPE, SCIE, TIMBRI, pesca, valuta } from './dati.js';
import { Traccia, impacca, spacchetta, dove, oggi } from './sfida.js';
import { Schermo } from './ui.js';

const $ = i => document.getElementById(i), arg = new URLSearchParams(location.search), tocco = matchMedia('(pointer:coarse)').matches, st = (v, a, b) => Math.max(a, Math.min(b, v));
const arch = archivio('slancio-v1', { borsa: 0, partite: 0, record: 0, metri: 0, persona: 'tala', sciarpa: 'corallo', scia: 'aria', timbro: 'bronzo', miei: ['corallo', 'aria', 'bronzo'], fatti: [], avanti: {}, giorno: null, migliore: null, musica: .8, effetti: .9, vibra: true, calmo: false, dettaglio: 'auto', imparato: false, vinte: 0 }), D = arch.dati;
const liv = D.dettaglio === 'alto' ? 1 : D.dettaglio === 'leggero' ? 0 : (tocco || (navigator.hardwareConcurrency || 8) <= 4) ? 0 : 1;
const tela = $('tela'), sc = new Scena(tela, liv), io = new Ragazzo(sc), altro = new Ragazzo(sc, .42), suono = new Suono(), q = new Qualita(sc.R.getContext(), { min: .5, max: 1, inizio: liv ? 1 : .85 }), chi = Object.keys(PERSONE);
const G = { D, arch, suono, stato: 'menu', V: null, pil: null, com: { premi: false, st: 0 }, tasti: {}, dita: new Map(), lento: 1, vuole: 1, acc: 0, ora: 0, cam: { x: 0, y: 30, z: 10, fov: 64, rol: 0, scossa: 0 }, sfidante: null, modo: 'libera' };
altro.g.visible = false;

export function vesti() { io.veste(D.persona); const s = SCIARPE.find(o => o.id === D.sciarpa) || SCIARPE[0], c = SCIE.find(o => o.id === D.scia) || SCIE[0]; io.stile = { sciarpa: s.c, righe: s.righe, scia: c.c, arcobaleno: c.arcobaleno }; suono.timbro = (TIMBRI.find(o => o.id === D.timbro) || TIMBRI[0]).id; }
function nuova(seme, { guida = false, menu = false } = {}) {
  const C = new Citta(seme); C.avanza(-60, 420); const V = G.V = new Volo(C, { guida }); G.pil = menu ? new Pilota({ bravura: .9 }) : null; sc.onde = []; sc.carica(C); G.vers = C.versione; G.prima = { x: V.x, y: V.y, s: V.s }; G.acc = 0; io.riparti(V.x, V.y, -V.s); Object.assign(G.cam, { x: V.x, y: V.y + 2, z: -V.s + 8 }); Object.assign(G, { lento: 1, vuole: 1, serieC: 0, carte: 0, rare: 0, cavi: 0, slancioMax: 0, pulito: 0, daPulito: 0, scatto: null, scattoV: -1, chiede: 0, carteCaso: caso(seme ^ 0x51ac10), traccia: new Traccia(), poi: null });
}
export function menu() { G.stato = 'menu'; suono.modo = 'menu'; suono.quart = 0; suono.liv = 0; altro.g.visible = false; nuova(Math.random() * 1e9 | 0, { menu: true }); ui.menu(); }
export function gioca(modo = 'libera', sfida = null) {
  suono.avvia(); G.modo = modo; G.sfidante = sfida; const g = oggi(); if (modo === 'giorno' && D.giorno?.giorno !== g) { D.giorno = { giorno: g, punti: 0, traccia: null }; }
  const seme = modo === 'giorno' ? g * 7919 >>> 0 : sfida ? sfida.seme : arg.has('seme') ? +arg.get('seme') : (Math.random() * 4294967295) >>> 0; G.seme = seme; if (modo === 'giorno' && D.giorno.traccia) { G.sfidante = spacchetta(D.giorno.traccia); if (G.sfidante) G.sfidante.mio = true; }
  nuova(seme, { guida: !D.imparato }); G.stato = 'gioco'; suono.modo = 'gioco'; suono.liv = 0; altro.g.visible = !!G.sfidante; if (G.sfidante) altro.veste(chi[G.sfidante.persona] || 'nico'); G.V.vs = 30; sc.lampo = .22; sc.cLampo.set(1, .95, .85); G.com.premi = false; G.dita.clear(); ui.gioco();
}
export function pausa(si) { if (si && G.stato === 'gioco') { G.stato = 'pausa'; ui.pausa(); suono.c?.suspend(); } else if (!si && G.stato === 'pausa') { G.stato = 'gioco'; suono.c?.resume(); G.lento = .15; ui.gioco(true); rilascia(); } }
export function scegli(p) { G.V.prendi(p); suono.evento({ tipo: 'potere' }); G.stato = 'gioco'; G.lento = .1; G.vuole = 1; rilascia(); ui.gioco(true); ui.poteri(G.V.poteri); }
export function salva() { arch.scrivi(); }
const rilascia = () => { G.dita.clear(); G.tasti = {}; };
function fine() {
  G.stato = 'fine'; suono.modo = 'fine'; const V = G.V, r = { perfetti: V.perfetti, metri: Math.floor(V.s), note: V.note, serieMax: V.serieMax, quartiere: V.quartiere, campane: V.campane, sfiorati: V.sfiorati, planato: V.planato, slancioMax: G.slancioMax, pulito: Math.max(G.pulito, V.s - G.daPulito), cavi: G.cavi, rare: G.rare, vinto: V.vinto ? 1 : 0, punti: V.totale };
  D.partite++; D.borsa += r.note; if (r.vinto) D.vinte++; const nuovi = valuta(D, r), rec = r.punti > D.record; r.prima = D.record; D.record = Math.max(D.record, r.punti); D.metri = Math.max(D.metri, r.metri); if (V.perfetti > 1) D.imparato = true;
  G.pacco = impacca({ seme: G.seme, persona: chi.indexOf(D.persona), punti: r.punti, metri: r.metri, giorno: G.modo === 'giorno' ? oggi() : 0, p: G.traccia.p }); if (G.modo === 'giorno' && r.punti > (D.giorno?.punti || 0)) D.giorno = { giorno: oggi(), punti: r.punti, traccia: G.pacco }; salva(); G.r = r; setTimeout(() => ui.fine(r, { rec, nuovi, sfida: G.sfidante, modo: G.modo, scatto: G.scatto }), 900);
}
export function link() { return location.origin + location.pathname + '#s=' + G.pacco; }

// --- eventi del volo ---
const v3 = (h, a = 1) => [...tinta(h).map(v => v * a)];
function eventi() {
  const V = G.V, Q = QUARTIERI[quale(V.s)], gio = G.stato === 'gioco', buzz = n => { if (gio && D.vibra && navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(n); };
  for (const e of V.eventi) {
    if (gio) suono.evento(e, G.serieC); const z = -e.s, pal = [v3(Q.accenti[0], 1.15), v3(Q.accenti[1], 1.15), v3(Q.accenti[2], 1.15), v3(Q.onda, 1.1)];
    switch (e.tipo) {
      case 'campana': { const c = e.c; G.serieC++; sc.ondata(c.x, c.y, c.s, e.grande ? 150 : 92); sc.sprizza(c.x, c.y, -c.s, sc.liv ? 34 : 20, pal, { forza: e.grande ? 24 : 13, misura: .55, dura: 1.3, grav: -5, vz: -V.vs * .35 }); if (e.grande) { sc.lampo = .45; sc.cLampo.set(...tinta(Q.onda)); } if (e.rara) { G.rare++; ui.dico('Campana rara', 'raro', '+15 note'); } buzz(8); break; }
      case 'perfetto': io.capriola(); sc.sprizza(e.x, e.y, z, sc.liv ? 26 : 14, [[1.3, 1.02, .35], [1.3, 1.2, .8]], { forza: 9, misura: .4, dura: .6, grav: 0, vz: -V.vs * .8 }); G.cam.scossa = Math.max(G.cam.scossa, .12); if (gio) ui.dico(e.serie > 1 ? `Perfetto ×${e.serie}` : 'Perfetto', 'oro'); buzz(14); if (gio && V.slancio + e.serie * .1 > G.scattoV && V.t > 3) { G.scattoV = V.slancio + e.serie * .1; G.chiede = V.t + .30; } break;
      case 'lancio': G.serieC = Math.max(0, G.serieC - 1); if (gio && V.guida && V.campane < 6 && e.o < 12) ui.dico('Troppo presto', 'poco'); else if (gio && V.guida && V.campane < 6 && e.o > 60) ui.dico('Troppo tardi', 'poco'); break;
      case 'slancio': suono.liv = e.n; G.slancioMax = Math.max(G.slancioMax, e.n); if (gio) ui.slancio(e.n, true); break; case 'calo': suono.liv = e.n; if (gio) ui.slancio(e.n); break;
      case 'nota': sc.sprizza(e.n.x, e.n.y, -e.n.s, 4, pal, { forza: 5, misura: .32, dura: .45, grav: 0, vz: -V.vs * .7 }); break; case 'accordo': if (gio) ui.dico('Fila completa', 'poco'); break;
      case 'nuvole': G.pulito = Math.max(G.pulito, V.s - G.daPulito); G.daPulito = V.s; sc.sprizza(e.x, 2, z, 60, [v3(Q.nubi[1]), v3(Q.nubi[0])], { forza: 17, misura: 2.6, dura: 1.2, grav: -12, vy: 9, vz: -20, alfa: .8 }); G.cam.scossa = .5; if (gio) ui.dico(e.salvo ? 'Soffio' : 'Nelle nubi', e.salvo ? 'raro' : 'male'); buzz([30, 30, 40]); break;
      case 'urto': G.serieC = 0; G.cam.scossa = .55; sc.sprizza(e.x, e.y, z - 1, 18, [v3('#fff3dc'), v3(Q.muri[0])], { forza: 8, misura: .6, dura: .7, grav: -18 }); buzz(40); break; case 'striscia': sc.sprizza(e.x + e.lato * .7, e.y, z, 14, [[1.3, 1, .7]], { forza: 6, misura: .25, dura: .4, vz: -20 }); break;
      case 'sfiorato': if (gio) ui.dico('Sfiorato', 'poco'); break; case 'telone': sc.sprizza(e.x, e.y, z, 16, pal, { forza: 9, misura: .4, dura: .6 }); io.capriola(); break; case 'cavo': G.cavi++; if (gio) ui.dico('Sul cavo', 'poco'); break;
      case 'atterra': sc.sprizza(e.x, e.y - .6, z, 10, [v3('#fff3dc')], { forza: 5, misura: .5, dura: .5, alfa: .7 }); break;
      case 'quartiere': { suono.quart = quale(V.s + 5); if (gio) { const n = QUARTIERI[quale(V.s + 5)]; ui.cartello(n.nome, n.motto); G.carte++; } break; }
      case 'grande': sc.ondata(e.c.x, e.c.y, e.c.s, 420); sc.lampo = 1.2; sc.cLampo.set(1, .96, .85); for (let k = 0; k < 6; k++) sc.sprizza(e.c.x, e.c.y, -e.c.s - k * 4, 60, pal, { forza: 40, misura: 1, dura: 2.6, grav: -4, vz: -30 }); if (gio) ui.cartello('Grande Campana', 'La città ha ritrovato la sua voce'); G.cam.scossa = .8; break;
      case 'fine': if (gio) fine(); break;
    }
  }
  V.eventi.length = 0;
}

// --- insegnamento: tre passi, solo la prima volta ---
function insegna() {
  const V = G.V; if (!V.guida) return null; const c = V.mira();
  if (V.campane === 0 && !V.premuto) return c && c.s - V.s < 26 ? { t: tocco ? 'Tieni premuto' : 'Tieni premuto spazio o il mouse', v: .12, c } : { t: '', v: 1 };
  if (V.fune && V.campane <= 3) return V.oro ? { t: 'Lascia!', v: V.campane === 1 ? .10 : .30, oro: true } : { t: V.campane === 1 ? 'Aspetta che la fune diventi d’oro' : '', v: 1 };
  if (V.stato === 'aria' && !V.premuto && V.campane >= 2 && V.campane < 4 && !V.planato && V.vy < -8 && !c && V.y < 27) return { t: 'Tieni premuto per planare', v: .3 };
  if (V.campane >= 4 && V.campane < 7) return { t: tocco ? 'Tieni e trascina per sterzare' : 'Sterza con A e D o trascinando', v: 1 };
  if (V.campane >= 8 && V.campane < 10) return { t: 'La Quiete ti segue: non rallentare', v: 1 }; return null;
}

// --- comandi: un dito, il mouse, la tastiera o un controller ---
const dito = () => { let s = 0; for (const d of G.dita.values()) s += d.st; return st(s, -1, 1); };
tela.addEventListener('pointerdown', e => { suono.avvia(); if (e.button > 0) return; e.preventDefault(); try { tela.setPointerCapture(e.pointerId); } catch { } G.dita.set(e.pointerId, { x: e.clientX, st: 0 }); });
tela.addEventListener('pointermove', e => { const d = G.dita.get(e.pointerId); if (!d) return; const R = st(Math.min(innerWidth, innerHeight) * .17, 48, 110); let k = (e.clientX - d.x) / R; if (Math.abs(k) > 1) { d.x = e.clientX - Math.sign(k) * R; k = Math.sign(k); } d.st = Math.abs(k) < .10 ? 0 : k; });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) tela.addEventListener(t, e => G.dita.delete(e.pointerId)); tela.addEventListener('contextmenu', e => e.preventDefault());
const TASTI = { Space: 'p', ArrowUp: 'p', KeyW: 'p', KeyA: 's', ArrowLeft: 's', KeyD: 'd', ArrowRight: 'd' };
addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) { if (G.stato === 'gioco' || G.stato === 'pausa') pausa(G.stato === 'gioco'); else ui.indietro(); } return; } if (G.stato === 'carte' && /^Digit[123]$/.test(e.code)) return ui.carta(+e.code[5] - 1); if (e.target.matches?.('input,button,a') && G.stato !== 'gioco') return; const k = TASTI[e.code]; if (!k) return; e.preventDefault(); suono.avvia(); if (!e.repeat) G.tasti[k] = true; if (!e.repeat && k === 'p' && (G.stato === 'menu' || G.stato === 'fine')) ui.avanti(); });
addEventListener('keyup', e => { const k = TASTI[e.code]; if (k) G.tasti[k] = false; }); addEventListener('blur', () => { rilascia(); pausa(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
let bottone = false; function pad() { const p = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!p) return null; const b = p.buttons[0]?.pressed || p.buttons[7]?.pressed; if (b && !bottone && (G.stato === 'menu' || G.stato === 'fine')) ui.avanti(); bottone = b; return { p: b, st: Math.abs(p.axes[0]) > .2 ? p.axes[0] : p.buttons[14]?.pressed ? -1 : p.buttons[15]?.pressed ? 1 : 0 }; }

function camera(dt, V, x, y, s) {
  const C = G.cam, { cam } = sc, vert = cam.aspect < .8, vel = st((V.v - 24) / 34, 0, 1), k = r => 1 - Math.exp(-dt * r), menu = G.stato === 'menu'; const lon = vert ? 8.2 : 7.0;
  let tx = x * .86, ty = y + 2.1 - st(V.vy, -30, 30) * .045, tz = -s + lon + vel * 1.4; if (menu) { const a = Math.sin(G.ora * .13) * .9; tx = x + Math.sin(a) * 7.5 + (vert ? 0 : 1.5); tz = -s + Math.cos(a) * 7.5; ty = y + 1.2 + Math.sin(G.ora * .21) * 1.2; }
  C.x += (tx - C.x) * k(9); C.y += (ty - C.y) * k(menu ? 5 : 11); C.z = tz; C.y = Math.max(C.y, 3.8); C.rol += (-V.vx * .0075 - C.rol) * k(5); C.scossa *= Math.exp(-dt * 6); const q = D.calmo ? 0 : C.scossa, sh = f => Math.sin(G.ora * f) * q * .5;
  cam.position.set(C.x + sh(61), C.y + sh(53), C.z); cam.up.set(D.calmo ? 0 : Math.sin(C.rol), 1, 0); const sx = menu && !vert ? -2.4 : 0; cam.lookAt(menu ? x + sx : C.x + (x - C.x) * .5 + V.vx * .10, menu ? y + (vert ? -.9 : .4) : C.y + (y - C.y) * .66 - .1, menu ? -s : -s - 13);
  const base = vert ? 80 : 60; C.fov += (base + (D.calmo ? 4 : 17) * vel - (menu ? 12 : 0) - C.fov) * k(4); cam.fov = C.fov; return vel;
}

let mis = 0; function misura() { const w = innerWidth, h = innerHeight; sc.taglia(w, h, Math.min(devicePixelRatio || 1, liv ? 2 : 1.75, Math.sqrt((liv ? 3.7e6 : 1.5e6) / (w * h))) * q.scala); }
addEventListener('resize', misura); misura();
function fotogramma(dt, ora, ms) {
  const V = G.V; if (!V) return; const pg = pad(), s0 = q.scala; q.passo(ms); if (q.scala !== s0) misura(); G.ora += dt; const attivo = G.stato === 'menu' || G.stato === 'gioco' || G.stato === 'fine';
  if (G.stato === 'gioco') { G.com.premi = G.dita.size > 0 || !!G.tasti.p || !!pg?.p; G.com.st = st(dito() + (G.tasti.d ? 1 : 0) - (G.tasti.s ? 1 : 0) + (pg?.st || 0), -1, 1); }
  let vuole = 1; if (G.stato === 'gioco') { const i = insegna(); ui.aiuto(i); if (i) vuole = i.v; } if (G.stato === 'fine') vuole = .25; G.lento += (vuole - G.lento) * (1 - Math.exp(-dt * (vuole < G.lento ? 16 : 5)));
  if (attivo && !(V.finito && G.stato !== 'fine')) {
    G.acc = Math.min(G.acc + dt * G.lento, .08); while (G.acc >= PASSO) { G.acc -= PASSO; G.prima.x = V.x; G.prima.y = V.y; G.prima.s = V.s; if (G.pil) { G.pil.passo(V); V.quiete = V.s - 120; V.passo(G.pil.premi, G.pil.st); } else { V.passo(G.com.premi, G.com.st); G.traccia.passo(V); } if (V.eventi.length) eventi(); if (G.stato === 'carte') break; }
    V.citta.avanza(V.s - 45, V.s + 390); if (V.citta.versione !== G.vers) { G.vers = V.citta.versione; sc.carica(V.citta); }
    if (G.stato === 'menu' && V.s > 3900) nuova(Math.random() * 1e9 | 0, { menu: true });
  }
  const W = G.V, k = G.acc / PASSO, P = G.prima, x = P.x + (W.x - P.x) * k, y = P.y + (W.y - P.y) * k, s = P.s + (W.s - P.s) * k, dv = G.stato === 'fine' || G.stato === 'gioco' || G.stato === 'menu' ? dt * G.lento : 0;
  io.aggiorna(dv, W, x, y, -s, G.ora); if (G.stato === 'fine') G.cam.scossa = 0;
  if (G.sfidante && altro.g.visible) { const p = dove(G.sfidante.p, W.t); if (p) { altro.aggiorna(dv, { stato: p.vy < 20 && p.vy > -10 && p.y < 26 ? 'fune' : 'aria', fune: { c: { x: p.x, y: p.y + 12, s: p.s } }, vx: p.vx, vy: p.vy, vs: p.vs, s: p.s, plana: false }, p.x, p.y, -p.s, G.ora); altro.g.visible = true; G.scarto = W.s - p.s; } else { altro.g.visible = false; G.scarto = null; } }
  const vel = camera(dt * (attivo ? 1 : 0), W, x, y, s), dist = W.distacco, qu = G.stato === 'menu' ? 0 : W.finito ? 1 : st(1 - (dist - 6) / 52, 0, 1); G.qv = (G.qv || 0) + (qu - (G.qv || 0)) * (1 - Math.exp(-dt * (W.finito ? 1.6 : 4)));
  const m = G.stato === 'gioco' && !W.fune ? W.mira() : null, u = sc.uM; if (m) { const X = W.posCampana(m); u.dove.value.set(X, m.y - .3, -m.s); G.mr = G.mr === undefined || G.mc !== m ? 5.5 : G.mr + (2.7 - G.mr) * (1 - Math.exp(-dt * 11)); G.mc = m; u.raggio.value = G.mr; u.c.value.set(1, 1, 1, .95); } else { u.c.value.w = 0; G.mc = null; }
  q.inizio(); sc.disegna(dv, W, { ora: G.ora, vel: D.calmo ? vel * .25 : vel, quiete: G.qv, sfondo: G.stato === 'menu' || G.stato === 'gioco' ? 0 : 1 }); q.fine();
  if (G.stato === 'gioco' && G.chiede && W.t > G.chiede) { const p = sc.punto(G.V.x, G.V.y, -G.V.s); if (Math.abs(p.x) < .8 && Math.abs(p.y) < .85 && Math.abs(sc.cam.position.z + G.V.s) < 24) { G.chiede = 0; G.scatto = ui.foto(tela, p.x / 2 + .5, .5 - p.y / 2); } }
  suono.segui(G.stato === 'gioco' ? vel : 0, G.stato === 'gioco' ? G.qv * .8 : 0); if (G.stato === 'gioco') { ui.quadro(W, G);
    if (G.carte && W.stato === 'aria' && !W.fune && !W.plana && W.vy > 2 && !W.finito) { G.carte--; const o = pesca(W.poteri, G.carteCaso); if (o.length) { G.stato = 'carte'; ui.carte(o, W.poteri, QUARTIERI[quale(W.s + 5)]); } } }
}
const ui = new Schermo(G, { menu, gioca, pausa, scegli, salva, vesti, link });
function daLink() { if (!location.hash.startsWith('#s=')) return false; const s = spacchetta(location.hash.slice(3)); history.replaceState(null, '', location.pathname + location.search); if (!s) { ui.avviso('Questo link di sfida non è valido.'); return false; } ui.sfida(s); return true; }
suono.volume(D.musica, D.effetti); vesti(); menu(); daLink(); addEventListener('hashchange', daLink); if (arg.has('prova')) { window.G = G; window.SC = sc; window.UI = ui; window.IO = io; }
ciclo(fotogramma, { massimo: .05 }); $('carica').remove();
