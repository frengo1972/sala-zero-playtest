// Disegno della città: pezzi per istanze, cielo, mare di nubi, note, particelle, bagliore.
import * as THREE from './vendor/three.module.js';
import * as S from './shader.js';
import { QUARTIERI, LUNGO, quale } from './quartieri.js';
import { caso } from './citta.js';
THREE.ColorManagement.enabled = false;
const col = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }, V3 = h => new THREE.Vector3(...col(h));
const memo = new Map(), tinta = h => memo.get(h) || (memo.set(h, col(h)), memo.get(h));

// rumore che si ripete senza giunture: r morbido, g medio, b fine
function rumore(N = 256) {
  const r = caso(77), g = [4, 8, 16, 32, 64].map(n => [n, Float32Array.from({ length: n * n }, r)]), D = new Uint8Array(N * N * 4), f = t => t * t * (3 - 2 * t);
  const val = ([n, a], x, y) => { const u = x / N * n, v = y / N * n, i = u | 0, j = v | 0, p = f(u - i), q = f(v - j), k = (X, Y) => a[(Y % n) * n + X % n]; return (k(i, j) * (1 - p) + k(i + 1, j) * p) * (1 - q) + (k(i, j + 1) * (1 - p) + k(i + 1, j + 1) * p) * q; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = g.map(o => val(o, x, y)), i = (y * N + x) * 4, s = (a, b, c, d) => Math.max(0, Math.min(255, ((a * .53 + b * .27 + c * .14 + d * .06) - .5) * 1.5 * 255 + 128)); D[i] = s(v[0], v[1], v[2], v[3]); D[i + 1] = s(v[1], v[2], v[3], v[4]); D[i + 2] = s(v[2], v[3], v[4], v[4]); D[i + 3] = 255; }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const deforma = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, ...v); } g.computeVertexNormals(); return g; };
function forme() {
  const prisma = new THREE.BufferGeometry(); { const a = [-.5, -.5], b = [.5, -.5], c = [0, .5], P = [], t = (...v) => v.forEach(([q, z]) => P.push(q[0], q[1], z)); t([a, .5], [b, .5], [c, .5]); t([b, -.5], [a, -.5], [c, -.5]); t([b, .5], [b, -.5], [c, -.5], [b, .5], [c, -.5], [c, .5]); t([a, -.5], [a, .5], [c, .5], [a, -.5], [c, .5], [c, -.5]); prisma.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); prisma.computeVertexNormals(); }
  const sag = new THREE.Shape(); sag.moveTo(-.5, -.5); sag.lineTo(-.5, .5); sag.lineTo(.5, .5); sag.lineTo(.5, -.5); sag.lineTo(.42, -.5); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; sag.lineTo(.42 * Math.cos(a), -.5 + .78 * Math.sin(a)); } sag.lineTo(-.5, -.5);
  const arco = new THREE.ExtrudeGeometry(sag, { depth: 1, bevelEnabled: false }); arco.translate(0, 0, -.5);
  const camp = new THREE.LatheGeometry([[0, .5], [.10, .5], [.13, .44], [.22, .40], [.27, .30], [.29, .10], [.34, -.14], [.43, -.32], [.50, -.42], [.49, -.47], [.42, -.45], [.0, -.30]].reverse().map(p => new THREE.Vector2(...p)), 22);
  const petalo = deforma(new THREE.PlaneGeometry(1, 1, 4, 6), (x, y) => { const t = y + .5, w = Math.sin(Math.PI * Math.min(1, .12 + t * .86)); return [x * w, .55 * Math.sin(t * 1.9) + (x * x) * .9 * w, t]; });
  const telone = deforma(new THREE.PlaneGeometry(1, 1, 10, 10), (x, y) => [x, -.75 * (1 - 4 * x * x) * (1 - 4 * y * y) + .10 * Math.cos(x * 25), y]);
  const cri = deforma(new THREE.CylinderGeometry(.5, .5, .5, 6, 1).toNonIndexed(), (x, y, z) => [x, y, z]); const c1 = new THREE.ConeGeometry(.5, .32, 6).toNonIndexed(); c1.translate(0, .41, 0); const c2 = new THREE.ConeGeometry(.5, .30, 6).toNonIndexed(); c2.rotateX(Math.PI); c2.translate(0, -.4, 0);
  const cristallo = unisci([cri, c1, c2]); cristallo.computeVertexNormals();
  const rr = caso(5), roccia = deforma(new THREE.IcosahedronGeometry(.5, 3), (x, y, z) => { const k = 1 + .22 * Math.sin(x * 13 + z * 7) * Math.sin(z * 11 + y * 5); return [x * k * (y < 0 ? 1 + y * .7 : 1), y > 0 ? y * .06 : y * 1.7 * k, z * k * (y < 0 ? 1 + y * .7 : 1)]; });
  const cono4 = new THREE.ConeGeometry(.7071, 1, 4, 1).toNonIndexed(); cono4.rotateY(Math.PI / 4); cono4.computeVertexNormals();
  const band = new THREE.BufferGeometry(); band.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, 0, -1, 0, .5, 0, 0], 3)); band.computeVertexNormals();
  const cup = new THREE.SphereGeometry(.5, 20, 8, 0, 6.2832, 0, Math.PI / 2); cup.scale(1, 2, 1); cup.computeVertexNormals();
  const tubo = new THREE.TorusGeometry(1, .11, 8, 16, Math.PI);
  return { cubo: new THREE.BoxGeometry(1, 1, 1), tetto: prisma, cono4, cono: new THREE.ConeGeometry(.5, 1, 14), cupola: cup, cil: new THREE.CylinderGeometry(1, 1, 1, 8), arco, arcoTubo: tubo, campana: camp, sfera: new THREE.SphereGeometry(.5, 14, 10), petalo, cristallo, telone, bandiera: band, roccia };
}
function unisci(gs) { const P = [], N = []; for (const g of gs) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return o; }

