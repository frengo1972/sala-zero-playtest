// La città: generata a tratti da un seme, uguale per chi ha lo stesso seme. Niente DOM: si prova in Node.
// Assi: x laterale, y quota (0 = mare di nubi), s avanti lungo la corsa.
import { QUARTIERI, LUNGO, GRANDE, quale } from './quartieri.js';
export const LARGO = 15;              // metà del corridoio di volo
export const caso = seme => { let a = seme >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const velocita = s => 29 + 15 * (1 - Math.exp(-s / 4200));   // velocità di crociera, m/s
const stringi = (v, a, b) => Math.max(a, Math.min(b, v));

export class Citta {
  constructor(seme) {
    this.seme = seme >>> 0; this.r = caso(this.seme); this.d = caso(this.seme ^ 0x9e3779b9);   // d: solo decorazione
    this.campane = []; this.solidi = []; this.teloni = []; this.cavi = []; this.note = []; this.correnti = []; this.varchi = []; this.pezzi = [];
    this.s = -20; this.x = 0; this.y = 31; this.n = 0; this.fila = 0; this.lato = 0; this.ultimo = ''; this.finoLati = -40; this.grande = false; this.versione = 0;
  }
  // tieni pronta la città fino a «fin», dimentica quello che sta dietro «da»
  avanza(da, fin) {
    let nuovo = false;
    while (this.s < fin) { this.tappa(); nuovo = true; }
    while (this.finoLati < Math.min(fin, this.s) - 10) { this.lati(this.finoLati); this.finoLati += 13; nuovo = true; }
    if (nuovo) { const via = a => a.filter(o => (o.fine ?? o.s) > da); for (const k of ['campane', 'solidi', 'teloni', 'cavi', 'note', 'correnti', 'varchi', 'pezzi']) this[k] = via(this[k]); this.versione++; }
    return nuovo;
  }
  q(s = this.s) { return QUARTIERI[quale(s)]; }
  da(v) { return v[this.d() * v.length | 0]; }
  p(t, x, y, s, sx, sy, ss, c, o = {}) { this.pezzi.push({ t, x, y, s, sx, sy, ss, c, c2: o.c2 || c, m: o.m || 0, ry: o.ry || 0, rx: o.rx || 0, rz: o.rz || 0, viva: o.viva || 0, seme: this.d(), id: o.id, fine: s + ss / 2 }); }
  solido(x, y, s, sx, sy, ss) { this.solidi.push({ x, y, s, hx: sx / 2, hy: sy / 2, hs: ss / 2, fine: s + ss / 2, sfiorato: false }); }
  campana(x, y, s, o = {}) { const c = { id: this.n++, x, y, s, x0: x, y0: y, suonata: 0, ...o }; this.campane.push(c); return c; }
  nota(x, y, s, fila) { this.note.push({ x, y, s, fila, presa: false }); }

  tappa() {
    const { r } = this, v = velocita(this.s), i = quale(this.s), giro = Math.floor(this.s / (5 * LUNGO)), dur = Math.min(1, this.s / 6000) , n = this.n;
    const resta = GRANDE - this.s; if (!this.grande && resta < 75) return this.grandeCampana();
    let passo = v * (1.62 + r() * .22), s0 = this.s, x0 = this.x, y0 = this.y;
    let tipo = 'libero';
    if (n > 3) {
      const urna = ['libero', 'tetto', 'telone', 'varco'];
      if (n > 8) urna.push('bivio', 'bivio', 'cavo', 'torre');
      if (i >= 1) urna.push('corrente', 'cavo', 'torre');
      if (i >= 2) urna.push('mobile', 'mobile', 'varco');
      if (i >= 3) urna.push('mobile', 'bivio', 'torre');
      do tipo = urna[r() * urna.length | 0]; while (tipo === this.ultimo);
    } else if (n === 2) tipo = 'corrente';
    if (!this.grande && resta < 260 && (tipo === 'cavo' || tipo === 'bivio' || tipo === 'varco')) tipo = 'libero';
    this.ultimo = tipo;
    if (tipo === 'corrente') passo *= n === 2 ? 1.2 : 1.34;
    let s = s0 + passo; const salto = n < 4 ? 2.5 : 5 + 5 * dur, x = stringi(x0 + (r() * 2 - 1) * salto, -8.5, 8.5);     // traiettoria di un lancio perfetto dalla campana precedente: note, varchi e cavi stanno lì sopra
    const fila = ++this.fila, sm = s0 + passo * .55, vl = v * 1.24, vy0 = vl * .64, vs0 = vl * .77, sr = s0 + 9, yr = y0 - 10.7, volo = sv => { const t = Math.max(0, (sv - sr) / vs0); return yr + vy0 * t - 17 * t * t; }, xl = sv => x0 + (x - x0) * stringi((sv - s0) / passo, 0, 1);
    if (!this.grande && resta < 130) { s = GRANDE - 56; }
    let y = stringi((volo(Math.min(s, s0 + v * 1.9) - 15) + 9) * .6 + 30 * .4 + (r() * 2 - 1) * 3, 24, 38); this.s = s; this.x = x; this.y = y;
    const arco = (k = 7, fa = .30, fb = .76) => { for (let j = 0; j < k; j++) { const sv = s0 + passo * (fa + (fb - fa) * j / (k - 1)); this.nota(xl(sv), volo(sv), sv, fila); } };
    const yn = Math.min(y0, y) - 9;
    if (tipo === 'bivio') {
      const l = r() < .5 ? -1 : 1, su = this.campana(l * 8.5, y + 6, s, { via: 'alta' }), giu = this.campana(-l * 8, y - 7, s + 2, { via: 'bassa' });
      this.appendi(su, i, true); this.appendi(giu, i, true); this.x = 0;
      this.torre(0, 21 + y * .1, s - 4, 4.6, 12, i);
      // la via bassa passa sotto un ponte ed è ricca di note
      this.ponte(-l * 8, y - 15.5, sm + 5, i);
      for (let j = 0; j < 12; j++) this.nota(-l * (2 + 6 * Math.min(1, j / 5)), yn - 1 - 5.5 * Math.sin(j / 11 * Math.PI), s0 + passo * (.30 + .5 * j / 11), fila);
      for (let j = 0; j < 4; j++) this.nota(l * (3 + 5 * j / 3), y0 - 5 + 3 * Math.sin(j / 3 * Math.PI) + j, s0 + passo * (.42 + .3 * j / 3), -fila);
      return;
    }
    const c = this.campana(x, y, s, tipo === 'mobile' ? { mobile: { amp: 5.5, vel: .9 + r() * .5, fase: r() * 6.28 } } : {});
    if (tipo === 'mobile') c.x0 = stringi(x, -6, 6);
    if (n && n % 7 === 0 && i !== 0) c.rara = true;
    if (tipo === 'tetto') { const lung = passo * .62, t = 13 + r() * 5; this.tetto(x * .7 + x0 * .3, t, s0 + passo * .56, 9 + r() * 4, lung, i); for (let j = 0; j < 7; j++) this.nota(x * .7 + x0 * .3, t + 1.3, s0 + passo * .56 + lung * (j / 7 - .42), fila); }
    else if (tipo === 'telone') { const tx = (x + x0) / 2 + (r() - .5) * 6; this.telone(tx, 9 + r() * 4, sm, 8, 9, i); arco(); }
    else if (tipo === 'varco') { this.varco(xl(sm + 2), volo(sm + 2), sm + 2, i); arco(); }
    else if (tipo === 'torre') { const l = xl(sm + 3) > 0 ? -1 : 1, tx = xl(sm + 3) + l * (5 + r() * 2); this.torre(tx, 30 + r() * 10, sm + 3, 5, 5, i); arco(8); }
    else if (tipo === 'cavo') { const sa = s0 + passo * .48, a = { x: xl(sa), y: stringi(volo(sa) - 7, 14, 26), s: sa }, b = { x: x * .8, y: 0, s: s + passo * .2 }; b.y = a.y - 4; c.s = this.s = s = s + passo * .62; c.y = c.y0 = this.y = y = b.y + 16; this.cavo(a, b, i); for (let j = 0; j < 8; j++) { const t = (j + .5) / 8; this.nota(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 2 * 4 * t * (1 - t) + 1.5, a.s + (b.s - a.s) * t, fila); } }
    else if (tipo === 'corrente') { const cx = (x + x0) / 2; this.correnti.push({ x: cx, s: s0 + passo * .6, r: 7, alto: 30, fine: s }); for (let j = 0; j < 9; j++) { const t = j / 8; this.nota(cx + Math.sin(t * 9) * 2.4, yn - 5 + 9 * t, s0 + passo * (.5 + .22 * t), fila); } }
    else arco();
    this.appendi(c, i, false);
    // tetti bassi nel corridoio: sotto i primi quartieri quasi continui, poi sempre più radi
    let k = s0 + 8; const pieno = Math.max(.12, .78 - .15 * i - .1 * giro);
    if (tipo !== 'tetto' && tipo !== 'telone') while (k < s - 14) { const ls = 11 + r() * 9; if (r() < pieno) this.tetto(stringi((r() * 2 - 1) * 9, -9, 9), 3.5 + r() * 4.5, k + ls / 2, 9 + r() * 6, ls, i); k += ls + 3 + r() * 6; }
  }

  // --- pezzi giocabili ---
  // di che cosa è fatto il sostegno di una campana
  appendi(c, i, stretto) {
    const q = QUARTIERI[i], { x, y, s } = c, ac = this.da(q.accenti), w = stretto ? 5 : 16.5, cx = stretto ? x : 0;
    this.p('campana', x, y - .2, s, 2.5, 2.7, 2.5, '#d9c9a8', { m: 10, id: c.id });
    if (c.mobile || i === 2) {                                   // gru
      const l = x > 0 ? 1 : -1, X = l * 19; this.p('cubo', X, y / 2 - 6, s, 2.6, y + 16, 2.6, q.tetti[2], { m: 6 }); this.p('cubo', X - l * 13, y + 5, s, 44, 1.6, 1.6, q.tetti[2], { m: 6 }); this.p('cubo', X + l * 7, y + 4, s, 4, 3.4, 3.4, ac); this.p('cubo', X, y + 7.5, s, 3, 3.4, 3, q.muri[4 % q.muri.length], { m: 1 });
      this.p('cil', x, y + 3.2, s, .12, 4, .12, '#4a3a4a', { id: c.id });
    } else if (i === 1) {                                        // stelo e fiore gigante
      const l = x > 0 ? 1 : -1; this.p('arcoTubo', x + l * 6, y - 1, s, 6, 6, 1.1, q.verde, { ry: 0 }); this.p('cil', x + l * 12, (y - 3) / 2 - 4, s, .75, y + 5, .75, q.verde);
      for (let k = 0; k < 6; k++) this.p('petalo', x + l * 6, y + 5.4, s, 2.2, 1, 4.2, ac, { ry: k / 6 * 6.283, viva: 1, m: 9 });
      for (let k = 0; k < 3; k++) this.p('petalo', x + l * 12, 8 + k * 7, s, 1.8, 1, 5, q.verde, { ry: k * 2.2, rx: -.35, viva: 1, m: 9 });
    } else if (i === 3) {                                        // pallone luminoso
      this.p('sfera', x, y + 7.5, s, 7, 8, 7, ac, { m: 4 }); this.p('cil', x, y + 2.6, s, .1, 3.6, .1, '#cfd8ff'); this.p('cubo', x, y + 3.4, s, 1.6, .5, 1.6, '#d8b070');
    } else if (i === 4) {                                        // schegge sospese
      this.p('cristallo', x, y + 7, s, 3.6, 9, 3.6, this.da(q.muri), { m: 8, ry: this.d() * 3 }); for (let k = 0; k < 4; k++) { const a = this.d() * 6.28; this.p('cristallo', x + Math.cos(a) * 6, y + 5 + this.d() * 6, s + Math.sin(a) * 5, 1.2, 3 + this.d() * 2, 1.2, this.da(q.tetti), { m: 8, rz: this.d() - .5 }); }
      this.p('cil', x, y + 2, s, .08, 2.5, .08, '#e0fff6');
    } else {                                                     // campanile a portale
      const c1 = this.da(q.muri); for (const l of [-1, 1]) { this.p('cubo', cx + l * w, y / 2 - 5, s, stretto ? 1.8 : 5, y + 16, stretto ? 1.8 : 5, c1, { m: stretto ? 5 : 1, c2: this.da(q.accenti) }); if (!stretto) { this.p('cubo', cx + l * w, y + 3.4, s, 6, .8, 6, '#fff3dc'); this.p('cono4', cx + l * w, y + 6.3, s, 5.6, 5, 5.6, this.da(q.tetti), { m: 2 }); } else this.solido(cx + l * w, y / 2 - 5, s, 1.8, y + 16, 1.8); }
      this.p('arco', cx, y + 1.6, s, w * 2, 5, 1.8, c1, { m: 5 }); this.p('cubo', cx, y + 4.4, s, w * 2 + 1.5, .7, 2.6, '#fff3dc');
      if (!stretto) for (let k = 0; k < 9; k++) this.p('bandiera', cx + (k - 4) * 3.2, y + 3.4 - Math.abs(k - 4) * -.1, s - 1.4, 1.5, 1.9, 1, this.da(q.accenti), { viva: 1 });
    }
    if (stretto && i === 2) this.solido(x > 0 ? 19 : -19, y / 2, s, 2.6, y, 2.6);
  }
  tetto(x, alto, s, sx, ss, i) {
    const q = QUARTIERI[i], c = this.da(q.muri), h = alto + 14; this.solido(x, alto - h / 2, s, sx, h, ss);
    if (i === 4) { this.p('cristallo', x, alto - 9, s, sx * .8, 15, ss * .75, c, { m: 8 }); this.p('cubo', x, alto - .6, s, sx, 1.2, ss, '#a9c4d4', { m: 5 }); return; }
    this.p('cubo', x, alto - h / 2 - .4, s, sx - .8, h - .8, ss - .8, c, { m: 1, c2: this.da(q.accenti) }); this.p('cubo', x, alto - .35, s, sx, .7, ss, this.da(q.tetti), { m: 2 });
    const l = this.d() < .5 ? -1 : 1, bx = x + l * (sx / 2 - 1.3);
    if (this.d() < .7) { this.p('cubo', bx, alto + .8, s + ss * .25, 1.3, 1.6, 1.3, c, { m: 5 }); this.p('cubo', bx, alto + 1.7, s + ss * .25, 1.7, .3, 1.7, this.da(q.tetti)); }
    for (let k = 0; k < 3; k++) this.p('sfera', x - l * (sx / 2 - .9), alto + .7, s + (k - 1) * ss * .27, 1.6, 1.7, 1.6, i === 3 ? this.da(q.accenti) : q.verde, { viva: 1, m: i === 3 ? 4 : 9 });
  }
  torre(x, alto, s, sx, ss, i) {
    const q = QUARTIERI[i], c = this.da(q.muri); this.solido(x, alto / 2 - 5, s, sx, alto + 10, ss);
    if (i === 4) { this.p('cristallo', x, alto / 2, s, sx * 1.25, alto + 14, ss * 1.25, c, { m: 8 }); return; }
    this.p('cubo', x, alto / 2 - 5, s, sx, alto + 10, ss, c, { m: i === 2 ? 6 : 1, c2: this.da(q.accenti) }); this.p('cubo', x, alto + .3, s, sx + 1, .7, ss + 1, '#fff3dc');
    if (i === 3) this.p('sfera', x, alto + 2.4, s, 3.6, 3.6, 3.6, this.da(q.accenti), { m: 4 }); else this.p(i === 1 ? 'cupola' : 'cono4', x, alto + (i === 1 ? .6 : 2.6), s, sx * 1.05, i === 1 ? sx : 4, ss * 1.05, this.da(q.tetti), { m: i === 1 ? 7 : 2 });
  }
  telone(x, y, s, sx, ss, i) {
    const q = QUARTIERI[i]; this.teloni.push({ x, y, s, hx: sx / 2 + .6, hs: ss / 2 + .6, giu: 0, fine: s + ss });
    this.p('telone', x, y, s, sx, 1, ss, this.da(q.accenti), { c2: '#fff6e6', m: 3 }); for (const a of [-1, 1]) for (const b of [-1, 1]) this.p('cil', x + a * sx / 2, y / 2 - 5, s + b * ss / 2, .22, y + 10, .22, q.muri[0]);
  }
  varco(x, y, s, i) {   // parete con un'apertura larga 11 e alta 11
    const q = QUARTIERI[i], c = this.da(q.muri), a = 5.8, b = 8.6, est = 17, sp = 2.4; this.varchi.push({ x, y, s });
    for (const l of [-1, 1]) { const da = x + l * a, fin = l * est, sx = Math.abs(fin - da); if (sx > .5) { this.solido((da + fin) / 2, y / 2 - 3, s, sx, y + b * 2 + 6, sp); this.p('cubo', (da + fin) / 2, y / 2 - 3, s, sx, y + b * 2 + 6, sp, c, { m: i === 4 ? 8 : 5 }); } }
    this.solido(x, y + b + 1.6, s, a * 2, 3, sp); this.p('arco', x, y + b - 1.4, s, a * 2, 7, sp, c, { m: i === 4 ? 8 : 5 }); this.p('cubo', 0, y + b + 3.4, s, est * 2, .8, sp + 1, this.da(q.tetti), { m: 2 });
    this.solido(x, y - b - 12, s, a * 2, 20, sp); this.p('cubo', x, y - b - 12, s, a * 2, 20, sp, c, { m: 5 });
    for (const l of [-1, 1]) this.p('sfera', x + l * (a + .1), y + 1, s - 1.6, 1.2, 1.5, 1.2, this.da(q.accenti), { m: 4, viva: 1 });
  }
  ponte(x, y, s, i) { const q = QUARTIERI[i], c = this.da(q.muri), Y = y + 11; this.solido(x, Y, s, 13, 2.2, 4); this.p('cubo', x, Y, s, 13, 2.2, 4, c, { m: 5 }); this.p('arco', x, Y - 2.4, s, 12.5, 4, 3.2, c, { m: 5 }); this.p('cubo', x, Y + 1.7, s, 13.4, 1, .4, this.da(q.tetti)); for (let k = 0; k < 4; k++) this.p('sfera', x - 4.5 + k * 3, Y - 2.2, s - 2, .9, 1.1, .9, this.da(q.accenti), { m: 4, viva: 1 }); }
  cavo(a, b, i) { const q = QUARTIERI[i]; this.cavi.push({ a, b, giu: 2, s: a.s, fine: b.s + 5 });
    const pt = k => [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - 8 * k * (1 - k), a.s + (b.s - a.s) * k];
    for (let k = 0; k < 9; k++) { const A = pt(k / 9), B = pt((k + 1) / 9), dy = B[1] - A[1], ds = B[2] - A[2]; this.p('cil', (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2, .22, Math.hypot(dy, ds) + .1, .22, '#fff6e0', { rx: Math.atan2(-ds, dy), m: 4 }); }
 for (const e of [a, b]) { this.p('cil', e.x, e.y / 2 - 5, e.s, .35, e.y + 10, .35, q.tetti[0]); this.p('sfera', e.x, e.y + .2, e.s, .9, .9, .9, this.da(q.accenti), { m: 4 }); } }
  grandeCampana() {
    const s = GRANDE, c = this.campana(0, 40, s, { grande: true }); this.grande = true; const q = QUARTIERI[4];
    this.p('campana', 0, 42, s, 13, 14, 13, '#e8d5a8', { m: 10, id: c.id });
    for (const l of [-1, 1]) { this.p('cubo', l * 24, 22, s, 9, 74, 9, '#e6f7f4', { m: 1, c2: '#8a6cf5' }); this.p('cono', l * 24, 66, s, 10, 16, 10, '#5fd0c0', { m: 2 }); for (let k = 0; k < 6; k++) this.p('cristallo', l * (30 + 6 * this.d()), 14 + 10 * k, s + 8 * (this.d() - .5), 2.5, 8, 2.5, this.da(q.muri), { m: 8, rz: (this.d() - .5) }); }
    this.p('arco', 0, 58, s, 46, 14, 6, '#e6f7f4', { m: 5 }); this.p('cubo', 0, 66, s, 52, 2, 8, '#fff6e0');
    this.s = s; this.x = 0; this.y = 34; this.tetto(0, 9, s + 24, 14, 30, 4);
  }

  // --- ai lati e in lontananza: solo da guardare ---
  lati(s) {
    const i = quale(s), q = QUARTIERI[i], d = this.d;
    for (const l of [-1, 1]) {
      const h = 12 + d() * d() * 42, w = 9 + d() * 7, x = l * (18.5 + w / 2 + d() * 4), pr = 9 + d() * 4, c = this.da(q.muri);
      this.edificio(x, h, s + d() * 3, w, pr, c, i, l);
      if (d() < .75) { const h2 = 22 + d() * 46, w2 = 12 + d() * 12; this.edificio(l * (46 + d() * 26), h2, s + d() * 8, w2, 12 + d() * 6, this.da(q.muri), i, l); }
      if (d() < .16) this.isola(l * (95 + d() * 130), 24 + d() * 60, s + 40, 16 + d() * 26, i);
      if (i === 0 && d() < .45) { const y = 13 + d() * 14; for (let k = 0; k < 6; k++) this.p('bandiera', l * (17.5 - k * 1.5), y - Math.sin((k + .5) / 6 * 3.14) * 1.1, s, 1.1, 1.5, 1, this.da(d() < .5 ? q.muri : q.accenti), { viva: 1 }); }
      if (i === 3) for (let k = 0; k < 4; k++) this.p('sfera', l * (15 + d() * 34), 9 + d() * 46, s + d() * 13, 1.1 + d(), 1.5 + d(), 1.1 + d(), this.da(q.accenti), { m: 4, viva: d() < .5 ? 1 : 0 });
      if (i === 4 && d() < .8) this.p('cristallo', l * (17 + d() * 30), d() * 45, s + d() * 13, 1.5 + d() * 3, 5 + d() * 12, 1.5 + d() * 3, this.da(q.tetti), { m: 8, rz: (d() - .5) * .9, ry: d() * 3 });
    }
  }
  edificio(x, h, s, w, pr, c, i, l) {
    const q = QUARTIERI[i], d = this.d, tetto = this.da(q.tetti), H = h + 12;
    if (i === 4) { this.p('cristallo', x, h * .45, s, w * .9, h * 1.3 + 14, pr * .9, c, { m: 8, ry: d() * 1.5, rz: (d() - .5) * .25 }); return; }
    if (i === 1 && d() < .5) {   // serra o fiore
      if (d() < .55) { this.p('cil', x, H / 2 - 12, s, w * .45, H, w * .45, '#f4f1e4', { m: 1, c2: this.da(q.accenti) }); this.p('cupola', x, h, s, w * 1.06, w * .9, w * 1.06, '#bff0e4', { m: 7 }); this.p('sfera', x, h + w * .25, s, w * .55, w * .5, w * .55, q.verde, { m: 9, viva: 1 }); }
      else { const a = this.da(q.accenti); this.p('cil', x, H / 2 - 12, s, .8, H, .8, q.verde); for (let k = 0; k < 7; k++) this.p('petalo', x, h, s, 3.6, 1.4, 7.5, a, { ry: k / 7 * 6.283, rx: -.25, viva: 1, m: 9 }); this.p('sfera', x, h + .5, s, 3, 1.8, 3, '#ffe08a', { m: 9 }); }
      return;
    }
    this.p('cubo', x, H / 2 - 12, s, w, H, pr, c, { m: 1, c2: this.da(q.accenti) });
    const k = d();
    if (i === 0 || i === 3) {
      if (k < .5) this.p('tetto', x, h + w * .19, s, w + 1.4, w * .38, pr + 1.2, tetto, { m: 2 });
      else if (k < .72) { this.p('cubo', x, h + .3, s, w + .8, .7, pr + .8, '#fff3dc'); this.p('cil', x, h + 2.4, s, w * .3, 4, w * .3, c, { m: 5 }); this.p('cupola', x, h + 4.3, s, w * .7, w * .55, w * .7, tetto, { m: 2 }); this.p('sfera', x, h + 4.6 + w * .3, s, .7, .7, .7, '#fff3dc'); }
      else this.p('cono4', x, h + 3, s, w * 1.12, 6, pr * 1.12, tetto, { m: 2 });
    } else if (i === 2) { this.p('cubo', x, h + .4, s, w + .6, .9, pr + .6, tetto); if (k < .3) { this.p('cubo', x, h + 9, s, 1.6, 18, 1.6, q.tetti[2], { m: 6 }); this.p('cubo', x - l * 6, h + 17, s, 26, 1.3, 1.3, q.tetti[2], { m: 6 }); this.p('cubo', x + l * 5, h + 16, s, 3, 2.6, 2.6, this.da(q.accenti)); } else if (k < .6) this.p('cubo', x, h + 2.4, s, w * .5, 4, pr * .5, this.da(q.muri), { m: 1 }); }
    else { this.p('cupola', x, h, s, w, w * .5, pr, tetto, { m: 7 }); }
    if (d() < .45) this.p('telone', x - l * (w / 2 + 1.1), 6 + d() * h * .5, s, 2.6, .8, pr * .6, this.da(q.accenti), { c2: '#fff6e6', m: 3 });
    if (d() < .5) this.p('sfera', x - l * w * .5, h * (.3 + d() * .4), s + pr * .2, 2.2, 1.6, 3.4, q.verde, { m: 9, viva: 1 });
  }
  isola(x, y, s, w, i) { const q = QUARTIERI[i]; this.p('roccia', x, y, s, w, w * .8, w, i === 4 ? '#a9d8e8' : '#b98f7c', { m: 5 }); this.p('cil', x, y + .6, s, w * .47, 1.6, w * .47, i === 4 ? '#e8fffa' : q.verde, { m: 9 }); for (let k = 0; k < 4; k++) { const a = this.d() * 6.28, R = w * .25, h = 6 + this.d() * 12, X = x + Math.cos(a) * R, S = s + Math.sin(a) * R; this.p('cubo', X, y + h / 2, S, 5, h, 5, this.da(q.muri), { m: 1 }); this.p('cono4', X, y + h + 2.2, S, 5.8, 4.4, 5.8, this.da(q.tetti), { m: 2 }); } }
}
