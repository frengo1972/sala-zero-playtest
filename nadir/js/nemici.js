// Nemici: caccia, difese fisse, incrociatori. Ogni colpo lascia fuoco nel punto preciso; chi muore precipita e si schianta.
import { V, terna, rolla, giraTerna, inLocale, inMondo, caso, segno, cl, lerp, liscio, verso, sin, cos, abs, max, min, exp, PI, TAU } from './mat.js';
import { dentro } from './tunnel.js';
import { spintaSala, urtoSala } from './reattore.js';
import { STAZ, TRINCEA } from './modelli.js';
export const SCHEDE = { // vita, raggio utile al colpo, punti
  caccia: { hp: 30, r: 4.2, punti: 100 }, pesante: { hp: 90, r: 5.6, punti: 250 }, torretta: { hp: 56, r: 3.6, punti: 150 }, lancia: { hp: 72, r: 4, punti: 200 }, nodo: { hp: 64, r: 3.4, punti: 500 },
  generatore: { hp: 420, r: 13, punti: 1500 }, incrT: { hp: 60, r: 4, punti: 200 }, accoppiatore: { hp: 200, r: 6.5, punti: 800 }, nucleo: { hp: 900, r: 11, punti: 4000 }
};
const FISSE = new Set(['torretta', 'lancia', 'nodo', 'generatore', 'incrT', 'accoppiatore', 'nucleo']);
export const altezza = p => { const e = Math.hypot(p[0] / STAZ.a, p[1] / STAZ.b, p[2] / STAZ.a); const h = (e - 1) * V.lun(p) / e; return Math.abs(p[1]) < TRINCEA.w - 1 ? h + TRINCEA.h : h; }; // sopra la gola il suolo è il suo fondo
export const normale = p => V.norm([p[0] / STAZ.a ** 2, p[1] / STAZ.b ** 2, p[2] / STAZ.a ** 2]);

