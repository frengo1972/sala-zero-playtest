// Regole e fisica di Fuochino: flipper a passo fisso, senza pagina né grafica. Gira anche in Node (verifiche/fuochino.mjs).
// Tavolo: x da -4.9 a 4.9, y da 0 (mortaio) a 16.5 (cima della cupola).
export const PASSO = 1 / 480, R = .28, MICCIA = 45, COLORI = ['rosso', 'oro', 'verde', 'blu'];
export function caso(s) { s |= 0; const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return f; }

export const BANCHI = {
  tamburo: { nome: 'Tamburo', c: 0, r: .66, spinta: 15, testo: 'Respinge forte. Colpi di fila sui tamburi valgono sempre di più.' },
  peperoncini: { nome: 'Peperoncini', c: 0, r: .62, spinta: 9, testo: 'Per qualche secondo tutte le scintille valgono doppio.' },
  petardi: { nome: 'Petardi', c: 0, r: .62, spinta: 10, testo: 'Ogni 5 colpi scoppiano e fanno scattare i banchi vicini.' },
  frittelle: { nome: 'Frittelle', c: 1, r: .64, spinta: 9, testo: 'Ogni colpo le rende più preziose, fino alla fine della partita.' },
  banda: { nome: 'Banda', c: 1, r: .68, spinta: 9, testo: 'Ogni 5 colpi: uno scoppio in più.' },
  pozzo: { nome: 'Pozzo', c: 1, r: .66, spinta: 13, testo: 'Inghiotte Fuochino e lo rilancia con una parte delle scintille già raccolte.' },
  giostra: { nome: 'Giostra', c: 2, r: .74, spinta: 11, testo: 'Fa girare Fuochino e regala polvere di due colori a caso.' },
  pesca: { nome: 'Pesca', c: 2, r: .64, spinta: 9, testo: 'Un premio a sorpresa: scintille, polvere o una spintarella.' },
  palloncini: { nome: 'Palloncini', c: 2, r: .62, spinta: 8, testo: 'Dopo 5 colpi esce un altro Fuochino.' },
  specchi: { nome: 'Specchi', c: 3, r: .64, spinta: 10, testo: 'Ripete l’effetto dell’ultimo banco colpito.' },
  granita: { nome: 'Granita', c: 3, r: .62, spinta: 8, testo: 'Rallenta il tempo e regala polvere blu.' },
  fontana: { nome: 'Fontana', c: 3, r: .68, spinta: 17, testo: 'Spinge in alto e riempie il vasetto più vicino allo scoppio.' },
};
export const OSPITI = {
  nonna: { nome: 'Nonna Pina', testo: 'Una volta per sera rimette in gioco Fuochino quando cade.' },
  maestro: { nome: 'Il maestro', testo: 'Ogni 20 colpi con lo stesso Fuochino: uno scoppio in più.' },
  gemelli: { nome: 'I gemelli', testo: 'Ogni lancio parte con due Fuochini.' },
  pittrice: { nome: 'La pittrice', testo: 'Riempi almeno un vasetto per colore: tre scoppi in più.' },
  golosa: { nome: 'La golosa', testo: 'I banchi oro danno anche polvere rossa e verde.' },
  luci: { nome: 'L’elettricista', testo: 'La scritta FUOCO dà due scoppi in più e resta accesa tra un lancio e l’altro.' },
  fotografa: { nome: 'La fotografa', testo: 'I primi tre banchi colpiti in ogni lancio scattano tre volte.' },
  gatto: { nome: 'Il gatto', testo: 'Ogni colpo di aletta dà scintille, sempre di più.' },
  monello: { nome: 'Il monello', testo: 'Un colpo su cinque fa scattare anche il banco più vicino.' },
  sposi: { nome: 'Gli sposi', testo: 'Due banchi uguali valgono un livello in più.' },
  postina: { nome: 'La postina', testo: 'Tocca tutti i banchi in un lancio: scintille raddoppiate.' },
  fabbro: { nome: 'Il fabbro', testo: 'I vasetti si riempiono con due polveri in meno.' },
  avaro: { nome: 'L’avaro', testo: 'Un quinto delle scintille passa al lancio successivo.' },
  orologiaia: { nome: 'L’orologiaia', testo: 'La miccia dura 12 secondi in più.' },
  bimba: { nome: 'La bimba', testo: 'L’ultimo lancio della sera ha metà degli scoppi in più.' },
  eremita: { nome: 'L’eremita', testo: 'Ogni posto senza banco: uno scoppio in più.' },
};
export const LUOGHI = [
  { id: 'borgo', nome: 'Il borgo', posti: [[-2.6, 13.1], [2.6, 13.1], [-1.4, 11], [1.4, 11], [-3.4, 9.1], [3.4, 9.1], [0, 8.8], [-1.95, 6.9], [1.95, 6.9]], lettere: [[-3.9, 11.3], [-2, 8.9], [0, 12.7], [2, 8.9], [3.9, 11.3]] },
  { id: 'porto', nome: 'Il porto', posti: [[-1.35, 13.4], [1.35, 13.4], [-3.4, 11.7], [3.4, 11.7], [-1.9, 9.9], [1.9, 9.9], [0, 7.6], [-3.4, 7.7], [3.4, 7.7]], lettere: [[-3.6, 9.7], [-1.9, 11.7], [0, 10.1], [1.9, 11.7], [3.6, 9.7]] },
  { id: 'monte', nome: 'La montagna', posti: [[-3, 12.7], [3, 12.7], [-1.9, 10.4], [1.9, 10.4], [-3.5, 8.3], [3.5, 8.3], [0, 12.4], [-1.45, 7.3], [1.45, 7.3]], lettere: [[-4, 10.5], [-1.5, 13.6], [0, 9.3], [1.5, 13.6], [4, 10.5]] },
];
export const GUAI = { vento: { nome: 'Vento', testo: 'Le raffiche spingono Fuochino di lato.' }, buio: { nome: 'Blackout', testo: 'Le luminarie sono spente: fa luce solo Fuochino.' }, pioggia: { nome: 'Pioggia', testo: 'La polvere è umida: ogni vasetto ne vuole tre in più.' } };
export const guaio = n => n % 3 ? null : ['vento', 'buio', 'pioggia'][(n / 3 - 1) % 3];
export const luogo = n => LUOGHI[Math.floor((n - 1) / 3) % 3];
const TR = [2000, 8000, 28000, 65000, 140000, 270000, 480000, 850000, 1500000];
export const traguardo = n => n <= 9 ? TR[n - 1] : Math.round(TR[8] * 1.9 ** (n - 9) / 1e5) * 1e5;

