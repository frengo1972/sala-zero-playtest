// Sala Zero, motore 1.4.0. Copia generata: si modifica in motore/ e si rilancia incorpora_motore.mjs
// Traiettoria consigliata disegnata sull'asfalto: verde si apre, gialla si chiude, rossa si frena. Nata in PIEGA!, usata anche da APEX GP 2.
// passo({ T: Tracciato, C: Circuito, V: velocità giusta per campione, s, v, freno, acceso }) a ogni fotogramma; nascondi() quando si cambia pista.
import * as THREE from '../vendor/three.module.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), PASSO = 2.6, LARGA = .52, N = 70;
export class Traiettoria {
  constructor(scena) {
    const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 8), 4));
    for (let i = 0; i < N - 1; i++) if (i % 2) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } g.setIndex(ix);
    this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -40 })); this.m.frustumCulled = false; this.m.renderOrder = 2; this.m.visible = false; scena.add(this.m); this.o = {};
  }
  nascondi() { this.m.visible = false; }
  passo({ T, C, V, s: qui, v: va, freno, acceso }) {
    this.m.visible = !!acceso; if (!acceso) return; const P = this.m.geometry.attributes.position, K = this.m.geometry.attributes.color, s0 = Math.floor((qui + 6) / (PASSO * 2)) * PASSO * 2, dec = freno * .8, o = this.o;
    for (let i = 0; i < N; i++) {
      const s = s0 + i * PASSO, d = T.sample(T.line, s), v = T.sample(V, s), dist = Math.max(1, s - qui), arrivo = Math.sqrt(Math.max(0, va * va - 2 * dec * dist)), male = clamp((arrivo - v) / 5 + .15, 0, 1), chiudi = clamp((va - v) / 9, 0, 1), sm = ((s % T.L) + T.L) % T.L;
      for (const l of [0, 1]) { const dd = d + (l - .5) * LARGA; T.pointAt(s, dd, o); P.setXYZ(i * 2 + l, o.x, C.y(sm, dd) + .05, o.z); K.setXYZW(i * 2 + l, Math.max(chiudi, male) * .95, .75 * (1 - male), .10 * (1 - chiudi), .72 * clamp(i / 5, 0, 1) * clamp((N - i) / 22, 0, 1)); }
    } P.needsUpdate = K.needsUpdate = true;
  }
}
