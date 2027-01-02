// Sbuffi: vapore, schiuma, bolle, gas di scarico. Sfere morbide orientate verso la camera, ordinate per distanza. Ogni sbuffo è funzione del tempo.
import { programma } from './motore/gl.js';
import { COMUNE } from './shader.js';
const V = COMUNE + `layout(location=0) in vec4 aA;layout(location=1) in vec4 aB;uniform mat4 uVPr;uniform vec3 uDx,uSu;out vec2 vO;flat out vec4 vA,vB;void main(){vO=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vA=aA;vB=aB;gl_Position=uVPr*vec4(aA.xyz+(uDx*vO.x+uSu*vO.y)*aA.w*1.25,1.);}`;
// aB: opacità, seme, genere (0 vapore, 1 bolle, 2 gas incandescente, 3 fumo, 4 polvere), temperatura
// Ogni sbuffo è una sferetta di volume, non un disco: il raggio la attraversa a passi dentro un rumore fissato nello spazio,
// uguale per gli sbuffi vicini. Così i vicini si saldano in un fumo solo, con lobi, solchi e ombre proprie.
const F = COMUNE + `in vec2 vO;flat in vec4 vA,vB;out vec4 o;uniform sampler2D uScena;uniform highp sampler3D uRumN;uniform vec2 uRis;uniform float uSotto,uPassiS,uGiro;uniform vec3 uDx,uSu,uAv;
// Il rumore è ruotato rispetto agli assi, altrimenti le sue file di celle si allineano alle righe dello schermo, e ogni grana più fitta di un punto si legge già sfocata.
const mat3 GIRA=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6),GIRA2=mat3(.72,-.42,.55,.66,.65,-.37,-.2,.63,.75);float gLod=0.;
float tre(vec3 a,float l){return textureLod(uRumN,a,max(l,0.)).r*.58+textureLod(uRumN,GIRA2*a*2.9+.3,max(l+1.54,0.)).r*.28+textureLod(uRumN,GIRA*a*8.3+.6,max(l+3.05,0.)).r*.14;}
float lobi(vec3 p,float l){float i=floor(l),f=l-i;vec3 a=GIRA*p*exp2(-i-1.15);float m=gLod-i-1.15,x=tre(a,m);if(f<.02)return x;return mix(x,tre(a*.5,m-1.),f);}
void main(){float R=vA.w,q=length(vO)*1.25;if(q>=1.)discard;float h=sqrt(1.-q*q),D=length(vA.xyz),S=decD(textureLod(uScena,gl_FragCoord.xy/uRis,0.).a),caso=fract(52.9829189*fract(dot(gl_FragCoord.xy+uGiro*5.588238,vec2(.06711056,.00583715))));
 vec3 C0=vA.xyz+(uDx*vO.x+uSu*vO.y)*R*1.25,av=normalize(C0),P0=vA.xyz+uCam,acc=vec3(0.);float T=1.;gLod=log2(D*uAng*float(textureSize(uRumN,0).x));float l=log2(R),dt=2.*h/uPassiS,gen=vB.z,zc=dot(C0,av);vec3 sl=soleA(P0),ci=cieloA(dot(su(P0),uSole));if(zc+h*R>S&&zc-h*R>S)discard;
 vec3 al=gen>5.5?vec3(.62,.58,.52):gen>4.5?vec3(.038,.036,.034):gen>3.5?vec3(.80,.73,.635):gen>2.5?vec3(.55,.54,.53):vec3(.93);float mu=max(dot(av,uSole),0.);vec3 lz=lume(P0,normalize(uLume.xyz-P0),1.);
 if(gen>.5&&gen<1.5){ // gas nell'acqua: schiuma di bolle fitte, lucide in alto e verdi dentro
  vec3 p=C0-av*h*R*.8;vec3 w=p+uCam;float n=lobi(w+vec3(0.,-uTempo*1.5,0.),l-.8),bo=textureLod(uRumN,w*3.1+vec3(0.,-uTempo*2.2,0.),0.).g,e=1.-q*q-(1.-n)*1.25-(1.-bo)*.55+.42;if(e<=0.)discard;float f1=textureLod(uRumN,w*.9+vec3(0.,-uTempo*1.2,0.),0.).g,f2=textureLod(uRumN,w*2.3+.4,0.).r;vec3 N=normalize(uDx*vO.x+uSu*vO.y-av*h+(vec3(f1,f2,n)-.5)*2.2);float a=(.55*smoothstep(0.,.75,e)+.45*smoothstep(.1,.5,e)*smoothstep(.35,.7,bo))*(1.-q*q*q)*vB.x*smoothstep(-.2*R,.5*R,S-zc);
  float lu=.16+.42*max(N.y,0.)+.55*smoothstep(.55,.95,f1)*f2+.25*smoothstep(.45,.9,n);vec3 c=vec3(.17,.50,.66)*lu*1.25;c+=vec3(.5,.75,.85)*pow(max(N.y,0.),8.)*.35;vec3 k=vec3(.07,.0135,.0095);c=c*exp(-k*D)*exp(quota(P0)*.008)+vec3(.008,.085,.165)*.6*(1.-exp(-k*D));o=vec4(c*a,a);return;}
 for(float i=0.;i<uPassiS;i++){float t=-h+(i+caso)*dt;float z=zc+t*R;if(z>S)break;vec3 p=C0+av*t*R,w=p+uCam;float r=length(p-vA.xyz)/R,n=gen>5.5?lobi(w*1.5,l-.7):gen>4.5?lobi(w*vec3(1.5,.5,1.5)-vec3(0.,uTempo*.5,0.),l-.9):lobi(w,l),d=1.-r-(1.-n)*(gen>4.5?1.55:1.02)+(gen>4.5?.32:.2);if(d<=0.)continue;float k=smoothstep(0.,.22,d)*vB.x*smoothstep(0.,.5,(S-z)/R+.1);
  float n2=lobi(w+uSole*R*.24,l),r2=length(p+uSole*R*.24-vA.xyz)/R,om=max(0.,1.-r2-(1.-n2)*1.02+.2),lf=exp(-om*4.2);vec3 N=(p-vA.xyz)/R;
  vec3 c=al*(sl*(lf*(.10+.62*lf)*(.62+.38*smoothstep(.3,.8,n))+.035)*(.9+.9*pow(mu,5.))+ci*(.34+.3*N.y)*(.45+.55*smoothstep(.2,.75,n))+lz*(.05+.32*exp(-max(0.,-dot(N,normalize(uLume.xyz-P0))+.4)*2.)));
  if(vB.w>0.)c+=calore(vB.w*(.72+.45*n))*.35;float e=exp(-k*dt*9.);acc+=T*(1.-e)*c;T*=e;if(T<.03)break;}
 if(T>.997)discard;if(uSotto>.5){vec3 k=vec3(.07,.0135,.0095);acc=acc*vec3(.22,.6,.8)*exp(-k*D)+vec3(.008,.085,.165)*.6*(1.-exp(-k*D))*(1.-T);}
 o=vec4(acc,1.-T);}`;
