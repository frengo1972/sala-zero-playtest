// Sbuffi: vapore, schiuma, bolle, gas di scarico. Sfere morbide orientate verso la camera, ordinate per distanza. Ogni sbuffo è funzione del tempo.
import { programma } from './motore/gl.js';
import { COMUNE } from './shader.js';
const V = COMUNE + `layout(location=0) in vec4 aA;layout(location=1) in vec4 aB;uniform mat4 uVPr;uniform vec3 uDx,uSu;out vec2 vO;flat out vec4 vA,vB;void main(){vO=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vA=aA;vB=aB;gl_Position=uVPr*vec4(aA.xyz+(uDx*vO.x+uSu*vO.y)*aA.w*1.25,1.);}`;
// aB: opacità, seme, genere (0 vapore, 1 bolle, 2 gas incandescente, 3 fumo, 4 polvere), temperatura
const F = COMUNE + `in vec2 vO;flat in vec4 vA,vB;out vec4 o;uniform sampler2D uScena;uniform vec2 uRis;uniform float uSotto;uniform vec3 uDx,uSu,uAv;
void main(){float r=length(vO)*1.25;vec3 q=vec3(vO*1.25,0.);float D=length(vA.xyz),S=decD(textureLod(uScena,gl_FragCoord.xy/uRis,0.).a);float n=r3(q*.23+vB.y*vec3(.37,.71,.13)).r*.55+r3(q*.61+vB.y*.9).r*.3+r3(q*1.5+vB.y*.5).g*.15;float e=1.-r*r*1.1-(1.-n)*1.75+.5;if(e<=0.)discard;
 float a=smoothstep(0.,.45,e)*vB.x*smoothstep(0.,vA.w*.7,S-D+vA.w*.35);if(a<.003)discard;float h=sqrt(max(0.,1.-r*r*.8));vec3 N=normalize(uDx*vO.x+uSu*vO.y-uAv*h+(vec3(n)-.5)*.8);vec3 P=vA.xyz+uCam,sl=soleA(P),ci=cieloA(dot(su(P),uSole));
 float la=max(dot(N,uSole)*.6+.4,0.);vec3 al=vB.z>3.5?vec3(.80,.73,.635):vB.z>2.5?vec3(.55,.54,.53):vec3(.92);sl*=1.+min(vB.w,0.);vec3 c=al*(sl*la*(.26+.42*n)+sl*.05+ci*(.5+.35*N.y)+lume(P,N,.6)*.35);{float mu=max(dot(normalize(vA.xyz),uSole),0.);c+=al*sl*(.1*pow(mu,3.)+.5*pow(mu,24.))*(1.-a*.6);}
 if(vB.w>0.)c+=calore(vB.w*(.8+.35*n))*.35;
 if(uSotto>.5){c=vec3(.22,.6,.8)*(.2+.7*max(N.y,0.)+.45*n);vec3 k=vec3(.07,.0135,.0095);c=c*exp(-k*D)+vec3(.008,.085,.165)*.6*(1.-exp(-k*D));}
 o=vec4(c*a,a);}`;
export class Sbuffi {
  constructor(gl) { this.gl = gl; this.p = programma(gl, V, F, 'sbuffi'); this.N = 2600; this.d = new Float32Array(this.N * 8); this.vao = gl.createVertexArray(); this.b = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, this.d.byteLength, gl.DYNAMIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); }
  disegna(base, U, q, L, m) { // L: [x, y, z, raggio, opacità, seme, genere, temperatura]
    if (!L.length) return; const { gl, d } = this, [X, Y, Z] = base.uCam; const A = L.filter(s => s[4] > 0.01 && s[3] > 0).map(s => [s[0] - X, s[1] - Y, s[2] - Z, ...s.slice(3)]).filter(s => s[0] * m.f[0] + s[1] * m.f[1] + s[2] * m.f[2] > -s[3]).sort((a, b) => Math.hypot(b[0], b[1], b[2]) - Math.hypot(a[0], a[1], a[2])).slice(-this.N); A.forEach((s, i) => d.set(s, i * 8)); if (!A.length) return;
    const vp = base.uVP, w = new Float32Array(vp); w[12] = w[13] = w[15] = 0; w[14] = base.tz;
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.subarray(0, A.length * 8)); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.p.usa(base, U, q, { uVPr: w, uDx: m.r, uSu: m.u, uAv: m.f }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, A.length); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
}
