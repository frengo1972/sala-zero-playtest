// Il volo: fune a pendolo, lancio, planata, tetti, cavi, teloni, Quiete, poteri. Passo fisso, niente DOM.
// L'unico comando è { premi, sterzo }: premere aggancia (o plana), lasciare lancia.
import { LARGO, velocita } from './citta.js';
import { GRANDE, LUNGO } from './quartieri.js';
export const PASSO = 1 / 120, G = 34;
export const FINESTRA = [22, 56];     // gradi sopra l'orizzonte del lancio perfetto
export const DISTACCO = 130;          // massimo distacco dalla Quiete, m
const st = (v, a, b) => Math.max(a, Math.min(b, v)), RAG = .7;

export class Volo {
  constructor(citta, { guida = false } = {}) {
    Object.assign(this, { citta, guida, x: 0, y: 28, s: -13, vx: 0, vy: 8, vs: 29, t: 0, stato: 'aria', fune: null, ultima: null, premuto: false, pronto: false, plana: false, st: 0,
      quiete: -90, slancio: 0, calma: 0, finito: null, eventi: [], note: 0, punti: 0, perfetti: 0, serie: 0, serieMax: 0, campane: 0, cadute: 0, vola: 0, scia: 0, soffi: 0, vmax: 0, oro: false, file: new Map(), eco: 0, rilancio: 9, attesa: 0, quartiere: 0, salvo: 0, sfiorati: 0, planato: 0, tetti: 0, vinto: false });
    this.poteri = {};
  }
  di(tipo, o = {}) { this.eventi.push({ tipo, t: this.t, x: this.x, y: this.y, s: this.s, ...o }); }
  ha(p) { return this.poteri[p] || 0; }
  prendi(p) { this.poteri[p] = this.ha(p) + 1; if (p === 'soffio') this.soffi += 2; }
  get v() { return Math.hypot(this.vx, this.vy, this.vs); }
  get distacco() { return this.s - this.quiete; }
  get molt() { return 1 + this.slancio; }
  get finestra() { const k = 3.5 * this.ha('filo') + (this.guida && this.campane < 4 ? 5 : 0); return [FINESTRA[0] - k, FINESTRA[1] + k]; }
  posCampana(c) { return c.mobile ? c.x0 + c.mobile.amp * Math.sin(this.t * c.mobile.vel + c.mobile.fase) : c.x0; }