export class Sbuffi {
  constructor(gl) { this.gl = gl; this.p = programma(gl, V, F, 'sbuffi'); this.passi = 4; this.N = 2600; this.d = new Float32Array(this.N * 8); this.vao = gl.createVertexArray(); this.b = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, this.d.byteLength, gl.DYNAMIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); }
  disegna(base, U, q, L, m) { // L: [x, y, z, raggio, opacità, seme, genere, temperatura]
    if (!L.length) return; const { gl, d } = this, [X, Y, Z] = base.uCam; const A = L.filter(s => s[4] > 0.01 && s[3] > 0).map(s => [s[0] - X, s[1] - Y, s[2] - Z, ...s.slice(3)]).filter(s => s[0] * m.f[0] + s[1] * m.f[1] + s[2] * m.f[2] > -s[3]).sort((a, b) => Math.hypot(b[0], b[1], b[2]) - Math.hypot(a[0], a[1], a[2])).slice(-this.N); A.forEach((s, i) => d.set(s, i * 8)); if (!A.length) return;
    const vp = base.uVP, w = new Float32Array(vp); w[12] = w[13] = w[15] = 0; w[14] = base.tz;
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.subarray(0, A.length * 8)); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.p.usa(base, U, q, { uVPr: w, uDx: m.r, uSu: m.u, uAv: m.f, uPassiS: this.passi }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, A.length); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
}
