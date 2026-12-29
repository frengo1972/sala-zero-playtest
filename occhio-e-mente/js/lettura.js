// Esercizi di lettura veloce.
import { h, bottone, attendi, gesto, tastierino, durata } from './ui.js';
import * as R from './regole.js';
import { pulisci } from './fonetica.js';
import { pref } from './preferenze.js';
import { brano, altriBrani } from './testi.js';

const centro = (...x) => h('div', { class: 'centro' }, x);

export async function campo(c) {
  const { distanza, tipo, ms, prove, quanti = 2 } = c.p; let giuste = 0; let risposta = 0;
  for (let k = 0; k < prove; k++) {
    c.avanti(k / prove); c.fase('Fissa il punto');
    const [a, b] = R.lampoLaterale(tipo, quanti), punto = h('i', { class: 'punto' }), sx = h('span', {}, a), dx = h('span', {}, b), v = h('div', { class: 'laterale' }, punto);
    c.el.replaceChildren(centro(v)); await attendi(800 + Math.random() * 500, c.segnale);
    sx.style.left = `max(1.6em, ${50 - distanza / 2}%)`; dx.style.left = `min(100% - 1.6em, ${50 + distanza / 2}%)`;
    v.append(sx, dx); await attendi(ms, c.segnale); sx.textContent = dx.textContent = tipo === 'parole' ? '####' : '#'.repeat(quanti); await attendi(120, c.segnale); sx.remove(); dx.remove();
    c.fase('Che cosa hai visto?'); const r0 = performance.now(); let date;
    if (tipo === 'parole') date = await gesto(c.segnale, ok => { const r = ['', '']; const colonna = (g, i) => { const bb = R.simili(g, 4).map(w => bottone(w, () => { r[i] = w; bb.forEach(x => x.setAttribute('aria-pressed', String(x.textContent === w))); if (r[0] && r[1]) setTimeout(() => ok(r), 160); }, 'scelta')); return h('div', {}, h('b', {}, i ? 'A destra' : 'A sinistra'), bb); }; c.el.replaceChildren(centro(h('div', { class: 'lati' }, colonna(a, 0), colonna(b, 1)))); });
    else date = await gesto(c.segnale, ok => { let s = ''; const q = [h('div', { class: 'scritto num' }), h('div', { class: 'scritto num' })], m = () => { q[0].textContent = s.slice(0, quanti); q[1].textContent = s.slice(quanti); }; m(); c.el.replaceChildren(centro(h('div', { class: 'lati' }, h('div', {}, 'A sinistra', q[0]), h('div', {}, 'A destra', q[1]))), h('div', { class: 'basso' }, tastierino(tipo === 'cifre' ? [...'0123456789'] : R.LETTERE, { scrivi: x => { if (s.length < quanti * 2) { s += x; m(); if (s.length === quanti * 2) setTimeout(() => s.length === quanti * 2 && ok([s.slice(0, quanti), s.slice(quanti)]), 260); } }, cancella: () => { s = s.slice(0, -1); m(); }, fine: () => ok([s.slice(0, quanti), s.slice(quanti)]) }))); });
    risposta += performance.now() - r0; const g = (date[0] === a) + (date[1] === b); giuste += g;
    c.fase(g === 2 ? 'Giusto' : 'Era questo'); c.el.replaceChildren(centro(h('div', { class: 'lati lampo', style: { '--n': 10 } }, h('span', {}, a), h('span', {}, b)))); await attendi(g === 2 ? 350 : 1100, c.segnale);
  }
  const resa = giuste / (prove * 2);
  return { resa, punti: Math.round(distanza * resa), tm: ms / 1000 * prove, tr: risposta / 1000, n: prove * 2, err: prove * 2 - giuste, misure: [['Larghezza', distanza + '%'], ['Visione', ms + ' ms'], ['Colti', `${giuste} su ${prove * 2}`]] };
}

