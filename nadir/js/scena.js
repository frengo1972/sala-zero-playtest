// Disegno: maglie a istanze con bruciature nel punto colpito, cielo, scie, particelle. Luce HDR dal motore condiviso.
import { creaGL, programma, VS_PIENO, bersaglio, seContestoPerso } from './motore/gl.js';
import { Luce } from './motore/luce.js';
import { Qualita } from './motore/qualita.js';
import { V, prospettiva, cl, caso, TAU, tan, max, min, exp } from './mat.js';
import { tutti, PASSO } from './modelli.js';
import { modelliReattore } from './reattore.js';
import { isolati } from './superficie.js';

const RUMORE = `float h1(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<OTT;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const VS = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aK;layout(location=3) in vec4 aM;layout(location=4) in vec3 aC;
layout(location=5) in vec4 iX;layout(location=6) in vec4 iY;layout(location=7) in vec4 iZ;layout(location=8) in vec4 iT;layout(location=9) in vec4 iB;layout(location=10) in vec4 iE;
uniform mat4 uVP;uniform float uScoppio;out vec3 vP,vN,vK,vL,vO,vG;out vec4 vM,vT,vB,vE;
void main(){vec3 p=aP,n=aN;
 if(iE.w>0.){float h=fract(sin(dot(aC,vec3(12.98,78.23,37.71)))*43758.5),t=max(0.,iE.w-h*.7*(.3+length(aC)/2800.));vec3 d=normalize(aC+.01),k=normalize(vec3(h-.5,fract(h*7.)-.5,fract(h*13.)-.5));
  float a=t*(h*3.-1.2),c=cos(a),s=sin(a);vec3 q=p-aC;q=q*c+cross(k,q)*s+k*dot(k,q)*(1.-c);n=n*c+cross(k,n)*s+k*dot(k,n)*(1.-c);p=aC+q*max(0.,1.-t*.05)+d*t*(250.+1050.*h*h)+k*t*170.*h;}
 vec3 sc=vec3(length(iX.xyz),length(iY.xyz),length(iZ.xyz));mat3 m=mat3(iX.xyz,iY.xyz,iZ.xyz);
 vP=m*p+vec3(iX.w,iY.w,iZ.w);vN=m*(n/(sc*sc));vL=aP*sc;vO=aP;vG=aN;vK=aK;vM=aM;vT=iT;vB=iB;vE=iE;gl_Position=uVP*vec4(vP,1.);}`;
