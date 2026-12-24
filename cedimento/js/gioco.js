// Cedimento: menu, comandi, strumenti, incarichi e rivedi. La fisica gira in lavoratore.js.
import * as THREE from './vendor/three.module.js';
import { ciclo } from './motore/ciclo.js';
import { archivio } from './motore/salva.js';
import { comandi } from './motore/comandi.js';
import { OPERE, opera, costruisci, terrenoDi } from './opere/indice.js';
import { spacca } from './precarico.js';
import { Mondo } from './fisica.js';
import { LIVELLI, STRUMENTI, costoCarica, testoPar, testoExtra } from './livelli.js';
import { Audio3 } from './audio.js';

const $ = id => document.getElementById(id), n1 = (v, d = 0) => v.toLocaleString('it-IT', { maximumFractionDigits: d, minimumFractionDigits: d }), telefono = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
const salva = archivio('cedimento-v1', { stelle: {}, qualita: telefono ? 0 : 2, audio: true, visto: false }), D = salva.dati, audio = new Audio3(); audio.volume = D.audio ? 1 : 0;
let vista = null, lab = false, P = null, lavora = null, ora = 0;

// ---------- menu ----------
const ICONE = { cariche: 'M8 11h4v13H8zM14 11h4v13h-4zM20 11h4v13h-4zM7 15h18M7 20h18M16 11c0-5 3-6 6-6', razzo: 'M4 20l14-10 6-1-3 5-13 10zM8 24l-3 3M22 9l4-4', obice: 'M4 24h20M9 24a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 17L26 7M10 14l3 4', sfera: 'M14 3v9M14 12a8 8 0 1 0 .1 0M10 17a5 5 0 0 1 4-2', peso: 'M7 26l2-14h10l2 14zM11 12a3.5 3.5 0 1 1 6 0', sisma: 'M2 15h5l3-9 4 18 4-14 2 5h6', vento: 'M3 11h14a4 4 0 1 0-4-4M3 16h19a4 4 0 1 1-4 4M3 21h9', piena: 'M2 12c4-4 6 4 10 0s6 4 10 0 3 0 4 0M2 18c4-4 6 4 10 0s6 4 10 0M2 24c4-4 6 4 10 0s6 4 10 0', fuoco: 'M14 3c1 6 7 8 7 14a7 7 0 0 1-14 0c0-3 2-4 3-7 2 2 2 3 2 4 2-3 3-7 2-11z' };
const sagome = {};
function sagoma(id) { // profilo disegnato dai blocchi veri dell'opera
  if (sagome[id]) return sagome[id]; const { o, d } = costruisci(id), B = d.blocchi.filter(b => !(b.fl & 9) && (id !== 'colosseo' || b.c[2] > 0 && Math.hypot(b.c[0] / 92, b.c[2] / 75) > .86)), prof = o.tipo !== 'ponte' && id !== 'flatiron' ? 0 : id === 'flatiron' ? 2 : 0; let a = [1e9, 1e9], c = [-1e9, -1e9]; const R = B.map(b => { const q = b.q, e = [0, 1].map(k => { const ax = k ? 1 : prof, m = [[1 - 2 * (q[1] ** 2 + q[2] ** 2), 2 * (q[0] * q[1] - q[2] * q[3]), 2 * (q[0] * q[2] + q[1] * q[3])], [2 * (q[0] * q[1] + q[2] * q[3]), 1 - 2 * (q[0] ** 2 + q[2] ** 2), 2 * (q[1] * q[2] - q[0] * q[3])], [2 * (q[0] * q[2] - q[1] * q[3]), 2 * (q[1] * q[2] + q[0] * q[3]), 1 - 2 * (q[0] ** 2 + q[1] ** 2)]][ax]; return m.reduce((s, v, i) => s + Math.abs(v) * b.h[i], 0); }); return [b.c[prof], b.c[1], ...e]; });
  for (const r of R) for (const k of [0, 1]) { a[k] = Math.min(a[k], r[k] - r[k + 2]); c[k] = Math.max(c[k], r[k] + r[k + 2]); } const cx = (a[0] + c[0]) / 2, W = o.tipo === 'ponte' ? Math.min(c[0] - a[0], (c[1] - a[1]) * 7) : c[0] - a[0], s = Math.min(74 / W, 62 / (c[1] - Math.min(0, a[1]))), sy = o.tipo === 'ponte' ? Math.min(62 / (c[1] - a[1]), s * 2.2) : s; const f = v => v.toFixed(1); let p = '', buchi = ''; const vis = new Set();
  for (const r of R) { const x = 37 + (r[0] - cx - r[2]) * s, y = 64 - (r[1] - Math.max(0, Math.min(a[1], 20)) + r[3]) * sy, w = Math.max(.7, 2 * r[2] * s), h = Math.max(.7, 2 * r[3] * sy); if (x > 75 || x + w < -1) continue; const t = `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`; if (!vis.has(t)) { vis.add(t); p += t; } if (id === 'colosseo' && w > 1.4 && r[1] < 36) buchi += `M${f(x + w * .28)} ${f(y + h * .3)}h${f(w * .44)}v${f(h * .7)}h${f(-w * .44)}z`; }
  let l = ''; for (const e of d.aste) { const X = v => f(37 + (v[prof] - cx) * s), Y = v => f(64 - (v[1] - Math.max(0, Math.min(a[1], 20))) * sy), t = `M${X(e.pa)} ${Y(e.pa)}L${X(e.pb)} ${Y(e.pb)}`; if (!vis.has(t)) { vis.add(t); l += t; } } return sagome[id] = `<svg viewBox="0 0 74 66" aria-hidden="true"><path d="${p}"/><path d="${buchi}" style="fill:var(--nero)"/><path d="${l}" stroke="currentColor" stroke-width=".5" fill="none"/></svg>`;
}
const stelle = n => `<span class="stelle" aria-label="${n} stelle su 3">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`, GRADI = ['', 'Facile', 'Media', 'Impegnativa', 'Difficile', 'Estrema'];
function menu() {
  chiudi(); $('gioco').hidden = $('esito').hidden = true; $('menu').hidden = false; document.title = 'Cedimento · Sala Zero'; $('m-sfide').setAttribute('aria-pressed', !lab); $('m-lab').setAttribute('aria-pressed', lab); $('s-qual').value = D.qualita;
  $('elenco').innerHTML = LIVELLI.map((l, k) => { const o = opera(l.id); return `<li><button data-id="${l.id}">${sagoma(l.id)}<span><b>${o.nome}</b><small>${o.luogo}, ${o.anno}</small><small>${lab ? n1(o.altezza) + ' m di altezza' : GRADI[o.difficolta]}</small></span>${lab ? '' : stelle(D.stelle[l.id]?.length || 0)}</button></li>`; }).join('');
}
$('elenco').addEventListener('click', e => { const b = e.target.closest('button'); if (b) apri(b.dataset.id); });
$('m-sfide').onclick = () => { lab = false; menu(); }; $('m-lab').onclick = () => { lab = true; menu(); }; $('s-qual').onchange = e => { D.qualita = +e.target.value; salva.scrivi(); if (vista) { vista.libera(); vista.r.dispose(); vista = null; const c = $('scena'), k = c.cloneNode(); c.replaceWith(k); tasti(k); } };
$('b-come').onclick = () => { $('come').hidden = false; $('c-chiudi').focus(); }; $('c-chiudi').onclick = () => { $('come').hidden = true; };

