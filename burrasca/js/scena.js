// Disegno della scena in WebGL2: onde, cielo, luce, oggetti, spruzzi, esposizione.
import { creaGL, programma, tessitura, bersaglio, M, V } from './gl.js';
import * as S from './shader.js';
import { decalcomanie, occlusione, VOL } from './texture.js';
import { L, monahan, quantile, beaufort } from './mare.js';

export const QUALITA = {
  bassa: { N: 128, griglia: [260, 260], pan: [2048, 512], passi: 26, schiuma: 512, scala: 0.7, msaa: 0, spuma: 2500 },
  media: { N: 256, griglia: [420, 380], pan: [3072, 768], passi: 34, schiuma: 1024, scala: 0.85, msaa: 4, spuma: 9000 },
  alta: { N: 256, griglia: [640, 520], pan: [4096, 1024], passi: 46, schiuma: 1024, scala: 1, msaa: 4, spuma: 18000 }
};
const PEZZI = 64;      // riquadri in cui si divide il calcolo del cielo

export class Scena {
  constructor(canvas, nomeQ) {
    const c = creaGL(canvas); if (!c) throw new Error('webgl');
    Object.assign(this, c); this.canvas = canvas; this.q = QUALITA[nomeQ]; this.nomeQ = nomeQ;
    const gl = this.gl, q = this.q, P = (v, f, n) => programma(gl, v, f, n), N = q.N;
    gl.bindVertexArray(this.vuoto = gl.createVertexArray());
    this.pr = {
      spettro: P(S.V_PIENO, S.F_SPETTRO, 'spettro'), fft: P(S.V_PIENO, S.F_FFT, 'fft'), monta: P(S.V_PIENO, S.F_MONTA, 'monta'), schiuma: P(S.V_PIENO, S.F_SCHIUMA, 'schiuma'),
      r3: P(S.V_PIENO, S.F_RUMORE3D, 'rumore'), trama: P(S.V_PIENO, S.F_TRAMA, 'trama'), trasm: P(S.V_PIENO, S.F_TRASM, 'trasmittanza'), multi: P(S.V_PIENO, S.F_MULTI, 'multi'),
      cielo: P(S.V_PIENO, S.F_CIELO, 'cielo'), ombra: P(S.V_PIENO, S.F_OMBRA, 'ombra'), sfondo: P(S.V_PIENO, S.F_SFONDO, 'sfondo'), mare: P(S.V_MARE, S.F_MARE, 'mare'),
      ogg: P(S.V_OGG, S.F_OGG, 'oggetti'), oggOmbra: P(S.V_OGG, S.F_OMBRAOGG, 'ombra oggetti'), spuma: P(S.V_SPUMA, S.F_SPUMA, 'spuma'), gocce: P(S.V_GOCCE, S.F_GOCCE, 'gocce'),
      pioggia: P(S.V_PIOGGIA, S.F_PIOGGIA, 'pioggia'), fulmine: P(S.V_FULMINE, S.F_FULMINE, 'fulmine'), alone: P(S.V_ALONE, S.F_ALONE, 'alone'), mater: P(S.V_PIENO, S.F_MATER, 'materiali'), giu: P(S.V_PIENO, S.F_GIU, 'giu'), su: P(S.V_PIENO, S.F_SU, 'su'), espo: P(S.V_PIENO, S.F_ESPO, 'esposizione'), finale: P(S.V_PIENO, S.F_FINALE, 'finale')
    };
    const T = (w, h, f, o) => tessitura(gl, w, h, f, o), Ff = this.f32 ? gl.RGBA32F : gl.RGBA16F, near = { filtro: gl.NEAREST };
    this.th0 = T(4 * N, N, gl.RGBA32F, near); this.tom = T(4 * N, N, gl.R32F, near);
    this.fa = [0, 1].map(() => [T(4 * N, N, Ff, near), T(4 * N, N, Ff, near)]); this.ffa = this.fa.map(t => bersaglio(gl, ...t));
    const a = { mip: true, avvolgi: gl.REPEAT, strati: 4 };
    this.onde = [T(N, N, gl.RGBA16F, a), T(N, N, gl.RGBA16F, a), T(N, N, gl.RGBA16F, a)];
    if (this.aniso) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.onde[1].tex); gl.texParameterf(gl.TEXTURE_2D_ARRAY, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, nomeQ === 'bassa' ? 2 : 6); }
    this.fonde = [0, 1, 2, 3].map(s => bersaglio(gl, ...this.onde.map(t => ({ t, strato: s }))));
    this.lati = new Float32Array(L);
    // Due mappe di schiuma: vicina (320 m) e larga (2560 m)
    this.mappe = [320, 2560].map(lato => { const t = [0, 1].map(() => T(q.schiuma, q.schiuma, gl.RGBA8, { mip: true })); return { lato, t, f: t.map(x => bersaglio(gl, x)), c: null, i: 0 }; });
    // Rumori
    const NR = nomeQ === 'bassa' ? 64 : 96; this.r3 = T(NR, NR, gl.RGBA8, { mip: true, avvolgi: gl.REPEAT, volume: NR });
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, NR, NR);
    for (let z = 0; z < NR; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.r3.tex, 0, z); this.pr.r3.usa({ z: (z + 0.5) / NR }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.deleteFramebuffer(f); this.mip(this.r3);
    this.trama = T(1024, 1024, gl.RGBA8, { mip: true, avvolgi: gl.REPEAT }); this.pieno(bersaglio(gl, this.trama), 1024, 1024, this.pr.trama, {}); this.mip(this.trama);
    if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    // Materiali e decalcomanie degli oggetti
    const NM = nomeQ === 'bassa' ? 512 : 1024; this.mater = T(NM, NM, gl.RGBA8, { mip: true, avvolgi: gl.REPEAT, strati: 4 }); for (let k = 0; k < 4; k++) { const b = bersaglio(gl, { t: this.mater, strato: k }); this.pieno(b, NM, NM, this.pr.mater, { strato: k, px: 1 / NM }); gl.deleteFramebuffer(b); } this.mip(this.mater); if (this.aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, nomeQ === 'bassa' ? 2 : 8);
    const ND = nomeQ === 'bassa' ? 2048 : 4096, tela = decalcomanie(ND); this.decal = T(ND, ND, gl.RGBA8, { mip: true }); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, tela); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); this.mip(this.decal); if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, nomeQ === 'bassa' ? 4 : 8); tela.width = tela.height = 1;
    // Cielo
    this.tT = T(256, 64, gl.RGBA16F); this.fT = bersaglio(gl, this.tT); this.tM = T(32, 32, gl.RGBA16F); this.fM = bersaglio(gl, this.tM);
    this.pan = [0, 1, 2].map(() => T(q.pan[0], q.pan[1], gl.RGBA16F, { mip: true, avvolgi: gl.REPEAT, avvolgiV: gl.CLAMP_TO_EDGE })); this.fpan = this.pan.map(t => bersaglio(gl, t));
    this.livP = Math.log2(q.pan[0]);
    this.tO = T(512, 512, gl.RGBA8); this.fO = bersaglio(gl, this.tO); this.ombraLato = 26000;
    this.mescola = 1; this.pezzo = 0; this.durata = 5; this.tempoN = 0; this.pronto = false;
    // Ombre degli oggetti
    this.nS = nomeQ === 'bassa' ? 1024 : 2048; this.tS = T(this.nS, this.nS, gl.DEPTH_COMPONENT24); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    this.fS = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fS); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tS.tex, 0); gl.drawBuffers([gl.NONE]);
    // Esposizione
    this.tE = [0, 1].map(() => T(1, 1, gl.RGBA16F, near)); this.fE = this.tE.map(t => bersaglio(gl, t)); this.iE = 0;
    this.grigliaMare(); this.particelle();
    this.scala = 1; this.fulmini = []; this.lampo = 0; this.t0 = 0; this.ev = 0;
  }
  mip(t) { const gl = this.gl; gl.bindTexture(t.b, t.tex); gl.generateMipmap(t.b); }
  pieno(f, w, h, pr, ...u) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.bindVertexArray(this.vuoto); pr.usa(...u); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  grigliaMare() {
    const gl = this.gl, [a, b] = this.q.griglia, ix = new Uint32Array((a - 1) * (b - 1) * 6); let o = 0;
    for (let j = 0; j < b - 1; j++) for (let i = 0; i < a - 1; i++) { const p = j * a + i; ix[o++] = p; ix[o++] = p + 1; ix[o++] = p + a; ix[o++] = p + 1; ix[o++] = p + a + 1; ix[o++] = p + a; }
    this.vMare = gl.createVertexArray(); gl.bindVertexArray(this.vMare); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); this.nMare = ix.length; gl.bindVertexArray(this.vuoto);
  }
  particelle() {
    const gl = this.gl; this.maxG = 4200; this.dG = new Float32Array(this.maxG * 12); this.vG = gl.createVertexArray(); gl.bindVertexArray(this.vG); this.bG = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bG); gl.bufferData(gl.ARRAY_BUFFER, this.dG.byteLength, gl.DYNAMIC_DRAW);
    for (const i of [0, 1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); }
    this.vF = gl.createVertexArray(); gl.bindVertexArray(this.vF); this.bF = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bF); gl.bufferData(gl.ARRAY_BUFFER, MAXF * 32, gl.DYNAMIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(this.vuoto);
  }
  // Volume di occlusione attorno alla barca
  occludi(dati) { const gl = this.gl, o = occlusione(dati), [a, b, c] = o.n; this.occ = tessitura(gl, a, b, gl.RGBA8, { volume: c }); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, a, b, c, gl.RGBA, gl.UNSIGNED_BYTE, o.dati); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }
  modello(dati) {
    const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, dati, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 4, 40]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 56, o); }); gl.bindVertexArray(this.vuoto); return { v, n: dati.length / 14 };
  }
  ridimensiona(w, h) {
    const gl = this.gl, s = this.scala * this.q.scala; w = Math.max(64, Math.round(w * s)); h = Math.max(64, Math.round(h * s)); if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.canvas.width = w; this.canvas.height = h;
    for (const x of this.buf || []) { if (x.t) gl.deleteTexture(x.t.tex); if (x.f) gl.deleteFramebuffer(x.f); if (x.r) gl.deleteRenderbuffer(x.r); } this.buf = [];
    const T = (a, b) => { const t = tessitura(gl, a, b, gl.RGBA16F), f = bersaglio(gl, t), o = { t, f, w: a, h: b }; this.buf.push(o); return o; };
    this.hdr = T(w, h); const rb = f => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); this.q.msaa ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(this.q.msaa, gl.getParameter(gl.MAX_SAMPLES)), f, w, h) : gl.renderbufferStorage(gl.RENDERBUFFER, f, w, h); this.buf.push({ r }); return r; };
    const prof = rb(gl.DEPTH_COMPONENT32F);
    if (this.q.msaa) { this.fMs = gl.createFramebuffer(); this.buf.push({ f: this.fMs }); const c = rb(gl.RGBA16F); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fMs); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); }
    else { this.fMs = this.hdr.f; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fMs); }
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, prof);
    this.blo = []; for (let i = 0, a = w, b = h; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.blo.push(T(a, b)); }
  }
  caricaMare(m) {
    const gl = this.gl, N = this.q.N; this.mare = m;
    gl.bindTexture(gl.TEXTURE_2D, this.th0.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4 * N, N, gl.RGBA, gl.FLOAT, m.h0);
    gl.bindTexture(gl.TEXTURE_2D, this.tom.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4 * N, N, gl.RED, gl.FLOAT, m.om);
    // Soglia di frangimento: J ≈ 1 + div(D) è quasi gaussiano con varianza pari alla
    // pendenza quadratica media risolta; il quantile dà la copertura di Monahan.
    const W = monahan(m.U); this.W = W; this.tauS = 2.2 + 0.09 * m.U;
    // Correzione misurata sulla mappa: le code non sono gaussiane e la schiuma persiste.
    const attiva = Math.max(1e-6, W * tabella(TARATURA, m.U));
    this.soglie = [m.mss[0] + m.mss[1] + m.mss[2], m.mss[0] + m.mss[1]].map((s, i) => { const d = Math.sqrt(s) * (i ? 0.97 : 1); return [1 + quantile(attiva * (i ? 1.6 : 1)) * d, 0.10 * d + 0.004]; });
    this.mssExtra = Math.max(0.0004, 0.003 + 0.00512 * Math.min(m.U, 26) - m.mss.reduce((a, b) => a + b)) * 0.6;
    this.forza = Math.min(1, Math.max(0, (m.U - 11) / 13)); this.B = beaufort(m.U);
  }
  // Ottica dell'acqua: R = 0,33·bb/a con clorofilla C in mg/m³ (Morel)
  acquaDa(C) {
    const a = [0.275, 0.0474, 0.0145], as = [0.35, 0.62, 0.95], bw = [0.0007, 0.0017, 0.0032], la = [620, 535, 460];
    const bp = 0.416 * C ** 0.766, r = la.map((l, i) => 0.33 * (0.5 * bw[i] + bp * (0.002 + 0.01 * (0.5 - 0.25 * Math.log10(C)) * 550 / l)) / (a[i] + 0.06 * as[i] * C ** 0.65));
    this.acqua = r.map(x => x * 0.54 * Math.PI / 3.6); this.verde = [0.05, 0.30, 0.27].map((x, i) => x * Math.exp(-0.18 * as[i] * C ** 0.6));
  }
  impostaCielo(c) { Object.assign(this.cielo = this.cielo || {}, c); this.acquaDa(c.clorofilla ?? 0.6); this.nuovo = true; }
  uCielo(tn) { const c = this.cielo; return { T: this.tT, Ms: this.tM, R3: this.r3, cop: c.cop, base: c.base, cima: c.cima, tempesta: c.tempesta, torbida: c.torbida, tn, deriva: c.deriva, sole: this.sole, passi: this.q.passi, lato: this.ombraLato, cirri: (1 - c.tempesta) * (c.cirri ?? 0.42) }; }
  // Colore del sole a terra, stessa atmosfera degli shader.
  coloreSole(alt) {
    const RT = 6371, mu = Math.sin(alt), bR = [5.802e-3, 13.558e-3, 33.1e-3], bO = [.65e-3, 1.881e-3, .085e-3], E = [19.4, 18.5, 17.6], r = RT + 0.02; if (mu < -0.012) return [0, 0, 0];
    const d = -r * mu + Math.sqrt(r * r * (mu * mu - 1) + 6451 * 6451), t = [0, 0, 0], n = 200; let x0 = 0;
    for (let i = 1; i <= n; i++) { const x1 = d * (i / n) ** 2, s = x1 - x0, x = (x0 + x1) / 2, h = Math.max(0, Math.sqrt(r * r + x * x + 2 * r * x * mu) - RT); x0 = x1; for (let k = 0; k < 3; k++) t[k] += s * (bR[k] * Math.exp(-h / 8) + 4.44e-3 * this.cielo.torbida * Math.exp(-h / 1.2) + bO[k] * Math.max(0, 1 - Math.abs(h - 25) / 15)); }
    return E.map((e, k) => e * Math.exp(-t[k]) * Math.min(1, Math.max(0, (mu + 0.012) / 0.02)));
  }
  avviaCielo() {
    const c = this.cielo, a = c.altSole, z = c.azSole; this.sole = V.norma([Math.cos(a) * Math.cos(z), Math.sin(a), Math.cos(a) * Math.sin(z)]); this.luceSole = this.coloreSole(a);
    this.pieno(this.fT, 256, 64, this.pr.trasm, { torbida: c.torbida }); this.pieno(this.fM, 32, 32, this.pr.multi, { T: this.tT, torbida: c.torbida });
    this.cSole = this.sole; this.nuovo = false; this.pezzo = 0;
  }
  pezzoCielo(quanti) {
    const gl = this.gl, [w, h] = this.q.pan, pw = w / 16, ph = h / (PEZZI / 16); gl.enable(gl.SCISSOR_TEST);
    while (quanti-- > 0 && this.pezzo < PEZZI) { const i = this.pezzo++; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fpan[2]); gl.scissor((i % 16) * pw, (i >> 4) * ph, pw, ph); this.pieno(this.fpan[2], w, h, this.pr.cielo, this.uCielo(this.tempoN)); }
    gl.disable(gl.SCISSOR_TEST);
    if (this.pezzo >= PEZZI && this.mescola >= 1) {
      this.mip(this.pan[2]); const p = this.pan, f = this.fpan; this.pan = [p[1], p[2], p[0]]; this.fpan = [f[1], f[2], f[0]]; this.mescola = 0; this.pezzo = 0; this.durata = this.pronto ? (this.veloce ? 0.7 : 6) : 0.01; this.veloce = false; this.pronto = true; this.tempoN = this.tC + 6;
      return true;
    }
    return false;
  }
  aggiornaCielo(dt, t, quanti) {
    this.tC = t; if (this.nuovo) { this.avviaCielo(); this.tempoN = t; this.veloce = true; if (this.mescola < 1) this.mescola = Math.max(this.mescola, 0.5); }
    this.mescola = Math.min(1, this.mescola + dt / this.durata); this.pezzoCielo(quanti || (this.veloce ? 4 : 1));
  }
  aggiornaOnde(t, dt, cam, scie = []) {
    const gl = this.gl, N = this.q.N, m = this.mare; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    this.pieno(this.ffa[0], 4 * N, N, this.pr.spettro, { h0: this.th0, om: this.tom, t: t % 1200, lati: this.lati });
    let i = 0; for (let v = 0; v < 2; v++) for (let p = 1; p < N; p *= 2) { this.pieno(this.ffa[1 - i], 4 * N, N, this.pr.fft, { A: this.fa[i][0], B: this.fa[i][1], passo: p, vert: v }); i = 1 - i; }
    for (let s = 0; s < 4; s++) this.pieno(this.fonde[s], N, N, this.pr.monta, { A: this.fa[i][0], B: this.fa[i][1], strato: s }); this.onde.forEach(o => this.mip(o));
    const vento = [Math.cos(m.dir) * m.U, Math.sin(m.dir) * m.U];
    this.mappe.forEach((q, l) => {
      const tx = q.lato / this.q.schiuma, c = [Math.round(cam[0] / tx) * tx, Math.round(cam[2] / tx) * tx], salto = q.c ? [(c[0] - q.c[0]) / q.lato, (c[1] - q.c[1]) / q.lato] : [9, 9]; q.c = c;
      const pick = l ? [] : scie.slice(0, 8), sc = new Float32Array(32); pick.forEach((s, k) => sc.set([s[0] - c[0], s[1] - c[1], s[2], s[3]], k * 4));
      this.pieno(q.f[1 - q.i], this.q.schiuma, this.q.schiuma, this.pr.schiuma, { Jt: this.onde[2], prima: q.t[q.i], lati: this.lati, ...this.scarti(c[0], c[1]), salto, vento, lato: q.lato, soglia: this.soglie[l][0], morb: this.soglie[l][1], dt, tau: this.tauS, forte: this.forza, livello: l, nscie: pick.length, scie: sc }); q.i = 1 - q.i; this.mip(q.t[q.i]);
    });
  }
  scarti(x, z) { const f = a => new Float32Array(L.map(l => { const q = a / l; return q - Math.floor(q) + 0.5 / this.q.N; })); return { offx: f(x), offz: f(z) }; }
  // s: { cam, base:[destra,su,avanti], fov, dt, t, oggetti:[{mod,Mo}], barca, gocce, nGocce, pioggia, bagnato, lampeggio }
  disegna(s) {
    const gl = this.gl, cam = s.cam, asp = this.w / this.h, fy = s.fov, [de, su, av] = s.base, Pm = M.prospettiva(fy, asp, 0.25, 70000), Vm = M.vista(de, su, av), VP = M.per(Pm, Vm);
    const c = this.cielo, vis = c.visib; if (this.nuovo) this.avviaCielo();
    if (!this.contaO || this.contaO-- <= 0) { this.contaO = 20; this.cO = [cam[0], cam[2]]; this.pieno(this.fO, 512, 512, this.pr.ombra, this.uCielo(this.tempoN - 4), { centro: this.cO }); }
    // Fulmini
    this.lampo = 0; this.bolt = null; this.dirLampo = [1, 0, 0]; this.nubeLampo = [0, 1, 0]; this.altoLampo = 0;
    for (const f of this.fulmini) { const e = s.t - f.t; let l = 0; for (const c of f.colpi) if (e >= c.t) l += c.a * Math.exp(-(e - c.t) * (this.calmo ? 5 : 34)) + c.cc * Math.exp(-(e - c.t) * 9); if (e < 0 && !this.calmo) l = 0.01; l *= f.forza; if (l > this.lampo) { this.lampo = l; this.bolt = f; this.eta = e; this.dirLampo = f.dir; this.nubeLampo = f.nube; this.altoLampo = f.alto; } } this.fulmini = this.fulmini.filter(f => s.t - f.t < 1.6); if (this.lampo < 0.004) this.lampo = 0;
    const luce = { P0: this.pan[0], P1: this.pan[1], mescola: this.mescola, livP: this.livP, lampo: this.lampo, dirLampo: this.dirLampo, nubeLampo: this.nubeLampo, altoLampo: this.altoLampo, visib: vis, coperto: Math.min(1, Math.max(0, (c.cop - 0.72) / 0.2)) * 0.7, sole: this.sole, luceSole: this.luceSole };
    const mA = this.mappe[0], mB = this.mappe[1], mapA = [mA.c[0] - cam[0], mA.c[1] - cam[2], mA.lato, 0], mapB = [mB.c[0] - cam[0], mB.c[1] - cam[2], mB.lato, 0], sc = this.scarti(cam[0], cam[2]), vento = [Math.cos(this.mare.dir) * this.mare.U, Math.sin(this.mare.dir) * this.mare.U];
    const ombraC = [this.cO[0] - cam[0], this.cO[1] - cam[2]], ogg = (s.oggetti || []).map(o => { const m = new Float32Array(o.Mo); m[12] -= cam[0]; m[13] -= cam[1]; m[14] -= cam[2]; return { ...o, m }; });
    // Mappa delle ombre attorno al primo oggetto
    let oVP = M.orto(14, 40); const princ = ogg[0];
    { const a = V.per(this.sole, -1), d = V.norma(V.croce(a, Math.abs(a[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), u = V.croce(d, a), o = princ ? [princ.m[12], princ.m[13], princ.m[14]] : [0, 0, 0]; oVP = M.per(M.orto(13, 45), M.vista(d, u, a, o)); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fS); gl.viewport(0, 0, this.nS, this.nS); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    for (const o of ogg) { this.pr.oggOmbra.usa({ VP: oVP, Mo: o.m }); gl.bindVertexArray(o.mod.v); gl.drawArrays(gl.TRIANGLES, 0, o.mod.n); } gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fMs); gl.viewport(0, 0, this.w, this.h); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
    const VPi = inversaVista(de, su, av, fy, asp); gl.bindVertexArray(this.vuoto); this.pr.sfondo.usa(luce, { invVP: VPi }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
    for (const o of ogg) { this.pr.ogg.usa(luce, { VP, Mo: o.m, sm: this.tS, ombraVP: oVP, ombre: this.tO, ombraLato: this.ombraLato, ombraC, coloreMare: this.acqua, lampeggio: s.lampeggio ?? 1, mater: this.mater, decal: this.decal, occ: this.occ, volO: VOL.o, volD: VOL.d, barca: o.barca ? 1 : 0, bagna: Math.min(1, 0.15 + this.mare.U / 24 + (c.pioggia || 0)), passoOmbra: 0.0016 }); gl.bindVertexArray(o.mod.v); gl.drawArrays(gl.TRIANGLES, 0, o.mod.n); }
    // Mare: cuneo di vertici orientato verso lo sguardo
    const yaw = Math.atan2(av[2], av[0]), giu = Math.min(1.45, Math.abs(Math.asin(av[1])) + fy / 2), mezzo = Math.min(Math.PI, Math.atan(Math.tan(fy / 2) * asp) / Math.max(0.12, Math.cos(giu)) + 0.12), h = Math.max(0.6, cam[1]), dietro = mezzo > 2.6 ? 0 : 14 + this.mare.Hs * 1.5;
    this.pr.mare.usa(luce, { Dt: this.onde[0], St: this.onde[1], Jt: this.onde[2], VP, lati: this.lati, ...sc, cam, cuneo: [yaw, mezzo > 2.6 ? Math.PI : mezzo, Math.min(6, 0.4 + h * 0.12) + (dietro ? 2.5 : 0), 0], apice: [-Math.cos(yaw) * dietro, -Math.sin(yaw) * dietro], griglia: this.q.griglia, Ncas: this.q.N,
      S0: mA.t[mA.i], S1: mB.t[mB.i], trama: this.trama, ombre: this.tO, sm: this.tS, ombraVP: oVP, mapA, mapB, acqua: this.acqua, verde: this.verde, vento, forza: this.forza, mssExtra: this.mssExtra, copertura: this.W, HsU: this.mare.Hs, ombraLato: this.ombraLato, ombraC, tempo: s.t % 1000, visNebbia: s.debug || 0, barcaQui: princ ? 1 : 0, barcaInv: princ ? inversaRigida(princ.m) : null, origT: [mod(cam[0], 1e4), mod(cam[2], 1e4), 0, 0] });
    gl.bindVertexArray(this.vMare); gl.drawElements(gl.TRIANGLES, this.nMare, gl.UNSIGNED_INT, 0);
    // Trasparenze
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const altPx = asp, T = Pm[5];
    const quanta = Math.min(1, Math.max(0, (this.mare.U - 9) / 14));
    if (quanta > 0) { const R = 110; gl.bindVertexArray(this.vuoto); this.pr.spuma.usa(luce, { Dt: this.onde[0], S0: mA.t[mA.i], trama: this.trama, VP, lati: this.lati, ...sc, cam, mapA, vento, giro: [mod(cam[0] / (2 * R), 1), mod(cam[2] / (2 * R), 1)], tempo: s.t % 600, raggio: R, quanta, altPx }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.q.spuma); }
    if (s.nGocce) { const n = Math.min(s.nGocce, this.maxG); for (let i = 0; i < n; i++) { this.dG.set(s.gocce.subarray(i * 12, i * 12 + 12), i * 12); this.dG[i * 12] -= cam[0]; this.dG[i * 12 + 1] -= cam[1]; this.dG[i * 12 + 2] -= cam[2]; } gl.bindBuffer(gl.ARRAY_BUFFER, this.bG); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.dG, 0, n * 12); this.pr.gocce.usa(luce, { VP, altPx, trama: this.trama }); gl.bindVertexArray(this.vG); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    if (this.lampo > 0 && this.bolt?.rami) this.disegnaFulmine(this.bolt, cam, VP, Pm, altPx);
    if (c.pioggia > 0) { gl.bindVertexArray(this.vuoto); const v = [vento[0] * 0.8, -8.5, vento[1] * 0.8]; this.pr.pioggia.usa(luce, { VP, cam: [mod(cam[0], 2600), cam[1], mod(cam[2], 2600)], vel: v, tempo: s.t % 300 }); gl.drawArrays(gl.LINES, 0, 2 * Math.round(c.pioggia * (this.nomeQ === 'bassa' ? 1500 : 5000))); }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    if (this.q.msaa) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fMs); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.hdr.f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }
    let src = this.hdr; this.blo.forEach((b, i) => { this.pieno(b.f, b.w, b.h, this.pr.giu, { A: src.t, px: [1 / src.w, 1 / src.h], primo: i ? 0 : 1 }); src = b; });
    this.pieno(this.fE[1 - this.iE], 1, 1, this.pr.espo, { A: this.blo[5].t, E: this.tE[this.iE], dt: s.subito ? 50 : s.dt, ev: this.ev }); this.iE = 1 - this.iE;
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); for (let i = 5; i > 0; i--) { const a = this.blo[i], b = this.blo[i - 1]; this.pieno(b.f, b.w, b.h, this.pr.su, { A: a.t, px: [1 / a.w, 1 / a.h] }); } gl.disable(gl.BLEND);
    this.pieno(null, this.w, this.h, this.pr.finale, { A: this.hdr.t, Bl: this.blo[0].t, E: this.tE[this.iE], tempo: s.t % 1000, gocce: s.bagnato || 0, forzaB: 0.075, asp });
    this.VP = VP;
  }
  disegnaFulmine(f, cam, VP, Pm, altPx) {
    const gl = this.gl, d = f.rami, n = d.length / 8, x = new Float32Array(d.length), e = this.eta; for (let i = 0; i < d.length; i += 4) { x[i] = d[i] - cam[0]; x[i + 1] = d[i + 1] - cam[1]; x[i + 2] = d[i + 2] - cam[2]; x[i + 3] = d[i + 3]; }
    const vis = this.cielo.visib, velo = Math.exp(-1.6 * f.dist / vis);
    // alone: il canale principale ridotto a 24 tratti sullo schermo
    const tr = new Float32Array(96), P = f.asse.map(p => { const v = [p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]], q = [0, 1, 3].map(r => VP[r] * v[0] + VP[4 + r] * v[1] + VP[8 + r] * v[2] + VP[12 + r]); return q[2] > 1 ? [q[0] / q[2] * altPx, q[1] / q[2]] : null; });
    if (e >= 0 && P.every(Boolean)) { for (let i = 0; i < 24; i++) tr.set([...P[i], ...P[i + 1]], i * 4); const z = 180, prof = (Pm[10] * -z + Pm[14]) / z; gl.bindVertexArray(this.vuoto); this.pr.alone.usa({ tratti: tr, altPx, quanto: this.lampo * 0.0032 * (1 - Math.exp(-2.5 * f.dist / vis)), prof }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bF); gl.bufferSubData(gl.ARRAY_BUFFER, 0, x); gl.bindVertexArray(this.vF);
    // prima del colpo la scarica guida scende per rami; i rami si spengono dopo il primo colpo
    const guida = e < 0 ? f.cima * (-e / GUIDA) - cam[1] : -1e6; gl.blendEquation(gl.MAX);
    this.pr.fulmine.usa({ VP, altPx, px: Math.max(1 / this.h, 0.0011), lampo: this.lampo, velo, rami: e < 0 ? 1 : 0.95 * Math.exp(-e * 16), fronte: guida }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.blendEquation(gl.FUNC_ADD);
  }
  // Fulmine: canale frattale per spostamento del punto medio, con rami verso il basso, e più
  // colpi di ritorno nello stesso canale. Il tuono arriva dopo d/343 s.
  fulmine(t, cam, az, dist, dentroNube = false) {
    const R = Math.random, base = this.cielo.base, cima = base * 1.12, avanti = [Math.cos(az), 0, Math.sin(az)], lato = [-Math.sin(az), 0, Math.cos(az)], suolo = [cam[0] + avanti[0] * dist, 0, cam[2] + avanti[2] * dist], incl = (R() - 0.5) * 0.7 * cima, testa = [suolo[0] + lato[0] * incl, cima, suolo[2] + lato[2] * incl], rami = [];
    const gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.2832 * R());
    const spezza = (a, b, passo, s = 0.135) => { let p = [a, b]; for (let l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); l > passo; l /= 2) { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const u = p[i - 1], v = p[i], L = Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]) * s; o.push([0, 1, 2].map(c => (u[c] + v[c]) / 2 + gauss() * L * (c === 1 ? 0.55 : 1)), v); } p = o; } return p; };
    const velo = y => Math.min(1, Math.max(0, (cima - y) / (cima - base * 0.8))) ** 1.5;
    const metti = (p, b0, b1, segno) => { const n = p.length - 1; for (let i = 0; i < n && rami.length < MAXF * 8; i++) { const f = k => segno * (b0 + (b1 - b0) * k / n) * velo(p[k][1]); rami.push(...p[i], f(i), ...p[i + 1], f(i + 1)); } };
    const ramo = (o, dir, l, b, liv) => { const a = (0.35 + R() * 0.6) * (R() < 0.5 ? -1 : 1), g = (R() - 0.5) * 1.2, D = V.norma([dir[0] + lato[0] * a + avanti[0] * g, Math.min(-0.12, dir[1] * Math.cos(a)), dir[2] + lato[2] * a + avanti[2] * g]), fine = [0, 1, 2].map(c => o[c] + D[c] * l); if (fine[1] < 25) fine[1] = 25 + R() * 60; const p = spezza(o, fine, Math.max(9, dist * 0.004), 0.15); metti(p, b, b * 0.12, -1); if (liv < 3) { const n = Math.round(l / cima * (7 - liv * 1.5) * (0.5 + R())); for (let i = 0; i < n; i++) { const k = 1 + Math.floor(R() * (p.length - 2)); ramo(p[k], D, l * (0.2 + 0.4 * R()) * (1 - 0.5 * k / p.length), b * (0.35 + 0.3 * R()), liv + 1); } } };
    const asse = spezza(testa, suolo, Math.max(8, dist * 0.0035)), n = asse.length - 1;
    if (!dentroNube) { metti(asse, 1, 1, 1); const quanti = 7 + Math.floor(R() * 8); for (let i = 0; i < quanti; i++) { const k = Math.floor(n * (0.12 + 0.72 * R())), o = asse[k], d = V.norma([0, 1, 2].map(c => asse[Math.min(n, k + 8)][c] - o[c])); ramo(o, d, o[1] * (0.18 + 0.62 * R() * R()), 0.14 + 0.30 * R(), 1); } }
    const colpi = [{ t: 0, a: 1, cc: 0.05 }]; if (!this.calmo) { let q = 0; for (let k = Math.floor(R() * 4); k > 0; k--) { q += 0.045 + R() * 0.075; colpi.push({ t: q, a: 0.35 + R() * 0.45, cc: k === 1 && R() < 0.4 ? 0.3 : 0.03 }); } } else colpi[0].a = 0.7;
    const top = V.norma([suolo[0] - cam[0] + lato[0] * incl, base * 0.95 - cam[1], suolo[2] - cam[2] + lato[2] * incl]), f = { t: t + GUIDA, dist, cima, forza: Math.min(1.5, 4200 / dist) * (dentroNube ? 0.7 : 1), dir: avanti, nube: top, alto: dentroNube ? -1 : base / dist, rami: dentroNube ? null : new Float32Array(rami), asse: Array.from({ length: 25 }, (_, i) => asse[Math.round(i / 24 * n)]), colpi };
    this.fulmini.push(f); return GUIDA + dist / 343;
  }
}
const MAXF = 5000, GUIDA = 0.09;   // segmenti al massimo; durata della scarica guida in secondi
const TARATURA = [[4, 1.5], [10, 1.2], [15, 0.8], [19, 0.27], [26, 0.115], [32, 0.085], [38, 0.07]];
function tabella(t, x) { let i = 0; while (i < t.length - 2 && x > t[i + 1][0]) i++; const [a, b] = [t[i], t[i + 1]], f = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))); return Math.exp(Math.log(a[1]) * (1 - f) + Math.log(b[1]) * f); }
export const mod = (a, b) => a - Math.floor(a / b) * b;
function inversaRigida(m) { const r = new Float32Array(16); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[j * 4 + i] = m[i * 4 + j]; for (let i = 0; i < 3; i++) r[12 + i] = -(m[12] * m[i * 4] + m[13] * m[i * 4 + 1] + m[14] * m[i * 4 + 2]); r[15] = 1; return r; }
function inversaVista(d, s, a, fy, asp) { const t = Math.tan(fy / 2), r = new Float32Array(16); for (let i = 0; i < 3; i++) { r[i] = d[i] * t * asp; r[4 + i] = s[i] * t; r[8 + i] = 0; r[12 + i] = a[i]; } r[15] = 1; return r; }