export async function lampo(c) {
  const { cifre, ms, prove } = c.p; let bene = 0, cifreGiuste = 0, risposta = 0; const righe = [];
  for (let k = 0; k < prove; k++) {
    c.avanti(k / prove); c.fase('Guarda il centro'); const s = R.caso(1, 9) + R.cifreCasuali(cifre - 1), v = h('div', { class: 'lampo num', style: { '--n': cifre } }, h('i', { class: 'punto', style: { display: 'inline-block' } }));
    c.el.replaceChildren(centro(v)); await attendi(700 + Math.random() * 400, c.segnale); v.textContent = s; await attendi(ms, c.segnale); v.textContent = '#'.repeat(cifre); await attendi(130, c.segnale);
    c.fase('Scrivi il numero'); const r0 = performance.now();
    const d = await gesto(c.segnale, ok => { let x = ''; const q = h('div', { class: 'scritto num', style: { '--n': cifre } }), m = () => { q.textContent = x; }; c.el.replaceChildren(centro(q), h('div', { class: 'basso' }, tastierino([...'0123456789'], { scrivi: y => { if (x.length < cifre) { x += y; m(); } if (x.length === cifre) setTimeout(() => x.length === cifre && ok(x), 260); }, cancella: () => { x = x.slice(0, -1); m(); }, fine: () => ok(x) }))); });
    risposta += performance.now() - r0; const g = [...s].filter((y, i) => y === d[i]).length; cifreGiuste += g; if (d === s) bene++; righe.push([s, d]);
    c.fase(d === s ? 'Giusto' : 'Era questo'); c.el.replaceChildren(centro(h('div', { class: 'lampo num', style: { '--n': cifre } }, s))); await attendi(d === s ? 350 : 1200, c.segnale);
  }
  const resa = bene / prove; // il punteggio cresce con le cifre e con la brevità
  return { resa, punti: Math.round(cifre * (1000 / ms) ** .5 * 10 * (cifreGiuste / (cifre * prove))), tm: ms / 1000 * prove, tr: risposta / 1000, n: prove, err: prove - bene, misure: [['Cifre', cifre], ['Visione', ms + ' ms'], ['Numeri esatti', `${bene} su ${prove}`]], dettagli: h('ol', { class: 'correzione num' }, righe.map(([s, d], i) => h('li', { class: s === d ? 'ok' : '' }, h('i', {}, String(i + 1)), h('b', {}, s), s === d ? '' : h('s', {}, d || 'niente')))) };
}

export async function schulte(c) {
  const { lato, mescola, buono = 1.5 } = c.p, n = lato * lato, fila = R.ordineSchulte(n, c.p), ordine = R.mescola(Array.from({ length: n }, (_, i) => i + 1)); let cerca = fila[0], err = 0; const tempi = []; let t = performance.now(); const t0 = t;
  const i = setInterval(() => c.tempo(durata(Math.floor((performance.now() - t0) / 1000))), 250); c.segnale.addEventListener('abort', () => clearInterval(i)); c.fase(`Cerca il ${cerca}`);
  await gesto(c.segnale, ok => c.el.replaceChildren(h('div', { class: 'schulte num', style: { 'grid-template-columns': `repeat(${lato}, 1fr)`, '--lato': lato } }, ordine.map((x, i) => h('button', { type: 'button', class: lato % 2 && i === (n - 1) / 2 ? 'mezzo' : '', onpointerdown: e => tocca(e.currentTarget), onclick: e => { if (!e.detail) tocca(e.currentTarget); } }, String(x))), lato % 2 ? null : h('i', { class: 'punto' })), (tocca.ok = ok, '')));
  function tocca(b) { const x = +b.textContent; if (x !== cerca) { err++; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 220); return; } const a = performance.now(); tempi.push((a - t) / 1000); t = a; cerca = fila[tempi.length]; c.avanti(tempi.length / n); if (tempi.length === n) return tocca.ok(); c.fase(`Cerca il ${cerca}`); if (mescola) { const nuovi = R.mescola(ordine); c.el.querySelectorAll('.schulte button').forEach((y, i) => { y.textContent = String(nuovi[i]); }); } }
  clearInterval(i); c.tempo(''); const s = (performance.now() - t0) / 1000, per = s / n, resa = err <= 2 && per <= buono ? 1 : per > buono * 1.87 || err > n / 3 ? .4 : .75;
  return { resa, voto: Math.max(0, Math.min(R.votoRitmo(buono / per), 100 - err * 10)), punti: Math.round(n / s * 600 * Math.max(.3, 1 - err / n)) / 10, tm: s, tr: 0, n, err, misure: [['Tempo', durata(s)], ['Per numero', (Math.round(per * 100) / 100).toLocaleString('it-IT') + ' s'], ['Tocchi sbagliati', err]] };
}

