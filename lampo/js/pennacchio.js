// Scarico di un motore a propellente solido: volume emissivo percorso a passi, in coordinate del motore (x lungo lo scarico).
// In basso l'aria stringe il getto: colonna densa e abbagliante che si sfrangia nel fumo bianco. Salendo la pressione cala
// e il getto si apre a campana, sempre più largo e trasparente: resta accesa solo la parte vicina all'ugello.
import { programma } from './motore/gl.js';
import { COMUNE } from './shader.js';
const V = COMUNE + `uniform mat4 uVPr;uniform mat3 uAssi;uniform vec3 uDove,uMis;out vec3 vL;
void main(){int i=gl_VertexID;const int K[36]=int[36](0,4,6,0,6,2,1,3,7,1,7,5,0,1,5,0,5,4,2,6,7,2,7,3,0,2,3,0,3,1,4,5,7,4,7,6);int k=K[i];vec3 c=vec3(k&1,(k>>1)&1,(k>>2)&1);vL=vec3(mix(-.2,uMis.x,c.x),(c.yz*2.-1.)*uMis.yz);gl_Position=uVPr*vec4(uAssi*vL+uDove,1.);}`;
const F = COMUNE + `in vec3 vL;out vec4 o;uniform mat3 uAssi;uniform vec3 uDove,uMis;uniform vec4 uMotore;uniform float uEta,uGiro,uPassiP;uniform sampler2D uScena;uniform vec2 uRis; // raggio dell'ugello, rarefazione 0-1, spinta 0-1, lunghezza della fiamma
float largo(float x){float a=uMotore.x,d=max(x,0.)/a;return a*mix(.92+.1*d+.55*(1.-exp(-d*.05)),1.+2.1*pow(d,.66),uMotore.y);}
void main(){vec3 oc=-uDove*uAssi,d=normalize(vL-oc);vec3 i=1./d,a=(vec3(-.2,-uMis.yz)-oc)*i,b=(vec3(uMis.x,uMis.yz)-oc)*i,lo=min(a,b),hi=max(a,b);float t0=max(max(lo.x,max(lo.y,lo.z)),0.),t1=min(hi.x,min(hi.y,hi.z));
 t1=min(t1,decD(textureLod(uScena,gl_FragCoord.xy/uRis,0.).a));if(t1<=t0)discard;float r0=uMotore.x,vu=uMotore.y,L=uMotore.w,N=uPassiP;
 // si concentrano i passi attorno al punto più vicino all'asse
 float q=d.y*d.y+d.z*d.z,tm=q>1e-5?clamp(-(oc.y*d.y+oc.z*d.z)/q,t0,t1):(t0+t1)*.5,xm=oc.x+d.x*tm,Rm=largo(clamp(xm,0.,uMis.x))*2.2/sqrt(max(q,.02));t0=max(t0,tm-Rm);t1=min(t1,tm+Rm);if(t1<=t0)discard;
 float dt=(t1-t0)/N,j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uGiro*5.588238,vec2(.06711056,.00583715))));vec3 C=vec3(0.);float T=1.;vec3 P0=uDove+uCam,sl=soleA(P0),ci=cieloA(dot(su(P0),uSole));vec3 dm=uAssi*d;float mu=dot(dm,uSole),fase=.5+.35*mu*mu+1.6*pow(max(mu,0.),8.);
 for(float k=0.;k<N;k++){vec3 p=oc+d*(t0+(k+j)*dt);if(p.x<-.1)continue;float R=largo(p.x),r=length(p.yz)/R,s=p.x/r0;if(r>2.2)continue;
  // turbolenza trascinata dal getto: vortici più grandi dove il getto è più largo
  vec3 w=vec3(p.x/R*.2-uEta*13.,p.yz/R*.42);float n=r3(w*.55).r*.5+r3(w*1.3+.31).r*.32+r3(w*3.1+.7).g*.18,br=smoothstep(0.,14.,s)*mix(1.,.6,vu);float bordo=1.-r*r*.92-(.62-n)*mix(2.9,2.1,vu)*br;if(bordo<=0.)continue;
  float dens=smoothstep(0.,.55,bordo)*r0*r0/(R*R),fine=smoothstep(uMis.x,uMis.x*.55,p.x),acceso=mix(exp(-sq(p.x/L)*1.3),exp(-p.x/L*2.2),vu);
  float sf=dens*acceso*mix(2.4,5.,vu)/r0*smoothstep(-.1,.3,p.x),sm=dens*mix(.9*smoothstep(3.,22.,s)*(R*R)/(r0*r0)*.16,.55,vu)/r0*fine,st=(sf+sm)*uMotore.z;
  float Tm=mix(3050.,3350.,vu)*(.86+.14*acceso)*(1.-.13*smoothstep(.35,1.05,r)*mix(2.6,1.,vu))*(.93+.12*n);vec3 em=calore(Tm)*mix(.5+2.6*smoothstep(.95,.1,r),.62,vu)*acceso*mix(1.,acceso,vu);
  vec3 fumo=vec3(.94,.94,.95)*(sl*fase*(.3+.5*n)+ci*.7)+calore(2500.)*.1*exp(-p.x/L)*(1.-vu*.8);
  float f=1.-exp(-st*dt);C+=T*f*(em*sf+fumo*sm)/max(sf+sm,1e-5);T*=1.-f;if(T<.01)break;}
 o=vec4(min(C,vec3(3e3)),1.-T);}`;
export class Pennacchio {
  constructor(gl) { this.gl = gl; this.p = programma(gl, V, F, 'scarico del motore'); this.vao = gl.createVertexArray(); }
  // motori: { p, f: avanti, u, r: raggio dell'ugello, vuoto, spinta, lungo }
  disegna(base, U, q, motori, t, passi) {
    const { gl } = this, vp = base.uVP, w = new Float32Array(vp); w[12] = w[13] = w[15] = 0; w[14] = base.tz; gl.bindVertexArray(this.vao); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
    for (const m of motori) { if (m.spinta < 0.01) continue; const x = m.f.map(v => -v), u = m.u, r = [x[1] * u[2] - x[2] * u[1], x[2] * u[0] - x[0] * u[2], x[0] * u[1] - x[1] * u[0]], L = m.lungo * (2.2 + 1.6 * m.vuoto), d = L / m.r, R = 1.5 * m.r * ((0.92 + 0.1 * d + 0.55) * (1 - m.vuoto) + (1 + 2.1 * d ** 0.66) * m.vuoto);
      this.p.usa(base, U, q, { uVPr: w, uAssi: [...x, ...u, ...r], uDove: m.p.map((v, i) => v - base.uCam[i]), uMis: [L, R, R], uMotore: [m.r, m.vuoto, m.spinta, m.lungo], uEta: t % 97, uPassiP: passi }); gl.drawArrays(gl.TRIANGLES, 0, 36); }
    gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
}
