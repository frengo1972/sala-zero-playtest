// NADIR 2.0.0 · © Sala Zero 2026. Grafica e suono originali generati dal codice.
import { Scena } from './scena.js';
import { Audio_ } from './audio.js';
import { Comandi } from './comandi.js';
import { Quadro } from './hud.js';
import { Gioco, DIFF } from './gioco.js';
import { FISSA, NOMI } from './atti.js';
import { ciclo } from './motore/ciclo.js';
import { archivio } from './motore/salva.js';
import { V, terna, rolla, cl, liscio, caso, sin, cos, TAU, min, max } from './mat.js';
export const VERSIONE = '2.0.0';
const $ = q => document.querySelector(q), arch = archivio('nadir-v2', { record: 0, livello: 1, raggiunto: 0, muto: false, voto: '' }), S = arch.dati, par = new URLSearchParams(location.search);
const PIAN = [...V.norm([-0.62, -0.22, 0.75]), 0.93], punti = n => String(Math.round(n)).padStart(6, '0');
let sc, g, quadro, cmd, au = new Audio_(), partenza = 0;
try { sc = new Scena($('#scena')); } catch (e) { console.error(e); $('#caricamento').innerHTML = 'NADIR ha bisogno di WebGL2. Aggiorna il browser o attiva l’accelerazione grafica.'; throw e; }
cmd = new Comandi($('#hud'), e => { if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat && !$('dialog').open) pausa(); return true; } if (e.code === 'Enter' && !$('dialog').open && !cmd.attivo && document.activeElement?.tagName !== 'BUTTON') { $('#go').click(); return true; } return $('dialog').open; });
g = new Gioco(sc, au, cmd); quadro = new Quadro($('#hud')); g.livello = cl(S.livello, 0, 2) | 0; au.acceso = !S.muto; sc.amb.pianeta = PIAN;
const massimo = par.has('atto') ? 4 : S.raggiunto; partenza = par.has('atto') ? cl(+par.get('atto') - 1, 0, 4) | 0 : 0;