const MURI = (() => { const m = [], n = 28; for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n; m.push([4.9 * Math.cos(a), 11.6 + 4.9 * Math.sin(a), 4.9 * Math.cos(b), 11.6 + 4.9 * Math.sin(b)]); } for (const s of [-1, 1]) m.push([s * 4.9, 11.6, s * 4.9, 4.9], [s * 4.9, 4.9, s * 2.62, 2.98]); return m; })();
export { MURI };
export const ALETTA = { x: 2.62, y: 2.72, l: 1.95, r0: .26, r1: .15, giu: -.48, su: .52, w: 14.5 };

export class Partita {
  constructor(seme = 1, sb = null, salvata = null) {
    this.seme = seme; this.sera = 1; this.posti = Array(9).fill(null); this.ospiti = []; this.rim = 1; this.tot = 0; this.migliore = 0; this.fuochi = []; this.colpiTot = 0; this.sb = sb || { banchi: Object.keys(BANCHI), ospiti: Object.keys(OSPITI) };
    this.posti[2] = nuovo('tamburo'); this.posti[3] = nuovo('frittelle'); this.posti[6] = nuovo('fontana');
    if (salvata) Object.assign(this, structuredClone(salvata));
    this.r = caso(seme * 977 + this.sera * 31); this.eventi = []; this.inizioSera();
  }
  salva() { const { seme, sera, posti, ospiti, rim, tot, migliore, fuochi, colpiTot, sb } = this; return structuredClone({ seme, sera, posti, ospiti, rim, tot, migliore, fuochi, colpiTot, sb }); }
  ha(o) { return this.ospiti.includes(o); }
  ev(t, d = {}) { this.eventi.push({ ...d, t }); }
  inizioSera() { this.guaio = guaio(this.sera); this.luogo = luogo(this.sera); this.meta = traguardo(this.sera); this.punti = 0; this.lanci = 3; this.nonna = this.ha('nonna'); this.resto = 0; this.accese = [0, 0, 0, 0, 0]; this.pronto(); }
  // nuovo lancio: la lanterna oscilla finché non si tocca
  pronto() {
    this.fase = 'mira'; this.tm = 0; this.palle = []; this.al = [{ s: -1, a: ALETTA.giu, w: 0, su: false }, { s: 1, a: ALETTA.giu, w: 0, su: false }];
    this.t = 0; this.sc = this.resto; this.resto = 0; this.scoppi = 1; this.vasi = [0, 0, 0, 0]; this.pieni = [0, 0, 0, 0]; this.colpi = 0; this.serie = 0; this.tSerie = 0; this.ardore = 0; this.lento = 0; this.ultimo = -1; this.foto = 3; this.toccati = new Set(); this.giro = false; this.spinte = 2; this.miccia = this.micciaMax = MICCIA + (this.ha('orologiaia') ? 12 : 0); this.salvo = this.sera === 1 ? 9 : 6; this.salvato = false; this.intera = false; this.premio = 8; this.zampa = 0; this.pit = false; this.cd = Array(9).fill(0); this.cl = Array(5).fill(0); if (!this.ha('luci')) this.accese = [0, 0, 0, 0, 0];
    this.ordine = []; for (const p of this.posti) if (p) p.att = 0;
  }
  get xLanterna() { return 3 * Math.sin(this.tm * 1.7); }
  capienza(c) { return Math.max(3, 7 + 2 * this.pieni[c] - (this.ha('fabbro') ? 2 : 0) + (this.guaio === 'pioggia' ? 3 : 0)); }
  palla(x, y, vx = 0, vy = 0) { const b = { x, y, vx, vy, fermo: 0, preso: -1, tp: 0, id: this.nid = (this.nid || 0) + 1 }; this.palle.push(b); return b; }
  lancia() { if (this.fase !== 'mira') return; this.fase = 'gioca'; const x = this.xLanterna; if (this.guida) { this.guida = false; this.palla(4.1, 6.4, 0, 0); this.ev('lancio', { x: 4.1 }); return; } this.palla(x, 15.1, 1.2 * Math.cos(this.tm * 1.7), 0); if (this.ha('gemelli')) this.palla(x > 0 ? x - .7 : x + .7, 15.1); this.ev('lancio', { x }); }
  aletta(i, su) { const f = this.al[i]; if (su && !f.su && this.fase === 'gioca' && this.miccia > 0) this.ev('aletta', { i }); f.su = su; }
  spinta(dir = 0) { if (this.fase !== 'gioca' || this.spinte < 1 || this.miccia <= 0) return false; this.spinte--; for (const b of this.palle) { b.vy += 6.5; b.vx += dir * 4 + (this.r() - .5) * 2; } this.ev('spinta', { dir }); return true; }