// ---------- partita ----------
async function apri(id) {
  audio.avvia(); chiudi(); $('menu').hidden = $('esito').hidden = true; $('velo').classList.remove('via'); const o = opera(id); $('v-nome').textContent = o.nome; $('v-stato').textContent = 'Preparo la struttura…'; await new Promise(r => setTimeout(r, 40));
  if (!vista) { const { Vista } = await import('./scena/vista.js'); try { vista = new Vista($('scena'), D.qualita); } catch (e) { $('v-stato').textContent = 'Questo dispositivo non offre WebGL2, che serve per la scena.'; throw e; } }
  const { C, d } = costruisci(id, true), liv = LIVELLI.find(l => l.id === id); let dati = null; try { const r = await fetch(`dati/${id}.bin`); if (r.ok) dati = spacca(await r.arrayBuffer(), d); } catch { /* senza file si calcola */ }
  const p = P = { id, o, C, d, liv, dati, terreno: terrenoDi(o), str: null, val: {}, rit: 150, mire: [], punto: null, speso: 0, azioni: 0, t: 0, misure: null, attesa: false, da: 0, effDt: 0, finito: false, sforzi: false, pausa: false, vel: 1, nastro: [], tuttiEventi: [], rivedi: null, proiettili: [], vento: 0, partito: false, quieto: 0, via: false, fuochi: [], generazione: 0 };
  lavora = new Worker(new URL('./lavoratore.js', import.meta.url), { type: 'module' }); lavora.onmessage = e => P === p && messaggio(e.data); lavora.onerror = e => { $('v-stato').textContent = 'Errore nel calcolo: ' + e.message; };
  p.d.precarico = dati; p.mira = attrezzi(p); lavora.postMessage({ tipo: 'carica', id, auto: o.tipo === 'ponte' ? 26 : 0, dati });
}
function attrezzi(p) { // copia ferma dell'opera: serve a sapere quanta carica chiede ogni elemento
  const { d } = costruisci(p.id); d.precarico = p.dati; const m = new Mondo(d); return m;
}
function chiudi() { lavora?.terminate(); lavora = null; P = null; }
function messaggio(m) {
  const p = P; if (m.tipo === 'errore') { console.error(m.testo); avviso('Errore nel calcolo. Ricomincia.'); return; }
  if (m.tipo === 'pronto') { p.pronto = m; vista.misura(); vista.carica(p.o, p.C, p.d, m, p.terreno); segni(p); p.misure = m.misure; p.massa = m.massa; interfaccia(); inquadra(true); vista.disegna(0, ora); $('gioco').hidden = false; $('velo').classList.add('via'); document.title = p.o.nome + ' · Cedimento'; if (!lab) avviso(p.liv.testo, 7); else avviso(p.o.nota, 6); return; }
  if (m.tipo === 'nuovo') { vista.oggetto(m.cosa, m.i, m.r, m.h); return; }
  p.attesa = false; p.ms = m.ms; p.t = m.t; p.effDt += m.dt; p.misure = m.misure; p.vivo = m.vivo; registra(p, m); if (!p.rivedi) mostra(p, m.stato, m.eventi, m.rotte); valuta(p, m.dt);
}
function mostra(p, stato, eventi, rotte) { vista.applica(stato); for (const e of rotte) vista.aste.spezza(e, stato); const c = vista.cam.position; for (const e of eventi) { if (e[0] === 'd') e[6] = e[6]; vista.eff.evento(e); audio.evento(e, c); } }
function registra(p, m) { if (!p.partito) return; const passo = D.qualita ? 1 / 30 : 1 / 15; if (m.eventi.length || m.rotte.length) p.tuttiEventi.push({ t: m.t, e: m.eventi.map(e => [...e]), r: m.rotte }); if (p.nastro.length && m.t - p.nastro.at(-1).t < passo) return; if (p.nastro.length < (D.qualita ? 1000 : 400)) p.nastro.push({ t: m.t, s: m.stato }); if (p.nastro.length === 20) $('b-rivedi').disabled = false; }

