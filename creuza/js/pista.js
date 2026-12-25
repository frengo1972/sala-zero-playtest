// La pista: linea, quota del suolo in ogni punto, fondo e bordi. La usano sia la fisica sia il disegno.
// Coordinate: s metri lungo la linea, n metri di lato (positivo a sinistra). Nel mondo: x est, y alto, z sud.
export const FONDI = {
  // mu: aderenza asciutta; ruvido: altezza in m e lunghezza d'onda in m delle irregolarità; crr: attrito di rotolamento; scolpito: quanto rende il battistrada alto
  asfalto: { nome: 'asfalto', mu: 1.0, ruvido: [.0025, .5], crr: .011, scolpito: -.10 },
  coste: { nome: 'mattoni a coste', mu: .90, ruvido: [.006, .24], crr: .016, scolpito: .0 },
  mattoni: { nome: 'mattoni', mu: .88, ruvido: [.007, .33], crr: .016, scolpito: .0 },
  cordoli: { nome: 'mattoni e cordoli', mu: .86, ruvido: [.008, .33], crr: .017, scolpito: .0 },
  ciottoli: { nome: 'ciottoli', mu: .76, ruvido: [.013, .16], crr: .022, scolpito: .05 },
  gradoni: { nome: 'gradoni', mu: .84, ruvido: [.007, .28], crr: .02, scolpito: .03 },
  pietra: { nome: 'lastre di pietra', mu: .86, ruvido: [.004, .6], crr: .012, scolpito: -.05 },
  legno: { nome: 'legno', mu: .92, ruvido: [.001, .3], crr: .012, scolpito: -.02 },
  terra: { nome: 'terra battuta', mu: .82, ruvido: [.011, .42], crr: .021, scolpito: .10 },
  sassi: { nome: 'terra e sassi', mu: .76, ruvido: [.019, .30], crr: .026, scolpito: .08 },
  foglie: { nome: 'foglie', mu: .62, ruvido: [.012, .7], crr: .036, scolpito: .08 },
};
// quota grezza del terreno in un punto del mondo, dalla griglia dei dati
export function quotaGriglia(G, x, z) { const u = Math.max(0, Math.min(G.nx - 1.001, (x - G.x0) / G.p)), v = Math.max(0, Math.min(G.ny - 1.001, (-z - G.y0) / G.p)), i = u | 0, j = v | 0, f = u - i, g = v - j, q = (a, b) => G.z[b * G.nx + a] / 10; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; }
const sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const caso = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const rumore = x => { const i = Math.floor(x), f = x - i; return caso(i) + (caso(i + 1) - caso(i)) * f * f * (3 - 2 * f) - .5; };

// di quanto una radice si sposta lungo la pista mentre la attraversa: è storta, mai perpendicolare
export const radice = (k, n) => (caso(k * 3.1) - .5) * 1.1 * n + .10 * Math.sin(n * 2.3 + k * 5);