const FS = `in vec3 vP,vN,vK,vL,vO,vG;in vec4 vM,vT,vB,vE;out vec4 o;
uniform vec3 uOcchio,uSole,uSoleK,uAmbA,uAmbB,uSu,uNebbiaK;uniform float uNebbia,uT,uTrama;uniform vec4 uLuci[8];uniform vec3 uLuciK[8];
#define OTT 3
${RUMORE}
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 vec3 n=normalize(vN),v=normalize(uOcchio-vP),k=vK;float tipo=floor(vM.y+.5),emi=vM.x*vE.x,lum=0.,dist=length(uOcchio-vP);vec3 em=vec3(0.);float lucido=vM.z;
 vec3 g=abs(vG);vec2 uv=g.x>g.y&&g.x>g.z?vL.zy:g.y>g.z?vL.xz:vL.xy;
 if(tipo==1.||tipo==2.){
  float s=tipo==1.?1.1:4.5;s*=uTrama;vec2 q=uv/s,w=fwidth(q)+1e-4;float ri=hh(vec2(floor(q.y),3.)),la=mix(.38,1.15,hh(vec2(floor(q.y),8.)));q.x=q.x*la+ri*7.;w.x*=la;vec2 c=floor(q),f=fract(q);
  float vis=clamp(1.2-max(w.x,w.y)*2.2,0.,1.),r=hh(c);
  vec2 b=min(f,1.-f)/max(w,vec2(.035));float lin=1.-min(1.,min(b.x,b.y));
  vec2 q2=q*3.,c2=floor(q2),f2=fract(q2),w2=w*3.;float r2=hh(c2+9.),vis2=clamp(1.2-max(w2.x,w2.y)*2.2,0.,1.);vec2 b2=min(f2,1.-f2)/max(w2,vec2(.05));
  k*=mix(1.,.8+.36*r,vis)*mix(1.,.84+.3*r2,vis2*step(.45,r));k*=1.-.65*lin*vis;k*=1.-.4*(1.-min(1.,min(b2.x,b2.y)))*vis2*step(.45,r);lucido*=.7+.6*r;
  if(tipo==2.){float fin=step(.86,hh(c2+31.))*step(.62,hh(c+5.))*step(.25,f2.x)*step(f2.x,.75)*step(.35,f2.y)*step(f2.y,.6);
   em+=mix(vec3(1.,.55,.2),vec3(.35,.8,1.),step(.8,hh(c2+3.)))*(fin*vis2*1.5+(1.-vis2)*.004);}
 }else if(tipo==6.){float s=132.;for(int i=0;i<3;i++){vec2 q=uv/s,w=fwidth(q)+1e-4;float la=mix(.3,1.2,hh(vec2(floor(q.y),float(i)+3.)));q.x=q.x*la+la*9.;w.x*=la;vec2 c=floor(q),f=fract(q);float vis=clamp(1.3-max(w.x,w.y)*2.4,0.,1.),r=hh(c+float(i)*17.);
   vec2 b=min(f,1.-f)/max(w,vec2(.03));k*=mix(1.,(.8+.34*r)*(1.-.5*(1.-min(1.,min(b.x,b.y)))),vis);
   vec2 g2=fract(q*vec2(9.,5.)),wc=floor(q*vec2(9.,5.));float acc=step(.80,hh(c+41.+float(i)))*step(.42,hh(wc+5.))*step(.2,g2.x)*step(g2.x,.85)*step(.4,g2.y)*step(g2.y,.68);em+=mix(vec3(1.,.46,.13),vec3(.3,.75,1.),step(.93,hh(c+3.)))*acc*clamp(1.2-max(w.x,w.y)*9.,0.,1.)*1.3;s/=4.6;}
  vec2 q=uv/38.,w=fwidth(q),c=floor(q),f=fract(q)-.5;float zona=smoothstep(.45,.62,vn(vP*.0042)),acc=step(1.-.34*zona,hh(c+77.))*(1.-smoothstep(.10,.16+max(w.x,w.y),max(abs(f.x)*.45,abs(f.y)*1.5)));em+=vec3(1.,.42,.11)*acc*(.7+hh(c)*1.3)*clamp(1.5-max(w.x,w.y)*1.6,0.,1.);}
 else if(tipo==3.){float s=step(.5,fract((uv.x+uv.y)*.32));k=mix(vec3(.03),k,s);k*=.8+.4*vn(vL*2.);}
 else if(tipo==4.){emi*=.82+.18*sin(uT*7.+vO.y*2.+vO.x);}
 k*=.82+.36*fb(vL*.35);
 // bruciatura nel punto colpito: nero, orlo di brace
 float brace=0.;if(vB.w>0.){float d=length(vO-vB.xyz)+.5*(fb(vO*2.6)-.45)*min(vB.w,2.5),a=1.-smoothstep(vB.w*.45,vB.w,d);brace=smoothstep(vB.w*.35,vB.w*.8,d)*a;k*=1.-.93*a;emi*=1.-a;lucido*=1.-a;em+=vec3(3.2,.75,.09)*brace*(.55+.9*vn(vec3(vO.xy*4.,vO.z*4.+uT*5.)))*vE.y;}
 k*=vT.rgb;
 vec3 r=reflect(-v,n);float nl=max(dot(n,uSole),0.),nv=max(dot(n,v),0.),e=exp2(3.+lucido*7.);
 vec3 h=normalize(uSole+v);float sp=pow(max(dot(n,h),0.),e)*(e+8.)*.022;
 vec3 l=k*(uSoleK*nl+mix(uAmbB,uAmbA,dot(n,uSu)*.5+.5))+uSoleK*sp*nl*lucido*.55;
 l+=mix(uAmbB,uAmbA,dot(r,uSu)*.5+.5)*lucido*(.05+.75*pow(1.-nv,4.));
 l+=k*vM.w*(uNebbiaK*3.+.16);
 for(int i=0;i<8;i++){float R=uLuci[i].w;if(R<=0.)continue;vec3 d=uLuci[i].xyz-vP;float q=length(d);if(q>R*4.)continue;d/=q;float a=R*R/(q*q+R*R*.06);a*=smoothstep(4.*R,R,q);
  l+=uLuciK[i]*a*(k*max(dot(n,d),0.)+lucido*.35*pow(max(dot(n,normalize(d+v)),0.),e)*1.2);}
 l+=vK*emi*vT.rgb+em;l=mix(l,vec3(1.8,1.35,.9),vT.a*.16);
 float nb=1.-exp(-dist*uNebbia);l=mix(l,uNebbiaK,nb);
 o=vec4(l,1.);}`;
