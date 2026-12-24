// I cinque atti: flotta, assedio, tunnel, reattore, fuga. Ognuno prepara la scena, la fa avanzare e dichiara gli obiettivi.
import { V, terna, rolla, inMondo, caso, segno, cl, lerp, liscio, sin, cos, abs, max, min, hypot, PI, TAU, seme } from './mat.js';
import { Percorso, Pareti, tracciato, fuga, dentro, TR } from './tunnel.js';
import { Battaglia } from './battaglia.js';
import { Superficie } from './superficie.js';
import { Nemico, IA, altezza, normale } from './nemici.js';
import { STAZ, BOCCHE } from './modelli.js';
export const FISSA = { r: [-1, 0, 0], u: [0, 1, 0], f: [0, 0, 1] };
const SPAZIO = { sole: V.norm([0.55, 0.42, -0.62]), soleK: [2.5, 2.25, 1.9], ambA: [0.13, 0.18, 0.26], ambB: [0.10, 0.065, 0.05], su: [0, 1, 0], nebbiaK: [0.01, 0.015, 0.03], nebbia: 0, buio: 1 };
const DENTRO = { sole: [0, 1, 0], soleK: [0, 0, 0], ambA: [0.26, 0.30, 0.36], ambB: [0.17, 0.16, 0.17], nebbia: 0.0052, buio: 0 };
const luce = (g, a) => Object.assign(g.sc.amb, a);

export class Incrociatore {
  constructor(g, pos, f, v) { Object.assign(this, { g, pos, b: terna(f), v, t: 0, stato: 'vivo', apre: 0, posB: null }); this.parti = [[0, 12.5, -20, 1], [0, 11, 26, 1], [0, -12.5, -34, -1], [0, -10.5, 30, -1], [21.5, 0, -42, 2], [-21.5, 0, -42, 3]].map(([x, y, z, su]) => { const e = new Nemico(g, 'incrT', { scala: 1.5, l: [x, y, z], su }); g.nemici.push(e); return e; }); this.lega(); }
  lega() { const { r, u, f } = this.b; for (const e of this.parti) { e.pos = inMondo(this.b, this.pos, e.l); const s = { 1: u, '-1': V.per(u, -1), 2: V.per(r, -1), 3: r }[e.su]; e.b = terna(f, s); e.vel = V.per(f, this.v); } }
  passo(dt) {
    const { g } = this; this.t += dt; this.pos = V.piu(this.pos, this.b.f, this.v * dt); this.lega();
    if (this.stato === 'vivo' && this.parti.filter(e => !e.vivo).length > 3) { this.stato = 'muore'; this.tm = 0; g.punti(1500); g.scritta('INCROCIATORE COLPITO A MORTE', '#ffd27a', 0.24, 20, 2.4); g.incrAbbattuti = (g.incrAbbattuti || 0) + 1; }
    if (this.stato === 'muore') { this.tm += dt; if (caso() < dt * 9) { const p = inMondo(this.b, this.pos, [caso(-12, 12), caso(-10, 10), caso(-85, 70)]); g.sc.scoppio(p, caso(1.5, 3.5)); g.au.suona('scoppio', g.suonoDa(p)); } if (this.tm > 2.6) { this.stato = 'rotto'; g.sc.scoppio(this.pos, 13); g.au.suona('grande', g.suonoDa(this.pos)); g.sc.trema = max(g.sc.trema, 0.9); for (let i = 0; i < 26; i++) g.rottame(inMondo(this.b, this.pos, [caso(-10, 10), caso(-8, 8), caso(-40, 40)]), V.caso(caso(10, 45)), caso(1.5, 5), true); for (const e of this.parti) e.stato = 'via'; } }
    if (this.stato === 'rotto') { this.apre += dt; const k = this.apre, c = (z) => this.meta(z); if (k < 9 && caso() < dt * 26) { const z = segno(), m = c(z), p = inMondo(m.b, m.p, [caso(-9, 9), caso(-7, 7), 0]); g.sc.fiamma(p, V.caso(5), 5); g.sc.fumo(p, V.caso(4), 5); } if (k < 7 && caso() < dt * 1.6) { const m = c(segno()); g.sc.scoppio(inMondo(m.b, m.p, [caso(-10, 10), caso(-8, 8), caso(-30, 30)]), caso(2, 4)); } }
  }
  meta(s) { const k = this.apre, u = V.per(this.b.r, 1); const a = 0.09 * k * s, b = { r: this.b.r, u: V.gira(this.b.u, u, a), f: V.gira(this.b.f, u, a) }; return { b: rolla(b, 0.06 * k * s), p: V.piu(V.piu(this.pos, this.b.f, s * k * 7), [0, -1, 0], k * k * 1.7) }; }
  disegna(sc) { if (this.stato !== 'rotto') { const e = this.stato === 'muore' ? 0.3 : 1; sc.metti('incrA', this.b, this.pos, 1, { emi: e }); sc.metti('incrB', this.b, this.pos, 1, { emi: e }); if (this.stato === 'vivo') for (const s of [1, -1]) for (const y of [-4, 4]) { const p = inMondo(this.b, this.pos, [9 * s, y, -102]); sc.scia(p, V.piu(p, this.b.f, -14), 2.4, [3, 0.5, 0.2]); } return; } for (const s of [-1, 1]) { const m = this.meta(s); sc.metti(s < 0 ? 'incrA' : 'incrB', m.b, m.p, 1, { brucia: [0, 0, 0, 30], brace: max(0, 1 - this.apre / 9), emi: 0 }); } }
}
const nuovo = (g, tipo, ia, d) => { const e = new Nemico(g, tipo, { ia, ...d }); g.nemici.push(e); return e; };
const stazione = (sc, o = {}) => sc.metti('stazione', FISSA, [0, 0, 0], 1, o);
// Una scaletta di eventi legati a un valore che cresce
const scaletta = (L) => { let i = 0; return v => { while (i < L.length && L[i][0] <= v) L[i++][1](); }; };