// Parole lampo: da una a quattro parole insieme. Si scelgono tra parole simili, oppure si scrivono.
export async function parolampo(c) {
  const { lettere, quante, ms, prove, scrivi } = c.p, gia = new Set(); let bene = 0, risposta = 0, segni = 0; const righe = [], una = quante === 1;
  const v = h('div', { class: 'lampo parola' }), campo = scrivi ? h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': una ? 'La parola che hai visto' : 'Le parole che hai visto, separate da uno spazio' }) : null, sotto = h('div', { class: 'risposte' });
  const dillo = p => { const lunga = Math.max(...p.map(x => x.length)); v.style.setProperty('--n', Math.max(lunga, Math.min(16, p.join('  ').length))); v.replaceChildren(...p.map(x => h('span', {}, x))); };
  c.el.replaceChildren(h('div', { class: 'vista-parola' }, v), scrivi ? h('div', { class: 'risposte' }, campo, sotto) : sotto); campo?.focus();
  for (let k = 0; k < prove; k++) {
    const { giuste, scelte } = R.provaLampo(c.p, gia); segni += giuste.join('').length; c.avanti(k / prove); c.fase('Guarda il centro'); sotto.replaceChildren(); v.replaceChildren(h('i', { class: 'punto', style: { display: 'inline-block' } })); await attendi(700 + Math.random() * 400, c.segnale);
    dillo(giuste); await attendi(ms, c.segnale); dillo(giuste.map(x => '#'.repeat(x.length))); await attendi(130, c.segnale); v.replaceChildren();
    c.fase(scrivi ? una ? 'Scrivi la parola' : `Scrivi le ${quante} parole` : una ? 'Quale parola era?' : `Tocca le ${quante} parole`); const r0 = performance.now();
    const date = await gesto(c.segnale, ok => {
      if (scrivi) { const fine = () => ok(campo.value.split(/[\s,;]+/).filter(Boolean)); campo.value = ''; campo.focus(); campo.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); fine(); } }; return sotto.replaceChildren(bottone('Conferma', fine, 'azione larga')); }
      const prese = new Set(); sotto.replaceChildren(h('div', { class: 'scelte-lampo', style: { '--col': una ? 1 : quante === 4 ? 3 : 2 } }, scelte.map(w => bottone(w, e => { if (prese.size === quante) return; if (!prese.delete(w)) prese.add(w); e.currentTarget.setAttribute('aria-pressed', String(prese.has(w))); if (prese.size === quante) setTimeout(() => ok([...prese]), una ? 0 : 200); }, 'scelta', { 'aria-pressed': 'false' }))));
    });
    if (campo) { campo.onkeydown = null; campo.focus(); } risposta += performance.now() - r0;
    const viste = date.map(pulisci), n = giuste.filter(w => viste.includes(pulisci(w))).length, tutte = n === quante, errate = date.filter(d => !giuste.some(w => pulisci(w) === pulisci(d))); bene += n; righe.push([giuste, errate, tutte]);
    c.fase(tutte ? 'Giusto' : una ? 'Era questa' : `${n} su ${quante}`); sotto.replaceChildren(); dillo(giuste); await attendi(tutte ? 350 : 1000 + quante * 200, c.segnale);
  }
  const n = prove * quante;
  return { resa: bene / n, punti: Math.round(segni / prove * (1000 / ms) ** .5 * 10 * bene / n), tm: ms / 1000 * prove, tr: risposta / 1000, n, err: n - bene, gr: scrivi ? 'scrivi' : 'scegli', misure: [['Parole insieme', quante], ['Visione', ms + ' ms'], ['Parole esatte', `${bene} su ${n}`]], dettagli: h('ol', { class: 'correzione' }, righe.map(([g, d, t], i) => h('li', { class: t ? 'ok' : '' }, h('i', {}, String(i + 1)), h('b', {}, g.join(', ')), t ? '' : h('s', {}, d.join(', ') || 'niente')))) };
}