// Nastro rivolto alla camera, ricostruito ogni fotogramma: punti [x,y,z], larghezza e colore per punto.
export class Nastro {
  constructor(sc, n, modo, additivo) {
    this.n = n; const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 6); this.c = new Float32Array(n * 8); const uv = new Float32Array(n * 4), ix = [];
    for (let i = 0; i < n; i++) { uv.set([i / (n - 1), 0, i / (n - 1), 1], i * 4); if (i < n - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('col', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: S.NASTRO_V, fragmentShader: S.NASTRO_F, uniforms: { ...sc.u, modo: { value: modo } }, side: THREE.DoubleSide, transparent: modo > .5, depthWrite: modo < .5, blending: additivo ? THREE.AdditiveBlending : THREE.NormalBlending })); this.m.frustumCulled = false; this.m.renderOrder = modo > .5 ? 6 : 2; sc.s.add(this.m); this.cam = sc.cam;
  }
  // verso: direzione fissa della larghezza, altrimenti guarda la camera
  metti(P, largo, colore, verso) {
    const { p, c, n } = this, o = this.cam.position; let ax = 1, ay = 0, az = 0;
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], q = P[i]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      let vx = q[0] - o.x, vy = q[1] - o.y, vz = q[2] - o.z; if (verso) [vx, vy, vz] = verso; let x = ty * vz - tz * vy, y = tz * vx - tx * vz, z = tx * vy - ty * vx, l = Math.hypot(x, y, z); if (l > 1e-5) { ax = x / l; ay = y / l; az = z / l; }
      const w = largo(i / (n - 1)) * .5; p.set([q[0] - ax * w, q[1] - ay * w, q[2] - az * w, q[0] + ax * w, q[1] + ay * w, q[2] + az * w], i * 6); const k = colore(i / (n - 1)); c.set(k, i * 8); c.set(k, i * 8 + 4);
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.col.needsUpdate = true; this.m.visible = true;
  }
}