// --- schermate
let velo = 0, veloA = 0, prossimo = null, inPausa = false, tRadio = 0, scritto = {};
const mostra = (q, si) => { $(q).hidden = !si; }, testo = (q, t) => { if (scritto[q] !== t) { scritto[q] = t; $(q).textContent = t; } }, largo = (q, v) => { const t = (cl(v) * 100).toFixed(1) + '%'; if (scritto[q] !== t) { scritto[q] = t; $(q).style.width = t; } };
function interfaccia(volo) { document.body.classList.toggle('volo', volo); mostra('#menu', !volo); mostra('#quadro', volo); mostra('#pausa', volo); cmd.attivo = volo; mostra('#tocco', volo && cmd.tocco); }
function scegli() { document.querySelectorAll('#livelli button').forEach((b, i) => b.setAttribute('aria-pressed', i === g.livello)); document.querySelectorAll('#atti button').forEach((b, i) => { b.setAttribute('aria-pressed', i === partenza); b.disabled = i > massimoOra(); }); }
const massimoOra = () => max(massimo, S.raggiunto);
DIFF.forEach((d, i) => { const b = document.createElement('button'); b.textContent = d.nome; b.onclick = () => { g.livello = S.livello = i; arch.scrivi(); scegli(); }; $('#livelli').append(b); });
NOMI.forEach((n, i) => { const b = document.createElement('button'); b.textContent = i + 1; b.title = n; b.setAttribute('aria-label', 'Parti da: ' + n); b.onclick = () => { partenza = i; scegli(); testo('#parte', 'PARTI DA: ' + n.toUpperCase()); }; $('#atti').append(b); });
function menu(tag, h, desc, go, scelte = true) { interfaccia(false); testo('#tag', tag); testo('#titolo', h); $('#desc').innerHTML = desc; scritto['#desc'] = null; testo('#go span', go); mostra('#scelte', scelte); testo('#parte', 'PARTI DA: ' + NOMI[partenza].toUpperCase()); scegli(); $('#titolo').classList.toggle('corto', h.length > 6); testo('#record', 'RECORD  ' + punti(S.record) + (S.voto ? '  ·  VOTO ' + S.voto : '')); }
const benvenuto = () => menu('ORBITA DI ELYA', 'NADIR', 'Sfonda la flotta, gira attorno alla stazione e abbatti le sue difese. Poi entra, distruggi il reattore e scappa.', 'DECOLLA');
let azione = () => gioca(partenza);
function gioca(i) { au.avvia(); inPausa = false; interfaccia(true); document.activeElement?.blur(); g.nascondi = false; g.inizia(i); velo = 1; veloA = 0; azione = () => gioca(partenza); }
function pausa() { if (g.stato !== 'volo' && !inPausa) return; inPausa = !inPausa; if (inPausa) { cmd.azzera(); menu('VOLO SOSPESO', 'PAUSA', 'Atto ' + (g.iAtto + 1) + ', ' + NOMI[g.iAtto].toLowerCase() + '. Punti ' + punti(g.conto.punti) + '.', 'RIPRENDI', false); azione = pausa; mostra('#abbandona', true); } else { interfaccia(true); mostra('#abbandona', false); au.avvia(); } }
$('#abbandona').onclick = () => { inPausa = false; mostra('#abbandona', false); g.stato = 'menu'; g.svuota(); g.pareti?.libera(); g.pareti = null; g.O = null; g.per = null; azione = () => gioca(partenza); scenaMenu(); benvenuto(); };
g.radio = (chi, t) => { testo('#chi', chi); testo('#dice', t); mostra('#radio', true); tRadio = 3 + t.length * 0.055; };
g.passaggio = i => { if (prossimo !== null) return; prossimo = i; veloA = 1; g.nave.inv = 9; };
g.sullAtto = i => { S.raggiunto = max(S.raggiunto, i); arch.scrivi(); testo('#cartello b', 'ATTO ' + (i + 1)); testo('#cartello span', ['LA FLOTTA', 'L’ASSEDIO', 'IL TUNNEL', 'IL REATTORE', 'LA FUGA'][i]); const c = $('#cartello'); c.hidden = false; c.classList.remove('su'); void c.offsetWidth; c.classList.add('su'); };
g.sullaFine = () => { menu('NAVE PERDUTA', 'ABBATTUTO', 'Atto ' + (g.iAtto + 1) + ', ' + NOMI[g.iAtto].toLowerCase() + '. Punti ' + punti(g.conto.punti) + '. Riparti da qui senza perdere i punti degli atti già superati.', 'RIPROVA'); azione = () => { au.avvia(); interfaccia(true); g.riprova(); velo = 1; veloA = 0; azione = () => gioca(partenza); }; };
g.vittoria = () => { if (prossimo !== null) return; prossimo = 'fine'; veloA = 1; };
// --- finale visto da fuori
function esplosione() {
  g.stato = 'film'; g.filmT = 0; g.pareti?.libera(); g.pareti = null; g.O = null; g.per = null; g.nemici = []; g.rottami = []; g.colpi = []; g.colpiN = []; g.missiliN = []; g.missiliG = []; g.scritte = []; sc.pulisci(); Object.assign(sc.amb, { sole: V.norm([0.55, 0.42, -0.62]), soleK: [2.5, 2.25, 1.9], ambA: [0.13, 0.18, 0.26], ambB: [0.1, 0.065, 0.05], nebbia: 0, buio: 1 }); g.nave.piaghe = []; g.nave.lampo = 0; let bum = 0, tx = 0; cmd.attivo = false; mostra('#quadro', false); mostra('#pausa', false); mostra('#tocco', false); mostra('#radio', false); sc.velo[3] = 0;
  g.atto = { disegna: (g, sc) => { const t = g.filmT - 3; if (t < 9) sc.metti('stazione', FISSA, [0, 0, 0], 1, { scoppio: max(0, t) * 1.15, emi: 1 + 5 * liscio(1, 3, g.filmT), brucia: t > 0 ? [0, 0, 0, min(600, 120 + t * 300)] : null, brace: cl(1.4 - t * 0.3) }); if (t > -0.6) { const k = Math.exp(-Math.max(0, t) * 0.8) * liscio(-0.6, 0.1, t); sc.lampada([0, 0, 0], 900, [5 * k, 2.5 * k, 1 * k]); } } };
  g.scenaFilm = (t, dt) => {
    const n = g.nave; n.pos = [60 - t * 6, 90 + t * 12, -760 - t * 86]; n.b = terna([-0.06, 0.14, -1]); n.vis = rolla(n.b, sin(t * 0.9) * 0.35); n.vel = [0, 0, -86]; n.turbo = 1; const a = 0.12 * t, c = [cos(a) * 150 - 190, 170 + t * 5, -1080 - t * 82]; Object.assign(g.cam, terna(V.meno(V.mix([0, 0, 0], n.pos, 0.35), c)), { pos: c, fov: 1.0 }); sc.trema = 0;
    if (t < 3 && (tx -= dt) < 0) { tx = 0.16 - t * 0.03; const d = V.norm(V.piu(V.caso(1), [-0.2, 0.1, -1], 0.7)); sc.scoppio([d[0] * 420, d[1] * 510, d[2] * 420], caso(7, 16)); au.suona('scoppio', { dist: 60 }); }
    if (t > 3 && !bum) { bum = 1; au.suona('grande'); sc.velo = [1, 0.85, 0.6, 1]; sc.aberra = 0.5; sc.p(2, [0, 0, 0], [0, 0, 0], 1.6, 900, 1500, [16, 9, 4]); for (const [r, d] of [[2300, 5], [1500, 3.4]]) sc.p(3, [0, 0, 0], [0, 0, 0], d, 300, r, [4, 2, 0.9]); for (let i = 0; i < 110; i++) { const d = V.caso(1); sc.p(0, V.per(d, caso(100, 420)), V.per(d, caso(20, 150)), caso(1.6, 4.2), caso(60, 110), caso(150, 280), [1.3, 1.2, 1.1], 0.4); } for (let i = 0; i < 60; i++) { const d = V.caso(1); sc.p(1, V.per(d, caso(100, 400)), V.per(d, caso(20, 90)), caso(3, 6), 80, caso(200, 330), [0.05, 0.035, 0.03], 0.3); } for (let i = 0; i < 260; i++) sc.p(2, V.caso(300), V.caso(caso(150, 620)), caso(1.5, 4.5), 7, 2, [7, 3.4, 1.2], 0.2); }
    if (bum === 1 && t > 4) { bum = 2; au.suona('grande'); } sc.aberra *= 0.96; sc.velo[3] *= Math.exp(-2 * dt); if (t > 11 && !g.finito) { g.finito = true; risultato(); }
  }; g.finito = false;
}
function risultato() {
  const c = g.conto, prec = c.sparati ? c.aSegno / c.sparati : 0, bon = Math.round(prec * 4000 + g.nave.scafo * 30 + (c.inizio === 0 ? 3000 : 0)); c.punti += bon; const q = (c.nodiTot ? c.nodi / c.nodiTot : 0) * 40 + min(1, prec / 0.4) * 30 + max(0, 30 - c.colpiti * 1.2), voto = q > 88 ? 'S' : q > 74 ? 'A' : q > 58 ? 'B' : q > 40 ? 'C' : 'D';
  const intera = c.inizio === 0; if (intera && c.punti > S.record) { S.record = c.punti; S.voto = voto; } arch.scrivi(); partenza = 0; au.suona('bonus'); menu('ELYA È SALVA', 'VOTO ' + voto, `<b>${punti(c.punti)}</b> punti · bersagli distrutti <b>${c.abbattuti}</b> · nodi <b>${c.nodi}/${c.nodiTot || 0}</b> · precisione <b>${Math.round(prec * 100)}%</b> · colpi subiti <b>${c.colpiti}</b> · tempo <b>${Math.floor(c.t / 60)}:${String(Math.floor(c.t % 60)).padStart(2, '0')}</b>` + (intera ? '' : '<br>Il record vale per le missioni complete.'), 'RIGIOCA'); azione = () => gioca(partenza);
}
function scenaMenu() { g.stato = 'menu'; g.nascondi = false; g.reatt = g.aperto = false; g.conto = { punti: 0 }; g.nave = g.nuovaNave(); sc.pulisci(); Object.assign(sc.amb, { sole: V.norm([0.55, 0.42, -0.62]), soleK: [2.5, 2.25, 1.9], ambA: [0.13, 0.18, 0.26], ambB: [0.1, 0.065, 0.05], nebbia: 0, buio: 1 }); g.atto = { disegna: (g, sc) => sc.metti('stazione', { r: [-cos(g.t * 0.012), 0, sin(g.t * 0.012)], u: [0, 1, 0], f: [sin(g.t * 0.012), 0, cos(g.t * 0.012)] }, [0, 0, 0]) }; }
function posaMenu() { const t = g.t, alto = innerWidth / innerHeight < 0.8, c = [-200 + 40 * sin(t * 0.05), 150, -1750], m = alto ? [60, -420, 0] : [560, 40, 0]; Object.assign(g.cam, terna(V.meno(m, c)), { pos: c, fov: alto ? 1.15 : 0.78 }); const n = g.nave, q = g.cam; n.pos = V.piu(V.piu(V.piu(c, q.f, 26), q.r, alto ? 1.5 : -0.4), q.u, alto ? -1.5 + 0.4 * sin(t) : -6.6 + 0.4 * sin(t)); n.b = terna(V.piu(V.piu(q.f, q.r, 0.55), q.u, 0.1), q.u); n.vis = rolla(n.b, 0.35 + 0.08 * sin(t * 0.7)); n.turbo = 0.15; }