  // la campana che verrebbe agganciata premendo adesso
  mira() {
    if (this.fune) return this.fune.c;
    const R = 35 + (this.eco > 0 ? 9 + 4 * this.ha('eco') : 0); let m = null, best = 1e9;
    for (const c of this.citta.campane) {
      const ds = c.s - this.s, dy = c.y - this.y, X = this.posCampana(c); if (c === this.ultima || c.suonata || ds < 1 || ds > R || dy < -12 || (dy < 2 && ds < 5)) continue;
      const dx = X - this.x, l = Math.hypot(dx, dy, ds); if (l > R) continue;
      const voto = Math.abs(dx - this.st * 9) + Math.abs(ds - 14) * .35 + Math.abs(dy - 15) * .3; if (voto < best) { best = voto; m = c; }
    }
    return m;
  }
  aggancia(c) {
    c.x = this.posCampana(c); const L = Math.hypot(this.x - c.x, this.y - c.y, this.s - c.s);
    this.fune = { c, L, t: 0, min: st(Math.min(c.y - this.y + 4.5, c.y - 5), 11, 15.5), fondo: false }; this.stato = 'fune'; this.ultima = c; c.suonata = this.t || .001; this.campane++; this.calma = 0; this.plana = false; this.eco = 0;
    this.quiete -= 1; if (this.ha('contrattempo') && this.rilancio < 1.05) { this.spingi(4 + 2 * this.ha('contrattempo')); this.di('contrattempo'); }
    const grande = this.ha('rintocco') && this.campane % (6 - this.ha('rintocco')) === 0; if (grande || c.rara) this.quiete -= c.rara ? 30 : 18;
    this.di('campana', { c, grande: grande || !!c.rara || !!c.grande, rara: !!c.rara });
    if (c.rara) { this.note += 15; this.piuSlancio(1); }
    if (c.grande) { this.vinto = true; this.di('grande', { c }); this.quiete = Math.min(this.quiete, this.s - DISTACCO); }
  }
  spingi(k) { const v = this.v || 1, f = (v + k) / v; this.vx *= f; this.vy *= f; this.vs *= f; }
  piuSlancio(n) { const p = this.slancio; this.slancio = st(this.slancio + n, 0, 7); this.calma = 0; if (this.slancio > p) this.di('slancio', { n: this.slancio }); else if (this.slancio < p) this.di('calo', { n: this.slancio }); }
  lascia(auto) {
    const o = this.vs > 0 ? Math.atan2(this.vy, Math.hypot(this.vs, this.vx)) * 57.2958 : 90, [a, b] = this.finestra, bene = !auto && this.vs > 0 && o >= a && o <= b, vT = velocita(this.s);
    const tetto = () => {   // il lancio non scavalca la prossima campana: la quota in eccesso diventa velocità in avanti
      let b = null; for (const c of this.citta.campane) if (!c.suonata && c.s > this.s + 8 && (!b || c.s < b.s)) b = c;
      const m = Math.max(10, Math.sqrt(2 * G * Math.max(2, (b ? b.y + 5 : 42) - this.y))); if (this.vy > m) { this.vs = Math.min(vT * 1.42, Math.sqrt(this.vs ** 2 + (this.vy ** 2 - m * m) * .6)); this.vy = m; } };
    this.fune = null; this.stato = 'aria'; this.vola = 0; this.rilancio = 0; this.pronto = false;
    if (bene) {
      const v = Math.min(vT * 1.5, Math.max(this.v, vT) * 1.08 + 1.5 + 2.5 * this.ha('argano')), k = v / this.v; this.vx *= k; this.vy *= k; this.vs *= k;
      this.perfetti++; this.serie++; this.serieMax = Math.max(this.serieMax, this.serie); this.piuSlancio(1); this.quiete -= 4 + 3 * this.ha('eco'); this.punti += 25 * this.molt; if (this.ha('eco')) this.eco = 2.4; this.di('perfetto', { serie: this.serie });
    } else { this.serie = 0; if (this.vy < 9) this.vy = 9; if (this.vs < vT * .72) this.vs = vT * .72; this.di('lancio', { o, presto: o < a }); }
    tetto();
  }
  // comando di questo passo
  comanda(premi, sterzo) {
    this.st = sterzo;
    if (premi && !this.premuto) this.pronto = true;
    if (!premi) { if (this.fune) this.lascia(false); this.pronto = false; this.plana = false; }
    this.premuto = premi;
    if (premi && this.pronto && !this.fune) {
      const c = this.stato !== 'nube' && this.mira();
      if (c) { this.aggancia(c); this.pronto = false; }
      else if (this.stato === 'tetto' || this.stato === 'cavo') { this.vy = this.stato === 'cavo' ? 15 : 14; this.stato = 'aria'; this.vola = 0; this.salvo = .25; this.di('salto'); }
      else if (this.stato === 'aria') { if (!this.plana) this.di('plana'); this.plana = true; }
    }
  }
  passo(premi, sterzo) {
    if (this.finito) return; const h = PASSO, C = this.citta, vT = velocita(this.s); this.t += h; this.rilancio += h; this.eco -= h; this.salvo -= h;
    if (this.guida && this.fune && this.campane < 3 && !this.oro && this.angolo < this.finestra[0]) premi = true; // le prime due campane perdonano chi lascia presto
    this.comanda(premi, st(sterzo, -1, 1));
    if (this.fune) this.pendolo(h, vT); else if (this.stato === 'tetto') this.corre(h, vT); else if (this.stato === 'cavo') this.scivola(h, vT); else this.aria(h, vT);
    this.oro = false; if (this.fune && this.vs > 0) { const o = Math.atan2(this.vy, Math.hypot(this.vs, this.vx)) * 57.2958, [a, b] = this.finestra; this.oro = o >= a && o <= b; this.angolo = o; } else this.angolo = -90;
    const m = LARGO; if (Math.abs(this.x) > m) { this.x = Math.sign(this.x) * m; if (this.vx * this.x > 0) this.vx *= -.2; }
    if (this.stato !== 'tetto' && this.stato !== 'cavo') this.urti(h);
    if (this.y < 2.2 && this.vy < 0) this.nuvole(vT);
    this.raccoglie(); this.vmax = Math.max(this.vmax, this.v); this.vola += h;
    // slancio che si raffredda
    this.calma += h; if (this.calma > 7 && this.slancio) { this.piuSlancio(-1); this.calma = 4; }
    // la Quiete avanza
    const ferma = this.t < 5 || (this.guida && (this.campane < 6 || this.s < 350)) || (this.slancio >= 7 && this.ha('cometa')); if (!ferma) this.quiete += h * vT * (.95 + .19 * Math.min(1.6, this.s / GRANDE) - .015 * this.slancio);
    this.quiete = Math.max(this.quiete, this.s - DISTACCO); if (this.quiete > this.s - 1.5) { this.finito = 'quiete'; this.di('fine'); }
    if (!this.vinto && this.s > GRANDE - 9) { const c = this.citta.campane.find(c => c.grande); if (c && !c.suonata) { this.fune = null; this.aggancia(c); this.fune = null; this.stato = 'aria'; this.vy = 20; this.pronto = false; } }
    const q = Math.floor(this.s / LUNGO); if (q > this.quartiere) { this.quartiere = q; this.di('quartiere', { q }); }
  }
  pendolo(h, vT) {
    const f = this.fune, c = f.c; f.t += h; c.x = this.posCampana(c);
    // Prima lasca (si scende sotto la campana), poi tesa: da lì è un pendolo vero.
    this.vx += this.st * 30 * h; const giu = c.y - this.y; this.vy -= G * h;
    if (!f.teso) { if (giu > f.min - 3.5) this.vy += (-this.vy * 7 + Math.max(0, giu - f.min) * 26) * h; const X = (c.x - this.x) * 1.2; this.vx += (X - this.vx) * 2 * h; }
    else if (f.L > f.min - 2.5) f.L -= (3 + 3 * this.ha('argano')) * h;                 // la fune si accorcia: più velocità
    this.x += this.vx * h; this.y += this.vy * h; this.s += this.vs * h;
    let dx = this.x - c.x, dy = this.y - c.y, ds = this.s - c.s, l = Math.hypot(dx, dy, ds) || 1;
    if (!f.teso) { f.L = Math.max(f.min, l); if (l <= f.min || ds > 0) { f.L = Math.max(l, 9); f.teso = true; } }
    if (l > f.L) {
      dx /= l; dy /= l; ds /= l; this.x = c.x + dx * f.L; this.y = c.y + dy * f.L; this.s = c.s + ds * f.L;
      const prima = this.v, r = this.vx * dx + this.vy * dy + this.vs * ds; if (r > 0) { this.vx -= r * dx; this.vy -= r * dy; this.vs -= r * ds; const k = Math.min(1.25, prima * (r > 4 ? .95 : 1) / (this.v || 1)); this.vx *= k; this.vy *= k; this.vs *= k; }
    }
    if (this.v < vT * 1.18 && this.vs > 0) this.spingi(13 * h);
    if (ds > 0) f.fondo = true;
    const su = Math.atan2(ds > -.3 ? this.s - c.s : -1, c.y - this.y) * 57.2958;
    if (su > 78 || f.t > 2.6 || (f.fondo && this.vs < 3)) { this.lascia(true); this.di('molla'); }
  }
  aria(h, vT) {
    const vela = this.ha('vela'); let g = G;
    if (this.vy < 0) g *= 1.0; else if (this.vola < .5) g *= .92;
    this.vy = Math.max(this.vy - g * h, -40);
    if (this.plana) { const lim = -5.5 + 1.8 * vela; if (this.vy < lim) this.vy += (lim - this.vy) * Math.min(1, 7 * h); this.planato += h; const w = vT * (.86 + .07 * vela); this.vs += (w - this.vs) * .5 * h; }
    if (this.vs > vT * 1.12) this.vs -= (this.vs - vT * 1.12) * .35 * h; if (this.vs < vT * .85) this.vs += 9 * h;
    // sterzo, e un aiuto leggero verso la prossima campana quando il dito è alzato
    if (Math.abs(this.st) > .08) this.vx += (this.st * 17 - this.vx) * 3.4 * h;
    else { let b = null; for (const c of this.citta.campane) if (!c.suonata && c.s > this.s + 6 && (!b || c.s < b.s) && c.s < this.s + 75) b = c; const p = this.citta.varchi.find(o => o.s > this.s && (!b || o.s < b.s)); if (p) b = p; const w = b ? st(((p ? p.x : this.posCampana(b)) - this.x) / Math.max(.6, (b.s - this.s) / Math.max(15, this.vs)) * .62, -9, 9) : 0; this.vx += (w - this.vx) * 1.8 * h; }
    for (const c of this.citta.correnti) if (Math.hypot(this.x - c.x, this.s - c.s) < c.r + 1 && this.y < c.alto) { if (!c.usata) { c.usata = true; this.di('corrente'); this.piuSlancio(this.plana ? 1 : 0); } this.vy += (15 - this.vy) * 5 * h; }
    this.x += this.vx * h; this.y += this.vy * h; this.s += this.vs * h;
    if (this.vy < 0 || this.stato === 'aria') for (const c of this.citta.cavi) if (this.salvo <= 0 && !c.usato && this.s > c.a.s && this.s < c.b.s - 2) { const k = (this.s - c.a.s) / (c.b.s - c.a.s), X = c.a.x + (c.b.x - c.a.x) * k, Y = this.quotaCavo(c, k); if (Math.abs(this.x - X) < 3.6 && this.y > Y - 2.2 && this.y < Y + 3.6 && this.vy < 5) { this.stato = 'cavo'; this.cavo = c; c.usato = true; this.plana = false; this.pronto = false; this.piuSlancio(1); this.di('cavo'); break; } }
    for (const o of this.citta.teloni) if (this.vy < 0 && Math.abs(this.x - o.x) < o.hx + .5 && Math.abs(this.s - o.s) < o.hs + .5 && this.y < o.y + 1 && this.y > o.y - 2.5) { const m = this.ha('molla'); o.giu = 1; this.vy = 27 + 3 * m; this.vs = Math.max(this.vs, vT * (1 + .1 * m)); this.vola = 0; this.plana = false; this.salvo = .2; if (m) { this.piuSlancio(1); this.quiete -= 8 * m; } this.punti += 10 * this.molt; this.di('telone', { o }); }
  }
  quotaCavo(c, k) { return c.a.y + (c.b.y - c.a.y) * k - c.giu * 4 * k * (1 - k) + .9; }
  scivola(h, vT) {
    const c = this.cavo, w = vT * 1.22; this.vs += (w - this.vs) * 2.5 * h; this.s += this.vs * h; const k = (this.s - c.a.s) / (c.b.s - c.a.s);
    if (k >= 1) { this.stato = 'aria'; this.vola = 0; this.vy = 16; this.vx = 0; this.salvo = .2; this.di('salto'); return; }
    const X = c.a.x + (c.b.x - c.a.x) * k; this.x += (X - this.x) * Math.min(1, 14 * h); const y = this.quotaCavo(c, k); this.vy = 0; this.y += (y - this.y) * Math.min(1, 20 * h); this.punti += 6 * h * this.molt; this.calma = 0;
  }
  corre(h, vT) {
    const o = this.tettoSotto; this.vs += (vT * .9 - this.vs) * 2 * h; this.vx += (this.st * 13 - this.vx) * 8 * h; this.x += this.vx * h; this.s += this.vs * h; this.y = o.y + o.hy + RAG; this.vy = 0; this.tetti += h;
    if (Math.abs(this.x - o.x) > o.hx + .4 || this.s > o.s + o.hs - .6) { this.stato = 'aria'; this.vola = 0; this.vy = 13.5; this.salvo = .2; this.di('salto'); }
  }
  urti(h) {
    for (const o of this.citta.solidi) {
      const ds = this.s - o.s; if (Math.abs(ds) > o.hs + 3) continue; const dx = this.x - o.x, dy = this.y - o.y, px = o.hx + RAG - Math.abs(dx), py = o.hy + RAG - Math.abs(dy), ps = o.hs + RAG - Math.abs(ds);
      if (px > 0 && py > 0 && ps > 0) {
        if (dy > 0 && this.vy <= 1 && py < 1.1 + Math.max(0, -this.vy) * h * 2) { if (this.fune) { this.y = o.y + o.hy + RAG; if (this.vy < 0) this.vy = 0; } else { this.stato = 'tetto'; this.tettoSotto = o; this.y = o.y + o.hy + RAG; const forte = this.vy < -18; this.vy = 0; this.plana = false; this.di('atterra', { forte }); return; } }
        else if (px < ps && px < 1.2) { this.x = o.x + Math.sign(dx) * (o.hx + RAG); if (this.vx * dx < 0) this.vx *= -.15; this.vs *= 1 - .25 * h; if (!o.toccato) { o.toccato = true; this.di('striscia', { lato: -Math.sign(dx) }); } }
        else if (dy < 0 && py < 1.2 && this.vy > 0) { this.y = o.y - o.hy - RAG; this.vy = -2; }
        else if (ds < 0 || this.vs > 0) {                             // di fronte: su per il muro, poi scavalca
          if (this.fune) { this.fune = null; this.stato = 'aria'; } this.s = Math.min(this.s, o.s - o.hs - RAG); this.vs = 3; this.vx *= .9; const alto = o.y + o.hy - this.y; this.vy = Math.max(this.vy, alto > 14 ? 24 : 17); if (alto > 9) { this.vx += (dx >= 0 ? 1 : -1) * 26 * h * 4; }
          if (!o.urtato) { o.urtato = true; this.serie = 0; this.piuSlancio(-2); this.di('urto', { alto }); }
          if (alto < 1.6) { this.vs = 14; this.vy = 9; }
          this.plana = false;
        }
      } else if (!o.sfiorato && !o.toccato && !o.urtato && ps > 0 && this.vs > 20 && (px > -2.5 && py > 0 || py > -1.9 && px > 0 && dy < 0)) { o.sfiorato = true; this.sfiorati++; this.punti += 15 * this.molt; this.calma = 0; if (this.ha('radente')) { this.spingi(5 * this.ha('radente')); this.piuSlancio(1); this.quiete -= 4; } this.di('sfiorato', { lato: -Math.sign(dx) }); }
    }
  }
  nuvole(vT) {
    this.y = 2.2; this.vy = 33; this.vs = vT * .8; this.stato = 'aria'; this.fune = null; this.plana = false; this.vola = 0; this.serie = 0; this.cadute++;
    if (this.soffi > 0) { this.soffi--; this.vy = 38; this.di('nuvole', { salvo: true }); } else { this.quiete += this.guida ? 12 : 30; this.piuSlancio(-3); this.di('nuvole', {}); }
  }
  raccoglie() {
    const R = 2.5 + 2.4 * this.ha('calamita');
    for (const n of this.citta.note) {
      if (n.presa || Math.abs(n.s - this.s) > R + 1) continue; if (Math.hypot(n.x - this.x, n.y - this.y, n.s - this.s) > R) continue;
      n.presa = true; this.note++; this.punti += 5 * this.molt; let f = this.file.get(n.fila) || 0; this.file.set(n.fila, ++f); this.di('nota', { n, f });
      if (f >= 6 && !this.file.has('ok' + n.fila) && !this.citta.note.some(m => m.fila === n.fila && !m.presa)) { this.file.set('ok' + n.fila, 1); this.punti += 40 * this.molt; if (this.ha('accordo')) { this.quiete -= 10 * this.ha('accordo'); this.piuSlancio(1); } this.di('accordo'); }
    }
  }
  get totale() { return Math.floor(this.s) + Math.floor(this.punti); }
}