  scintille(n, x, y, c) { const v = n * (this.ardore > 0 ? this.mArd : 1); this.sc += v; this.ev('punti', { n: v, x, y, c }); }
  scoppio(n, c, x, y, perche) { this.scoppi += n; for (let i = 0; i < n; i++) this.ordine.push(c); this.ev('scoppio', { n, c, x, y, perche }); }
  polvere(c, n, x, y) { this.vasi[c] += n; this.ev('polvere', { c, n, x, y }); let k = 0; while (this.vasi[c] >= this.capienza(c) && k++ < 9) { this.vasi[c] -= this.capienza(c); this.pieni[c]++; this.scoppio(1, c, x, y, 'vaso'); } if (this.ha('pittrice') && !this.pit && this.pieni.every(v => v)) { this.pit = true; this.scoppio(3, 1, x, y, 'pittrice'); } }
  livello(i) { const p = this.posti[i]; return p.lv + (this.ha('sposi') && this.posti.filter(q => q?.t === p.t).length > 1 ? 1 : 0); }
  vicini(i) { const P = this.luogo.posti, [x, y] = P[i]; return P.map((p, k) => [k, Math.hypot(p[0] - x, p[1] - y)]).filter(([k]) => k !== i && this.posti[k]).sort((a, b) => a[1] - b[1]); }
  // effetto di un banco; prof limita le reazioni a catena
  scatta(i, b, prof = 0) {
    const p = this.posti[i]; if (!p || prof > 3) return; const B = BANCHI[p.t], lv = this.livello(i), [x, y] = this.luogo.posti[i], S = n => this.scintille(n, x, y, B.c); p.n = (p.n || 0) + 1; p.att = (p.att || 0) + 1; this.colpi++; this.colpiTot++; let pol = 1 + (lv >> 1);
    this.ev('banco', { i, tipo: p.t, x, y, c: B.c, prof, lv });
    switch (p.t) {
      case 'tamburo': this.serie = this.tSerie > 0 ? this.serie + 1 : 0; this.tSerie = 2.5; S(10 * lv * (1 + .3 * Math.min(9, this.serie))); break;
      case 'peperoncini': S(6 * lv); this.mArd = 2 + .5 * (lv - 1); this.ardore = 4 + lv; this.ev('ardore', { d: this.ardore }); break;
      case 'petardi': S(8 * lv); if (p.att % 5 === 0) { S(30 * lv); this.ev('botto', { i, x, y }); for (const [k, d] of this.vicini(i)) if (d < 3.6) this.scatta(k, null, prof + 1); } break;
      case 'frittelle': p.v = (p.v || 0) + 2 * lv; S(8 * lv + p.v); break;
      case 'banda': S(8 * lv); if (p.att % 5 === 0) this.scoppio(1 + (lv > 2), 1, x, y, 'banda'); break;
      case 'pozzo': S(10 * lv + this.sc * .05 * lv); if (b && b.preso < 0) { b.preso = i; b.tp = .55; } break;
      case 'giostra': S(10 * lv); pol = 0; for (let k = 0; k < 2; k++) this.polvere(this.r() * 4 | 0, lv, x, y); break;
      case 'pesca': { const q = this.r(); if (q < .45) S(45 * lv); else if (q < .8) { S(8 * lv); this.polvere(this.r() * 4 | 0, 2 + lv, x, y); } else { S(30 * lv); this.spinte = Math.min(5, this.spinte + 1); this.ev('dono', { x, y }); } break; }
      case 'palloncini': S(8 * lv); if (p.att % Math.max(3, 6 - lv) === 0 && this.palle.length < 4) { const n = this.palla(x, y + 1, (this.r() - .5) * 8, 7); n.extra = true; this.ev('doppio', { x, y }); } break;
      case 'specchi': S(6 * lv); if (this.ultimo >= 0 && this.ultimo !== i && this.posti[this.ultimo]) for (let k = 0; k < (lv > 2 ? 2 : 1); k++) this.scatta(this.ultimo, null, prof + 1); break;
      case 'granita': S(10 * lv); pol = 1 + lv; this.lento = 1 + .3 * lv; break;
      case 'fontana': { S(8 * lv); let m = 0; for (let c = 1; c < 4; c++) if (this.capienza(c) - this.vasi[c] < this.capienza(m) - this.vasi[m]) m = c; this.polvere(m, lv, x, y); break; }
    }
    if (pol) this.polvere(B.c, pol, x, y); if (B.c === 1 && this.ha('golosa')) { this.polvere(0, 1, x, y); this.polvere(2, 1, x, y); }
    if (this.ha('maestro') && this.colpi % 20 === 0) this.scoppio(1, 1, x, y, 'maestro');
    if (p.t !== 'specchi') this.ultimo = i;
    if (prof === 0) {
      if (this.ha('fotografa') && this.foto > 0) { this.foto--; this.ev('flash', { x, y }); this.scatta(i, null, 1); this.scatta(i, null, 1); }
      if (this.ha('monello') && this.colpi % 5 === 0) { const v = this.vicini(i)[0]; if (v) this.scatta(v[0], null, 1); }
      this.toccati.add(i); if (this.ha('postina') && !this.giro && this.posti.every((q, k) => !q || this.toccati.has(k))) { this.giro = true; this.sc *= 2; this.ev('giro', { x, y }); }
    }
  }
  lettera(k) { if (this.accese[k]) return; this.accese[k] = 1; const [x, y] = this.luogo.lettere[k]; this.ev('lettera', { k, x, y }); this.scintille(10, x, y, 1); if (this.accese.every(v => v)) { this.accese = [0, 0, 0, 0, 0]; this.scintille(80, 0, 10, 1); this.miccia = Math.min(this.micciaMax, this.miccia + this.premio); this.premio /= 2; this.scoppio(1 + (this.ha('luci') ? 2 : 0), 0, 0, 10, 'fuoco'); } }