export class Nemico {
  constructor(g, tipo, d = {}) {
    const s = SCHEDE[tipo]; Object.assign(this, { g, tipo, hp: s.hp, hpMax: s.hp, r: s.r, punti: s.punti, fisso: FISSE.has(tipo), pos: [0, 0, 0], prima: null, vel: [0, 0, 0], b: terna([0, 0, 1]), t: 0, lampo: 0, piaghe: [], brucia: null, stato: 'vivo', ric: caso(0.6, 1.8), scala: 1, bracc: 0 }, d);
    this.mirab = this.b.f;
  }
  get vivo() { return this.stato === 'vivo'; }
  get centro() { const h = { torretta: 1.6, lancia: 2.4, nodo: 3.1, generatore: 35, incrT: 1.6 }[this.tipo]; return h ? V.piu(this.pos, this.b.u, h * this.scala) : this.pos; }
  colpito(danno, p, d) {
    const { g } = this; if (!this.vivo) return; if (this.protetto) { g.sc.p(3, p, [0, 0, 0], 0.3, 0.5, 5, [0.9, 0.5, 0.1]); g.au.suona('colpo', g.suonoDa(p)); g.avviso('scudato'); return; }
    this.hp -= danno; this.lampo = 0.55; const l = inLocale(this.b, this.pos, p, this.scala), m = { generatore: 6, incrT: 1.6, torretta: 1.6, nodo: 1.6, lancia: 2, accoppiatore: 3, nucleo: 3 }[this.tipo] || 1.5;
    if (this.piaghe.length < 5 || caso() < 0.2) { if (this.piaghe.length >= 5) this.piaghe.shift(); this.piaghe.push({ l, f: caso(0.6, 1) }); }
    const q = this.brucia; if (!q) this.brucia = [...l, m * 0.75]; else { const k = 0.25; for (let i = 0; i < 3; i++) q[i] = lerp(q[i], l[i], k); q[3] = min(q[3] + m * 0.1, m * 1.9); }
    g.sc.scintille(p, this.vel, 5, 0.8); g.sc.p(2, p, this.vel, 0.1, 2.2, 1, [5, 3, 1.4]); g.sc.fiamma(p, this.vel, 0.9); g.au.suona('colpo', g.suonoDa(p));
    if (!this.fisso && caso() < 0.35) g.rottame(p, V.piu(this.vel, V.caso(12)), caso(0.25, 0.6), true);
    if (this.hp <= 0) this.muori(p, d);
  }
  muori(p, d = [0, 0, 1]) {
    const { g } = this; this.stato = 'cade'; g.abbattuto(this);
    if (this.fisso) { this.stato = 'rotto'; const c = this.centro, k = this.tipo === 'generatore' ? 9 : this.tipo === 'nucleo' ? 26 : this.tipo === 'accoppiatore' ? 8 : 2.4; g.sc.scoppio(c, k); g.au.suona(k > 4 ? 'grande' : 'scoppio', g.suonoDa(c)); for (let i = 0; i < 7; i++) g.rottame(c, V.piu(V.caso(caso(8, 30)), this.b.u, 12), caso(0.5, 1.6) * (k > 4 ? 2.4 : 1), true); this.hp = 0; return; }
    // Fuori controllo: ruota attorno al lato colpito, brucia, perde quota
    this.stato = 'cade'; this.tc = 0; const l = inLocale(this.b, this.pos, p); this.giro = (l[0] > 0 ? 1 : -1) * caso(3, 6.5); this.perso = l[0] > 0 ? 'S' : 'D'; g.rottame(this.pos, V.piu(V.piu(this.vel, this.b.r, l[0] > 0 ? -16 : 16), V.caso(6)), this.scala, true, this.tipo + this.perso, this.b); this.asse = V.norm(V.piu(this.b.f, V.caso(0.35))); this.vel = V.piu(this.vel, d, 9);
    g.sc.scoppio(p, 0.8, this.vel); g.au.suona('scoppio', g.suonoDa(p)); for (let i = 0; i < 4; i++) g.rottame(p, V.piu(this.vel, V.caso(16)), caso(0.5, 1.1), true);
  }
  schianto(n = [0, 1, 0]) { const { g } = this; this.stato = 'fine'; g.sc.scoppio(this.pos, this.tipo === 'pesante' ? 3.6 : 2.5, V.per(this.vel, 0.15)); g.au.suona('scoppio', g.suonoDa(this.pos)); for (let i = 0; i < 9; i++) g.rottame(this.pos, V.piu(V.piu(V.per(this.vel, 0.25), V.caso(18)), n, 14), caso(0.4, 1.4), i < 5); g.fuochi.push({ p: this.pos, n, t: 0, d: 7 }); if (V.dist(this.pos, g.nave.pos) < 45) g.sc.trema = max(g.sc.trema, 0.6); }
  caduta(dt) {
    const { g } = this, giu = g.giu(this.pos, this); this.tc += dt; this.vel = V.piu(V.per(this.vel, exp(-0.12 * dt)), giu, (g.per && !g.aperto ? 34 : 42) * dt); this.pos = V.piu(this.pos, this.vel, dt);
    this.b = giraTerna(this.b, this.asse, this.giro * dt); const naso = V.norm(V.piu(this.b.f, V.norm(this.vel), 1.1 * dt)); { const u = V.piu(this.b.u, naso, -V.dot(this.b.u, naso)); this.b = terna(naso, u); }
    if (caso() < dt * 1.4) { const p = this.punto(); g.sc.scoppio(p, 0.55, this.vel); }
    const u = g.urtoAmbiente(this.pos, 2.5, this); if (u) return this.schianto(u); if (this.tc > (g.aperto ? 3.4 : 6)) this.schianto(V.per(giu, -1));
  }
  punto() { const q = this.piaghe.length ? this.piaghe[caso(this.piaghe.length) | 0].l : [0, 0, 0]; return inMondo(this.b, this.pos, q, this.scala); }
  fumi(dt) { // fuoco e fumo escono dai punti colpiti
    const { g } = this, vicino = V.dist(this.pos, g.nave.pos); if (!this.piaghe.length || vicino > 420) return; const morto = this.stato !== 'vivo', gr = { generatore: 4, nucleo: 3, accoppiatore: 2 }[this.tipo] || 1;
    for (const q of this.piaghe) { const k = (morto ? 34 : 13 * (1 - this.hp / this.hpMax) + 5) * q.f * dt / (this.fisso ? 1.6 : 1); if (caso() < k) g.sc.fiamma(inMondo(this.b, this.pos, q.l, this.scala), V.per(this.vel, this.fisso ? 0 : 0.72), (morto ? 1.3 : 0.8) * gr); if (caso() < k * 0.55) g.sc.fumo(inMondo(this.b, this.pos, q.l, this.scala), V.per(this.vel, 0.5), (morto ? 1.25 : 0.8) * gr); }
    if (morto && !this.fisso) g.sc.lampada(this.pos, 7, [3, 1.1, 0.25]);
  }
  passo(dt) {
    this.t += dt; this.lampo *= exp(-12 * dt); this.fumi(dt); if (this.stato === 'cade') return this.caduta(dt); if (this.stato !== 'vivo') return;
    const p0 = this.pos; if (this.ia) this.ia(this, dt); if (!this.fisso && dt > 0) { const v = V.per(V.meno(this.pos, p0), 1 / dt); this.vel = V.mix(this.vel, v, cl(dt * 12)); }
    if (this.tipo === 'torretta' || this.tipo === 'incrT') this.torretta(dt); if (this.tipo === 'lancia') this.lanciatore(dt);
  }
  torretta(dt) {
    const { g } = this, c = this.centro, D = V.dist(c, g.nave.pos); if (this.spento || !g.bersagliabile(this, D, 330)) return; const m = g.anticipo(c, 150, this.err ||= V.caso(1)), q = V.norm(V.meno(m, c)); const s = V.dot(q, this.b.u); this.mirab = V.norm(V.mix(this.mirab, s > -0.12 ? q : this.mirab, cl(dt * 5)));
    if ((this.ric -= dt) <= 0 && V.dot(this.mirab, q) > 0.98) { this.raff = (this.raff || 0) + 1; this.ric = this.raff % 3 ? 0.17 : caso(1.3, 2) * g.dif.cad; if (this.raff % 3 === 0) this.err = V.caso(1); g.sparaN(V.piu(c, this.mirab, 4.4 * this.scala), this.mirab, 150, 11); }
  }
  lanciatore(dt) { const { g } = this, c = this.centro, D = V.dist(c, g.nave.pos); if (this.spento || !g.bersagliabile(this, D, 380) || D < 60) return; if ((this.ric -= dt) <= 0) { this.ric = caso(4, 5.5) * g.dif.cad; g.missileN(V.piu(c, this.b.u, 2), V.norm(V.piu(this.b.u, V.norm(V.meno(g.nave.pos, c)), 0.7))); } }
  disegna(sc) {
    const o = { lampo: this.lampo, brucia: this.brucia, tinta: this.stato === 'rotto' ? [0.35, 0.33, 0.32] : undefined, emi: this.stato === 'rotto' ? 0 : 1, brace: this.stato === 'rotto' ? 0.5 : 1 }, { pos, b } = this, s = this.scala;
    switch (this.tipo) {
      case 'caccia': case 'pesante': for (const q of '0SD') if (q !== this.perso) sc.metti(this.tipo + q, b, pos, s, o); break;
      case 'torretta': case 'incrT': { sc.metti('base', b, pos, s, o); if (this.stato === 'vivo') sc.metti('testa', terna(this.mirab, b.u), this.centro, s, { lampo: this.lampo, brucia: this.brucia && [this.brucia[0], this.brucia[1] - 1.6, this.brucia[2], this.brucia[3]], emi: this.spento ? 0 : 1 }); break; }
      case 'lancia': sc.metti('lancia', b, pos, s, { ...o, emi: this.spento ? 0 : o.emi }); break;
      case 'nodo': sc.metti('nodo', b, pos, s, { ...o, emi: o.emi * (1 + 0.5 * sin(this.t * 5)) }); if (this.vivo) sc.lampada(this.centro, 9, [2, 0.8, 0.12]); break;
      case 'generatore': sc.metti('generatore', b, pos, s, o); if (this.vivo) sc.lampada(this.centro, 30, [2, 0.8, 0.12]); break;
      case 'accoppiatore': sc.metti('accoppiatore', b, pos, s, { ...o, emi: o.emi * (1 + 0.4 * sin(this.t * 6)) }); break;
      case 'nucleo': { const k = 1 + 0.05 * sin(this.t * 9); if (this.vivo) sc.metti('nucleo', b, pos, 10 * s * k, { lampo: this.lampo * 0.3, brucia: null, emi: 0.8 + 0.5 * (1 - this.hp / this.hpMax) + 0.2 * sin(this.t * 13) });  break; }
    }
    if (!this.fisso && this.vivo) { const c = inMondo(b, pos, [0, 0, (this.tipo === 'pesante' ? -3.6 : -1.9) * s]); sc.scia(c, V.piu(c, b.f, -(this.tipo === 'pesante' ? 4.4 : 3)), 0.5, [3.4, 0.35, 0.12]); }
  }
}