// ---------- scelta del punto: raggio contro i blocchi veri ----------
const ray = new THREE.Raycaster(), v3 = () => new THREE.Vector3(), qI = new THREE.Quaternion(), vo = v3(), vd = v3();
// oltre: distanza da superare, per scegliere gli elementi dietro a quello già toccato.
function colpisci(px, py, aste = true, oltre = -1) {
  const p = P, S = vista.dati, H = p.d.blocchi, r = $('scena').getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((px - r.left) / r.width * 2 - 1, 1 - (py - r.top) / r.height * 2), vista.cam); const O = ray.ray.origin, Dr = ray.ray.direction; let best = 1e9, chi = null;
  for (let i = 0; i < H.length; i++) { const o = i * 12, b = H[i]; if (!S[o + 3]) continue; const R = Math.hypot(...b.h); vo.set(O.x - S[o], O.y - S[o + 1], O.z - S[o + 2]); const t0 = -vo.dot(Dr); if (t0 < -R || vo.lengthSq() - t0 * t0 > R * R) continue; qI.set(-S[o + 4], -S[o + 5], -S[o + 6], S[o + 7]); vo.applyQuaternion(qI); vd.copy(Dr).applyQuaternion(qI); let a = 0, c = 1e9, ok = true; const h = [b.h[0] * S[o + 3], b.h[1] * S[o + 8], b.h[2] * S[o + 9]], X = [vo.x, vo.y, vo.z], Y = [vd.x, vd.y, vd.z]; for (let k = 0; k < 3 && ok; k++) { const g = Math.max(h[k], oltre < 0 ? .35 : Math.max(.35, t0 * (telefono ? .013 : .007))); if (Math.abs(Y[k]) < 1e-9) { if (Math.abs(X[k]) > g) ok = false; continue; } let u = (-g - X[k]) / Y[k], w = (g - X[k]) / Y[k]; if (u > w) [u, w] = [w, u]; a = Math.max(a, u); c = Math.min(c, w); if (a > c) ok = false; } if (ok && a < best && a > oltre) { best = a; chi = { i, d: a }; } }
  if (aste) { const E = vista.aste, q = E.p, A = v3(), B = v3(), M = v3(), N = v3(); for (let e = 0; e < E.n; e++) { if (!E.vive[e]) continue; const a = E.a[e]; E.estremo(S, a.i, 0, 2 * e, q, 0); E.estremo(S, a.j, 0, 2 * e + 1, q, 3); A.set(q[0], q[1], q[2]); B.set(q[3], q[4], q[5]); const d2 = ray.ray.distanceSqToSegment(A, B, M, N), dd = M.distanceTo(O), tol = Math.max(a.r, dd * (telefono ? .018 : .009)); if (d2 < tol * tol && dd < best - (a.cavo ? -.5 : 0)) { best = dd; chi = { e, d: dd, p: N.clone() }; } } }
  const g = p.terreno; let tT = null; for (let t = 2, dt = 2; t < Math.min(best, 4000); t += dt, dt = Math.max(1.5, t * .012)) if (O.y + Dr.y * t < g(O.x + Dr.x * t, O.z + Dr.z * t)) { tT = t; break; } if (tT !== null && tT < best) { best = tT; chi = { suolo: true, d: tT }; }
  if (!chi) return null; const pt = O.clone().addScaledVector(Dr, best); return { ...chi, p: chi.p || pt, n: Dr.clone() };
}
let gSegni = null; function segni(p) { gSegni = new THREE.Group(); vista.S.add(gSegni); }
const mSeg = new THREE.LineBasicMaterial({ color: new THREE.Color(3, 1.7, 0), depthTest: false, transparent: true }), mCar = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.1, 0), depthTest: false, transparent: true });
function disegnaSegni() {
  const p = P; for (const c of [...gSegni.children]) { c.geometry.dispose(); gSegni.remove(c); } if (p.rivedi) return; const S = vista.dati;
  if (p.str === 'cariche') for (const m of p.mire) { if (m.e != null) { const a = p.C.aste[m.e], M = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mCar); M.position.copy(m.p); M.userData.px = 6; M.renderOrder = 20; gSegni.add(M); continue; } const b = p.d.blocchi[m.i], o = m.i * 12, g = new THREE.EdgesGeometry(new THREE.BoxGeometry(b.h[0] * 2.06, b.h[1] * 2.06, b.h[2] * 2.06)), L = new THREE.LineSegments(g, mSeg); L.position.set(S[o], S[o + 1], S[o + 2]); L.quaternion.set(S[o + 4], S[o + 5], S[o + 6], S[o + 7]); L.renderOrder = 20; gSegni.add(L); const M = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mCar); M.position.copy(L.position); M.userData.px = 5; M.renderOrder = 21; gSegni.add(M); }
  else if (p.punto && STRUMENTI[p.str]?.mira === 'punto') { const M = new THREE.Mesh(new THREE.RingGeometry(.72, 1, 40), mCar); M.position.copy(p.punto.p); M.userData.px = 17; M.userData.gira = true; M.renderOrder = 21; const K = new THREE.Mesh(new THREE.CircleGeometry(.16, 16), mCar); K.position.copy(M.position); K.userData = { px: 17, gira: true }; K.renderOrder = 21; gSegni.add(M, K); }
}