  // un passo di fisica
  passo() {
    this.tm += PASSO; if (this.fase === 'mira') { if (this.tm > 9) this.lancia(); return; } if (this.fase !== 'gioca') return;
    const d = PASSO * (this.lento > 0 ? .55 : 1); this.t += d; this.lento -= PASSO; this.ardore -= d; this.tSerie -= d; for (let i = 0; i < 9; i++) this.cd[i] -= d;
    if (this.miccia > 0) { this.miccia -= d; if (this.miccia <= 0) { this.miccia = 0; this.intera = true; this.scoppio(2, 1, 0, 8, 'miccia'); this.ev('spenta'); } }
    for (const f of this.al) { const su = f.su && this.miccia > 0, m = su ? ALETTA.su : ALETTA.giu, v = su ? ALETTA.w : -9, a = f.a + v * d; if (su ? a >= m : a <= m) { f.w = 0; f.a = m; } else { f.w = v; f.a = a; } }
    const vento = this.guaio === 'vento' ? 3.4 * Math.sin(this.t * .9) * (.6 + .4 * Math.sin(this.t * 2.3)) : 0; this.vento = vento;
    for (const b of this.palle) this.muovi(b, d, vento);
    for (let i = 0; i < this.palle.length; i++) for (let j = i + 1; j < this.palle.length; j++) { const a = this.palle[i], b = this.palle[j]; if (a.preso >= 0 || b.preso >= 0) continue; const x = b.x - a.x, y = b.y - a.y, l = Math.hypot(x, y); if (l > 2 * R || l < 1e-6) continue; const nx = x / l, ny = y / l, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, s = (2 * R - l) / 2; a.x -= nx * s; a.y -= ny * s; b.x += nx * s; b.y += ny * s; if (v < 0) { const k = v * .9; a.vx += k * nx; a.vy += k * ny; b.vx -= k * nx; b.vy -= k * ny; } }
    this.palle = this.palle.filter(b => { if (b.y > .75) return true; if (this.palle.length === 1) return false; this.caduta(b); return false; });
    if (!this.palle.length) this.fine();
  }
  caduta(b) { this.scoppio(1, 3, b.x, 1, 'extra'); }
  fine() {
    if (this.miccia > 0) {
      if (this.t < this.salvo && !this.salvato) { this.salvato = true; this.palla(0, 1, (this.r() - .5) * 3, 19.5); this.ev('salvo', { chi: '' }); return; }
      if (this.nonna) { this.nonna = false; this.palla(0, 1, (this.r() - .5) * 3, 19.5); this.ev('salvo', { chi: 'nonna' }); return; }
    }
    if (this.ha('eremita')) this.scoppi += this.posti.filter(p => !p).length; if (this.ha('bimba') && this.lanci === 1) this.scoppi = Math.ceil(this.scoppi * 1.5);
    const sc = Math.round(this.sc), v = sc * this.scoppi; if (this.ha('avaro')) this.resto = sc * .2;
    const c = this.ordine.slice(); while (c.length < this.scoppi) c.push(c.length % 4); this.lancioFatto = { sc, scoppi: this.scoppi, v, colori: c, t: this.t, intera: this.intera, colpi: this.colpi, prima: this.punti };
    this.punti += v; this.tot += v; this.migliore = Math.max(this.migliore, v); this.fuochi.push({ v, n: this.scoppi, c: c.slice(0, 24) }); if (this.fuochi.length > 40) this.fuochi.splice(this.fuochi.reduce((m, f, i, a) => f.v < a[m].v ? i : m, 0), 1); this.lanci--; this.fase = 'fuoco'; this.ev('fuoco', this.lancioFatto);
  }
  // dopo lo spettacolo: 'vinta' | 'persa' | 'ancora'
  dopo() { if (this.punti >= this.meta) { this.fase = 'vinta'; this.rim += this.lanci; return 'vinta'; } if (this.lanci < 1) { this.fase = 'persa'; return 'persa'; } this.pronto(); return 'ancora'; }

