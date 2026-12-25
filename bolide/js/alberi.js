// Taiga: conifere vere in numero e altezza attorno alla camera. Il fronte d'urto le abbatte in direzione opposta allo scoppio;
// sotto lo scoppio, dove la spinta viene dall'alto, restano in piedi spogliate, come nelle foto della spedizione del 1927.
import { programma } from './motore/gl.js';
import { COMUNE, RILIEVO } from './shader.js';

const V = COMUNE + RILIEVO + `
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aB;uniform mat4 uVP;uniform vec4 uGrig,uUrto,uUrto2;uniform float uLato;uniform sampler2D uC0,uC1;out vec3 vN,vP,vL;out float vC,vS,vB;
void main(){int n=int(uLato);vec2 g=vec2(gl_InstanceID%n,gl_InstanceID/n)-floor(uLato*.5)+uGrig.xy;
 float a=hash(g+.5),b=hash(g+71.3),c=hash(g+vec2(13.7,-41.)),e=hash(g-vec2(97.,5.));vec2 q=(g+vec2(a,b))*uGrig.z;float r=length(q);
 vec2 dc=abs(q-uCam.xz)/(uLato*.5*uGrig.z);float m=max(dc.x,dc.y);gl_Position=vec4(2.,2.,2.,1.);vC=vS=vB=0.;vN=vP=vL=vec3(0.);
 if(m>.97||m<uGrig.w||r<uUrto2.x*1.12)return;
 vec3 col=max(abs(q.x),abs(q.y))<7900.?textureLod(uC0,q/16384.+.5,1.).rgb:textureLod(uC1,q/40960.+.5,1.).rgb;float verde=col.g-max(col.r,col.b)*.98;if(verde<.002+c*.012)return;
 float bosco=textureLod(uRum,vec3(q*.0016,.4),0.).b;float H=mix(9.,21.,e*e*.6+bosco*.4)*mix(.45,1.,smoothstep(.1,.35,c));
 float ab=0.,sp=0.,dt=(uUrto.x-r)/340.;if(dt>0.){float lim=uUrto.y*(.72+.5*a);ab=r<lim&&r>uUrto.z*(.75+.5*b)?1.:0.;sp=smoothstep(uUrto.w,uUrto.w*.4,r);ab*=1.-pow(1.-clamp(dt/(1.1+b*.9),0.,1.),2.2);ab*=1.-.04*e;}
 vec3 p=aP;vS=max(sp,ab*.55)*min(1.,max(dt,0.));p.xz*=H*mix(.95,1.25,b)*(aP.y>.03?mix(1.,.3,vS):1.);p.y*=H;
 float an=a*6.283,s=sin(an),k=cos(an);p.xz=mat2(k,s,-s,k)*p.xz;vec3 N=aN;N.xz=mat2(k,s,-s,k)*N.xz;
 vec2 u=normalize(q+vec2(.01)+(vec2(c,e)-.5)*r*.18);float on=dt>0.&&dt<9.?sin(dt*7.)*exp(-dt*.5)*.12*step(ab,.01):0.;float f=ab*1.52+on+(c-.5)*.05,sf=sin(f),cf=cos(f);
 float l=dot(p.xz,u);vec2 w=p.xz-u*l;p=vec3(w+u*(l*cf+p.y*sf),p.y*cf-l*sf).xzy;float nl=dot(N.xz,u);vec2 nw=N.xz-u*nl;N=vec3(nw+u*(nl*cf+N.y*sf),N.y*cf-nl*sf).xzy;
 vec3 P=nelloSpazio(q,suolo(q)-.3);vP=P+p;vN=N;vB=aB;vL=vec3(aP.y,atan(aP.z,aP.x),H);vC=dot(aN,aN)>3.?1.:0.;gl_Position=uVP*vec4(vP,1.);}`;
