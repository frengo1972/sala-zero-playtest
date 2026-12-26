// Banda di uno: riprese, comandi, schermate, filmato finale.
import { ciclo } from './motore/ciclo.js';
import { archivio } from './motore/salva.js';
import { Qualita } from './motore/qualita.js';
import { Pianta, Colpo, esegui, PASSO, BATTUTA } from './regole.js';
import { LIVELLI, LUOGHI } from './livelli.js';
import { COLORI, COSE } from './modelli.js';
import { Scena, foto } from './scena.js';
import { Suono } from './audio.js';

const $ = i => document.getElementById(i), MAX = 5, STRUM = ['il contrabbasso', 'la batteria', 'il vibrafono', 'i fiati', 'il pianoforte'];
const arch = archivio('banda-di-uno-v1', { fatti: {}, musica: .7, effetti: .9, vibra: true, calmo: matchMedia('(prefers-reduced-motion:reduce)').matches, visto: 0 }), D = arch.dati;
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('tocco');
const STELLA = '<path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.200l-5.600 3.100 1.200-6.300L3 9.600l6.300-.800z"/>', stelle = (n, tot = 3) => `<span class="stelle">${Array.from({ length: tot }, (_, i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'si' : ''}">${STELLA}</svg>`).join('')}</span>`;
let sc; try { sc = new Scena($('tela'), D.calmo); } catch (e) { $('carica').innerHTML = '<p style="font:600 20px Barlow;max-width:20em;text-align:center">Questo dispositivo non riesce a disegnare il gioco. Prova con un browser aggiornato.</p>'; throw e; }
const suono = new Suono(); suono.vm = D.musica; suono.ve = D.effetti;
const q = new Qualita(sc.R.getContext(), { min: .5, max: 1, inizio: 1 });
const G = window.G = { stato: 'menu', D, sc, suono, n: 0, P: null, C: null, banda: [], storia: [], tasti: new Set(), leva: null, veloce: false, acc: 0, orologio: 0, errori: 0, sfida: null };
const conta = () => Object.keys(D.fatti).length, aperto = n => n <= conta() + 1 || D.fatti[n] || D.fatti[n - 1], presi = () => { const s = new Set(); LIVELLI.forEach((l, i) => { if (D.fatti[i]) l.cose.forEach(c => s.add(c)); }); return s; };
const quanti = () => Math.max(1, ...Object.keys(D.fatti).map(i => LIVELLI[i]?.ladri || 1)), prossimo = () => { const i = LIVELLI.findIndex((_, k) => !D.fatti[k]); return i < 0 ? 0 : i; };
const vibra = ms => { if (D.vibra && G.tocco && navigator.vibrate) navigator.vibrate(ms); };
let tAvviso; const avviso = s => { $('avviso').textContent = s; $('avviso').className = 'si'; clearTimeout(tAvviso); tAvviso = setTimeout(() => $('avviso').className = '', 2600); };
const cartello = (s, sotto = '') => { const c = $('cartello'); c.className = ''; c.innerHTML = s + (sotto ? `<small>${sotto}</small>` : ''); void c.offsetWidth; c.className = 'si'; };
let detto = ''; const aiuto = s => { if (s === detto) return; detto = s; if (s) $('aiuto').textContent = s; $('aiuto').className = s ? 'si' : ''; };

// --- schermate
const S = $('schermata'), mostra = h => { S.innerHTML = h; S.querySelector('.carta,.foglio')?.scrollTo?.(0, 0); };
function menu() {
  G.stato = 'menu'; G.film = null; $('quadro').hidden = true; $('pellicola').hidden = true; aiuto(''); sc.piazza(presi(), quanti()); const n = conta(), tutti = n >= LIVELLI.length, k = prossimo();
  mostra(`<div class="menu"><h1>Banda di <span>uno</span></h1><p>${n ? (tutti ? 'La piazza è tornata intera. Riesci a farlo con meno ladri?' : `Recuperati ${presi().size} oggetti su ${Object.keys(COSE).length}.`) : 'Il Barone si è portato via mezzo quartiere. Stanotte ve lo riprendete: tu e tutte le tue copie.'}</p><button class="forte" data-a="${tutti ? 'colpi' : 'gioca'}" data-n="${k}">${n ? (tutti ? 'Rifai un colpo' : `Colpo ${k + 1}: ${LIVELLI[k].nome}`) : 'Primo colpo'}</button><div class="riga"><button data-a="colpi">Tutti i colpi</button><button data-a="opzioni">Opzioni</button></div></div>`);
}
function colpi() {
  mostra(`<div class="foglio"><div class="carta colpi"><div class="testa"><h2>I colpi</h2><button class="piano" data-a="chiudi">Chiudi</button></div>${LUOGHI.map((l, i) => `<div class="luogo">${l.nome}<small>${l.sotto}</small></div><div class="griglia">${LIVELLI.map((v, n) => v.luogo !== i ? '' : `<button data-a="gioca" data-n="${n}" class="${D.fatti[n] ? 'fatto' : ''}" ${aperto(n) ? '' : 'disabled'} aria-label="Colpo ${n + 1}, ${v.nome}, ${D.fatti[n]?.s || 0} stelle"><em>${n + 1}</em>${v.nome}${D.fatti[n] ? stelle(D.fatti[n].s) : ''}</button>`).join('')}</div>`).join('')}</div></div>`);
}
function opzioni() {
  mostra(`<div class="foglio"><div class="carta"><div class="testa"><h2>Opzioni</h2><button class="piano" data-a="chiudi">Chiudi</button></div><label class="voce">Musica<input type="range" min="0" max="1" step=".05" value="${D.musica}" data-o="musica"></label><label class="voce">Effetti<input type="range" min="0" max="1" step=".05" value="${D.effetti}" data-o="effetti"></label><label class="voce">Vibrazione<input type="checkbox" ${D.vibra ? 'checked' : ''} data-o="vibra"></label><label class="voce">Movimenti ridotti<input type="checkbox" ${D.calmo ? 'checked' : ''} data-o="calmo"></label><p><b>Tastiera.</b> Muovi: WASD o frecce. Fischia o lancia: Spazio. Resta e riavvolgi: R. Rifai: Z. Veloce: F. Pausa: Esc.</p><p class="fini">I progressi restano su questo dispositivo. Personaggi, luoghi e musica sono generati dal codice. Librerie: three.js (MIT). Caratteri: Shrikhand e Barlow (OFL).</p></div></div>`);
}
function pausa() { if (!['pronti', 'gira'].includes(G.stato)) return; G.prima = G.stato; G.stato = 'pausa'; const L = LIVELLI[G.n]; mostra(`<div class="foglio"><div class="carta"><h2>${L.nome}</h2><p>${L.detto}</p><p>Porta tutto al furgone prima che il nastro finisca. Nessuna ripresa va sprecata: chi lasci indietro ripete tutto da solo.</p><button class="forte" data-a="riprendi">Continua</button><div class="riga"><button data-a="idea">Mostrami un'idea</button><button data-a="daccapo">Daccapo</button><button data-a="opzioni2">Opzioni</button><button data-a="menu">Piazza</button></div></div></div>`); }
function scelta(come) {
  G.stato = 'scelta'; const pieno = G.banda.length >= MAX - 1, T = { preso: ['Beccato!', 'Puoi rifare la ripresa. Oppure tenerla: mentre la guardia ti sorveglia, non guarda gli altri.'], raggio: ['Beccato!', 'La gabbia non perdona. Rifai la ripresa, o tieni comunque quello che hai fatto fin qui.'], tempo: ['Nastro finito', 'Tieni questa ripresa e mandane un altro, oppure rifalla.'] }[come]; G.come = come; $('quadro').classList.add('via');
  const tieni = `<button class="${come === 'tempo' ? 'forte' : 'piano'}" data-a="tieni">Tieni e riavvolgi</button>`, ri = `<button class="${come === 'tempo' && !pieno ? 'piano' : 'forte'}" data-a="rifai">Rifai la ripresa</button>`;
  mostra(`<div class="carta scelta"><h2>${T[0]}</h2><p>${pieno ? 'La banda è al completo: cinque ladri, non uno di più. Rifai questa ripresa, o riparti da capo.' : T[1]}</p><div class="riga">${pieno ? ri + '<button class="piano" data-a="daccapo">Daccapo</button>' : come === 'tempo' ? tieni + ri : ri + tieni}${G.errori > 2 ? '<button data-a="idea">Un\'idea?</button>' : ''}</div></div>`);
}

