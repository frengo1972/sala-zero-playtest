// Oggetti solidi fatti di triangoli: strumenti, vaschetta, stampo. Ogni vertice: posizione, normale, tinta e materiale
// (1 plastica, 0,8 opaco ruvido, 0,6 perla, 0,2 metallo). Entrano nello stesso schermo di perline e brillantini.
import { MURO, PIANO, VASCA, PASSO_GRIGLIA, CELLA } from './materia.js';
import { modelli } from './giocattoli.js';
const piu = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norma = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
export class Maglia {
  constructor() { this.v = []; }
  tri(a, b, c, na, nb, nc, t) { this.v.push(...a, ...na, ...t, ...b, ...nb, ...t, ...c, ...nc, ...t); }
  // Tubo lungo una serie di punti, con un raggio per punto. Le estremità sono chiuse.
  tubo(punti, raggi, t, lati = 10) {
    const anelli = punti.map((p, i) => { const d = norma(piu(punti[Math.min(i + 1, punti.length - 1)], punti[Math.max(i - 1, 0)], -1)), u = norma(croce(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = croce(d, u), r = Array.isArray(raggi) ? raggi[i] : raggi; return { p, d, r, n: Array.from({ length: lati + 1 }, (_, k) => { const a = k / lati * 2 * Math.PI; return u.map((x, j) => x * Math.cos(a) + w[j] * Math.sin(a)); }) }; });
    for (let i = 0; i + 1 < anelli.length; i++) { const A = anelli[i], B = anelli[i + 1]; for (let k = 0; k < lati; k++) { const q = [[A, k], [B, k], [B, k + 1], [A, k + 1]].map(([z, j]) => [piu(z.p, z.n[j], z.r), z.n[j]]); this.tri(q[0][0], q[1][0], q[2][0], q[0][1], q[1][1], q[2][1], t); this.tri(q[0][0], q[2][0], q[3][0], q[0][1], q[2][1], q[3][1], t); } }
    for (const [z, s] of [[anelli[0], -1], [anelli.at(-1), 1]]) { const n = z.d.map(x => x * s); for (let k = 0; k < lati; k++) this.tri(z.p, piu(z.p, z.n[k], z.r), piu(z.p, z.n[k + 1], z.r), n, n, n, t); }
    return this;
  }
  // Ellissoide.
  uovo(c, r, t, lati = 12) {
    lati += lati & 1;
    const P = (i, k) => { const a = i / (lati / 2) * Math.PI, b = k / lati * 2 * Math.PI, q = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; return [c.map((x, j) => x + q[j] * r[j]), norma(q.map((x, j) => x / r[j]))]; };
    for (let i = 0; i < lati / 2; i++) for (let k = 0; k < lati; k++) { const q = [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)]; this.tri(q[0][0], q[1][0], q[2][0], q[0][1], q[1][1], q[2][1], t); this.tri(q[0][0], q[2][0], q[3][0], q[0][1], q[2][1], q[3][1], t); }
    return this;
  }
  // Scatola con gli spigoli che prendono luce: la normale piega vicino al bordo.
  scatola(c, m, t) {
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const u = (a + 1) % 3, w = (a + 2) % 3, P = (i, j) => { const p = [...c]; p[a] += s * m[a]; p[u] += i * m[u]; p[w] += j * m[w]; return p; }, N = (i, j) => { const n = [0, 0, 0]; n[a] = s; n[u] = i * 0.28; n[w] = j * 0.28; return norma(n); }; this.tri(P(-1, -1), P(1, -1), P(1, 1), N(-1, -1), N(1, -1), N(1, 1), t); this.tri(P(-1, -1), P(1, 1), P(-1, 1), N(-1, -1), N(1, 1), N(-1, 1), t); }
    return this;
  }
}
const LEGNO = [0.62, 0.40, 0.21, 1], ACCIAIO = [0.80, 0.82, 0.85, 0.2], ROSA = [0.86, 0.30, 0.42, 1], CREMA = [0.93, 0.91, 0.86, 1];
const FORME = {
  // Origine in basso, asse verso l'alto.
  frusta() {
    const m = new Maglia();
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4, l = []; for (let i = 0; i <= 28; i++) { const s = i / 28 * 2 - 1, y = Math.abs(s), r = 0.0165 * Math.sin(Math.PI * Math.min(1, y * 0.5 + 0.5 * y ** 0.55)) + 0.004 * y; l.push([Math.sign(s) * r * Math.cos(a), 0.064 * y ** 1.25, Math.sign(s) * r * Math.sin(a)]); } m.tubo(l, 0.00085, ACCIAIO, 7); }
    return m.tubo([[0, 0.060, 0], [0, 0.074, 0]], 0.0054, ACCIAIO, 16).tubo([[0, 0.073, 0], [0, 0.080, 0], [0, 0.11, 0], [0, 0.145, 0], [0, 0.151, 0]], [0.0052, 0.0066, 0.0056, 0.0072, 0.0048], LEGNO, 18);
  },
  griglia() {
    const m = new Maglia(), P = PASSO_GRIGLIA, H = P * 2;
    for (let i = -2; i <= 2; i++) m.scatola([i * P, 0.0035, 0], [0.0008, 0.0045, H], ACCIAIO).scatola([0, 0.0035, i * P], [H, 0.0045, 0.0008], ACCIAIO);
    return m.tubo([[-0.012, 0.004, H], [-0.006, 0.013, H + 0.012], [0, 0.022, H + 0.022]], 0.0017, ACCIAIO, 9).tubo([[0.012, 0.004, H], [0.006, 0.013, H + 0.012], [0, 0.022, H + 0.022]], 0.0017, ACCIAIO, 9).tubo([[0, 0.019, H + 0.020], [0, 0.026, H + 0.032], [0, 0.052, H + 0.075], [0, 0.055, H + 0.080]], [0.0045, 0.0062, 0.0068, 0.0045], ROSA, 18);
  },
  pennello() {
    const m = new Maglia();
    for (let i = 0; i < 46; i++) { const a = i * 2.4, q = Math.sqrt(i / 46), x = Math.cos(a) * q, z = Math.sin(a) * q; m.tubo([[x * 0.0125, 0.0005 + 0.001 * (i % 3), z * 0.004], [x * 0.0115, 0.012, z * 0.0038], [x * 0.0095, 0.026, z * 0.0034]], [0.0007, 0.0011, 0.0012], [0.80 - 0.1 * (i % 3), 0.66 - 0.1 * (i % 3), 0.46 - 0.08 * (i % 3), 0.8], 5); }
    return m.scatola([0, 0.031, 0], [0.0115, 0.008, 0.0044], ACCIAIO).tubo([[0, 0.038, 0], [0, 0.05, 0], [0, 0.085, 0], [0, 0.125, 0]], [0.0062, 0.0048, 0.0058, 0.0032], ROSA, 16);
  },
  // Stecco di legno con la punta tonda. La punta è nell'origine.
  stecco() { return new Maglia().tubo([[0, 0, 0], [0, 0.0012, 0], [0, 0.004, 0], [0, 0.012, 0], [0, 0.095, 0], [0, 0.098, 0]], [0.0012, 0.0026, 0.0034, 0.0037, 0.0037, 0.0028], LEGNO, 16); },
  // Sacca con il beccuccio di metallo.
  beccuccio() {
    return new Maglia().tubo([[0, 0, 0], [0, 0.020, 0]], [0.0030, 0.0074], ACCIAIO, 18).tubo([[0, 0.018, 0], [0, 0.030, 0], [0, 0.052, 0], [0, 0.072, 0], [0, 0.088, 0], [0, 0.097, 0]], [0.0078, 0.0118, 0.0170, 0.0165, 0.0095, 0.0045], ROSA, 20).tubo([[0, 0.096, 0], [0, 0.102, 0], [0, 0.112, 0]], [0.0045, 0.0075, 0.0100], CREMA, 14);
  },
  // Cucchiaio da impasto: conca in basso, manico verso l'alto e di lato.
  cucchiaio() {
    const m = new Maglia(), R = 0.024, N = 8, K = 24, P = (i, k) => { const a = i / N * 1.45, b = k / K * 2 * Math.PI; return [Math.sin(a) * Math.cos(b), -Math.cos(a), Math.sin(a) * Math.sin(b)]; };
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const q = [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)], v = q.map(n => [n[0] * R, n[1] * R * 0.8, n[2] * R]); m.tri(v[0], v[1], v[2], q[0], q[1], q[2], ACCIAIO); m.tri(v[0], v[2], v[3], q[0], q[2], q[3], ACCIAIO); }
    const orlo = Array.from({ length: 33 }, (_, k) => { const n = P(N, k / 32 * K); return [n[0] * R, n[1] * R * 0.8, n[2] * R]; });
    return m.tubo(orlo, 0.0009, ACCIAIO, 8).tubo([[0.023, -0.002, 0], [0.034, 0.012, 0], [0.062, 0.055, 0], [0.095, 0.115, 0]], [0.002, 0.0024, 0.0026, 0.0045], ACCIAIO, 14);
  },
  vasca() {
    const m = new Maglia(), { x, z, y, alta } = VASCA, s = 0.0016, h = (alta - y) / 2 + 0.001;
    for (const k of [-1, 1]) m.scatola([k * (x + s), y + h - 0.002, 0], [s, h, z + 2 * s], CREMA).scatola([0, y + h - 0.002, k * (z + s)], [x + 2 * s, h, s], CREMA);
    return m;
  },
  // Mensola sotto al muro: raccoglie quello che cade.
  mensola() { const z = MURO.mensola + 0.0065; return new Maglia().scatola([0, PIANO.y + 0.021, z], [0.093, 0.024, 0.0042], LEGNO).scatola([0, PIANO.y + 0.0455, z - 0.0005], [0.0935, 0.0016, 0.0052], [0.70, 0.47, 0.26, 1]); },
  stampo() {
    const m = FORME.vasca(), { x, z } = VASCA, L = CELLA.lato, h = (CELLA.alta - 0.0085) / 2, t = [0.95, 0.95, 0.94, 1];
    for (let i = -3; i < 3; i++) m.scatola([(i + 0.5) * L, 0.0085 + h, 0], [0.0011, h, z], t); for (let i = -2; i < 2; i++) m.scatola([0, 0.0085 + h, (i + 0.5) * L], [x, h, 0.0011], t);
    return m;
  }
};
export const SOLIDI_V = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aT;uniform mat4 uVP,uM;out vec3 vP,vN,vL;out vec4 vT;
void main(){vL=aP;vP=(uM*vec4(aP,1.)).xyz;vN=mat3(uM)*aN;vT=aT;gl_Position=uVP*vec4(vP,1.);}`;
Object.assign(FORME, modelli(Maglia), { goccia: () => new Maglia().tubo([[0, 0.0012, 0], [0, 0, 0], [0, -0.0018, 0], [0, -0.0036, 0], [0, -0.0050, 0], [0, -0.0060, 0], [0, -0.0064, 0]], [0.0004, 0.0007, 0.0012, 0.0019, 0.0021, 0.0014, 0.0003], [1, 1, 1, 1], 14) });
// uVelo: quanto slime è rimasto, altezza dell'oggetto, fin dove si era bagnato, seme. uVeloC: pigmenti e bianco.
export const SOLIDI_F = `in vec3 vP,vN,vL;in vec4 vT;uniform vec3 uOcchio;uniform vec4 uVelo,uVeloC;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
float ca(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float mo(vec3 p){vec3 i=floor(p),g=fract(p);g=g*g*(3.-2.*g);vec2 e=vec2(0.,1.);return mix(mix(mix(ca(i),ca(i+e.yxx),g.x),mix(ca(i+e.xyx),ca(i+e.yyx),g.x),g.y),mix(mix(ca(i+e.xxy),ca(i+e.yxy),g.x),mix(ca(i+e.xyy),ca(i+e.yyy),g.x),g.y),g.z);}
float spesso(vec3 l){vec3 q=l*vec3(260.,95.,260.)+uVelo.w;float h=l.y/uVelo.y;return uVelo.x*1.6-h*.55-(.65*mo(q)+.35*mo(q*2.3))*.75-6.*max(0.,h-uVelo.z);}
void main(){vec3 d=vP-uOcchio,n=normalize(vN);n=dot(n,d)>0.?-n:n;o1=vT;
 if(uVelo.x>.001){float s=uVelo.x>1.5?1.:spesso(vL),k=smoothstep(0.,.10,s);if(k>0.){
  if(uVelo.x<1.5){float e=.0006;vec3 g=vec3(spesso(vL+vec3(e,0.,0.)),spesso(vL+vec3(0.,e,0.)),spesso(vL+vec3(0.,0.,e)))-s;n=normalize(n-clamp(g*2.2,-.55,.55)*k*(1.-smoothstep(.1,.7,s)*.6));}
  float op=uVelo.x>1.5?1.:(.68+.25*smoothstep(.03,.6,uVeloC.a))*(.65+.35*smoothstep(.0,.4,s));vec3 t=exp(-uVeloC.rgb*2.1);o1=vec4(mix(vT.rgb*exp(-uVeloC.rgb*.45),t*.95,op)*k+vT.rgb*(1.-k),mix(vT.a,1.,k));}}
 o0=vec4(n,length(d));}`;
// Matrice: asse verticale dell'oggetto lungo k, girato di a attorno a sé, origine in p.
export function posa(p, k = [0, 1, 0], a = 0) {
  k = norma(k); const u = norma(croce(k, [0, 0, 1])), w = croce(u, k), c = Math.cos(a), s = Math.sin(a), x = u.map((q, i) => q * c + w[i] * s), z = croce(x, k);
  return new Float32Array([...x, 0, ...k, 0, ...z, 0, ...p, 1]);
}
export class Solidi {
  constructor(gl) { this.gl = gl; this.fatti = {}; }
  prendi(nome) {
    if (this.fatti[nome]) return this.fatti[nome];
    const { gl } = this, d = new Float32Array(FORME[nome]().v), vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); }
    return this.fatti[nome] = { vao, n: d.length / 10 };
  }
}
