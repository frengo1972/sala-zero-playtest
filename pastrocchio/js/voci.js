// Sintesi dei suoni dello slime in un AudioWorklet. Nessun campione: ogni schiocco nasce con valori propri.
// Il suono è fatto di micro-schiocchi raccolti in raffiche. Ogni schiocco è un breve scoppio di rumore, filtrato
// attorno a una frequenza, con un'eventuale risonanza. Densità, durata e colore vengono dalla simulazione.
const TAU = Math.PI * 2, MAXG = 220;

// Colori: gruppi di schiocchi [peso, frequenza bassa, frequenza alta, larghezza in ottave, calo in ms, risonanza 0-1].
// Gli indici servono alle ricette sotto. Tarati con verifiche/pastrocchio-suoni.mjs.
export const COLORI = {
  lucido: [[0.143, 70, 210, 1.2, 7, 0.2], [0.004, 260, 460, 1, 5, 0.3], [0.155, 550, 950, 1, 5, 0.35], [0.784, 1000, 1900, 1, 3.4, 0.3], [0.244, 2000, 3700, 1, 2.4, 0.3], [3.636, 4200, 7400, 1, 1.7, 0.25], [0.035, 8200, 13000, 0.9, 1.1, 0]],
  pasta: [[1.35, 80, 190, 1, 3.2, 0.5], [0.069, 260, 460, 1, 4, 0.35], [1.05, 520, 900, 0.8, 2.8, 0.35], [0.004, 1000, 1900, 1, 4, 0.3], [1.458, 2000, 3800, 1, 2.6, 0.25], [1.6, 4200, 7400, 1, 1.7, 0.2], [0.052, 8200, 12500, 0.9, 1.1, 0]],
  perline: [[0.19, 75, 180, 0.7, 5, 0.3], [0.004, 260, 460, 0.9, 4, 0.5], [0.024, 520, 950, 0.9, 3.4, 0.6], [0.42, 1000, 1900, 0.8, 2.4, 0.65], [0.415, 2000, 3700, 0.8, 1.7, 0.6], [3.1, 4200, 7400, 0.8, 1.2, 0.5], [1.35, 8200, 13500, 0.9, 0.8, 0.2]],
  secco: [[0.132, 80, 220, 1.1, 6, 0.2], [0.004, 260, 460, 0.9, 4, 0.5], [0.007, 600, 950, 0.9, 3, 0.6], [0.213, 1050, 1900, 0.8, 2, 0.65], [0.777, 2100, 3800, 0.8, 1.4, 0.6], [1.713, 4300, 7600, 0.8, 1, 0.5], [2.153, 8400, 14000, 0.9, 0.7, 0.2]],
  // Famiglie aggiunte con la 0.2: spatola, mano intera, palmo, polistirolo, brillantini.
  spalmo: [[0.529, 75, 200, 0.9, 5, 0.2], [0.026, 260, 460, 1, 4, 0.3], [0.044, 520, 950, 1, 4, 0.3], [0.411, 1000, 1900, 1, 3, 0.25], [0.738, 2000, 3700, 1, 2.2, 0.2], [1.668, 4200, 7400, 1, 1.6, 0.15], [1.584, 8200, 13500, 0.9, 1, 0]],
  impasto: [[0.03, 75, 200, 0.9, 6, 0.3], [0.109, 260, 460, 1, 5, 0.4], [0.524, 550, 950, 1, 5, 0.4], [0.635, 1000, 1900, 1, 3.6, 0.35], [1.393, 2000, 3700, 1, 2.6, 0.3], [1.639, 4200, 7400, 1, 1.8, 0.25], [0.671, 8200, 13000, 0.9, 1.1, 0]],
  palmo: [[0.86, 65, 180, 1, 9, 0.35], [1.091, 240, 440, 1, 7, 0.35], [0.272, 520, 950, 1, 5, 0.3], [0.108, 1000, 1900, 1, 3.4, 0.2], [0.196, 2000, 3700, 1, 2.4, 0.2], [1.238, 4200, 7400, 1, 1.7, 0.1], [1.37, 8200, 12500, 0.9, 1.1, 0]],
  schiuma: [[0.021, 80, 180, 0.7, 5, 0.2], [0.015, 260, 460, 0.9, 4, 0.4], [0.004, 520, 950, 0.9, 3.4, 0.5], [0.142, 1000, 1900, 0.8, 2.6, 0.6], [0.179, 2000, 3700, 0.7, 2, 0.6], [2.408, 4200, 7400, 0.8, 1.4, 0.35], [2.231, 8200, 13500, 0.9, 0.8, 0.1]],
  brilli: [[0.176, 80, 180, 0.7, 4, 0.1], [0.007, 260, 460, 0.9, 3, 0.3], [0.021, 520, 950, 0.9, 3, 0.4], [0.136, 1100, 1900, 0.8, 1.8, 0.5], [0.413, 2100, 3800, 0.8, 1.3, 0.5], [2.022, 4300, 7600, 0.8, 0.9, 0.5], [2.226, 8400, 14500, 0.9, 0.6, 0.25]],
  // Un colore per materiale (0.2.1), misurato nel minuto in cui il materiale si vede.
  cangio: [[0.225, 75, 200, 0.9, 7, 0.35], [0.008, 260, 460, 1, 6, 0.45], [0.186, 550, 950, 1, 6, 0.45], [0.563, 1000, 1900, 1, 5, 0.4], [0.796, 2000, 3700, 1, 3.4, 0.35], [3.085, 4200, 7400, 1, 2.4, 0.25], [0.138, 8200, 13000, 0.9, 1.3, 0]],
  oro: [[0.086, 75, 200, 0.9, 8, 0.45], [0.027, 260, 460, 1, 8, 0.6], [0.313, 550, 950, 1, 7, 0.6], [0.738, 1000, 1900, 1, 4.6, 0.5], [0.521, 2000, 3700, 1, 3, 0.4], [3.124, 4200, 7400, 1, 2, 0.25], [0.191, 8200, 13000, 0.9, 1.2, 0]],
  burro: [[0.86, 65, 180, 1, 9, 0.2], [1.031, 240, 440, 1, 7, 0.2], [0.033, 520, 950, 1, 5, 0.2], [0.05, 1000, 1900, 1, 3.4, 0.15], [0.534, 2000, 3700, 1, 2.4, 0.1], [1.35, 4200, 7400, 1, 1.8, 0.05], [1.427, 8200, 12500, 0.9, 1.1, 0]],
  nube: [[0.629, 75, 190, 1, 6, 0.1], [0.345, 250, 450, 1, 5, 0.15], [0.134, 520, 950, 1, 4, 0.15], [0.329, 1000, 1900, 1, 3, 0.1], [1.484, 2000, 3700, 1, 2.2, 0.1], [1.972, 4200, 7400, 1, 1.5, 0.05], [0.107, 8200, 12500, 0.9, 0.9, 0]],
  neve: [[0.233, 75, 190, 0.8, 5, 0.3], [0.018, 260, 460, 0.8, 5, 0.5], [0.111, 520, 950, 0.8, 4, 0.6], [0.077, 1100, 1900, 0.7, 3, 0.65], [0.422, 2100, 3800, 0.8, 1.8, 0.4], [1.116, 4300, 7600, 0.9, 1.2, 0.1], [3.023, 8400, 14500, 0.9, 0.8, 0]],
  creta: [[0.579, 65, 180, 1, 11, 0.4], [0.105, 240, 440, 1, 8, 0.4], [0.574, 520, 950, 1, 6, 0.4], [0.214, 1000, 1900, 1, 4, 0.3], [0.939, 2000, 3700, 1, 2.8, 0.25], [2.011, 4200, 7400, 1, 2, 0.15], [0.578, 8200, 12500, 0.9, 1.1, 0]],
  latta: [[1.35, 65, 180, 0.9, 8, 0.25], [0.04, 240, 440, 1, 6, 0.25], [0.116, 520, 950, 1, 4, 0.3], [0.074, 1000, 1900, 1, 3, 0.35], [0.625, 2000, 3700, 0.9, 2, 0.45], [0.888, 4200, 7400, 0.9, 1.3, 0.5], [2.127, 8200, 14000, 0.9, 0.8, 0.3]],
  // Strumenti (0.2.2), misurati nel minuto in cui si vedono.
  frusta: [[0.124, 75, 200, 0.9, 7, 0.3], [0.075, 260, 460, 1, 6, 0.4], [0.159, 550, 950, 1, 5, 0.4], [0.794, 1000, 1900, 1, 3.6, 0.35], [1.619, 2000, 3700, 1, 2.6, 0.3], [1.687, 4200, 7400, 1, 1.8, 0.25], [0.542, 8200, 13000, 0.9, 1.1, 0]],
  griglia: [[1.004, 65, 180, 1, 10, 0.4], [0.075, 240, 440, 1, 8, 0.4], [0.191, 520, 950, 1, 6, 0.4], [0.409, 1000, 1900, 1, 4, 0.3], [0.867, 2000, 3700, 1, 2.6, 0.25], [1.52, 4200, 7400, 1, 1.8, 0.15], [0.935, 8200, 12500, 0.9, 1.1, 0]],
  stampo: [[0.333, 70, 190, 1, 9, 0.45], [0.139, 240, 440, 1, 7, 0.5], [0.135, 520, 950, 1, 6, 0.5], [0.358, 1000, 1900, 1, 4, 0.4], [0.855, 2000, 3700, 1, 2.8, 0.3], [2.855, 4200, 7400, 1, 1.9, 0.2], [0.325, 8200, 12500, 0.9, 1.1, 0]],
  // Muro (0.3.0): scelti da noi, senza un modello nel video. Corpo basso, bagnato tra 700 e 3000 Hz.
  schiaffo: [[1.9, 70, 190, 1, 13, 0.3], [0.5, 240, 460, 1, 8, 0.3], [0.62, 600, 1200, 1, 6, 0.35], [1.1, 1200, 2600, 1, 4, 0.3], [1.5, 2600, 5600, 1, 2.6, 0.2], [0.7, 6000, 11000, 1, 1.4, 0]],
  scivola: [[0.5, 90, 230, 1, 9, 0.45], [0.5, 300, 700, 1, 9, 0.6], [0.8, 700, 1600, 1, 6, 0.5], [0.7, 1800, 4200, 1, 3, 0.25]],
  setole: [[1.391, 70, 190, 0.9, 5, 0.1], [0.032, 240, 440, 1, 4, 0.1], [0.083, 520, 950, 1, 3.4, 0.1], [0.014, 1000, 1900, 1, 2.6, 0.1], [0.548, 2000, 3700, 1, 1.8, 0.1], [1.66, 4200, 7400, 1, 1.2, 0.05], [1.273, 8200, 13500, 0.9, 0.8, 0]]
};