// Guidatore automatico: vola nel menu e prova le città. bravura 0..1, ritardo in secondi sulla decisione.
export class Pilota {
  constructor({ bravura = 1, distratto = 0, caso = Math.random } = {}) { Object.assign(this, { bravura, distratto, caso, indugio: 0, vista: null, premi: false, st: 0, mira: 40, attesa: 0, volta: 0 }); }
  passo(V) {
    const C = V.citta; let b = null; for (const c of C.campane) if (!c.suonata && c.s > V.s + 3 && (!b || c.s < b.s - 3)) b = c;
    let tx = b ? V.posCampana(b) : 0; for (const n of C.note) if (!n.presa && n.fila > 0 && n.s > V.s + 5 && n.s < V.s + 22) { tx = tx * .4 + n.x * .6; break; }
    for (const o of C.solidi) if (o.s > V.s && o.s - V.s < 34 && Math.abs(o.x - V.x) < o.hx + 1.6 && Math.abs(o.y - V.y) < o.hy + 2 && o.hx < 6) tx = o.x + (V.x >= o.x ? 1 : -1) * (o.hx + 4);
    const va = C.varchi.find(o => o.s > V.s && o.s < V.s + 45); if (va) tx = va.x;
    this.st = st((tx - V.x) / 5 - V.vx * .05, -1, 1); if (V.stato !== 'fune' && Math.abs(this.st) < .15) this.st = 0;
    if (V.fune) { if (this.volta !== V.fune) { this.volta = V.fune; this.mira = 40 + (this.caso() * 2 - 1) * (1 - this.bravura) * 42; } if (V.vs > 0 && V.s > V.fune.c.s && V.angolo >= this.mira) this.premi = false; else this.premi = true; this.attesa = .08; return this; }
    this.attesa -= PASSO; const c = V.mira();
    if (this.premi) { if (!V.plana && !V.pronto) this.premi = false; else if (V.y > 24) { this.premi = false; this.attesa = .15; } return this; }
    // una persona a volte aggancia in ritardo
    if (c !== this.vista) { this.vista = c; if (c && this.caso() < this.distratto) this.indugio = .25 + this.caso() * .55; } if (this.indugio > 0) { this.indugio -= PASSO; return this; }
    if (this.attesa <= 0) { if (c && (V.vy < 4 || c.s - V.s < 17) && c.s - V.s < 30) this.premi = true; else if (V.y < 17 && V.vy < -5 && V.stato === 'aria') this.premi = true; }
    return this;
  }
}