function flotta() {
  let ev, fine = false; return {
    nome: 'LA FLOTTA', vel: 86,
    prepara(g) {
      luce(g, { ...SPAZIO }); g.aperto = true; g.reatt = false; g.incrAbbattuti = 0;
      g.batt = null; g.per = new Percorso([{ l: 700, w: 30, h: 19, c: 4 }, { l: 900, g: 22, p: 6 }, { l: 1000, g: -40, p: -10 }, { l: 1000, g: 28, p: 6 }, { l: 1000, g: -10, p: -4 }, { l: 1100, p: 80 }], { pos: [-105, -180, -8250], f: V.norm([0.06, -0.01, 1]), chiuso: false }); g.suolo = new Superficie();
      g.batt = Battaglia.lungo(g, g.per, 100, 5700, 12);
      const n = g.nave, F = (x, y, d = {}) => nuovo(g, 'caccia', IA.frontale({ x, y, ...d })), D = (x, y, d = {}) => nuovo(g, 'caccia', IA.inseguitore({ x, y, ...d })), S = (x, y, lato, d = {}) => nuovo(g, 'caccia', IA.sorpasso({ x, y, lato, ...d })), P = (x, y, d = {}) => nuovo(g, 'pesante', IA.assalto({ x, y, ...d }));
      const incr = (s, x, y, giro, v) => { const q = g.per.a(s), p = V.piu(V.piu(q.p, q.r, x), q.u, y); g.incr.push(new Incrociatore(g, p, V.norm(V.piu(V.per(q.f, cos(giro)), q.r, sin(giro))), v)); }, relitti = (a, b, k) => { const r = seme(a); for (let s = a; s < b; s += k) { const q = g.per.a(s); g.scogli.push({ n: 'rottame' + (r() * 4 | 0), p: V.piu(V.piu(q.p, q.r, (r() * 2 - 1) * 27), q.u, (r() * 2 - 1) * 17), s: 3 + r() * 5, b: terna(V.caso(1)), k: V.caso(1), w: 0.2 + r() * 0.6 }); } };
      relitti(1500, 2050, 26); relitti(3550, 4200, 20);
      const voce = (k, a, b = 'TORRE ELYA') => g.radio(b, a);
      ev = scaletta([
        [0, () => voce(0, g.cmd.tocco ? 'Lupo Uno, guida con il pollice sinistro. Con il destro miri e spari.' : 'Lupo Uno, il puntatore è il tuo mirino. Tieni premuto il tasto sinistro per sparare.')],
        [190, () => { S(-0.35, 0.1, -1, { resta: 5.5 }); S(0.35, 0.2, 1, { resta: 6.2 }); }],
        [480, () => voce(0, 'Ti sorpassano. Mira al cerchio giallo: è dove saranno quando arriva il colpo.')],
        [900, () => { for (const i of [-2, -1, 0, 1, 2]) F(i * 0.4, 0.1 * abs(i), { da: 560 + abs(i) * 45, onda: 0.12 }); }],
        [1250, () => { incr(2150, 74, 14, PI * 0.96, 16); voce(0, 'Incrociatore a destra. Abbatti quattro delle sue torrette e si spezza.'); }],
        [1650, () => { D(-0.3, 0.25); D(0.35, 0.1, { resta: 11 }); voce(0, g.cmd.tocco ? 'Ne hai due alle spalle. Tocca DIVERSIVO: freni e ti sorpassano.' : 'Ne hai due alle spalle. Premi C: freni di colpo e ti sorpassano.'); }],
        [1350, () => { S(-0.5, -0.2, -1); S(-0.1, 0.3, 1); }],
        [2050, () => { P(0, 0.2); voce(0, g.cmd.tocco ? 'Bombardiere. Se arriva un missile, doppio tocco a sinistra per avvitarti.' : 'Bombardiere: lancia missili. Avvitati con Q o E, oppure abbattili.'); }],
        [2450, () => { for (let i = 0; i < 4; i++) S(-0.6 + i * 0.4, 0.2 * (i % 2), i % 2 ? 1 : -1, { resta: 3.5 + i * 0.5 }); }],
        [2600, () => voce(0, g.cmd.tocco ? 'Hai anche tu dei missili: tieni il mirino sui bersagli e premi MISSILI.' : 'Tieni premuto il tasto destro sui bersagli per agganciarli, poi rilascia: partono i missili.')],
        [2980, () => { D(0, 0.35); D(-0.4, -0.1, { resta: 8 }); D(0.4, 0, { resta: 12 }); }],
        [2850, () => { incr(3750, -80, 24, PI * 1.04, 14); incr(4150, 66, -40, PI * 0.98, 10); }],
        [3150, () => { P(-0.5, 0.3); F(0.3, 0); F(0.6, 0.4); }], [3650, () => { for (let i = 0; i < 5; i++) F(caso(-0.8, 0.8), caso(-0.6, 0.7), { da: 520 + i * 60 }); }],
        [4150, () => { P(0.5, 0.3, { resta: 11 }); P(-0.5, -0.1, { resta: 11 }); S(-0.3, 0.4, -1); S(0.3, 0.4, 1); }], [4700, () => { for (let i = 0; i < 6; i++) F((i % 3 - 1) * 0.6, i < 3 ? 0.4 : -0.3, { da: 520 + (i / 3 | 0) * 110, onda: 0.2 }); voce(0, 'Siamo addosso a Nadir. Ti porto a volo radente sulla corazza.'); }]
      ]); if (g.tAtto > 1) n.s = 0;
    },
    passo(g, dt) {
      ev(g.nave.s); for (const c of g.incr) c.passo(dt); g.quota = cl(g.nave.s / g.per.l);
      if (g.nave.s > g.per.l - 60 && !fine) { fine = true; for (const e of g.nemici) if (e.ia && e.vivo) e.ia = IA.libero(); g.passaA(1); }
    }, disegna(g, sc) { stazione(sc); }, stato: g => ['RAGGIUNGI NADIR', g.quota, g.dietro().length ? 'Nemici alle spalle: usa la manovra diversiva' : 'Abbatti i caccia e resta vivo fino alla stazione']
  };
}

