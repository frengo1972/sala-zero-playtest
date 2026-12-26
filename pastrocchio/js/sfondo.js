// Sfondo del controluce: un'immagine qualsiasi dietro allo slime. Le zone chiare vengono riconosciute e diventano lampade.
export const SFONDI = { Lampada: { amb: 0.22, rif: 1.5 }, Chiaro: { scuro: 0, amb: 0.75, rif: 1 }, Finestra: { amb: 0.4, rif: 1.2 }, Luci: { amb: 0.22, rif: 1.4 } };
export const PICCO = 3.2, N = 24; // quanto si riaccendono le luci bruciate; lato della copia piccola
const lineare = x => (x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
const acceso = c => { const m = Math.min(1, Math.max(0, (Math.max(...c) - 0.6) / 0.4)), k = m * m * (3 - 2 * m); return c.map(v => v * (1 + PICCO * k * k)); };
function dipingi(g, nome, L) {
  const tondo = (x, y, r, passi) => { const q = g.createRadialGradient(x, y, 0, x, y, r); passi.forEach(([k, c]) => q.addColorStop(k, c)); g.fillStyle = q; g.fillRect(0, 0, L, L); };
  if (nome === 'Chiaro') { g.fillStyle = '#94a3aa'; g.fillRect(0, 0, L, L); tondo(L * 0.5, L * 0.45, L * 0.75, [[0, '#d3dcdd'], [0.45, '#c3cfd1'], [1, '#94a3aa00']]); return; }
  if (nome === 'Finestra') { // stanza in penombra, cielo e colline oltre i vetri
    g.fillStyle = '#2d2824'; g.fillRect(0, 0, L, L); g.filter = 'blur(3px)'; const x = L * 0.29, y = L * 0.14, w = L * 0.42, h = L * 0.6; g.fillStyle = '#4a4037'; g.fillRect(x - 16, y - 16, w + 32, h + 34);
    const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#a9cdec'); q.addColorStop(0.62, '#e9ecdf'); g.fillStyle = q; g.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#5f8f69'; g.beginPath(); g.ellipse(L * 0.40, L * 0.80, L * 0.24, L * 0.17, 0, 0, 7); g.fill(); g.fillStyle = '#386848'; g.beginPath(); g.ellipse(L * 0.64, L * 0.84, L * 0.2, L * 0.18, 0, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#4a4037'; g.fillRect(x + w / 2 - 6, y, 12, h); g.fillRect(x, y + h * 0.46, w, 11); g.filter = 'none'; tondo(L * 0.5, L * 0.4, L * 0.55, [[0, '#ffe9c022'], [1, '#ffe9c000']]); return;
  }
  g.fillStyle = '#05070a'; g.fillRect(0, 0, L, L);
  if (nome === 'Luci') { let s = 7; const caso = () => (s = s * 16807 % 2147483647) / 2147483647, C = ['#ffb347', '#ff6b5e', '#ffe9b8', '#6fc3ff', '#ff8fc8', '#8ff0b0']; tondo(L / 2, L * 0.62, L * 0.6, [[0, '#2a2236'], [1, '#05070a00']]); for (let i = 0; i < 46; i++) { const x = caso() * L, y = L * (0.2 + 0.6 * caso()), r = 5 + 17 * caso() ** 2; g.globalAlpha = 0.45 + 0.5 * caso(); tondo(x, y, r, [[0, C[i % 6]], [0.82, C[i % 6]], [1, C[i % 6] + '00']]); } g.globalAlpha = 1; return; }
  tondo(L * 0.5, L * 0.4, L * 0.46, [[0, '#ffffff'], [0.17, '#fffaf0'], [0.27, '#d9c7a6'], [0.45, '#5b503f'], [0.75, '#161616'], [1, '#05070a00']]);
}
export class Sfondo {
  constructor(gl) {
    this.gl = gl; this.t = gl.createTexture(); this.d = gl.createTexture(); this.picc = Object.assign(document.createElement('canvas'), { width: N, height: N }); this.gp = this.picc.getContext('2d', { willReadFrequently: true });
    for (const [t, m] of [[this.t, gl.LINEAR_MIPMAP_LINEAR], [this.d, gl.LINEAR]]) { gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, m], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    this.lampi = new Float32Array(12); this.colori = new Float32Array(9); this.amb = 0.3; this.rif = 1; this.asp = 1;
  }
  scegli(nome) { const L = 512, c = Object.assign(document.createElement('canvas'), { width: L, height: L }); dipingi(c.getContext('2d'), nome, L); this.nome = nome; this.telecamera = false; this.lampi.fill(0.5); this.colori.fill(0); this.carica(c, L, L); this.leggi(c); Object.assign(this, SFONDI[nome]); }
  carica(fonte, w, h) { const { gl } = this; this.asp = w / h; gl.bindTexture(gl.TEXTURE_2D, this.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, fonte); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
  // Copia di 24x24 punti: da qui la luce sparsa e le tre zone più chiare. Non resta niente dell'immagine.
  leggi(fonte, piano = 1) {
    this.gp.drawImage(fonte, 0, 0, N, N); const p = this.gp.getImageData(0, 0, N, N).data, l = []; for (let j = N - 1; j >= 0; j--) for (let i = 0; i < N; i++) { const o = (j * N + i) * 4; l.push(acceso([lineare(p[o]), lineare(p[o + 1]), lineare(p[o + 2])])); }
    const sfuma = a => { let q = a; for (const [dx, dy] of [[1, 0], [0, 1]]) { const s = q; q = s.map((_, n) => { const i = n % N, j = n / N | 0, v = [0, 0, 0]; let w = 0; for (let k = -5; k <= 5; k++) { const x = Math.min(N - 1, Math.max(0, i + k * dx)), y = Math.min(N - 1, Math.max(0, j + k * dy)), e = Math.exp(-k * k / 9); w += e; for (let c = 0; c < 3; c++) v[c] += s[y * N + x][c] * e; } return v.map(c => c / w); }); } return q; };
    const m = sfuma(l), nuovo = new Float32Array(N * N * 4); m.forEach((c, i) => nuovo.set([...c, 1], i * 4)); this.dif = this.dif && piano < 1 ? this.dif.map((v, i) => v + (nuovo[i] - v) * piano) : nuovo;
    const { gl } = this; gl.bindTexture(gl.TEXTURE_2D, this.d); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, this.dif);
    const Y = l.map(c => 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]); this.media = Y.reduce((a, b) => a + b, 0) / Y.length;
    for (let k = 0; k < 3; k++) { // la cella più chiara e quelle attorno, poi si ripete su quel che resta
      let b = 0; Y.forEach((v, i) => { if (v > Y[b]) b = i; }); const bx = b % N, by = b / N | 0, soglia = Math.max(0.8, this.media * 1.6); let w = 0, x = 0, y = 0; const c = [0, 0, 0];
      for (let j = Math.max(0, by - 4); j <= Math.min(N - 1, by + 4); j++) for (let i = Math.max(0, bx - 4); i <= Math.min(N - 1, bx + 4); i++) { const n = j * N + i, v = Math.max(0, Y[n] - soglia); w += v; x += v * i; y += v * j; for (let e = 0; e < 3; e++) c[e] += v > 0 ? l[n][e] / 12 : 0; Y[n] = 0; }
      const L = w ? [(x / w + 0.5) / N, (y / w + 0.5) / N] : [this.lampi[k * 4], this.lampi[k * 4 + 1]]; for (let e = 0; e < 2; e++) this.lampi[k * 4 + e] += (L[e] - this.lampi[k * 4 + e]) * piano; for (let e = 0; e < 3; e++) this.colori[k * 3 + e] += (Math.min(6, c[e]) - this.colori[k * 3 + e]) * piano;
    }
  }
  // Fotogramma della telecamera: si disegna subito; la copia piccola per luci e ambiente si rilegge otto volte al secondo.
  vivo(v, specchio, ora) {
    const prima = !this.telecamera; this.telecamera = true; this.specchio = specchio; this.carica(v, v.videoWidth, v.videoHeight);
    if (prima || ora - this.letto > 120) { this.letto = ora; this.leggi(v, prima ? 1 : 0.3); const m = Math.min(1, this.media); this.amb = 0.16 + 0.62 * m; this.rif = 1.35 - 0.4 * m; }
  }
  // L'immagine riempie lo schermo senza deformarsi.
  dati(asp) { const s = [Math.min(1, asp / this.asp) * (this.telecamera && this.specchio ? -1 : 1), Math.min(1, this.asp / asp)], l = this.lampi.slice(); for (let k = 0; k < 3; k++) for (let e = 0; e < 2; e++) l[k * 4 + e] = (l[k * 4 + e] - 0.5) / s[e] + 0.5; return { uSfondo: { tex: this.t }, uDiffuso: { tex: this.d }, uCopri: s, uAmb: this.amb, uRif: this.rif, uPicco: PICCO, uLampi: l, uLampiC: this.colori, uBordo: this.telecamera ? 0 : 1 }; }
}