const NEBULOSA = `in vec2 vUv;out vec4 o;
#define OTT 6
${RUMORE}
void main(){float a=vUv.x*6.2831853,b=(vUv.y-.5)*3.14159265;vec3 d=vec3(cos(b)*cos(a),sin(b),cos(b)*sin(a));
 vec3 w=vec3(fb(d*2.+3.),fb(d*2.+11.),fb(d*2.+23.));float f=fb(d*3.+w*2.4),g=fb(d*7.+w*3.+5.),banda=exp(-pow(dot(d,normalize(vec3(.35,.8,-.3)))*2.4+(w.x-.45)*1.3,2.));
 float den=pow(smoothstep(.36,.78,f),1.6)*banda,polv=smoothstep(.42,.7,g);
 vec3 c=vec3(.0035,.006,.012)+den*mix(vec3(.035,.09,.17),vec3(.30,.10,.07),smoothstep(.35,.62,w.y))*(1.-.8*polv);
 c+=banda*vec3(.012,.016,.026)*(.4+g);o=vec4(sqrt(c),1.);}`;
const CIELO = `in vec2 vUv;out vec4 o;uniform vec3 uR,uU,uF,uSole,uOcchio;uniform vec2 uTan;uniform sampler2D uNeb;uniform vec4 uPianeta;uniform float uT,uBuio;uniform vec4 uBuco;
#define OTT 5
${RUMORE}
vec3 stelle(vec3 d){vec3 c=vec3(0.),a=abs(d);vec3 q=a.x>a.y&&a.x>a.z?vec3(d.yz/a.x,sign(d.x)):a.y>a.z?vec3(d.xz/a.y,2.*sign(d.y)):vec3(d.xy/a.z,3.*sign(d.z));
 for(int l=0;l<2;l++){float S=l==0?70.:170.;vec2 g=q.xy*S,i=floor(g);float h=h1(vec3(i,q.z+float(l)*9.));if(h>(l==0?.93:.86)){vec2 p=fract(g)-.5-(vec2(h1(vec3(i,31.)),h1(vec3(i,57.)))-.5)*.7;float m=pow(h1(vec3(i,77.)),6.)*3.+.12,s=length(p)/S;
  c+=mix(vec3(1.,.72,.5),vec3(.6,.78,1.),h1(vec3(i,3.)))*m*exp(-s*s*(l==0?1.1e6:2.6e6));}}return c;}
void main(){vec2 p=vUv*2.-1.;vec3 d=normalize(uF+uR*p.x*uTan.x+uU*p.y*uTan.y);
 vec3 disco=vec3(0.);float ombra=1.,cb=dot(d,uBuco.xyz);
 // buco nero: il raggio di luce si piega attorno alla massa e attraversa il disco di gas
 if(cb>uBuco.w){vec3 bz=uBuco.xyz,bx=normalize(cross(bz,vec3(.25,1.,.1))),by=cross(bx,bz);float k=17./sqrt(1.-uBuco.w*uBuco.w);vec2 im=vec2(dot(d,bx),dot(d,by))*k;float bordo=1.-smoothstep(7.,16.5,length(im));
  float inc=.13;mat3 I=mat3(1.,0.,0.,0.,cos(inc),sin(inc),0.,-sin(inc),cos(inc));vec3 p=I*vec3(im,-18.),v=I*vec3(0.,0.,1.);float h2=dot(cross(p,v),cross(p,v));
  for(int i=0;i<64;i++){float r=length(p);if(r<1.02){ombra=0.;break;}if(r>19.&&dot(p,v)>0.)break;float dt=clamp(r*.13,.06,1.3);vec3 a=-1.5*h2*p/(r*r*r*r*r);vec3 q=p+v*dt+a*dt*dt*.5;v+=a*dt;
   if(p.y*q.y<0.){vec3 x=mix(p,q,p.y/(p.y-q.y));float R=length(x);if(R>2.4&&R<9.5){float g=atan(x.z,x.x),n=vn(vec3(R*2.6,g*2.+uT*.05-R*.4,1.))*.6+vn(vec3(R*7.,g*4.+uT*.08,5.))*.4,f=smoothstep(2.4,3.1,R)*smoothstep(9.5,4.5,R)*(.35+1.1*n);disco+=ombra*mix(vec3(1.,.36,.1),vec3(1.,.82,.6),smoothstep(6.,2.6,R))*f*(1.35+.9*x.x/R)*2.1;ombra*=1.-.6*f;}}p=q;}
  vec3 vv=transpose(I)*v;vec3 nd=normalize(bx*vv.x+by*vv.y+bz*max(vv.z,-1.));d=normalize(mix(d,normalize(nd*.35+d),bordo));ombra=mix(1.,ombra,bordo);disco*=bordo;}
 vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);vec3 n=textureLod(uNeb,uv,0.).rgb;n*=n;vec3 c=(n*1.5+stelle(d))*ombra+disco;
 float s=dot(d,uSole);c+=vec3(1.,.86,.66)*(smoothstep(.99985,.99993,s)*60.+pow(max(s,0.),900.)*2.2+pow(max(s,0.),40.)*.10);
 // pianeta Elya: disco analitico con nubi e atmosfera
 float cr=uPianeta.w,ca=dot(d,uPianeta.xyz),sr=sqrt(1.-cr*cr);
 if(ca>cr-.09){float D=1./sr,b=ca*D,q=b*b-D*D+1.;
  if(q>0.){float t=b-sqrt(q);vec3 N=normalize(d*t-uPianeta.xyz*D),P=N*2.4+vec3(uT*.0012,0.,0.);float nu=fb(P*2.+fb(P*3.)*1.6),te=fb(P*1.3+9.),L=dot(N,uSole),gi=smoothstep(-.12,.35,L);
   vec3 k=mix(vec3(.012,.05,.11),vec3(.16,.13,.07),smoothstep(.5,.56,te));k=mix(k,vec3(.75,.8,.85),smoothstep(.46,.72,nu)*.9);
   float or=pow(1.-max(dot(N,-d),0.),3.);c=k*gi*1.7+vec3(.12,.4,.8)*or*gi*1.5+vec3(1.,.5,.18)*smoothstep(.6,.7,fb(N*24.))*smoothstep(.5,.56,te)*(1.-smoothstep(-.1,.05,L))*.4;}
  else{float a=sqrt(D*D-b*b)-1.;vec3 N=normalize(d*b-uPianeta.xyz*D);c+=vec3(.12,.42,.9)*exp(-a*38.)*smoothstep(-.35,.4,dot(N,uSole))*.9;}}
 o=vec4(c*uBuio,1.);}`;
