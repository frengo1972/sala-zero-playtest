// Modelli di latta della sagra, fatti di forme semplici con un colore per vertice. Y in alto, base di circa 0,65 di raggio.
import * as THREE from './vendor/three.module.js';
const PI = Math.PI, memo = {};
const G = {
  cubo: () => new THREE.BoxGeometry(1, 1, 1), sfera: () => new THREE.SphereGeometry(.5, 20, 14), cil: () => new THREE.CylinderGeometry(.5, .5, 1, 28), cono: () => new THREE.ConeGeometry(.5, 1, 20), tronco: () => new THREE.CylinderGeometry(.34, .5, 1, 24), coppa: () => new THREE.CylinderGeometry(.5, .32, 1, 24),
  anello: () => new THREE.TorusGeometry(.42, .08, 10, 32), filo: () => new THREE.TorusGeometry(.47, .03, 8, 36), sei: () => new THREE.CylinderGeometry(.5, .5, 1, 6), mezza: () => new THREE.SphereGeometry(.5, 24, 10, 0, 6.2832, 0, PI / 2), tubo: () => new THREE.CylinderGeometry(.5, .5, 1, 28, 1, true),
  smusso: () => { const s = new THREE.Shape(), a = .5, r = .12; s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a); s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a); const g = new THREE.ExtrudeGeometry(s, { depth: .84, bevelEnabled: true, bevelThickness: .08, bevelSize: .06, bevelOffset: -.06, bevelSegments: 2, curveSegments: 3 }); g.translate(0, 0, -.42); g.rotateX(-PI / 2); return g; },
  stella: () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + PI / 2, r = i % 2 ? .22 : .5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); return g; },
};
const base = k => memo[k] || (memo[k] = (() => { const g = G[k](); return g.index ? g.toNonIndexed() : g; })());
export class Pezzi {
  constructor() { this.p = []; this.n = []; this.c = []; }
  aggiungi(g, col, M, alto) { const N = new THREE.Matrix3().getNormalMatrix(M), v = new THREE.Vector3(), P = g.attributes.position, Q = g.attributes.normal, c = new THREE.Color(col), d = alto ? new THREE.Color(alto) : c; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const t = Math.max(0, Math.min(1, v.y + .5)); v.applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(c.r + (d.r - c.r) * t, c.g + (d.g - c.g) * t, c.b + (d.b - c.b) * t); } return this; }
  m(k, col, p = [0, 0, 0], s = 1, r = [0, 0, 0], alto = null) { const S = Array.isArray(s) ? s : [s, s, s]; return this.aggiungi(base(k), col, new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...S)), alto); }
  // tettoia a spicchi di due colori
  spicchi(a, b, y, r, h, n = 12, r2 = 0) { for (let i = 0; i < n; i++) { const g = new THREE.CylinderGeometry(r2 || .001, r, h, 3, 1, true, i / n * PI * 2, PI * 2 / n).toNonIndexed(); g.computeVertexNormals(); this.aggiungi(g, i % 2 ? a : b, new THREE.Matrix4().makeTranslation(0, y, 0)); const x = (i + .5) / n * PI * 2; this.m('sfera', i % 2 ? a : b, [Math.sin(x) * r * .97, y - h / 2, Math.cos(x) * r * .97], [r * .46, .16, r * .46]); } return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
export const LATTA = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .12, side: THREE.DoubleSide }), METALLO = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .62 }), LUCE = new THREE.MeshBasicMaterial({ vertexColors: true });
export const maglia = (f, mat = LATTA) => { const p = new Pezzi(); f(p); return new THREE.Mesh(p.geo(), mat); };
export const ROSSO = '#e8301f', ORO = '#ffab12', VERDE = '#0fae62', BLU = '#1f74f2', CREMA = '#fff0d0', NOTTE = '#0e1433', LEGNO = '#8b4a22', ORO2 = '#ffd97a';
export const TINTE = [ROSSO, ORO, VERDE, BLU];
const giro = (n, f) => { for (let i = 0; i < n; i++) f(i / n * PI * 2, i); };