const F = COMUNE + `in vec3 vN,vP,vL;in float vC,vS,vB;out vec4 o;uniform sampler2D uOmbra;uniform vec3 uOmbraC;
void main(){vec3 V=uCam-vP;float D=length(V);vec3 N=normalize(vN);float n=textureLod(uRum,vec3(vP*.55),0.).r,n2=textureLod(uRum,vec3(vL.y*.9,vL.x*7.,.3),0.).g;
 if(vC<.5&&D<900.&&n2*.35+n*.3+textureLod(uRum,vP*vec3(2.3,1.1,2.3),0.).b*.35*smoothstep(160.,40.,D)+.17*smoothstep(40.,160.,D)<(mix(.24,.6,vS)+vB*vB*.36)*smoothstep(900.,250.,D))discard;
 vec3 c=mix(vec3(.016,.027,.015),vec3(.036,.05,.026),n)*mix(.5,1.2,vL.x)*mix(.45,1.25,vB);c=mix(c,vec3(.09,.075,.055)*(.6+n*.7),max(vC,vS*.85));
 vec2 q=sulSuolo(vP),uo=(q-uOmbraC.xy)/uOmbraC.z+.5;vec2 om=uo.x>0.&&uo.y>0.&&uo.x<1.&&uo.y<1.?textureLod(uOmbra,uo,0.).rg:vec2(1.);float ms=dot(su(vP),uSole);
 vec3 l=soleA(vP)*(max(dot(N,uSole),0.)*.75+.14*pow(max(dot(-normalize(V),uSole),0.),3.))*om.r*om.g+cieloA(ms)*(.45+.4*N.y+.3*vL.x)*.8+lume(vP,N,.25);o=vec4(c*l*1.45,codD(D));}`;

export class Alberi {
  constructor(gl, mezzo) {
    this.gl = gl; this.lato = mezzo * 2 + 1; this.p = programma(gl, V, F, 'alberi'); const v = [];
    const palchi = (n, punte) => { for (let k = 0; k < n; k++) { const f = k / n, y = 0.1 + 0.86 * f ** 0.9, r = 0.118 * (1 - f) ** 0.8 * (0.8 + 0.35 * ((k * 0.618) % 1)) + 0.012, h = 0.1 + 0.07 * (1 - f), g = k * 0.37; for (let i = 0; i < punte; i++) { const a = (i + g) / punte * Math.PI * 2, b = (i + 1 + g) / punte * Math.PI * 2, c = (a + b) / 2, w = r * (0.75 + 0.5 * ((i * 0.618 + k * 0.31) % 1)), P = (t, q, z, s) => [Math.cos(t) * q, z, Math.sin(t) * q, Math.cos(t) * 0.8, 0.55, Math.sin(t) * 0.8, s], cima = P(c, 0, Math.min(1, y + h), 0), pu = P(c, w, y - 0.018, 1), l = P(a, w * 0.34, y + 0.016, 0.62), m = P(b, w * 0.34, y + 0.016, 0.62); v.push(...l, ...cima, ...pu, ...pu, ...cima, ...m); } } };
    const tronco = () => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, b = a + Math.PI / 2, p = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r, Math.cos(t) * 2, 0.2, Math.sin(t) * 2, 0]; v.push(...p(a, 0.011, 0), ...p(a, 0.001, 0.97), ...p(b, 0.011, 0), ...p(b, 0.011, 0), ...p(a, 0.001, 0.97), ...p(b, 0.001, 0.97)); } };
    tronco(); palchi(15, 9); this.n = v.length / 7; tronco(); palchi(4, 5); this.n2 = v.length / 7 - this.n; this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    for (const [i, o, q] of [[0, 0, 3], [1, 12, 3], [2, 24, 1]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q, gl.FLOAT, false, 28, o); } gl.bindVertexArray(null);
  }
  disegna(base, U, cam, { S, R, Rk }) {
    const { gl, lato } = this, z = S.ingresso.hScoppio, urto = { uLato: lato, uUrto: [R, S.alberi, z * 0.32, Math.max(S.alberi * 0.35, 1)], uUrto2: [Rk, 0, 0, 0] };
    gl.bindVertexArray(this.vao); gl.enable(gl.DEPTH_TEST);
    let dentro = 0; for (const s of cam.quota < 900 ? [6.5, 19.5] : [19.5]) { this.p.usa(base, U, { ...urto, uGrig: [Math.floor(cam.o[0] / s), Math.floor(cam.o[2] / s), s, dentro] }); const vicino = s < 10; gl.drawArraysInstanced(gl.TRIANGLES, vicino ? 0 : this.n, vicino ? this.n : this.n2, lato * lato); dentro = 0.97 / 3; }
    gl.bindVertexArray(null);
  }
}
