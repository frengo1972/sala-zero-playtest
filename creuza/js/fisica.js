// Fisica della bici. Passo fisso, nessuna dipendenza dal disegno: gira anche in Node (verifiche/creuza.mjs).
// Piano verticale: ciclista sulle gambe, telaio che beccheggia, due ruote con sospensione e gomma elastica.
// Piano della strada: velocità, direzione, piega; ogni gomma ha una riserva di aderenza (mu × carico) divisa tra freno e curva.
import { g } from './bici.js';
export const PASSO = 1 / 600;
const lim = (x, a, b) => x < a ? a : x > b ? b : x;
const GAMBE = { k: 2600, duro: 36000, giu: 700, su: 460 }; // gambe e braccia, primo ammortizzatore: cedono sui colpi secchi, si induriscono in fondo (N/m, N/m², N·s/m)
const SPINTA_USCITA = 2.2; // quanto rende in velocità la distensione in uscita di curva. Solo gambe: circa 1. Il resto è la spinta di anche e braccia, tarata per sentirsi (1-1,5 km/h su una curva piena)
const PIEGA_RITORNO = .5; // m/s² di piega contraria ammessi con l’aiuto al massimo: circa 3 gradi
const PIGNONI = [11, 13, 15, 17, 19, 21, 24, 28, 32, 36, 42, 52];
const OSSA = 9, U = Array.from({ length: OSSA }, (_, i) => (i / (OSSA - 1) * 2 - 1) * .8);
export const COMANDI = () => ({ sterzo: 0, pedala: 0, freno: 0, frenoDietro: 0, molla: 0, avanti: 0 });