const orologio = c => { const t0 = performance.now(), i = setInterval(() => c.tempo(durata(Math.floor((performance.now() - t0) / 1000))), 250); c.segnale.addEventListener('abort', () => clearInterval(i)); return () => { clearInterval(i); c.tempo(''); return (performance.now() - t0) / 1000; }; };

// Parole nascoste: si trascina il dito dalla prima all'ultima lettera, oppure si toccano le due lettere.
export async function cerca(c) {
  const { lato, quante, versi } = c.p, s = R.schema(c.p), trovate = new Set(); let err = 0, da = null, mosso = false;
  const celle = s.celle.map((x, i) => h('button', { type: 'button', 'data-i': i, onclick: e => { if (!e.detail) tocca(i); } }, x)), griglia = h('div', { class: 'lettere', style: { 'grid-template-columns': `repeat(${lato}, 1fr)`, '--lato': lato } }, celle), voci = new Map(s.parole.map(([w]) => [w, h('li', {}, w.toLowerCase())])), messaggio = h('p', { class: 'tenue fumetto', 'aria-live': 'polite' }, 'Trascina il dito sulla parola, oppure tocca la prima e l’ultima lettera.');
  const segna = v => celle.forEach((x, i) => x.classList.toggle('scelta-ora', v.includes(i))), sotto = e => { const r = griglia.getBoundingClientRect(), q = z => Math.min(lato - 1, Math.max(0, Math.floor(z * lato))); return q((e.clientY - r.top) / r.height) * lato + q((e.clientX - r.left) / r.width); };
  c.fase(`Trova ${quante} parole`); const ferma = orologio(c); let finito;
  function prova(a, b) {
    const v = R.linea(a, b, lato), t = v.map(i => s.celle[i]).join(''), z = [...t].reverse().join(''), w = [t, z].find(x => voci.has(x) && !trovate.has(x)); segna([]); da = null;
    if (w) { trovate.add(w); v.forEach(i => celle[i].classList.add('presa')); voci.get(w).classList.add('fatta'); messaggio.textContent = `Trovata: ${w.toLowerCase()}.`; c.avanti(trovate.size / quante); if (trovate.size === quante) setTimeout(finito, 350); return; }
    if (v.length < 3 || trovate.has(t) || trovate.has(z)) return;
    err++; v.forEach(i => celle[i].classList.add('no')); setTimeout(() => v.forEach(i => celle[i].classList.remove('no')), 260); messaggio.textContent = s.inganni.some(x => x === t || x === z) ? 'Questa parola c’è, ma non è nell’elenco.' : 'Qui non c’è una parola dell’elenco.';
  }
  function tocca(i) { if (da == null) { da = i; segna([i]); } else if (da === i) { da = null; segna([]); } else prova(da, i); }
  let giu = null;
  griglia.addEventListener('pointerdown', e => { if (giu != null || e.button) return; e.preventDefault(); giu = sotto(e); mosso = false; griglia.setPointerCapture(e.pointerId); if (da == null) segna([giu]); });
  griglia.addEventListener('pointermove', e => { if (giu == null) return; const q = sotto(e); if (q !== giu) mosso = true; if (mosso) segna(R.linea(giu, q, lato)); });
  griglia.addEventListener('pointerup', e => { if (giu == null) return; const a = giu, b = sotto(e); giu = null; if (mosso && a !== b) prova(a, b); else if (mosso) { segna([]); da = null; } else tocca(a); });
  griglia.addEventListener('pointercancel', () => { giu = null; segna([]); });
  await gesto(c.segnale, ok => { finito = ok; c.el.replaceChildren(h('ul', { class: 'da-trovare' }, [...voci.values()]), griglia, messaggio, h('div', { class: 'basso' }, bottone('Mostra le parole che mancano', ok, 'piatta'))); });
  const sec = ferma(), n = trovate.size, buono = 3 + lato * lato / 12 + (versi === 8 ? 3 : 0), per = sec / Math.max(1, n), quota = n / quante;
  for (const [w, v] of s.parole) if (!trovate.has(w)) v.forEach(i => celle[i].classList.add('manca')); celle.forEach(x => { x.disabled = true; x.classList.remove('no', 'scelta-ora'); });
  return { resa: quota * (per <= buono && err <= 3 ? 1 : per <= buono * 2 ? .8 : .65), voto: Math.max(0, Math.min(R.votoDi('cerca', quota), R.votoRitmo(buono / per), 100 - err * 6)), punti: Math.round(n * lato * lato / sec * quota * Math.max(.5, 1 - err / 20) * 10), tm: sec, tr: 0, n: quante, err: quante - n + err, misure: [['Trovate', `${n} su ${quante}`], ['Tempo', durata(sec)], ['Tentativi sbagliati', err]], nota: n < quante ? 'Le parole che mancavano hanno il bordo rosso.' : '', dettagli: h('div', { class: 'soluzione' }, griglia, h('ul', { class: 'da-trovare' }, [...voci.values()])) };
}