  muovi(b, d, vento) {
    if (b.preso >= 0) { const [x, y] = this.luogo.posti[b.preso]; b.tp -= d; b.x += (x - b.x) * .02; b.y += (y - b.y) * .02; if (b.tp <= 0) { const a = Math.PI / 2 + (this.r() - .5) * 1.5; b.x = x + Math.cos(a) * 1; b.y = y + Math.sin(a) * 1; b.vx = Math.cos(a) * 13; b.vy = Math.sin(a) * 13; this.cd[b.preso] = .5; b.preso = -1; this.ev('sputa', { x, y }); } return; }
    b.vy -= 13 * d; b.vx += vento * d; let v = Math.hypot(b.vx, b.vy); if (v > 25) { b.vx *= 25 / v; b.vy *= 25 / v; } b.x += b.vx * d; b.y += b.vy * d;
    if (b.y > 11.5 ? Math.hypot(b.x, b.y - 11.6) > 4.4 : Math.abs(b.x) > 4.4 || b.y < 5.6) for (const [x1, y1, x2, y2] of MURI) this.segmento(b, x1, y1, x2, y2, .06, .5);
    if (b.y < 2.98 && b.y > -1) for (const s of [-1, 1]) this.segmento(b, s * 2.62, 2.5, s * 1.25, .6, .06, .3);
    this.al.forEach((f, i) => { const s = f.s, c = Math.cos(f.a), n = Math.sin(f.a), px = s * ALETTA.x, py = ALETTA.y, X = px - s * c * ALETTA.l, Y = py + n * ALETTA.l; if (b.y < 5.5) this.segmento(b, px, py, X, Y, ALETTA.r0, .32, ALETTA.r1, -s * f.w, px, py, i); });
    const P = this.luogo.posti; for (let i = 0; i < 9; i++) {
      const q = this.posti[i], [x, y] = P[i], r = (q ? BANCHI[q.t].r : .2) + R, X = b.x - x, Y = b.y - y, l = Math.hypot(X, Y); if (l >= r || l < 1e-6) continue; const nx = X / l, ny = Y / l, vn = b.vx * nx + b.vy * ny; b.x = x + nx * r; b.y = y + ny * r; if (vn >= 0) continue;
      const vivo = this.miccia > 0, k = q && vivo ? BANCHI[q.t].spinta : 0, out = Math.max(-vn * (vivo ? .7 : .35), k * (this.cd[i] > 0 ? .5 : 1)); b.vx += (out - vn) * nx; b.vy += (out - vn) * ny; if (vivo && q?.t === 'giostra') { b.vx += -ny * 5; b.vy += nx * 5; } if (vivo && q?.t === 'fontana') { b.vx *= .45; b.vy = Math.abs(b.vy) * .4 + 12; }
      if (vivo && this.cd[i] <= 0) { this.cd[i] = .12; if (q) this.scatta(i, b); else if (-vn > 1) { this.scintille(3, x, y, 1); this.ev('paletto', { i, x, y }); } }
    }
    this.luogo.lettere.forEach(([x, y], k) => { if (this.miccia > 0 && !this.accese[k] && Math.hypot(b.x - x, b.y - y) < .62) this.lettera(k); });
    v = Math.hypot(b.vx, b.vy); if (v < .8 && b.y > 4.2) { b.fermo += d; if (b.fermo > 1) { b.fermo = 0; b.vx = (this.r() - .5) * 8; b.vy = 6; } } else b.fermo = 0;
  }
  segmento(b, x1, y1, x2, y2, r, e, r2 = r, w = 0, px = 0, py = 0, al = -1) {
    const ex = x2 - x1, ey = y2 - y1, t = Math.max(0, Math.min(1, ((b.x - x1) * ex + (b.y - y1) * ey) / (ex * ex + ey * ey))), cx = x1 + ex * t, cy = y1 + ey * t, X = b.x - cx, Y = b.y - cy, l = Math.hypot(X, Y), m = r + (r2 - r) * t + R; if (l >= m || l < 1e-6) return;
    const nx = X / l, ny = Y / l; b.x = cx + nx * m; b.y = cy + ny * m; const sx = -w * (cy + ny * (m - R) - py), sy = w * (cx + nx * (m - R) - px), vn = (b.vx - sx) * nx + (b.vy - sy) * ny; if (vn >= 0) return; const k = -(1 + (vn < -1.2 ? e : 0)) * vn; b.vx += k * nx; b.vy += k * ny;
    if (al >= 0 && Math.abs(w) > 1 && !(this.t - (b.tz || -1) < .2)) { b.tz = this.t; this.ev('tiro', { x: b.x, y: b.y }); if (this.ha('gatto')) { this.zampa++; this.scintille(4 * this.zampa, b.x, b.y, 1); } } else if (al < 0 && vn < -2.5 && !(this.t - (b.tu || -1) < .08)) { b.tu = this.t; this.ev('muro', { x: cx, y: cy, f: -vn }); }
  }