// ---------- interfaccia ----------
const extraOk = p => { const x = p.liv.extra; return x.t === 'vicini' ? (p.misure?.vicini || 0) <= x.v : p.azioni <= x.v; };
function interfaccia() {
  const p = P, o = p.o; $('t-nome').textContent = o.nome; $('t-luogo').textContent = `${o.luogo} · ${n1(o.altezza)} m · ${o.materiale}`; const ids = lab ? Object.keys(STRUMENTI).filter(k => !o.senza?.includes(k) && (!STRUMENTI[k].ponte || o.tipo === 'ponte' && o.id !== 'millau')) : p.liv.strumenti; p.ids = ids;
  $('strumenti').innerHTML = ids.map(k => `<button data-k="${k}" aria-pressed="false"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="${ICONE[k]}"/></svg>${STRUMENTI[k].nome}</button>`).join(''); for (const k of ids) p.val[k] = p.val[k] ?? STRUMENTI[k].par.base; $('b-rivedi').disabled = true; $('b-sforzi').setAttribute('aria-pressed', false); vista.uSforzo.value = 0; $('b-audio').setAttribute('aria-pressed', D.audio); $('b-pausa').textContent = 'Pausa'; $('b-lento').textContent = 'Velocità 1×'; $('b-rivedi').textContent = 'Rivedi'; scegli(ids[0]); obiettivi();
}
function scegli(k) {
  const p = P; if (!p || !p.ids.includes(k)) return; if (p.str !== k) { p.mire = p.mire.filter(() => k === 'cariche'); p.punto = STRUMENTI[k].mira === 'punto' ? p.punto : null; } p.str = k; const s = STRUMENTI[k], r = $('r-par'); for (const b of $('strumenti').children) b.setAttribute('aria-pressed', b.dataset.k === k);
  $('r-testo').textContent = s.testo; $('r-nome').textContent = s.par.nome; Object.assign(r, { min: s.par.min, max: s.par.max, step: s.par.passo }); r.value = p.val[k]; $('r-carichi').hidden = k !== 'cariche'; $('r-rit').value = p.rit; regola(); disegnaSegni();
}
const kgDi = (p, m) => (m.e != null ? p.mira.bisognoAsta(m.e) : p.mira.bisogno(m.i)) * p.val.cariche / 100;
function costo(p) { if (p.str === 'cariche') return p.mire.reduce((s, m) => s + costoCarica(kgDi(p, m)), 0); return STRUMENTI[p.str].costo(p.val[p.str]); }
function regola() {
  const p = P, s = STRUMENTI[p.str], v = p.val[p.str], c = Math.round(costo(p)); $('r-val').textContent = testoPar(s, v); $('o-rit').textContent = n1(p.rit) + ' ms'; const mancaPunto = s.mira === 'punto' ? !p.punto : s.mira === 'elemento' ? !p.mire.length : false, resta = lab ? 1e9 : p.liv.budget * 2 - p.speso; $('b-piano').hidden = p.str !== 'cariche' || p.mire.at(-1)?.i == null; $('b-togli').hidden = p.str !== 'cariche' || !p.mire.length;
  let t = 'Applica'; if (p.str === 'cariche') t = p.mire.length ? `Fai brillare ${p.mire.length === 1 ? 'la carica' : p.mire.length + ' cariche'} (${n1(p.mire.reduce((q, m) => q + kgDi(p, m), 0))} kg)` : 'Tocca un elemento'; else if (mancaPunto) t = 'Tocca il punto'; if (!mancaPunto && !lab) t += ` · ${c}`; const caro = c > resta; if (caro) t = `Costa ${c}, restano ${Math.max(0, Math.round(resta))}`; $('b-applica').textContent = t; $('b-applica').disabled = mancaPunto || caro || !!p.rivedi || p.finito;
}
let uObb = '';
function obiettivi() {
  const p = P, m = p.misure || { quota: 0 }, q = Math.max(0, m.quota); let h; if (lab) h = `<div class="pieno"><span>Crollo</span><b>${n1(q * 100)}%</b></div><div><span>Altezza rimasta</span><b>${n1(Math.max(0, m.cima ?? p.o.altezza))} m</b></div><div><span>Rotture</span><b>${n1(m.rotture || 0)}</b></div><div><span>Energia liberata</span><b>${energia(m.energia || 0)}</b></div>`;
  else { const M = p.liv.meta, fatto = q >= M; h = `<div class="pieno ${fatto ? 'si' : ''}"><span>Crollo richiesto ${n1(M * 100)}%</span><b>${n1(q * 100)}%</b></div><span class="mis pieno"><u style="width:${Math.min(100, q * 100)}%"></u><s style="left:${M * 100}%"></s></span><div class="${p.speso > p.liv.budget ? 'no' : ''}"><span>Bilancio</span><b>${n1(p.speso)} / ${p.liv.budget}</b></div><div class="${extraOk(p) ? '' : 'no'}"><span>${testoExtra(p.liv.extra)}</span><b>${p.liv.extra.t === 'vicini' ? n1((m.vicini || 0) * 100) + '%' : p.azioni}</b></div>`; } if (h !== uObb) $('obiettivi').innerHTML = uObb = h;
}
const energia = j => j > 1e12 ? n1(j / 1e12, 1) + ' TJ' : j > 1e9 ? n1(j / 1e9, j < 1e10 ? 1 : 0) + ' GJ' : n1(j / 1e6) + ' MJ';
let tAvv = 0; function avviso(t, s = 3) { $('avviso').textContent = t; $('avviso').classList.add('on'); tAvv = s; }