// Numeri nascosti: il numero da cercare sta sopra la tabella di coppie o triplette.
export async function trova(c) {
  const { cifre, colonne, righe, mescola, simili } = c.p, s = R.numeriSparsi(c.p), n = s.cerca.length; let k = 0, err = 0;
  const chi = h('p', { class: 'bersaglio num', 'aria-live': 'polite' }, s.cerca[0]), celle = s.celle.map(x => h('button', { type: 'button', onpointerdown: e => tocca(e.currentTarget), onclick: e => { if (!e.detail) tocca(e.currentTarget); } }, x)); let finito;
  function tocca(b) {
    if (k >= n) return; if (b.textContent !== s.cerca[k]) { err++; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 220); return; }
    b.classList.add('si'); setTimeout(() => b.classList.remove('si'), 220); c.avanti(++k / n); if (k === n) return setTimeout(finito, 200); chi.textContent = s.cerca[k];
    if (mescola) R.mescola(s.celle).forEach((x, i) => { celle[i].textContent = x; });
  }
  c.fase('Trova questo numero'); const ferma = orologio(c);
  await gesto(c.segnale, ok => { finito = ok; c.el.replaceChildren(chi, h('div', { class: 'numeri-sparsi num', style: { 'grid-template-columns': `repeat(${colonne}, 1fr)`, '--righe': righe, '--col': colonne } }, celle)); });
  const sec = ferma(), per = sec / n, buono = 1 + colonne * righe * (simili ? .055 : .045) + (cifre === 3 ? .3 : 0);
  return { resa: err <= 1 && per <= buono ? 1 : per > buono * 2 || err > n / 2 ? .4 : .75, voto: Math.max(0, Math.min(R.votoRitmo(buono / per), 100 - err * 10)), punti: Math.round(n * colonne * righe / sec * Math.max(.3, 1 - err / n)), tm: sec, tr: 0, n, err, misure: [['Tempo', durata(sec)], ['Per numero', (Math.round(per * 10) / 10).toLocaleString('it-IT') + ' s'], ['Tocchi sbagliati', err]] };
}