  // scelte tra una sera e l'altra
  offertaBanchi(giro = 0) { const r = caso(this.seme * 131 + this.sera * 17 + giro * 7919), T = this.sb.banchi, miei = [...new Set(this.posti.filter(p => p && p.lv < 5).map(p => p.t))], o = []; if (miei.length && r() < .75) o.push(miei[r() * miei.length | 0]); let k = 0; while (o.length < 3 && k++ < 200) { const t = T[r() * T.length | 0]; if (!o.includes(t)) o.push(t); } return o; }
  offertaOspiti(giro = 0) { const r = caso(this.seme * 211 + this.sera * 13 + giro * 6007), T = this.sb.ospiti.filter(o => !this.ha(o)), o = []; while (o.length < 3 && T.length) o.push(T.splice(r() * T.length | 0, 1)[0]); return o; }
  metti(t, i) { const p = this.posti[i]; if (p?.t === t) p.lv = Math.min(5, p.lv + 1); else this.posti[i] = nuovo(t); }
  ospita(o, via = -1) { if (this.ospiti.length < 5) this.ospiti.push(o); else if (via >= 0) this.ospiti[via] = o; }
  avanti() { this.sera++; this.r = caso(this.seme * 977 + this.sera * 31); this.inizioSera(); }
}
const nuovo = t => ({ t, lv: 1, v: 0, n: 0 });