const LUOGHI = [[4.73, 19], [5.10, 6], [4.96, -15], [4.52, -11]]; // longitudine, latitudine in gradi
const daAngoli = (lon, lat) => { const a = lat * PI / 180; return [cos(a) * cos(lon), sin(a), cos(a) * sin(lon)]; };
const suolo = (d, h = 5) => { const k = 1 / hypot(d[0] / STAZ.a, d[1] / STAZ.b, d[2] / STAZ.a), p = V.per(d, k); return V.piu(p, normale(p), h); };
function assedio() {
  let gen = [], onda = 6, salva = 38, porta = false, prSalva = 0, ondate = 0, tPorta = 0; const lon0 = 4.72, sulFondo = (a, h) => [(STAZ.a + h) * cos(a), 0, (STAZ.a + h) * sin(a)], bocca = sulFondo(lon0, -40); return {
    nome: 'L’ASSEDIO', vel: 98,
    prepara(g, secco) {
      luce(g, { ...SPAZIO }); const n = g.nave; g.per = null; g.aperto = false; g.reatt = false; g.O = null; g.batt = Battaglia.attorno(g, 8);
      g.suolo ||= new Superficie(); if (secco) { n.pos = V.per(daAngoli(4.71, 7), STAZ.a + 230); n.b = terna([0, 1, 0.1], V.norm(n.pos)); } const su = normale(n.pos); n.th = Math.asin(cl(V.dot(n.b.f, su), -0.9, 0.9)); n.v = 98; if (secco) n.auto = 1.5;
      LUOGHI.forEach(([lon, lat], i) => {
        const d = daAngoli(lon, lat), p = suolo(d, 2), u = normale(p), t = terna(V.croce(u, [0.3, 1, 0.1]), u); const G = new Nemico(g, 'generatore', { pos: p, b: t, protetto: true, nomeG: 'GENERATORE ' + 'ABCD'[i] }); g.nemici.push(G); gen.push(G); G.guardie = [];
        const k = 3 + (g.dif.liv > 1 ? 1 : 0); for (let j = 0; j < k; j++) { const a = j / k * TAU + i, q = suolo(V.norm(V.piu(V.piu(d, t.r, cos(a) * 80 / STAZ.a), t.f, sin(a) * 80 / STAZ.a)), 2), e = new Nemico(g, i % 2 && j === 0 ? 'lancia' : 'torretta', { pos: q, b: terna(t.f, normale(q)), scala: 1.9 }); g.nemici.push(e); G.guardie.push(e); } g.suolo.sgombra(p);
      });
      g.radio('TORRE ELYA', 'Quattro torri generatrici tengono su lo scudo. Per ognuna: prima le torrette di guardia, poi la torre.'); g.dopoCirca(9, () => g.radio('TORRE ELYA', g.cmd.tocco ? 'Segui le frecce ambrate.' : 'Segui le frecce ambrate. Con R la nave punta da sola verso l’obiettivo.'));
    },
    abbattuto(g, e) {
      if (e.tipo === 'generatore') { const v = gen.filter(q => q.vivo).length; g.sc.trema = 1; g.scritta(v ? 'GENERATORE DISTRUTTO  ·  NE RESTANO ' + v : 'LO SCUDO DI NADIR È CADUTO', '#ffd27a', 0.24, 22, 3); onda = min(onda, 2.5); if (!v) { porta = true; g.au.suona('grande'); g.radio('TORRE ELYA', 'La trincea all’equatore è scoperta. Tuffati dentro: porta al reattore.'); } }
    },
    passo(g, dt) {
      const n = g.nave; for (const c of g.incr) c.passo(dt); for (const G of gen) { const v = G.guardie.filter(e => e.vivo).length; if (G.protetto && !v) { G.protetto = false; g.au.suona('bonus'); g.scritta(G.nomeG + ' SCOPERTO  ·  FUOCO SULLA TORRE', '#ffe08a', 0.24, 18, 2.6); } }
      const c = g.nemici.filter(e => !e.fisso && e.stato === 'vivo').length, mx = 4 + g.dif.liv + min(2, gen.filter(q => !q.vivo).length); onda -= dt;
      if (onda <= 0 && c < mx) { ondate++; onda = caso(9, 13) * g.dif.cad; const k = min(mx - c, 2 + (ondate % 3)); const su = normale(n.pos); for (let i = 0; i < k; i++) { const avanti = caso() < 0.6, p = V.piu(V.piu(V.piu(n.pos, n.b.f, avanti ? 420 : -290), n.b.r, caso(-140, 140)), su, caso(20, 90)), al = altezza(p), q = al < 90 ? V.piu(p, normale(p), 100 - al) : p; nuovo(g, ondate % 3 === 0 && i === 0 ? 'pesante' : 'caccia', IA.libero({ vel: caso(104, 120) }), { pos: q, b: terna(V.meno(n.pos, q), su) }); } if (ondate === 1) g.radio('TORRE ELYA', 'Caccia in arrivo. Le frecce rosse dicono da dove.'); }
      // Salva della stazione: preavviso di 4 s, poi globi lenti che si schivano o si abbattono
      salva -= dt; if (!porta && salva < 4 && !prSalva) { prSalva = 1; g.au.suona('sirena'); g.scritta('SALVA DI NADIR IN ARRIVO', '#ff8a70', 0.2, 20, 3.5); } if (salva <= 0 && !porta) { salva = 34 * g.dif.cad; prSalva = 0; const k = 7 + g.dif.liv * 3, a = V.piu(V.piu(n.pos, n.b.f, 330), normale(n.pos), 50); for (let i = 0; i < k; i++) { const f = i / k * TAU, p = V.piu(V.piu(a, n.b.r, cos(f) * 85), n.b.u, sin(f) * 60), m = V.piu(V.piu(n.pos, n.vel, 1.7), V.caso(16)); g.colpiN.push({ p, v: V.per(V.norm(V.meno(m, p)), 105), t: 0, danno: 20, gr: 3, vita: 5.5 }); g.sc.p(3, p, [0, 0, 0], 0.7, 2, 14, [2, 0.5, 0.6]); } g.au.suona('grande'); }
      if (porta) { tPorta += dt; if (caso() < dt * 5) { const d = V.norm(V.piu(V.norm(n.pos), V.caso(caso(0.05, 0.35)))), p = suolo(d, 0); g.sc.scoppio(p, caso(4, 9)); } if (V.dist(n.pos, bocca) < 105) g.passaggio(2); }
    },
    obiettivi(g) { if (porta) return [{ p: bocca, k: '#7dffb0', e: 'TRINCEA  ' + (V.dist(g.nave.pos, bocca) | 0) + ' m' }]; const v = gen.filter(q => q.vivo).sort((a, b) => V.dist(a.pos, g.nave.pos) - V.dist(b.pos, g.nave.pos))[0]; if (!v) return []; const L = V.dist(v.pos, g.nave.pos) | 0; return L < 330 && v.protetto ? v.guardie.filter(e => e.vivo).map(e => ({ p: e.centro, e: '' })) : [{ p: v.centro, e: v.nomeG + '  ' + L + ' m' }]; },
    disegna(g, sc) { stazione(sc); for (const G of gen) if (G.vivo && G.protetto) sc.bolla(G.centro, 36, [0.55, 0.2, 0.03]); if (porta) for (let i = -4; i < 5; i++) sc.bolla(sulFondo(lon0 + i * 0.045, -30), 34 + 3 * sin(g.t * 5 - i), V.per([0.05, 0.5, 0.2], cl((V.dist(sulFondo(lon0 + i * 0.045, -30), g.nave.pos) - 90) / 500, 0, 0.6))); if (prSalva) for (const { d, a } of BOCCHE) { const p = V.per(d, STAZ.a - 20); sc.bolla(p, STAZ.a * a * (0.3 + 0.05 * sin(g.t * 11)), [0.4, 3, 0.7]); sc.lampada(p, 160, [0.4, 3, 0.7]); } },
    stato: g => [porta ? 'ENTRA NELLA TRINCEA' : 'GENERATORI  ' + gen.filter(q => !q.vivo).length + ' / 4', gen.reduce((s, q) => s + 1 - max(0, q.hp) / q.hpMax, 0) / 4, porta ? 'Segui la freccia verde e scendi nella gola all’equatore' : (() => { const v = gen.filter(q => q.vivo).sort((a, b) => V.dist(a.pos, g.nave.pos) - V.dist(b.pos, g.nave.pos))[0]; if (!v) return ''; const k = v.guardie.filter(e => e.vivo).length; return V.dist(v.pos, g.nave.pos) > 700 ? 'Segui la freccia gialla verso il prossimo generatore' : k ? 'Distruggi le torrette di guardia: ne restano ' + k : 'La torre è scoperta: spara alla sfera in cima'; })()]
  };
}