// Ricetta di un gesto. durata in secondi, ritmo in schiocchi al secondo, picco = quota della durata in cui la raffica è piena.
export const GESTI = {
  premere: { colore: 'lucido', durata: 0.17, ritmo: 230, forza: 0.42, coda: 0.55 },
  trascinare: { colore: 'lucido', durata: 0.2, ritmo: 180, forza: 0.32, coda: 0.4 },
  tirare: { colore: 'pasta', durata: 0.095, ritmo: 260, forza: 0.36, coda: 0.45 },
  strappo: { colore: 'lucido', durata: 0.1, ritmo: 420, forza: 0.62, coda: 0.7 },
  perline: { colore: 'perline', durata: 0.43, ritmo: 95, forza: 0.5, coda: 0.25 },
  aria: { colore: 'lucido', durata: 0.31, ritmo: 900, forza: 0.6, coda: 0.35, sbuffo: 1 },
  spalmare: { colore: 'spalmo', durata: 0.72, ritmo: 420, forza: 0.34, coda: 0.3 },
  impastare: { colore: 'impasto', durata: 0.24, ritmo: 330, forza: 0.5, coda: 0.5 },
  palmo: { colore: 'palmo', durata: 0.15, ritmo: 200, forza: 0.42, coda: 0.6 },
  polistirolo: { colore: 'schiuma', durata: 0.4, ritmo: 170, forza: 0.4, coda: 0.3 },
  brillantini: { colore: 'brilli', durata: 0.24, ritmo: 260, forza: 0.36, coda: 0.4 },
  cangiante: { colore: 'cangio', durata: 0.15, ritmo: 230, forza: 0.5, coda: 0.55 },
  oro: { colore: 'oro', durata: 0.13, ritmo: 170, forza: 0.46, coda: 0.7 },
  burroso: { colore: 'burro', durata: 0.12, ritmo: 260, forza: 0.32, coda: 0.7 },
  nuvola: { colore: 'nube', durata: 0.3, ritmo: 380, forza: 0.3, coda: 0.35 },
  neve: { colore: 'neve', durata: 0.42, ritmo: 420, forza: 0.36, coda: 0.25 },
  argilla: { colore: 'creta', durata: 0.2, ritmo: 170, forza: 0.44, coda: 0.6 },
  argento: { colore: 'latta', durata: 0.14, ritmo: 240, forza: 0.36, coda: 0.5 },
  frusta: { colore: 'frusta', durata: 0.2, ritmo: 300, forza: 0.42, coda: 0.4 },
  griglia: { colore: 'griglia', durata: 0.16, ritmo: 220, forza: 0.46, coda: 0.5 },
  stampo: { colore: 'stampo', durata: 0.08, ritmo: 260, forza: 0.6, coda: 0.6 },
  schianto: { colore: 'schiaffo', durata: 0.17, ritmo: 520, forza: 0.7, coda: 0.75 },
  colata: { colore: 'scivola', durata: 0.62, ritmo: 60, forza: 0.22, coda: 0.4 },
  distacco: { colore: 'pasta', durata: 0.34, ritmo: 360, forza: 0.5, coda: 0.35 },
  pennello: { colore: 'setole', durata: 0.3, ritmo: 420, forza: 0.24, coda: 0.3 }
};