export class Pista {
  constructor(luogo, dati) {
    this.luogo = luogo; const P = dati.pista, n = this.n = P.length; this.lunga = n - 1;
    this.x = Float64Array.from(P, p => p[0]); this.z = Float64Array.from(P, p => -p[1]); this.y = Float64Array.from(P, p => p[2]);
    this.dir = new Float64Array(n); this.k = new Float64Array(n); this.pend = new Float64Array(n); this.largo = new Float64Array(n);
    let prima = 0;
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let d = Math.atan2(-(this.z[b] - this.z[a]), this.x[b] - this.x[a]); if (i) { while (d - prima > Math.PI) d -= 2 * Math.PI; while (d - prima < -Math.PI) d += 2 * Math.PI; } this.dir[i] = prima = d; this.pend[i] = (this.y[b] - this.y[a]) / (b - a); }
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); this.k[i] = (this.dir[b] - this.dir[a]) / (b - a); }
    this.tratti = luogo.tratti.map((t, i) => ({ ...t, b: luogo.tratti[i + 1]?.a ?? this.lunga + 1 }));
    for (let i = 0; i < n; i++) { let w = 0; for (let j = -5; j <= 5; j++) { const m = Math.min(n - 1, Math.max(0, i + j)); w += this.tratto(m).largo + Math.min(1, Math.max(0, Math.abs(this.k[m]) - .06) * 14); } this.largo[i] = w / 11; }
    // sentiero nel bosco: larghezza battuta (traccia) e pendenza del versante di lato, positiva se il monte è a sinistra
    this.bosco = luogo.ambiente === 'bosco'; if (this.bosco) {
      const tr = this.traccia = new Float64Array(n), pl = this.lato = new Float64Array(n), G = dati.vicino, grezza = new Float64Array(n);
      for (let i = 0; i < n; i++) { const c = Math.cos(this.dir[i]), s = Math.sin(this.dir[i]), h = m => quotaGriglia(G, this.x[i] - s * m, this.z[i] - c * m); grezza[i] = Math.max(-.7, Math.min(.7, (h(9) - h(-9)) / 18)); }
      for (let i = 0; i < n; i++) { let a = 0, b = 0, q = 0; for (let j = -4; j <= 4; j++) { const m = Math.min(n - 1, Math.max(0, i + j)), T = this.tratto(m); a += T.traccia; b += T.costa ?? grezza[m]; q++; } tr[i] = a / q; pl[i] = b / q; }
    }
    // la sponda sta sempre all'esterno: il lato si ricava dal verso della curva, non si scrive nei dati
    this.strutture = luogo.strutture.map(f => { if (f.t !== 'sponda') return f; let g = 0; for (let i = Math.ceil(f.a); i < f.b; i++) g += this.k[i]; return { ...f, lato: Math.sign(g) || 1 }; });
  }
  tratto(s) { const T = this.tratti; for (let i = T.length - 1; i > 0; i--) if (s >= T[i].a) return T[i]; return T[0]; }
  val(v, s) { s = Math.min(this.lunga - .001, Math.max(0, s)); const i = s | 0; return v[i] + (v[i + 1] - v[i]) * (s - i); }
  fondo(s, n = 0) {
    if (this.bosco) { const a = Math.abs(n) - this.val(this.traccia, s) / 2; if (a > .15 && !this.strutture.some(f => s > f.a && (f.t === 'sponda' ? s < f.b && n * f.lato < 0 : f.t === 'salto' && s < f.a + f.lung + f.vuoto + f.scende && Math.abs(n - (f.n || 0)) < f.mezza))) return FONDI.foglie; return FONDI[this.tratto(s).fondo]; }
    for (const f of this.strutture) { if (f.t === 'sponda' && s > f.a && s < f.b && n * f.lato < -.1) return FONDI.legno; if ((f.t === 'salto' || f.t === 'balcone') && s > f.a && s < f.a + f.lung + f.vuoto + f.scende) return FONDI.legno; if (f.t === 'lancio' && s < f.a + f.lung) return FONDI.legno; if (f.t === 'tappeto' && s > f.a && s < f.b && Math.abs(n) < .6) return FONDI.legno; }
    return FONDI[this.tratto(s).fondo];
  }
  // altezza aggiunta dalle strutture; lato della sponda: 1 curva a sinistra, quindi si alza a destra (n negativo)
  rialzo(s, n) {
    let h = 0;
    for (const f of this.strutture) {
      if (f.t === 'radici') { if (s > f.a - .5 && s < f.b + .5) for (let k = 0, a; (a = f.a + k * f.passo) < f.b; k++) { const q = Math.abs(s - a - radice(f.a + k, n)) / (f.alto * 1.5); if (q < 1) h += f.alto * (.6 + .4 * caso(f.a + k)) * Math.sqrt(1 - q * q); } continue; }
      if (f.t === 'gobba') { const q = Math.abs(s - f.a) / f.lung; if (q < 1) h += f.alto * (.5 + .5 * Math.cos(q * Math.PI)); continue; }
      const d = s - f.a; if (d < 0) { if (f.t === 'lancio') h += f.alto; continue; }
      if (f.t === 'lancio') { if (d < f.lung) h += f.alto * (1 - sm(d / f.lung)); continue; }
      if (f.t === 'sponda') { if (s < f.b) { const w = this.val(this.largo, s) / 2, q = Math.max(0, (-n * f.lato + w * .25) / (w * 1.25)); h += f.alto * Math.min(1.3, q) ** 2 * sm(d / 5) * sm((f.b - s) / 5); } continue; }
      if (f.t !== 'salto' && f.t !== 'balcone') continue;
      const l = f.mezza ? 1 - sm((Math.abs(n - (f.n || 0)) - f.mezza) / .8) : 1; if (l <= 0) continue; const prima = h;
      if (d < f.lung) { const q = d / f.lung; h += f.alto * (f.t === 'balcone' ? sm(q) : q * q * .65 + q * .35); }
      else { const e = d - f.lung - f.vuoto; if (e > 0) { if (e < f.scende) h += f.giu * (1 - sm(e / f.scende)); } else if (f.t === 'salto') h += f.alto + (f.giu - f.alto) * (d - f.lung) / f.vuoto; else if (e > -2.5) h += f.giu * sm(1 + e / 2.5); }
      h = prima + (h - prima) * l;
    }
    return h;
  }
  // gradoni: la pedata scende meno della media, l'alzata recupera
  gradino(s) {
    const t = this.tratto(s); if (t.fondo === 'gradoni') { const p = t.passo, f = (s - t.a) / p % 1, sal = Math.min(.17, Math.max(0, -this.val(this.pend, s)) * p * .62), r = 1 - .05 / p; return sal * (f < r ? f / r - .5 : (1 - f) / (1 - r) - .5); }
    if (t.fondo === 'cordoli' || t.fondo === 'ciottoli') { const f = (s - t.a) / 3.6 % 1 * 3.6; return f < .22 ? .016 * Math.sin(Math.PI * f / .22) : 0; }
    return 0;
  }
  // fianco del sentiero: la parte battuta è in piano e un po' scavata, ai lati si risale o si scende col versante
  fianco(s, n) { const a = Math.abs(n) - this.val(this.traccia, s) / 2; if (a <= 0) return 0; const p = this.val(this.lato, s) * Math.sign(n); return .045 * sm(a / .3) + Math.max(-.34, Math.min(.34, p * .6)) * a * sm(a / .8); }
  // quota senza la grana fine (disegno) e con la grana (ruote)
  quota(s, n) { return this.val(this.y, s) + this.gradino(s) + this.rialzo(s, n) + (this.bosco ? this.fianco(s, n) : 0); }
  suolo(s, n) { const f = this.fondo(s, n), c = Math.round(n / .35) * 71.3; return this.quota(s, n) + f.ruvido[0] * 2 * rumore(s / f.ruvido[1] + c); }
  punto(s, n, h = 0, o = [0, 0, 0]) { const x = this.val(this.x, s), z = this.val(this.z, s), d = this.val(this.dir, s); o[0] = x - Math.sin(d) * n; o[1] = h; o[2] = z - Math.cos(d) * n; return o; }
  vRif(s) { const a = this.tempoRif(Math.max(0, s - 12)), b = this.tempoRif(Math.min(this.luogo.arrivo, s + 12)); return b > a ? (Math.min(this.luogo.arrivo, s + 12) - Math.max(0, s - 12)) / (b - a) : 6; }
  // metri del riferimento a un certo tempo, e viceversa
  tempoRif(s) { const R = this.luogo.riferimento; if (!R) return null; for (let i = 1; i < R.length; i++) if (s <= R[i][1]) { const [a, b] = [R[i - 1], R[i]]; return a[0] + (b[0] - a[0]) * Math.max(0, s - a[1]) / (b[1] - a[1]); } return R.at(-1)[0]; }
}
