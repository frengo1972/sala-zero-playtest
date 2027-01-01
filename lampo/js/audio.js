// Suono sintetizzato. Prima la luce, poi il silenzio, poi il boato: il ritardo è quello vero dell'onda d'urto.
export class Audio_ {
  constructor() { this.acceso = false; }
  attiva(si) {
    if (si && !this.c) {
      const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), n = c.sampleRate * 4, b = this.rum = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let v = 0;
      for (let i = 0; i < n; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.09; d[i] = v; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[n - 4000 + i] * (1 - i / 4000);
      this.m = c.createGain(); this.m.gain.value = 0; const k = c.createDynamicsCompressor(); this.m.connect(k).connect(c.destination);
      const giro = (f, tipo, q) => { const s = c.createBufferSource(), g = c.createGain(), l = c.createBiquadFilter(); s.buffer = b; s.loop = true; s.loopEnd = 3.9; l.type = tipo; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l).connect(g).connect(this.m); s.start(0, Math.random() * 3); return { g, l }; };
      this.basso = giro(70, 'lowpass', 0.8); this.plasma = giro(900, 'bandpass', 0.6); this.vento = giro(520, 'bandpass', 0.5);
    }
    this.acceso = si; if (this.c) { if (si) this.c.resume(); this.m.gain.setTargetAtTime(si ? 0.9 : 0, this.c.currentTime, 0.2); }
  }
  aggiorna(basso, plasma, vento) { if (!this.acceso) return; const t = this.c.currentTime; this.basso.g.gain.setTargetAtTime(basso * 1.4, t, 0.25); this.plasma.g.gain.setTargetAtTime(plasma * 0.6, t, 0.15); this.vento.g.gain.setTargetAtTime(vento, t, 0.4); }
  boato(forza) {
    if (!this.acceso) return; const c = this.c, t = c.currentTime;
    for (const [a, dur, f0, f1] of [[1, 5.5, 1500, 45], [0.7, 9, 240, 30]]) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rum; s.loop = true; s.playbackRate.value = 0.55; f.type = 'lowpass'; f.frequency.setValueAtTime(f0 * (0.3 + forza), t); f.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.01, forza * a * 5), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); s.connect(f).connect(g).connect(this.m); s.start(t, Math.random() * 2, dur); }
  }
}