export class Scena {
  constructor(canvas, liv = 1) {
    this.liv = liv; const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.autoClear = false; R.info.autoReset = false;
    this.s = new THREE.Scene(); this.s.matrixAutoUpdate = false; this.cam = new THREE.PerspectiveCamera(64, 1, .3, 1400); this.tR = rumore();
    const v = x => ({ value: x }), q = QUARTIERI[0];
    this.u = { uOcchio: v(new THREE.Vector3()), uCurva: v(new THREE.Vector2(0, -.0001)), uOra: v(0), uAlto: v(V3(q.alto)), uMedio: v(V3(q.medio)), uBasso: v(V3(q.basso)), uSole: v(V3(q.sole)), uDirSole: v(new THREE.Vector3()), uLuce: v(V3(q.luce)), uOmbra: v(V3(q.ombra)), uNubeO: v(V3(q.nubi[0])), uNubeL: v(V3(q.nubi[1])), uNubeS: v(V3(q.nubi[2])), uSpentoO: v(V3(q.spento[0])), uSpentoL: v(V3(q.spento[1])), uOnda: v(V3(q.onda)), uStelle: v(0), uAurora: v(0), uNotte: v(0), tR: v(this.tR), uOnde: v(Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0))), uPx: v(800) };
    this.stati = QUARTIERI.map(q => ({ uAlto: V3(q.alto), uMedio: V3(q.medio), uBasso: V3(q.basso), uSole: V3(q.sole), uDirSole: new THREE.Vector3(q.dirSole[0], q.dirSole[1], -q.dirSole[2]).normalize(), uLuce: V3(q.luce), uOmbra: V3(q.ombra), uNubeO: V3(q.nubi[0]), uNubeL: V3(q.nubi[1]), uNubeS: V3(q.nubi[2]), uSpentoO: V3(q.spento[0]), uSpentoL: V3(q.spento[1]), uOnda: V3(q.onda), uStelle: q.stelle, uAurora: q.aurora, uNotte: q.stelle > .5 ? 1 : 0, pulv: V3(q.pulviscolo) }));
    this.onde = []; this.lampo = 0; this.cLampo = new THREE.Vector3(1, 1, 1); this.pezzi(); this.sfondo(); this.minuti(); this.passate();
  }
  mat(vs, fs, u = {}, o = {}) { return new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...this.u, ...u }, ...o }); }
  metti(g, m, ordine = 0) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = ordine; o.matrixAutoUpdate = false; this.s.add(o); return o; }
  pezzi() {
    const m = this.mat(S.PEZZI_V, S.PEZZI_F, {}, { side: THREE.DoubleSide }), F = forme(), CAP = { cubo: 2600, sfera: 1400, cil: 900, cristallo: 700, petalo: 900, bandiera: 700 }; this.F = {};
    for (const k in F) { const g = new THREE.InstancedBufferGeometry(), b = F[k], cap = CAP[k] || 420; g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal); const a = {}; for (const [n, d] of [['iPos', 3], ['iScala', 3], ['iGiro', 3], ['iCol', 3], ['iCol2', 3], ['iDati', 4]]) { a[n] = new THREE.InstancedBufferAttribute(new Float32Array(cap * d), d).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a[n]); } g.instanceCount = 0; this.F[k] = { g, a, cap, o: this.metti(g, m, 1) }; }
  }
  carica(citta) {
    const n = {}; this.vivi = []; const cam = new Map(citta.campane.map(c => [c.id, c]));
    for (const p of citta.pezzi) { const f = this.F[p.t]; let i = n[p.t] || 0; if (i >= f.cap) continue; n[p.t] = i + 1; const a = f.a; a.iPos.array.set([p.x, p.y, -p.s], i * 3); a.iScala.array.set([p.sx, p.sy, p.ss], i * 3); a.iGiro.array.set([p.rx, p.ry, p.rz], i * 3); a.iCol.array.set(tinta(p.c), i * 3); a.iCol2.array.set(tinta(p.c2), i * 3); a.iDati.array.set([p.m, p.viva, p.seme, 0], i * 4); if (p.id !== undefined && cam.has(p.id)) this.vivi.push({ f, i, p, c: cam.get(p.id) }); }
    for (const k in this.F) { const f = this.F[k]; f.g.instanceCount = n[k] || 0; f.o.visible = !!n[k]; for (const a in f.a) { f.a[a].clearUpdateRanges(); f.a[a].addUpdateRange(0, (n[k] || 0) * f.a[a].itemSize); f.a[a].needsUpdate = true; } } this.conta = n;
  }
  // campane che oscillano e si accendono, sostegni che si spostano
  anima(V) { const tocca = new Set(); for (const o of this.vivi) { const { f, i, p, c } = o, a = f.a; if (c.mobile) { a.iPos.array[i * 3] = p.x - c.x0 + V.posCampana(c); tocca.add(a.iPos); } if (p.t === 'campana' && c.suonata) { const t = V.t - c.suonata, k = Math.exp(-t * .9); a.iGiro.array[i * 3] = .75 * k * Math.sin(t * 7); a.iDati.array[i * 4 + 3] = Math.exp(-t * 1.6); tocca.add(a.iGiro); tocca.add(a.iDati); } } for (const a of tocca) { a.clearUpdateRanges(); a.addUpdateRange(0, a.array.length); a.needsUpdate = true; } }
  sfondo() {
    this.volta = this.metti(new THREE.SphereGeometry(1, 40, 24), this.mat(S.CIELO_V, S.CIELO_F, {}, { side: THREE.BackSide, depthWrite: false, depthTest: false }), -10);
    const N = this.liv ? 110 : 64, g = new THREE.PlaneGeometry(1100, 760, N, N); g.rotateX(-Math.PI / 2); g.translate(0, 0, -350); this.mare = this.metti(g, this.mat(S.MARE_V, S.MARE_F), 3);
    const c = this.ciuffi = 26, q = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2); q.index = b.index; q.setAttribute('position', b.attributes.position); this.iC = new THREE.InstancedBufferAttribute(new Float32Array(c * 4), 4); q.setAttribute('iP', this.iC); q.instanceCount = c; const r = caso(9); this.cC = Array.from({ length: c }, () => { const l = r() < .5 ? -1 : 1; return { x: l * (30 + r() * 110), y: 4 + r() * 62, z: r() * 420, w: 14 + r() * 24 }; }); this.metti(q, this.mat(S.CIUFFI_V, S.CIUFFI_F, {}, { transparent: true, depthWrite: false }), 5);
  }
  minuti() {
    // nota musicale piena, in rilievo
    const g = new THREE.InstancedBufferGeometry(), e = new THREE.SphereGeometry(.42, 10, 8); e.scale(1.15, .82, .7); e.rotateZ(.35); const a = new THREE.BoxGeometry(.15, 1.5, .15); a.translate(.40, .75, 0); const b = new THREE.BoxGeometry(.62, .24, .15); b.rotateZ(-.5); b.translate(.66, 1.32, 0); const f = unisci([e.toNonIndexed(), a.toNonIndexed(), b.toNonIndexed()]); f.translate(-.15, -.45, 0); g.setAttribute('position', f.attributes.position); g.setAttribute('normal', f.attributes.normal);
    this.iN = new THREE.InstancedBufferAttribute(new Float32Array(260 * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', this.iN); this.gN = g; this.cNota = { value: V3('#e8486b') }; this.metti(g, this.mat(S.NOTE_V, S.NOTE_F, { c: this.cNota }, { transparent: true }), 4);
    const P = this.nP = 700, p = this.gP = new THREE.BufferGeometry(); this.pp = new Float32Array(P * 3); this.pc = new Float32Array(P * 4); this.pm = new Float32Array(P); this.pv = Array.from({ length: P }, () => ({ t: 0, d: 1, x: 0, y: 0, z: 0, g: 0, a: 1 })); this.pi = 0;
    p.setAttribute('position', new THREE.BufferAttribute(this.pp, 3).setUsage(THREE.DynamicDrawUsage)); p.setAttribute('col', new THREE.BufferAttribute(this.pc, 4).setUsage(THREE.DynamicDrawUsage)); p.setAttribute('misura', new THREE.BufferAttribute(this.pm, 1).setUsage(THREE.DynamicDrawUsage)); const o = new THREE.Points(p, this.mat(S.PUNTI_V, S.PUNTI_F, {}, { transparent: true, depthWrite: false })); o.frustumCulled = false; o.renderOrder = 8; this.s.add(o);
    const D = this.liv ? 220 : 110, d = new THREE.BufferGeometry(), r = caso(3), i4 = new Float32Array(D * 4).map(() => r()); d.setAttribute('position', new THREE.BufferAttribute(new Float32Array(D * 3), 3)); d.setAttribute('iP', new THREE.BufferAttribute(i4, 4)); this.cPulv = { value: V3('#ffffff') }; const k = new THREE.Points(d, this.mat(S.PULVISCOLO_V, S.PULVISCOLO_F, { c: this.cPulv }, { transparent: true, depthWrite: false })); k.frustumCulled = false; k.renderOrder = 7; this.s.add(k);
    this.uM = { dove: { value: new THREE.Vector3() }, raggio: { value: 3 }, c: { value: new THREE.Vector4(1, 1, 1, 0) } }; this.mirino = this.metti(new THREE.PlaneGeometry(2, 2), this.mat(S.MIRA_V, S.MIRA_F, this.uM, { transparent: true, depthWrite: false, depthTest: false }), 9);
    // strie d'aria ai lati
    this.strie = Array.from({ length: this.liv ? 14 : 8 }, () => ({ n: new Nastro(this, 2, 1, true), t: 9 }));
  }
  sprizza(x, y, z, n, c, { forza = 8, misura = .5, dura = .9, grav = -9, vz = 0, vy = 0, alfa = 1 } = {}) {
    for (let k = 0; k < n; k++) { const i = this.pi = (this.pi + 1) % this.nP, v = this.pv[i], a = Math.random() * 6.283, b = Math.acos(Math.random() * 2 - 1), f = forza * (.35 + Math.random() * .65); this.pp.set([x, y, z], i * 3); const q = Array.isArray(c[0]) ? c[Math.random() * c.length | 0] : c; this.pc.set([q[0], q[1], q[2], alfa], i * 4); this.pm[i] = misura * (.5 + Math.random()); Object.assign(v, { t: dura * (.6 + Math.random() * .5), d: dura, x: Math.sin(b) * Math.cos(a) * f, y: Math.cos(b) * f + vy, z: Math.sin(b) * Math.sin(a) * f + vz, g: grav, a: alfa }); }
  }
  polvere(dt) { const { pp, pc } = this; for (let i = 0; i < this.nP; i++) { const v = this.pv[i]; if (v.t <= 0) { pc[i * 4 + 3] = 0; continue; } v.t -= dt; const k = Math.exp(-1.6 * dt); v.x *= k; v.y = v.y * k + v.g * dt; v.z *= k; pp[i * 3] += v.x * dt; pp[i * 3 + 1] += v.y * dt; pp[i * 3 + 2] += v.z * dt; pc[i * 4 + 3] = v.a * Math.min(1, v.t / v.d * 2); } for (const a of ['position', 'col', 'misura']) this.gP.attributes[a].needsUpdate = true; }
  punto(x, y, z) { return new THREE.Vector3(x, y, z).project(this.cam); }
  ondata(x, y, s, max = 92) { this.onde.push({ x, y, s, r: 2, max, v: 105 }); if (this.onde.length > 6) this.onde.shift(); }
  passate() {
    const M = (f, u) => new THREE.ShaderMaterial({ vertexShader: S.Q_V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false }), v = x => ({ value: x }); this.oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.qs = new THREE.Scene(); this.qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.qm.frustumCulled = false; this.qs.add(this.qm);
    this.mS = M(S.SFOCA_F, { t: v(null), d: v(new THREE.Vector2()), soglia: v(0) }); this.mF = M(S.FINALE_F, { t: v(null), b1: v(null), b2: v(null), b3: v(null), tR: v(this.tR), vel: v(0), uOra: this.u.uOra, quiete: v(0), lampo: v(0), rapp: v(1), sfondo: v(0), fuga: v(new THREE.Vector2(.5, .5)), cLampo: v(this.cLampo), cQuiete: v(V3('#8f98ab')) });
  }
  taglia(w, h, dpr) {
    const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); if (W === this.W && H === this.H) return; this.W = W; this.H = H; this.R.setPixelRatio(1); this.R.setSize(W, H, false); this.cam.aspect = w / h; this.rt?.dispose(); this.bl?.forEach(b => b.dispose());
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: this.liv ? 4 : 2 }); this.bl = [4, 8, 16].flatMap(k => [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, W / k | 0), Math.max(2, H / k | 0), { type: THREE.HalfFloatType, depthBuffer: false })));
  }
  passa(m, a) { this.qm.material = m; this.R.setRenderTarget(a); this.R.render(this.qs, this.oc); }
  // luce del quartiere, con passaggio graduale
  quartiere(s) { const f = Math.max(0, s) / LUNGO, i = Math.floor(f), k = Math.max(0, Math.min(1, (f - i - .90) / .10)), t = k * k * (3 - 2 * k), A = this.stati[i % 5], B = this.stati[(i + 1) % 5]; for (const n in A) { if (n === 'pulv') this.cPulv.value.copy(A.pulv).lerp(B.pulv, t); else if (typeof A[n] === 'number') this.u[n].value = A[n] + (B[n] - A[n]) * t; else { this.u[n].value.copy(A[n]).lerp(B[n], t); if (n === 'uDirSole') this.u[n].value.normalize(); } } }
  disegna(dt, V, { ora, vel = 0, quiete = 0, sfondo = 0 }) {
    const { R, u, cam } = this, o = cam.position; u.uOra.value = ora; u.uOcchio.value.copy(o); u.uPx.value = this.H / (2 * Math.tan(cam.fov * Math.PI / 360)); this.quartiere(V.s + 40);
    u.uCurva.value.set(Math.sin(V.s * .0021) * .00016, -.00011 + Math.sin(V.s * .0013 + 1) * .00005);
    this.onde.forEach(w => { if (w.r < w.max) w.r += w.v * dt * (1.05 - .8 * w.r / w.max); }); u.uOnde.value.forEach((q, i) => { const w = this.onde[i]; if (w) q.set(w.x, w.y, -w.s, w.r); else q.w = 0; });
    let n = 0; const N = this.iN.array; for (const k of V.citta.note) if (!k.presa && n < 260 && k.s > V.s - 8 && k.s < V.s + 210) { N[n * 4] = k.x; N[n * 4 + 1] = k.y; N[n * 4 + 2] = -k.s; N[n * 4 + 3] = .85; n++; } this.gN.instanceCount = n; this.iN.needsUpdate = true;
    this.cC.forEach((c, i) => { let z = o.z - ((c.z + o.z) % 420 + 420) % 420; this.iC.array.set([c.x, c.y, z, c.w], i * 4); }); this.iC.needsUpdate = true;
    this.cNota.value.fromArray(tinta(QUARTIERI[quale(V.s + 25)].accenti[quale(V.s + 25) === 3 ? 0 : 2]));
    this.anima(V); this.polvere(dt); this.lampo *= Math.exp(-dt * 5);
    for (const t of this.strie) { t.t += dt; if (t.t > .5) { t.t = -Math.random() * .4; const a = Math.random() * 6.28, r = 5 + Math.random() * 9; t.x = o.x + Math.cos(a) * r; t.y = o.y + Math.sin(a) * r * .7; t.z = o.z - 40 - Math.random() * 40; t.l = 5 + Math.random() * 9; } const al = t.t < 0 ? 0 : Math.max(0, vel - .25) * .5 * Math.sin(Math.min(1, t.t / .5) * Math.PI); t.n.m.visible = al > .01; if (al > .01) t.n.metti([[t.x, t.y, t.z], [t.x, t.y, t.z - t.l]], () => .07, () => [1, 1, 1, al]); }
    cam.updateProjectionMatrix(); R.info.reset(); R.setRenderTarget(this.rt); R.clear(); R.render(this.s, cam); this.chiamate = R.info.render.calls; this.tri = R.info.render.triangles;
    const m = this.mS.uniforms, B = this.bl; let src = this.rt.texture; for (let i = 0; i < 3; i++) { const a = B[i * 2], b = B[i * 2 + 1]; m.t.value = src; m.soglia.value = i ? 0 : 1.03; m.d.value.set(1 / a.width, 0); this.passa(this.mS, a); m.t.value = a.texture; m.soglia.value = 0; m.d.value.set(0, 1 / a.height); this.passa(this.mS, b); src = b.texture; }
    const f = this.mF.uniforms; f.t.value = this.rt.texture; f.b1.value = B[1].texture; f.b2.value = B[3].texture; f.b3.value = B[5].texture; f.vel.value = vel; f.quiete.value = quiete; f.lampo.value = this.lampo; f.rapp.value = cam.aspect; f.sfondo.value = sfondo; this.passa(this.mF, null);
  }
}
export { THREE, tinta, V3, quale };