// --- ciclo
function dimensiona() { const w = innerWidth, h = innerHeight, d = min(devicePixelRatio || 1, 2, 2560 / max(w, h)); sc.dimensiona(Math.round(w * d), Math.round(h * d)); quadro.dimensiona(w, h); }
addEventListener('resize', dimensiona); dimensiona();
const forze = [0.75, 0.8, 0.85, 1, 1];
function passo(dt) {
  if (inPausa) return; if (g.stato === 'menu') posaMenu(); g.passo(dt); if (g.stato === 'menu') posaMenu();
  velo += (veloA - velo) * min(1, dt * (veloA ? 5 : 2.2)); if (veloA && velo > 0.97 && prossimo !== null) { const p = prossimo; prossimo = null; veloA = 0; if (p === 'fine') esplosione(); else if (g.stato === 'volo') { g.colpi = []; g.fuochi = []; g.rottami = []; sc.pulisci(); g.passaA(p); g.cameraSubito = true; } }
  if (tRadio > 0 && (tRadio -= dt) <= 0) mostra('#radio', false);
}
function pannelli() {
  $('#velo').style.opacity = velo < 0.01 ? 0 : velo; const n = g.nave, vivo = g.stato === 'volo' && !inPausa; au.motore(n.v, n.turbo || 0, vivo); if (vivo || g.stato === 'film') au.musica(g.stato === 'film' ? 0.2 : forze[g.iAtto], g.stato === 'film' ? 0 : g.iAtto); else if (g.stato === 'menu') au.musica(0.12, 0);
  if (g.stato !== 'volo' && g.stato !== 'morto') return; largo('#scudo i', n.scudo / 100); largo('#scafo i', n.scafo / 100); largo('#turbo i', n.energia); $('#scafo').classList.toggle('allarme', n.scafo < 35); testo('#punti', punti(g.conto.punti)); testo('#combo', g.combo > 1 ? '×' + g.combo : ''); const [t, v] = g.atto.stato?.(g) || ['', 0]; testo('#scopo', t); largo('#avanza i', v || 0); testo('#nMissili', String(n.missili)); mostra('#tocco', cmd.tocco);
}
scenaMenu(); posaMenu(); benvenuto(); $('#caricamento').remove();
ciclo((dt, ora, ms) => { passo(dt); g.disegna(inPausa ? 16 : ms); quadro.disegna(inPausa ? { inVolo: false } : g, g.cam); pannelli(); });

