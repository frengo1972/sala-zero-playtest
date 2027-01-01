// Aerei, ordigni, sottomarino e missile: forme costruite dalle misure vere, in metri. x avanti, y su, z a destra.
import { programma } from './motore/gl.js';
import { COMUNE } from './shader.js';
const { PI, sin, cos, sqrt, max, min, abs, hypot } = Math, lim = (v, a = 0, b = 1) => max(a, min(b, v));

const V = COMUNE + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;
uniform mat4 uVPr;uniform mat3 uAssi;uniform vec3 uDove;uniform float uScala,uGiraE;out vec3 vP,vN,vL,vLn;out vec4 vC;
void main(){vec3 p=aP,n=aN;vL=p;vLn=n;vec3 r=uAssi*(p*uScala)+uDove;vP=r+uCam;vN=uAssi*n;vC=aC;gl_Position=uVPr*vec4(r,1.);}`;
const F = COMUNE + `in vec3 vP,vN,vL,vLn;in vec4 vC;out vec4 o;uniform float uGrana,uSotto,uBollente;uniform vec3 uStella;
float riga(float x,float l){float w=fwidth(x)+.004;return smoothstep(w,0.,abs(fract(x/l+.5)-.5)*l)*min(1.,.03/w);}
void main(){vec3 V=uCam-vP;float D=length(V);V/=D;vec3 N=dot(vN,vN)>1e-8?normalize(vN):V;if(dot(N,V)<0.)N=-N;vec3 c=vC.rgb;float m=vC.a; // m: 0 vernice, 1 metallo, 2 vetro, 3 luce propria, 4 tessuto
 float n=textureLod(uRum,vL*.13,0.).b,n2=textureLod(uRum,vL*vec3(.9,2.1,2.1),0.).g;float pan=0.;
 if(m<1.5){pan=max(riga(vL.x,uGrana),riga(abs(vLn.y)>.7?vL.z:vL.y,uGrana*.8));float r=hash(floor(vec2(vL.x/uGrana,(abs(vLn.y)>.7?vL.z:vL.y)/uGrana/.8))+3.);c*=(.92+.14*r)*(.9+.2*n)*(1.-pan*.4);}
 if(uStella.z>0.){vec2 s=(vec2(vL.x,vLn.y>.5&&abs(vL.z)>4.?-(abs(vL.z)):vL.y)-vec2(uStella.x,vLn.y>.5?-15.:uStella.y))/uStella.z;if(abs(vLn.z)>.6||(vLn.y>.8&&vL.z<-4.)){if(vLn.y>.5)s=vec2(s.y,-s.x);float r=length(s),a=atan(s.x,s.y);float k=abs(mod(a+PI/5.,2.*PI/5.)-PI/5.);float st=step(r*cos(k-PI/5.*0.)*.5+r*sin(k)*1.2,.42);if(r<1.){c=mix(vec3(.02,.04,.12),vec3(.75),st);m=0.;}else if(abs(s.x)<2.&&abs(s.y)<.28){c=vec3(.75);m=0.;}}}
 vec3 U=su(vP),sl=soleA(vP),ci=cieloA(dot(U,uSole));float nu=dot(N,U),la=max(dot(N,uSole),0.);vec3 terra=vec3(.11,.13,.15)*(sl*max(dot(U,uSole),0.)*.5+ci);vec3 amb=mix(terra,ci,.5+.5*nu);
 vec3 R=reflect(-V,N);float ry=dot(R,U);vec3 rc=mix(terra*1.2,cielo(normalize(vec3(R.x,abs(ry)+.02,R.z)))*1.1+.0,smoothstep(-.12,.06,ry));float F0=m>.5&&m<1.5?.62:.045,Fr=F0+(1.-F0)*pow(1.-max(dot(N,V),0.),5.),lu=m>1.5?900.:m>.5?55.:28.;
 vec3 H=normalize(V+uSole);float sp=pow(max(dot(N,H),0.),lu)*(lu+8.)/25.;vec3 l;
 if(m>2.5&&m<3.5)l=calore(c.r)*c.g;else if(m>3.5)l=c*(sl*(la*.55+.28*max(dot(-N,uSole),0.)+.08)+amb*.8+lume(vP,N,.5));
 else if(m>1.5)l=vec3(.012,.016,.02)*(sl*la+amb)+rc*Fr*1.3+sl*sp*Fr;
 else if(m>.5)l=c*(sl*la*.3+amb*.3+lume(vP,N,.1)*.6)+c*rc*Fr*(.75+.35*n2)+c*sl*sp*Fr*.45;
 else l=c*(sl*la+amb+lume(vP,N,.1))+rc*Fr*.5+sl*sp*Fr*.3;
 if(uSotto>.5){c=min(c,vec3(.13));float k=.5+.5*N.y;float ca=pow(r3(vec3(vP.xz*.045,uTempo*.05)).r,2.)*2.2;l=c*vec3(.16,.62,.95)*(k*(.9+ca*2.2*step(0.,N.y))+.2)*exp(quota(vP)*.01);}
 if(uBollente>0.)l+=calore(uBollente*smoothstep(-.9,.9,vL.x));
 o=vec4(clamp(l,0.,6e4),codD(D));}`;

export class Forma {
  constructor() { this.v = []; }
  tri(a, b, c) { const u = [0, 1, 2].map(i => b.p[i] - a.p[i]), v = [0, 1, 2].map(i => c.p[i] - a.p[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n); if (l < 1e-9) return; for (const q of [a, b, c]) this.v.push(...q.p, ...(q.n || n.map(x => x / l)), ...q.c); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  // corpo: sezioni [x, raggio y, raggio z, centro y, centro z, colore], lisce
  corpo(S, col, n = 28, o = [0, 0, 0], colore = null) {
    const g = S.map((s, j) => { const a = S[max(0, j - 1)], b = S[min(S.length - 1, j + 1)], dx = b[0] - a[0] || 1e-3, dr = ((b[1] - a[1]) + (b[2] - a[2])) / 2 / dx; return Array.from({ length: n + 1 }, (_, i) => { const f = i / n * 2 * PI, y = cos(f), z = sin(f), N = [-dr * (dx > 0 ? 1 : 1), y * s[2], z * s[1]], l = hypot(...N) || 1, M = [N[0] * hypot(N[1], N[2]), N[1], N[2]], q = hypot(...M) || 1; const p = [s[0] + o[0], (s[3] || 0) + y * s[1] + o[1], (s[4] || 0) + z * s[2] + o[2]]; return { p, n: M.map(v => v / q), c: colore?.(s[0], y, z, j) || col }; }); });
    for (let j = 0; j < g.length - 1; j++) for (let i = 0; i < n; i++) this.quad(g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1]);
  }
  // ala: due o più stazioni [x del bordo d'attacco, y, z, corda, spessore relativo]; verticale scambia y e z
  ala(S, col, vert = false, colore = null) {
    const P = []; for (let i = 0; i <= 10; i++) P.push([i / 10, 1]); for (let i = 9; i > 0; i--) P.push([i / 10, -1]); const sp = x => 5 * (0.2969 * sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const g = S.map(([x, y, z, c, t]) => P.map(([f, s]) => { const e = f * f, h = sp(e) * t * c * s; return [x - e * c, vert ? y : y + h, vert ? z + h : z]; })), N = P.length, nn = (j, i) => { const a = g[j][(i + N - 1) % N], b = g[j][(i + 1) % N], k = j ? j - 1 : 1, c = g[j][i], d = g[k][i], u = b.map((v, q) => v - a[q]), w = d.map((v, q) => (v - c[q]) * (j ? 1 : -1)); let m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = hypot(...m) || 1; m = m.map(v => v / l); const giusto = P[i][1] * (vert ? m[2] : m[1]); return giusto < 0 && i && i < 10 || i > 10 && giusto < 0 ? m.map(v => -v) : m; };
    const q = (j, i) => ({ p: g[j][i % N], n: nn(j, i % N), c: colore?.(j, P[i % N]) || col }); for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < N; i++) this.quad(q(j, i), q(j + 1, i), q(j + 1, i + 1), q(j, i + 1)); const f = S.length - 1; for (let i = 1; i < 10; i++) { const a = g[f][i], b = g[f][i + 1], c = g[f][(N - i - 1) % N], d = g[f][N - i]; this.quad({ p: a, c: col }, { p: b, c: col }, { p: c, c: col }, { p: d, c: col }); }
  }
  doppia(S, col, v, c) { this.ala(S, col, v, c); this.ala(S.map(s => [s[0], s[1], -s[2], s[3], s[4]]), col, v, c); }
  scatola(a, b, col) { const P = (i, j, k) => ({ p: [i ? b[0] : a[0], j ? b[1] : a[1], k ? b[2] : a[2]], c: col }); for (const [x, y, z, w] of [[[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]]) this.quad(P(...x), P(...y), P(...z), P(...w)); }
}
const METALLO = [0.78, 0.79, 0.81, 1], VETRO = [0, 0, 0, 2], NERO = [0.035, 0.036, 0.04, 0], BIANCO = [0.72, 0.73, 0.74, 0], SCURO = [0.07, 0.072, 0.075, 0];
// fusoliera: profilo liscio con naso e coda ovali
const fuso = (x0, x1, R, naso, coda, yc = 0, punta = 0.06, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const f = i / n, x = x1 + (x0 - x1) * f, a = (x1 - x) / naso, b = (x - x0) / coda, k = a < 1 ? sqrt(max(0, 1 - (1 - a) ** 2)) : b < 1 ? punta + (1 - punta) * (1 - (1 - b) ** 2.1) : 1, r = max(R * k, 0.01); return [x, r, r, b < 1 ? yc * (1 - b) ** 2 : 0]; });
const pale = (x, y, z, R, n, col, giro) => { const f = new Forma(); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + giro, c = cos(a), s = sin(a), p = (r, w, d) => ({ p: [x + d, y + c * r - s * w, z + s * r + c * w], n: [1, 0, 0], c: col }); f.quad(p(0.2, -0.16, 0.06), p(R * 0.5, -0.24, 0.05), p(R * 0.5, 0.24, -0.05), p(0.2, 0.16, -0.06)); f.quad(p(R * 0.5, -0.24, 0.05), p(R, -0.14, 0.02), p(R, 0.14, -0.02), p(R * 0.5, 0.24, -0.05)); } return f.v; };

export const FORME = {
  b29() { // 30,2 m × 43,1 m
    const f = new Forma(), R = 1.46; f.corpo(fuso(-16.2, 14, R, 3.1, 11, 0.75, 0.16, 40), METALLO, 32, [0, 0, 0], (x, y, z) => x > 11.1 && (y > -0.55 || x > 12.4) ? ((abs(z) < 0.05 || abs(x * 1.6 % 1) < 0.09) ? METALLO : VETRO) : x < -15.6 ? VETRO : METALLO);
    for (const [x, y] of [[7.5, 1.35], [-3.4, 1.35], [7, -1.35], [-5.5, -1.2]]) f.corpo([[x + 0.75, 0.05, 0.1, y], [x + 0.5, 0.36, 0.55, y], [x, 0.48, 0.72, y], [x - 0.5, 0.36, 0.55, y], [x - 0.75, 0.05, 0.1, y]], METALLO, 14);
    const a = 0.085, ala = [[5.6, -0.15, 1.1, 5.3, 0.2], [4.75, 0.15, 7.6, 4.1, 0.18], [4.0, 0.75, 14.2, 3.0, 0.15], [3.2, 1.35, 20.4, 2.1, 0.11], [2.5, 1.5, 21.55, 0.9, 0.09]]; f.doppia(ala, METALLO);
    for (const z of [4.55, 8.95]) for (const s of [1, -1]) { const y = (z - 1) * a - 0.25, o = [z < 5 ? 7.4 : 6.9, y, z * s]; f.corpo([[0.5, 0.42, 0.42], [0.42, 0.66, 0.66], [0.1, 0.78, 0.78], [-1.4, 0.82, 0.8], [-3.4, 0.74, 0.66, -0.05], [-5.2, 0.5, 0.4, 0.05], [-6.6, 0.1, 0.08, 0.15]], METALLO, 20, o, (x, yy) => x > 0.45 ? NERO : x > 0.0 ? SCURO : METALLO); f.corpo([[0.5, 0.01, 0.01], [0.5, 0.45, 0.45]], NERO, 14, o); f.corpo([[1.15, 0.02, 0.02], [1.0, 0.16, 0.16], [0.5, 0.22, 0.22]], SCURO, 12, o); }
    f.doppia([[-12.1, 0.75, 0.3, 3.5, 0.11], [-12.9, 0.75, 4.6, 2.3, 0.1], [-13.5, 0.75, 6.55, 1.1, 0.08]], METALLO); f.ala([[-7.0, 1.2, 0, 7.6, 0.05], [-10.6, 2.4, 0, 5.2, 0.09], [-12.3, 5.2, 0, 3.6, 0.09], [-13.4, 6.5, 0, 1.7, 0.08]], METALLO, true);
    f.eliche = [[8.1, 0.05, 4.55], [8.1, 0.05, -4.55], [7.6, 0.42, 8.95], [7.6, 0.42, -8.95]]; f.raggioE = 2.53; f.pale = 4; f.grana = 1.25; f.stella = [-8.4, 0.3, 0.8]; f.colE = [0.05, 0.05, 0.055, 0]; return f;
  },
  tu95() { // 46,2 m × 50 m, verniciato di bianco contro il lampo
    const f = new Forma(), R = 1.45; f.corpo(fuso(-23, 23, R, 4.5, 15, 0.9, 0.2, 44), BIANCO, 30, [0, 0, 0], (x, y) => x > 20.2 && y > -0.2 && y < 0.95 && x < 22.4 ? VETRO : x < -22.4 ? VETRO : x > 18.2 && x < 20 && y > 0.72 ? VETRO : BIANCO);
    f.doppia([[10.2, 0.55, 1.1, 8.4, 0.14], [5.4, 0.45, 7.6, 6.2, 0.13], [0.0, 0.15, 15.2, 4.9, 0.12], [-7.0, -0.35, 24.3, 3.3, 0.1], [-8.1, -0.35, 25, 1.6, 0.08]], BIANCO);
    for (const [z, x, y] of [[6.5, 10.4, 0.05], [12.7, 5.6, -0.15]]) for (const s of [1, -1]) { const o = [x, y, z * s]; f.corpo([[1.3, 0.02, 0.02], [0.9, 0.34, 0.34], [0, 0.52, 0.52], [-0.4, 0.62, 0.62], [-3, 0.72, 0.66], [-6.5, 0.66, 0.55], [-9.5, z < 8 ? 0.9 : 0.3, z < 8 ? 0.7 : 0.25, 0], [-13, z < 8 ? 0.55 : 0.05, z < 8 ? 0.45 : 0.05, 0.1], [-15.5, 0.04, 0.04, 0.2]], BIANCO, 18, o, x1 => x1 > 0 ? METALLO : BIANCO); }
    f.doppia([[-16.3, 0.95, 0.3, 4.2, 0.1], [-20.1, 0.95, 6.2, 2.5, 0.09], [-20.8, 0.95, 7.35, 1.3, 0.08]], BIANCO); f.ala([[-10, 1.4, 0, 10.5, 0.05], [-14.2, 2.6, 0, 7.6, 0.09], [-19.2, 7.3, 0, 4.2, 0.09], [-20.6, 8.6, 0, 1.9, 0.07]], BIANCO, true);
    f.eliche = [[11.3, 0.05, 6.5], [11.3, 0.05, -6.5], [6.5, -0.15, 12.7], [6.5, -0.15, -12.7]]; f.raggioE = 2.8; f.pale = 4; f.doppie = 0.9; f.grana = 1.5; f.colE = [0.3, 0.3, 0.31, 1]; return f;
  },
  littleboy() { const f = new Forma(), c = [0.09, 0.1, 0.09, 0]; f.corpo([[1.5, 0.02, 0.02], [1.47, 0.2, 0.2], [1.3, 0.33, 0.33], [1, 0.355, 0.355], [-0.2, 0.355, 0.355], [-0.75, 0.24, 0.24], [-1.5, 0.19, 0.19]], c, 24); for (const s of [0, 1, 2, 3]) { const a = s * PI / 2 + PI / 4, y = cos(a), z = sin(a), p = (x, r, e) => ({ p: [x, y * r - z * e, z * r + y * e], c }); f.quad(p(-0.5, 0.25, 0), p(-0.9, 0.53, 0), p(-1.5, 0.53, 0), p(-1.5, 0.18, 0)); const b = a + PI / 2, Y = cos(b) * 0.53, Z = sin(b) * 0.53; f.quad({ p: [-1.0, y * 0.53, z * 0.53], c }, { p: [-1.5, y * 0.53, z * 0.53], c }, { p: [-1.5, Y, Z], c }, { p: [-1.0, Y, Z], c }); } f.grana = 0.7; return f; },
  fatman() { const f = new Forma(), c = [0.52, 0.36, 0.1, 0], n = [0.05, 0.05, 0.05, 0]; f.corpo([[1.62, 0.02, 0.02], [1.58, 0.2, 0.2], [1.35, 0.48, 0.48], [1, 0.67, 0.67], [0.55, 0.75, 0.75], [0.05, 0.76, 0.76], [-0.45, 0.66, 0.66], [-0.9, 0.5, 0.5], [-1.62, 0.3, 0.3]], c, 28, [0, 0, 0], x => abs(x - 0.95) < 0.05 || abs(x + 0.45) < 0.03 ? n : c); for (const s of [0, 1, 2, 3]) { const a = s * PI / 2 + PI / 4, y = cos(a), z = sin(a), R = 1.0, b = a + PI / 2, Y = cos(b) * R, Z = sin(b) * R; f.quad({ p: [-0.75, y * 0.5, z * 0.5], c }, { p: [-0.9, y * R, z * R], c }, { p: [-1.66, y * R, z * R], c }, { p: [-1.66, y * 0.3, z * 0.3], c }); f.quad({ p: [-0.95, y * R, z * R], c }, { p: [-1.66, y * R, z * R], c }, { p: [-1.66, Y, Z], c }, { p: [-0.95, Y, Z], c }); } f.grana = 0.8; return f; },
  zar() { const f = new Forma(), c = [0.3, 0.33, 0.34, 0]; f.corpo([[4, 0.03, 0.03], [3.9, 0.45, 0.45], [3.4, 0.82, 0.82], [2.6, 1.03, 1.03], [-0.8, 1.05, 1.05], [-2.6, 0.72, 0.72], [-4, 0.5, 0.5]], c, 30); for (const s of [0, 1, 2, 3]) { const a = s * PI / 2 + PI / 4, y = cos(a), z = sin(a); f.quad({ p: [-1.9, y * 0.85, z * 0.85], c }, { p: [-3.1, y * 1.45, z * 1.45], c }, { p: [-4, y * 1.45, z * 1.45], c }, { p: [-4, y * 0.5, z * 0.5], c }); } f.grana = 1.3; return f; },
  paracadute() { // calotta da 1.600 m², spicchi e funi
    const f = new Forma(), R = 20, c1 = [0.78, 0.77, 0.74, 4], c2 = [0.66, 0.65, 0.63, 4], n = 32, P = (j, i) => { const b = j / 8 * 1.45, a = i / n * 2 * PI, k = 1 + 0.05 * abs(sin(i * PI / 2)) * sin(b), r = R * sin(b) * k; return { p: [R * (cos(b) * 0.72), cos(a) * r, sin(a) * r], n: [cos(b), sin(b) * cos(a), sin(b) * sin(a)] }; };
    for (let j = 1; j < 8; j++) for (let i = 0; i < n * 2; i++) { const q = (a, b) => ({ ...P(a, b / 2), c: (i >> 1) % 2 ? c1 : c2 }); f.quad(q(j, i), q(j + 1, i), q(j + 1, i + 1), q(j, i + 1)); }
    for (let i = 0; i < n; i += 1) { const a = P(8, i).p, b = [-44, 0, 0], e = [a[0], a[1] * 0.99 + 0.12, a[2] * 0.99 + 0.12]; const c = [0.5, 0.5, 0.48, 4]; f.quad({ p: a, c }, { p: e, c }, { p: [b[0], 0.14, 0.14], c }, { p: b, c }); } f.grana = 50; return f;
  },
  nave() { // corazzata della flotta bersaglio, 190 m × 30 m, vuota
    const f = new Forma(), g = [0.2, 0.215, 0.225, 0], p = [0.27, 0.235, 0.19, 0]; f.grana = 9;
    const S = Array.from({ length: 21 }, (_, i) => { const x = -95 + i * 9.5, a = (x + 95) / 190, b = 15 * Math.min(1, (a * 5 + 0.35) ** 0.6, ((1 - a) * 3.1 + 0.002) ** 0.72); return [x, Math.max(b, 0.1), 6.5 + 2.2 * Math.max(0, a - 0.6) ** 1.3 * 2.4]; });
    for (let i = 0; i < 20; i++) { const [x, b, h] = S[i], [X, B, H] = S[i + 1]; for (const z of [1, -1]) f.quad({ p: [x, -3, z * b * 0.82], c: g }, { p: [X, -3, z * B * 0.82], c: g }, { p: [X, H, z * B], c: g }, { p: [x, h, z * b], c: g }); f.quad({ p: [x, h, -b], c: p }, { p: [X, H, -B], c: p }, { p: [X, H, B], c: p }, { p: [x, h, b], c: p }); }
    f.quad({ p: [-95, -3, -12 * 0.3], c: g }, { p: [-95, 6.5, -S[0][1]], c: g }, { p: [-95, 6.5, S[0][1]], c: g }, { p: [-95, -3, 12 * 0.3], c: g });
    f.scatola([-32, 6, -9], [30, 11, 9], g); f.scatola([-22, 11, -7], [24, 15, 7], g); f.scatola([10, 15, -5], [22, 24, 5], g); f.scatola([13, 24, -3.4], [20, 31, 3.4], g); f.scatola([-24, 15, -4], [-14, 21, 4], g); f.scatola([-9, 15, -3.4], [1, 27, 3.4], [0.15, 0.16, 0.17, 0]);
    f.scatola([15.6, 31, -0.5], [16.6, 47, 0.5], g); f.scatola([15.8, 40, -5], [16.4, 40.6, 5], g); f.scatola([-20, 21, -0.5], [-19, 41, 0.5], g);
    for (const [x, h, v] of [[62, 7.2, 1], [44, 10.4, 1], [-44, 7, -1], [-62, 6.6, -1]]) { f.scatola([x - 6, h - 1, -5], [x + 6, h + 3.4, 5], g); for (const z of [-2.6, 0, 2.6]) f.scatola([Math.min(x + v * 5, x + v * 21), h + 1.4, z - 0.45], [Math.max(x + v * 5, x + v * 21), h + 2.3, z + 0.45], g); }
    for (const z of [-11, 11]) for (let x = -24; x < 26; x += 12) f.scatola([x, 6.5, z - 2], [x + 5, 9.6, z + 2], g);
    return f;
  },
  sottomarino() { // 170 m × 12,8 m
    const f = new Forma(), R = 6.4, c = [0.045, 0.048, 0.05, 0]; f.corpo(fuso(-85, 85, R, 17, 46, 0, 0.07, 60), c, 40); f.corpo([[18, 0.2, 2.1, 8], [11, 2.7, 4.3, 7.4], [-2, 2.9, 4.5, 7.2], [-38, 2.9, 4.5, 7.2], [-52, 0.3, 2.2, 5.6]], c, 24);
    f.ala([[47, 5.5, 0, 9.5, 0.17], [46.5, 11.5, 0, 9, 0.17], [45.6, 12.6, 0, 7.5, 0.13]], c, true); f.doppia([[43.5, 9.8, 0.8, 3.6, 0.12], [42.8, 9.8, 5.2, 2.5, 0.1]], c); f.doppia([[-70, 0, 1.6, 7.2, 0.1], [-73, 0, 9.3, 4.2, 0.1]], c); f.ala([[-70, 1.2, 0, 7.2, 0.1], [-73.5, 9.4, 0, 4.4, 0.1]], c, true); f.ala([[-70, -1.2, 0, 7.2, 0.1], [-73.5, -8.4, 0, 4.4, 0.1]], c, true);
    for (let i = 0; i < 12; i++) for (const s of [1, -1]) { const x = 8 - i * 3.5, y = 9.55 - (i > 10 ? 0.5 : 0); f.corpo([[x + 1.1, 0.02, 0.02, y, s * 1.75], [x + 1.08, 0.5, 0.5, y, s * 1.75]], c, 4); f.v.length -= 0; } f.corpo([[-85.5, 0.5, 0.5], [-88.5, 0.15, 0.15]], c, 12); f.eliche = [[-86.3, 0, 0]]; f.raggioE = 3.4; f.pale = 7; f.lento = 0.12; f.colE = [0.2, 0.15, 0.08, 1]; f.grana = 3.4; return f;
  },
  portello() { const f = new Forma(), c = [0.07, 0.075, 0.078, 0]; const n = 24; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, p = (r, t, y) => ({ p: [cos(t) * r, y, sin(t) * r], c }); f.tri(p(0, 0, 0.28), p(1.15, b, 0.2), p(1.15, a, 0.2)); f.quad(p(1.15, a, 0.2), p(1.15, b, 0.2), p(1.15, b, 0), p(1.15, a, 0)); f.tri(p(0, 0, 0), p(1.15, a, 0), p(1.15, b, 0)); } f.grana = 9; return f; },
  missile() { const f = new Forma(), c = [0.5, 0.4, 0.27, 0], b = [0.16, 0.13, 0.1, 0]; f.corpo([[7.9, 0.03, 0.03], [7.85, 0.16, 0.16], [6.7, 0.05, 0.05], [6.7, 0.25, 0.25], [6.5, 0.62, 0.62], [5.9, 0.94, 0.94], [5.2, 1.05, 1.05], [-5.6, 1.05, 1.05], [-5.6, 0.7, 0.7], [-6.3, 0.85, 0.85]], c, 28, [0, 0, 0], x => x > 6.6 ? SCURO : x > 5 ? [0.62, 0.6, 0.55, 0] : abs(x - 2.1) < 0.12 || abs(x + 0.1) < 0.02 ? b : x < -5.55 ? SCURO : c); f.grana = 2.1; return f; },
  stadio2() { const f = new Forma(), c = [0.45, 0.37, 0.26, 0]; f.corpo([[2.6, 0.03, 0.03], [2.5, 0.3, 0.3], [2.1, 0.7, 0.7], [1.4, 1.02, 1.02], [-1.6, 1.05, 1.05], [-1.6, 0.35, 0.35], [-2.5, 0.72, 0.72]], c, 26, [0, 0, 0], x => x > 1.3 ? [0.62, 0.6, 0.55, 0] : x < -1.55 ? SCURO : c); f.grana = 1.1; return f; },
  testata() { const f = new Forma(), c = [0.06, 0.055, 0.05, 0]; f.corpo([[0.9, 0.015, 0.015], [0.86, 0.035, 0.035], [-0.85, 0.275, 0.275], [-0.9, 0.24, 0.24], [-0.9, 0.01, 0.01]], c, 28); f.grana = 0.9; return f; },
  fiamma() { const f = new Forma(); f.corpo([[0, 0.55, 0.55], [-1.5, 0.9, 0.9], [-5, 0.8, 0.8], [-10, 0.45, 0.45], [-16, 0.05, 0.05]], [3100, 0.03, 0, 3], 16, [0, 0, 0], x => [3400 + x * 70, 0.05 * (1 + x / 18), 0, 3]); f.grana = 99; return f; },
};
export class Mezzi {
  constructor(gl) { this.gl = gl; this.p = programma(gl, V, F, 'mezzi'); this.m = {}; }
  maglia(v) { const { gl } = this, o = { n: v.length / 10, vao: gl.createVertexArray(), b: gl.createBuffer() }; gl.bindVertexArray(o.vao); gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); [[3, 0], [3, 12], [4, 24]].forEach(([n, d], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, d); }); gl.bindVertexArray(null); return o; }
  forma(k) { if (this.m[k]) return this.m[k]; const f = FORME[k](), o = { f, ...this.maglia(f.v) }; if (f.eliche) o.e = this.maglia(pale(0, 0, 0, f.raggioE, f.pale, f.colE, 0)); return this.m[k] = o; }
  // attori: { k, p: posizione, f: avanti, u: alto, scala, bollente }
  disegna(base, U, attori, t) {
    const { gl } = this, vp = base.uVP, [X, Y, Z] = base.uCam, w = new Float32Array(vp); w[12] = w[13] = w[15] = 0; w[14] = base.tz; gl.enable(gl.DEPTH_TEST);
    for (const a of attori) { const o = this.forma(a.k), s = a.scala || 1, n = v => { const l = hypot(...v); return v.map(x => x / l); }, f = n(a.f), d = a.u.reduce((q, v, i) => q + v * f[i], 0), u = n(a.u.map((v, i) => v - f[i] * d)), r = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]], dove = a.p.map((v, i) => v - base.uCam[i]); if (hypot(...dove) > 4e5) continue;
      const g = { uVPr: w, uAssi: [...f, ...u, ...r], uDove: dove, uScala: s, uGrana: o.f.grana, uStella: o.f.stella || [0, 0, 0], uBollente: a.bollente || 0 }; this.p.usa(base, U, g); gl.bindVertexArray(o.vao); gl.drawArrays(gl.TRIANGLES, 0, o.n);
      if (o.e) { gl.bindVertexArray(o.e.vao); for (const [i, e] of o.f.eliche.entries()) for (const k of o.f.doppie ? [0, 1] : [0]) { const y = t * (o.f.lento || 1) * 19.3 * (k ? -1 : 1) + i, c = cos(y), q = sin(y), x = e[0] - k * (o.f.doppie || 0), D = dove.map((v, j) => v + (f[j] * x + u[j] * e[1] + r[j] * e[2]) * s); this.p.usa({ uDove: D, uAssi: [...f, ...u.map((v, j) => v * c + r[j] * q), ...r.map((v, j) => v * c - u[j] * q)], uStella: [0, 0, 0] }); gl.drawArrays(gl.TRIANGLES, 0, o.e.n); } }
    } gl.bindVertexArray(null);
  }
}