// --- riprese
function inizia(n) { G.n = n; G.P = new Pianta(LIVELLI[n]); G.banda = []; G.errori = 0; G.film = null; sc.costruisci(G.P); sc.taglio2 = !G.gia; G.gia = true; mostra(''); $('quadro').hidden = false; $('quadro').classList.remove('via'); $('pellicola').hidden = true; nuova(); cartello(LIVELLI[n].nome, G.sfida && G.sfida.n === n ? `Da battere: ${G.sfida.l} ${G.sfida.l === 1 ? 'ladro' : 'ladri'}, ${(G.sfida.t / 10).toFixed(1).replace('.', ',')} secondi` : `Colpo ${n + 1}`); }
function nuova() { G.C = new Colpo(G.P, G.banda, true); G.storia = [foto(G.C)]; G.stato = 'pronti'; G.acc = 0; G.finita = 0; G.veloce = false; sc.percorsi(G.banda); sc.taglio = true; suono.pros = -1; $('quadro').classList.remove('via'); barra(); testi(); }
function barra() {
  const L = LIVELLI[G.n]; $('banda').innerHTML = Array.from({ length: MAX }, (_, i) => `<span style="--c:${COLORI[i]}" class="${i < G.banda.length ? 'dentro' : i === G.banda.length ? 'ora' : ''}">${i <= G.banda.length ? i + 1 : ''}</span>${i === L.ladri - 1 ? '<u title="ladri previsti">★</u>' : ''}`).join(''); $('nastro').setAttribute('aria-label', `Ladro ${G.banda.length + 1} di ${MAX}, previsti ${L.ladri}`);
}
let vecchio = {}; const scrivi = (id, k, v) => { if (vecchio[id + k] !== v) { vecchio[id + k] = v; if (k === 'testo') $(id).querySelector('b').textContent = v; else if (k === 'disabled') $(id).disabled = v; else $(id).classList.toggle(k, v); } };
function testi() {
  const C = G.C, m = C.io.mani, L = LIVELLI[G.n], k = G.banda.length; scrivi('azione', 'testo', m < 0 ? 'Fischia' : C.cose[m].peso ? 'Posa' : 'Lancia'); scrivi('rifai', 'testo', C.t || !k ? 'Rifai' : 'Togli'); scrivi('rifai', 'disabled', !C.t && !k); scrivi('riavvolgi', 'disabled', !C.t || k >= MAX - 1); scrivi('avanti', 'giu', G.veloce);
  const su = C.P.piastre.some((p, i) => C.premute[i] && Math.abs(C.io.x - p.x) < .5 && Math.abs(C.io.y - p.y) < .5), fermo = Math.hypot(C.io.vx, C.io.vy) < .2; scrivi('riavvolgi', 'chiama', G.stato === 'gira' && su && fermo && k < L.ladri - 1 && !D.fatti[G.n]);
  let a = ''; if (!D.fatti[G.n]) { if (G.n === 0) a = m >= 0 ? 'Ora portala al furgone, sulle strisce gialle.' : G.tocco ? 'Trascina il dito a sinistra per muoverti. Prendi la radio.' : 'Muoviti con WASD o le frecce. Prendi la radio.'; else if (G.n === 1) a = k ? 'Guarda: la prima copia rifà tutto da sola. Tu passa!' : su ? 'La porta si richiude se te ne vai. Tocca «Resta e riavvolgi».' : 'Sali sulla piastra rosa.'; else if (G.stato === 'pronti' || C.t < 240) a = L.aiuto?.[Math.min(k, (L.aiuto?.length || 1) - 1)] || ''; }
  if (!a && G.stato === 'pronti' && k) a = 'Le copie aspettano te. Parti quando vuoi.'; aiuto(G.stato === 'pronti' || G.stato === 'gira' ? a : '');
}
const mossa = () => {
  let x = 0, y = 0; const t = G.tasti; if (t.has('KeyA') || t.has('ArrowLeft')) x--; if (t.has('KeyD') || t.has('ArrowRight')) x++; if (t.has('KeyW') || t.has('ArrowUp')) y--; if (t.has('KeyS') || t.has('ArrowDown')) y++;
  if (G.leva) { x = G.leva.x; y = G.leva.y; } if (G.pad) { x = G.pad.x; y = G.pad.y; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return sc.verticale ? { x: -y, y: x } : { x, y };
};
function tieni() { if (!['gira', 'scelta'].includes(G.stato) || G.banda.length >= MAX - 1 || !G.C.io.rec.x.length) return; G.banda.push(G.C.io.rec); indietro(true); }
function rifai() { if (G.stato === 'pronti') { if (!G.banda.length) return; G.banda.pop(); suono.tasto(); nuova(); return; } if (!['gira', 'scelta'].includes(G.stato)) return; G.errori++; indietro(false); }
function indietro(tenuta) { mostra(''); aiuto(''); G.stato = 'riavvolge'; G.veloce = false; G.riT = 0; G.riD = D.calmo ? .25 : Math.min(1.05, .42 + G.storia.length / 900); suono.riavvolgi(G.riD); $('quadro').classList.add('via'); vibra(20); if (tenuta) cartello(['', 'Secondo', 'Terzo', 'Quarto', 'Quinto'][G.banda.length] + ' ladro', `${G.banda.length === 3 ? 'Entrano' : 'Entra'} ${STRUM[G.banda.length]}`); }
function azione() { if (G.stato === 'pronti') G.stato = 'gira'; if (G.stato === 'gira') G.vuoleAz = true; }

function eventi(C, muto) {
  for (const e of C.eventi) {
    const c = COLORI[e.i] || '#fff'; switch (e.tipo) {
      case 'raccolta': suono.raccogli(); sc.coriandoli(e.x, 1.2, e.y, 10, [c, '#ffc62e'], 2); break; case 'presa': suono.presa(); vibra(25); sc.coriandoli(e.x, 1.2, e.y, 22, [c, '#fff', '#ffc62e'], 3.2); sc.onda(e.x, e.y, c, 1.3); break;
      case 'lancio': suono.lancio(); break; case 'posa': case 'cade': suono.posa(); sc.onda(e.x, e.y, '#fff', .7, .3); break; case 'fischio': suono.fischio(); sc.onda(e.x, e.y, c, 6.5, .8); sc.onda(e.x, e.y, '#fff', 3.5, .6); break; case 'sente': suono.sente(); break; case 'visto': suono.visto(); break;
      case 'premuta': suono.piastra(1); sc.onda(e.x, e.y, '#fff', .8, .3); break; case 'mollata': suono.piastra(0); break; case 'leva': suono.piastra(1); sc.coriandoli(e.x, .8, e.y, 14, '#ff8a1f', 2.4); break; case 'apre': suono.porta(1); break; case 'chiude': suono.porta(0); break; case 'spegne': case 'accende': suono.piastra(e.tipo === 'spegne'); break;
      case 'preso': suono.preso(); sc.scossa = .5; vibra([40, 40, 80]); sc.onda(e.x, e.y, '#ff3b30', 1.8); break; case 'carica': suono.carica(); vibra(30); sc.coriandoli(-.4, 1.4, sc.fu.position.z, 34, COLORI, 3.6); break; case 'sbarrato': if (!muto) avviso(`Il ladro ${e.i + 1} ha trovato chiuso`); break;
    }
  } C.eventi.length = 0;
}
function vinto() {
  const C = G.C; G.banda = [...G.banda, C.io.rec]; const n = G.banda.length, L = LIVELLI[G.n], pulito = !C.presi(), giusto = n <= L.ladri, s = 1 + pulito + giusto, t = Math.round(C.quando / 6), v = D.fatti[G.n]; G.esito = { n, pulito, giusto, s, t, prima: !v, meglio: v && (n < v.l || (n === v.l && t < v.t)), sfida: G.sfida?.n === G.n ? { ...G.sfida, vinta: n < G.sfida.l || (n === G.sfida.l && t < G.sfida.t) } : null };
  const b = !v || n < v.l || (n === v.l && t < v.t); D.fatti[G.n] = { s: Math.max(s, v?.s || 0), l: b ? n : v.l, t: b ? t : v.t }; arch.scrivi(); G.stato = 'colto'; G.coltoT = 0; suono.vittoria(); vibra([30, 50, 30, 50, 90]); $('quadro').classList.add('via'); aiuto(''); cartello('Colpo riuscito!');
}
// --- filmato: tutti insieme, con stacchi a tempo di musica
function gira(banda, { da = 0, sigla = true, poi = null, idea = false } = {}) {
  const C = new Colpo(G.P, banda, false); while (C.t < da && !C.finito) C.passo(); C.eventi.length = 0; G.film = { C, da, poi, idea, coda: 0, banda, stacco: -1 }; G.stato = 'film'; G.acc = 0; sc.taglio = true; sc.orme.count = 0; suono.pros = -1; mostra(''); $('quadro').classList.add('via'); $('pellicola').hidden = !sigla; $('titoli').textContent = idea ? "Un'idea" : LIVELLI[G.n].nome;
}
function quadroFilm() {
  const F = G.film, C = F.C; if (F.idea || G.stato === 'esito') return null; const b = Math.floor(C.t / BATTUTA), vivi = C.ladri; let s = b % 4; if (C.vinto || C.t > (G.C?.quando || 1e9) - 70) s = 9;
  const stacco = F.stacco !== s * 100 + b; if (stacco) F.stacco = s * 100 + b; const { w, h } = G.P, k = (C.t % BATTUTA) / BATTUTA, zoom = sc.verticale ? 1.25 : 1;
  if (s === 9) return { x: 1.4, y: sc.fu.position.z, az: -.5 + C.t * .002, el: .55, r: 9 * zoom, stacco }; if (s === 0) return { x: w / 2 - 1 + k, y: h / 2, az: .35 - k * .2, el: .72, r: 19 * zoom, stacco };
  const porta = C.cose.find(c => c.stato === 'mano' || c.stato === 'aria'), L = porta && s === 2 ? porta : vivi[(b * 3 + s) % vivi.length]; return { x: L.x, y: L.y, az: [.0, .6, -.55, .2][s] + k * .12, el: s === 3 ? .95 : .66, r: (s === 3 ? 11 : 8) * zoom, stacco };
}
function finefilm() { const F = G.film; $('pellicola').hidden = true; if (F.poi) return F.poi(); esito(); }
function esito() {
  const E = G.esito, L = LIVELLI[G.n], ultimo = G.n === LIVELLI.length - 1; gira(G.banda, { sigla: false }); G.stato = 'esito'; sc.taglio2 = true; const sec = (E.t / 10).toFixed(1).replace('.', ','), video = !!(window.MediaRecorder && $('tela').captureStream);
  mostra(`<div class="carta esito"><h2>${E.n < L.ladri ? 'Meno del previsto!' : E.s === 3 ? 'Colpo perfetto' : 'Colpo riuscito'}</h2><p>${E.sfida ? (E.sfida.vinta ? 'Sfida vinta! Rimandala indietro.' : `La sfida resta aperta: ${E.sfida.l} ladri in ${(E.sfida.t / 10).toFixed(1).replace('.', ',')} s.`) : L.detto}</p><div class="stelle">${[[1, 'Riuscito'], [E.pulito, 'Nessuno in gabbia'], [E.giusto, `${E.n} ${E.n === 1 ? 'ladro' : 'ladri'} su ${L.ladri} ${L.ladri === 1 ? 'previsto' : 'previsti'}`]].map(([si, t], i) => `<div class="${si ? 'si' : ''}"><svg viewBox="0 0 24 24" style="animation-delay:${.35 + i * .22}s">${STELLA}</svg>${t}</div>`).join('')}</div><p>Tempo: <b>${sec} secondi</b>${E.meglio ? ', nuovo record' : ''}</p><button class="forte" style="width:100%" data-a="${ultimo ? 'menu' : 'gioca'}" data-n="${G.n + 1}">${ultimo ? 'Torna in piazza' : `Prossimo: ${LIVELLI[G.n + 1].nome}`}</button><div class="riga"><button class="piano" data-a="gioca" data-n="${G.n}">Rigioca</button>${video ? '<button class="piano" data-a="video">Salva il video</button>' : ''}<button class="piano" data-a="manda">Sfida un amico</button><button class="piano" data-a="menu">Piazza</button></div></div>`);
  [1, E.pulito, E.giusto].forEach((s, i) => s && setTimeout(() => G.stato === 'esito' && suono.stella(i), 420 + i * 220));
}
function idea() { const L = LIVELLI[G.n], { banda } = esegui(G.P, L.sol), k = Math.min(G.banda.length, L.sol.length - 1), b = banda.slice(0, k + 1), tenuta = G.banda, C = G.C, st = G.storia; G.errori = 0; const f = Math.max(...b.map(r => r.x.length)); gira(b, { idea: true, poi: () => { G.banda = tenuta; nuova(); } }); G.film.fino = Math.min(L.battute * BATTUTA, f + 70); $('titoli').textContent = `Un'idea: ladro ${k + 1} di ${L.sol.length}`; }
const legame = () => location.href.split('#')[0] + `#c=${G.n + 1}.${D.fatti[G.n].l}.${D.fatti[G.n].t}`;
async function manda() { const url = legame(), text = `Ho rifatto il colpo «${LIVELLI[G.n].nome}» con ${D.fatti[G.n].l} ${D.fatti[G.n].l === 1 ? 'ladro' : 'ladri'} in ${(D.fatti[G.n].t / 10).toFixed(1).replace('.', ',')} secondi. Fai meglio?`; try { if (navigator.share && G.tocco) await navigator.share({ title: 'Banda di uno', text, url }); else { await navigator.clipboard.writeText(text + ' ' + url); avviso('Sfida copiata: incollala dove vuoi'); } } catch (e) { if (e.name !== 'AbortError') avviso('Non riesco a copiare il collegamento'); } }
// gli ultimi secondi del colpo in un video, con la musica
async function video() {
  suono.sveglia(); const tipo = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)), da = Math.max(0, Math.floor((G.esito.t * 6 - 420) / 120) * 120), a = suono.uscita(), fl = $('tela').captureStream(30); a.flusso.getAudioTracks().forEach(t => fl.addTrack(t)); const pezzi = []; let R; try { R = new MediaRecorder(fl, { mimeType: tipo, videoBitsPerSecond: 6e6 }); } catch { a.chiudi(); return avviso('Questo browser non registra video'); }
  R.ondataavailable = e => e.data.size && pezzi.push(e.data); R.onstop = async () => { a.chiudi(); fl.getTracks().forEach(t => t.stop()); const b = new Blob(pezzi, { type: tipo.split(';')[0] }), f = new File([b], `banda-di-uno-${G.n + 1}.${tipo.includes('mp4') ? 'mp4' : 'webm'}`, { type: b.type }); G.video = b.size; esito(); G.file = f; S.querySelector('.esito p').innerHTML = `Il video è pronto. <button class="forte" data-a="prendi">Salva o condividi</button>`; };
  gira(G.banda, { da, poi: () => { R.state !== 'inactive' && R.stop(); } }); G.film.rec = R; $('salta').hidden = true; R.start(); G.film.dopo = () => $('salta').hidden = false;
}
async function prendi() { const f = G.file; try { if (G.tocco && navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f], title: 'Banda di uno' }); } catch (e) { if (e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }

// --- comandi
S.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; suono.sveglia(); suono.tasto(); const a = b.dataset.a; ({ gioca: () => inizia(+b.dataset.n), colpi, opzioni, menu, chiudi: () => G.stato === 'pausa' ? (G.stato = G.prima, pausa()) : menu(), opzioni2: opzioni, riprendi, idea, daccapo: () => inizia(G.n), tieni, rifai, manda, video, prendi })[a]?.(); });
S.addEventListener('input', e => { const o = e.target.dataset.o; if (!o) return; D[o] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value; suono.vm = D.musica; suono.ve = D.effetti; sc.calmo = D.calmo; suono.sveglia(); suono.volumi(); arch.scrivi(); });
function riprendi() { mostra(''); G.stato = G.prima; G.tasti.clear(); }
const lega = (id, f) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); suono.sveglia(); if (!$(id).disabled) f(e); });
lega('azione', azione); lega('riavvolgi', () => G.stato === 'gira' && tieni()); lega('rifai', rifai); lega('ferma', pausa); lega('avanti', () => { if (G.stato === 'pronti') G.stato = 'gira'; G.veloce = true; }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('avanti').addEventListener(t, () => G.veloce = false); $('salta').addEventListener('click', () => G.film && finefilm());
for (const [id, f] of [['azione', azione], ['riavvolgi', tieni], ['rifai', rifai], ['ferma', pausa]]) $(id).addEventListener('click', e => { if (e.detail === 0) f(); });
addEventListener('keydown', e => {
  if (e.repeat && e.code !== 'Tab') { if (e.code === 'Space') e.preventDefault(); return; } suono.sveglia(); const gioca = ['pronti', 'gira'].includes(G.stato); if (gioca && /^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (gioca && document.activeElement !== document.body) document.activeElement.blur?.(); G.tasti.add(e.code);
  if (e.code === 'Escape' || e.code === 'KeyP') { if (gioca) pausa(); else if (G.stato === 'pausa') riprendi(); else if (G.stato === 'film' && !G.film.rec) finefilm(); else if (G.stato === 'menu') menu(); return; }
  if (gioca) { if (e.code === 'Space' || e.code === 'KeyE') azione(); if (e.code === 'KeyR' || e.code === 'Enter') G.stato === 'gira' && tieni(); if (e.code === 'KeyZ' || e.code === 'Backspace') rifai(); if (e.code === 'KeyF') { if (G.stato === 'pronti') G.stato = 'gira'; G.veloce = true; } }
  else if (G.stato === 'scelta') { if (e.code === 'KeyZ' || e.code === 'Backspace') rifai(); if (e.code === 'KeyR') tieni(); if (e.code === 'Enter' && document.activeElement === document.body) S.querySelector('.forte')?.click(); } else if (e.code === 'Enter' && document.activeElement === document.body && G.stato !== 'pausa') S.querySelector('.forte')?.click();
});
addEventListener('keyup', e => { G.tasti.delete(e.code); if (e.code === 'KeyF') G.veloce = false; }); addEventListener('blur', () => { G.tasti.clear(); G.leva = null; G.veloce = false; });
const tela = $('tela'), lv = $('leva'); let base = null;
tela.addEventListener('pointerdown', e => { suono.sveglia(); if (e.pointerType !== 'mouse' && !G.tocco) { G.tocco = true; document.body.classList.add('tocco'); } if (!['pronti', 'gira'].includes(G.stato) || G.leva || (e.pointerType === 'mouse' && e.button)) return; tela.setPointerCapture(e.pointerId); base = { x: e.clientX, y: e.clientY }; G.leva = { id: e.pointerId, x: 0, y: 0 }; lv.hidden = false; lv.className = ''; lv.style.left = base.x + 'px'; lv.style.top = base.y + 'px'; lv.firstChild.style.transform = ''; });
tela.addEventListener('pointermove', e => { const l = G.leva; if (!l || l.id !== e.pointerId) return; let x = e.clientX - base.x, y = e.clientY - base.y, d = Math.hypot(x, y); if (d > 62) { base.x += x * (1 - 62 / d); base.y += y * (1 - 62 / d); x *= 62 / d; y *= 62 / d; d = 62; lv.style.left = base.x + 'px'; lv.style.top = base.y + 'px'; } const k = d < 9 ? 0 : Math.min(1, d / 34) / d; l.x = x * k; l.y = y * k; lv.firstChild.style.transform = `translate(${x}px,${y}px)`; });
for (const t of ['pointerup', 'pointercancel']) tela.addEventListener(t, e => { if (G.leva?.id === e.pointerId) { G.leva = null; posaLeva(); } });
function posaLeva() { const m = sc.margini; if (!document.body.classList.contains('tocco')) { lv.hidden = true; return; } lv.hidden = false; lv.className = 'ferma'; lv.style.left = '90px'; lv.style.top = innerHeight - 96 + 'px'; lv.firstChild.style.transform = ''; }
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('visibilitychange', () => { if (document.hidden) { pausa(); suono.c?.suspend(); } else suono.c?.resume(); });
let padP = []; function pad() { const p = [...(navigator.getGamepads?.() || [])].find(Boolean); G.pad = null; if (!p) return; const [x, y] = p.axes; if (Math.hypot(x, y) > .22) G.pad = { x, y }; const b = p.buttons.map(b => b.pressed), giu = i => b[i] && !padP[i]; if (giu(0)) { if (['pronti', 'gira'].includes(G.stato)) azione(); else S.querySelector('.forte')?.click(); } if (giu(2)) tieni(); if (giu(1)) rifai(); if (giu(9)) G.stato === 'pausa' ? riprendi() : pausa(); if (b[7] && !padP[7]) G.veloce = true; if (!b[7] && padP[7]) G.veloce = false; padP = b; }

function misure() { const w = innerWidth, h = innerHeight, t = document.body.classList.contains('tocco'), v = h > w; Object.assign(sc.margini, t ? v ? { su: 142, giu: 206, sx: 10, dx: 10 } : { su: 60, giu: 58, sx: 96, dx: 190 } : { su: 78, giu: 84, sx: 24, dx: 24 }); if (!G.leva) posaLeva(); }
addEventListener('resize', misure);

// --- ciclo
const suonano = n => new Set(Array.from({ length: n }, (_, i) => i));
function passi(C, dt, vel, com) { G.acc += dt * vel / PASSO; let n = 0; while (G.acc >= 1 && n++ < 12 && !C.finito) { G.acc--; C.passo(com?.(), G.vuoleAz); G.vuoleAz = false; if (C === G.C && C.t % 2 === 0) G.storia.push(foto(C)); } if (C.finito) G.acc = 0; }
ciclo((dt, ora, ms) => {
  pad(); G.orologio += dt; const dpr = Math.min(devicePixelRatio || 1, 2); sc.taglia(innerWidth, innerHeight, dpr * q.passo(ms)); if (G.vert !== sc.verticale) { G.vert = sc.verticale; if (sc.modo === 'pianta') { sc.costruisci(G.P); if (G.stato !== 'film' && G.stato !== 'esito') sc.percorsi(G.banda); } sc.taglio2 = true; } const luogo = LIVELLI[G.n].luogo; let film = null;
  if (G.stato === 'menu') { const t = G.orologio * 60; sc.animaPiazza(t / 60); suono.segui(t, 60, Math.floor(t / 1920) % 4, suonano(quanti()), presi().size > 5); }
  else if (G.stato === 'pronti' || G.stato === 'gira' || G.stato === 'colto') {
    const C = G.C, m = mossa(); if (G.stato === 'pronti') { const t = G.orologio * 60; suono.segui(t, 60, luogo, new Set()); if (Math.hypot(m.x, m.y) > .2) { G.stato = 'gira'; suono.pros = -1; } }
    if (G.stato === 'gira') { const vel = G.veloce ? 3 : 1; passi(C, dt, vel, mossa); suono.segui(C.t, 60 * vel, luogo, suonano(G.banda.length + 1)); eventi(C); if (C.vinto) { G.storia.push(foto(C)); vinto(); } else if (C.finito) scelta('tempo'); else if (C.io.stato === 'preso') { G.finita += dt; if (G.finita > .95) scelta(C.io.come === 'guardia' ? 'preso' : 'raggio'); } }
    if (G.stato === 'colto') { G.coltoT += dt; if (G.coltoT > 1.5) gira(G.banda); }
    if (G.stato !== 'film') { sc.mostra(foto(C), dt, { festa: G.stato === 'colto', io: C.io.i, bersaglio: C.io.mani >= 0 && C.io.stato === 'via' && G.stato === 'gira' ? C.mira(C.io) : null, orme: G.stato === 'pronti' ? .95 : .3 }); const r = C.t / C.fine; $('tempo').firstChild.style.transform = `scaleX(${1 - r})`; $('tempo').className = r > .8 ? 'poco' : ''; const f = C.cose.map(c => c.stato === 'furgone' ? 'si' : '').join(); if (G.vr !== f + G.n) { G.vr = f + G.n; $('refurtiva').innerHTML = C.cose.map(c => `<i class="${c.stato === 'furgone' ? 'si' : ''}"></i>`).join(''); } if (G.stato !== 'colto' && G.stato !== 'scelta') testi(); }
  }
  else if (G.stato === 'riavvolge') { G.riT += dt / G.riD; const k = Math.min(1, G.riT), e = 1 - k * k * (3 - 2 * k), i = Math.round(e * (G.storia.length - 1)); sc.mostra(G.storia[i], dt, { avanti: -1 }); $('tempo').firstChild.style.transform = `scaleX(${1 - G.storia[i].t / G.C.fine})`; if (k >= 1) nuova(); }
  else if (G.stato === 'film' || G.stato === 'esito') { const F = G.film, C = F.C; passi(C, dt, 1); suono.segui(C.t + F.coda * 60, 60, luogo, suonano(F.banda.length), !F.idea); if (G.stato === 'film') eventi(C, true); else C.eventi.length = 0; film = quadroFilm(); sc.mostra(foto(C), dt, { festa: C.vinto, numeri: !!F.idea || G.stato === 'esito' }); if (C.finito || (F.fino && C.t >= F.fino)) { F.coda += dt; if (F.coda > 1.6) { if (G.stato === 'film') { F.dopo?.(); finefilm(); } else { G.film = { ...F, C: new Colpo(G.P, F.banda, false), coda: 0 }; sc.taglio = true; suono.pros = -1; } } } }
  else if (G.C && G.stato !== 'menu') sc.mostra(G.storia[G.storia.length - 1], dt, { io: G.C.io.i });
  if (G.stato === 'esito') { if (sc.verticale) Object.assign(sc.margini, { su: 20, giu: Math.min(innerHeight * .56, 480), sx: 8, dx: 8 }); else Object.assign(sc.margini, { su: 20, giu: 20, sx: 10, dx: Math.min(390, innerWidth - 28) + innerWidth * .04 + 18 }); G.mis = 1; } else if (G.mis) { G.mis = 0; misure(); }
  sc.inquadra(dt, film); q.inizio(); sc.disegna(dt); q.fine();
});
G.tocco = matchMedia('(pointer:coarse)').matches; G.inizia = inizia; G.menu = menu; G.gira = gira; G.esegui = esegui; misure(); document.fonts?.load('40px Shrikhand').finally?.(() => {
  const m = /#c=(\d+)\.(\d)\.(\d+)/.exec(location.hash); if (m && LIVELLI[m[1] - 1]) { const n = m[1] - 1; G.sfida = { n, l: +m[2], t: +m[3] }; menu(); mostra(`<div class="foglio"><div class="carta"><h2>Ti hanno sfidato</h2><p>Colpo ${n + 1}, «${LIVELLI[n].nome}»: riuscito con <b>${m[2]} ${m[2] === '1' ? 'ladro' : 'ladri'}</b> in <b>${(m[3] / 10).toFixed(1).replace('.', ',')} secondi</b>.</p><p>Vince chi usa meno ladri. A parità, chi fa prima.</p><button class="forte" data-a="gioca" data-n="${n}">Accetto</button><div class="riga"><button class="piano" data-a="chiudi">Prima mi alleno</button></div></div></div>`); } else menu(); $('carica').className = 'via';
});