function applicaStrumento() {
  const p = P; if (!p || $('b-applica').disabled) return; const k = p.str, v = p.val[k], pt = p.punto?.p; if (p.pausa) pausa(); p.speso += Math.round(costo(p)); p.azioni++; if (!p.partito) { p.partito = true; p.nastro = [{ t: p.t, s: vista.dati.slice() }]; } p.quieto = 0; p.ultima = p.t; const dir = vista.cam.getWorldDirection(v3());
  const manda = m => lavora.postMessage(m), tiro = (da, a, vel, poi, grav = 0) => p.proiettili.push({ da: da.clone(), p: da.clone(), a: a.clone(), t: 0, T: da.distanceTo(a) / vel, poi, grav, M: razzo() });
  if (k === 'cariche') { manda({ tipo: 'cariche', lista: p.mire.map((m, i) => ({ i: m.i, e: m.e, W: kgDi(p, m), ritardo: .05 + i * p.rit / 1000 })) }); p.mire = []; }
  else if (k === 'razzo') { const n = p.punto.n, da = vista.cam.position.clone().addScaledVector(n, 3).add(v3().setFromMatrixColumn(vista.cam.matrixWorld, 0).multiplyScalar(1.6)); da.y -= 1; tiro(da, pt, 230, () => manda({ tipo: 'esplodi', p: [pt.x, pt.y, pt.z], W: v, taglio: 1.8 })); }
  else if (k === 'obice') for (let i = 0; i < v; i++) { const a = pt.clone().add(v3().set((Math.random() - .5), 0, (Math.random() - .5)).multiplyScalar(i ? 14 : 0)), da = a.clone().add(v3().set(-dir.x * 260, 420, -dir.z * 260)), h = a.clone(); tiro(da, h, 330 - i * 9, () => manda({ tipo: 'esplodi', p: [h.x, h.y, h.z], W: 43, taglio: 1.4 })); p.proiettili.at(-1).attesa = i * .22; }
  else if (k === 'sfera') { const r = Math.cbrt(v * 1000 / 7850 / 4.189), n = p.punto.n, o = v3().set(n.x, Math.min(0, n.y * .3), n.z).normalize(), da = pt.clone().addScaledVector(o, -45); da.y = Math.max(da.y + 9.81 * .5 * 1.5 * 1.5, p.terreno(da.x, da.z) + r + 1); const T = 45 / 30, V = pt.clone().sub(da).divideScalar(T); V.y += 9.81 * T / 2; manda({ tipo: 'sfera', p: [da.x, da.y, da.z], v: [V.x, V.y, V.z], massa: v * 1000, r }); }
  else if (k === 'peso') { const V = v * 1000 / 7850, l = Math.cbrt(V / 2.2), h = [l * .95, Math.max(.4, V / (l * 1.9) / (l * 1.9) / 2), l * .95]; let y = -1e9; const S = vista.dati; p.d.blocchi.forEach((b, i) => { const o = i * 12; if (S[o + 3] && Math.abs(S[o] - pt.x) < b.h[0] + h[0] && Math.abs(S[o + 2] - pt.z) < b.h[2] + h[2] && S[o + 1] < pt.y + 6 + b.h[1]) y = Math.max(y, S[o + 1] + b.h[1]); }); manda({ tipo: 'peso', p: [pt.x, Math.max(y, pt.y) + h[1] + .5, pt.z], massa: v * 1000, h }); }
  else if (k === 'sisma') { manda({ tipo: 'sisma', pga: v / 100, durata: 14, periodo: p.o.altezza > 200 ? 1.6 : .7 }); p.sisma = { t: 14, f: v / 100 }; }
  else if (k === 'vento') { manda({ tipo: 'vento', v: v <= STRUMENTI.vento.par.min ? 0 : v, dir: [0, 0, 1] }); p.vento = v <= STRUMENTI.vento.par.min ? 0 : v; }
  else if (k === 'piena') { manda({ tipo: 'piena', v, quota: (p.o.acqua || 0) + 8, dir: [0, 0, 1], letto: { fondo: p.o.fondo, larghezza: p.o.larghezza, fondazione: p.o.fondazione } }); p.piena = 8; }
  else if (k === 'fuoco') { manda({ tipo: 'incendio', p: [pt.x, pt.y, pt.z], raggio: v }); p.fuochi.push({ p: pt.clone().addScaledVector(p.punto.n, 1.5), n: p.punto.n.clone(), r: v }); }
  if (navigator.vibrate) navigator.vibrate(20); disegnaSegni(); regola(); obiettivi();
}
const mRaz = new THREE.MeshStandardMaterial({ color: '#3b4034', roughness: .5 }); function razzo() { const M = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, 1.3, 10).rotateX(Math.PI / 2), mRaz); M.scale.setScalar(1.6); vista.S.add(M); return M; }
function proiettili(p, dt) { for (const q of p.proiettili) { if (q.attesa > 0) { q.attesa -= dt; q.M.visible = false; continue; } q.M.visible = true; q.t += dt; const f = Math.min(1, q.t / q.T); q.M.position.lerpVectors(q.da, q.a, f); q.M.lookAt(q.a); const c = q.M.position; vista.eff.sbuffa(c.x, c.y, c.z, 0, .4, 0, .3, .5, 1.6, [.7, .7, .7], .5); vista.eff.sbuffa(c.x, c.y, c.z, 0, 0, 0, .35, .1, .08, [.2, .1, .05], .9, 1.1); if (f >= 1) { q.poi(); q.fine = true; vista.S.remove(q.M); q.M.geometry.dispose(); } } p.proiettili = p.proiettili.filter(q => !q.fine); }

// ---------- esito ----------
function valuta(p, dt) {
  obiettivi(); if (!p.partito || p.finito || p.rivedi) return; if (p.misure.quota > .02 && !p.via) p.via = true; const mosso = p.misure.agit > .35 && p.vivo || p.proiettili.length || p.t - p.ultima < 2.5; p.quieto = mosso ? 0 : p.quieto + dt; if (lab) return; const q = p.misure.quota, ok = q >= p.liv.meta;
  if (ok && (p.quieto > 1.5 || p.t - (p.tOk ??= p.t) > 16)) fine(p, true); else if (!ok && p.quieto > 2 && p.liv.budget * 2 - p.speso < 4) fine(p, false);
}
function fine(p, ok) {
  p.finito = true; const s = []; if (ok) { s.push('m'); if (p.speso <= p.liv.budget) s.push('b'); if (extraOk(p)) s.push('x'); const prima = D.stelle[p.id] || []; if (s.length > prima.length) { D.stelle[p.id] = s; salva.scrivi(); } } const m = p.misure, x = p.liv.extra;
  $('e-titolo').textContent = ok ? `${p.o.nome} ${/^(Torre|Transamerica|Statua|Mole|Casa|Basilica)/.test(p.o.nome) ? 'demolita' : 'demolito'}` : 'Bilancio finito, l’opera è ancora in piedi';
  $('e-voci').innerHTML = [['m', `Crollo almeno ${n1(p.liv.meta * 100)}%`, n1(m.quota * 100) + '%'], ['b', `Bilancio entro ${p.liv.budget}`, n1(p.speso)], ['x', testoExtra(x), x.t === 'vicini' ? n1(m.vicini * 100) + '% di danno' : `${p.azioni}`]].map(([k, a, b]) => `<li class="${s.includes(k) ? 'si' : ''}">${''}<span>${a}</span><b>${b}</b></li>`).join('');
  $('e-misure').textContent = `Energia liberata ${energia(m.energia)}, come ${n1(m.energia / 4.184e9, m.energia < 4e10 ? 1 : 0)} tonnellate di tritolo. ${n1(m.rotture)} collegamenti spezzati${m.cadute ? `, ${m.cadute} auto cadute` : ''}.`; $('e-nota').textContent = p.o.nota; const k = LIVELLI.indexOf(p.liv); $('e-avanti').hidden = !ok || k === LIVELLI.length - 1; $('e-rivedi').disabled = p.nastro.length < 10; $('esito').hidden = false; regola();
}
$('e-ripeti').onclick = () => ricomincia(); $('e-avanti').onclick = () => apri(LIVELLI[LIVELLI.indexOf(P.liv) + 1].id); $('e-rivedi').onclick = () => { $('esito').hidden = true; rivedi(); };
function ricomincia() { const p = P; if (!p?.pronto) return; $('esito').hidden = true; for (const q of p.proiettili) vista.S.remove(q.M); vista.togliOggetti(); vista.eff.azzera(); vista.aste.ripristina(); p.fuochi = []; lavora.terminate(); lavora = new Worker(new URL('./lavoratore.js', import.meta.url), { type: 'module' }); const n = P = { ...p, val: p.val, mire: [], punto: null, speso: 0, azioni: 0, t: 0, attesa: true, effDt: 0, finito: false, pausa: false, vel: 1, nastro: [], tuttiEventi: [], rivedi: null, proiettili: [], vento: 0, partito: false, quieto: 0, via: false, tOk: undefined, piena: 0, sisma: null }; const str = p.str;
  lavora.onmessage = e => { if (P !== n) return; if (e.data.tipo === 'pronto') { n.attesa = false; n.misure = e.data.misure; vista.applica(e.data.stato); interfaccia(); scegli(str); for (const x of vista.mezzi.eli) { x.r = x.r0; x.y = x.y0; } if (vista.amb.mAcqua) vista.amb.mAcqua.position.y = vista.amb.liv; } else messaggio(e.data); }; lavora.postMessage({ tipo: 'carica', id: n.id, auto: n.o.tipo === 'ponte' ? 26 : 0, dati: n.dati }); }