// Domande dopo una lettura: restituisce la quota di risposte giuste e la correzione.
async function domande(c, b) {
  const scritte = R.pesca(b.q || [], 4).map(x => ({ d: x[0], o: R.mescola(x.slice(1)), g: x[1] })), q = scritte.length ? scritte : R.domandeAutomatiche(b.p.join(' '), await altriBrani(b.id), 4); let bene = 0;
  for (let k = 0; k < q.length; k++) {
    const { d, f, o, g } = q[k]; c.fase(`Domanda ${k + 1} di ${q.length}`); c.avanti(k / q.length);
    await gesto(c.segnale, ok => { const bb = o.map(x => bottone(x, () => { if (x === g) bene++; bb.forEach(y => { y.disabled = true; if (y.textContent === g) y.classList.add('giusta'); else if (y.textContent === x) y.classList.add('errata'); }); sotto.hidden = false; sotto.firstChild.focus(); }, 'opzione')), sotto = h('div', { class: 'basso', hidden: true }, bottone(k + 1 < q.length ? 'Avanti' : 'Vedi il risultato', ok, 'azione larga')); c.el.replaceChildren(h('div', { style: { display: 'grid', gap: '.8rem', margin: 'auto 0' } }, h('h2', {}, d), f ? h('p', { class: 'brano' }, f) : null, bb), sotto); c.el.scrollTop = 0; });
  }
  return { bene, tot: q.length };
}
const fonte = b => h('p', { class: 'tenue' }, b.mio ? 'Un tuo testo.' : [`${b.a}, `, h('i', {}, b.o), b.u ? ['. ', h('a', { href: b.u, target: '_blank', rel: 'noopener' }, 'Leggi la fonte')] : null]);
const esitoLettura = (b, n, s, { bene, tot }, altre = []) => { const wpm = Math.round(n / s * 60), q = tot ? bene / tot : 0; return { resa: q, punti: R.punteggioLV(n, s, q), pm: wpm, tm: s, tr: 0, n: tot, err: tot - bene, vale: q >= .7, x: b.id, gr: b.gr, d: b.t, misure: [...altre, ['Velocità', `${wpm} parole/min`], ['Comprensione', `${Math.round(q * 100)}%`], ['Tempo', durata(s)]], nota: q < .7 ? 'Sotto il 70% di comprensione la prova non vale come record. Rallenta un poco.' : '', dettagli: fonte(b) }; };

export async function lettura(c) {
  const b = await brano(c.p.testo, c.p), n = R.quanteParole(b.p.join(' ')); c.fase(b.t);
  await gesto(c.segnale, ok => c.el.replaceChildren(centro(h('h2', {}, b.t), fonte(b), h('p', {}, `${n} parole. Il tempo parte quando tocchi il pulsante.`), bottone('Comincia a leggere', ok))));
  const t0 = performance.now(); await gesto(c.segnale, ok => { c.el.replaceChildren(h('article', { class: 'brano', lang: 'it' }, b.p.map(x => h('p', {}, x))), h('div', { style: { padding: '1.6rem 0' } }, bottone('Ho finito di leggere', ok, 'azione larga'))); c.el.scrollTop = 0; c.el.onscroll = () => c.avanti(c.el.scrollTop / Math.max(1, c.el.scrollHeight - c.el.clientHeight)); });
  c.el.onscroll = null; const s = (performance.now() - t0) / 1000, r = esitoLettura(b, n, s, await domande(c, b));
  // la velocità raggiunta davvero può valere un livello più alto di quello scelto, al massimo di tre alla volta
  const liv = c.liv || 1, vero = r.pm <= 1200 && r.resa >= R.SOGLIE.lettura[0] ? Math.min(liv + 3, R.livelloLettura(r.pm)) : liv; if (vero > liv) r.liv = vero;
  r.voto = Math.min(R.votoDi('lettura', r.resa), R.votoRitmo(r.pm / R.parametri('lettura', Math.max(liv, vero)).ritmo));
  if (r.pm > 1200) { r.voto = 0; r.vale = false; r.nota = 'Oltre 1200 parole al minuto è uno sguardo veloce, non una lettura: la prova non vale come record.'; }
  return r;
}

