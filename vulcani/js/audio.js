// Suono sintetizzato. Il boato arriva dopo la luce: il ritardo è la distanza divisa per 340 m/s.
export class Audio_ {
  constructor() { this.acceso = false; }
  attiva(si) {
    if (si && !this.c) {
      const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), n = c.sampleRate * 4, b = this.rum = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let v = 0;
      for (let i = 0; i < n; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.09; d[i] = v; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[n - 4000 + i] * (1 - i / 4000);
      this.m = c.createGain(); this.m.gain.value = 0; const k = c.createDynamicsCompressor(); this.m.connect(k).connect(c.destination);
      const giro = (f, tipo, q) => { const s = c.createBufferSource(), g = c.createGain(), l = c.createBiquadFilter(); s.buffer = b; s.loop = true; s.loopEnd = 3.9; l.type = tipo; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l).connect(g).connect(this.m); s.start(0, Math.random() * 3); return { g, l }; };
      this.basso = giro(85, 'lowpass', 0.8); this.getto = giro(420, 'bandpass', 0.5); this.vento = giro(700, 'bandpass', 0.7);
    }
    this.acceso = si; if (this.c) { if (si) this.c.resume(); this.m.gain.setTargetAtTime(si ? 0.9 : 0, this.c.currentTime, 0.2); }
  }
  aggiorna(forza, dist, vento) {
    if (!this.acceso) return; const t = this.c.currentTime, a = Math.min(1, 900 / (dist + 250));
    this.basso.g.gain.setTargetAtTime(forza * (0.35 + a) * 1.5, t, 0.4); this.basso.l.frequency.setTargetAtTime(60 + 160 * a, t, 0.4); this.getto.g.gain.setTargetAtTime(forza * a * 0.55, t, 0.3); this.vento.g.gain.setTargetAtTime(0.03 + Math.abs(vento) * 0.003, t, 1);
  }
  colpo(forza, dist, alto = 1) {
    if (!this.acceso) return; const c = this.c, t = c.currentTime + Math.min(12, dist / 340), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), a = Math.min(1, 1500 / (dist + 500));
    s.buffer = this.rum; s.playbackRate.value = 0.7 * alto + Math.random() * 0.3; f.type = 'lowpass'; f.frequency.setValueAtTime(1800 * a * alto + 120, t); f.frequency.exponentialRampToValueAtTime(70, t + 2.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.001, forza * a * 4), t + 0.018); g.gain.exponentialRampToValueAtTime(0.0005, t + 3.6); s.connect(f).connect(g).connect(this.m); s.start(t, Math.random() * 2, 3.8);
  }
}