// ---------- rivedi: il nastro registrato, a rallentatore, da tre punti di vista ----------
function rivedi() { const p = P; if (!p || p.nastro.length < 10) return; if (p.rivedi) { fermaRivedi(); return; } vista.eff.azzera(); vista.aste.ripristina(); p.rivedi = { t: p.nastro[0].t, k: 0, ev: 0, buf: new Float32Array(vista.dati.length), cam: { ...cam }, giro: 0 }; $('b-rivedi').textContent = 'Fine rivedi'; disegnaSegni(); regola(); avviso('Rivedi a metà velocità', 2); }
function fermaRivedi() { const p = P, r = p.rivedi; p.rivedi = null; Object.assign(cam, r.cam); vista.applica(p.nastro.at(-1).s); $('b-rivedi').textContent = 'Rivedi'; if (p.finito) $('esito').hidden = false; regola(); }
function passoRivedi(p, dt) {
  const r = p.rivedi, N = p.nastro; r.t += dt; while (r.k < N.length - 2 && N[r.k + 1].t < r.t) r.k++; const a = N[r.k], b = N[r.k + 1], f = Math.max(0, Math.min(1, (r.t - a.t) / (b.t - a.t || 1))), A = a.s, B = b.s, o = r.buf; for (let i = 0; i < o.length; i += 12) { const s = A[i + 4] * B[i + 4] + A[i + 5] * B[i + 5] + A[i + 6] * B[i + 6] + A[i + 7] * B[i + 7] < 0 ? -1 : 1; for (let k = 0; k < 12; k++) o[i + k] = k > 3 && k < 8 ? A[i + k] * (1 - f) + B[i + k] * f * s : A[i + k] + (B[i + k] - A[i + k]) * f; const l = 1 / (Math.hypot(o[i + 4], o[i + 5], o[i + 6], o[i + 7]) || 1); for (let k = 4; k < 8; k++) o[i + k] *= l; if (!A[i + 3] || !B[i + 3]) { o[i + 3] = A[i + 3]; o[i + 8] = A[i + 8]; o[i + 9] = A[i + 9]; } }
  vista.applica(o); const E = p.tuttiEventi; while (r.ev < E.length && E[r.ev].t <= r.t) { const q = E[r.ev++]; for (const e of q.r) vista.aste.spezza(e, o); for (const e of q.e) { vista.eff.evento(e); audio.evento(e, vista.cam.position); } } const T = N.at(-1).t - N[0].t, u = (r.t - N[0].t) / T; r.giro = u; cam.az += dt * .09; if (u >= 1) fermaRivedi();
}

