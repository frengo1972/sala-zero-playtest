// Suono sintetizzato: vento, mare, motore, urti, tuoni, pioggia.
export class Audio_ {
  constructor() { this.attivo = false; this.vol = 0.7; }
  avvia() {
    if (this.c) { this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C();
    const n = c.sampleRate * 4, b = this.b = c.createBuffer(2, n, c.sampleRate), br = this.br = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k), e = br.getChannelData(k); let v = 0; for (let i = 0; i < n; i++) { d[i] = Math.random() * 2 - 1; v = (v + 0.02 * d[i]) / 1.02; e[i] = v * 3.5; } for (let i = 0; i < 4000; i++) { const f = i / 4000; d[i] = d[i] * f + d[n - 4000 + i] * (1 - f); e[i] = e[i] * f + e[n - 4000 + i] * (1 - f); } }
    this.out = c.createGain(); this.out.gain.value = this.vol; const k = c.createDynamicsCompressor(); this.out.connect(k); k.connect(c.destination);
    const canale = (buf, tipo, f, Q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = 4000 / c.sampleRate; const g = c.createGain(), q = c.createBiquadFilter(); g.gain.value = 0; q.type = tipo; q.frequency.value = f; q.Q.value = Q; s.connect(q); q.connect(g); g.connect(this.out); s.start(0, Math.random() * 3); return { g: g.gain, f: q.frequency }; };
    this.mare = canale(br, 'lowpass', 500, 0.3); this.scia = canale(b, 'bandpass', 1500, 0.4); this.v1 = canale(b, 'bandpass', 400, 1.1); this.v2 = canale(b, 'bandpass', 900, 7); this.pio = canale(b, 'highpass', 3500, 0.2);
    const g = c.createGain(); g.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; this.osc = [1, 1.503, 0.5].map((m, i) => { const o = c.createOscillator(); o.type = i === 2 ? 'square' : 'sawtooth'; o.frequency.value = 40 * m; o.connect(lp); o.start(); return [o.frequency, m]; }); lp.connect(g); g.connect(this.out); this.mot = { g: g.gain, f: lp.frequency };
    this.attivo = true;
  }
  volume(v) { this.vol = v; if (this.out) this.out.gain.setTargetAtTime(v, this.c.currentTime, 0.05); }
  aggiorna(U, Hs, t, m) {
    if (!this.attivo) return; const T = this.c.currentTime, s = (p, v, k = 0.25) => p.setTargetAtTime(v, T, k), r = 0.75 + 0.25 * Math.sin(t * 0.43) * Math.sin(t * 0.19 + 1) + 0.12 * Math.sin(t * 1.7), u = Math.min(1, U / 34);
    s(this.v1.g, 0.42 * u ** 1.6 * r); s(this.v1.f, 220 + 620 * u * r); s(this.v2.g, 0.35 * Math.max(0, u - 0.28) ** 1.5 * r * r); s(this.v2.f, 380 + 900 * u * r); s(this.mare.g, 0.12 + 0.5 * Math.min(1, Hs / 7) * (0.7 + 0.3 * Math.sin(t * 0.7))); s(this.mare.f, 260 + 500 * u); s(this.scia.g, 0.02 + 0.10 * u + (m ? 0.012 * m.vel : 0)); s(this.pio.g, 0.10 * (m?.pioggia || 0));
    s(this.mot.g, m?.motore ? 0.05 + 0.10 * Math.abs(m.gas) : 0); const f = 34 + 46 * Math.abs(m?.gas || 0) + (m?.presa < 0.3 ? 16 : 0); for (const [p, k] of this.osc) s(p, f * k, 0.18); s(this.mot.f, 170 + 260 * Math.abs(m?.gas || 0));
  }
  colpo(buf, tipo, f0, f1, dur, vol, att = 0.005, rit = 0) { if (!this.attivo) return; const c = this.c, T = c.currentTime + rit, s = c.createBufferSource(), g = c.createGain(), q = c.createBiquadFilter(); s.buffer = buf; q.type = tipo; q.frequency.setValueAtTime(f0, T); q.frequency.exponentialRampToValueAtTime(f1, T + dur); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + att); g.gain.exponentialRampToValueAtTime(0.0008, T + dur); s.connect(q); q.connect(g); g.connect(this.out); s.loop = true; s.start(T, Math.random() * 2); s.stop(T + dur); }
  urto(f) { this.colpo(this.br, 'lowpass', 420, 50, 0.7, 0.9 * f); this.colpo(this.b, 'bandpass', 2400, 500, 1.3, 0.35 * f, 0.03); }
  tuono(d, rit) { const f = Math.min(1, 2200 / d); this.colpo(this.br, 'lowpass', 180 + 900 * f, 45, 5 + d / 900, 0.5 + 0.9 * f, 0.03 + d / 9000, rit); if (d < 2500) this.colpo(this.b, 'bandpass', 1800, 200, 1.2, 0.5 * f, 0.004, rit); }
  nota(fs) { if (!this.attivo) return; fs.forEach((f, i) => { const c = this.c, T = c.currentTime + i * 0.13, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(0.16, T + 0.02); g.gain.exponentialRampToValueAtTime(0.001, T + 0.7); o.connect(g); g.connect(this.out); o.start(T); o.stop(T + 0.75); }); }
}