export class Sintesi {
  constructor(sr, seme = 1) {
    this.sr = sr; this.s = seme >>> 0 || 1; this.attivi = 0; this.raffiche = []; this.getti = {}; this.campioni = {}; this.volume = 1;
    // Schiocchi in vettori paralleli: niente memoria allocata mentre suona.
    const F = n => new Float32Array(n);
    this.a = { amp: F(MAXG), env: F(MAXG), cal: F(MAXG), sal: F(MAXG), sal2: F(MAXG), b0: F(MAXG), a1: F(MAXG), a2: F(MAXG), x1: F(MAXG), x2: F(MAXG), y1: F(MAXG), y2: F(MAXG), ph: F(MAXG), dph: F(MAXG), gl: F(MAXG), res: F(MAXG), l: F(MAXG), r: F(MAXG), rit: new Int32Array(MAXG), vita: new Int32Array(MAXG), src: new Array(MAXG).fill(null), pos: F(MAXG), vel: F(MAXG) };
    // Vetro: tre modi molto smorzati, quasi mono.
    this.modi = [1870, 3140, 5230].map((f, i) => { const r = Math.exp(-1 / (sr * (0.012 - i * 0.003))), w = TAU * f / sr; return { c1: 2 * r * Math.cos(w), c2: -r * r, g: (1 - r) * [0.32, 0.24, 0.2][i], y1: 0, y2: 0 }; });
    this.hpL = 0; this.hpR = 0; this.ipL = 0; this.ipR = 0; this.lim = 1; this.tmpM = 0;
  }
  caso() { this.s = (Math.imul(this.s, 1664525) + 1013904223) >>> 0; return this.s / 4294967296; }
  norm() { return (this.caso() + this.caso() + this.caso() - 1.5) * 1.15; }
  log(a, b) { return a * (b / a) ** this.caso(); }
  scegli(c) { let t = 0; for (const q of c) t += q[0]; let x = this.caso() * t; for (const q of c) { x -= q[0]; if (x <= 0) return q; } return c[0]; }
  libero() { const { amp, env, vita } = this.a; let m = 0, k = 0, b = 1e9; for (let i = 0; i < MAXG; i++) { if (vita[i] <= 0) return i; const e = amp[i] * env[i]; if (e < b) { b = e; k = i; } } return k; }
  // Uno schiocco. f in Hz, calo in s (costante di tempo), ott = larghezza del filtro, ris = quota tonale, pan -1..1.
  schiocco(f, calo, amp, { ott = 1, ris = 0, pan = 0, ritardo = 0, salita = 0.0004, scivola = 0, src = null, pos = 0, vel = 1 } = {}) {
    const i = this.libero(), a = this.a, sr = this.sr; f = Math.min(f, sr * 0.42);
    const w = TAU * f / sr, al = Math.sin(w) * Math.sinh(Math.LN2 / 2 * ott * w / Math.sin(w)), n = 1 / (1 + al);
    // rumore filtrato: la potenza cresce con la banda, quindi si compensa
    a.b0[i] = al * n; a.a1[i] = -2 * Math.cos(w) * n; a.a2[i] = (1 - al) * n; a.x1[i] = a.x2[i] = a.y1[i] = a.y2[i] = 0;
    a.amp[i] = amp * (src ? 1 : 1.9 / Math.sqrt(al * n + 1e-4) * 0.32); a.env[i] = 1; a.cal[i] = Math.exp(-1 / (sr * calo)); a.sal[i] = 0; a.sal2[i] = 1 / Math.max(1, sr * salita);
    a.ph[i] = 0; a.dph[i] = w; a.gl[i] = scivola ? 2 ** (scivola / (sr * calo)) : 1; a.res[i] = ris; a.rit[i] = ritardo * sr | 0; a.vita[i] = sr * (calo * 7 + salita) | 0; a.src[i] = src; a.pos[i] = pos; a.vel[i] = vel;
    const p = Math.max(-1, Math.min(1, pan)) * 0.13; a.l[i] = 1 - p; a.r[i] = 1 + p; // da vicino il suono è quasi mono
  }
  daColore(nome, amp, pan, ritardo = 0, taglio = 1) {
    const q = this.scegli(COLORI[nome]); let f = this.log(q[1], q[2]); if (f > 1500 && this.caso() > taglio) f *= 0.35 + 0.3 * this.caso();
    const rec = this.campioni[nome];
    if (rec) { this.schiocco(f, 0.004 + 0.012 * this.caso(), amp * 1.4, { src: rec, pos: rec.attacchi[this.caso() * rec.attacchi.length | 0] - this.sr * 0.002, vel: 0.9 + 0.2 * this.caso(), pan, ritardo }); return; }
    // Pochi schiocchi forti e molti deboli, come negli eventi di frattura.
    this.schiocco(f, q[4] * 1e-3 * (0.6 + 0.9 * this.caso()), amp * Math.min(3, 0.35 / Math.pow(this.caso() + 0.02, 0.55)), { ott: q[3], ris: q[5] * this.caso(), pan: pan + this.norm() * 0.3, ritardo });
  }
  // Raffica: schiocchi fitti con attacco pieno; verso la fine spariscono prima gli acuti.
  raffica(nome, { forza = 1, durata = 1, pan = 0, colore } = {}) {
    const g = GESTI[nome]; if (this.raffiche.length > 10) this.raffiche.shift();
    this.raffiche.push({ ...g, colore: colore || g.colore, forza: g.forza * forza, durata: g.durata * durata * (0.85 + 0.3 * this.caso()), pan, t: 0, prossimo: 0, fase: 0, f0: 120 + 90 * this.caso(), nodo: this.caso() * 9 });
  }
  // Bolla (Minnaert): 6,5 / diametro in mm, in kHz. Lo slime è viscoso: pochi cicli e poi silenzio.
  bolla(mm, forza = 1, pan = 0) {
    const f = Math.min(9000, 6500 / mm), q = Math.min(7, 1.6 + mm * 0.32), calo = Math.max(0.0022, q / (Math.PI * f) * 1.5), a = 0.42 * forza * Math.min(1.2, 0.55 + mm * 0.045);
    this.schiocco(f * 0.93, calo, a, { ott: 0.5, ris: 0.93, pan, scivola: 0.5, salita: 0.0005 });
    this.schiocco(this.log(3500, 9000), 0.0011, a * 0.5, { ott: 1.6, pan }); // la pellicola che cede
    const n = 3 + mm * 0.9 | 0; for (let i = 0; i < n; i++) this.daColore('lucido', a * 0.16, pan, 0.002 + this.caso() ** 2 * 0.004 * mm);
  }
  // Goccia di liquido e perlina che cadono.
  goccia(pan = 0) { this.bolla(3 + 3 * this.caso(), 0.4, pan); }
  tic(pan = 0, forza = 1) { this.schiocco(this.log(2600, 7800), 0.0016, 0.13 * forza, { ott: 0.6, ris: 0.7, pan }); }
  // Getto continuo guidato dalla simulazione: ritmo di schiocchi al secondo, tutto fermo quando il gesto si ferma.
  getto(id, g) { if (g.ritmo > 0.5) this.getti[id] = { ...(this.getti[id] || { prossimo: 0, onda: 0, pieno: 1 }), ...g }; else delete this.getti[id]; }
  comando(m) { const [t, ...a] = m; if (t === 'campione') this.campioni[a[0]] = a[1]; else if (t === 'volume') this.volume = a[0]; else this[t]?.(...a); }