// ---------- inquadratura ----------
const cam = { az: .7, el: .18, d: 200, x: 0, y: 40, z: 0, modo: 0 }, camV = { ...cam };
function inquadra(subito) { const p = P, b = vista.box, o = p.o, ponte = o.tipo === 'ponte', H = b[3], strette = vista.cam.aspect < 1 ? 1.75 : 1; cam.modo = 0; const W = ponte ? Math.min(b[1] - b[0], H * 6.5) : Math.hypot(b[1] - b[0], b[5] - b[4]); Object.assign(cam, { x: ponte && o.id !== 'towerbridge' && o.id !== 'pontdugard' && o.id !== 'luisI' && o.id !== 'sydney' ? b[0] * .42 : (b[0] + b[1]) / 2, y: ponte ? H * .42 : H * .5, z: (b[4] + b[5]) / 2, az: ponte ? .55 : .72, el: ponte ? .1 : .13, d: Math.max(H * 1.28, W * (ponte ? (W > 900 ? .4 : .62) : .95)) * strette + 20 }); Object.assign(cam, { millau: { y: 190, el: .05 }, flatiron: { az: .55, el: .42, d: 175 * strette }, burj: { el: .06 }, colosseo: { el: .42, d: 250 * strette, az: 2.4 }, sansiro: { el: .4, d: 330 * strette }, chrysler: { el: .2 }, liberta: { y: 50, d: 128 * strette, az: .5, el: .06 }, mole: { az: .5, el: .16, d: 262 * strette, y: 74 }, casabianca: { az: .5, el: .16, d: 82 * strette, y: 9 }, sanpietro: { az: .42, el: .26, d: 330 * strette, y: 44, z: 50 } }[o.id]); if (subito) Object.assign(camV, cam); }
function cambiaVista() { const p = P; if (!p) return; const m = (cam.modo + 1) % 3, b = vista.box, H = b[3]; if (m === 0) inquadra(); else if (m === 1) { cam.el = -.12; cam.d = Math.max(55, Math.min(H * .95, 330)); cam.y = Math.min(H * .42, 120); } else { cam.el = .62; cam.d = Math.max(H * 1.35, 140); cam.y = H * .35; } cam.modo = m; avviso(['Panoramica', 'Da terra', 'Dall’alto'][m], 1.2); }
function camera(dt) {
  const k = 1 - Math.exp(-dt * 9), c = vista.cam, p = P; for (const q of ['az', 'el', 'd', 'x', 'y', 'z']) camV[q] += (cam[q] - camV[q]) * k; const ce = Math.cos(camV.el), X = camV.x + Math.sin(camV.az) * ce * camV.d, Z = camV.z + Math.cos(camV.az) * ce * camV.d; let Y = camV.y + Math.sin(camV.el) * camV.d; const g = Math.max(vista.amb.quota(X, Z), p.o.acqua !== undefined && p.o.tipo === 'ponte' ? p.o.acqua : -1e9) + 2.2; if (Y < g) Y = g; c.position.set(X, Y, Z); c.lookAt(camV.x, camV.y, camV.z);
}
function pausa() { const p = P; if (!p) return; p.pausa = !p.pausa; $('b-pausa').textContent = p.pausa ? 'Continua' : 'Pausa'; }
function lento() { const p = P, L = [1, .5, .2]; p.vel = L[(L.indexOf(p.vel) + 1) % 3]; $('b-lento').textContent = `Velocità ${n1(p.vel, p.vel < 1 ? 1 : 0)}×`; }
function sforzi() { const v = vista.uSforzo.value ? 0 : 1; vista.uSforzo.value = v; $('b-sforzi').setAttribute('aria-pressed', !!v); }

// ---------- comandi ----------
const dita = new Map(); let mosso = 0, pizzico = 0, premuti = new Set();
function tasti(c) {
  c.addEventListener('pointerdown', e => { if (!P) return; audio.avvia(); c.setPointerCapture(e.pointerId); dita.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); if (dita.size === 1) mosso = 0; else mosso = 99; pizzico = 0; });
  c.addEventListener('pointermove', e => { const q = dita.get(e.pointerId); if (!q || !P) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; mosso += Math.abs(dx) + Math.abs(dy); if (mosso < 7) return; const sposta = (dx, dy) => { const s = cam.d * 1.1 / c.clientHeight, ca = Math.cos(cam.az), sa = Math.sin(cam.az); cam.x -= dx * s * ca; cam.z += dx * s * sa; cam.y = Math.max(0, Math.min(P.o.altezza * 1.1, cam.y + dy * s)); const L = (P.o.larghezza || 300) / 2 + 100; cam.x = Math.max(-L, Math.min(L, cam.x)); cam.z = Math.max(-L, Math.min(L, cam.z)); };
    if (dita.size === 1) { if (q.b === 2 || e.shiftKey) sposta(dx, dy); else { cam.az -= dx * .005; cam.el = Math.max(-.35, Math.min(1.45, cam.el + dy * .004)); } } else if (dita.size === 2) { const [a, b] = [...dita.values()], l = Math.hypot(a.x - b.x, a.y - b.y); if (pizzico) zoom(pizzico / l); pizzico = l; sposta(dx / 2, dy / 2); } });
  const su = e => { const q = dita.get(e.pointerId); dita.delete(e.pointerId); pizzico = 0; if (q && mosso < 7 && e.type === 'pointerup' && q.b === 0) tocca(e.clientX, e.clientY); }; c.addEventListener('pointerup', su); c.addEventListener('pointercancel', su); c.addEventListener('contextmenu', e => e.preventDefault()); c.addEventListener('wheel', e => { e.preventDefault(); if (P) zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .002)); }, { passive: false });
}
const zoom = f => { cam.d = Math.max(12, Math.min(P.o.tipo === 'ponte' ? 2600 : 1900, cam.d * f)); };
function tocca(x, y) {
  const p = P; if (!p || p.rivedi || p.finito) return; const s = STRUMENTI[p.str]; if (!s.mira) return; const h = colpisci(x, y, p.str === 'cariche' || p.str === 'razzo'); if (!h) return;
  if (p.str === 'cariche') { if (h.suolo) { avviso('Tocca un elemento dell’opera'); return; } const fl = h.i != null ? p.d.blocchi[h.i].fl : 0; if (fl & 8) { avviso('Questo edificio non fa parte dell’incarico'); return; } if (fl & 1) { avviso('Le fondazioni non si minano'); return; } const g = p.giu, B = p.d.blocchi, qui = m => p.mire.some(q => q.i === m); p.giu = null;
    if (g && Math.hypot(x - g.x, y - g.y) < 16 && p.mire.at(-1)?.i === g.i) { // stesso punto: si passa all'elemento dietro
      p.mire.pop(); let d = g.d, k = null; while ((k = colpisci(x, y, false, d + .02)) && k.i != null && (qui(k.i) || k.i === g.i)) d = k.d;
      if (k?.i != null && !(B[k.i].fl & 9)) { p.mire.push({ i: k.i, p: k.p }); p.giu = { x, y, d: k.d, i: k.i }; avviso('Più in profondità', 1.4); } else avviso('Dietro non c’è altro', 1.6); disegnaSegni(); regola(); return; }
    const j = p.mire.findIndex(m => h.e != null ? m.e === h.e : m.i === h.i); if (j >= 0) p.mire.splice(j, 1); else if (p.mire.length >= 90) avviso('Massimo 90 cariche per volta'); else { p.mire.push({ i: h.i, e: h.e, p: h.p }); if (h.i != null) { p.giu = { x, y, d: h.d, i: h.i }; if (!p.detto) { p.detto = true; avviso('Tocca di nuovo lo stesso punto per minare ciò che sta dietro', 5); } } } }
  else p.punto = h; disegnaSegni(); regola();
}
// Aggiunge gli elementi alla stessa quota e della stessa altezza dell'ultimo scelto.
function tuttoIlPiano() { const p = P, B = p.d.blocchi, S = vista.dati, a = B[p.mire.at(-1).i], y = a.c[1] - a.h[1]; B.forEach((b, i) => { if (p.mire.length < 90 && !(b.fl & 13) && S[i * 12 + 3] && b.mat === a.mat && Math.abs(b.c[1] - b.h[1] - y) < 1.5 && Math.abs(b.h[1] - a.h[1]) < a.h[1] * .15 && !p.mire.some(m => m.i === i)) p.mire.push({ i }); }); disegnaSegni(); regola(); }
tasti($('scena'));
$('strumenti').addEventListener('click', e => { const b = e.target.closest('button'); if (b) scegli(b.dataset.k); }); $('r-par').oninput = e => { P.val[P.str] = +e.target.value; regola(); }; $('r-rit').oninput = e => { P.rit = +e.target.value; regola(); };
$('b-applica').onclick = applicaStrumento; $('b-togli').onclick = () => { P.mire.pop(); disegnaSegni(); regola(); }; $('b-piano').onclick = tuttoIlPiano; $('b-esci').onclick = menu; $('b-pausa').onclick = pausa; $('b-lento').onclick = lento; $('b-rivedi').onclick = rivedi; $('b-ripeti').onclick = ricomincia; $('b-sforzi').onclick = sforzi; $('b-vista').onclick = cambiaVista; $('b-audio').onclick = () => { D.audio = !D.audio; salva.scrivi(); audio.zitto(!D.audio); $('b-audio').setAttribute('aria-pressed', D.audio); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('come').hidden) { $('come').hidden = true; return; } if (!P?.pronto || e.target.matches('input,select') && e.key.startsWith('Arrow')) return; const k = e.key.toLowerCase(); if (e.repeat && !k.startsWith('arrow')) return; premuti.add(k); if (e.target.matches('button') && (k === 'enter' || k === ' ')) return; if (k >= '1' && k <= '9') scegli(P.ids[+k - 1]); else if (k === 'enter') applicaStrumento(); else if (k === ' ') { e.preventDefault(); pausa(); } else if (k === 's') sforzi(); else if (k === 'v') cambiaVista(); else if (k === 'r' && !e.ctrlKey && !e.metaKey) ricomincia(); else if (k === 'escape') menu(); });
addEventListener('keyup', e => premuti.delete(e.key.toLowerCase())); addEventListener('blur', () => premuti.clear()); addEventListener('resize', () => { if (vista) { vista.misura(); } }); document.addEventListener('visibilitychange', () => { if (document.hidden) audio.a?.suspend(); else audio.a?.resume(); });

