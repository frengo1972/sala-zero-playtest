// Suoni e musica generati. Il brano è in dodicesimi di battuta (swing vero): ogni ladro aggiunge uno strumento.
// Un passo musicale dura 10 passi di gioco, quindi il nastro contiene sempre un numero intero di battute.
const N = n => 440 * 2 ** ((n - 69) / 12), caso = (a, b) => a + Math.random() * (b - a);
// giro di quattro battute: fondamentale e accordo. frase: [battuta, passo, nota, durata in passi]
const BRANI = [
  { giri: [[45, [0, 3, 7, 9]], [45, [0, 3, 7, 10]], [38, [0, 3, 7, 10]], [40, [0, 4, 7, 10]]], frase: [[0, 0, 76, 3], [0, 5, 75, 1], [0, 6, 76, 3], [0, 11, 72, 1], [1, 0, 69, 5], [1, 8, 72, 1], [1, 9, 74, 2], [2, 0, 77, 3], [2, 5, 76, 1], [2, 6, 74, 3], [2, 11, 69, 1], [3, 0, 68, 4], [3, 6, 71, 2], [3, 9, 74, 3]], ott: [[0, 5], [0, 8], [2, 5], [2, 8], [3, 9]] },
  { giri: [[38, [0, 3, 7, 10]], [43, [0, 4, 7, 10]], [36, [0, 4, 7, 11]], [45, [0, 4, 7, 10]]], frase: [[0, 2, 77, 1], [0, 3, 81, 4], [0, 8, 79, 1], [0, 9, 77, 3], [1, 2, 76, 1], [1, 3, 74, 6], [2, 0, 76, 2], [2, 3, 79, 4], [2, 8, 76, 1], [2, 9, 72, 3], [3, 0, 73, 4], [3, 6, 76, 2], [3, 9, 79, 3]], ott: [[0, 3], [1, 0], [1, 5], [2, 3], [3, 0], [3, 5]] },
  { giri: [[36, [0, 3, 7, 10]], [41, [0, 4, 7, 10]], [36, [0, 3, 7, 10]], [43, [0, 4, 7, 10]]], frase: [[0, 0, 72, 2], [0, 3, 75, 2], [0, 6, 79, 2], [0, 9, 78, 1], [0, 11, 77, 3], [1, 5, 75, 1], [1, 6, 72, 4], [2, 0, 72, 2], [2, 3, 75, 2], [2, 6, 79, 2], [2, 9, 82, 3], [3, 0, 83, 5], [3, 6, 79, 2], [3, 9, 74, 3]], ott: [[0, 0], [0, 5], [1, 0], [1, 5], [3, 0], [3, 3], [3, 6]] },
  { giri: [[40, [0, 3, 7, 11]], [36, [0, 4, 7, 11]], [45, [0, 3, 7, 10]], [47, [0, 4, 7, 10]]], frase: [[0, 0, 79, 5], [0, 6, 78, 1], [0, 8, 76, 1], [0, 9, 71, 3], [1, 0, 72, 5], [1, 8, 74, 1], [1, 9, 76, 3], [2, 0, 81, 3], [2, 5, 79, 1], [2, 6, 76, 3], [2, 11, 72, 1], [3, 0, 75, 4], [3, 6, 78, 2], [3, 9, 81, 3]], ott: [[0, 0], [1, 0], [1, 8], [2, 5], [2, 8], [3, 0], [3, 3], [3, 6], [3, 9]] },
];
export class Suono {
  constructor() { this.vm = .7; this.ve = .9; this.pros = -1; }
  sveglia() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A({ latencyHint: 'interactive' });
    this.fine = c.createDynamicsCompressor(); this.fine.threshold.value = -14; this.fine.ratio.value = 5; this.fine.connect(c.destination); this.mus = c.createGain(); this.filtro = c.createBiquadFilter(); this.filtro.type = 'lowpass'; this.filtro.frequency.value = 18000; this.mus.connect(this.filtro).connect(this.fine); this.eff = c.createGain(); this.eff.connect(this.fine);
    const n = c.sampleRate * 1.3 | 0, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; } this.eco = c.createConvolver(); this.eco.buffer = b; const g = c.createGain(); g.gain.value = .22; this.eco.connect(g).connect(this.fine);
    this.rum = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.rum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.volumi();
  }
  volumi() { if (!this.c) return; this.mus.gain.setTargetAtTime(this.vm * .8, this.c.currentTime, .05); this.eff.gain.setTargetAtTime(this.ve, this.c.currentTime, .02); }
  uscita() { const d = this.c.createMediaStreamDestination(); this.fine.connect(d); return { flusso: d.stream, chiudi: () => this.fine.disconnect(d) }; }
  env(t, a, v, d, bus, eco = 0) { const g = this.c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + a + d); g.connect(bus); if (eco) { const e = this.c.createGain(); e.gain.value = eco; g.connect(e).connect(this.eco); } return g; }
  osc(tipo, f, t, d, a, det = 0) { const o = this.c.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(a); o.start(t); o.stop(t + d + .05); return o; }
  soffio(t, d, v, f, q, bus, tipo = 'bandpass') { const s = this.c.createBufferSource(); s.buffer = this.rum; s.loop = true; const b = this.c.createBiquadFilter(); b.type = tipo; b.frequency.setValueAtTime(f, t); b.Q.value = q; const g = this.env(t, .002, v, d, bus); s.connect(b).connect(g); s.start(t, Math.random()); s.stop(t + d + .05); return b; }
  // --- strumenti
  basso(t, n, d) { const g = this.env(t, .008, .52, d, this.mus), f = this.c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(220, t + .22); f.connect(g); this.osc('triangle', N(n), t, d, f); this.osc('sawtooth', N(n), t, d, f, 4); this.soffio(t, .02, .1, 1700, 1, this.mus); }
  vibra(t, n, v = .13) { const g = this.env(t, .003, v, 1.1, this.mus, .5); this.osc('sine', N(n), t, 1.1, g); const h = this.env(t, .002, v * .35, .22, this.mus, .3); this.osc('sine', N(n) * 4, t, .22, h); }
  ottone(t, n, d) { const g = this.env(t, .025, .075, d, this.mus, .35), f = this.c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(3200, t + .05); f.frequency.exponentialRampToValueAtTime(700, t + d); f.connect(g); this.osc('sawtooth', N(n), t, d, f, -7); this.osc('sawtooth', N(n), t, d, f, 7); }
  tasti(t, n, d) { const g = this.env(t, .006, .17, .25 + d * .22, this.mus, .4); this.osc('sine', N(n), t, 2, g); const h = this.env(t, .003, .07, .16 + d * .1, this.mus); this.osc('triangle', N(n) * 2, t, 1, h, 3); this.osc('sine', N(n) * 3, t, .6, h); }
  schiocco(t, v = .3) { this.soffio(t, .06, v, 2300, 5, this.mus); this.soffio(t + .008, .035, v * .6, 1500, 6, this.mus); }
  // suona il passo s con gli strati accesi (insieme di indici)
  passo(s, luogo, strati, t, tema = false) {
    if (!this.c || this.vm <= 0) return; const B = BRANI[luogo], b = Math.floor(s / 12) % 4, p = (s % 12 + 12) % 12, [r, acc] = B.giri[b], [r2] = B.giri[(b + 1) % 4], ha = i => strati.has(i);
    if (p === 3 || p === 9) this.schiocco(t, strati.size ? .2 : .32);
    if (ha(0) && p % 3 === 0) { const n = [r, r + acc[1], r + acc[2], r2 + (r2 > r ? -1 : 1)][p / 3]; this.basso(t, n, .42); } if (ha(0) && p === 11 && b % 2) this.basso(t, r2 + 7, .16);
    if (ha(1)) { if ([0, 3, 5, 6, 9, 11].includes(p)) this.soffio(t, p % 6 === 3 ? .2 : .1, p % 6 === 3 ? .075 : .05, 8800, .8, this.mus, 'highpass'); if (p === 0 || p === 6 || (p === 11 && b === 3)) { const g = this.env(t, .002, .55, .16, this.mus); this.osc('sine', 120, t, .2, g).frequency.exponentialRampToValueAtTime(44, t + .1); } if (p === 3 || p === 9) this.soffio(t, .13, .2, 1900, .7, this.mus); if (b === 3 && p > 7) this.soffio(t, .06, .11, 2100, .9, this.mus); }
    if (ha(2)) { const m = [2, 5, 8, 11].indexOf(p); if (m >= 0) this.vibra(t, r + 24 + acc[(m + b) % 4], .12); if (p === 0) { this.vibra(t, r + 24 + acc[2], .09); this.vibra(t, r + 24 + acc[1], .09); } }
    if (ha(3)) for (const [bb, pp] of B.ott) if (bb === b && pp === p) for (const k of [1, 2, 3]) this.ottone(t, r + 12 + acc[k] + (r < 41 ? 12 : 0), .2);
    if (ha(4) || tema) for (const [bb, pp, n, d] of B.frase) if (bb === b && pp === p) this.tasti(t, n, d);
  }
  // programma i passi che cadono nei prossimi centesimi. tick: passi di gioco trascorsi; vel: passi al secondo
  segui(tick, vel, luogo, strati, tema) { if (!this.c) return; const lon = vel * .11, da = Math.ceil(tick / 10), a = Math.floor((tick + lon) / 10); if (this.pros < da || this.pros > a + 2) this.pros = da; while (this.pros <= a) { this.passo(this.pros, luogo, strati, this.c.currentTime + Math.max(0, (this.pros * 10 - tick) / vel) + .01, tema); this.pros++; } }
  // --- effetti
  via(f) { if (this.c && this.ve > 0) f(this.c.currentTime + .005); }
  riavvolgi(d) { this.via(t => { const f = this.soffio(t, d, .3, 500, 1.4, this.eff); f.frequency.exponentialRampToValueAtTime(5200, t + d); const g = this.env(t, .03, .13, d, this.eff); const o = this.osc('sawtooth', 160, t, d, g); o.frequency.exponentialRampToValueAtTime(1500, t + d * .9); for (let i = 0; i < 9; i++) this.soffio(t + i * d / 9, .025, .16, 3000, 3, this.eff); }); }
  raccogli() { this.via(t => [0, 4, 7].forEach((n, i) => { const g = this.env(t + i * .045, .004, .16, .22, this.eff, .3); this.osc('triangle', N(76 + n), t + i * .045, .25, g); })); }
  lancio() { this.via(t => { const f = this.soffio(t, .24, .3, 700, 1.6, this.eff); f.frequency.exponentialRampToValueAtTime(2600, t + .2); }); }
  presa() { this.via(t => { this.soffio(t, .06, .4, 900, 1, this.eff); [0, 5, 9, 12].forEach((n, i) => { const g = this.env(t + i * .035, .004, .15, .3, this.eff, .4); this.osc('triangle', N(79 + n), t + i * .035, .3, g); }); }); }
  posa() { this.via(t => { const g = this.env(t, .003, .5, .15, this.eff); this.osc('sine', 130, t, .2, g).frequency.exponentialRampToValueAtTime(50, t + .12); this.soffio(t, .07, .2, 700, .8, this.eff); }); }
  fischio() { this.via(t => { const g = this.env(t, .02, .16, .42, this.eff, .6), o = this.osc('sine', 1500, t, .45, g); o.frequency.linearRampToValueAtTime(2250, t + .13); o.frequency.setValueAtTime(1650, t + .19); o.frequency.linearRampToValueAtTime(2700, t + .36); }); }
  piastra(su) { this.via(t => { this.soffio(t, .03, .22, su ? 1500 : 900, 2, this.eff); const g = this.env(t, .002, .14, .08, this.eff); this.osc('square', su ? 520 : 330, t, .08, g); }); }
  porta(su) { this.via(t => { const f = this.soffio(t, .24, .26, su ? 300 : 800, 1.2, this.eff); f.frequency.exponentialRampToValueAtTime(su ? 1000 : 240, t + .2); }); }
  sente() { this.via(t => [0, 1].forEach(i => { const g = this.env(t + i * .1, .004, .1, .1, this.eff); this.osc('square', i ? 620 : 440, t + i * .1, .1, g); })); }
  visto() { this.via(t => { const g = this.env(t, .004, .13, .2, this.eff); this.osc('sawtooth', 780, t, .2, g).frequency.linearRampToValueAtTime(1250, t + .12); }); }
  preso() { this.via(t => { this.soffio(t + .2, .25, .5, 1900, 3, this.eff); for (const f of [410, 633, 1170, 1730]) { const g = this.env(t + .2, .002, .11, .7, this.eff, .4); this.osc('triangle', f, t + .2, .7, g); } [64, 60, 55].forEach((n, i) => { const g = this.env(t + .42 + i * .15, .02, .1, .25, this.eff); this.osc('sawtooth', N(n), t + .42 + i * .15, .25, g); }); }); }
  carica() { this.via(t => { for (const f of [349, 440]) { const g = this.env(t, .01, .09, .12, this.eff); this.osc('square', f, t, .12, g); const h = this.env(t + .15, .01, .09, .26, this.eff); this.osc('square', f, t + .15, .26, h); } }); }
  vittoria() { this.via(t => [[0, 67], [.12, 72], [.24, 76], [.36, 79], [.6, 76], [.72, 84]].forEach(([d, n]) => { for (const k of [0, -5]) { const g = this.env(t + d, .01, .11, d > .7 ? .9 : .2, this.eff, .5); this.osc('sawtooth', N(n + k), t + d, 1, g, k); } })); }
  stella(i) { this.via(t => { const g = this.env(t, .003, .2, .6, this.eff, .6); this.osc('sine', N(84 + i * 4), t, .6, g); this.osc('sine', N(96 + i * 4), t, .3, g); }); }
  tasto() { this.via(t => this.soffio(t, .03, .25, 1900, 3, this.eff)); }
}