// Giocatore automatico: abilità 0..1. Serve alle prove e alla vetrina del menu.
export class Robot {
  constructor(p, ab = .6, seme = 3) { this.p = p; this.ab = ab; this.r = caso(seme); this.giu = [0, 0]; this.mira = 1 + this.r() * 3; this.pros = 0; }
  passo() {
    const p = this.p; if (p.fase === 'mira') { if (p.tm > this.mira) { p.lancia(); this.mira = .6 + this.r() * 3; } return; }
    for (let i = 0; i < 2; i++) if (this.giu[i] > 0 && (this.giu[i] -= PASSO) <= 0) p.aletta(i, false);
    if ((this.pros -= PASSO) > 0) return; this.pros = .012;
    for (const b of p.palle) { if (b.y > 3.6 || b.y < 1.6 || b.vy > 1) continue; const i = b.x < 0 ? 0 : 1, l = Math.abs(b.x); if (this.giu[i] > 0) continue; const dove = .75 + (1 - this.ab) * (this.r() - .4) * 1.6, ora = l < dove + .55 && l > .1; if (ora && this.r() < .25 + .75 * this.ab) { p.aletta(i, true); this.giu[i] = .16; if (l < .35 && this.r() < .4) { p.aletta(1 - i, true); this.giu[1 - i] = .16; } } if (l < .5 && b.y < 2.2 && this.r() < this.ab * .1) p.spinta(b.x < 0 ? -1 : 1); }
  }
  scegli() { const p = this.p, o = p.offertaBanchi(), t = o.find(t => p.posti.some(q => q?.t === t && q.lv < 5) && this.r() < .5) || o[this.r() * o.length | 0], v = p.posti.map((q, i) => q ? -1 : i).filter(i => i >= 0), u = p.posti.findIndex(q => q?.t === t && q.lv < 5); p.metti(t, u >= 0 && (this.r() < .6 || !v.length) ? u : v.length ? v[this.r() * v.length | 0] : this.r() * 9 | 0); const g = p.offertaOspiti(); if (g.length) p.ospita(g[this.r() * g.length | 0], this.r() * 5 | 0); p.avanti(); }
}