function tunnel() {
  let dif, nodi = 0, presi = 0, persi = 0, ev; return {
    nome: 'LA TRINCEA', vel: 76,
    prepara(g) {
      luce(g, { ...DENTRO }); g.suolo = null; const T = tracciato(); g.nemici = []; g.incr = []; g.scogli = []; g.per = T.per; g.O = T.O; g.aperto = false; g.reatt = false; g.pareti = new Pareti(g.sc, T.per, 'tun'); const n = g.nave; n.s = 20; n.x = n.y = 0; n.v = 60; nodi = T.D.filter(d => d.tipo === 'nodo').length; g.conto.nodiTot = nodi; g.mancati = 0; g.cmd.centra(); g.cameraSubito = true; g.batt = Battaglia.lungo(g, T.per, 100, TR + 500, 5, 260);
      dif = T.D.map(d => { const q = T.per.a(d.s), { w, h } = q.sz, L = { su: [d.x || 0, 1], giu: [d.x || 0, -1], sx: [-1, 0], dx: [1, 0] }[d.lato], u = V.norm(V.piu(V.per(q.r, d.x ? 0 : -L[0]), q.u, -L[1])), pos = V.piu(V.piu(q.p, q.r, L[0] * (d.x ? w : w - 0.3)), q.u, L[1] * (h - 0.3)); return new Nemico(g, d.tipo, { pos, b: terna(V.per(q.f, -1), u), s: d.s, gruppo: d.gruppo, scala: d.tipo === 'nodo' ? 1.25 : 1.15 }); }); dif.reverse();
      const F = (d) => nuovo(g, 'caccia', IA.frontale(d)), S = d => nuovo(g, 'caccia', IA.sorpasso(d)), P = d => nuovo(g, 'pesante', IA.assalto(d)); ev = scaletta([
        [30 - TR, () => g.radio('TORRE ELYA', 'Resta basso nella trincea. In fondo c’è l’imbocco del tunnel.')], [110 - TR, () => { S({ x: -0.2, y: 0.4, lato: -1, resta: 4.5 }); }], [420 - TR, () => { for (let i = 0; i < 3; i++) F({ x: -0.5 + i * 0.5, y: 0.5, da: 420 + i * 45, v: 70 }); }], [760 - TR, () => { S({ x: 0.3, y: 0.5, lato: 1, resta: 4 }); S({ x: -0.3, y: 0.3, lato: -1, resta: 4.6 }); }],
        [30, () => g.radio('TORRE ELYA', 'I nodi ambrati alimentano gli ostacoli: colpiscili tutti. Quelli che lasci proteggeranno il reattore.')], [960, () => S({ x: 0.2, y: 0.2, lato: 1, resta: 4 })], [1680, () => { S({ x: -0.3, y: 0, lato: -1 }); S({ x: 0.3, y: 0.3, lato: 1, resta: 4.8 }); }], [2880, () => { for (let i = 0; i < 4; i++) F({ x: -0.6 + i * 0.4, y: 0.3 * (i % 2), da: 420 + i * 50, v: 70 }); g.radio('TORRE ELYA', 'Hangar interno. Occhio alle colonne.'); }], [3200, () => P({ x: 0, y: 0.2, resta: 6, dist: 190 })], [3700, () => g.radio('TORRE ELYA', 'Si scende. I varchi si muovono: aspetta quello giusto.')], [4560, () => { S({ x: 0, y: 0.3, lato: 1 }); }], [5520, () => { S({ x: -0.3, y: 0.2, lato: -1, resta: 5 }); S({ x: 0.3, y: -0.2, lato: 1, resta: 4 }); }], [6480, () => { P({ x: -0.4, y: 0.3, resta: 8, dist: 200 }); P({ x: 0.4, y: 0, resta: 8, dist: 230 }); g.radio('TORRE ELYA', 'Ultimo hangar. Poi c’è il reattore.'); }], [6900, () => { for (let i = 0; i < 5; i++) F({ x: -0.7 + i * 0.35, y: 0.4 - 0.2 * (i % 3), da: 430 + i * 45, v: 75 }); }]
      ]);
    },
    abbattuto(g, e) { if (e.tipo !== 'nodo') return; presi++; g.scritta('NODO DISTRUTTO  ' + presi + ' / ' + nodi, '#ffe08a', 0.24, 20, 1.6); let k = 0; for (const o of g.O) if (o.gruppo === e.gruppo && o.s > g.nave.s) { o.fermo = true; k++; } for (const q of [...g.nemici, ...dif]) if (q.gruppo === e.gruppo && q !== e && q.tipo !== 'nodo') q.spento = true; if (k) g.dopoCirca(0.7, () => g.scritta('OSTACOLI DISATTIVATI: ' + k, '#7dffb0', 0.62, 15, 1.4)); },
    passo(g, dt) {
      const n = g.nave; ev(n.s - TR); if (n.s > TR + 60) g.batt = null; while (dif.length && dif.at(-1).s < n.s + 460) g.nemici.push(dif.pop()); for (const e of g.nemici) if (e.tipo === 'nodo' && e.vivo && !e.perso && e.s < n.s - 4) { e.perso = true; persi++; g.mancati = persi; g.scritta('NODO MANCATO', '#ff8a70', 0.24, 18, 1.4); }
      if (n.s > g.per.l - 150) g.passaggio(3);
    },
    disegna(g, sc) { // dal cielo aperto al chiuso
      const q = g.per.a(g.nave.s), k = liscio(TR - 40, TR + 70, g.nave.s); if (g.nave.s > TR + 80) { if (sc.amb.buio) luce(g, { ...DENTRO, su: [0, 1, 0] }); return; }
      luce(g, { sole: V.norm([0.5, 0.7, 0.35]), soleK: V.per(SPAZIO.soleK, 1 - k), ambA: V.mix(SPAZIO.ambA, DENTRO.ambA, k), ambB: V.mix(SPAZIO.ambB, DENTRO.ambB, k), nebbia: DENTRO.nebbia * k, nebbiaK: V.mix([0.03, 0.045, 0.07], [0.012, 0.03, 0.042], k), buio: 1 - k, su: q.u });
    },
    obiettivi: g => g.nemici.filter(e => e.tipo === 'nodo' && e.vivo && e.s > g.nave.s + 8).map(e => ({ p: e.centro, e: 'NODO' })), stato: g => g.nave.s < TR ? ['TRINCEA', g.nave.s / TR, 'Schiva ponti e raggi fino all’imbocco del tunnel'] : ['NODI  ' + presi + ' / ' + nodi + (persi ? '  ·  MANCATI ' + persi : ''), (g.nave.s - TR) / (g.per.l - TR), 'Colpisci le gemme gialle: spengono gli ostacoli']
  };
}