// Scie: quadrilatero orientato lungo il segmento a-b, sempre rivolto alla camera
const VS_SCIA = `layout(location=0) in vec4 iA;layout(location=1) in vec4 iB;layout(location=2) in vec4 iK;uniform mat4 uVP;uniform vec3 uOcchio;out vec2 vQ;out vec4 vK;out float vL;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 a=iA.xyz,b=iB.xyz,d=b-a;float L=length(d);d/=max(L,1e-4);vec3 m=mix(a,b,q.x),s=normalize(cross(d,uOcchio-m)+1e-5);
 float w=iA.w;vec3 p=m+d*(q.x*2.-1.)*w+s*(q.y*2.-1.)*w;vQ=vec2(q.x*(L+2.*w)-w,(q.y*2.-1.)*w);vL=L;vK=vec4(iK.rgb,w);gl_Position=uVP*vec4(p,1.);}`;
const FS_SCIA = `in vec2 vQ;in vec4 vK;in float vL;out vec4 o;void main(){float x=vQ.x<0.?-vQ.x:max(0.,vQ.x-vL),r=length(vec2(x,vQ.y))/vK.a;if(r>1.)discard;float a=exp(-r*r*5.)*(1.-r*r);o=vec4(vK.rgb*a+vec3(1.)*dot(vK.rgb,vec3(.33))*smoothstep(.35,.0,r)*1.2,0.);}`;
// Particelle: tipo 0 fuoco, 1 fumo, 2 scintilla/lampo, 3 anello d'urto, 4 scudo
const VS_PART = `layout(location=0) in vec4 iP;layout(location=1) in vec4 iK;layout(location=2) in vec4 iD;uniform mat4 uVP;uniform vec3 uR,uU;out vec2 vQ;out vec4 vK;flat out vec4 vD;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float c=cos(iD.y),s=sin(iD.y);vec2 g=vec2(q.x*c-q.y*s,q.x*s+q.y*c);vec3 p=iP.xyz+(uR*g.x+uU*g.y)*iP.w;vQ=q;vK=iK;vD=iD;gl_Position=uVP*vec4(p,1.);}`;
const FS_PART = `in vec2 vQ;in vec4 vK;flat in vec4 vD;out vec4 o;uniform sampler2D uTex;
void main(){float r=length(vQ);if(r>1.)discard;float n=textureLod(uTex,vQ*.22+vD.zw,0.).r,n2=textureLod(uTex,vQ*.5+vD.wz+vK.a*.12,0.).r,e=vK.a;
 if(vD.x<.5){float d=1.-r+(n-.5)*1.5+(n2-.5)*.5-e*.85;float a=smoothstep(.0,.5,d),t=clamp(d*1.25*(1.-e*.55),0.,1.);vec3 c=mix(vec3(.55,.045,.004),vec3(3.2,.75,.09),smoothstep(.0,.5,t));c=mix(c,vec3(5.,2.3,.7),smoothstep(.5,1.,t));o=vec4(c*vK.rgb*a*(1.-e*e),a*.35*(1.-e));}
 else if(vD.x<1.5){float a=smoothstep(.0,.55,1.-r+(n-.5)*1.4)*(1.-e)*smoothstep(0.,.08,e)*.55;float lu=.6+.7*n2+.3*vQ.y;o=vec4(vK.rgb*lu*a,a);}
 else if(vD.x<2.5){float a=exp(-r*r*5.)*(1.-r)*(1.-e);o=vec4(vK.rgb*a,0.);}
 else if(vD.x<3.5){float a=smoothstep(.75,.95,r)*smoothstep(1.,.95,r)*(1.-e)*(1.-e);o=vec4(vK.rgb*a*(.6+n),0.);}
 else{float a=pow(r,5.)*smoothstep(1.,.93,r)*(1.-e)*(.5+n2);o=vec4(vK.rgb*a,0.);}}`;