  elabora(L, R) {
    const n = L.length, sr = this.sr, a = this.a, dt = 1 / sr, blocco = n * dt;
    for (let k = this.raffiche.length - 1; k >= 0; k--) {
      const r = this.raffiche[k]; r.prossimo -= blocco;
      while (r.prossimo < 0) {
        const u = Math.min(1, Math.max(0, (r.t + blocco + r.prossimo) / r.durata)), inv = u < 1 - r.coda ? 1 : Math.max(0.02, 1 - (u - 1 + r.coda) / r.coda), onda = 0.72 + 0.28 * Math.sin(r.nodo + u * 11);
        this.daColore(r.colore, r.forza * inv * onda * Math.sqrt(140 / (r.ritmo + 90)), r.pan, Math.max(0, blocco + r.prossimo), 0.3 + 0.7 * inv);
        r.prossimo += -Math.log(1 - this.caso() * 0.999) / (r.ritmo * (0.3 + 0.7 * inv));
      }
      // Aria strizzata: il varco si apre e si chiude a scatti, una serie di piccoli colpi bassi.
      if (r.sbuffo) { r.fase += blocco * r.f0; if (r.fase > 1) { r.fase -= 1; r.f0 *= 1 + this.norm() * 0.2; r.f0 = Math.min(260, Math.max(80, r.f0)); this.schiocco(this.log(300, 900), 0.0035, r.forza * 0.28 * (1 - r.t / r.durata * 0.6), { ott: 1.3, ris: 0.35, pan: r.pan, ritardo: this.caso() * blocco }); } }
      r.t += blocco; if (r.t >= r.durata) this.raffiche.splice(k, 1);
    }
    for (const id in this.getti) {
      const g = this.getti[id]; g.onda -= blocco;
      if (g.onda < 0) { g.pieno = g.pieno && g.pausa ? 0 : 1; g.onda = g.pieno ? this.log(0.05, 0.2) : g.pausa * (0.5 + this.caso()); } // aderisce e scivola
      g.prossimo -= blocco * (g.pieno ? 1 : 0.06);
      while (g.prossimo < 0) { this.daColore(g.colore, g.forza * Math.sqrt(140 / (g.ritmo + 90)), g.pan || 0, this.caso() * blocco, g.taglio ?? 1); g.prossimo += -Math.log(1 - this.caso() * 0.999) / g.ritmo; }
      g.vita = (g.vita ?? 0.12) - blocco; if (g.vita < 0) delete this.getti[id]; // se la pagina rallenta non resta un suono appeso
    }
    L.fill(0); R.fill(0);
    for (let i = 0; i < MAXG; i++) {
      if (a.vita[i] <= 0) continue;
      let { [i]: rit } = a.rit, env = a.env[i], x1 = a.x1[i], x2 = a.x2[i], y1 = a.y1[i], y2 = a.y2[i], ph = a.ph[i], dph = a.dph[i], sal = a.sal[i], s = this.s; const b0 = a.b0[i], a1 = a.a1[i], a2 = a.a2[i], cal = a.cal[i], res = a.res[i], amp = a.amp[i], src = a.src[i], l = a.l[i], r = a.r[i], sl = a.sal2[i], gl = a.gl[i];
      for (let j = 0; j < n; j++) {
        if (rit > 0) { rit--; continue; }
        let v;
        if (src) { const p = a.pos[i] += a.vel[i], q = p | 0; v = q >= 0 && q < src.d.length - 1 ? src.d[q] + (src.d[q + 1] - src.d[q]) * (p - q) : 0; }
        else { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const x = s / 2147483648 - 1; v = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = v; if (res) { ph += dph; dph *= gl; v = v * (1 - res) + Math.sin(ph) * res * 0.3; } }
        if (sal < 1) { sal += sl; v *= Math.min(1, sal); } else env *= cal;
        v *= env * amp; L[j] += v * l; R[j] += v * r; a.vita[i]--;
      }
      this.s = s; a.rit[i] = rit; a.env[i] = env; a.x1[i] = x1; a.x2[i] = x2; a.y1[i] = y1; a.y2[i] = y2; a.ph[i] = ph; a.dph[i] = dph; a.sal[i] = sal;
      if (env < 1e-4) a.vita[i] = 0;
    }
    const k = Math.exp(-TAU * 45 / sr), rila = 1 - Math.exp(-1 / (sr * 0.09)); let att = 0;
    for (let j = 0; j < n; j++) {
      let x = L[j], y = R[j]; const m = (x + y) * 0.5; let v = 0;
      for (const q of this.modi) { const o = q.g * m + q.c1 * q.y1 + q.c2 * q.y2; q.y2 = q.y1; q.y1 = o; v += o; }
      x += v; y += v;
      this.hpL = k * (this.hpL + x - this.ipL); this.ipL = x; this.hpR = k * (this.hpR + y - this.ipR); this.ipR = y; x = this.hpL * this.volume; y = this.hpR * this.volume;
      // Limitatore: mai oltre 0,89, senza spianare gli schiocchi piccoli.
      const p = Math.max(Math.abs(x), Math.abs(y)) * this.lim; if (p > 0.89) this.lim *= 0.89 / p; else this.lim += (1 - this.lim) * rila;
      L[j] = Math.abs(x) < 1e-7 ? 0 : x * this.lim; R[j] = Math.abs(y) < 1e-7 ? 0 : y * this.lim; att += Math.abs(L[j]);
    }
    if (att < 1e-7) for (const q of this.modi) q.y1 = q.y2 = 0;
  }
}

if (typeof AudioWorkletProcessor !== 'undefined') registerProcessor('pastrocchio', class extends AudioWorkletProcessor {
  constructor(o) { super(); this.v = new Sintesi(sampleRate, o.processorOptions?.seme || 7); for (const m of o.processorOptions?.inizio || []) this.v.comando(m); this.coda = o.processorOptions?.coda || []; this.port.onmessage = e => this.v.comando(e.data); }
  process(_, [u]) { const t = currentTime; while (this.coda.length && this.coda[0][0] <= t) this.v.comando(this.coda.shift()[1]); this.v.elabora(u[0], u[1] || new Float32Array(u[0].length)); return true; }
});