function reattore() {
  let A = [], nuc, fase = 1, giro = 0, apre = 0, tc = 0, att = 3, raggi = [], onda = 0, finito = 0, piastre = [0, TAU / 3, 2 * TAU / 3], k = 0; const R = 26; return {
    nome: 'IL REATTORE',
    prepara(g) {
      luce(g, { ...DENTRO, ambA: [0.44, 0.36, 0.33], ambB: [0.36, 0.22, 0.16], nebbia: 0.0016, nebbiaK: [0.06, 0.024, 0.012] }); g.pareti?.libera(); g.pareti = null; g.per = null; g.O = null; g.reatt = true; g.aperto = false; g.nemici = []; g.colpiN = []; g.missiliN = []; const n = g.nave; Object.assign(n, { ang: 0, y: 0, vy: 0, w: 0, pos: [0, 0, 78] }); g.cmd.centra(); g.cameraSubito = true;
      const extra = min(2, Math.ceil((g.mancati || 0) / 3)); k = 4 + extra; A = Array.from({ length: k }, (_, i) => { const e = new Nemico(g, 'accoppiatore', { a: i / k * TAU, y: i % 2 ? 23 : -23, scala: 1 }); g.nemici.push(e); return e; }); nuc = new Nemico(g, 'nucleo', { protetto: true }); nuc.hp = nuc.hpMax = [650, 900, 1150][g.dif.liv]; g.nemici.push(nuc); this.lega();
      g.radio('TORRE ELYA', extra ? 'I nodi rimasti danno ' + extra + (extra > 1 ? ' accoppiatori' : ' accoppiatore') + ' in più al reattore. Distruggili tutti.' : 'Distruggi i quattro accoppiatori, poi il nucleo si aprirà.');
      g.schermo = (a, b) => { const ra = hypot(a[0], a[2]), rb = hypot(b[0], b[2]); if (ra > 40 && rb <= 40 && abs(b[1]) < 13) { const an = Math.atan2(b[0], b[2]); for (const q of piastre) { let d = ((an - q) % TAU + TAU) % TAU; if (d > PI) d -= TAU; if (abs(d) < 0.42) return true; } } return rb < 15.5 && abs(b[1]) < 17 && fase === 1 || rb < 15.5 && abs(b[1]) < 17 && apre < 0.6 || rb < 11 && abs(b[1]) > 22; };
    },
    lega() { for (const e of A) { const a = e.a + giro; e.pos = [R * sin(a), e.y, R * cos(a)]; e.b = terna([sin(a), 0, cos(a)]); } },
    abbattuto(g, e) { if (e.tipo === 'accoppiatore') { const v = A.filter(q => q.vivo).length; g.sc.trema = 0.8; g.scritta(v ? 'ACCOPPIATORI RIMASTI: ' + v : 'IL NUCLEO SI APRE', '#ffe08a', 0.24, 20, 2.2); if (!v) { fase = 2; tc = 0; g.radio('TORRE ELYA', 'Spara al nucleo quando i petali sono aperti!'); } } if (e.tipo === 'nucleo') { finito = 0.01; raggi = []; g.colpiN = []; g.missiliN = []; g.nave.inv = 9; g.au.suona('grande'); g.sc.trema = 1.5; g.scritta('NUCLEO DISTRUTTO  ·  FUGGI', '#ffd27a', 0.3, 26, 3); } },
    passo(g, dt) {
      const n = g.nave, liv = g.dif.liv, vivi = A.filter(e => e.vivo).length, furia = fase === 2 ? 1 : 1 - vivi / k; giro += (0.16 + furia * 0.22 + liv * 0.04) * dt; piastre = piastre.map(q => q - (0.35 + 0.2 * furia) * dt); this.lega();
      if (finito) { finito += dt; if (caso() < dt * 14) g.sc.scoppio([caso(-30, 30), caso(-60, 60), caso(-30, 30)], caso(2, 6)); if (finito > 2.8) g.passaggio(4); return; }
      if (fase === 2) { tc += dt; const c = tc % 10.5, ap = c < 6.5 && tc > 0.4 ? 1 : 0; apre += (ap - apre) * 4 * dt; nuc.protetto = false; nuc.spento = apre < 0.6; }
      att -= dt; if (att <= 0 && g.tAtto > 3) {
        const q = fase === 2 && caso() < 0.3 ? 3 : onda++ % 3; att = [2.6, 5.2, 3.4, 3][q] * g.dif.cad * (1.15 - 0.35 * furia); const an = Math.atan2(n.pos[0], n.pos[2]);
        if (q === 0 || q === 3) { const m = 7 + liv * 2, righe = q === 3 ? [-16, 0, 16] : [0]; for (const [j, h] of righe.entries()) for (let i = 0; i < m; i++) { const a = an + (i - (m - 1) / 2) * 0.13 + (j % 2) * 0.065, d = V.norm([sin(a), (n.y + h) / 62, cos(a)]); g.colpiN.push({ p: V.per(d, 17), v: V.per(d, 58 + liv * 9), t: 0, danno: 13, gr: 1.7, vita: 3 }); } g.au.suona('laserN'); g.sc.p(3, [0, 0, 0], [0, 0, 0], 0.5, 12, 34, [2.4, 0.6, 0.6]); }
        else if (q === 1) { const v = segno(); raggi = []; for (let i = 0; i < (furia > 0.6 ? 3 : 2); i++) raggi.push({ a: an + PI * 0.55 * v + i * TAU / (furia > 0.6 ? 3 : 2), v: -v * (0.75 + 0.12 * liv), y: cl(n.y, -26, 26), t: 0 }); g.au.suona('sirena'); g.scritta('RAGGIO ROTANTE · CAMBIA QUOTA', '#ff8a70', 0.2, 16, 1.8); }
        else for (let i = 0; i < 1 + (furia > 0.5) + (liv > 1); i++) { const a = an + caso(-0.8, 0.8); g.missileN([18 * sin(a), segno() * 30, 18 * cos(a)], V.norm([sin(a), segno() * 0.7, cos(a)])); }
      }
      const an = Math.atan2(n.pos[0], n.pos[2]); raggi = raggi.filter(r => { r.t += dt; if (r.t < 1.3) return true; const p = r.a; r.a += r.v * dt; let d = ((an - r.a) % TAU + TAU) % TAU; if (d > PI) d -= TAU; if (abs(d) < 0.05 + abs(r.v) * dt && abs(n.y - r.y) < 3.4) g.danno(26, n.pos, 'raggio'); return r.t < 7.5; });
    },
    obiettivi: g => fase === 1 ? A.filter(e => e.vivo).map(e => ({ p: e.pos, e: '' })) : nuc.vivo ? [{ p: [0, 0, 0], e: apre > 0.6 ? 'FUOCO SUL NUCLEO' : 'ATTENDI L’APERTURA', k: apre > 0.6 ? '#7dffb0' : '#ff8a70' }] : [],
    disegna(g, sc) {
      sc.metti('sala', FISSA, [0, 0, 0]); sc.metti('colonna', terna([sin(giro * 0.3), 0, cos(giro * 0.3)]), [0, 0, 0]); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + giro * 0.5, f = [sin(a), 0, cos(a)], su = i % 2 ? 1 : -1; sc.metti('petalo', terna(f), V.piu(V.per(f, apre * 5), [0, su, 0], apre * 25), 1); }
      for (const q of piastre) sc.metti('piastra', terna([sin(q), 0, cos(q)]), [0, 0, 0], [40, 12, 40]); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU + giro, h = i % 2 ? 23 : -23; sc.metti('blocco', terna([sin(a), 0, cos(a)]), [R * 0.86 * sin(a), h, R * 0.86 * cos(a)], [3.2, 1.6, 1.6], { tinta: [2.4, 1.6, 0.9] }); }
      for (const r of raggi) { const p = q => [q * sin(r.a), r.y, q * cos(r.a)]; r.t < 1.3 ? sc.scia(p(14), p(120), 0.25, [1.6, 0.2, 0.2]) : (sc.scia(p(14), p(122), 1.9, [6, 0.6, 0.5]), sc.lampada(p(78), 16, [3, 0.4, 0.3])); } sc.lampada([0, 40, 0], 40, [1.2, 0.5, 0.15]); sc.lampada([0, -40, 0], 40, [1.2, 0.5, 0.15]);
    }, stato: g => fase === 1 ? ['ACCOPPIATORI  ' + A.filter(e => !e.vivo).length + ' / ' + k, A.reduce((s, e) => s + 1 - max(0, e.hp) / e.hpMax, 0) / k, 'Colpisci i blocchi gialli attorno alla colonna'] : ['NUCLEO  ' + Math.ceil(100 * max(0, nuc.hp) / nuc.hpMax) + '%', max(0, nuc.hp) / nuc.hpMax, apre > 0.6 ? 'Il nucleo è aperto: spara!' : 'Nucleo chiuso: schiva e aspetta che si apra']
  };
}