// ---- Comportamenti su binario: posizione relativa alla nave (ds avanti, x, y in frazioni della sezione)
const suBinario = (e, ds, x, y, versoNave, dt, incl = 0) => { const { g } = e, q = g.per.a(g.nave.s + ds), k = g.campo(q.sz), p = V.piu(V.piu(q.p, q.r, x * k[0]), q.u, y * k[1]), f = versoNave ? V.per(q.f, -1) : q.f; e.pos = p; e.ds = ds; const d = e.fPrima ? V.mix(e.fPrima, f, cl(dt * 5)) : f; e.fPrima = V.lun(d) < 0.05 ? V.piu(f, q.r, 0.2) : d; e.b = rolla(terna(e.fPrima, q.u), versoNave ? -incl : incl); };
const raffica = (e, dt, da = 60, a = 300, n = 3) => { const { g } = e; if (e.ds < da || e.ds > a) return; if ((e.ric -= dt) <= 0) { e.raff = (e.raff || 0) + 1; e.ric = e.raff % n ? 0.14 : caso(1.1, 1.9) * g.dif.cad; if (e.raff % n === 1) e.err = V.caso(1); const p = inMondo(e.b, e.pos, [e.raff % 2 ? 0.62 : -0.62, -0.95, 2.2]); g.sparaN(p, V.norm(V.meno(g.anticipo(p, 165, e.err || [0, 0, 0]), p)), 165, 9); } };
export const IA = {
  // Arriva di fronte, serpeggia e sfila via
  frontale: ({ x, y, v = 95, onda = 0.3, da = 520 }) => { let ds = da; const f = caso(TAU); return (e, dt) => { ds -= v * dt; const a = e.t * 1.5 + f; suBinario(e, ds, x + onda * sin(a), y + onda * 0.6 * cos(a * 1.3), true, dt, onda * 2 * cos(a)); raffica(e, dt); if (ds < -25) e.stato = 'via'; }; },
  // Sorpassa da dietro, resta sotto tiro, poi si gira e attacca
  sorpasso: ({ x, y, resta = 4, lato = 1 }) => { let ds = -30, fase = 0; const f = caso(TAU); return (e, dt) => { const a = e.t * 1.25 + f; if (fase === 0) { ds += (165 - ds) * dt * 0.95 + 14 * dt; if (e.t > resta) fase = 1; } else if (fase === 1) { ds += 26 * dt; if (e.t > resta + 1.1) fase = 2; } else ds -= 110 * dt; const am = fase === 2 ? 0.25 : 0.42; suBinario(e, ds, x * liscio(-30, 60, ds) + lato * 1.1 * (1 - liscio(-30, 40, ds)) * (fase ? 0 : 1) + am * sin(a), y + am * 0.6 * cos(a * 1.4), fase === 2, dt, am * 2.4 * cos(a)); if (fase === 2) raffica(e, dt, 40); if (ds < -30 && fase === 2) e.stato = 'via'; }; },
  // Si mette in coda e spara da dietro. Con la manovra diversiva, o quando si stanca, finisce davanti
  inseguitore: ({ x, y, resta = 10 }) => { let ds = -210, tf = 0; const f = caso(TAU); return (e, dt) => { const { g } = e, a = e.t * 1.1 + f; if (!tf) { ds = verso(ds, -52, 0.9 * dt); if (e.superato || e.t > resta) tf = 0.01; if (ds > -95 && (e.ric -= dt) <= 0) { e.raff = (e.raff || 0) + 1; e.ric = e.raff % 3 ? 0.15 : caso(1, 1.7) * g.dif.cad; if (e.raff % 3 === 1) e.err = V.caso(1.6); const p = inMondo(e.b, e.pos, [e.raff % 2 ? 0.62 : -0.62, -0.95, 2.2]); if (g.inVolo && g.tAtto > 2) g.sparaN(p, V.norm(V.meno(g.anticipo(p, 230, e.err), p)), 230, 7); } } else { tf += dt; ds += tf < 5.5 ? (150 - ds) * dt * 1.25 + 12 * dt : 90 * dt; } suBinario(e, ds, x + 0.22 * sin(a), y + 0.16 * cos(a * 1.4), false, dt, 0.7 * cos(a)); if (ds > 560) e.stato = 'via'; }; },
  // Il pesante tiene la distanza e lancia missili
  assalto: ({ x, y, dist = 210, resta = 14 }) => { let ds = 620; const f = caso(TAU); let mi = 2.2; return (e, dt) => { const via = e.t > resta; ds = via ? ds - 80 * dt : verso(ds, dist, 1.1 * dt); const a = e.t * 0.7 + f; suBinario(e, ds, x + 0.4 * sin(a), y + 0.25 * cos(a * 1.4), true, dt, 0.5 * cos(a)); raffica(e, dt, 60, 300, 4); if (ds < 330 && (mi -= dt) <= 0 && !via) { mi = caso(3.6, 5) * e.g.dif.cad; e.g.missileN(inMondo(e.b, e.pos, [segno() * 3, -0.8, 3]), e.b.f); } if (ds < -30) e.stato = 'via'; }; },
  // Volo libero: insegue, spara in avvicinamento, si sgancia, evita la superficie
  libero: ({ vel = 88 } = {}) => { let fase = 'attacco', tf = 0, meta = null, incl = 0; return (e, dt) => {
    const { g } = e, n = g.nave.pos, d = V.meno(n, e.pos), D = V.lun(d), sala = g.reatt, su = sala ? [0, 1, 0] : normale(e.pos), alt = sala ? 200 : altezza(e.pos); tf -= dt; if (e.superato > 0) { e.superato -= dt; const f = V.norm(V.mix(e.b.f, V.norm(V.piu(g.nave.b.f, su, 0.12)), cl(4 * dt))); e.b = terna(f, su); e.pos = V.piu(e.pos, f, vel * 1.7 * dt); if (alt < 40) e.pos = V.piu(e.pos, su, 40 * dt); fase = 'via'; tf = 1.2; meta = V.piu(V.piu(g.nave.pos, g.nave.b.f, 420), su, 40); return; }
    if (fase === 'attacco' && (D < 48 || tf < -9)) { fase = 'via'; tf = caso(1.8, 3); meta = V.piu(V.piu(e.pos, V.caso(200)), su, 70); } else if (fase === 'via' && tf < 0) fase = 'attacco';
    let q = V.norm(fase === 'attacco' ? V.meno(g.anticipo(e.pos, 220, [0, 0, 0]), e.pos) : V.meno(meta, e.pos)); if (alt < 95) q = V.norm(V.piu(q, su, liscio(95, 40, alt) * 2.2)); if (alt > 420) q = V.norm(V.piu(q, su, -0.8)); if (sala) { const w = spintaSala(V.piu(e.pos, e.b.f, 55)); if (V.lun(w) > 0.05) q = V.norm(V.piu(q, w, 1.6)); }
    const f0 = e.b.f, giro = V.croce(f0, q), an = Math.asin(cl(V.lun(giro))), mass = (1.05 + g.dif.liv * 0.18 + (sala ? 0.5 : 0)) * dt; let f = f0; if (an > 1e-3 || V.dot(f0, q) < 0) f = V.gira(f0, V.norm(V.lun(giro) > 1e-3 ? giro : e.b.u), min(V.dot(f0, q) < 0 ? PI : an, mass));
    incl = verso(incl, cl(-V.dot(giro, su) * 2, -1.2, 1.2), 3 * dt); e.b = rolla(terna(f, su), incl); e.pos = V.piu(e.pos, f, (fase === 'via' ? vel * 1.15 : vel) * dt); if (alt < 7) e.pos = V.piu(e.pos, su, 7 - alt); if (sala) { const N = urtoSala(e.pos, 5); if (N) { e.pos = V.piu(e.pos, N, 3); e.b = terna(V.piu(e.b.f, N, max(0, -V.dot(e.b.f, N)) * 1.2), su); } }
    if (fase === 'attacco' && D < 260 && D > 40 && V.dot(f, V.per(d, 1 / D)) > 0.965) { e.ds = 100; raffica(e, dt, 0, 1e3, e.tipo === 'pesante' ? 4 : 3); } if (e.tipo === 'pesante') { e.mi = (e.mi ?? 3) - dt; if (e.mi <= 0 && D < 320 && V.dot(f, V.per(d, 1 / D)) > 0.85) { e.mi = caso(5, 7) * g.dif.cad; g.missileN(inMondo(e.b, e.pos, [3, -0.8, 3]), f); } }
  }; }
};
