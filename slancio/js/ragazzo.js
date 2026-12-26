// Il personaggio: corpo di pezzi semplici con contorno, pose che si fondono, sciarpa e scia simulate.
import { THREE, Nastro, V3, tinta } from './scena.js';
import * as S from './shader.js';
export const PERSONE = {
  tala: { nome: 'Tala', pelle: '#a8643f', capelli: '#2b1a2e', testa: 'ricci', giacca: '#ff5f57', dentro: '#ffe3b0', calze: '#2a3566', scarpe: '#ffffff', cuffie: '#22c7b8' },
  nico: { nome: 'Nico', pelle: '#f0c09a', capelli: '#5a3422', testa: 'cappuccio', giacca: '#2f6fe0', dentro: '#ffd23f', calze: '#23263f', scarpe: '#ff6b4a', cuffie: '#ffffff' },
  mei: { nome: 'Mei', pelle: '#f3cda6', capelli: '#ff7fb0', testa: 'codini', giacca: '#2ec4a0', dentro: '#ffffff', calze: '#3b2a5c', scarpe: '#ffe14d', cuffie: '#5b4bd6' },
  zeno: { nome: 'Zeno', pelle: '#7b4a32', capelli: '#f2e6c9', testa: 'berretto', giacca: '#8a5cf0', dentro: '#c9f24d', calze: '#1f2f4a', scarpe: '#ff4f7d', cuffie: '#ffb02e' },
};
const mix = (a, b, k) => a + (b - a) * k, R = Math.PI / 180;
//        busto: rx, rz | testa | braccio sx: rx rz gomito | dx | gamba sx: rx rz ginocchio | dx
const POSE = {
  fune: [18, 0, -12, -172, 6, 8, -168, -8, 10, -14, -5, 40, 22, 6, 52],
  apice: [-14, 0, 8, -176, 5, 5, -120, -40, 20, 34, -8, 20, 66, 8, 74],
  aria: [30, 0, -18, 58, -48, 30, 52, 48, 34, 52, -9, 66, -18, 9, 42],
  tuffo: [66, 0, -44, 150, -14, 8, 150, 14, 8, -58, -4, 14, -48, 4, 24],
  plana: [58, 0, -44, 10, -96, 6, 10, 96, 6, -52, -12, 18, -40, 12, 30],
  corre: [20, 0, -8, 0, -10, 80, 0, 10, 80, 0, 0, 40, 0, 0, 40],
  cavo: [8, 14, -4, -30, -78, 12, 20, 84, 14, 46, -6, 74, -14, 8, 46],
  capriola: [70, 0, 30, -60, -8, 90, -60, 8, 90, 112, -4, 122, 112, 4, 122],
};
export class Ragazzo {
  // alfa: sagoma trasparente di un amico, senza nastri
  constructor(sc, alfa) {
    this.sc = sc; this.alfa = alfa; this.g = new THREE.Group(); sc.s.add(this.g); this.p = [...POSE.aria]; this.passo = 0; this.giro = 0; this.giroV = 0; this.incl = 0; this.beccheggio = 0;
    if (!alfa) { this.sc1 = [new Nastro(sc, 16, 0), new Nastro(sc, 16, 0)]; this.coda = [0, 1].map(() => Array.from({ length: 16 }, () => [0, 0, 0, 0, 0, 0])); this.scia = new Nastro(sc, 36, 1, true); this.tr = []; this.fune = new Nastro(sc, 20, 2); this.tesa = 0; } this.stile = { sciarpa: ['#ffffff', '#ff4f6d'], scia: ['#ffffff', '#ffd0c0'] };
    this.veste('tala');
  }
  mat(c, luce = 0) { return this.sc.mat(S.PERSONA_V, S.PERSONA_F, { c: { value: V3(c) }, luce: { value: luce }, alfa: { value: this.alfa ?? 1 } }, this.alfa ? { transparent: true, depthWrite: false } : {}); }
  pezzo(padre, g, c, x = 0, y = 0, z = 0, luce = 0) { const m = new THREE.Mesh(g, this.mat(c, luce)); m.position.set(x, y, z); m.frustumCulled = false; m.renderOrder = 2; padre.add(m); if (!this.alfa) { const k = new THREE.Mesh(g, this.nero ??= this.sc.mat(S.CONTORNO_V, S.CONTORNO_F, { c: { value: V3('#241a35') } }, { side: THREE.BackSide })); k.frustumCulled = false; k.renderOrder = 2; m.add(k); } return m; }
  veste(id) {
    const q = this.q = PERSONE[id] || PERSONE.tala; this.g.clear(); const G = this.corpo = new THREE.Group(); this.g.add(G); const cap = (r, l, a = 5, b = 12) => new THREE.CapsuleGeometry(r, l, a, b), nodo = (p, x, y, z) => { const n = new THREE.Group(); n.position.set(x, y, z); p.add(n); return n; };
    const bu = this.busto = nodo(G, 0, 0, 0), t1 = cap(.235, .34); t1.scale(1.12, 1, .82); this.pezzo(bu, t1, q.giacca, 0, .32, 0); const orlo = new THREE.TorusGeometry(.225, .06, 8, 16); orlo.rotateX(Math.PI / 2); orlo.scale(1.12, 1, .84); this.pezzo(bu, orlo, q.dentro, 0, .10, 0);
    // campana sulla schiena
    const em = new THREE.LatheGeometry([[0, .13], [.05, .12], [.07, .0], [.12, -.08], [0, -.08]].reverse().map(p => new THREE.Vector2(...p)), 14); em.scale(1, 1, .35); this.pezzo(bu, em, q.dentro, 0, .40, .20, .15);
    const te = this.testa = nodo(bu, 0, .78, 0), cr = new THREE.SphereGeometry(.235, 18, 14); this.pezzo(te, cr, q.pelle, 0, .12, -.02);
    const cu = new THREE.TorusGeometry(.262, .034, 8, 20, Math.PI); this.pezzo(te, cu, q.cuffie, 0, .13, 0); for (const l of [-1, 1]) { const d = new THREE.CylinderGeometry(.115, .115, .10, 14); d.rotateZ(Math.PI / 2); this.pezzo(te, d, q.cuffie, l * .27, .11, 0); const e = new THREE.CylinderGeometry(.06, .06, .115, 12); e.rotateZ(Math.PI / 2); this.pezzo(te, e, q.dentro, l * .275, .11, 0, .8); }
    const h = q.capelli, sf = (r, x, y, z) => this.pezzo(te, new THREE.SphereGeometry(r, 12, 10), h, x, y, z);
    if (q.testa === 'ricci') { for (let i = 0; i < 15; i++) { const a = i * 2.4, k = i / 15, y = .30 - k * .24, r = .10 + .14 * Math.sin(k * 2.6); sf(.12, Math.cos(a) * r, y, .05 + Math.sin(a) * r * .8 + .03); } sf(.20, 0, .22, .09); }
    else if (q.testa === 'cappuccio') { const c = new THREE.SphereGeometry(.275, 16, 12, 0, 6.2832, 0, 1.9); c.rotateX(.55); this.pezzo(te, c, q.giacca, 0, .12, .02); for (let i = 0; i < 4; i++) sf(.075, -.12 + i * .08, .29, -.17); }
    else if (q.testa === 'codini') { const c = new THREE.SphereGeometry(.255, 16, 12, 0, 6.2832, 0, 1.75); c.rotateX(.4); this.pezzo(te, c, h, 0, .13, .02); for (const l of [-1, 1]) { sf(.10, l * .21, .30, .08); const k = cap(.075, .26); k.rotateZ(l * .5); this.pezzo(te, k, h, l * .33, .14, .14); } }
    else { const c = new THREE.SphereGeometry(.265, 16, 12, 0, 6.2832, 0, 1.5); this.pezzo(te, c, q.dentro, 0, .15, 0); const v = new THREE.CylinderGeometry(.19, .19, .03, 16, 1, false, 0, Math.PI); v.rotateY(-Math.PI / 2); this.pezzo(te, v, q.giacca, 0, .20, .20); for (let i = 0; i < 6; i++) sf(.07, -.17 + i * .068, .02, .19); }
    this.arti = {}; for (const [n, l] of [['s', -1], ['d', 1]]) {
      const sp = nodo(bu, l * .27, .53, 0), b1 = cap(.082, .22); b1.translate(0, -.15, 0); this.pezzo(sp, b1, q.giacca); const go = nodo(sp, 0, -.32, 0), b2 = cap(.076, .20); b2.translate(0, -.13, 0); this.pezzo(go, b2, q.giacca); const mn = new THREE.SphereGeometry(.088, 10, 8); this.pezzo(go, mn, q.pelle, 0, -.31, 0); const mano = nodo(go, 0, -.34, 0);
      const an = nodo(G, l * .125, .06, 0), g1 = cap(.108, .26); g1.translate(0, -.20, 0); this.pezzo(an, g1, q.calze); const gi = nodo(an, 0, -.42, 0), g2 = cap(.085, .24); g2.translate(0, -.18, 0); this.pezzo(gi, g2, q.calze); const sc = new THREE.SphereGeometry(.135, 12, 10); sc.scale(.92, .78, 1.55); this.pezzo(gi, sc, q.scarpe, 0, -.43, -.06); const su = new THREE.SphereGeometry(.14, 12, 8); su.scale(.95, .30, 1.62); this.pezzo(gi, su, q.dentro, 0, -.515, -.06, .1);
      this.arti[n] = { sp, go, mano, an, gi };
    }
    this.g.scale.setScalar(1.12);
  }
  capriola() { this.giroV = 1; this.giro = 0; }
  // V: stato del volo, x/y/z interpolati
  aggiorna(dt, V, x, y, z, ora) {
    const P = POSE, st = V.stato; let m = P.aria, m2 = null, k = 0; this.passo += dt * (st === 'tetto' ? 15 : 3);
    if (st === 'fune') { m = P.fune; m2 = P.apice; k = Math.max(0, Math.min(1, (V.vy + 6) / 26)); } else if (st === 'cavo') m = P.cavo; else if (st === 'tetto') m = P.corre; else if (V.plana) m = P.plana; else { m2 = P.tuffo; k = Math.max(0, Math.min(1, (-V.vy - 8) / 22)); }
    const v = 1 - Math.exp(-dt * (st === 'tetto' ? 16 : 10)); if (this.giroV) { this.giro += dt / .62; if (this.giro >= 1) { this.giroV = 0; this.giro = 0; } else { m2 = P.capriola; k = Math.sin(this.giro * Math.PI); } }
    for (let i = 0; i < 15; i++) this.p[i] = mix(this.p[i], m2 ? mix(m[i], m2[i], k) : m[i], v); const p = this.p, A = this.arti, on = Math.sin(this.passo), tr = Math.sin(ora * 7) * (V.plana ? 3 : 1.4), cor = st === 'tetto' ? 1 : 0;
    this.incl = mix(this.incl, -V.vx * .032 - (st === 'fune' ? (V.fune.c.x - x) * -.035 : 0), 1 - Math.exp(-dt * 7)); let be = 0; if (st === 'fune') { const c = V.fune.c; be = Math.atan2(V.s - c.s, Math.max(3, c.y - y)); } this.beccheggio = mix(this.beccheggio, be, 1 - Math.exp(-dt * 14));
    this.g.position.set(x, y - .1, z); this.g.rotation.set(-this.beccheggio * -.75, 0, this.incl, 'YXZ'); this.corpo.rotation.x = -this.giro * Math.PI * 2; this.corpo.position.y = st === 'tetto' ? .28 + Math.abs(on) * .10 : 0;
    this.busto.rotation.set(-p[0] * R, on * .18 * cor, p[1] * R); this.testa.rotation.set(-p[2] * R, 0, -this.incl * .5);
    A.s.sp.rotation.set((-p[3] + on * 55 * cor + tr) * -R, 0, p[4] * R); A.s.go.rotation.x = p[5] * R; A.d.sp.rotation.set((-p[6] - on * 55 * cor - tr) * -R, 0, p[7] * R); A.d.go.rotation.x = p[8] * R;
    A.s.an.rotation.set((p[9] - on * 58 * cor + tr) * R, 0, p[10] * R); A.s.gi.rotation.x = -(p[11] + Math.max(0, on) * 55 * cor) * R; A.d.an.rotation.set((p[12] + on * 58 * cor - tr) * R, 0, p[13] * R); A.d.gi.rotation.x = -(p[14] + Math.max(0, -on) * 55 * cor) * R;
    this.g.updateMatrixWorld(true); if (this.alfa) return; this.sciarpa(dt, V, ora); this.lascia(dt, V, x, y, z); this.cima(dt, V, ora);
  }
  sciarpa(dt, V, ora) {
    const o = new THREE.Vector3(), [c1, c2] = this.stile.sciarpa.map(tinta), sl = V.slancio / 7;
    this.coda.forEach((c, j) => {
      o.set(j ? .10 : -.10, .66, .16); this.busto.localToWorld(o); const seg = (V.plana ? .15 : .125) + sl * .05, vz = Math.max(8, V.vs), f = Math.min(1, dt * 60); c[0][0] = o.x; c[0][1] = o.y; c[0][2] = o.z;
      for (let i = 1; i < 16; i++) { const a = c[i], b = c[i - 1], w = ora * 9 - i * .62 + j * 1.7, am = .05 * i / 15; const tx = b[0] - V.vx / vz * seg * .7 + Math.sin(w) * am * 1.6, ty = b[1] - V.vy / vz * seg * .8 + Math.cos(w * .8 + j) * am - .012, tz = b[2] + seg; a[0] = mix(a[0], tx, .55 * f + .1); a[1] = mix(a[1], ty, .5 * f + .1); a[2] = tz; const dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], l = Math.hypot(dx, dy, dz) || 1; a[0] = b[0] + dx / l * seg; a[1] = b[1] + dy / l * seg; a[2] = b[2] + dz / l * seg; }
      const st = this.stile.righe; this.sc1[j].metti(c, t => (V.plana ? .62 : .25) * (1 - .25 * t), t => { const k = st ? +(Math.floor(t * 9) % 2 === 0) : t; return [mix(c1[0], c2[0], k), mix(c1[1], c2[1], k), mix(c1[2], c2[2], k), 1]; }, [Math.sin(ora * 2 + j) * .4, 1, .3]);
    });
  }
  lascia(dt, V, x, y, z) {
    const T = this.tr; if (!T.length) for (let i = 0; i < 36; i++) T.push([x, y, z]); this.acc = (this.acc || 0) + dt; if (this.acc > .02) { this.acc = 0; T.pop(); T.unshift([x, y + .25, z]); } T[0] = [x, y + .25, z]; const [a, b] = this.stile.scia.map(tinta), f = .16 + V.slancio * .075, arc = this.stile.arcobaleno;
    this.scia.metti(T, t => (.30 + V.slancio * .12) * (1 - t * .7), t => { let q; if (arc) { const h = t * 5 + V.t * .8; q = [.5 + .5 * Math.cos(h), .5 + .5 * Math.cos(h - 2.1), .5 + .5 * Math.cos(h + 2.1)]; } else q = [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; return [...q, f * (1 - t) * Math.min(1, t * 9)]; });
  }
  cima(dt, V, ora) {
    const f = V.fune; if (!f) { this.fune.m.visible = false; this.tesa = 0; return; } this.tesa = Math.min(1, this.tesa + dt * 9); const o = new THREE.Vector3(); this.arti.s.mano.getWorldPosition(o); const c = f.c, k = this.tesa, on = (1 - Math.min(1, f.t * 3.2)) * .9, P = [], X = V.posCampana(c);
    for (let i = 0; i < 20; i++) { const t = i / 19 * k, w = Math.sin(t * 13 - ora * 30) * on * .8 * Math.sin(t / k * Math.PI); P.push([mix(o.x, X, t) + w, mix(o.y, c.y - 1.2, t) + w * .5, mix(o.z, -c.s, t)]); }
    const oro = V.oro ? 1 : Math.max(0, Math.min(.7, (V.angolo + 8) / 40)); const q = V.oro ? [1.5, 1.12, .28] : [mix(1, 1.1, oro), mix(1, .95, oro), mix(1, .75, oro)]; this.fune.metti(P, () => V.oro ? .22 : .11, () => [...q, 1]);
  }
  riparti(x, y, z) { if (this.alfa) return; this.tr = []; for (const c of this.coda) c.forEach((p, i) => { p[0] = x; p[1] = y; p[2] = z + i * .12; }); this.giroV = 0; this.giro = 0; }
}
