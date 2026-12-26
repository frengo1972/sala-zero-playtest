import { creaGL, programma, VS_PIENO, seContestoPerso } from './motore/gl.js';
import { Luce } from './motore/luce.js';
import { Qualita } from './motore/qualita.js';
import { LAMINE_V, LAMINE_F, SFERE_V, SFERE_F, SCENA_F, LUCE_F, FINALE, mappaStudio, LATO_STUDIO, STRATI_STUDIO } from './shader.js';
import { CIOTOLA, LATO, ALTO, PIANO, MAX_BRILLI } from './materia.js';
import { Solidi, SOLIDI_V, SOLIDI_F } from './solidi.js';
import { MAX_FILI } from './fili.js';
import { Sfondo } from './sfondo.js';

const norma = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const halfInNumero = h => { const e = h >> 10 & 31, m = h & 1023; return e ? 2 ** (e - 15) * (1 + m / 1024) : m / 1024 * 2 ** -14; };

export class Scena {
  constructor(tela) {
    this.tela = tela; const c = creaGL(tela); if (!c) throw new Error('WebGL2 assente');
    this.gl = c.gl; this.c = c; this.q = new Qualita(c.gl, { min: 0.4, max: Math.min(1.5, devicePixelRatio || 1), inizio: Math.min(1, devicePixelRatio || 1) });
    this.iso = 0.34; this.cima = 0.05; this.tinte = new Uint8Array(4 * 4096); this.nCorpi = 0; this.zoom = 1; this.margini = [0, 0]; // pixel coperti sopra e sotto dai comandi
    this.A = new Float32Array(MAX_FILI * 4); this.B = new Float32Array(MAX_FILI * 4); this.nFili = 0; this.goccia = [0, 0, 0, 0]; this.gocciaT = [1, 1, 1, 1]; this.piatto = 0; this.muro = false; this.vetro = false; this.smalto = [0.50, 0.545, 0.54]; this.gira = [0, 0]; this.nomeSfondo = 'Lampada'; this.FC = new Float32Array(MAX_FILI * 4); this.oggetti = []; // [nome, matrice]
    this.conPasta = true; this.ric = [0, 0, 0]; this.pala = [0, 0, 0, 0]; this.palaOn = 0; this.nBrilli = 0;
    this.prepara();
    seContestoPerso(tela, () => { this.persa = true; }, () => { this.persa = false; this.vol = null; this.prepara(); this.q = new Qualita(this.gl, { min: 0.4, max: this.q.max }); if (this.ultimo) this.carica(this.ultimo); });
  }
  prepara() {
    const { gl } = this;
    this.pS = programma(gl, SFERE_V, SFERE_F, 'sfere'); this.pL = programma(gl, LAMINE_V, LAMINE_F, 'lamine'); this.pO = programma(gl, SOLIDI_V, SOLIDI_F, 'solidi'); this.solidi = new Solidi(gl); this.pC = programma(gl, VS_PIENO, SCENA_F, 'scena'); this.luce = new Luce(this.c, { finale: FINALE, liscio: true, livelli: 5 });
    this.studio = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, this.studio); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.R11F_G11F_B10F, LATO_STUDIO, LATO_STUDIO, STRATI_STUDIO, 0, gl.RGB, gl.FLOAT, this.mappa ||= mappaStudio());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
    this.pV = null; if (this.vetro) this.preparaVetro();
    this.vao = gl.createVertexArray(); this.bC = gl.createBuffer(); this.bT = gl.createBuffer(); this.vuoto = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bC); gl.bufferData(gl.ARRAY_BUFFER, 4096 * 32, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(0, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bT); gl.bufferData(gl.ARRAY_BUFFER, this.tinte, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0); gl.vertexAttribDivisor(1, 1);
    this.vaoL = gl.createVertexArray(); this.bL = gl.createBuffer(); gl.bindVertexArray(this.vaoL); gl.bindBuffer(gl.ARRAY_BUFFER, this.bL); gl.bufferData(gl.ARRAY_BUFFER, MAX_BRILLI * 16, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1);
    gl.bindVertexArray(null); this.sf = null;
  }
  // Il disegno del controluce si compila solo quando serve.
  preparaVetro() { if (this.pV) return; this.pV = programma(this.gl, VS_PIENO, LUCE_F, 'controluce'); this.sfondo = new Sfondo(this.gl); this.sfondo.scegli(this.nomeSfondo); }
  tinta(i, r, g, b, tipo) { this.tinte.set([r * 255, g * 255, b * 255, tipo * 255], i * 4); this.tinteNuove = true; }
  // Riceve il volume della simulazione. Gli array valgono solo durante la chiamata: ciò che serve dopo si copia.
  carica(r) {
    const { gl } = this; if (this.persa) return;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (!this.vol || this.vol.vx !== r.vx || this.vol.vy !== r.vy) {
      if (this.vol) { gl.deleteTexture(this.vol.d); gl.deleteTexture(this.vol.c); gl.deleteTexture(this.vol.p); gl.deleteTexture(this.vol.g); }
      const crea = (f, q = 1) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texStorage3D(gl.TEXTURE_3D, 1, f, r.vx / q, r.vy / q, r.vz / q); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v); return t; };
      this.vol = { d: crea(gl.R16F), c: crea(gl.RGBA8), p: crea(gl.RGBA8), g: crea(gl.RGBA16F, 2), vx: r.vx, vy: r.vy, vz: r.vz }; this.dens = new Uint16Array(r.vx * r.vy * r.vz);
    }
    gl.bindTexture(gl.TEXTURE_3D, this.vol.d); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, r.vx, r.vy, r.vz, gl.RED, gl.HALF_FLOAT, r.densita);
    gl.bindTexture(gl.TEXTURE_3D, this.vol.c); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, r.vx, r.vy, r.vz, gl.RGBA, gl.UNSIGNED_BYTE, r.colore);
    // Materiali e grana servono solo se in ciotola c'è qualcosa di diverso dallo slime lucido.
    if (this.conPasta || !this.puliti) { this.puliti = !this.conPasta;
      gl.bindTexture(gl.TEXTURE_3D, this.vol.p); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, r.vx, r.vy, r.vz, gl.RGBA, gl.UNSIGNED_BYTE, r.pasta);
      gl.bindTexture(gl.TEXTURE_3D, this.vol.g); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, r.vx / 2, r.vy / 2, r.vz / 2, gl.RGBA, gl.HALF_FLOAT, r.nascita); }
    this.dens.set(r.densita); (this.impasto ||= new Uint8Array(0)).length === r.pasta.length ? this.impasto.set(r.pasta) : this.impasto = r.pasta.slice(); this.colori?.length === r.colore.length ? this.colori.set(r.colore) : this.colori = r.colore.slice(); this.nCorpi = r.m; this.corpi = r.corpi.slice(0, r.m * 8); this.n = r.n; this.cima = Math.min(ALTO - 0.002, (r.stat.cima || 0.05) + 0.012);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bC); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.corpi);
    this.nBrilli = r.brilli ? r.brilli.length / 4 : 0; if (this.nBrilli) { gl.bindBuffer(gl.ARRAY_BUFFER, this.bL); gl.bufferSubData(gl.ARRAY_BUFFER, 0, r.brilli); }
  }
  // Densità sul processore, per sapere dove il dito tocca lo slime.
  densita(x, y, z) {
    const v = this.vol; if (!v) return 0;
    const i = Math.floor((x / LATO + 0.5) * v.vx), j = Math.floor(y / ALTO * v.vy), k = Math.floor((z / LATO + 0.5) * v.vz);
    return i < 0 || j < 0 || k < 0 || i >= v.vx || j >= v.vy || k >= v.vz ? 0 : halfInNumero(this.dens[(k * v.vy + j) * v.vx + i]);
  }
  // Colore medio della massa attorno a un punto, pesato con la densità: è quello dei fili che nascono lì.
  coloreIn(x, y, z, raggio = 0.006) {
    const v = this.vol, o = [0, 0, 0, 0]; let n = 0; if (!v || !this.colori) return null;
    for (let q = 0; q < 125; q++) { const i = Math.floor(((x + (q % 5 - 2) * raggio * 0.5) / LATO + 0.5) * v.vx), j = Math.floor((y + ((q / 5 | 0) % 5 - 2) * raggio * 0.5) / ALTO * v.vy), k = Math.floor(((z + ((q / 25 | 0) - 2) * raggio * 0.5) / LATO + 0.5) * v.vz); if (i < 0 || j < 0 || k < 0 || i >= v.vx || j >= v.vy || k >= v.vz) continue; const c = (k * v.vy + j) * v.vx + i, d = halfInNumero(this.dens[c]); if (d < 0.05) continue; n += d; for (let e = 0; e < 4; e++) o[e] += d * this.colori[c * 4 + e] / 255; }
    return n ? o.map(q => q / n) : null;
  }
  // Che cosa c'è attorno a un punto: argilla, neve, metallo, cangiante, bianco (da 0 a 1), o null se è vuoto.
  impastoIn(x, y, z, raggio = 0.006) {
    const v = this.vol, o = [0, 0, 0, 0, 0]; let n = 0; if (!v || !this.impasto) return null;
    for (let q = 0; q < 27; q++) { const i = Math.floor(((x + (q % 3 - 1) * raggio) / LATO + 0.5) * v.vx), j = Math.floor((y + ((q / 3 | 0) % 3 - 1) * raggio) / ALTO * v.vy), k = Math.floor(((z + ((q / 9 | 0) - 1) * raggio) / LATO + 0.5) * v.vz); if (i < 0 || j < 0 || k < 0 || i >= v.vx || j >= v.vy || k >= v.vz) continue; const c = (k * v.vy + j) * v.vx + i; if (this.dens[c] < 0x3000) continue; n++; for (let e = 0; e < 4; e++) o[e] += this.impasto[c * 4 + e]; o[4] += this.colori[c * 4 + 3]; }
    return n ? o.map(q => q / n / 255) : null;
  }
  camera(w, h) {
    if (this.muro) return this.cameraMuro(w, h);
    // La ciotola occupa sempre la larghezza o l'altezza disponibile; in verticale resta spazio per tirare verso l'alto.
    const asp = w / h, alt = asp < 1 ? 2.0 : 0.93, // in verticale si guarda più dall'alto: la ciotola riempie lo schermo
      tan = Math.tan(0.27), mira = [0, asp < 1 ? 0.036 : 0.038, asp < 1 ? 0.012 : this.piatto ? 0.024 : 0.003], dir = norma([0, alt, 0.92]);
    const H = this.tela.clientHeight || h, [sopra, sotto] = this.margini, libero = Math.max(0.4, 1 - (sopra + sotto) / H);
    const dist = Math.max((asp < 1 ? 0.083 : 0.093) / (tan * asp) + 0.05, 0.088 / tan) * (asp < 1 ? 1 : Math.max(1, 1 / (1.2 * libero))) / this.zoom;
    const o = mira.map((m, i) => m + dir[i] * dist), av = dir.map(x => -x), dx = norma(croce(av, [0, 1, 0])), su = croce(dx, av);
    // La ciotola sta al centro dello spazio libero: la camera si sposta in verticale, parallela a sé stessa.
    if (asp >= 1) for (let i = 0; i < 3; i++) o[i] -= su[i] * (sotto - sopra) / H * tan * dist;
    return this.inquadra(o, av, dx, su, tan, asp);
  }
  // Il muro si guarda di fronte, appena dall'alto: in su sullo schermo è verso z negativo.
  cameraMuro(w, h) {
    const asp = w / h, tan = Math.tan(0.27), H = this.tela.clientHeight || h, [sopra, sotto] = this.margini, libero = Math.max(0.4, 1 - (sopra + sotto) / H), gx = this.vetro ? this.gira[0] : 0, gy = this.vetro ? this.gira[1] : 0, k = 0.149 + gy, dir = norma([Math.sin(gx) * Math.cos(k), Math.cos(gx) * Math.cos(k), -Math.sin(k)]), dist = Math.max(0.092 / (tan * asp), 0.095 / (tan * libero)) / this.zoom;
    const av = dir.map(x => -x), dx = norma(croce(av, [0, 0, -1])), su = croce(dx, av), o = dir.map((d, i) => [0, PIANO.y, 0.001][i] + d * dist); for (let i = 0; i < 3; i++) o[i] -= su[i] * (sotto - sopra) / H * tan * dist;
    return this.inquadra(o, av, dx, su, tan, asp);
  }
  inquadra(o, av, dx, su, tan, asp) {
    const n = 0.05, f = 3;
    const P = [1 / (tan * asp), 0, 0, 0, 0, 1 / tan, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0];
    const V = [dx[0], su[0], -av[0], 0, dx[1], su[1], -av[1], 0, dx[2], su[2], -av[2], 0, -punto(dx, o), -punto(su, o), punto(av, o), 1], M = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + r] * V[c * 4 + k]; M[c * 4 + r] = s; }
    this.cam = { o, av, dx, su, campo: [tan * asp, tan], VP: M }; return this.cam;
  }
  raggio(px, py) { const c = this.cam, r = this.tela.getBoundingClientRect(), u = ((px - r.left) / r.width * 2 - 1) * c.campo[0], v = (1 - (py - r.top) / r.height * 2) * c.campo[1]; return { o: c.o, d: norma(c.av.map((a, i) => a + c.dx[i] * u + c.su[i] * v)) }; }
  proietta(x, y, z) { const m = this.cam.VP, r = this.tela.getBoundingClientRect(), w = m[3] * x + m[7] * y + m[11] * z + m[15]; return { x: r.left + ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2 * r.width, y: r.top + (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2 * r.height, w }; }
  // Primo punto di slime sotto il puntatore, o il fondo della ciotola.
  tocco(px, py) {
    const { o, d } = this.raggio(px, py); let t = Math.max(0, (this.cima - o[1]) / d[1]);
    for (let i = 0; i < 260; i++, t += 0.0012) { const p = o.map((a, k) => a + d[k] * t); if (p[1] < 0.009) return { x: p[0], y: 0.009, z: p[2], slime: false, d }; if (this.densita(...p) > this.iso) return { x: p[0], y: p[1], z: p[2], slime: true, d }; }
    return null;
  }
  disegna(tempo, ms) {
    const { gl } = this; if (this.persa || !this.vol) return;
    const s = this.q.passo(ms), W = Math.max(2, Math.round(this.tela.clientWidth * Math.min(2, devicePixelRatio || 1))), H = Math.max(2, Math.round(this.tela.clientHeight * Math.min(2, devicePixelRatio || 1)));
    if (this.tela.width !== W || this.tela.height !== H) { this.tela.width = W; this.tela.height = H; }
    const w = Math.max(2, Math.round(this.tela.clientWidth * s)), h = Math.max(2, Math.round(this.tela.clientHeight * s)), c = this.camera(w, h);
    this.q.inizio();
    if (!this.sf || this.sf.w !== w || this.sf.h !== h) {
      if (this.sf) { gl.deleteTexture(this.sf.a); gl.deleteTexture(this.sf.b); gl.deleteRenderbuffer(this.sf.z); gl.deleteFramebuffer(this.sf.fb); }
      const t = f => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return x; };
      const a = t(gl.RGBA16F), b = t(gl.RGBA8), z = gl.createRenderbuffer(), fb = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      this.sf = { a, b, z, fb, w, h };
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf.fb); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (this.nCorpi) { gl.bindVertexArray(this.vao); if (this.tinteNuove) { gl.bindBuffer(gl.ARRAY_BUFFER, this.bT); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.tinte); this.tinteNuove = false; } this.pS.usa({ uVP: c.VP, uDx: c.dx, uSu: c.su, uAv: c.av, uOcchio: c.o }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nCorpi); }
    for (const [nome, M, velo, vc] of this.oggetti) { const g = this.solidi.prendi(nome); gl.bindVertexArray(g.vao); this.pO.usa({ uVP: c.VP, uOcchio: c.o, uM: M, uVelo: velo || [0, 0, 0, 0], uVeloC: vc || [0, 0, 0, 0] }); gl.drawArrays(gl.TRIANGLES, 0, g.n); }
    if (this.nBrilli) { gl.bindVertexArray(this.vaoL); this.pL.usa({ uVP: c.VP, uOcchio: c.o, uMin: c.campo[1] * 1.5 / h }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nBrilli); }
    gl.disable(gl.DEPTH_TEST); this.luce.scena(w, h); gl.bindVertexArray(this.vuoto); const v = this.vol;
    (this.vetro ? this.pV : this.pC).usa({ ...(this.vetro ? this.sfondo.dati(w / h) : {}), uDensa: this.vetro ? this.sfondo.telecamera ? 250 : 560 : this.muro ? 1500 : 330, uSmalto: this.smalto, uScavo: this.scavo || 0, uOcchio: c.o, uDx: c.dx, uSu: c.su, uAv: c.av, uCampo: c.campo, uPx: [1 / w, 1 / h], uTempo: tempo, uIso: this.iso, uRic: this.ric, uPassi: 62, uCima: this.cima, uPieno: this.n ? 1 : 0, uCella: [LATO / v.vx, ALTO / v.vy, LATO / v.vz], uDens: { tex: v.d }, uCol: { tex: v.c }, uSf0: { tex: this.sf.a }, uSf1: { tex: this.sf.b }, uFA: this.A, uFB: this.B, uNF: this.nFili, uUno: 1, uPiatto: this.piatto ? 1 : 0, uPala: this.pala, uPalaOn: this.palaOn, uPasta: { tex: v.p }, uNato: { tex: v.g }, uStudio: { tex: this.studio }, uFm: Math.hypot(...c.o) * c.campo[1] * 1.3 / h, uFC: this.FC, uMuro: this.muro ? 1 : 0, uGoccia: this.goccia, uGocciaT: this.gocciaT });
    this.luce.pieno(); this.luce.mostra(W, H, { forza: this.vetro ? 0.16 : 0.10, soglia: 1.1, grana: Math.floor(tempo * 60) }, { uVign: 0.5 }); this.q.fine();
  }
}