// --- pulsanti
$('#go').onclick = () => azione(); $('#pausa').onclick = pausa; addEventListener('blur', () => { if (g.stato === 'volo' && !inPausa) pausa(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && g.stato === 'volo' && !inPausa) pausa(); });
const segnaAudio = () => $('#onde').setAttribute('d', au.acceso ? 'M16 8q5 4 0 8M19 5q8 7 0 14' : 'M16 9l6 6m0-6l-6 6'); $('#audio').onclick = () => { au.avvia(); au.muto(au.acceso); S.muto = !au.acceso; arch.scrivi(); segnaAudio(); }; segnaAudio();
if (!document.fullscreenEnabled) mostra('#intero', false); $('#intero').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { });
$('#bMissili').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cmd.eventi.push('lancia'); }); $('#bGiro').addEventListener('pointerdown', e => { e.preventDefault(); cmd.eventi.push('avvita'); });
const info = (t, h) => { $('dialog small').textContent = t; $('dialog div').innerHTML = h; $('dialog').showModal(); }; $('dialog button').onclick = () => $('dialog').close();
$('#aiuto').onclick = () => info('COMANDI', `<table><tr><th>Mouse</th><td>Muovi il puntatore: la nave lo segue. Non serve tenere premuto.</td></tr><tr><th>Tasto sinistro</th><td>Mitragliatore laser. Rilascia prima che si surriscaldi.</td></tr><tr><th>Tasto destro</th><td>Tieni premuto per agganciare fino a 4 bersagli. Rilascia per lanciare i missili.</td></tr><tr><th>Q, E</th><td>Avvitamento: devia i colpi e inganna i missili.</td></tr><tr><th>Maiusc, X</th><td>Turbo e freno.</td></tr><tr><th>R</th><td>Attorno alla stazione, punta la nave verso l’obiettivo.</td></tr><tr><th>P, Esc</th><td>Pausa.</td></tr><tr><th>Solo tastiera</th><td>Frecce o WASD, Spazio per sparare, F per i missili.</td></tr><tr><th>Telefono</th><td>Pollice sinistro: guida. Doppio tocco: avvitamento. Pollice destro: mira e spara.</td></tr></table><p>Il cerchio giallo indica dove mirare per colpire un caccia in movimento.</p>`);
$('#crediti').onclick = () => info('NADIR  ' + VERSIONE, '<p>© 2026 Sala Zero. Tutti i diritti riservati.</p><p>Modelli, immagini, musica ed effetti sono originali e generati dal gioco. Nessuna risorsa esterna.</p><p>Per tutti, 10+. Il record resta su questo dispositivo.</p>');
window.__nadir = { g, sc, cmd, S, gioca, passo, V }; // accesso per le prove automatiche
