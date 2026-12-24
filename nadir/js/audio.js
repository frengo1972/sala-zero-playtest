// Suono sintetizzato: effetti nello spazio stereo e musica che cresce con l'azione.
import { caso, cl } from './mat.js';
export class Audio_ {
  constructor() { this.acceso = true; this.ac = null; this.forza = 0; this.tema = 0; this.passo_ = 0; this.prox = 0; this.ultimi = {}; }
  avvia() {
    if (!this.ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const a = this.ac = new AC();
      this.master = a.createGain(); this.master.gain.value = this.acceso ? 0.8 : 0; const c = a.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; this.master.connect(c); c.connect(a.destination);
      const n = a.sampleRate * 2, b = this.rumore = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const ir = a.createBuffer(2, a.sampleRate * 1.8, a.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3; }
      this.eco = a.createConvolver(); this.eco.buffer = ir; const g = a.createGain(); g.gain.value = 0.22; this.eco.connect(g); g.connect(this.master);
      this.fx = a.createGain(); this.fx.gain.value = 0.55; this.fx.connect(this.master); this.fx.connect(this.eco); this.mus = a.createGain(); this.mus.gain.value = 0.3; this.mus.connect(this.master); this.mus.connect(this.eco);
      // motore della nave
      const o = a.createOscillator(), o2 = a.createOscillator(), r = a.createBufferSource(), f = a.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'sawtooth'; r.buffer = b; r.loop = true; f.type = 'lowpass'; f.frequency.value = 200; this.mot = a.createGain(); this.mot.gain.value = 0; const rg = a.createGain(); rg.gain.value = 0.9; for (const x of [o, o2]) x.connect(f); r.connect(rg); rg.connect(f); f.connect(this.mot); this.mot.connect(this.master); o.start(); o2.start(); r.start(); Object.assign(this, { mo: o, mo2: o2, mf: f });
    }
    this.ac.resume();
  }
  muto(si) { this.acceso = !si; if (this.master) this.master.gain.setTargetAtTime(si ? 0 : 0.8, this.ac.currentTime, 0.03); }
  motore(v, turbo, vivo) { if (!this.ac) return; const t = this.ac.currentTime, f = 42 + v * 0.35 + turbo * 16; this.mo.frequency.setTargetAtTime(f, t, 0.1); this.mo2.frequency.setTargetAtTime(f * 1.505, t, 0.1); this.mf.frequency.setTargetAtTime(170 + v * 2.4 + turbo * 700, t, 0.1); this.mot.gain.setTargetAtTime(vivo ? 0.045 + turbo * 0.05 : 0, t, 0.12); }
  uscita(pan, q = this.fx) { const p = this.ac.createStereoPanner ? this.ac.createStereoPanner() : null; if (!p) return q; p.pan.value = cl(pan, -1, 1); p.connect(q); return p; }
  tono(f, a, dur, vol, tipo = 'sine', pan = 0, t = this.ac.currentTime, q) { const o = this.ac.createOscillator(), g = this.ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(8, a), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.008, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(this.uscita(pan, q)); o.start(t); o.stop(t + dur + 0.02); }
  soffio(f, a, dur, vol, tipo = 'lowpass', pan = 0, t = this.ac.currentTime, q, Q = 0.8) { const s = this.ac.createBufferSource(), b = this.ac.createBiquadFilter(), g = this.ac.createGain(); s.buffer = this.rumore; s.playbackRate.value = caso(0.85, 1.15); b.type = tipo; b.Q.value = Q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(20, a), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(g); g.connect(this.uscita(pan, q)); s.start(t, caso(1)); s.stop(t + dur + 0.02); }
  // Effetti. forza cala con la distanza, minimo intervallo per non impastare
  suona(nome, { pan = 0, dist = 0 } = {}) {
    if (!this.ac || !this.acceso || this.ac.state !== 'running') return; const t = this.ac.currentTime, k = 1 / (1 + (dist / 110) ** 2), min = { colpo: 0.045, laserN: 0.07, scoppio: 0.05, allarme: 0.16 }[nome] || 0.02; if (k < 0.03 || t - (this.ultimi[nome] || 0) < min) return; this.ultimi[nome] = t;
    const F = {
      laser: () => { const f = caso(1500, 1750); this.tono(f, 190, 0.11, 0.17, 'sawtooth', pan); this.tono(f * 0.5, 90, 0.09, 0.2, 'square', pan); this.soffio(5200, 900, 0.05, 0.12, 'highpass', pan); },
      laserN: () => { this.tono(620, 130, 0.2, 0.22 * k, 'sawtooth', pan); this.tono(910, 200, 0.14, 0.09 * k, 'square', pan); },
      colpo: () => { this.soffio(3800, 700, 0.07, 0.35 * k, 'bandpass', pan); this.tono(caso(300, 420), 120, 0.07, 0.16 * k, 'triangle', pan); },
      scoppio: () => { this.soffio(1500, 60, 1.1, 1.1 * k, 'lowpass', pan); this.tono(120, 24, 0.8, 0.9 * k, 'sine', pan); this.soffio(5000, 500, 0.22, 0.4 * k, 'bandpass', pan); },
      grande: () => { this.soffio(900, 30, 3.2, 1.5, 'lowpass', pan); this.tono(80, 14, 2.4, 1.1, 'sine', pan); this.soffio(3500, 200, 0.6, 0.6, 'bandpass', pan); this.tono(46, 18, 3, 0.7, 'triangle', pan); },
      missile: () => { this.soffio(700, 3200, 0.7, 0.4 * k, 'bandpass', pan); this.tono(170, 420, 0.5, 0.1 * k, 'sawtooth', pan); },
      danno: () => { this.soffio(900, 80, 0.4, 1, 'lowpass'); this.tono(190, 40, 0.35, 0.7, 'square'); }, scudo: () => { this.tono(900, 260, 0.25, 0.25, 'triangle'); this.soffio(2600, 600, 0.2, 0.25, 'bandpass'); },
      allarme: () => { this.tono(1250, 1250, 0.07, 0.13, 'square'); }, aggancio: () => { this.tono(1500, 1500, 0.05, 0.1, 'square'); this.tono(2000, 2000, 0.07, 0.1, 'square', 0, t + 0.06); }, avvita: () => { this.soffio(400, 2600, 0.42, 0.5, 'bandpass'); },
      caldo: () => { this.soffio(5000, 900, 1, 0.35, 'highpass'); this.tono(420, 160, 0.4, 0.16, 'square'); }, vuoto: () => this.tono(150, 120, 0.06, 0.12, 'square'), bonus: () => { for (const [i, f] of [660, 880, 1320].entries()) this.tono(f, f, 0.18, 0.13, 'triangle', 0, t + i * 0.07); },
      passa: () => this.soffio(500, 1500, 0.35, 0.55 * k, 'bandpass', pan), turbo: () => this.soffio(300, 1700, 0.8, 0.5, 'bandpass'), sirena: () => { for (let i = 0; i < 3; i++) this.tono(330, 520, 0.4, 0.16, 'sawtooth', 0, t + i * 0.5); }
    }; F[nome]?.();
  }
  // Musica: sedicesimi programmati in anticipo; `forza` 0-1 apre gli strati
  musica(forza, tema = this.tema) {
    if (!this.ac || this.ac.state !== 'running') return; this.forza += (forza - this.forza) * 0.02; this.tema = tema; const t0 = this.ac.currentTime, bpm = [116, 124, 138, 132, 150][tema] || 120, d = 60 / bpm / 4; if (this.prox < t0) this.prox = t0 + 0.05;
    while (this.prox < t0 + 0.14) {
      const t = this.prox, i = this.passo_++, b = i % 16, bat = (i >> 4) % 8, F = this.forza, m = this.mus, rad = [[55, 55, 43.65, 49], [49, 58.27, 43.65, 51.91], [41.2, 41.2, 48.99, 38.89], [36.71, 43.65, 34.65, 41.2], [55, 65.41, 73.42, 49]][tema][bat >> 1], sc = [1, 1.189, 1.498, 1.782, 2, 2.378, 2.997];
      if (b === 0) for (const k of [2, 2.997, 4.757]) { this.tono(rad * k, rad * k * 1.002, d * 15, 0.05 + 0.03 * F, 'sawtooth', caso(-0.6, 0.6), t, m); }
      if (F > 0.15 && b % 4 === 0) { this.tono(130, 38, 0.2, 0.75, 'sine', 0, t, m); this.soffio(2500, 900, 0.02, 0.2, 'highpass', 0, t, m); }
      if (F > 0.3 && b % 2 === 0 || F > 0.6) this.tono(rad * (b % 8 === 6 ? 1.498 : 1), rad * 0.99, d * 0.9, 0.3, 'sawtooth', 0, t, m);
      if (F > 0.4 && b % 8 === 4) { this.soffio(2200, 700, 0.16, 0.42, 'bandpass', 0, t, m); this.tono(210, 120, 0.1, 0.25, 'triangle', 0, t, m); }
      if (F > 0.35 && b % 2) this.soffio(9000, 7000, b % 4 === 3 ? 0.07 : 0.03, 0.12, 'highpass', caso(-0.4, 0.4), t, m);
      if (F > 0.55) { const n = sc[(i * 5 + bat * 3 + (b >> 2)) % 7]; this.tono(rad * 8 * n, rad * 8 * n, d * 1.2, 0.055 + 0.03 * F, 'square', (b % 4) / 2 - 0.75, t, m); }
      this.prox += d;
    }
  }
}