// ogni banco: gruppo con parti mobili; muovi(t, d) dove d è il tempo dall'ultimo colpo
const M = {
  tamburo(g) {
    g.add(maglia(p => { p.m('cil', ROSSO, [0, .34, 0], [1.24, .62, 1.24], [0, 0, 0], '#ff5a3c').m('cil', CREMA, [0, .67, 0], [1.2, .06, 1.2]).m('cil', ORO, [0, .06, 0], [1.34, .12, 1.34]).m('cil', ORO, [0, .63, 0], [1.34, .1, 1.34]); giro(16, (a, i) => p.m('cil', CREMA, [Math.cos(a) * .635, .34, Math.sin(a) * .635], [.045, .56, .045], [Math.sin(a) * (i % 2 ? .38 : -.38), 0, -Math.cos(a) * (i % 2 ? .38 : -.38)])); p.m('stella', ROSSO, [0, .705, 0], [.62, .62, .03], [-PI / 2, 0, 0]); }));
    const b = maglia(p => { for (const s of [-1, 1]) p.m('cil', LEGNO, [s * .34, .98, .1], [.07, .7, .07], [.5, 0, s * 1]).m('sfera', CREMA, [s * .1, .82, .22], .19); }); g.add(b); return (t, d) => { b.position.y = d < .25 ? -.12 : .05 * Math.sin(t * 5); };
  },
  peperoncini(g) {
    g.add(maglia(p => { p.m('coppa', LEGNO, [0, .3, 0], [1.2, .6, 1.2], [0, 0, 0], '#c4763a').m('filo', ORO, [0, .2, 0], [1.12, 1.12, 1.6], [PI / 2, 0, 0]).m('filo', ORO, [0, .5, 0], [1.24, 1.24, 1.6], [PI / 2, 0, 0]); }));
    const q = maglia(p => giro(9, (a, i) => { const r = i % 3 ? .34 : .12; p.m('cono', '#ff2a12', [Math.cos(a) * r, .86, Math.sin(a) * r], [.26, .72, .26], [Math.sin(a) * .55, 0, -Math.cos(a) * .55], '#ff7a1c').m('sfera', VERDE, [Math.cos(a) * r * .8, .58, Math.sin(a) * r * .8], .2); })); g.add(q); return (t, d) => { q.scale.setScalar(1 + .12 * Math.exp(-d * 4) + .02 * Math.sin(t * 6)); };
  },
  petardi(g) {
    g.add(maglia(p => p.m('cil', NOTTE, [0, .06, 0], [1.24, .12, 1.24]).m('cil', ORO, [0, .13, 0], [1.1, .04, 1.1])));
    const q = maglia(p => { const u = (x, z, h) => p.m('cil', '#f0301c', [x, .12 + h / 2, z], [.34, h, .34], [0, 0, 0], '#ff6040').m('cil', ORO, [x, .16 + h, z], [.36, .1, .36]).m('cil', ORO, [x, .2, z], [.36, .08, .36]).m('cil', CREMA, [x, .3 + h, z], [.04, .26, .04], [0, 0, .3]); u(0, 0, .95); giro(6, (a, i) => u(Math.cos(a) * .37, Math.sin(a) * .37, .62 + (i % 2) * .16)); p.m('filo', CREMA, [0, .46, 0], [1.18, 1.18, 2.4], [PI / 2, 0, 0]); }); g.add(q); return (t, d) => { q.rotation.y = d < .4 ? Math.sin(d * 60) * .12 : 0; };
  },
  frittelle(g) {
    g.add(maglia(p => { p.m('cil', LEGNO, [0, .2, 0], [1.1, .4, 1.1], [0, 0, 0], '#b8692f').m('cil', CREMA, [0, .42, 0], [1.2, .06, 1.2]); giro(4, a => p.m('cil', CREMA, [Math.cos(a + .78) * .46, .6, Math.sin(a + .78) * .46], [.05, .5, .05])); p.spicchi(ORO, CREMA, .98, .66, .34, 12, .2); }));
    const q = maglia(p => p.m('anello', '#d9822b', [0, 1.26, 0], [.62, .62, 1.25], [PI / 2, 0, 0]).m('anello', '#ff8fb0', [0, 1.3, 0], [.6, .6, .9], [PI / 2, 0, 0])); g.add(q); giro(7, (a, i) => q.add(new THREE.Mesh(new THREE.SphereGeometry(.026, 6, 4), new THREE.MeshBasicMaterial({ color: [CREMA, ROSSO, BLU][i % 3] })).translateX(Math.cos(a) * .26).translateZ(Math.sin(a) * .26).translateY(1.37))); return (t, d) => { q.rotation.y = t * .7; q.position.y = .18 * Math.abs(Math.sin(Math.min(d, .6) / .6 * PI)); };
  },
  banda(g) {
    g.add(maglia(p => { p.m('cil', ROSSO, [0, .1, 0], [1.34, .2, 1.34]).m('cil', CREMA, [0, .22, 0], [1.22, .05, 1.22]); giro(10, a => p.m('sfera', ORO, [Math.cos(a) * .66, .1, Math.sin(a) * .66], .1)); }));
    const q = maglia(p => { p.m('anello', ORO, [0, .56, 0], [.86, .72, 1.5], [0, .3, 0]).m('cono', ORO, [.2, 1.02, .06], [.86, .6, .86], [PI, 0, .25], '#e07f00').m('mezza', '#7a3f00', [.27, 1.31, .06], [.7, .04, .7], [0, 0, -.25]).m('cil', ORO, [-.36, .82, .1], [.09, .5, .09], [0, 0, .5]).m('sfera', ORO2, [-.5, 1.04, .1], .15); for (let i = 0; i < 3; i++) p.m('cil', CREMA, [-.16 + i * .13, .66, .16], [.08, .24, .08]); }, METALLO); g.add(q); return (t, d) => { q.scale.set(1, 1 + .16 * Math.exp(-d * 5) * Math.cos(d * 30), 1); q.rotation.z = .07 * Math.sin(t * 4.2); };
  },
  pozzo(g) {
    g.add(maglia(p => { giro(12, (a, i) => p.m('smusso', i % 2 ? '#c9b99a' : '#a8987e', [Math.cos(a) * .55, .22, Math.sin(a) * .55], [.3, .42, .24], [0, -a + PI / 2, 0], '#f1e3c5')); p.m('cil', '#05060f', [0, .06, 0], [.92, .1, .92]); for (const s of [-1, 1]) p.m('cil', LEGNO, [s * .55, .66, -.2], [.1, .8, .1]); p.m('cubo', ORO, [0, 1.16, -.05], [1.44, .07, .46], [.6, 0, 0], ORO2).m('cubo', ORO, [0, 1.16, -.38], [1.44, .07, .46], [-.6, 0, 0], ORO2).m('cil', LEGNO, [0, .92, -.2], [.08, 1.08, .08], [0, 0, PI / 2]); }));
    const o = maglia(p => p.m('cil', '#ffd040', [0, .13, 0], [.78, .02, .78]), LUCE); g.add(o); return (t, d) => { o.scale.setScalar(.72 + .26 * Math.sin(t * 3) * .2 + .4 * Math.exp(-d * 3)); };
  },
  giostra(g) {
    g.add(maglia(p => p.m('cil', VERDE, [0, .08, 0], [1.48, .16, 1.48], [0, 0, 0], '#38d98e').m('cil', CREMA, [0, .17, 0], [1.34, .04, 1.34])));
    const q = maglia(p => { p.m('cil', ORO, [0, .55, 0], [.2, .8, .2]).spicchi(VERDE, CREMA, 1.02, .74, .4, 14).m('sfera', ORO, [0, 1.27, 0], .2); giro(6, (a, i) => { const x = Math.cos(a) * .52, z = Math.sin(a) * .52, y = .46 + (i % 2) * .12; p.m('cil', ORO, [x, .55, z], [.035, .8, .035]).m('sfera', [CREMA, '#ff9cb8', '#8fd0ff'][i % 3], [x, y, z], [.15, .16, .28], [0, -a, 0]).m('sfera', [CREMA, '#ff9cb8', '#8fd0ff'][i % 3], [x - Math.sin(a) * .13, y + .12, z + Math.cos(a) * .13], [.1, .16, .1]); }); }); g.add(q); g.userData.v = 1; let u = 0; return (t, d) => { const dt = Math.min(.05, Math.max(0, t - u)); u = t; g.userData.v += ((d < .8 ? 9 : 1) - g.userData.v) * Math.min(1, dt * 5); q.rotation.y += dt * g.userData.v; };
  },
  pesca(g) {
    g.add(maglia(p => { p.m('coppa', VERDE, [0, .26, 0], [1.3, .52, 1.3], [0, 0, 0], '#3ee39a').m('anello', CREMA, [0, .52, 0], [1.44, 1.44, 1.1], [PI / 2, 0, 0]).m('cil', '#38c9ff', [0, .47, 0], [1.14, .03, 1.14]); }));
    const q = maglia(p => giro(4, (a, i) => { const x = Math.cos(a) * .33, z = Math.sin(a) * .33, c = '#ffd21f', r = -a; p.m('sfera', c, [x, .62, z], [.38, .28, .28], [0, r + PI / 2, 0]).m('sfera', c, [x - Math.sin(a) * .13, .82, z + Math.cos(a) * .13], .24).m('cono', '#ff6a1a', [x - Math.sin(a) * .27, .81, z + Math.cos(a) * .27], [.12, .14, .12], [PI / 2, 0, a]).m('sfera', NOTTE, [x - Math.sin(a) * .2 + .07, .88, z + Math.cos(a) * .2], .05); })); g.add(q); return (t, d) => { q.rotation.y = t * .8; q.position.y = .04 * Math.sin(t * 3) + .22 * Math.exp(-d * 4) * Math.abs(Math.sin(d * 9)); };
  },
  palloncini(g) {
    g.add(maglia(p => p.m('tronco', VERDE, [0, .16, 0], [1.1, .32, 1.1], [0, 0, 0], '#38d98e').m('cil', CREMA, [0, .33, 0], [.8, .05, .8])));
    const P = [[0, 1.12, 0], [-.36, .92, .1], [.36, .92, .1], [-.18, .8, .36], [.2, .8, .36]].map((o, i) => { const m = maglia(p => p.m('sfera', ['#ff4a3a', '#ffc21a', '#27cf86', '#3d8bff', '#ff7fb2'][i], [0, 0, 0], [.46, .54, .46]).m('cil', CREMA, [0, -.4, 0], [.015, .4, .015])); m.position.set(...o); g.add(m); return m; }); g.userData.conta = n => P.forEach((m, i) => m.visible = i >= n); return (t, d) => P.forEach((m, i) => { m.position.x = [0, -.36, .36, -.18, .2][i] + .04 * Math.sin(t * 2 + i); });
  },
  specchi(g) {
    g.add(maglia(p => p.m('sei', NOTTE, [0, .07, 0], [1.34, .14, 1.34]).m('sei', BLU, [0, .16, 0], [1.2, .06, 1.2])));
    const q = maglia(p => { p.m('sei', '#bfe4ff', [0, .68, 0], [.86, .96, .86], [0, 0, 0], '#ffffff').m('sei', BLU, [0, 1.18, 0], [.96, .08, .96]).m('sei', BLU, [0, .22, 0], [.96, .08, .96]).m('cono', BLU, [0, 1.38, 0], [.7, .32, .7], [0, 0, 0], '#7fb6ff'); }, METALLO); g.add(q); return (t, d) => { q.rotation.y = t * .6 + 5 * (1 - Math.exp(-d * 2)); };
  },
  granita(g) {
    g.add(maglia(p => { p.m('coppa', CREMA, [0, .34, 0], [1.06, .68, 1.06]); giro(10, (a, i) => i % 2 && p.m('cubo', BLU, [Math.cos(a) * .44, .34, Math.sin(a) * .44], [.05, .66, .2], [0, -a, -.13])); p.m('anello', BLU, [0, .68, 0], [1.2, 1.2, .8], [PI / 2, 0, 0]); }));
    const q = maglia(p => { p.m('mezza', '#2f9bff', [0, .66, 0], [1, .92, 1], [0, 0, 0], '#b8e8ff'); giro(12, (a, i) => p.m('smusso', '#d6f3ff', [Math.cos(a) * .32, .9 + (i % 3) * .06, Math.sin(a) * .32], .12, [a, a, 0])); p.m('cil', ROSSO, [.2, 1.24, -.05], [.09, .7, .09], [0, 0, -.35]).m('cil', '#ffe23d', [-.3, 1.05, .15], [.4, .07, .4], [1.2, 0, .5]); }); g.add(q); return (t, d) => { q.scale.setScalar(1 + .14 * Math.exp(-d * 5) * Math.cos(d * 26)); };
  },
  fontana(g) {
    g.add(maglia(p => { p.m('cil', CREMA, [0, .14, 0], [1.36, .28, 1.36], [0, 0, 0], '#ffffff').m('cil', '#2a95ff', [0, .29, 0], [1.16, .03, 1.16]).m('tronco', CREMA, [0, .5, 0], [.36, .5, .36]).m('coppa', BLU, [0, .78, 0], [.84, .2, .84], [0, 0, 0], '#6fb0ff').m('cil', '#6fd0ff', [0, .89, 0], [.7, .02, .7]); }));
    const q = maglia(p => giro(8, a => { for (let k = 0; k < 5; k++) { const u = k / 4; p.m('sfera', '#7fdcff', [Math.cos(a) * (.1 + u * .42), .92 + .5 * Math.sin(u * PI * .85), Math.sin(a) * (.1 + u * .42)], .11 - u * .05); } }), LUCE); g.add(q); return (t, d) => { q.rotation.y = t; q.scale.y = 1 + .16 * Math.sin(t * 9) + 1.1 * Math.exp(-d * 3); q.position.y = -.92 * (q.scale.y - 1); };
  },
};
export function banco(t) { const g = new THREE.Group(); g.userData.muovi = M[t](g); return g; }
export const paletto = () => maglia(p => p.m('cil', ORO, [0, .06, 0], [.5, .12, .5]).m('tronco', CREMA, [0, .3, 0], [.26, .5, .26]).m('sfera', '#fff3c4', [0, .62, 0], .34));

