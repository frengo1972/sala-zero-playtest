// Regole comuni: nave, armi, proiettili, danni, punti, camera. Gli atti stanno in atti.js.
import { V, terna, rolla, giraTerna, inMondo, segPunto, caso, cl, liscio, verso, sin, cos, tan, abs, max, min, exp, PI, TAU } from './mat.js';
import { dentro, nebbiaDi } from './tunnel.js';
import { altezza, normale } from './nemici.js';
import { STAZ, TRINCEA } from './modelli.js';
import { ATTI } from './atti.js';
import { SALA, urtoSala, spintaSala } from './reattore.js';
export const DIFF = [
  { nome: 'CADETTO', liv: 0, dmg: 0.6, cad: 1.5, mira: 0.55, err: 8, aiuto: 0.050, viv: 0.75 },
  { nome: 'PILOTA', liv: 1, dmg: 1.1, cad: 0.9, mira: 0.88, err: 3.8, aiuto: 0.030, viv: 1 },
  { nome: 'ASSO', liv: 2, dmg: 1.45, cad: 0.72, mira: 1, err: 2.2, aiuto: 0.016, viv: 1.22 }
];
const VCOLPO = 540, MARCE = [0.58, 1, 1.45]; // lenta, crociera, veloce
export class Gioco {
  constructor(sc, au, cmd) { Object.assign(this, { sc, au, cmd, stato: 'menu', t: 0, livello: 1, cam: { pos: [0, 0, 0], ...terna([0, 0, 1]), fov: 1.15 } }); this.polvere = Array.from({ length: 70 }, () => V.caso(60)); this.svuota(); this.nave = this.nuovaNave(); }
  get dif() { return DIFF[this.livello]; } get inVolo() { return this.stato === 'volo'; }
  nuovaNave() { return { pos: [0, 0, 0], b: terna([0, 0, 1]), vel: [0, 0, 0], s: 0, x: 0, y: 0, vx: 0, vy: 0, v: 75, th: 0, scudo: 100, scafo: 100, danno: 9, calore: 0, attesa: 0, bloccata: false, tiro: 0, canna: 0, missili: 4, conta: 0, marcia: 1, div: null, cdDiv: 0, rischio: 0, giro: null, cdGiro: 0, inv: 1.5, lampo: 0, incl: 0, piaghe: [], auto: 0 }; }
  svuota() { this.nemici = []; this.colpi = []; this.colpiN = []; this.missiliG = []; this.missiliN = []; this.rottami = []; this.fuochi = []; this.agganci = []; this.scritte = []; this.quasi = null; this.anticipoMira = null; this.O = null; this.incr = []; this.batt = null; this.scogli = []; this.dopo = []; this.suolo = null; }
  // --- partita
  inizia(i, nuova = true) {
    if (this.pareti) this.pareti.libera(); this.pareti = null; this.svuota(); this.sc.pulisci(); this.nave = this.nuovaNave(); this.per = null; this.aperto = false; this.reatt = false; this.mancati = 0; this.cmd.marcia = 1; this.cmd.azzera(); this.cmd.centra();
    if (nuova) this.conto = { punti: 0, sparati: 0, aSegno: 0, abbattuti: 0, nodi: 0, nodiTot: 0, colpiti: 0, inizio: i, t: 0 }; this.cont0 = { ...this.conto }; this.combo = 1; this.tCombo = 0; this.passaA(i, true); this.stato = 'volo';
  }
  riprova() { this.conto = { ...this.cont0 }; const i = this.iAtto, m = this.mancati; const c = this.conto; this.inizia(i, false); this.conto = c; this.mancati = m; if (i === 3) this.atto.prepara(this, true); }
  passaA(i, secco) { this.iAtto = i; this.atto = ATTI[i](); this.tAtto = 0; this.cont0 = { ...this.conto }; const m = this.mancati; this.atto.prepara(this, secco); this.mancati = m; this.nave.inv = 2; this.sullAtto?.(i); if (secco) this.cameraSubito = true; }
  dopoCirca(t, f) { this.dopo.push({ t, f }); }
  // --- aiuti
  scritta(x, k = '#ffe08a', y = 0.3, s = 20, d = 1.5) { this.scritte = this.scritte.filter(q => q.y !== y); this.scritte.push({ x, k, y, s, d, t: 0 }); }
  avviso(id) { const m = { scudato: this.reatt ? 'GUSCIO CHIUSO · ' + (this.nemici.some(e => e.vivo && e.tipo === 'accoppiatore') ? 'PRIMA GLI ACCOPPIATORI' : 'ATTENDI CHE SI APRA') : 'SCUDO ATTIVO · DISTRUGGI PRIMA LE TORRETTE' }[id]; if (m && !(this.tAvv > this.t)) { this.tAvv = this.t + 3; this.scritta(m, '#ffb04a', 0.36, 14, 2); } }
  punti(n, p) { this.conto.punti += Math.round(n * this.combo * [0.7, 1, 1.4][this.livello]); }
  suonoDa(p) { const d = V.meno(p, this.cam.pos), D = V.lun(d); return { pan: cl(V.dot(d, this.cam.r) / (D + 20) * 1.2, -1, 1), dist: D }; }
  giu(p, e) { return this.per && !this.aperto ? V.per(this.per.a(e?.s ?? this.nave.s).u, -1) : this.per || this.reatt ? [0, -1, 0] : V.per(normale(p), -1); }
  campo(sz) { return [max(6, sz.w - 6), max(5, sz.h - 6)]; }
  urtoAmbiente(p, r, e) {
    if (this.reatt) return urtoSala(p, r);
    if (this.per && !this.aperto) { const l = this.per.locale(e.s ?? this.nave.s + (e.ds || 0), p); e.s = l.s; if (dentro(l.sz, l.x, l.y) > r) return null; const q = this.per.a(l.s); return V.norm(V.piu(V.per(q.r, -l.x), q.u, -l.y)); }
    for (const c of this.incr) { if (c.stato === 'rotto') continue; const d = V.meno(p, c.pos), x = V.dot(d, c.b.r), y = V.dot(d, c.b.u), z = V.dot(d, c.b.f); if (abs(z) < 92 && abs(x) < 14 - z * (z < 0 ? 0.15 : 0.1) + r && abs(y) < 11 + r) return V.per(c.b.u, y < 0 ? -1 : 1); }
    if (!this.per) { if (altezza(p) < r + 4 || this.suolo?.ostacolo(p, r)) return normale(p); } return null;
  }
  rottame(p, v, s, fuoco, n, b) { if (this.rottami.length > 160) this.rottami.shift(); this.rottami.push({ n: n || 'rottame' + (caso(4) | 0), p, v, s, b: b || terna(V.caso(1)), k: V.caso(1), w: caso(3, 12), t: 0, d: caso(1.6, 3.4), fuoco }); }
  bersagliabile(e, D, m) { return this.inVolo && D < m && this.tAtto > 2 && (!this.per || this.aperto || e.s - this.nave.s > 26); }
  anticipo(p, v, err) {
    const n = this.nave, d = this.dif; let q = n.pos; for (let i = 0; i < 2; i++) { const t = V.dist(p, q) / v * d.mira; q = this.per ? this.per.punto(n.s + n.v * t, n.x + n.vx * t * 0.6, n.y + n.vy * t * 0.6) : V.piu(n.pos, n.vel, t); } return V.piu(q, err, d.err * (0.4 + V.dist(p, n.pos) / 220));
  }
  sparaN(p, d, v, danno) { this.colpiN.push({ p, v: V.per(d, v), t: 0, danno, s: this.per ? this.nave.s : 0 }); this.sc.p(2, p, [0, 0, 0], 0.08, 2.4, 1.2, [0.7, 5, 1]); this.au.suona('laserN', this.suonoDa(p)); }
  missileN(p, d) { this.missiliN.push({ pos: p, f: d, v: 34, t: 0, s: this.nave.s, vivo: true }); this.au.suona('missile', this.suonoDa(p)); }
  bersagli() { return this.nemici.filter(e => e.vivo); }
  obiettivi() { return this.atto?.obiettivi?.(this) || []; }
  abbattuto(e) {
    const c = this.conto; c.abbattuti++; this.punti(e.punti); this.tCombo = 6; const n = this.nave; if (++n.conta % 3 === 0 && n.missili < 4) { n.missili++; } if (this.combo < 8) this.combo++;
    if (e.tipo === 'pesante') this.cura(10); if (e.tipo === 'nodo') { c.nodi++; this.cura(12); } if (e.tipo === 'generatore') this.cura(30); this.atto?.abbattuto?.(this, e);
    if (!e.fisso) this.scritta((e.tipo === 'pesante' ? 'PESANTE' : 'CACCIA') + ' ABBATTUTO  ×' + this.combo, '#ffd27a', 0.27, 15, 0.9);
  }
  cura(n) { const k = this.nave; if (k.scafo < 100) { k.scafo = min(100, k.scafo + n); this.au.suona('bonus'); } }
  danno(d, da, tipo = 'colpo') {
    const n = this.nave; if (!this.inVolo || n.inv > 0) return false; if (tipo === 'colpo' && (n.giro || n.div)) { this.sc.scintille(n.pos, n.vel, 8, 0.8, [1, 4, 6]); this.punti(15); return false; }
    d *= this.dif.dmg; n.danno = 0; n.lampo = 0.7; this.conto.colpiti++; this.sc.trema = max(this.sc.trema, 0.25 + d * 0.02); this.sc.velo = [0.9, 0.12, 0.05, min(0.75, 0.25 + d * 0.014)];
    const p = min(n.scudo, d); n.scudo -= p; d -= p; if (p) { this.au.suona('scudo'); this.sc.p(4, n.pos, n.vel, 0.35, 6, 7.5, [0.3, 1.6, 2.6]); } if (d > 0) { n.scafo -= d; this.au.suona('danno'); if (n.piaghe.length < 4) n.piaghe.push([caso(-3, 3), caso(0, 0.6), caso(-2.4, 1.5)]); } if (tipo !== 'colpo') n.inv = 1; if (this.atto.immortale) n.scafo = max(n.scafo, 12);
    if (n.scafo <= 0) { n.scafo = 0; this.stato = 'morto'; this.tMorte = 0; this.au.suona('scoppio'); this.sc.scoppio(n.pos, 1.4, n.vel); n.asse = V.norm(V.piu(n.b.f, V.caso(0.4))); this.cmd.azzera(); } return true;
  }
  // --- fotogramma
  passo(dt) {
    this.t += dt; const { sc, cmd, nave: n } = this; sc.passo(dt); sc.trema *= exp(-3.2 * dt); sc.velo[3] *= exp(-4 * dt);
    if (this.inVolo || this.stato === 'morto') {
      this.tAtto += dt; this.conto.t += dt; this.batt?.passo(dt); for (const q of this.dopo) q.t -= dt; const ora = this.dopo.filter(q => q.t <= 0); this.dopo = this.dopo.filter(q => q.t > 0); for (const q of ora) q.f();
      const c = cmd.leggi(dt, !this.per); this.ing = c; if (this.stato === 'morto') this.caduta(dt); else { this.muovi(dt, c); this.atto.passo(this, dt); if (this.inVolo) this.armi(dt, c); }
      for (const e of this.nemici) e.passo(dt); this.nemici = this.nemici.filter(e => e.stato !== 'via' && e.stato !== 'fine' && !(this.per && e.fisso && e.s < n.s - 60)); this.proiettili(dt); this.missili(dt); if ((this.tCombo -= dt) < 0) this.combo = 1;
      for (const q of this.scritte) q.t += dt; this.scritte = this.scritte.filter(q => q.t < q.d);
    } else if (this.stato === 'film') this.film(dt);
    for (const r of this.rottami) { r.t += dt; const g = this.reatt || this.per || this.nemici.length ? this.giu(r.p, r) : [0, 0, 0]; r.v = V.piu(r.v, g, 20 * dt); r.p = V.piu(r.p, r.v, dt); r.b = { r: V.gira(r.b.r, r.k, r.w * dt), u: V.gira(r.b.u, r.k, r.w * dt), f: V.gira(r.b.f, r.k, r.w * dt) }; if (r.fuoco && caso() < dt * 16 * (1 - r.t / r.d)) sc.fiamma(r.p, V.per(r.v, 0.4), 0.45 * min(2, r.s + 0.4)); } this.rottami = this.rottami.filter(r => r.t < r.d);
    for (const f of this.fuochi) { f.t += dt; const k = 1 - f.t / f.d; if (V.dist(f.p, this.cam.pos) < 420) { if (caso() < dt * 14 * k) sc.fiamma(V.piu(f.p, V.caso(1.5)), V.per(f.n, 5), 1.9); if (caso() < dt * 7 * k) sc.fumo(f.p, V.per(f.n, 9), 2); } } this.fuochi = this.fuochi.filter(f => f.t < f.d); this.camera(dt);
  }
  muovi(dt, c) {
    const n = this.nave; n.inv -= dt; n.cdGiro -= dt; n.cdDiv -= dt; n.danno += dt; n.lampo *= exp(-8 * dt); if (n.danno > 4) n.scudo = min(100, n.scudo + 13 * dt);
    for (const e of c.ev) { if (e.startsWith('avvita') && n.cdGiro <= 0 && !n.giro) { const d = e === 'avvitaS' ? -1 : e === 'avvitaD' ? 1 : c.guida[0] < 0 ? -1 : 1; n.giro = { t: 0, d }; n.cdGiro = 1.7; this.au.suona('avvita'); for (const m of this.missiliN) if (V.dist(m.pos, n.pos) < 95) m.perso = true; } if (e === 'orbita') n.auto = 1.6; if (e === 'diversivo') this.diversivo(); }
    if (n.giro && (n.giro.t += dt / 0.55) >= 1) n.giro = null; const sp = n.giro ? n.giro.d * sin(n.giro.t * PI) : 0;
    const mr = this.atto.turboFisso ? 1 : c.marcia, tu = mr === 2; if (mr > n.marcia) this.au.suona('turbo'); n.marcia = mr; if (n.div && (n.div.t += dt / 1.35) >= 1) n.div = null; const dv = n.div ? sin(n.div.t * PI) : 0, vb = this.atto.vel || 75; n.v = verso(n.v, vb * MARCE[mr] * (1 - 0.72 * dv), (n.div ? 7 : 3) * dt); n.beccheggio = dv * 1.05; n.turbo = verso(n.turbo || 0, tu || this.atto.turboFisso ? 1 : 0, 5 * dt);
    const p0 = n.pos; let incl = 0;
    if (this.per) {
      n.s += n.v * dt; const q = this.per.a(n.s), { sz } = q, lx = sz.w - 3.7, ly = sz.h - 3.4; let tx = c.guida[0] * lx, ty = c.guida[1] * ly; const vm = 50; n.vx = verso(n.vx, cl((tx - n.x) * 6.5, -vm, vm) + sp * 62, 11 * dt); n.vy = verso(n.vy, cl((ty - n.y) * 6.5, -vm, vm) + dv * 26, 11 * dt); n.x += n.vx * dt; n.y += n.vy * dt;
      n.x = cl(n.x, -lx, lx); n.y = cl(n.y, -ly, ly); const m = dentro(sz, n.x, n.y); if (!this.aperto && m < 3) { const k = (3 - m) * 0.72; n.x -= Math.sign(n.x) * k; n.y -= Math.sign(n.y) * k; }
      n.pos = V.piu(V.piu(q.p, q.r, n.x), q.u, n.y); incl = cl(n.vx * 0.021, -1, 1); n.b = terna(V.piu(V.piu(V.per(q.f, 75), q.r, n.vx * 0.55), q.u, n.vy * 0.6), q.u); this.quadro = q;
    } else if (this.reatt) {
      incl = this.voloSala(dt, c, sp, dv);
    } else {
      const su = normale(n.pos), alt = altezza(n.pos) - (abs(n.pos[1]) < TRINCEA.w - 1 && abs(n.b.f[1]) > 0.55 && V.lun(n.pos) > STAZ.a ? TRINCEA.h : 0); let gx = c.guida[0], gy = c.guida[1], f = n.b.f; if (n.auto > 0) { n.auto -= dt; const o = this.obiettivi()[0]; gy = cl(-n.th * 1.5 + (o ? (V.dot(V.norm(V.meno(o.p, n.pos)), su) > 0.3 ? 0.3 : 0) : 0), -1, 1); if (o) { const d = V.norm(V.meno(o.p, n.pos)), h = V.norm(V.piu(d, su, -V.dot(d, su))), x = V.dot(h, n.b.r), z = V.dot(h, n.b.f); gx = cl(Math.atan2(x, z) * 1.8, -1.3, 1.3); } }
      f = V.gira(f, su, -gx * 1.55 * dt); n.th += gy * 1.35 * dt; if (abs(gy) < 0.08) n.th *= exp(-0.5 * dt); n.th = cl(n.th, -1.25, 1.25); const aiuto = [1, 0.5, 0.18][this.livello]; if (alt < 60 && n.auto <= 0) n.th = max(n.th, verso(n.th, liscio(60, 10, alt) * 0.7 - 0.25 * liscio(10, 60, alt) * 3, 3.2 * aiuto * dt)); if (n.auto > 0 && alt < 70) n.th = max(n.th, verso(n.th, 0.5, 4 * dt)); if (alt > 380) n.th = min(n.th, verso(n.th, -0.35, liscio(380, 560, alt) * 4 * dt));
      const h = V.norm(V.piu(f, su, -V.dot(f, su))); f = V.piu(V.per(h, cos(n.th)), su, sin(n.th)); n.b = terna(f, su); n.pos = V.piu(V.piu(V.piu(n.pos, f, n.v * dt), n.b.r, sp * 40 * dt), su, dv * 34 * dt); incl = gx * 0.95; n.alt = alt;
      if (abs(n.pos[1]) < TRINCEA.w + 3 && V.lun(n.pos) < STAZ.a + 2) { const y = n.pos[1], l = TRINCEA.w - 3.5; if (abs(y) > l) { n.pos = [n.pos[0], Math.sign(y) * l, n.pos[2]]; this.sc.scintille(V.piu(n.pos, [0, Math.sign(y) * 3, 0]), n.vel, 4, 0.8); this.danno(9, n.pos, 'urto'); const s = normale(n.pos), v = n.b.f; n.b = terna(V.piu([v[0], v[1] * exp(-9 * dt), v[2]], s, 0.6 * dt), s); if (abs(v[1]) > 0.6) n.th = max(n.th, 0.6); } } // contro il fianco: si raddrizza lungo la gola, o risale se la attraversa
      this.impatto(dt);
    }
    n.incl = verso(n.incl, incl, 7 * dt); n.vel = dt > 0 ? V.per(V.meno(n.pos, p0), 1 / dt) : n.vel; if (V.lun(n.vel) > 400) n.vel = V.per(n.b.f, n.v); n.vis = rolla(n.beccheggio > 0.01 ? giraTerna(n.b, n.b.r, n.beccheggio) : n.b, n.incl + (n.giro ? n.giro.d * TAU * liscio(0, 1, n.giro.t) : 0));
    if (this.O) this.ostacoli(dt); for (const r of this.scogli) { r.b = { r: V.gira(r.b.r, r.k, r.w * dt), u: V.gira(r.b.u, r.k, r.w * dt), f: V.gira(r.b.f, r.k, r.w * dt) }; if (!r.preso && V.dist(r.p, n.pos) < r.s * 0.95 + 1.6) { r.preso = true; if (this.danno(30, r.p, 'urto')) this.sc.scoppio(n.pos, 1, V.per(n.vel, 0.6)); } }
    for (const p of n.piaghe) if (n.scafo < 65 && caso() < dt * (n.scafo < 35 ? 22 : 9)) { const q = inMondo(n.vis, n.pos, p); this.sc.fumo(q, V.per(n.vel, 0.8), 0.45); if (n.scafo < 35) this.sc.fiamma(q, V.per(n.vel, 0.9), 0.4); }
  }
  // Dentro il reattore: volo libero come fuori, con pareti tutt'intorno e un aiuto che piega la rotta prima dell'urto
  voloSala(dt, c, sp, dv) {
    const n = this.nave, su = [0, 1, 0], k = [1, 0.65, 0.32][this.livello]; let gx = c.guida[0], gy = c.guida[1], f = n.b.f;
    if (n.auto > 0) { n.auto -= dt; const o = this.obiettivi()[0]; if (o) { const d = V.norm(V.meno(o.p, n.pos)); gx = cl(Math.atan2(V.dot(d, n.b.r), V.dot(d, V.norm([f[0], 0, f[2]]))) * 1.8, -1.3, 1.3); gy = cl((Math.asin(cl(d[1], -1, 1)) - n.th) * 2, -1, 1); } }
    const w = spintaSala(V.piu(n.pos, f, n.v * 0.55)), l = V.lun(w); if (l > 0.05) { const z = V.dot(w, f) / l, x = V.dot(w, n.b.r) / l; if (z < 0.25) { const s = abs(x) < 0.2 ? n.lato ||= x < 0 ? -1 : 1 : Math.sign(x); gx = cl(gx + s * min(1, l) * 1.5 * k, -1.3, 1.3); } gy = cl(gy + w[1] * k, -1.2, 1.2); } else n.lato = 0;
    f = V.gira(f, su, -gx * 1.55 * dt); n.th = cl(n.th + gy * 1.35 * dt, -1.1, 1.1); if (abs(gy) < 0.08) n.th *= exp(-0.6 * dt); const h = V.norm([f[0], 0, f[2]]); f = V.piu(V.per(h, cos(n.th)), su, sin(n.th)); n.b = terna(f, su); n.pos = V.piu(V.piu(V.piu(n.pos, f, n.v * dt), n.b.r, sp * 40 * dt), su, dv * 30 * dt); n.alt = 200; n.rischio = urtoSala(V.piu(n.pos, f, n.v * 0.8), 4) ? 1 : 0;
    const N = urtoSala(n.pos, 2.6); if (N) {
      const contro = max(0, -V.dot(f, N)) * n.v, forte = contro > 26; if (n.inv <= 0) { if (this.danno(8 + contro * 0.5, n.pos, 'urto') && forte) { this.sc.scoppio(V.piu(n.pos, N, -2), 1.3, V.per(n.vel, 0.3)); this.au.suona('scoppio'); this.scritta('IMPATTO', '#ff6a50', 0.24, 18, 1); } n.inv = forte ? 0.9 : 0.35; this.sc.trema = max(this.sc.trema, forte ? 1 : 0.35); }
      this.sc.scintille(V.piu(n.pos, N, -2), V.per(n.vel, 0.6), forte ? 24 : 5, 1.2); this.au.suona('raschia'); for (let i = 0; i < 14 && urtoSala(n.pos, 2.8); i++) n.pos = V.piu(n.pos, urtoSala(n.pos, 2.8)); f = V.norm(V.piu(f, N, max(0, -V.dot(f, N)) * 1.35)); n.th = Math.asin(cl(f[1], -0.85, 0.85)); n.b = terna(f, su); if (forte) n.v *= 0.7;
    } return gx * 0.95;
  }
  // Contro la corazza: di striscio si raschia e si rimbalza, di petto si perde quasi tutto. Le torri fermano la nave
  impatto(dt) {
    const n = this.nave, u = normale(n.pos), alt = altezza(n.pos), t = this.suolo?.ostacolo(n.pos, 2.2) || 0, av = V.piu(n.pos, n.b.f, n.v * 1.1); n.rischio = altezza(av) < 9 || this.suolo?.ostacolo(av, 3) || this.suolo?.ostacolo(V.piu(n.pos, n.b.f, n.v * 0.55), 3) ? 1 : 0;
    const giu = max(0, -V.dot(n.b.f, u)) * n.v; if (alt >= 5.5 && !t) return; const forte = t || giu > 22;
    if (n.inv <= 0) { if (this.danno(t ? 55 : 10 + giu * 1.1, n.pos, 'urto') && forte) { this.sc.scoppio(V.piu(n.pos, u, -2), 1.3, V.per(n.vel, 0.3)); this.au.suona('scoppio'); } n.inv = forte ? 0.9 : 0.35; this.sc.trema = max(this.sc.trema, forte ? 1.1 : 0.4); if (this.inVolo && forte) this.scritta(t ? 'IMPATTO CON UNA TORRE' : 'IMPATTO CON LA STAZIONE', '#ff6a50', 0.24, 18, 1.2); }
    this.sc.scintille(V.piu(n.pos, u, -2), V.per(n.vel, 0.6), forte ? 26 : 5, 1.2); this.au.suona('raschia'); n.pos = V.piu(n.pos, u, t ? min(t + 1, 90 * dt + 2) : max(0, 5.6 - alt)); n.th = max(n.th, t ? 0.75 : forte ? 0.5 : 0.12); if (forte) n.v *= 0.72;
  }
  // Frenata a cobra con esche: chi insegue ti sorpassa, i missili perdono la scia
  diversivo() {
    const n = this.nave; if (n.cdDiv > 0 || n.div) return; n.div = { t: 0 }; n.cdDiv = 8; this.au.suona('avvita'); this.au.suona('missile'); for (const m of this.missiliN) if (V.dist(m.pos, n.pos) < 260) m.perso = true;
    let k = 0; for (const e of this.nemici) if (!e.fisso && e.vivo && V.dist(e.pos, n.pos) < 380 && V.dot(V.meno(e.pos, n.pos), n.b.f) < 20) { e.superato = 2.8; k++; } for (let i = 0; i < 14; i++) this.sc.p(2, n.pos, V.piu(V.piu(V.per(n.vel, 0.35), n.b.r, (i - 6.5) * 6), n.b.u, caso(-22, 6)), caso(0.9, 1.7), 1.5, 0.5, [7, 4.4, 1.6], 0.7); this.scritta(k ? 'TI HANNO SORPASSATO: ORA SONO DAVANTI' : 'ESCHE LANCIATE', '#7dffb0', 0.31, 16, 1.6);
  }
  dietro() { const n = this.nave; return this.nemici.filter(e => !e.fisso && e.vivo && V.dist(e.pos, n.pos) < 340 && V.dot(V.meno(e.pos, n.pos), n.b.f) < -8); }
  ostacoli(dt) {
    const n = this.nave, ds = max(2, n.v * dt); for (const o of this.O) {
      const D = o.s - n.s; if (D > 700 || D < -60) continue; o.passo(dt, D, this.dif.viv); if (D < -o.prof - 2) { if (!o.passato) { o.passato = true; if (!o.preso && o.min_ < 3.4 && o.min_ > 1) { this.punti(120); this.scritta('A FILO  +120', '#7df0ff', 0.62, 15, 0.8); this.au.suona('passa'); } } continue; }
      if (D < o.prof + ds) { const d = o.dist(n.x, n.y); o.min_ = min(o.min_ ?? 99, d); if (d < 1.55 && !o.preso) { o.preso = true; if (this.danno(o.tipo === 'raggi' ? 24 : 34, n.pos, 'urto')) { this.sc.scoppio(V.piu(n.pos, n.b.f, 2), 0.9, V.per(n.vel, 0.7)); this.au.suona('scoppio'); } } }
    }
  }
  raggioMira() { const { cam } = this, k = tan(cam.fov / 2), [x, y] = this.cmd.mira; return V.norm(V.piu(V.piu(cam.f, cam.r, x * k * cam.asp), cam.u, y * k)); }
  armi(dt, c) {
    const n = this.nave, d = this.raggioMira(), O = this.cam.pos, B = this.bersagli(); let sotto = null, dm = 1e9, best = 0.2; this.anticipoMira = null;
    const prof = V.dot(V.meno(n.pos, O), this.cam.f); for (const e of B) { const C = e.centro, q = V.meno(C, O), D = V.lun(q); if (D > 620 || V.dot(q, this.cam.f) < prof + 6) continue; const tv = V.dist(C, n.pos) / VCOLPO, L = e.fisso ? C : V.piu(C, e.vel, tv), a = Math.acos(cl(V.dot(V.norm(V.meno(L, O)), d), -1, 1)), aa = Math.acos(cl(V.dot(q, d) / D, -1, 1)); const mg = a - (e.protetto ? 0 : e.r * e.scala / D); if (mg < this.dif.aiuto && mg < best) { best = mg; sotto = { e, L }; } if (!e.fisso && min(a, aa) < 0.28 && min(a, aa) < dm) { dm = min(a, aa); this.anticipoMira = L; this.anticipoBers = C; } }
    this.sottoTiro = !!sotto; let P = sotto ? sotto.L : V.piu(O, d, this.per ? 230 : 420);
    n.tiro -= dt; n.attesa -= dt; if (n.bloccata) { n.calore -= dt / 1.5; if (n.calore <= 0) { n.calore = 0; n.bloccata = false; } } else if (n.attesa <= 0) n.calore = max(0, n.calore - 0.62 * dt);
    if (c.fuoco && !n.bloccata) { while (n.tiro <= 0) { n.tiro += 0.072; const l = [n.canna++ % 2 ? 3.5 : -3.5, -0.1, 2.9], m = inMondo(n.vis, n.pos, l), q = V.norm(V.piu(V.meno(P, m), V.caso(0.6))); this.colpi.push({ p: m, v: V.per(q, VCOLPO), t: 0, s: n.s }); this.conto.sparati++; n.calore += 0.027; this.sc.p(2, m, n.vel, 0.06, 1.7, 0.8, [6, 1.8, 0.9]); this.sc.lampada(m, 6, [2.2, 0.5, 0.25]); this.au.suona('laser'); this.sc.trema = max(this.sc.trema, 0.05); if (n.calore >= 1) { n.calore = 1; n.bloccata = true; this.au.suona('caldo'); break; } } n.attesa = 0.2; } if (n.tiro < 0) n.tiro = 0;
    // missili: tieni premuto per agganciare, rilascia per lanciare
    const bl = c.blocca || this.cmd.tocco; this.agganci = this.agganci.filter(e => e.vivo && V.dist(e.pos, n.pos) < 640 && (!this.cmd.tocco || e.tAgg > this.t)); if (bl && n.missili > this.agganci.length) {
      let b = null, bm = 0.13; for (const e of B) { if (e.protetto || this.agganci.includes(e)) continue; const q = V.meno(e.centro, O), D = V.lun(q); if (D > 560 || V.dot(q, this.cam.f) < prof + 6) continue; const a = Math.acos(cl(V.dot(q, d) / D, -1, 1)); if (a < bm) { bm = a; b = e; } } if (!b) this.quasi = null; else { if (this.quasi?.e !== b) this.quasi = { e: b, t: 0 }; this.quasi.t += dt / 0.38; if (this.quasi.t >= 1) { b.tAgg = this.t + 3; this.agganci.push(b); this.quasi = null; this.au.suona('aggancio'); } } } else this.quasi = null; if (bl && this.cmd.tocco) for (const e of this.agganci) { const q = V.norm(V.meno(e.centro, O)); if (V.dot(q, d) > 0.985) e.tAgg = this.t + 3; }
    if (c.ev.includes('lancia')) { if (!this.agganci.length) this.au.suona('vuoto'); this.agganci.forEach((e, i) => { n.missili--; this.missiliG.push({ pos: inMondo(n.vis, n.pos, [i % 2 ? 1.6 : -1.6, -0.6, 0]), f: V.norm(V.piu(n.b.f, V.caso(0.35))), v: 90, t: -i * 0.07, e }); this.au.suona('missile'); }); this.agganci = []; } if (!bl && !c.ev.length) this.agganci = [];
  }
  proiettili(dt) {
    const { sc, nave: n } = this, B = this.bersagli(), tun = this.per && !this.aperto;
    this.colpi = this.colpi.filter(k => {
      const a = k.p, b = V.piu(a, k.v, dt); k.t += dt; let hit = null, bt = 2; for (const e of B) { if (!e.vivo) continue; const C = e.centro, r = (e.protetto && e.tipo === 'generatore' ? 36 : e.r * e.scala + 0.7); const [d, t] = segPunto(a, b, C); if (d < r && t < bt) { bt = t; hit = e; } }
      for (const m of this.missiliN) if (m.vivo && segPunto(a, b, m.pos)[0] < 3.4) { m.vivo = false; sc.scoppio(m.pos, 1.1); this.au.suona('scoppio', this.suonoDa(m.pos)); this.punti(80); this.scritta('MISSILE ABBATTUTO', '#7df0ff', 0.62, 14, 0.8); return false; }
      if (hit) { const C = hit.centro, dir = V.norm(k.v), q = V.mix(a, b, bt), r = hit.protetto && hit.tipo === 'generatore' ? 36 : hit.r * hit.scala * 0.55; let o = V.meno(q, C); o = V.piu(o, dir, -V.dot(o, dir)); const ol = V.lun(o), h = Math.sqrt(max(0, r * r - min(ol, r) ** 2)); const P = V.piu(V.piu(C, o, min(1, r / (ol || 1))), dir, -h); this.conto.aSegno++; hit.colpito(8, P, dir); return false; }
      if (this.schermo?.(a, b)) { sc.scintille(b, [0, 0, 0], 3, 0.6); return false; } if (tun) { const l = this.per.locale(k.s, b), s0 = k.s; k.s = l.s; let muro = dentro(l.sz, l.x, l.y) < 0.3; if (!muro) for (const o of this.O) if (o.tipo !== 'raggi' && o.s - o.prof < l.s && o.s + o.prof > s0 && o.dist(l.x, l.y) < 0) { muro = true; break; } if (muro) { sc.scintille(a, V.per(k.v, -0.02), 3, 0.5, [5, 1.8, 0.8]); sc.p(2, a, [0, 0, 0], 0.09, 1.6, 0.6, [4, 1.1, 0.5]); return false; } }
      else if (k.t > 0.06 && this.urtoAmbiente(b, 0, k)) { sc.scintille(a, [0, 0, 0], 3, 0.6, [5, 1.8, 0.8]); return false; }
      k.p = b; sc.scia(b, V.piu(b, k.v, -0.02), 0.32, [5.6, 0.75, 0.4]); return k.t < 1.15;
    });
    this.colpiN = this.colpiN.filter(k => {
      const a = k.p, b = V.piu(a, k.v, dt); k.t += dt; if (this.stato === 'volo') { const r0 = V.meno(a, V.piu(n.pos, n.vel, -dt)), [d] = segPunto(r0, V.meno(b, n.pos), [0, 0, 0]); if (d < 2.1) { sc.scintille(n.pos, n.vel, 10, 0.8, [6, 2, 1.5]); this.danno(k.danno, a); return false; } if (d < 5 && !k.vic) { k.vic = true; this.au.suona('passa', { pan: caso(-0.8, 0.8) }); } }
      if (tun) { const l = this.per.locale(k.s0 ?? (k.s0 = this.per.locale(this.nave.s + V.dist(a, n.pos), a).s), b); k.s0 = l.s; if (dentro(l.sz, l.x, l.y) < 0.2) { sc.scintille(a, [0, 0, 0], 3, 0.5); return false; } } else if (k.t > 0.3 && !this.reatt && this.urtoAmbiente(b, -2, k)) return false;
      k.p = b; const g = k.gr || 1; sc.scia(b, V.piu(b, k.v, -0.022), 0.62 * g, [0.45, 5, 0.9]); return k.t < (k.vita || 3);
    });
  }
  missili(dt) {
    const { sc, nave: n } = this; this.missiliG = this.missiliG.filter(m => { m.t += dt; if (m.t < 0) return true; m.v = min(300, m.v + 330 * dt); if (m.e.vivo) { const q = V.norm(V.meno(V.piu(m.e.centro, m.e.vel, V.dist(m.e.centro, m.pos) / m.v * 0.7), m.pos)); m.f = V.norm(V.piu(m.f, q, (2 + m.t * 14) * dt)); } const a = m.pos; m.pos = V.piu(a, m.f, m.v * dt); if (m.t * 60 % 1 < 1) { sc.fumo(m.pos, V.per(m.f, 8), 0.5, 0.16); sc.fiamma(m.pos, V.per(m.f, 40), 0.35); } sc.lampada(m.pos, 6, [0.6, 1.8, 2.2]); if (m.e.vivo && segPunto(a, m.pos, m.e.centro)[0] < m.e.r * m.e.scala + 3) { sc.scoppio(m.pos, 1.5); const C = m.e.centro; m.e.colpito(64, V.piu(C, m.f, -m.e.r * 0.5), m.f); return false; } return m.t < 4; });
    let vic = 1e9; this.missiliN = this.missiliN.filter(m => { if (!m.vivo) return false; m.t += dt; m.v = min(this.per ? 92 : 128, m.v + 46 * dt); const D = V.dist(m.pos, n.pos); if (!m.perso) { const q = V.norm(V.meno(this.anticipo(m.pos, m.v + (this.per ? 60 : 0), [0, 0, 0]), m.pos)); if (this.per && V.dot(V.meno(m.pos, n.pos), n.b.f) < 0) m.perso = true; else { const w = V.croce(m.f, q), s = V.lun(w); if (s > 1e-4) m.f = V.norm(V.gira(m.f, V.per(w, 1 / s), min(Math.asin(cl(s)), (1.35 + this.dif.liv * 0.25) * dt))); } vic = min(vic, D); } const a = m.pos; m.pos = V.piu(a, m.f, m.v * dt); if (caso() < 0.8) sc.fumo(m.pos, [0, 0, 0], 0.42, 0.2); sc.fiamma(V.piu(m.pos, m.f, -1.6), V.per(m.f, m.v * 0.6), 0.45); sc.lampada(m.pos, 6, [3, 0.7, 0.3]);
      if (this.inVolo && D < 4.2) { sc.scoppio(m.pos, 1.3, V.per(n.vel, 0.7)); if (!n.giro) this.danno(30, m.pos, 'missile'); this.au.suona('scoppio'); return false; } if (m.t > 0.7) { const u = this.urtoAmbiente(m.pos, 0.3, m); if (u) { sc.scoppio(m.pos, 1.1); this.au.suona('scoppio', this.suonoDa(m.pos)); return false; } } return m.t < (m.perso ? 5 : 8); });
    if (vic < 260 && this.inVolo) { this.tAll = (this.tAll || 0) - dt; if (this.tAll <= 0) { this.au.suona('allarme'); this.tAll = cl(vic / 420, 0.1, 0.6); } }
  }
  caduta(dt) { // la nave del giocatore fa la stessa fine dei nemici
    const n = this.nave; this.tMorte += dt; if (this.tMorte < 1.7) { if (this.per) { n.s += n.v * dt; const q = this.per.a(n.s); n.y -= (this.aperto ? 9 : 14) * dt * (0.4 + this.tMorte); n.y = max(n.y, -q.sz.h + 2); n.pos = V.piu(V.piu(q.p, q.r, n.x), q.u, n.y); if (!this.aperto && n.y <= -q.sz.h + 2.1) this.tMorte = 1.7; } else { n.pos = V.piu(V.piu(n.pos, n.b.f, n.v * 0.8 * dt), this.giu(n.pos), 26 * this.tMorte * dt); if (this.reatt && urtoSala(n.pos, 2)) this.tMorte = 1.7; } n.vis = rolla(n.vis, 5 * dt); this.sc.fiamma(n.pos, V.per(n.b.f, n.v * 0.7), 1.5); this.sc.fumo(n.pos, V.per(n.b.f, n.v * 0.4), 1.1); }
    else if (!n.distrutta) { n.distrutta = true; this.sc.scoppio(n.pos, 3.2); this.au.suona('grande'); this.sc.trema = 1.4; for (let i = 0; i < 16; i++) this.rottame(n.pos, V.piu(V.caso(26), n.b.f, 20), caso(0.4, 1.4), true); } if (this.tMorte > 3.4) { this.stato = 'fine'; this.sullaFine?.(false); }
  }
  camera(dt) {
    const c = this.cam, n = this.nave, m = this.cmd.mira; let p, f, u, k = 9; if (this.stato === 'menu' || this.stato === 'film' || this.stato === 'fine' && !this.nave.distrutta) return; if (n.distrutta) { c.pos = V.piu(c.pos, c.f, -6 * dt); return; }
    if (this.per) { const dietro = 19, q = this.per.a(n.s - dietro), a = this.per.a(n.s + 48); let x = n.x * 0.74, y = n.y * 0.74 + 4.6; const mm = dentro(q.sz, x, y); if (!this.aperto && mm < 1.6) y -= Math.sign(y) * (1.6 - mm) * 1.2; p = V.piu(V.piu(q.p, q.r, x), q.u, y); const g = V.piu(V.piu(a.p, a.r, n.x * 0.55 + m[0] * 5), a.u, n.y * 0.55 + m[1] * 4); f = V.meno(g, p); u = V.norm(V.piu(q.u, q.r, n.incl * 0.12)); k = 30; }
    else { const b = n.b; p = V.piu(V.piu(n.pos, b.f, -19), b.u, 5.6); f = V.piu(V.piu(b.f, b.r, m[0] * 0.10), b.u, m[1] * 0.08 - 0.17); u = V.norm(V.piu(b.u, b.r, n.incl * 0.16)); k = 7; }
    const b = terna(f, u), s = this.cameraSubito ? 1 : 1 - exp(-k * dt); this.cameraSubito = false; const nf = V.mix(c.f, b.f, s), nu = V.mix(c.u, b.u, s), q = terna(nf, nu); if (!this.per) { p = V.piu(V.piu(n.pos, q.f, -19), q.u, 3.4); const h = this.reatt ? 9 : altezza(p); if (this.reatt) { const d = Math.hypot(p[0], p[2]), R = SALA.r - 5; if (d > R && !(p[2] > 0 && Math.hypot(p[0], p[1]) < 44)) p = [p[0] * R / d, p[1], p[2] * R / d]; p[1] = cl(p[1], 5 - SALA.h, SALA.h - 5); } if (h < 6) p = V.piu(p, normale(p), 6 - h); } Object.assign(c, q, { pos: p }); const T = this.sc.trema; if (T > 0.01) { c.pos = V.piu(c.pos, V.caso(T * 0.8)); }
    const alto = c.asp < 0.8; c.fov = verso(c.fov, (alto ? 1.42 : 1.12) + 0.2 * (n.turbo || 0), 6 * dt); this.sc.aberra = 0.05 * (n.turbo || 0) + T * 0.12;
  }
  // Volo visto da fuori: menu e finale
  film(dt) { this.filmT += dt; this.scenaFilm(this.filmT, dt); }
  disegna(ms) {
    const { sc, nave: n, cam } = this; cam.asp = sc.tela.width / sc.tela.height; this.atto?.disegna?.(this, sc); this.fondale?.(sc);
    if (this.pareti) { const q = this.per.a(n.s); this.pareti.metti(n.s); if (!(n.s < this.per.tr + 80)) sc.amb.nebbiaK = nebbiaDi(q.sz.st); } if (this.O) for (const o of this.O) { const D = o.s - n.s; if (D < 620 && D > -40) o.metti(sc); }
    this.suolo?.metti(sc, cam.pos); for (const e of this.nemici) e.disegna(sc); for (const r of this.rottami) sc.metti(r.n, r.b, r.p, r.s * (1 - liscio(0.8, 1, r.t / r.d)), { brucia: r.fuoco ? [0, 0, 0, 1.1] : null, brace: 1 - r.t / r.d }); for (const r of this.scogli) sc.metti(r.n, r.b, r.p, r.s, { tinta: [0.4, 0.4, 0.42], emi: 0 }); for (const c of this.incr) c.disegna(sc); this.batt?.disegna(sc);
    for (const m of this.missiliG) if (m.t > 0) sc.metti('missileG', terna(m.f), m.pos, 1.1); for (const m of this.missiliN) sc.metti('missileN', terna(m.f), m.pos, 1.5);
    if (this.stato !== 'fine' && !n.distrutta && !this.nascondi) this.disegnaNave(sc, n.pos, n.vis || n.b, n.turbo || 0, n);
    if (this.inVolo) for (const q of this.polvere) { for (let i = 0; i < 3; i++) { const d = q[i] - cam.pos[i]; if (abs(d) > 60) q[i] = cam.pos[i] + ((d + 60) % 120 + 120) % 120 - 60; } const d = V.dist(q, cam.pos); if (d > 6) sc.scia(q, V.piu(q, n.vel, -0.022 - 0.03 * (n.turbo || 0)), 0.045, V.per([0.5, 0.65, 0.8], cl(1.4 - d / 60) * (0.5 + (n.turbo || 0)))); }
    sc.disegna(cam, ms);
  }
  disegnaNave(sc, p, b, turbo, n) { sc.metti('nave', b, p, 1, { lampo: n?.lampo || 0, brucia: n?.piaghe?.length ? [...n.piaghe[0], 1.6 * (1 - n.scafo / 130)] : null, emi: 1 + turbo * 0.8 }); for (const s of [1, -1]) { const e = inMondo(b, p, [2.0 * s, 0.44, -4.8]), L = 1.6 + caso(0.5) + turbo * 4.5; sc.scia(e, V.piu(e, b.f, -L), 0.42 + turbo * 0.14, [0.3, 1.35, 4.2]); sc.scia(e, V.piu(e, b.f, -L * 0.5), 0.26, [2, 3, 5]); } sc.lampada(V.piu(p, b.f, -6), 5, [0.2, 0.9, 1.5]); }
}