const TEX = `in vec2 vUv;out vec4 o;
#define OTT 5
${RUMORE}
void main(){vec2 a=vUv*6.2831853;vec3 p=vec3(cos(a.x),sin(a.x),cos(a.y))*1.6+vec3(0.,0.,sin(a.y)*1.6);float f=fb(p*1.5+vec3(sin(a.y)*1.9,3.,1.));o=vec4(vec3(smoothstep(.22,.75,f)),1.);}`;
const FINALE = `uniform vec4 uVelo;uniform float uAberra;vec3 finale(vec3 c,vec2 uv){vec2 q=uv-.5;float r=dot(q,q);
 if(uAberra>.001){vec2 d=q*r*uAberra;c.r=mix(c.r,scena(uv-d).r,.8);c.b=mix(c.b,scena(uv+d).b,.8);}
 c*=1.-r*.55;c=pow(aces(c*.92),vec3(1./2.2));return mix(c,uVelo.rgb,uVelo.a*smoothstep(.02,.5,r+uVelo.a*.12));}`;
const NI = 24, MAXP = 3600;

export class Scena {
  constructor(tela) {
    this.tela = tela; const k = creaGL(tela); if (!k) throw new Error('WebGL2 assente'); this.k = k; this.gl = k.gl; this.maglie = {}; this.dati = tutti({ ...isolati(), ...modelliReattore() }); this.persa = false;
    this.q = new Qualita(this.gl, { min: 0.4 }); this.part = []; this.scie = []; this.luci = []; this.cam = null; this.t = 0; this.velo = [0, 0, 0, 0]; this.aberra = 0; this.trema = 0;
    this.amb = { sole: V.norm([0.55, 0.42, -0.62]), soleK: [2.5, 2.25, 1.9], ambA: [0.10, 0.14, 0.2], ambB: [0.05, 0.035, 0.03], su: [0, 1, 0], nebbiaK: [0.01, 0.015, 0.03], nebbia: 0, buio: 1, pianeta: [...V.norm([-0.5, -0.3, 0.8]), 0.93], buco: [...V.norm([0.52, 0.2, 0.83]), 0.982] };
    this.crea(); seContestoPerso(tela, () => { this.persa = true; }, () => { this.crea(); this.persa = false; });
  }
  crea() {
    const { gl } = this, dopo = Object.keys(this.maglie).filter(n => !(n in this.dati));
    this.luce = new Luce(this.k, { profondita: true, liscio: true, finale: FINALE });
    this.pM = programma(gl, VS, FS, 'maglie'); this.pC = programma(gl, VS_PIENO, CIELO, 'cielo'); this.pS = programma(gl, VS_SCIA, FS_SCIA, 'scie'); this.pP = programma(gl, VS_PART, FS_PART, 'particelle');
    const vecchie = this.maglie; this.maglie = {}; for (const n in this.dati) this.carica(n, this.dati[n]); for (const n of dopo) this.carica(n, vecchie[n].dati);
    const cuoci = (fs, w, h, rip) => { const b = bersaglio(gl, w, h), p = programma(gl, VS_PIENO, fs, 'cottura'), v = gl.createVertexArray(); b.lega(); gl.bindVertexArray(v); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); p.usa({}); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, b.tex); if (rip) for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.REPEAT); return b; };
    this.neb = cuoci(NEBULOSA, 2048, 1024, true); this.tex = cuoci(TEX, 256, 256, true); this.vuoto = gl.createVertexArray();
    const flusso = n => { const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, n * 48, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); } return { vao, b, a: new Float32Array(n * 12), n }; };
    this.fS = flusso(1200); this.fP = flusso(MAXP); gl.bindVertexArray(null);
  }
  carica(nome, dati) {
    const { gl } = this, v = this.maglie[nome]; if (v) this.togli(nome);
    const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, dati, gl.STATIC_DRAW);
    let o = 0; [3, 3, 3, 4, 3].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, PASSO * 4, o * 4); o += n; });
    gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(5 + i); gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, NI * 4, i * 16); gl.vertexAttribDivisor(5 + i, 1); }
    gl.bindVertexArray(null); this.maglie[nome] = { vao, vb, ib, n: dati.length / PASSO, a: new Float32Array(NI * 16), c: 0, dati };
  }
  togli(nome) { const m = this.maglie[nome], { gl } = this; if (!m) return; gl.deleteBuffer(m.vb); gl.deleteBuffer(m.ib); gl.deleteVertexArray(m.vao); delete this.maglie[nome]; }
  // Aggiunge un'istanza per questo fotogramma. s: scala numero o [x,y,z]
  metti(nome, b, p, s = 1, { tinta, lampo = 0, brucia, emi = 1, brace = 1, scoppio = 0 } = {}) {
    const m = this.maglie[nome]; if (!m) return; if ((m.c + 1) * NI > m.a.length) { const a = new Float32Array(m.a.length * 2); a.set(m.a); m.a = a; }
    const a = m.a, i = m.c++ * NI, sx = s.length ? s[0] : s, sy = s.length ? s[1] : s, sz = s.length ? s[2] : s;
    a[i] = -b.r[0] * sx; a[i + 1] = -b.r[1] * sx; a[i + 2] = -b.r[2] * sx; a[i + 3] = p[0]; a[i + 4] = b.u[0] * sy; a[i + 5] = b.u[1] * sy; a[i + 6] = b.u[2] * sy; a[i + 7] = p[1]; a[i + 8] = b.f[0] * sz; a[i + 9] = b.f[1] * sz; a[i + 10] = b.f[2] * sz; a[i + 11] = p[2];
    if (tinta) { a[i + 12] = tinta[0]; a[i + 13] = tinta[1]; a[i + 14] = tinta[2]; } else a[i + 12] = a[i + 13] = a[i + 14] = 1; a[i + 15] = lampo;
    if (brucia) { a[i + 16] = brucia[0]; a[i + 17] = brucia[1]; a[i + 18] = brucia[2]; a[i + 19] = brucia[3]; } else a[i + 19] = 0; a[i + 20] = emi; a[i + 21] = brace; a[i + 22] = 0; a[i + 23] = scoppio;
  }
  scia(a, b, w, k) { this.scie.push(a, b, w, k); }
  lampada(p, r, k) { this.luci.push({ p, r, k }); }
  // --- effetti
  p(tipo, pos, vel, vita, r0, r1, k = [1, 1, 1], freno = 0) { if (this.part.length >= MAXP) this.part.splice(0, 60); this.part.push({ tipo, p: [...pos], v: vel, eta: 0, vita, r0, r1, k, freno, a: caso(TAU), g: caso(-1, 1), u: caso(), w: caso() }); }
  fiamma(p, v, s = 1) { this.p(0, V.piu(p, V.caso(0.25 * s)), V.piu(v, V.caso(1.5 * s)), caso(0.25, 0.55), 0.5 * s, 1.3 * s, [1, 1, 1], 1); }
  fumo(p, v, s = 1, g = 0.05) { this.p(1, p, V.piu(v, V.caso(1.2 * s)), caso(1.1, 2.2), 0.5 * s, 3.2 * s, [g, g * 0.95, g * 0.95], 0.8); }
  scintille(p, v, n, s = 1, k = [6, 3, 1]) { for (let i = 0; i < n; i++) this.p(2, p, V.piu(v, V.caso(caso(6, 30) * s)), caso(0.2, 0.7), 0.22 * s, 0.05 * s, k, 1.2); }
  scoppio(p, s = 1, v = [0, 0, 0]) {
    this.p(2, p, v, 0.22, 6 * s, 9 * s, [7, 3.4, 1.3]); this.p(3, p, v, 0.55, 1.5 * s, 11 * s, [1.5, 0.6, 0.2]);
    const n = s > 4 ? 34 : s > 1.5 ? 22 : 15; for (let i = 0; i < n; i++) { const d = V.caso(caso(0.2, 1)); this.p(0, V.piu(p, d, s), V.piu(v, d, caso(3, 11) * s), caso(0.4, 1.1) * (0.8 + s * 0.12), caso(0.7, 1.5) * s, caso(2, 3.6) * s, [1, 1, 1], 1.6); }
    for (let i = 0; i < n * 0.6; i++) { const d = V.caso(1); this.p(1, V.piu(p, d, s), V.piu(v, d, caso(2, 7) * s), caso(1.2, 2.6), s, caso(3, 5) * s, [0.035, 0.03, 0.03], 1.2); }
    this.scintille(p, v, 14 + 6 * min(s, 4), 0.8 + s * 0.35); this.vampe.push({ p, r: 7 * s, t: 0, d: 0.45 + s * 0.06 });
  }
  bolla(p, r, k) { this.part.push({ tipo: 4, p, v: [0, 0, 0], eta: 0, vita: 1e-3, r0: r, r1: r, k, freno: 0, a: this.t * 0.2, g: 0, u: 0, w: 0 }); }
  vampe = [];
  passo(dt) {
    this.t += dt; for (const q of this.part) { q.eta += dt / q.vita; const f = q.freno ? exp(-q.freno * dt) : 1; q.v = [q.v[0] * f, q.v[1] * f, q.v[2] * f]; q.p[0] += q.v[0] * dt; q.p[1] += q.v[1] * dt; q.p[2] += q.v[2] * dt; q.a += q.g * dt; } this.part = this.part.filter(q => q.eta < 1);
    for (const v of this.vampe) { v.t += dt; } this.vampe = this.vampe.filter(v => v.t < v.d); for (const v of this.vampe) { const k = (1 - v.t / v.d) ** 2; this.lampada(v.p, v.r, [9 * k, 3.4 * k, 0.9 * k]); }
  }
  pulisci() { this.part = []; this.vampe = []; }
  dimensiona(W, H) { if (this.tela.width !== W || this.tela.height !== H) { this.tela.width = W; this.tela.height = H; } }
  disegna(cam, ms) {
    const { gl, tela, amb } = this; const fine = () => { for (const n in this.maglie) this.maglie[n].c = 0; this.scie = []; this.luci = []; };
    if (this.persa || gl.isContextLost()) return fine();
    const s = this.q.passo(ms), w = max(2, tela.width * s | 0), h = max(2, tela.height * s | 0), asp = tela.width / tela.height;
    const VP = prospettiva(cam, asp), kt = tan(cam.fov / 2); this.q.inizio(); this.luce.scena(w, h);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    if (amb.buio > 0) { gl.bindVertexArray(this.vuoto); this.pC.usa({ uR: cam.r, uU: cam.u, uF: cam.f, uTan: [kt * asp, kt], uSole: amb.sole, uNeb: this.neb, uPianeta: amb.pianeta, uBuco: amb.buco, uT: this.t, uBuio: amb.buio }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { gl.clearColor(...amb.nebbiaK, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.clearColor(0, 0, 0, 1); }
    const L = this.luci.map(l => ({ ...l, d: V.dist(l.p, cam.pos) / l.r })).sort((a, b) => a.d - b.d).slice(0, 8), lp = new Float32Array(32), lk = new Float32Array(24); L.forEach((l, i) => { lp.set([...l.p, l.r], i * 4); lk.set(l.k, i * 3); });
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); this.pM.usa({ uVP: VP, uOcchio: cam.pos, uSole: amb.sole, uSoleK: amb.soleK, uAmbA: amb.ambA, uAmbB: amb.ambB, uSu: amb.su, uNebbiaK: amb.nebbiaK, uNebbia: amb.nebbia, uT: this.t, uTrama: 1, uLuci: lp, uLuciK: lk });
    for (const n in this.maglie) { const m = this.maglie[n]; if (!m.c) continue; gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferData(gl.ARRAY_BUFFER, m.a.subarray(0, m.c * NI), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.c); }
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const P = this.fP, S = this.fS, np = min(this.part.length, P.n), ns = min(this.scie.length / 4, S.n);
    if (np) { // il fumo prima, poi il fuoco
      let i = 0; for (const primo of [true, false]) for (const q of this.part) { if ((q.tipo === 1) !== primo || i >= np) continue; const e = cl(q.eta), r = q.r0 + (q.r1 - q.r0) * (1 - (1 - e) ** 2), a = P.a, j = i++ * 12; a[j] = q.p[0]; a[j + 1] = q.p[1]; a[j + 2] = q.p[2]; a[j + 3] = r; a[j + 4] = q.k[0]; a[j + 5] = q.k[1]; a[j + 6] = q.k[2]; a[j + 7] = e; a[j + 8] = q.tipo; a[j + 9] = q.a; a[j + 10] = q.u; a[j + 11] = q.w; }
      gl.bindVertexArray(P.vao); gl.bindBuffer(gl.ARRAY_BUFFER, P.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P.a, 0, np * 12); this.pP.usa({ uVP: VP, uR: cam.r, uU: cam.u, uTex: this.tex }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, np);
    }
    if (ns) { for (let i = 0; i < ns; i++) { const [a, b, r, k] = this.scie.slice(i * 4, i * 4 + 4); S.a.set([...a, r, ...b, 0, ...k, 1], i * 12); } gl.bindVertexArray(S.vao); gl.bindBuffer(gl.ARRAY_BUFFER, S.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.a, 0, ns * 12); this.pS.usa({ uVP: VP, uOcchio: cam.pos }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ns); }
    gl.depthMask(true); gl.disable(gl.BLEND);
    this.luce.mostra(tela.width, tela.height, { forza: 0.42, soglia: 0.9, grana: this.t * 60 | 0 }, { uVelo: this.velo, uAberra: this.aberra }); this.q.fine(); fine();
  }
}