// Fuochino: goccia di fuoco con gli occhi. Guarda verso +z, la punta va in alto.
export function fuochino() {
  const g = new THREE.Group(), u = { t: { value: 0 }, vel: { value: new THREE.Vector3() }, vivo: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: `uniform float t; uniform vec3 vel; varying vec3 n; varying vec3 p; void main(){ p=position; n=normalize(normalMatrix*normal); vec3 q=position; float k=smoothstep(-.1,1.,position.y); q.xz*=1.-.55*k*k; q.y+=k*k*(.42+.1*sin(t*13.)); q.x+=k*k*.16*sin(t*9.+position.y*3.); q+=-vel*k*k*.55; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }`, fragmentShader: `uniform float vivo; varying vec3 n,p; void main(){ float f=pow(max(0.,n.z),.8); vec3 a=vec3(.95,.06,.0),b=vec3(1.,.27,.015),c=vec3(1.,.62,.12); vec3 k=mix(a,b,smoothstep(.1,.55,f)); k=mix(k,c,smoothstep(.45,1.,f-.35*max(0.,p.y))); k=mix(vec3(dot(k,vec3(.3)))*vec3(.5,.55,.8),k*1.05,vivo); gl_FragColor=vec4(k,1.); }` });
  const c = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), m); g.add(c); const occhi = new THREE.Group(), nero = new THREE.MeshBasicMaterial({ color: '#1a0b12' }), bianco = new THREE.MeshBasicMaterial({ color: '#ffffff' }), sf = new THREE.SphereGeometry(1, 14, 10), pu = [];
  for (const s of [-1, 1]) { const o = new THREE.Mesh(sf, bianco); o.scale.set(.27, .34, .12); o.position.set(s * .33, .1, .86); const q = new THREE.Mesh(sf, nero); q.scale.set(.15, .2, .08); q.position.set(s * .33, .1, .96); const l = new THREE.Mesh(sf, bianco); l.scale.set(.05, .06, .04); l.position.set(s * .33 + .05, .17, 1.03); occhi.add(o, q, l); pu.push(q, l); }
  const bocca = new THREE.Mesh(new THREE.TorusGeometry(.15, .045, 8, 14, PI), nero); bocca.rotation.z = PI; bocca.position.set(0, -.24, .93); occhi.add(bocca); g.add(occhi);
  g.userData = { u, muovi(t, vx, vy, vivo = 1) { u.t.value = t; u.vel.value.set(vx, vy, 0).multiplyScalar(1 / 26); u.vivo.value += (vivo - u.vivo.value) * .1; const l = Math.hypot(vx, vy) || 1, k = Math.min(1, l / 8) * .09; pu.forEach((q, i) => { const s = i < 2 ? -1 : 1; q.position.x = s * .33 + vx / l * k + (i % 2 ? .05 : 0); q.position.y = .1 + vy / l * k + (i % 2 ? .07 : 0); }); const b = (t * .7) % 3 < .1 ? .12 : 1; occhi.scale.y = b; bocca.scale.set(1, l > 14 ? 1.7 : 1, 1); } }; return g;
}
// aletta: pivot in 0, punta verso +x
export function aletta() {
  const s = new THREE.Shape(); s.absarc(0, 0, .27, PI * .52, PI * 1.48); s.absarc(1.95, 0, .16, -PI * .48, PI * .48); s.closePath(); const f = (d, k, m) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .04, bevelThickness: .06, bevelSegments: 3, curveSegments: 12 }); return new THREE.Mesh(g, m); };
  const g = new THREE.Group(), a = f(.36, 0, new THREE.MeshStandardMaterial({ color: ROSSO, roughness: .25, metalness: .1 })); a.position.z = .1; const b = f(.02, 0, new THREE.MeshStandardMaterial({ color: CREMA, roughness: .4 })); b.scale.set(.86, .56, 1); b.position.set(.05, 0, .52); const c = new THREE.Mesh(new THREE.SphereGeometry(.17, 18, 12), new THREE.MeshStandardMaterial({ color: ORO, roughness: .2, metalness: .85 })); c.position.z = .6; g.add(a, b, c); return g;
}
export { THREE };
