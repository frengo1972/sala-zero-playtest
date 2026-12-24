// Marcia originale per orchestra sintetica: ottoni, archi, timpani e rullante, in minore. Note in semitoni dalla tonica, durate in quarti.
const A = [[0, 1.5], [-5, 0.5], [0, 1], [3, 1], [7, 3], [5, 0.5], [3, 0.5], [8, 1.5], [7, 0.5], [5, 1], [8, 1], [7, 4], [0, 1.5], [3, 0.5], [7, 1], [12, 1], [13, 2], [12, 1], [8, 1], [7, 1.5], [5, 0.5], [3, 1], [2, 1], [0, 4]];
const A2 = [...A.slice(0, 17), [8, 1], [11, 1], [14, 2], [12, 4], [null, 0]].slice(0, 21);
const B = [[12, 2], [10, 1], [8, 1], [10, 3], [5, 1], [7, 2], [10, 1], [15, 1], [12, 4], [8, 1.5], [10, 0.5], [12, 2], [5, 1.5], [7, 0.5], [8, 2], [7, 1], [8, 1], [11, 1], [14, 1], [7, 4]];
const T = 1 / 3, C = [[0, T], [0, T], [0, T], [0, 1], [7, 1], [0, 1], [1, T], [1, T], [1, T], [1, 1], [8, 1], [1, 1], [3, T], [3, T], [3, T], [3, 1], [10, 1], [7, 1], [11, 2], [7, 2]];
const m = [0, 3, 7], VI = [-4, 0, 3], VII = [-2, 2, 5], III = [3, 7, 10], iv = [-7, -4, 0], V = [-5, -1, 2], II = [1, 5, 8];
const dim = [6, 9, 12], mM = [0, 4, 7], IVM = [5, 9, 12], VM = [-5, -1, 2], iiM = [2, 5, 9], AC = [m, m, iv, V, m, II, V, m];
// Assedio: caccia in terzine
const H = [[0, 1], [7, 1], [5, T], [3, T], [2, T], [3, 1], [5, 1], [12, 1], [10, T], [8, T], [7, T], [8, 1], [7, 2], [3, 1], [0, 1], [2, 3], [null, 1], [0, 1], [7, 1], [8, T], [10, T], [12, T], [10, 1], [12, 1], [15, 1], [14, T], [12, T], [10, T], [12, 1], [8, 1], [7, 1], [5, 1], [2, 1], [0, 4]];
const G = [[15, 3], [14, 1], [12, 2], [10, 2], [8, 3], [7, 1], [7, 4], [12, 3], [10, 1], [8, 2], [5, 2], [7, 2], [11, 2], [14, 4]];
// Trincea: motivo breve che sale di grado
const R = [[0, 0.5], [0, 0.5], [3, 0.5], [0, 0.5], [6, 1], [5, 1], [0, 0.5], [0, 0.5], [3, 0.5], [0, 0.5], [8, 1], [7, 1], [0, 0.5], [0, 0.5], [3, 0.5], [5, 0.5], [10, 1], [8, 1], [7, 3], [null, 1], [5, 0.5], [5, 0.5], [8, 0.5], [5, 0.5], [12, 1], [10, 1], [8, 0.5], [10, 0.5], [12, 0.5], [8, 0.5], [15, 1], [14, 1], [12, 1.5], [11, 1.5], [8, 1], [7, 4]];
const L = [[12, 4], [13, 4], [15, 4], [14, 4], [17, 4], [18, 4], [19, 4], [19, 4]];
// Reattore: linea grave e poi archi sospesi
const N = [[0, 4], [1, 4], [0, 2], [-2, 2], [-1, 4], [3, 4], [1, 4], [0, 2], [1, 2], [-1, 4]], O = [[12, 3], [13, 1], [12, 4], [15, 3], [13, 1], [11, 4]];
// Finale: il tema passa in maggiore
const Z = [[0, 1.5], [-5, 0.5], [0, 1], [4, 1], [7, 3], [5, 0.5], [4, 0.5], [9, 1.5], [7, 0.5], [5, 1], [9, 1], [7, 4], [0, 1.5], [4, 0.5], [7, 1], [12, 1], [14, 2], [12, 1], [9, 1], [11, 2], [14, 2], [12, 4]];
const P = {
  I: { n: 4, ac: [m, m, II, V], mel: [] }, A: { n: 8, ac: AC, mel: A }, D: { n: 8, ac: AC, mel: A2, pieno: 1 }, B: { n: 8, ac: [VI, VII, III, m, VI, iv, V, V], mel: B, archi: 1 }, C: { n: 4, ac: [m, II, III, V], mel: C, squilli: 1 },
  J: { n: 2, ac: [m, V], mel: [] }, H: { n: 8, ac: [m, iv, m, V, m, VI, iv, m], mel: H }, H2: { n: 8, ac: [m, iv, m, V, m, VI, iv, m], mel: H, pieno: 1 }, G: { n: 8, ac: [m, VII, VI, V, iv, iv, V, V], mel: G, archi: 1 },
  R: { n: 8, ac: [m, m, iv, V, iv, VI, V, V], mel: R }, R2: { n: 8, ac: [m, m, iv, V, iv, VI, V, V], mel: R, pieno: 1 }, L: { n: 8, ac: [m, II, III, V, iv, dim, V, V], mel: L, archi: 1 },
  N: { n: 8, ac: [m, II, m, V, VI, II, II, V], mel: N, grave: 1 }, O: { n: 4, ac: [m, VI, III, V], mel: O, archi: 1 },
  Z: { n: 8, ac: [mM, mM, IVM, VM, mM, iiM, VM, mM], mel: Z, pieno: 1 }
};
for (const p of Object.values(P)) { let t = 0; p.ev = []; for (const [n, d] of p.mel) { if (n !== null) p.ev.push({ t, n, d }); t += d; } }
// Un brano per fase: battiti al minuto, quanto accelera con l'avanzare della fase, tonalità, ritmo, ordine delle parti
const BRANI = Object.fromEntries(Object.entries({
  quiete: [84, 0, 0, 'marcia', 'B O'], marcia: [104, 10, 0, 'marcia', 'I A D C B C D B I C'], caccia: [118, 12, 2, 'terzine', 'J H G H2 C G H2 B'], corsa: [134, 14, -2, 'corsa', 'J R L R2 C R2 L'],
  abisso: [126, 18, 3, 'battito', 'N O N O'], nucleo: [152, 12, 3, 'assalto', 'C D L D R2'], fuga: [168, 14, 1, 'fuga', 'J D B R2 C D L'], vittoria: [92, 0, 5, 'trionfo', 'Z']
}).map(([k, [bpm, sale, tono, ritmo, f]]) => { const forma = f.split(' ').map(q => P[q]); return [k, { bpm, sale, tono, ritmo, forma, tot: forma.reduce((s, p) => s + p.n * 4, 0) }]; }));
// Accompagnamenti. Ogni voce suona un quarto: x = { t, d, q (quarto nella battuta), bar, bs (basso), ac, hz, F, ult (ultima battuta della parte) }
const RITMI = {
  marcia(o, { t, d, q, bar, bs, hz, F, ult }) {
    for (const [a, v] of [[0, 1], [0.5, 0.62], [0.75, 0.72]]) { const n = q === 3 && a > 0 ? 7 : 0; o.corto(hz(bs + n - 24), t + a * d, 0.15 * v, -0.25); o.corto(hz(bs + n - 12), t + a * d, 0.07 * v, 0.3); }
    if (q === 0) o.cassa(t, 0.8); if (q === 0 || q === 2) o.timpano(hz(bs + (q ? 7 : 0) - 24) / (bs > 2 ? 2 : 1), t, 0.5); if (q === 3 && bar % 2) for (let i = 0; i < 3; i++) o.timpano(hz(bs - 24), t + i * d / 3, 0.28 + i * 0.09);
    for (const [a, v] of q % 2 ? (ult && q === 3 ? SEI : [[0, 0.9], [0.5, 0.4], [0.75, 0.5]]) : [[0, 0.5], [0.75, 0.35]]) o.rullo(t + a * d, 0.2 * v * (0.6 + 0.4 * F));
  },
  terzine(o, { t, d, q, bs, ac, hz, ult }) { // galoppo in dodici ottavi
    for (let i = 0; i < 3; i++) { const v = i ? 0.6 : 1; o.corto(hz(bs + (i === 1 ? 12 : i === 2 ? 7 : 0) - 24), t + i * d / 3, 0.15 * v, -0.25); o.corto(hz(ac[i] + (q % 2 ? 12 : 0)), t + i * d / 3, 0.045 * v, 0.35); }
    if (q % 2 === 0) { o.cassa(t, 0.8); o.timpano(hz(bs - 24), t, 0.5); } else o.timpano(hz(bs - 17), t + d * 2 / 3, 0.34); for (const [a, v] of ult && q > 1 ? SEI : q % 2 ? [[0, 1], [T, 0.35], [2 * T, 0.55]] : [[2 * T, 0.5]]) o.rullo(t + a * d, 0.18 * v);
  },
  corsa(o, { t, d, q, bar, bs, hz, ac, ult }) { // sedicesimi con accenti 3 + 3 + 2
    for (let i = 0; i < 4; i++) { const e = q * 4 + i, ac3 = e % 16 === 0 || e % 16 === 6 || e % 16 === 12, n = [0, 0, 3, 0, 0, 1, 0, 0, 0, 0, 3, 0, 5, 3, 1, 0][e % 16] + (bs - 24); o.corto(hz(n), t + i * d / 4, ac3 ? 0.17 : 0.085, -0.25); o.corto(hz(n + 12), t + i * d / 4, ac3 ? 0.08 : 0.04, 0.3); if (ac3) { o.cassa(t + i * d / 4, 0.75); o.timpano(hz(bs - 24), t + i * d / 4, 0.38); for (const [j, k] of ac.entries()) o.corto(hz(k), t + i * d / 4, 0.06, j * 0.4 - 0.4); } o.rullo(t + i * d / 4, ult && q > 1 ? 0.08 + 0.03 * (q * 4 + i - 8) : q % 2 && !i ? 0.17 : 0.045); } if (q === 0 && bar % 4 === 0) o.piatto(t, 0.1);
  },
  battito(o, { t, d, q, bar, bs, hz, F, ac }) { // cuore della macchina: due colpi, archi in tremolo, un ticchettio che non si ferma
    if (q % 2 === 0) { o.cassa(t, 0.95); o.cassa(t + d * 0.38, 0.6); o.timpano(hz(bs - 24), t, 0.42); } for (let i = 0; i < 4; i++) { o.corto(hz(bs - 24 + (i === 3 ? 1 : 0)), t + i * d / 4, i ? 0.07 : 0.14, -0.3); o.corto(hz(ac[(q + i) % 3] + 12), t + i * d / 4, 0.026 + 0.03 * F * (i === 2), i % 2 ? 0.6 : -0.6); } o.rullo(t + d / 2, 0.06); if (q === 3 && bar % 2) for (const [a, v] of SEI) o.timpano(hz(bs - 24), t + a * d, v * 0.4);
  },
  assalto(o, { t, d, q, bar, bs, hz, ac, ult }) { // ottavi battuti, rullante sul due e sul quattro, scale di archi
    for (let i = 0; i < 4; i++) { o.corto(hz(bs - 24 + (q === 3 && i > 1 ? 6 : 0)), t + i * d / 4, i % 2 ? 0.08 : 0.16, -0.25); o.corto(hz([0, 2, 3, 5, 7, 8, 11, 12, 12, 11, 8, 7, 5, 3, 2, 0][(q * 4 + i) % 16] + 12), t + i * d / 4, 0.036, i % 2 ? 0.5 : -0.5); }
    o.cassa(t, q % 2 ? 0.5 : 0.85); o.timpano(hz(bs - 24 + (q === 3 ? 7 : 0)), t, 0.42); if (q % 2 === 0) o.timpano(hz(bs - 24), t + d / 2, 0.3); for (const [a, v] of ult && q > 1 ? SEI : q % 2 ? [[0, 1], [0.5, 0.45], [0.75, 0.55]] : [[0.5, 0.45]]) o.rullo(t + a * d, 0.2 * v); if (q === 0 && bar % 2 === 0) o.piatto(t, 0.09);
  },
  fuga(o, { t, d, q, bar, bs, hz, ac, ult }) { // basso sul battere, rullante in levare, arpeggi che salgono
    o.corto(hz(bs - 24 + (q % 2 ? 7 : 0)), t, 0.19, -0.2); o.corto(hz(bs - 12), t + d / 2, 0.09, 0.2); o.corto(hz(bs - 12), t + d * 0.75, 0.06, 0.2); for (let i = 0; i < 4; i++) o.corto(hz(ac[i % 3] + 12 * (1 + (i === 3))), t + i * d / 4, 0.04, i % 2 ? 0.5 : -0.5);
    o.cassa(t, q % 2 ? 0.55 : 0.9); o.timpano(hz(bs - 24 + (q % 2 ? 7 : 0)), t, 0.36); for (const [a, v] of ult && q > 1 ? SEI : [[0.5, 1], [0.25, 0.25], [0.75, 0.4]]) o.rullo(t + a * d, 0.18 * v); if (q === 0) o.piatto(t, bar % 4 ? 0.05 : 0.12);
  },
  trionfo(o, { t, d, q, bar, bs, hz, ac, ult }) { if (q === 0) { o.cassa(t, 0.9); if (bar % 2 === 0) o.piatto(t, 0.13); } if (q % 2 === 0) o.timpano(hz(bs - 24 + (q ? 7 : 0)), t, 0.5); if (ult || q === 3) for (const [a, v] of SEI) o.timpano(hz(bs - 24), t + a * d, v * 0.35); for (let i = 0; i < 3; i++) o.arco(hz(ac[i] + 12), t + i * d / 3, d / 3, 0.035, i * 0.4 - 0.4); }
};
const SEI = [[0, 0.5], [0.167, 0.35], [0.333, 0.45], [0.5, 0.55], [0.667, 0.65], [0.833, 0.8]];
// Gli strumenti si sintetizzano una volta sola in brevi campioni: suonarli costa poco anche su un telefono
const HZ = 24000, PASSO = 3, BASSO = -28, ALTO = 32, nota0 = 261.63;
function voce(o, f, dur, { voci, det, att, f0, f1, f2, max, tenuta = 0.72 }) {
  const g = o.createGain(), q = o.createBiquadFilter(), F = k => Math.min(max, f * k); q.type = 'lowpass'; q.Q.value = 0.7; q.frequency.setValueAtTime(F(f0), 0); q.frequency.linearRampToValueAtTime(F(f1), att * 1.6); q.frequency.exponentialRampToValueAtTime(F(f2), Math.max(att * 2, dur * 0.5));
  g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1, att); g.gain.linearRampToValueAtTime(tenuta, dur * 0.7); g.gain.linearRampToValueAtTime(0, dur); q.connect(g); g.connect(o.destination);
  for (let i = 0; i < voci; i++) { const w = o.createOscillator(); w.type = 'sawtooth'; w.frequency.value = f; w.detune.value = (i - (voci - 1) / 2) * det * 2 + (i % 2 ? 1.5 : -1); w.connect(q); w.start(0); }
}
function rumore(o, f, a, dur, vol, tipo, Q = 0.8) { const n = o.createBuffer(1, o.length, HZ), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = o.createBufferSource(), b = o.createBiquadFilter(), g = o.createGain(); s.buffer = n; b.type = tipo; b.Q.value = Q; b.frequency.setValueAtTime(f, 0); b.frequency.exponentialRampToValueAtTime(a, dur); g.gain.setValueAtTime(vol, 0); g.gain.exponentialRampToValueAtTime(0.0001, dur); s.connect(b); b.connect(g); g.connect(o.destination); s.start(0); }
function battito(o, f, a, dur, vol, tipo = 'sine') { const w = o.createOscillator(), g = o.createGain(); w.type = tipo; w.frequency.setValueAtTime(f, 0); w.frequency.exponentialRampToValueAtTime(a, dur); g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(vol, 0.006); g.gain.exponentialRampToValueAtTime(0.0001, dur); w.connect(g); g.connect(o.destination); w.start(0); }
const STRUMENTI = { ottone: [2.6, { voci: 2, det: 5, att: 0.045, f0: 1.4, f1: 7, f2: 4, max: 6500 }], arco: [2.6, { voci: 3, det: 9, att: 0.13, f0: 4, f1: 6, f2: 5, max: 5200 }], corto: [0.24, { voci: 2, det: 8, att: 0.012, f0: 3, f1: 8, f2: 3, max: 4200, tenuta: 0.4 }] };
const PERCOSSE = { timpano: [0.9, o => { battito(o, 98, 65, 0.8, 1); rumore(o, 420, 90, 0.16, 0.5, 'lowpass'); }], cassa: [0.6, o => { battito(o, 82, 34, 0.5, 1); rumore(o, 900, 60, 0.12, 0.35, 'lowpass'); }], rullo: [0.12, o => { rumore(o, 3400, 1700, 0.09, 1, 'bandpass', 0.6); battito(o, 230, 170, 0.05, 0.45, 'triangle'); }], piatto: [2, o => rumore(o, 7500, 3800, 1.9, 1, 'highpass')] };
export class Marcia {
  constructor(au) { this.au = au; this.b = 0; this.c = {}; this.lati = new Map(); this.pronta = this.prepara().catch(() => { }); }
  async prepara() {
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, cuoci = (dur, f) => { const o = new OC(1, Math.ceil(dur * HZ), HZ); f(o); return o.startRendering(); };
    for (const [n, [dur, f]] of Object.entries(PERCOSSE)) this.c[n] = await cuoci(dur, f);
    for (const [n, [dur, d]] of Object.entries(STRUMENTI)) { const L = []; for (let k = BASSO; k <= ALTO; k += PASSO) L.push(await cuoci(dur, o => voce(o, nota0 * 2 ** (k / 12), dur, d))); this.c[n] = L; } this.ok = true;
  }
  battuta(id = this.id, pr = 0) { const p = BRANI[id]; return 60 / (p.bpm + p.sale * Math.max(0, Math.min(1, pr))); }
  // Cambio di brano: aspetta la fine della battuta e lega i due pezzi con un piatto
  scegli(id, subito) { if (id === this.id) { this.dopo = null; return; } if (subito || !this.id) { this.id = id; this.b = 0; this.dopo = null; } else this.dopo = id; }
  lato(pan) { const k = Math.round(pan * 5); let p = this.lati.get(k); if (!p) { const { ac, mus } = this.au; p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = k / 5; p.connect(mus); this.lati.set(k, p); } return p; }
  suona(b, t, vol, ritmo, dur, cad, pan) { const { ac } = this.au, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = ritmo; g.gain.setValueAtTime(vol, t); if (dur) { g.gain.setValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + cad); } s.connect(g); g.connect(this.lato(pan)); s.start(t); if (dur) s.stop(t + dur + cad + 0.02); }
  nota(n, f, t, dur, vol, cad, pan) { const k = Math.log2(f / nota0) * 12, i = Math.max(0, Math.min(this.c[n].length - 1, Math.round((k - BASSO) / PASSO))); this.suona(this.c[n][i], t, vol, 2 ** ((k - BASSO - i * PASSO) / 12), dur, cad, pan); }
  ottone(f, t, d, v, pan = 0) { this.nota('ottone', f, t, d * 0.92, v, 0.08, pan); }
  corto(f, t, v, pan = 0) { this.nota('corto', f, t, 0, v, 0, pan); }
  arco(f, t, d, v, pan = 0) { this.nota('arco', f, t, d, v, 0.2, pan); }
  timpano(f, t, v) { this.suona(this.c.timpano, t, v, f / 65, 0, 0, 0.2); }
  cassa(t, v) { this.suona(this.c.cassa, t, v, 1, 0, 0, 0); }
  rullo(t, v) { this.suona(this.c.rullo, t, v, 0.95 + Math.random() * 0.1, 0, 0, -0.2); }
  piatto(t, v) { this.suona(this.c.piatto, t, v, 1, 0, 0, 0.4); }
  // Un quarto di musica: forza 0-1 apre gli strati, pr 0-1 è il progresso della fase. Restituisce la durata
  quarto(t, F, pr = 0) {
    if (!this.ok) return 0.1; if (this.dopo && this.b % 4 === 0) { this.id = this.dopo; this.dopo = null; this.b = 0; this.piatto(t, 0.16); this.cassa(t, 0.9); }
    const z = BRANI[this.id], d = this.battuta(this.id, pr), ton = nota0 * 2 ** (z.tono / 12), hz = n => ton * 2 ** (n / 12); let b = this.b++ % z.tot, p; for (p of z.forma) { if (b < p.n * 4) break; b -= p.n * 4; }
    const q = b % 4, bar = b >> 2, ac = p.ac[bar], bs = ac[0] > 2 ? ac[0] - 12 : ac[0], ult = bar === p.n - 1;
    if (F < 0.25) { if (q === 0) ac.forEach((n, i) => this.arco(hz(n - 12), t, d * 4, 0.05, i / 2 - 0.5)); for (const e of p.ev) if (p.archi && Math.floor(e.t) === b) this.arco(hz(e.n), t + (e.t - b) * d, e.d * d, 0.045); return d; }
    RITMI[z.ritmo](this, { t, d, q, bar, bs, ac, hz, F, ult }); if (b === 0 && p.ev.length) this.piatto(t, 0.13);
    // armonia: accordi tenuti degli archi, colpi degli ottoni gravi
    if (q === 0) ac.forEach((n, i) => this.arco(hz(n), t, d * 3.8, p.archi ? 0.05 : 0.034, i * 0.5 - 0.5)); if (q === 0 || q === 2 && !p.archi && !p.grave) ac.forEach((n, i) => this.ottone(hz(n - 12), t, d * (p.archi ? 1.8 : 0.8), 0.055, i * 0.3 - 0.3)); if (q === 0) this.ottone(hz(bs - 24), t, d * 1.6, 0.13, 0.1);
    // tema
    for (const e of p.ev) if (Math.floor(e.t + 1e-6) === b) {
      const s = t + (e.t - b) * d, L = e.d * d; if (p.archi) { this.arco(hz(e.n), s, L, 0.085, -0.3); this.arco(hz(e.n + 12), s, L, 0.05, 0.3); this.ottone(hz(e.n - 12), s, L, 0.07, 0.2); }
      else if (p.squilli) { this.ottone(hz(e.n), s, L * 0.8, 0.1, 0.25); this.ottone(hz(e.n + 7), s, L * 0.8, 0.05, 0.4); this.ottone(hz(e.n - 12), s, L * 0.8, 0.08, -0.2); }
      else if (p.grave) { this.ottone(hz(e.n - 12), s, L, 0.13, -0.15); this.ottone(hz(e.n - 24), s, L, 0.12, 0.15); this.arco(hz(e.n + 12), s, L, 0.05, 0.3); }
      else { this.ottone(hz(e.n), s, L, 0.125, 0.12); this.ottone(hz(e.n - 12), s, L, 0.1, -0.15); if (p.pieno) { this.ottone(hz(e.n + 12), s, L, 0.045, 0.35); this.arco(hz(e.n + 12), s, L, 0.045, -0.4); } }
    }
    if (p.pieno && F > 0.6 && z.ritmo === 'marcia') for (let i = 0; i < 4; i++) this.corto(hz(ac[(b + i) % 3] + 12), t + i * d / 4, 0.03, i % 2 ? 0.5 : -0.5); return d;
  }
}
