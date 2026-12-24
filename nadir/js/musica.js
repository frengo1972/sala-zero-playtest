// Marcia originale per orchestra sintetica: ottoni, archi, timpani e rullante, in minore. Note in semitoni dalla tonica, durate in quarti.
const A = [[0, 1.5], [-5, 0.5], [0, 1], [3, 1], [7, 3], [5, 0.5], [3, 0.5], [8, 1.5], [7, 0.5], [5, 1], [8, 1], [7, 4], [0, 1.5], [3, 0.5], [7, 1], [12, 1], [13, 2], [12, 1], [8, 1], [7, 1.5], [5, 0.5], [3, 1], [2, 1], [0, 4]];
const A2 = [...A.slice(0, 17), [8, 1], [11, 1], [14, 2], [12, 4], [null, 0]].slice(0, 21);
const B = [[12, 2], [10, 1], [8, 1], [10, 3], [5, 1], [7, 2], [10, 1], [15, 1], [12, 4], [8, 1.5], [10, 0.5], [12, 2], [5, 1.5], [7, 0.5], [8, 2], [7, 1], [8, 1], [11, 1], [14, 1], [7, 4]];
const T = 1 / 3, C = [[0, T], [0, T], [0, T], [0, 1], [7, 1], [0, 1], [1, T], [1, T], [1, T], [1, 1], [8, 1], [1, 1], [3, T], [3, T], [3, T], [3, 1], [10, 1], [7, 1], [11, 2], [7, 2]];
const m = [0, 3, 7], VI = [-4, 0, 3], VII = [-2, 2, 5], III = [3, 7, 10], iv = [-7, -4, 0], V = [-5, -1, 2], II = [1, 5, 8];
const AC = [m, m, iv, V, m, II, V, m], AC2 = [m, m, iv, V, m, II, V, m], BC = [VI, VII, III, m, VI, iv, V, V], CC = [m, II, III, V];
const PARTI = { I: { n: 4, ac: [m, m, II, V], mel: [] }, A: { n: 8, ac: AC, mel: A }, D: { n: 8, ac: AC2, mel: A2, pieno: 1 }, B: { n: 8, ac: BC, mel: B, archi: 1 }, C: { n: 4, ac: CC, mel: C, squilli: 1 } };
for (const p of Object.values(PARTI)) { let t = 0; p.ev = p.mel.filter(e => e[1]).map(([n, d]) => { const e = { t, n, d }; t += d; return e; }); }
const FORMA = ['I', 'A', 'D', 'C', 'B', 'C', 'D', 'B', 'I', 'C'].map(k => PARTI[k]), TOT = FORMA.reduce((s, p) => s + p.n * 4, 0);
const ATTO = [{ bpm: 104, k: 0 }, { bpm: 108, k: 2 }, { bpm: 118, k: -2 }, { bpm: 98, k: 3 }, { bpm: 140, k: 1 }];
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
  battuta(tema) { return 60 / ATTO[tema].bpm; }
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
  // Un quarto di musica: forza 0-1 apre gli strati
  quarto(t, F, tema) {
    if (!this.ok) return;
    const d = this.battuta(tema), ton = 261.63 * 2 ** (ATTO[tema].k / 12), hz = n => ton * 2 ** (n / 12); let b = this.b++ % TOT, p; for (p of FORMA) { if (b < p.n * 4) break; b -= p.n * 4; }
    const q = b % 4, bar = b >> 2, ac = p.ac[bar], bs = ac[0] > 2 ? ac[0] - 12 : ac[0], calmo = F < 0.25, ult = bar === p.n - 1;
    if (calmo) { if (q === 0) ac.forEach((n, i) => this.arco(hz(n - 12), t, d * 4, 0.05, i / 2 - 0.5)); for (const e of p.ev) if (p.archi && Math.floor(e.t) === b) this.arco(hz(e.n), t + (e.t - b) * d, e.d * d, 0.045); return; }
    // fondo: ostinato di archi gravi, casse e timpani, rullante da marcia
    for (const [o, v] of [[0, 1], [0.5, 0.62], [0.75, 0.72]]) { const n = q === 3 && o > 0 ? 7 : 0; this.corto(hz(bs + n - 24), t + o * d, 0.15 * v, -0.25); this.corto(hz(bs + n - 12), t + o * d, 0.07 * v, 0.3); }
    if (q === 0) this.cassa(t, 0.8); if (q === 0 || q === 2) this.timpano(hz(bs + (q ? 7 : 0) - 24) / (bs > 2 ? 2 : 1), t, 0.5); if (q === 3 && bar % 2) for (let i = 0; i < 3; i++) this.timpano(hz(bs - 24), t + i * d / 3, 0.28 + i * 0.09);
    for (const [o, v] of q % 2 ? (ult && q === 3 ? [[0, 0.5], [0.167, 0.35], [0.333, 0.45], [0.5, 0.55], [0.667, 0.65], [0.833, 0.8]] : [[0, 0.9], [0.5, 0.4], [0.75, 0.5]]) : [[0, 0.5], [0.75, 0.35]]) this.rullo(t + o * d, 0.2 * v * (0.6 + 0.4 * F));
    if (b === 0 && p.ev.length) this.piatto(t, 0.13);
    // armonia: accordi tenuti degli archi, colpi degli ottoni gravi
    if (q === 0) ac.forEach((n, i) => this.arco(hz(n), t, d * 3.8, p.archi ? 0.05 : 0.034, i * 0.5 - 0.5)); if (q === 0 || q === 2 && !p.archi) ac.forEach((n, i) => this.ottone(hz(n - 12), t, d * (p.archi ? 1.8 : 0.8), 0.055, i * 0.3 - 0.3)); if (q === 0) this.ottone(hz(bs - 24), t, d * 1.6, 0.13, 0.1);
    // tema
    for (const e of p.ev) if (Math.floor(e.t + 1e-6) === b) {
      const s = t + (e.t - b) * d, L = e.d * d; if (p.archi) { this.arco(hz(e.n), s, L, 0.085, -0.3); this.arco(hz(e.n + 12), s, L, 0.05, 0.3); this.ottone(hz(e.n - 12), s, L, 0.07, 0.2); }
      else if (p.squilli) { this.ottone(hz(e.n), s, L * 0.8, 0.1, 0.25); this.ottone(hz(e.n + 7), s, L * 0.8, 0.05, 0.4); this.ottone(hz(e.n - 12), s, L * 0.8, 0.08, -0.2); }
      else { this.ottone(hz(e.n), s, L, 0.125, 0.12); this.ottone(hz(e.n - 12), s, L, 0.1, -0.15); if (p.pieno) { this.ottone(hz(e.n + 12), s, L, 0.045, 0.35); this.arco(hz(e.n + 12), s, L, 0.045, -0.4); } }
    }
    if (p.pieno && F > 0.6) for (let i = 0; i < 4; i++) this.corto(hz(ac[(b + i) % 3] + 12), t + i * d / 4, 0.03, i % 2 ? 0.5 : -0.5);
  }
}