export class Corsa {
  constructor(pista, bici, { aiuto = .6, tieni = true } = {}) { Object.assign(this, { pista, b: bici, aiuto, tieni }); this.metti(pista.luogo.partenza, 0, 0); this.t = 0; this.cadute = 0; this.azzeraStat(); }
  azzeraStat() { this.stat = { vmax: 0, gmax: 0, aria: 0, salto: 0, fondoAnt: 0, fondoPost: 0, usoAnt: 0, usoPost: 0, stall: 0, urti: 0, slitta: 0, tempoAnt: new Float32Array(10), tempoPost: new Float32Array(10), campioni: [] }; }
  metti(s, n, v) {
    const { b, pista } = this, z = pista.quota(s, n), p = pista.val(pista.pend, s);
    Object.assign(this, { s, n, v, w: 0, psi: 0, pie: 0, vpie: 0, zf: z + p * b.a + b.raggio, zr: z - p * b.b + b.raggio, vzf: 0, vzr: 0, zb: z + .62, vzb: v * p, th: Math.atan(p), vth: 0, l: 0, vl: 0, avvita: 0, distende: 0, Nf: b.M * g * .45, Nr: b.M * g * .55, caduta: null, terra: true, volo: 0, bucata: this.bucata || 0, disco: this.disco || 40, fiato: 1, scossa: 0, sc2: 0, ax: 0, ay: 0, acc: 0, scivola: 0, sterzo: 0, guida: 0, giri: this.giri || 0, urto: 0, colpo: 0, spinta: 0, tira: 0, forzaS: 0, carica: 0, mollaPrima: 0, Ffreno: 0, mTet: undefined, mNf: undefined, mNr: undefined, vzu: undefined, hf0: undefined, hr0: undefined, eventi: this.eventi || [], xf: 0, xr: 0, slitF: 0, slitR: 0, vzl: 0 });
    // sospensioni già affondate sotto il peso
    this.Lf = .62 + b.ant.T - b.raggio; this.Lr = .62 + b.post.T - b.raggio;
    this.xf = b.ant.T * b.c.affAnt / 100; this.xr = b.post.T * b.c.affPost / 100;
    // ruote appoggiate sul terreno vero (anche su una rampa), telaio inclinato di conseguenza
    const co = Math.cos(Math.atan(p)); this.zf = this.contatto(s + b.a, n) - .006; this.zr = this.contatto(s - b.b, n) - .006;
    const sx = lim((this.zf + this.Lf - this.xf - this.zr - this.Lr + this.xr) / (b.a + b.b), -.9, .9); this.th = Math.asin(sx); this.zb = this.zr + this.Lr - this.xr + sx * b.b;
    this.vzf = this.vzr = this.vzb;
  }
  evento(t, f = 1) { this.eventi.push([t, f]); }
  cade(perche) { if (this.caduta) return; this.caduta = perche; this.cadute++; this.evento('caduta', Math.min(1, this.v / 14)); }
  // Contatto della ruota: la gomma tonda appoggia sul punto più sporgente sotto di lei. Restituisce quota del mozzo a gomma scarica e pendenza sentita.
  contatto(s, n) { const R = this.b.raggio; let m = -1e9, u = 0; for (let i = 0; i < OSSA; i++) { const d = U[i] * R, h = this.pista.suolo(s + d, n) + Math.sqrt(R * R - d * d); if (h > m) { m = h; u = d; } } this._p = u / Math.sqrt(R * R - u * u); return m; }
  sosp(S, x, v) { // forza verso l'estensione: molla progressiva, idraulica diversa nei due sensi, tamponi
    const q = x / S.T; let F = x > 0 ? S.k * x * (1 + S.prog * q * q) : 45000 * x + 500 * v;
    if (x > 0) { F += v > 0 ? S.cc * v / (1 + v / 2.2) : S.cr * v / (1 - v / 3); F += S.attrito * Math.tanh(v * 40); }
    if (q > .94) F += (q - .94) * S.T * 260000 + Math.max(0, v) * 900;
    return F;
  }
  passo(c, dt = PASSO) {
    const { b, pista } = this; this.t += dt; if (this.caduta) return;
    const S = this.stat, fondoF = pista.fondo(this.s + b.a, this.n), co = Math.cos(this.psi), K = pista.val(pista.k, this.s);
    // --- piano verticale
    const nf = this.n + b.a * Math.sin(this.psi), nr = this.n - b.b * Math.sin(this.psi), sf = this.s + b.a, sr = this.s - b.b;
    const gomma = (G, h, z, vz) => { const d = h - z; if (d <= 0) return 0; const vv = lim((h - G.h0) / dt, -9, 9) - vz; let F = G.k * d + (d > .001 ? G.c * vv : 0); if (d > G.alta * .82) F += (d - G.alta * .82) * 500000; return Math.max(0, F); };
    const hf = this.contatto(sf, nf), pf = this._p, hr = this.contatto(sr, nr), pr = this._p;
    b.gAnt.h0 = this.hf0 ?? hf; b.gPost.h0 = this.hr0 ?? hr; if (Math.abs(b.gAnt.h0 - hf) > .5) b.gAnt.h0 = hf; if (Math.abs(b.gPost.h0 - hr) > .5) b.gPost.h0 = hr;
    const Nf = Math.min(16000, gomma(b.gAnt, hf, this.zf, this.vzf)), Nr = Math.min(16000, gomma(b.gPost, hr, this.zr, this.vzr)); this.hf0 = hf; this.hr0 = hr;
    const sx = Math.sin(this.th), xf = this.zf - (this.zb + sx * b.a) + this.Lf, xr = this.zr - (this.zb - sx * b.b) + this.Lr, vf = this.vzf - this.vzb - this.vth * b.a, vr = this.vzr - this.vzb + this.vth * b.b;
    const Ff = this.sosp(b.ant, xf, vf), Fr = this.sosp(b.post, xr, vr); this.xf = xf; this.xr = xr;
    const pesa0 = this.terra;
    // gambe: molla attorno alla posizione d'attacco, più la spinta di chi salta. l > 0 = gambe raccolte
    // In curva il corpo si abbassa e si avvita entrando, guardando avanti lungo la strada; uscendo si distende. avvita: verso e quantità, da -1 a 1
    const pr0 = Math.atan(this.v * this.v * pista.val(pista.k, this.s + 1 + this.v * .32) / g), dopo = Math.atan(this.v * this.v * pista.val(pista.k, this.s + 1 + this.v * .5) / g), vuoleA = pesa0 ? lim((.6 * this.pie + .4 * lim(pr0, -.8, .8)) / .34, -1, 1) : 0, segnoA = Math.sign(this.avvita) || 1, molla0 = Math.abs(this.avvita), esce = c.freno > .2 ? 0 : lim((Math.abs(this.pie) - lim(dopo * segnoA, 0, 1) - .04) * 7, 0, 1) * lim(molla0 * 2.5, 0, 1);
    this.avvita += (vuoleA - this.avvita) * Math.min(1, dt * 8); this.distende += (esce - this.distende) * Math.min(1, dt * (esce > this.distende ? 9 : 4));
    // in volo le gambe si distendono incontro al terreno, per avere tutta la corsa all'atterraggio
    const mu = b.kgUomo, voluto = (c.molla > 0 ? .16 * c.molla : 0) + (pesa0 ? .24 * molla0 * (1 - this.distende) - .09 * this.distende : this.volo > .18 && !(this.tira > 0) ? -.10 : 0); this.carica = lim((this.carica || 0) + (c.molla > 0 ? dt * 3 : -dt * 7), 0, 1);
    if (this.mollaPrima > 0 && !c.molla && this.terra) { this.spinta = .16; this.forzaS = .45 + 1.05 * this.carica; } this.mollaPrima = c.molla; if (this.spinta > 0 && (this.spinta -= dt) <= 0) this.tira = .24; else if (this.tira > 0) this.tira -= dt;
    const dl = this.l - voluto; let Fg = mu * g + GAMBE.k * dl + GAMBE.duro * Math.max(0, dl - .14) ** 2 + (this.vl > 0 ? GAMBE.giu * (this.vl > .7 ? .7 + (this.vl - .7) * .45 : this.vl) : GAMBE.su * this.vl); if (this.spinta > 0) Fg += 1700 * this.forzaS * Math.min(1, this.spinta / .05); if (this.l > .40) Fg += (this.l - .40) * 60000; if (this.l < -.12) Fg += (this.l + .12) * 9000; Fg = Math.max(-500, Fg); if (this.tira > 0 && this.vzb < this.vzu + .3) Fg = -880 * this.forzaS; // braccia e piedi si portano su la bici: il corpo sta già salendo
    // baricentro: in discesa e in frenata il ciclista arretra, ma solo fino a dove arriva
    const pesa = Nf + Nr > 80, frena = -this.ax, avanti = lim(-sx * b.alto + frena / g * 0, -.6, .6), arretra = lim(avanti * .95 + Math.max(0, frena) * .024 - c.avanti * .1, -.14, .32), xu = avanti - arretra;
    const mb = b.mTel, Iy = 7.5 * b.stabile; let azb = (Ff + Fr - Fg) / mb - g, M = Ff * b.a - Fr * b.b - Fg * xu - this.vth * (pesa ? 95 : 40);
    M -= this.Ffreno * (this.zb - this.pista.val(this.pista.y, this.s) > 3 ? 0 : .62 * b.alto) || 0;
    // giù da un bordo a bassa velocità: ruota davanti nel vuoto, chi guida tira il manubrio e arretra
    if (this.tieni && Nf < 20 && Nr > 30) M += lim((Math.atan(pista.val(pista.pend, this.s)) - this.th) * 1800 - this.vth * 190, 0, 640);
    // in aria: il corpo inclina la bici; l'aiuto cerca la pendenza dell'atterraggio
    if (!pesa) { const vz = (this.vzb * mb + (this.vzb - this.vl) * mu) / (mb + mu), al = pista.quota(this.s, this.n), tv = Math.max(.05, Math.min(1.2, (vz + Math.sqrt(Math.max(0, vz * vz + 2 * g * Math.max(0, this.zb - .6 - al)))) / g)), sa = this.s + this.v * tv, target = Math.atan((pista.quota(sa + 1.2, this.n) - pista.quota(sa - 1.2, this.n)) / 2.4) * .8 - c.avanti * .45; M += lim((target - this.th) * 220 - this.vth * 40, -190, 190) * (this.tieni ? 1 : Math.abs(c.avanti)); }
    // scossa: quanto il corpo viene scrollato, in g (media quadratica su circa un secondo). Oltre 0,22 le mani perdono precisione.
    this.sc2 += (Math.min(4, ((this.gforza || 1) - 1) ** 2) - this.sc2) * dt * 1.1; this.scossa = Math.sqrt(this.sc2); const trema = Math.max(0, this.scossa - .22);
    this.zb += (this.vzb += azb * dt) * dt; this.th += (this.vth += M / Iy * dt) * dt;
    const zuA = Fg / mu - g; this.vzu = (this.vzu ?? this.vzb) + zuA * dt; this.vl = this.vzb - this.vzu; this.l += this.vl * dt;
    if (this.l > .46) { this.l = .46; if (this.vl > 0) { this.vzu = this.vzb; if (this.vl > 2.2) this.cade('schiacciato'); } } if (this.l < -.35) { this.l = -.35; if (this.vl < 0) this.vzu = this.vzb; }
    this.zf += (this.vzf += ((Nf - Ff) / b.mRuota - g) * dt) * dt; this.zr += (this.vzr += ((Nr - Fr) / b.mRuota - g) * dt) * dt;
    this.Nf = Nf; this.Nr = Nr; const N = Nf + Nr, terra = N > 40;
    // --- aderenza disponibile, con la gomma che impiega un po' di strada a seguire il carico
    const kr = Math.min(1, dt * Math.max(4, this.v) / .32); this.mNf = (this.mNf ?? Nf) + (Math.min(Nf, 2600) - (this.mNf ?? Nf)) * kr; this.mNr = (this.mNr ?? Nr) + (Math.min(Nr, 2600) - (this.mNr ?? Nr)) * kr;
    const fr = pista.fondo(sr, nr), buca = this.bucata, muF = fondoF.mu * (b.gAnt.mu + fondoF.scolpito * b.scolpita) * (buca === 1 ? .62 : 1), muR = fr.mu * (b.gPost.mu + fr.scolpito * b.scolpita) * (buca === 2 ? .66 : 1);
    const Pf = muF * this.mNf, Pr = muR * this.mNr;
    // --- lungo la strada
    const cald = this.disco > 330 ? Math.max(.45, 1 - (this.disco - 330) / 380) : 1, FA = c.freno * b.freno * 1.0 * cald, FP = Math.min(1, c.freno * .75 + c.frenoDietro) * b.freno * .72 * cald;
    const sicuro = this.tieni ? lim((this.mNr / (b.M * g) - .05) * 9, .12, 1) : 1; let Bf = Math.min(FA * sicuro, Pf * (this.tieni ? .88 : 1.02)), Br = Math.min(FP, Pr * (c.frenoDietro ? 1 : .9)); if (this.v < .3) Bf = Br = 0; this.Ffreno = Bf + Br;
    const bloccaP = FP > Pr * .98; this.disco += ((Bf + Br) * this.v / (1500 * b.calore) - (this.disco - 25) * (.012 + this.v * .0035)) * dt;
    // cambio: si sta sempre sul pignone più duro che tiene almeno 100 pedalate al minuto. Verso i 35-40 km/h, secondo la corona, non serve più spingere
    let cad = 0, P = 0; if (c.pedala > 0 && terra && this.v < b.vPedala) { const giriDente = this.v / b.metriDente * 60; cad = Math.max(100, giriDente * (PIGNONI.find(z => giriDente * z >= 100) || 0)); P = (this.fiato > .02 ? 1150 : 380) * c.pedala * lim((b.vPedala - this.v) / 1.2, 0, 1); this.fiato = Math.max(0, this.fiato - dt * .06 * c.pedala); } else this.fiato = Math.min(1, this.fiato + dt * .05); this.cadenza = P ? cad : 0;
    const Ft = P ? Math.min(P / Math.max(1.5, this.v), 520, Pr * .9) : 0, CdA = P ? .48 : c.molla ? .36 : .40;
    const Fr0 = (Nf * fondoF.crr * b.gAnt.crr * (buca === 1 ? 5 : 1) + Nr * fr.crr * b.gPost.crr * (buca === 2 ? 5 : 1)) * lim(this.v, 0, 1);
    let Fx = Ft - Bf - Br - Fr0 - .6 * CdA * this.v * this.v - Nf * pf - Nr * pr;
    // pompare: distendere le gambe quando la strada preme verso l'alto trasforma il lavoro muscolare in velocità
    if (terra && this.vl < 0 && Fg > mu * g) Fx += Math.min(260, .5 * (Fg - mu * g) * -this.vl / Math.max(3, this.v));
    // uscita di curva: la distensione spinge contro il carico della piega e diventa velocità, come su una pump track
    if (terra && this.vl < 0 && this.distende > .05) { const F = Math.min(520, SPINTA_USCITA * Math.max(0, Fg) * -this.vl * lim(Math.abs(this.pie) / .4, 0, 1) / Math.max(3, this.v)); Fx += F; S.uscita = (S.uscita || 0) + F * this.v * dt; }
    const ax = Fx / b.mEq; this.ax += (ax - this.ax) * Math.min(1, dt * 14); this.v = Math.max(0, this.v + ax * dt);
    if (!terra) { this.volo += dt; } else { if (this.volo > .12) { const vz = Math.abs(this.vzu - (this.v * pista.val(pista.pend, this.s))); this.evento('atterra', Math.min(1, vz / 6)); S.aria += this.volo; S.salto = Math.max(S.salto, this.volo * this.v); if (Math.abs(this.th - Math.atan(pista.val(pista.pend, this.s))) > .95) this.cade('muso'); } this.volo = 0; } this.terra = terra;
    if (Math.abs(this.th - Math.atan(pista.val(pista.pend, this.s))) > 1.25) this.cade('ribaltato');
    // --- piega e curva
    const e = .25, ban = (pista.quota(this.s, this.n + e) - pista.quota(this.s, this.n - e)) / (2 * e), aBase = this.v * this.v * K * co, av = Math.max(3, this.v);
    const manuale = c.sterzo * Math.min(9.4, 1.2 + av * av * .42) * (1 - .36 * this.aiuto);
    // l'aiuto raddrizza la bici quando si lascia lo sterzo. Con la sola piega servirebbe un colpo dalla parte opposta, che si sente come un rimbalzo:
    // la piega contraria resta piccola e il resto lo fa la direzione, senza inclinare la bici (this.guida, rad/s)
    let gira = manuale - this.aiuto * this.psi * av * 2.6, guida = 0; if (gira * this.psi < 0) { const m = PIEGA_RITORNO + (9.81 - PIEGA_RITORNO) * (1 - this.aiuto) ** 2, x = lim(gira, -m, m); guida = lim(gira - x, -6, 6) / av; gira = x; } this.guida += (guida - this.guida) * Math.min(1, dt * 9);
    let chiesto = gira + this.aiuto * (aBase - this.w * .5) + trema * 14 * Math.sin(this.t * 5.3 + Math.sin(this.t * 3.1) * 2);
    const riserva = (Pf * Math.sqrt(Math.max(.04, 1 - (Bf / (Pf + 1)) ** 2)) + Pr * Math.sqrt(Math.max(.04, 1 - ((Br + Ft) / (Pr + 1)) ** 2)) * (bloccaP ? .55 : 1)) / b.M, spal = -ban * g, tetto = riserva * (1 + Math.min(.8, Math.abs(ban * this.ay) / g));
    if (this.tieni) { const m = .93 * (this.mTet = (this.mTet ?? tetto) + (tetto - (this.mTet ?? tetto)) * Math.min(1, dt * 7)); chiesto = lim(chiesto, spal - m, spal + m); }
    const minR = this.v * this.v / 2.1; chiesto = lim(chiesto, -minR - .5, minR + .5);
    const om = b.piega * (1 - .012 * Math.min(20, this.v)), target = Math.atan(chiesto / g); if (terra) { this.vpie += (om * om * (target - this.pie) - 2 * om * this.vpie) * dt; } else this.vpie *= 1 - 3 * dt; this.pie = lim(this.pie + this.vpie * dt, -1.15, 1.15);
    if (terra) {
      const vuole = Math.tan(this.pie) * g, attr = vuole - spal, reale = lim(attr, -tetto, tetto) + spal; const manca = vuole - reale; this.ay = reale;
      this.w += -manca * dt * .9; const rientra = Math.max(0, tetto - Math.abs(attr)) * .75 + (Math.abs(manca) < .05 ? 2.2 : 0); this.w -= Math.sign(this.w) * Math.min(Math.abs(this.w), rientra * dt);
      this.slitF = Math.abs(manca); this.slitR = bloccaP ? 1 : Math.abs(this.w) / Math.max(4, this.v); this.scivola = Math.max(0, this.scivola + (Math.abs(manca) > .4 ? Math.abs(manca) * .55 * dt : -1.6 * dt)); if (Math.abs(this.w) > 3.2 || this.scivola > (this.tieni ? 1.5 : .75)) this.cade('scivolata'); if (Math.abs(manca) > .3) S.slitta += dt;
      this.psi += (vuole / Math.max(2.2, this.v) - K * this.v * co / (1 - this.n * K) + this.guida) * dt;
    } else { this.slitF = this.slitR = 0; this.psi -= K * this.v * dt; }
    this.psi = lim(this.psi, -1.1, 1.1);
    // accanto al bordo l'aiuto accompagna la bici parallela al muro invece di farla urtare e rimbalzare; costa velocità come una correzione vera
    if (terra && this.aiuto > 0) { const lato = Math.sign(this.n), d = pista.val(pista.largo, this.s) / 2 - b.c.manubrio / 2000 - .04 - Math.abs(this.n), fuori = this.v * Math.sin(this.psi) * lato, di_troppo = fuori - Math.max(0, d) / .32; if (di_troppo > 0) { const x = Math.min(di_troppo * 12, 5.5 * this.aiuto); this.psi -= lato * x / av * dt; this.v = Math.max(0, this.v - .12 * x * dt); } }
    // --- avanzamento sulla linea, bordi
    const ds = (this.v * co - this.w * Math.sin(this.psi)) / Math.max(.25, 1 - this.n * K); this.s += ds * dt; this.n += (this.v * Math.sin(this.psi) + this.w * co) * dt; this.giri += this.v / b.raggio * dt;
    const bordo = pista.val(pista.largo, this.s) / 2 - b.c.manubrio / 2000; if (Math.abs(this.n) > bordo) { const sg = Math.sign(this.n), vn = (this.v * Math.sin(this.psi) + this.w * co) * sg; this.n = sg * bordo; if (vn > 0) { if (vn > 4.6 + 2 * this.aiuto) this.cade('muro'); else if (vn > .35) { this.evento('muro', Math.min(1, vn / 4)); S.urti++; } this.v *= 1 - Math.min(.45, vn * .055); this.psi = -sg * Math.min(.1, vn * .04); this.w = 0; if (vn > 1.6) this.vpie -= sg * (vn - 1.6) * .5; } this.v *= 1 - .5 * dt; }
    // --- colpi sul cerchio, forature, statistiche
    for (const [i, G, d] of [[1, b.gAnt, hf - this.zf], [2, b.gPost, hr - this.zr]]) if (d > G.alta * .82 && !(this.pausaS > 0)) { this.pausaS = .15; S.stall++; this.evento('cerchio', 1); this.danno = (this.danno || 0) + ((d / G.alta - .82) * 5 + .25) * (b.para ? .12 : 1) / b.carcassa; if (this.danno > 1.6 && !this.bucata) { this.bucata = i; this.evento('foratura', 1); } }
    if (this.pausaS > 0) this.pausaS -= dt;
    for (const [q, k, f] of [[xf / b.ant.T, 'Ant', 0], [xr / b.post.T, 'Post', 1]]) { if (f && b.front) continue; const u = lim(q, 0, 1); S['tempo' + k][Math.min(9, u * 10 | 0)] += dt; if (u > S['uso' + k]) S['uso' + k] = u; if (q > .97) { if (!this['tocca' + k]) { S['fondo' + k]++; this.evento('fondo', .7); } this['tocca' + k] = 1; } else if (q < .8) this['tocca' + k] = 0; }
    const G = Math.max(0, Fg) / (mu * g); this.gforza = (this.gforza || 1) + (G - (this.gforza || 1)) * dt * 30; S.gmax = Math.max(S.gmax, this.gforza); S.vmax = Math.max(S.vmax, this.v);
    if (this.s - (this.ultimo ?? -9) >= 5) { this.ultimo = this.s; S.campioni.push([+this.s.toFixed(1), +this.t.toFixed(2), +(this.v * 3.6).toFixed(1), +lim(xf / b.ant.T, 0, 1).toFixed(2), +lim(xr / b.post.T, 0, 1).toFixed(2)]); }
    if (!Number.isFinite(this.zb + this.v + this.n)) this.cade('errore');
  }
}
// Guidatore automatico: guarda avanti, sceglie la velocità dalla curva più stretta e frena in tempo. Serve alle prove e alla dimostrazione.
export function pilota(C, bravura = .8) {
  const { pista: P, b } = C, c = COMANDI(); let vmax = 40; const mu = d => P.fondo(d, 0).mu * b.gAnt.mu, fr = 4.4 * bravura + .6;
  for (let d = 0; d < 55; d += 1.5) { const s = C.s + d, k = Math.abs(P.val(P.k, s)), v = Math.sqrt(9.81 * .86 * bravura * mu(s) / Math.max(k * .82, .004)); vmax = Math.min(vmax, Math.sqrt(v * v + 2 * fr * Math.max(0, d - C.v * .12))); }
  const t = P.tratto(C.s).fondo; vmax = Math.min(vmax, (t === 'gradoni' ? 17.5 : t === 'ciottoli' ? 12 : 21) * (.55 + .55 * bravura)); if (P.bosco) vmax = Math.min(vmax, P.vRif(C.s + 4) * (.70 + .5 * bravura)); for (const f of P.strutture) if ((f.t === 'salto' || f.t === 'balcone') && f.a - C.s < 18 && f.a - C.s > -6) vmax = Math.min(vmax, (f.t === 'balcone' ? 11.5 : 13) * (.7 + .4 * bravura));
  const vicino = P.strutture.some(f => (f.t === 'salto' || f.t === 'balcone') && f.a - C.s < 30 && f.a - C.s > -8); if (!vicino) vmax *= 1 - lim((C.scossa - .2 - .06 * bravura) * 2.6, 0, .4); // chi viene scrollato rallenta
  if (C.v > vmax + .4) c.freno = lim((C.v - vmax) * .5, .15, 1); else if (C.v < vmax - 1) c.pedala = 1;
  const sp = P.strutture.find(f => f.t === 'sponda' && C.s + C.v * .3 > f.a + 2 && C.s < f.b - 5), k = P.val(P.k, C.s + C.v * .35), linea = (sp ? -sp.lato * .5 : lim(k * 4, -.7, .7)) * Math.max(0, P.val(P.largo, C.s) / 2 - .9); c.sterzo = lim((linea - C.n) * .14 - C.psi * .9 - C.w * .1 + (1 - C.aiuto) * 0, -1, 1); return c;
}