function via() {
  let tb = 0, tv = 1; return {
    nome: 'LA FUGA', vel: 122, turboFisso: true, immortale: true,
    prepara(g) { luce(g, { ...DENTRO, ambA: [0.5, 0.36, 0.28], ambB: [0.5, 0.26, 0.14], nebbia: 0.0046 }); const T = fuga(); g.reatt = false; g.schermo = null; g.nemici = []; g.colpiN = []; g.missiliN = []; g.per = T.per; g.O = T.O; g.pareti = new Pareti(g.sc, T.per, 'fug'); Object.assign(g.nave, { s: 20, x: 0, y: 0, vx: 0, vy: 0, v: 90 }); g.cmd.centra(); g.cameraSubito = true; g.radio('TORRE ELYA', 'Nadir sta cedendo. Fuori di lì, subito!'); g.au.suona('sirena'); },
    passo(g, dt) {
      const n = g.nave, { sc } = g; sc.trema = max(sc.trema, 0.16); for (let i = 0; i < 3; i++) { const q = g.per.a(n.s - caso(14, 34)), a = caso(TAU); sc.p(0, V.piu(V.piu(q.p, q.r, cos(a) * q.sz.w * 0.8), q.u, sin(a) * q.sz.h * 0.8), V.per(q.f, n.v * 0.98), caso(0.4, 0.8), 4, 12, [1, 1, 1]); }
      if ((tb -= dt) < 0) { tb = caso(0.16, 0.42); const q = g.per.a(n.s + caso(60, 230)), a = caso(TAU), p = V.piu(V.piu(q.p, q.r, cos(a) * q.sz.w * 0.95), q.u, sin(a) * q.sz.h * 0.95); sc.scoppio(p, caso(1.5, 3.4)); g.au.suona('scoppio', g.suonoDa(p)); for (let i = 0; i < 3; i++) g.rottame(p, V.piu(V.caso(18), V.meno(q.p, p), 0.6), caso(0.8, 2), true); } if ((tv -= dt) < 0) { tv = 6; g.au.suona('grande'); }
      if (n.s > g.per.l - 90) { this.fatto = true; g.vittoria(); }
    }, stato: g => ['FUGGI', g.nave.s / g.per.l, 'Evita gli ostacoli fino all’uscita']
  };
}
export const ATTI = [flotta, assedio, tunnel, reattore, via], NOMI = ['La flotta', 'L’assedio', 'La trincea', 'Il reattore', 'La fuga'];
export const SCOPI = ['Attraversa la flotta nemica e raggiungi la stazione Nadir.', 'Distruggi i quattro generatori che tengono su lo scudo.', 'Percorri la trincea e il tunnel. Colpisci le gemme gialle.', 'Distruggi gli accoppiatori, poi colpisci il nucleo.', 'La stazione sta per esplodere. Esci in tempo.'];