// Righe con i punti di fissità: si misura il testo con il carattere scelto e si divide ogni riga in tanti gruppi quanti sono i punti.
export async function fissita(c) {
  const { punti, parole, colonna, giro, stretta } = c.p, b = await brano(null, { max: 330, min: 90 }), pw = b.p.join(' ').split(/\s+/), n = R.quanteParole(b.p.join(' ')); c.fase(giro ? 'Righe a rombo' : `${punti} ${punti === 1 ? 'punto' : 'punti'} per riga`);
  await document.fonts.load(`${pref.corpo}px ${getComputedStyle(document.documentElement).getPropertyValue('--font')}`).catch(() => {});
  const misura = document.createElement('canvas').getContext('2d'), corpo = Math.min(pref.corpo, Math.max(16, innerWidth / 19)); c.el.style.setProperty('--corpo', corpo + 'px'); misura.font = `${corpo}px ${getComputedStyle(document.documentElement).getPropertyValue('--font')}`;
  const largo = c.el.clientWidth - parseFloat(getComputedStyle(c.el).paddingLeft) * 2, spazio = misura.measureText(' ').width, max = punti === 1 ? Math.min(largo, misura.measureText('n').width * colonna) : Math.min(largo, corpo * 26) - (punti - 1) * spazio * 1.5; let righe = [], ora = [];
  const QUANTE = Math.max(3, Math.min(giro || 7, Math.floor((c.el.clientHeight - 40) / (corpo * 2.5)))), minimo = giro ? Math.min(max, misura.measureText('n').width * stretta) : max;
  // nel rombo ogni pagina ha una riga stretta in cima, la più larga al centro e di nuovo una stretta in fondo
  const largaFino = k => giro ? minimo + (max - minimo) * (1 - Math.abs(k % QUANTE * 2 / (QUANTE - 1) - 1)) : max;
  for (const w of pw) { if (ora.length && misura.measureText([...ora, w].join(' ')).width > largaFino(righe.length)) { righe.push(ora); ora = []; } ora.push(w); } if (ora.length) righe.push(ora);
  await gesto(c.segnale, ok => c.el.replaceChildren(centro(h('h2', {}, b.t), h('p', {}, giro ? 'Uno sguardo per riga, sempre al centro. Le righe si allargano e poi si stringono: cogli i lati senza muovere gli occhi.' : punti === 1 ? 'Uno sguardo per riga, al centro. Segui il punto e scendi.' : `Segui il punto: ${punti} sguardi per riga, senza tornare indietro.`), bottone('Comincia', ok))));
  const vista = h('div', { class: 'righe', style: { width: punti === 1 ? 'auto' : `min(100%, ${corpo * 26}px)`, margin: '0 auto' } }); c.el.replaceChildren(vista); const t0 = performance.now(); let previsto = 0;
  for (let p = 0; p < righe.length; p += QUANTE) {
    const pagina = righe.slice(p, p + QUANTE).map(r => R.dividi(r, punti)), dom = pagina.map(g => h('div', { class: 'riga' + (punti === 1 ? ' una' : ''), style: punti > 1 ? { 'justify-content': 'space-between' } : {} }, g.map(x => h('span', {}, x)))); vista.replaceChildren(...dom);
    for (let r = 0; r < dom.length; r++) { dom[r].classList.add('ora'); c.avanti((p + r) / righe.length); for (const s of dom[r].children) { s.classList.add('ora'); previsto += Math.max(140, R.quanteParole(s.textContent) / parole * 60000); await attendi(t0 + previsto - performance.now(), c.segnale); s.classList.remove('ora'); } dom[r].classList.replace('ora', 'letta'); if (!pref.copri) dom[r].classList.add('vedi'); }
  }
  const s = (performance.now() - t0) / 1000; c.el.style.removeProperty('--corpo'); return esitoLettura(b, n, s, await domande(c, b), giro ? [] : [['Punti per riga', punti]]);
}
export const rombo = fissita;