// Banco prova dell'officina: gli stessi calcoli della discesa su due prove brevi e uguali per tutti.
export function banco(pista, bici) {
  const giro = (s, v, fine, com) => { const C = new Corsa(pista, bici, { aiuto: 1 }); C.metti(s, 0, v); C.t = 0; C.azzeraStat(); let su = 0, n = 0, c = COMANDI(); while (C.s < fine && C.t < 30 && !C.caduta && C.v > .4) { if (n % 10 === 0) c = com(C); C.passo(c); su += ((C.Nf > 60) + (C.Nr > 60)) / 2; n++; } return { t: C.t, m: C.s - s, tocca: su / n, v: C.v, S: C.stat }; };
  const B = pista.luogo.banco, g = giro(B.colpi[0], B.colpi[2], B.colpi[1], () => COMANDI()), f = giro(B.frena, 50 / 3.6, B.frena + 60, () => ({ ...COMANDI(), freno: 1 })), mu = .5 * (bici.gAnt.mu + bici.gPost.mu);
  return { kg: bici.kgBici, contatto: g.tocca * 100, colpo: g.S.gmax, cerchio: g.S.stall, uscita: g.v * 3.6, frenata: f.m, curva: Math.sqrt(9.81 * 12 * mu) * 3.6, agile: bici.piega / 8.4 * 100 };
}
