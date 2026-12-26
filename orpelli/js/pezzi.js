// Modelli fatti di pezzi semplici con colore e materiale per vertice.
import * as T from './vendor/three.module.js';
import { lin } from './luci.js';
const M = new T.Matrix4(), N3 = new T.Matrix3(), v = new T.Vector3(), Qt = new T.Quaternion(), Eu = new T.Euler();
export class Pezzi {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.i = []; }
  // o: c colore, t quanto prende la tinta scelta, r ruvidità, m metallo, g brillantini o tipo di superficie, e luce propria
  metti(g, { c = 0xffffff, t = 0, r = .5, m = 0, g: gl = 0, e = 0, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 } = {}) {
    M.compose(v.set(x, y, z), Qt.setFromEuler(Eu.set(rx, ry, rz)), new T.Vector3(...(Array.isArray(s) ? s : [s, s, s]))); N3.getNormalMatrix(M);
    const P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, cc = Array.isArray(c) ? c : lin(c);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(...cc, t); this.m.push(r, m, gl, e); }
    if (g.index) for (const k of g.index.array) this.i.push(k + b); else for (let k = 0; k < P.count; k++) this.i.push(k + b);
    g.dispose(); return this;
  }
  geometria(ist) {
    const g = ist ? new T.InstancedBufferGeometry() : new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aCol', new T.Float32BufferAttribute(this.c, 4)); g.setAttribute('aMat', new T.Float32BufferAttribute(this.m, 4)); g.setIndex(this.i); return g;
  }
}
export const sfera = (r, a = 20, b = 14) => new T.SphereGeometry(r, a, b), cil = (a, b, h, n = 12, ap = false) => new T.CylinderGeometry(a, b, h, n, 1, ap), scatola = (x, y, z) => new T.BoxGeometry(x, y, z), toro = (R, r, a = 24, b = 8, arco = 6.2832) => new T.TorusGeometry(R, r, b, a, arco);
export const tornio = (pp, n = 24) => { const g = new T.LatheGeometry(pp.map(q => new T.Vector2(...q)), n); return g; };
export const tubo = (pp, r, n = 24, b = 7) => new T.TubeGeometry(new T.CatmullRomCurve3(pp.map(q => new T.Vector3(...q))), n, r, b);
export const sagoma = (pp, h, sm = .003) => { const s = pp instanceof T.Shape ? pp : new T.Shape(pp.map(q => new T.Vector2(...q))); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: sm > 0, bevelThickness: sm, bevelSize: sm, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -h / 2); return g; };
// Nastro largo l lungo una curva; giro(u) dà l'angolo attorno alla direzione.
export function striscia(pp, l, giro = () => 0, n = 30) {
  const c = new T.CatmullRomCurve3(pp.map(q => new T.Vector3(...q))), p = [], no = [], ix = [], su = new T.Vector3(0, 0, 1), t = new T.Vector3(), a = new T.Vector3(), q = new T.Vector3();
  for (let i = 0; i <= n; i++) { const u = i / n; c.getPoint(u, q); c.getTangent(u, t); a.copy(su).applyAxisAngle(t, giro(u)); const nn = new T.Vector3().crossVectors(t, a).normalize(), w = l * (typeof l === 'number' ? .5 : 0); for (const k of [-1, 1]) { p.push(q.x + a.x * w * k, q.y + a.y * w * k, q.z + a.z * w * k); no.push(nn.x, nn.y, nn.z); } if (i < n) { const j = i * 2; ix.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(no, 3)); g.setIndex(ix); return g;
}