// ---------- ciclo ----------
ciclo((dt, t, ms) => {
  const p = P; if (tAvv > 0 && (tAvv -= dt) <= 0) $('avviso').classList.remove('on'); if (!p?.pronto || !vista?.S || $('gioco').hidden) return; vista.q.passo(ms);
  const g = dt * 1.4; if (premuti.has('arrowleft')) cam.az -= g; if (premuti.has('arrowright')) cam.az += g; if (premuti.has('arrowup')) cam.el = Math.min(1.45, cam.el + g * .6); if (premuti.has('arrowdown')) cam.el = Math.max(-.35, cam.el - g * .6); if (premuti.has('+')) zoom(1 - dt); if (premuti.has('-')) zoom(1 + dt);
  let e = 0; if (p.rivedi) { e = p.pausa ? 0 : dt * .5 * p.vel; if (e) passoRivedi(p, e); } else { if (!p.pausa) { p.da += dt * p.vel; proiettili(p, dt * p.vel); if (!p.attesa && lavora) { p.attesa = true; lavora.postMessage({ tipo: 'passo', dt: Math.min(.05, p.da) }); p.da = 0; } p.da = Math.min(p.da, .05); } e = p.effDt; p.effDt = 0; if (p.partito && !p.vivo && !p.pausa) e = Math.max(e, 0); }
  ora += e; camera(dt); const w = p.vento * .5; for (const f of p.fuochi) vista.eff.brucia(f.p, f.n, f.r * .6, e); if (p.sisma?.t > 0) { p.sisma.t -= e; vista.eff.scosse.push({ x: vista.cam.position.x, y: vista.cam.position.y, z: vista.cam.position.z, f: p.sisma.f * .5, t: .1 }); if (vista.eff.scosse.length > 3) vista.eff.scosse.shift(); } if (p.piena > 0 && vista.amb.mAcqua) { const m = vista.amb.mAcqua.position; m.y += (vista.amb.liv + 8 - m.y) * Math.min(1, e * .5); }
  const s = 1.045 * vista.H / 1 ; for (const m of gSegni?.children || []) if (m.userData.px) { m.scale.setScalar(m.userData.px * m.position.distanceTo(vista.cam.position) * .89 / vista.H); if (m.userData.gira) m.quaternion.copy(vista.cam.quaternion); }
  vista.disegna(e, ora, { vento: p.vento ? [0, 0, w] : null, via: p.via }); const c = vista.cam.position, eli = Math.min(...vista.mezzi.eli.map(x => x.g.position.distanceTo(c)), 1e6); audio.stato(p.pausa ? 0 : p.rivedi ? 6 : p.partito && p.vivo ? p.misure?.agit || 0 : 0, c.distanceTo(vista.sole.target.position), p.vento, eli);
});
comandi({ dove: '#viste', nascondi: '#gioco', attivo: () => !$('gioco').hidden });
$('velo').classList.add('via'); const h = location.hash.slice(1); if (opera(h)) { lab = true; apri(h); } else menu();
window.__ced = { get P() { return P; }, get vista() { return vista; }, cam, camV, apri, scegli, tocca, applicaStrumento, regola, disegnaSegni, menu, ricomincia, rivedi, lab: v => { lab = v; } };
