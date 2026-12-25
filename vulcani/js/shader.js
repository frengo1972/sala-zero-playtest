// Shader della scena: cielo, terreno e mare, case e alberi, nube, frammenti, fulmini.
import { GLSL_NUBE } from './nube.js';

export const COMUNE = `
uniform vec3 uCam,uSole,uLuce,uAmb,uCaligine;uniform float uTempo,uNotte,uFuoco;uniform vec4 uLume,uLampo;uniform sampler2D uCielo;uniform highp sampler3D uRum;
const float PI=3.14159265;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 cielo(vec3 d){return textureLod(uCielo,vec2(atan(d.z,d.x)/(2.*PI)+.5,sqrt(clamp(asin(clamp(d.y,0.,1.))/(PI*.5),0.,1.))*.98+.01),0.).rgb;}
// t: 0 = 600 °C, 1 = 1150 °C. Legge di Planck a tre lunghezze d'onda, contrasto ridotto per lo schermo.
vec3 brace(float t){float T=mix(820.,1450.,clamp(t,0.,1.2)),k=(1./T-1./1450.)*.42;return vec3(1.,.36,.055)*exp(-vec3(23000.,26600.,31500.)*k)*step(.001,t);}
// aria tra l'occhio e il punto: le cose lontane sfumano nel colore dell'orizzonte
vec3 aria(vec3 c,vec3 p){vec3 v=p-uCam;float d=length(v);vec3 k=exp(-d*vec3(.7,1.,1.45)*uCaligine.x*exp(-max(0.,min(p.y,uCam.y))/2600.)*.9);vec3 e=normalize(v);return c*k+cielo(normalize(vec3(e.x,max(e.y,.015),e.z)))*(1.-k);}
`;

export const RILIEVO = `
uniform highp sampler2D uH0,uH1,uH2,uLava;uniform vec4 uCampo;
float bil(highp sampler2D t,vec2 p){vec2 q=clamp(p*1024.-.5,vec2(0.),vec2(1022.999));ivec2 i=ivec2(q);vec2 f=q-vec2(i);
 return mix(mix(texelFetch(t,i,0).r,texelFetch(t,i+ivec2(1,0),0).r,f.x),mix(texelFetch(t,i+ivec2(0,1),0).r,texelFetch(t,i+ivec2(1,1),0).r,f.x),f.y);}
float suoloNudo(vec2 p){float m=max(abs(p.x),abs(p.y)),a=smoothstep(7200.,8000.,m),b=smoothstep(18500.,20200.,m);
 if(a<1.){float h=bil(uH0,p/16384.+.5);return a>0.?mix(h,bil(uH1,p/40960.+.5),a):h;}
 if(b<1.){float h=bil(uH1,p/40960.+.5);return b>0.?mix(h,bil(uH2,p/98304.+.5),b):h;}return bil(uH2,p/98304.+.5);}
vec4 colata(vec2 p){vec2 u=(p-uCampo.xy)/uCampo.z+.5;if(any(lessThan(u,vec2(.003)))||any(greaterThan(u,vec2(.997))))return vec4(0.);return textureLod(uLava,u,0.);}
float suolo(vec2 p){vec4 l=colata(p);return suoloNudo(p)+l.r+l.a;}
`;

export const CIELO_F = `in vec2 vUv;out vec4 o;uniform vec3 uSoleVero;uniform float uLunaK;uniform vec3 uLunaD;
const float PI=3.14159265,R=6371e3;const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6);const float bM=5e-6;
vec2 sfera(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;return h<0.?vec2(1.,-1.):vec2(-b-sqrt(h),-b+sqrt(h));}
vec3 disp(vec3 d,vec3 s){vec3 p0=vec3(0.,R+300.,0.);float t1=sfera(p0,d,R+80e3).y,dt=t1/20.;vec2 od=vec2(0.);vec3 r=vec3(0.),m=vec3(0.);
 for(int i=0;i<20;i++){float f=(float(i)+.5)/20.;vec3 p=p0+d*t1*f*f;float w=t1*2.*f/20.,h=length(p)-R;vec2 e=exp(-h/vec2(8e3,1300.))*w;od+=e;
  vec2 q=sfera(p,s,R);vec2 ol=vec2(0.);float tl=sfera(p,s,R+80e3).y;for(int j=0;j<6;j++){float g=(float(j)+.5)/6.;vec3 k=p+s*tl*g*g;ol+=exp(-max(length(k)-R,0.)/vec2(8e3,1300.))*tl*2.*g/6.;}
  vec3 tr=exp(-bR*(od.x+ol.x)-bM*1.1*(od.y+ol.y)-vec3(.65,1.88,.085)*1e-6*(od.x+ol.x)*2.);float ombra=q.y>0.&&q.x>0.?0.:1.;
  float basso=length(p+s*dot(p,-s));ombra=dot(p,s)>0.?1.:smoothstep(R-9e3,R+6e3,basso);r+=tr*e.x*ombra;m+=tr*e.y*ombra;}
 float c=dot(d,s);return 17.*(r*bR*3./(16.*PI)*(1.+c*c)*1.35+m*bM*.119*(1.-.62)*(1.+c*c)/(2.62*pow(1.6-1.52*c+.05,1.5))*1.6);}
void main(){float a=(vUv.x-.5)*2.*PI,e=vUv.y*vUv.y*PI*.5;vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));
 vec3 c=disp(d,uSoleVero)+disp(d,uLunaD)*uLunaK+vec3(.00055,.0008,.0014)*(1.+.8*exp(-e*5.));o=vec4(c,1.);}`;

export const VOLTA_V = `out vec3 vD;uniform mat4 uInv;uniform vec3 uCam;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;vec4 a=uInv*vec4(p,1.,1.);vD=a.xyz/a.w-uCam;gl_Position=vec4(p,1.,1.);}`;
export const VOLTA_F = COMUNE + `in vec3 vD;out vec4 o;uniform vec3 uSoleVero,uLunaD;uniform float uNubi;
void main(){vec3 d=normalize(vD);vec3 e=d;e.y+=min(.045,uCam.y/9.5e4);e.y=max(e.y,.002);vec3 c=cielo(e);
 float s=dot(d,uSoleVero);c+=uLuce*(1.-uNotte)*(smoothstep(.99993,.99997,s)*60.+exp((s-1.)*2600.)*1.1)*step(-.01,d.y);
 float l=dot(d,uLunaD);if(uNotte>.0&&l>.9999)c+=vec3(.9,.87,.78)*.11*uNotte*smoothstep(.99995,.99997,l)*(.6+.5*textureLod(uRum,d*9.,0.).r);
 if(uNotte>.01&&d.y>0.){vec3 q=d*170.;vec3 i=floor(q),f=fract(q)-.5;float h=hash(i.xy+i.z*37.1),k=hash(i.yz+i.x*17.7);vec3 j=vec3(h,k,hash(i.xz+9.))-.5;
  float m=pow(h,46.)*1.6+step(.996,k)*.35;c+=mix(vec3(1.,.78,.6),vec3(.7,.83,1.),k)*m*smoothstep(.13,.0,length(f-j*.6))*uNotte*.09*smoothstep(0.,.16,d.y);
  c+=vec3(.55,.6,.75)*.0011*uNotte*smoothstep(.34,.0,abs(dot(d,normalize(vec3(.5,.42,-.75)))))*(.4+textureLod(uRum,d*1.3,0.).r)*smoothstep(0.,.3,d.y);}
 if(d.y>.015){vec2 p=d.xz/(d.y+.06)*.34+uTempo*.00035;float n=textureLod(uRum,vec3(p,.21),0.).b*.55+textureLod(uRum,vec3(p*vec2(2.9,2.1),.6),0.).b*.3+textureLod(uRum,vec3(p*7.1,.4),0.).b*.15;
  float a=smoothstep(.5,.78,n+uNubi*.18-.05)*smoothstep(.015,.2,d.y)*mix(.6,.22,uNotte);vec3 lu=uLuce*(.16+.5*pow(max(0.,dot(d,uSole)),6.))+uAmb*.8;c=mix(c,lu,a);}
 o=vec4(c,6e4);}`;

export const TERRA_V = RILIEVO + `uniform mat4 uVP;uniform vec4 uLiv;uniform float uMeta;out vec3 vP;
void main(){int n=int(uMeta)*2+1;vec2 g=vec2(gl_VertexID%n,gl_VertexID/n)-uMeta;vec2 a=abs(g)/uMeta;float w=clamp((max(a.x,a.y)-.72)/.2,0.,1.);
 vec2 d=mod(g,2.);g-=d*w;vec2 p=uLiv.xy+g*uLiv.z;float h=suolo(p);vP=vec3(p.x,max(h,0.),p.y);
 float r=length(p);if(r>46000.)vP.y=mix(vP.y,0.,smoothstep(46000.,49000.,r));gl_Position=uVP*vec4(vP,1.);}`;

export const TERRA_F = COMUNE + RILIEVO + GLSL_NUBE + `in vec3 vP;out vec4 o;
uniform sampler2D uM0,uM1,uM2,uC0,uC1,uC2,uCitta,uBraci,uCenere,uOmbra;uniform vec4 uFuori,uCampoB,uBocca;uniform vec3 uOmbraC;uniform float uSito,uCenK,uTL;uniform vec3 uPunta,uSalva;
vec3 r3(vec3 p){return textureLod(uRum,p,0.).rgb;}
void main(){vec2 q=vP.xz;if(max(abs(q.x-uFuori.x),abs(q.y-uFuori.y))<uFuori.z)discard;
 vec3 V=uCam-vP;float D=length(V);V/=D;float m=max(abs(q.x),abs(q.y)),a=smoothstep(7200.,8000.,m),b=smoothstep(18500.,20200.,m);
 vec4 M;vec3 C;vec2 u0=q/16384.+.5,u1=q/40960.+.5,u2=q/98304.+.5;
 vec4 M0=texture(uM0,u0),M1=texture(uM1,u1),M2=texture(uM2,u2);vec3 C0=texture(uC0,u0).rgb,C1=texture(uC1,u1).rgb,C2=texture(uC2,u2).rgb;
 M=mix(mix(M0,M1,a),M2,b);C=mix(mix(C0,C1,a),C2,b)*.36;
 vec4 L=colata(q);float riva=(M.a-.5)*16.;
 float vic=exp(-D/900.),vic2=exp(-D/3500.);
 vec2 bd=q-uBocca.xz;float rb=length(bd)/uBocca.w;
 if(riva<0.&&vP.y<3.&&L.r<.05){ // mare
  float f=exp(-D/2600.);vec2 w=q*.011;vec3 n1=(r3(vec3(w+uTempo*vec2(.012,.007),uTempo*.01))+r3(vec3(w.yx*vec2(1.7,-1.6)+.3,uTempo*.013))-1.)*.7,n2=(r3(vec3(w*3.7-uTempo*vec2(.02,-.03),.4+uTempo*.02))+r3(vec3(w.yx*vec2(-7.9,8.3)+uTempo*.04,.1))-1.)*.7,n3=r3(vec3(q*.0012,uTempo*.004))-.5;
  float am=mix(.07,.3,f);vec3 N=normalize(vec3((n1.x*.6+n2.x*.5)*am+n3.x*.06,1.,(n1.y*.6+n2.y*.5)*am+n3.y*.06));
  float rug=mix(.16,.045,f);vec3 R=reflect(-V,N);R.y=abs(R.y)+.02;float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);F=mix(F,F*.62,1.-f);
  vec3 fondo=mix(vec3(.006,.03,.045),vec3(.02,.12,.12),smoothstep(-6.,0.,riva)*.7);
  vec3 c=fondo*(uAmb*1.6+uLuce*max(uSole.y,0.)*.6)+cielo(normalize(R))*F;
  vec3 H=normalize(V+uSole);c+=uLuce*exp(-pow(length(H.xz/H.y-N.xz*1.0)/rug,2.))*F*(.5/max(rug*rug*30.,.05))*step(0.,uSole.y);
  // riflesso della bocca: striscia rossa sull'acqua
  vec3 Lv=uLume.xyz-vP;float dl=length(Lv);Lv/=dl;H=normalize(V+Lv);vec2 hh=H.xz/H.y-N.xz*1.1;c+=brace(.72)*uLume.w*exp(-dot(hh,hh)/(rug*rug*2.2))*1.1e6/(dl*dl+4e5)*(F+.03);
  c+=vec3(.9)*smoothstep(-1.6,-.1,riva)*smoothstep(.35,.8,n1.x+.5+.25*sin(uTempo*.8+riva*3.))*(uAmb*mix(.5,.12,uNotte)+uLuce*.1);
  c=aria(c,vP);c=mix(c,cielo(normalize(vec3(-V.x,.015,-V.z))),smoothstep(33000.,49000.,length(q)));o=vec4(c,min(D,6e4));return;}
 vec3 N;N.xz=M.xy*2.-1.;N.y=sqrt(max(.02,1.-dot(N.xz,N.xz)));
 if(rb<1.5){float e=8.;N=normalize(vec3(suoloNudo(q-vec2(e,0.))-suoloNudo(q+vec2(e,0.)),2.*e,suoloNudo(q-vec2(0.,e))-suoloNudo(q+vec2(0.,e))));}
 // dettaglio più fine del satellite: sassi e solchi, a tre scale che svaniscono con la distanza
 vec3 d1=r3(vec3(vP.x,vP.y*1.4,vP.z)*.0062)-.5,d2=r3(vec3(vP.x,vP.y,vP.z)*.031+.3)-.5,d3=r3(vP*.17+.7)-.5,d4=r3(vP*.9)-.5;
 float verde=smoothstep(.0,.05,C.g-max(C.r,C.b)*1.02),sasso=1.-verde*.55;
 N=normalize(N+(d1*.30*exp(-D/9000.)+d2*.42*vic2+d3*.5*vic+d4*.4*exp(-D/160.))*sasso*vec3(1.,.3,1.));
 C*=1.+(d1.r*.35*exp(-D/14000.)+d2.g*.75*vic2+d3.r*.9*vic+d4.g*.8*exp(-D/160.));
 C=mix(C,C*vec3(.86,.97,.72),verde*.35);
 // interno del cratere: roccia scura, zolfo
 float cr=smoothstep(1.55,.9,rb);C=mix(C,mix(vec3(.075,.066,.062),vec3(.17,.12,.085),r3(vec3(q.x,vP.y*3.,q.y)*.011).b)*(1.+d2.r),cr*step(.5,uBocca.y)*.9);
 // cenere caduta
 vec3 ug=griglia(vP);float cen=0.;if(ug.x>0.&&ug.x<1.&&ug.z>0.&&ug.z<1.)cen=textureLod(uCenere,ug.xz,0.).r*uCenK*smoothstep(0.,.05,min(min(ug.x,1.-ug.x),min(ug.z,1.-ug.z)));
 float neve=clamp(1.-exp(-cen*(1.1+d2.r*1.6+d1.g)),0.,.94)*smoothstep(.45,.8,N.y);C=mix(C,vec3(.098,.092,.088)*(1.+d2.g*.5),neve);
 if(L.a>.2){float k=smoothstep(.2,4.,L.a);C=mix(C,vec3(.2,.145,.1)*(1.+d3.r),k);vec2 e=vec2(8.,0.);N=normalize(N+vec3(colata(q-e.xy).a-colata(q+e.xy).a,0.,colata(q-e.yx).a-colata(q+e.yx).a)/16.*k);}
 vec3 luceB=vec3(0.);
 if(L.r>.03){ // crosta di lava: placche scure, fessure incandescenti
  vec2 e=vec2(12.,0.);vec2 g=vec2(suolo(q+e.xy)-suolo(q-e.xy),suolo(q+e.yx)-suolo(q-e.yx))/24.;float gl=length(g)+1e-4;vec2 v=-g/gl;float vel=min(gl*L.r*L.r*L.g*3.,9.)*step(.35,L.g);
  float T=6.,f1=fract(uTL/T),f2=fract(uTL/T+.5);vec2 s1=q-v*vel*(f1-.5)*T,s2=q-v*vel*(f2-.5)*T;float w=abs(f1*2.-1.);
  vec2 al=vec2(dot(s1,v),dot(s1,vec2(-v.y,v.x))),al2=vec2(dot(s2,v),dot(s2,vec2(-v.y,v.x)));
  float n=mix(r3(vec3(s1*.021,.1)).r*.6+r3(vec3(s1*.083,.5)).r*.4,r3(vec3(s2*.021,.1)).r*.6+r3(vec3(s2*.083,.5)).r*.4,w);
  float cop=smoothstep(.03,.5,L.r);N=normalize(vec3(-g.x+(n-.5)*.9,1.,-g.y+(d3.r)*.9));
  C=mix(C,vec3(.034,.031,.032)*(1.+d3.g*1.3+d2.r),cop);
  float crepa=1.-n,ca=L.b*1.12-smoothstep(.36,.74,n)*(1.02-L.b*.72)*.95;ca=max(ca,(L.g-.25)*smoothstep(.62,.8,crepa)*.75);
  luceB+=brace(ca*.93)*smoothstep(.02,.4,ca)*cop*uFuoco*1.05;}
 vec2 ub=(q-uCampoB.xy)/uCampoB.z+.5;if(ub.x>0.&&ub.x<1.&&ub.y>0.&&ub.y<1.){float h=textureLod(uBraci,ub,0.).r;h*=.45+1.5*smoothstep(-.12,.3,d3.r+d2.g*.7);luceB+=brace(.22+.5*min(h,1.4))*min(h,1.8)*uFuoco*.55;}
 // fondo della bocca
 float lago=smoothstep(.62,.3,rb+d2.r*.35)*uBocca.y;if(lago>0.&&uBocca.y>0.){float n=r3(vec3(q*.012,uTempo*.02)).r*.6+r3(vec3(q*.045,uTempo*.05)).r*.4;luceB+=brace(1.02-smoothstep(.42,.62,n)*.62)*lago*uFuoco*1.5;}
 float ndl=max(dot(N,uSole),0.);vec2 uo=(q-uOmbraC.xy)/uOmbraC.z+.5;vec2 om=vec2(1.);float bo=smoothstep(.0,.03,min(min(uo.x,1.-uo.x),min(uo.y,1.-uo.y)));if(bo>0.)om=mix(vec2(1.),textureLod(uOmbra,uo,0.).rg,bo);
 float ao=M.b;vec3 c=C*(uLuce*ndl*om.r*om.g+uAmb*ao*(.65+.35*N.y)*(.45+.55*om.g)+uLuce*.05*ao*om.g);
 // luce rossa della bocca e dei lampi sul terreno
 vec3 lv=uLume.xyz-vP;float dl=length(lv);lv/=dl;c+=C*brace(.68)*uLume.w*(max(dot(N,lv),0.)*.9+.1)*4.2e5/(dl*dl+3e4);
 vec3 lf=uLampo.xyz-vP;float df=length(lf);c+=C*vec3(.62,.7,1.)*uLampo.w*(max(dot(N,lf/df),0.)+.15)*3e6/(df*df+4e5);
 // finestre e lampioni
 float cit=texture(uCitta,u1).r*step(max(abs(u1.x-.5),abs(u1.y-.5)),.49);if(uNotte>.02&&cit>.08){vec2 g=q/38.;vec2 i=floor(g);float h=hash(i),px=D/900.;vec2 f=(fract(g)-.5-(vec2(hash(i+7.),hash(i+13.))-.5)*.7)*38.;float r=max(3.,px*1.1);float acc=smoothstep(.45,.95,cit*.62+h*.55);
  float vicino_=exp(-dot(f,f)/(r*r))*acc*min(1.,38./px*.06+.25);float media=cit*cit*(.003+.045*pow(hash(floor(q/170.)),5.));c+=mix(vec3(1.,.56,.2),vec3(1.,.83,.6),hash(i+3.))*uNotte*mix(vicino_*1.6,media,smoothstep(5000.,15000.,D))*.55*(1.-neve*.7);}
 if(uPunta.z>0.){float r=length(q-uPunta.xy);c+=vec3(1.,.5,.15)*smoothstep(5.+D*.002,0.,abs(r-uPunta.z))*.6*mix(1.,.06,uNotte);}
 if(uSalva.z>0.){float r=length(q-uSalva.xy);c+=vec3(.35,.75,1.)*(smoothstep(7.+D*.002,0.,abs(r-uSalva.z))+.07*step(r,uSalva.z))*(.75+.25*sin(uTempo*3.))*mix(.9,.05,uNotte);}
 c=aria(c+luceB,vP);vec3 or=-V;c=mix(c,cielo(normalize(vec3(or.x,.015,or.z))),smoothstep(33000.,49000.,length(q)));o=vec4(c,min(D,6e4));}`;

// Ombra del rilievo (r) e della nube (g) sul terreno, vista dall'alto.
export const OMBRA_F = RILIEVO + GLSL_NUBE + `in vec2 vUv;out vec4 o;uniform vec3 uSole,uOmbraC,uBMin,uBMax;uniform sampler2D uS,uPrima;uniform float uK,uSoloNube;
void main(){vec2 q=uOmbraC.xy+(vUv-.5)*uOmbraC.z;vec3 p=vec3(q.x,max(0.,suoloNudo(q))+6.,q.y),l=normalize(vec3(uSole.x,max(uSole.y,.03),uSole.z));float s=1.;
 if(uSoloNube>.5)s=textureLod(uPrima,vUv,0.).r;else{float t=30.;for(int i=0;i<40;i++){vec3 x=p+l*t;float h=x.y-max(0.,suoloNudo(x.xz));s=min(s,.5+h/(t*.016+4.));if(s<=0.||x.y>3400.)break;t+=max(18.,abs(h)*.8)+t*.02;}s=clamp(s,0.,1.);}
 vec3 a=(uBMin-p)/l,b=(uBMax-p)/l,mi=min(a,b),ma=max(a,b);float t0=max(max(mi.x,mi.y),max(mi.z,0.)),t1=min(ma.x,min(ma.y,ma.z)),tau=0.;
 if(t1>t0){float dt=(t1-t0)/26.;for(int i=0;i<26;i++){vec4 c=tri(uS,griglia(p+l*(t0+(float(i)+.5)*dt)));tau+=(c.x+c.z*.15)*uK*dt;}}
 o=vec4(s,exp(-tau*1.2)*.94+.06,0.,1.);}`;

const DENSITA = GLSL_NUBE + `
uniform sampler2D uS,uS0,uL,uL0,uVel;uniform float uF,uLam,uTc,uEst,uK;uniform vec3 uBMin,uBMax;
vec4 stato(vec3 u){return mix(tri(uS0,u),tri(uS,u),uF);}
`;
export const NUBE_F = COMUNE + DENSITA + `in vec2 vUv;layout(location=0) out vec4 o;layout(location=1) out vec4 oD;uniform mat4 uInv;uniform sampler2D uScena;uniform float uPassi,uGiro;
float rumore(vec3 p){float a=textureLod(uRum,p,0.).r;return a*.58+textureLod(uRum,p*2.6+.37,0.).r*.27+textureLod(uRum,p*6.7+.11,0.).r*.1+textureLod(uRum,p*17.+.7,0.).g*.05;}
// Bordo della nube: la concentrazione cala in modo esponenziale, quindi il suo logaritmo fa da distanza e i cavolfiori la spostano.
float quanta(vec4 s,float n){float b=s.x+s.z*.32;return smoothstep(0.,.9,log2(b/.0011+1e-5)-8.*(1.-n))*uEst*(.12+pow(b,.42));}
void main(){vec4 a=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam);
 vec3 A=(uBMin-uCam)/d,B=(uBMax-uCam)/d,mi=min(A,B),ma=max(A,B);float t0=max(max(mi.x,mi.y),max(mi.z,0.)),t1=min(min(ma.x,min(ma.y,ma.z)),textureLod(uScena,vUv,0.).a);
 vec3 C=vec3(0.);float T=1.,zs=0.,za=0.;
 if(t1>t0){float g=fract(52.9829189*fract(dot(gl_FragCoord.xy+uGiro*5.588238,vec2(.06711056,.00583715)))),mn=(t1-t0)/uPassi,t=t0+mn*g;
  float ph=fract(uTempo/uTc),ph2=fract(ph+.5),w=abs(ph*2.-1.),mu=dot(d,uSole),fase=.75+.5*mu*mu+1.6*pow(max(mu,0.),14.);
  int N=int(uPassi*1.25);
  for(int i=0;i<N;i++){if(t>=t1||T<.012)break;vec3 p=uCam+d*t,u=griglia(p),h=passo(p);float ds=max(mn*.55,.42*(h.x+h.y)*.5);vec4 s=stato(u);float b=s.x+s.z*.32;
   if(b<.0011){t+=max(ds*1.9,mn);continue;}
   vec3 v=tri(uVel,u).xyz;vec3 q1=(p-v*(ph-.5)*uTc)/uLam,q2=(p-v*(ph2-.5)*uTc)/uLam+.43;
   float n1=rumore(q1),n2=rumore(q2),n=mix(n1,n2,w);n=clamp((n-.5)*(1.+.7*(1.-abs(w*2.-1.)))+.5,0.,1.);
   float k=quanta(s,n);ds=min(ds,t1-t+1.);
   if(k>1e-5){vec2 L=mix(tri(uL0,u),tri(uL,u),uF).rg;
    // rilievo dei cavolfiori: densità un passo più vicino al sole
    vec3 o1=uSole*.05;float m=mix(rumore(q1+o1),rumore(q2+o1),w);m=clamp((m-.5)*(1.+.7*(1.-abs(w*2.-1.)))+.5,0.,1.);
    float rl=clamp(.42+(n-m)*4.2,0.,1.),conca=smoothstep(.25,.85,n);
    float vap=clamp(s.z*1.6/(s.x*1.5+s.z*1.6+1e-4),0.,1.);vec3 alb=mix(mix(vec3(.29,.262,.24),vec3(.42,.385,.35),smoothstep(.05,.004,s.x)),vec3(.95),vap);
    vec3 c=alb*(uLuce*.42*L.r*(.12+1.75*rl)*fase*(.3+.9*conca)+uAmb*L.g*(.22+.8*conca)*.95+uLuce*.03*L.g);
    vec3 lv=uLume.xyz-p;float d2=dot(lv,lv);c+=(alb+.08)*brace(.5)*uLume.w*2.1e5/(d2+3.2e4)*exp(-sqrt(d2)*uEst*.09)*(.4+.8*conca);
    c+=(alb+.05)*brace(.34)*uLume.w*1.1*exp(-sqrt(d2)*uEst*.029)*(.12+1.1*conca); // il getto rovente illumina la colonna da dentro
    vec3 lf=uLampo.xyz-p;d2=dot(lf,lf);c+=(alb+.1)*vec3(.6,.68,1.)*uLampo.w*2.2e6/(d2+6e4)*exp(-sqrt(d2)*uEst*.06);
    float cal=s.w*(.55+.9*(1.-n));c+=brace(cal*.6)*smoothstep(.15,.95,cal)*uFuoco*.6;
    float e=exp(-k*ds),f=T*(1.-e);C+=f*c;zs+=f*t;za+=f;T*=e;}
   t+=ds;}
  if(za>0.)zs/=za;else zs=t1;
  if(za>0.){vec3 p=uCam+d*zs;C=aria(C/za,p)*za;}
  if(T<.012)T=0.;}
 o=vec4(C,T);oD=vec4(zs,0.,0.,1.);}`;

export const FONDI_F = `in vec2 vUv;layout(location=0) out vec4 o;layout(location=1) out vec4 oD;uniform sampler2D uN_,uD_,uP_;uniform mat4 uInv,uVPp;uniform vec3 uCam;uniform float uMisto;uniform vec2 uPx;
void main(){vec4 c=textureLod(uN_,vUv,0.),lo=c,hi=c,m=vec4(0.);float z=textureLod(uD_,vUv,0.).r;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec4 s=textureLod(uN_,vUv+vec2(i,j)*uPx,0.);lo=min(lo,s);hi=max(hi,s);m+=s;}
 vec4 a=uInv*vec4(vUv*2.-1.,1.,1.);vec3 p=uCam+normalize(a.xyz/a.w-uCam)*max(z,1.);vec4 q=uVPp*vec4(p,1.);vec2 u=q.xy/q.w*.5+.5;float k=uMisto;if(q.w<=0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))k=1.;
 m/=9.;vec4 h=textureLod(uP_,u,0.),e=(hi-lo)*.35+.004*abs(m);h=clamp(h,lo-e,hi+e);o=mix(h,c,k);oD=vec4(z,0.,0.,1.);}`;

export const COMPONI_F = `in vec2 vUv;out vec4 o;uniform sampler2D uScena,uNube,uScie;uniform vec2 uPx;uniform float uScieK;
void main(){vec4 s=textureLod(uScena,vUv,0.),n=textureLod(uNube,vUv,0.)*.4+(textureLod(uNube,vUv+uPx*vec2(.5,.5),0.)+textureLod(uNube,vUv+uPx*vec2(-.5,.5),0.)+textureLod(uNube,vUv+uPx*vec2(.5,-.5),0.)+textureLod(uNube,vUv+uPx*vec2(-.5,-.5),0.))*.15;
 o=vec4(s.rgb*n.a+n.rgb+textureLod(uScie,vUv,0.).rgb*uScieK,1.);}`;

// Frammenti incandescenti: un segmento dal fotogramma prima a questo, che resta impresso nel bersaglio delle scie.
export const BOMBE_V = DENSITA + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aQ;layout(location=2) in vec2 aC;uniform mat4 uVP,uVPp;uniform vec3 uCam;uniform vec2 uRis;uniform float uCopre;out float vC,vL,vT;out vec2 vO;out float vD;
void main(){vec4 a=uVPp*vec4(aQ,1.),b=uVP*vec4(aP,1.);vec2 k=vec2((gl_VertexID&1)*2-1,gl_VertexID<2?0.:1.);
 if(a.w<1.||b.w<1.||aC.x<=.02){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec2 p=a.xy/a.w*uRis*.5,q=b.xy/b.w*uRis*.5,d=q-p;float l=length(d);d=l>.01?d/l:vec2(0.,1.);float px=aC.y*uRis.y*.85/b.w,r=max(px,.4)+.45;r=min(r,uRis.y*.0022+r*.3);
 vec2 s=mix(p-d*r*.3,q+d*r,k.y)+vec2(-d.y,d.x)*k.x*r;
 float tau=0.;vec3 w=uCam-aP;float L=min(length(w),uCopre);w=normalize(w);for(int i=0;i<7;i++){vec3 u=griglia(aP+w*L*(float(i)+.35)/7.);if(all(greaterThan(u,vec3(0.)))&&all(lessThan(u,vec3(1.)))){vec4 c=tri(uS,u);tau+=smoothstep(.003,.05,c.x+c.z*.3)*uEst*.3*L/7.;}}
 vT=exp(-tau*.55);vC=aC.x;vL=min(1.,px/.4)*min(1.,2.2/(1.+l*.05));vO=vec2(k.x,k.y);vD=b.w;gl_Position=vec4(s/uRis*2.,0.,1.);}`;
export const BOMBE_F = COMUNE + `in float vC,vL,vT,vD;in vec2 vO;out vec4 o;uniform sampler2D uScena;uniform vec2 uRis;
void main(){float z=textureLod(uScena,gl_FragCoord.xy/uRis,0.).a;if(z<vD*.985)discard;float r=abs(vO.x);o=vec4(brace(vC*.82)*smoothstep(1.,.25,r)*mix(.2,1.,vL)*vT*uFuoco*1.15,0.);}`;
export const TENUE_F = `out vec4 o;uniform float uTogli;void main(){o=vec4(0.,0.,0.,uTogli);}`;

// Un frammento da vicino, per la ripresa «Bomba»: sfera deformata percorsa dal raggio.
export const MASSO_V = `uniform mat4 uVP;uniform vec4 uMasso;uniform vec3 uCam;out vec3 vP;void main(){vec3 f=normalize(uMasso.xyz-uCam),r=normalize(cross(f,vec3(0.,1.,0.))),u=cross(r,f);vec2 k=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1)*1.7*uMasso.w;vP=uMasso.xyz+r*k.x+u*k.y;gl_Position=uVP*vec4(vP,1.);}`;
export const MASSO_F = COMUNE + `in vec3 vP;out vec4 o;uniform vec4 uMasso;uniform vec3 uGiroM;uniform float uCaldo;
mat3 rot(vec3 a){vec3 s=sin(a),c=cos(a);return mat3(c.y*c.z,c.y*s.z,-s.y,s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y,c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y);}
float f(vec3 p){vec3 q=p*vec3(1.,1.22,.88);return length(q)-1.-(textureLod(uRum,p*.11,0.).b-.5)*.9-(textureLod(uRum,p*.33,0.).r-.5)*.28-(textureLod(uRum,p*1.1,0.).g-.5)*.07;}
void main(){mat3 R=rot(uGiroM);vec3 d=normalize(vP-uCam),e=R*((uCam-uMasso.xyz)/uMasso.w),v=R*d;float t=max(0.,length(e)-2.),k=1.;for(int i=0;i<44;i++){k=f(e+v*t);if(k<.004)break;t+=k*.62;if(t>length(e)+2.)discard;}if(k>.03)discard;
 vec3 p=e+v*t;vec2 h=vec2(.02,0.);vec3 n=normalize(vec3(f(p+h.xyy)-f(p-h.xyy),f(p+h.yxy)-f(p-h.yxy),f(p+h.yyx)-f(p-h.yyx)));vec3 N=transpose(R)*n;
 float c=textureLod(uRum,p*.27+.2,0.).r*.6+textureLod(uRum,p*.9,0.).r*.4;float ca=uCaldo*1.05-smoothstep(.34,.7,c)*.8;
 vec3 col=vec3(.06,.052,.05)*(uLuce*max(dot(N,uSole),0.)+uAmb)+brace(ca)*smoothstep(.02,.5,ca)*uFuoco*1.7;col+=vec3(.06)*brace(.6)*uLume.w*.4*max(0.,-N.y);
 o=vec4(col,t*uMasso.w);}`;

// Case vere solo dove il satellite vede costruito; alberi dove vede verde. Un'istanza per cella attorno alla camera.
export const CASE_V = RILIEVO + `uniform mat4 uVP;uniform vec4 uGriglia;uniform sampler2D uCitta,uC1;out vec3 vP,vN,vC;out vec2 vF;out float vH;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){int n=int(uGriglia.w);vec2 c=uGriglia.xy+vec2(gl_InstanceID%n-n/2,gl_InstanceID/n-n/2);vec2 q=(c+.5+(vec2(h1(c),h1(c+5.))-.5)*.45)*uGriglia.z;gl_Position=vec4(2.,2.,2.,1.);
 vec2 u=q/40960.+.5;float cit=textureLod(uCitta,u,0.).r,x=h1(c+9.);if(cit<.16+x*.5||textureLod(uCitta,u,3.).r<.2+.16*h1(c+3.)||max(abs(q.x),abs(q.y))>19500.)return;vec4 l=colata(q);if(l.r>.3||l.a>1.)return;
 float a=(textureLod(uCitta,u*.13,0.).r+h1(floor(c/9.))*1.4),ca=cos(a),sa=sin(a);vec3 d=vec3(6.+7.*h1(c+1.),4.5+11.*pow(h1(c+2.),2.)*(.7+cit*.7),5.+6.*h1(c+3.));d*=smoothstep(1.,.75,length(vec2(gl_InstanceID%n-n/2,gl_InstanceID/n-n/2))/float(n/2));if(d.y<1.)return;float s=suolo(q);if(s<1.5)return;
 int f=gl_VertexID/6,i=gl_VertexID%6;vec2 k=vec2((i==1||i==2||i==4)?1.:-1.,(i==2||i==4||i==5)?1.:-1.);if(i==3)k=vec2(-1.,-1.);if(i==0)k=vec2(-1.,-1.);
 vec3 p;if(f==0){p=vec3(k.x,1.,k.y);vN=vec3(0.,1.,0.);}else if(f==1){p=vec3(1.,k.y,k.x);vN=vec3(1.,0.,0.);}else if(f==2){p=vec3(-1.,k.y,k.x);vN=vec3(-1.,0.,0.);}else if(f==3){p=vec3(k.x,k.y,1.);vN=vec3(0.,0.,1.);}else{p=vec3(k.x,k.y,-1.);vN=vec3(0.,0.,-1.);}
 vF=vec2(f==0?-1.:(f<3?p.z*d.z:p.x*d.x),(p.y*.5+.5)*d.y);p.y=p.y>0.?d.y:-9.;p.xz*=d.xz;p.xz=mat2(ca,sa,-sa,ca)*p.xz;vN.xz=mat2(ca,sa,-sa,ca)*vN.xz;vH=x;
 vP=vec3(q.x+p.x,s+p.y,q.y+p.z);vec3 t=textureLod(uC1,u,0.).rgb*.36;vC=f==0?mix(t*1.35,vec3(.26,.14,.1),step(.55,h1(c+4.))*.75):mix(vec3(.27,.24,.2),mix(vec3(.33,.2,.12),vec3(.36,.33,.3),h1(c+6.)),.5);gl_Position=uVP*vec4(vP,1.);}`;
export const CASE_F = COMUNE + GLSL_NUBE + `in vec3 vP,vN,vC;in vec2 vF;in float vH;out vec4 o;uniform sampler2D uOmbra,uCenere;uniform vec3 uOmbraC;uniform float uCenK;
void main(){float D=length(vP-uCam);vec2 om=textureLod(uOmbra,(vP.xz-uOmbraC.xy)/uOmbraC.z+.5,0.).rg;vec3 c=vC;float luce=0.;
 if(vF.x>-.99||vN.y<.5){vec2 g=vec2(vF.x/3.1,vF.y/3.2);vec2 f=fract(g)-.5,i=floor(g);float w=step(abs(f.x),.2)*step(abs(f.y),.27),m=exp(-D/500.);c=mix(c*.93,mix(c*.93,vec3(.07,.08,.09),w),m*.9);luce=mix(.1,w,m)*step(.6,hash(i+vH*91.));}
 else{vec3 ug=griglia(vP);if(ug.x>0.&&ug.x<1.&&ug.z>0.&&ug.z<1.)c=mix(c,vec3(.1,.095,.09),1.-exp(-textureLod(uCenere,ug.xz,0.).r*uCenK*1.4));}
 vec3 k=c*(uLuce*max(dot(vN,uSole),0.)*om.r*om.g+uAmb*(.55+.45*vN.y)*(.5+.5*om.g));vec3 l=uLume.xyz-vP;float d=length(l);k+=c*brace(.68)*uLume.w*max(dot(vN,l/d),0.)*4.2e5/(d*d+3e4);k+=vec3(1.,.66,.32)*luce*uNotte*.3;o=vec4(aria(k,vP),D);}`;
export const ALBERI_V = RILIEVO + `uniform mat4 uVP;uniform vec4 uGriglia;uniform vec3 uCam;uniform sampler2D uC0,uC1;out vec3 vP,vN,vC;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){int n=int(uGriglia.w);vec2 c=uGriglia.xy+vec2(gl_InstanceID%n-n/2,gl_InstanceID/n-n/2);vec2 q=(c+.5+(vec2(h1(c),h1(c+5.))-.5)*.9)*uGriglia.z;gl_Position=vec4(2.,2.,2.,1.);
 float m=max(abs(q.x),abs(q.y));if(m>20000.)return;vec3 t=m<7900.?textureLod(uC0,q/16384.+.5,0.).rgb:textureLod(uC1,q/40960.+.5,0.).rgb;t*=.36;float v=smoothstep(.0,.045,t.g-max(t.r,t.b)*1.02);if(v<.3+.6*h1(c+9.))return;vec4 l=colata(q);if(l.r>.25||l.a>1.)return;
 float far=length(q-uCam.xz)/(uGriglia.z*uGriglia.w*.5),s=(3.2+4.2*h1(c+2.))*smoothstep(1.,.72,far);if(s<.4)return;
 int f=gl_VertexID/3,i=gl_VertexID%3;vec3 S=vec3((f&1)==0?1.:-1.,(f&2)==0?1.:-1.,(f&4)==0?1.:-1.);vec3 p=i==0?vec3(S.x,0.,0.):i==1?vec3(0.,S.y,0.):vec3(0.,0.,S.z);
 float a=h1(c+3.)*6.28;p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;vN=normalize(p+vec3(0.,.35,0.));vC=t*(.62+.5*h1(c+4.))*(.75+.35*p.y);vP=vec3(q.x,suolo(q)+s*.55,q.y)+p*s*vec3(.72,1.,.72);gl_Position=uVP*vec4(vP,1.);}`;
export const ALBERI_F = COMUNE + `in vec3 vP,vN,vC;out vec4 o;uniform sampler2D uOmbra;uniform vec3 uOmbraC;void main(){vec3 N=normalize(vN+(textureLod(uRum,vP*.35,0.).rgb-.5)*1.6);float D=length(vP-uCam);vec2 om=textureLod(uOmbra,(vP.xz-uOmbraC.xy)/uOmbraC.z+.5,0.).rg;
 vec3 c=vC*(1.+(textureLod(uRum,vP*.6,0.).g-.5)*1.3),l=uLume.xyz-vP;float d=length(l);o=vec4(aria(c*(uLuce*(max(dot(N,uSole),0.)*.85+.1)*om.r*om.g+uAmb*(.7+.3*N.y)+brace(.68)*uLume.w*max(dot(N,l/d),0.)*4.2e5/(d*d+3e4)),vP),D);}`;

export const SAETTA_V = `layout(location=0) in vec4 aA;layout(location=1) in vec4 aB;uniform mat4 uVP;uniform vec2 uRis;out float vX,vI;void main(){vec4 a=uVP*vec4(aA.xyz,1.),b=uVP*vec4(aB.xyz,1.);vec2 k=vec2((gl_VertexID&1)*2-1,gl_VertexID>>1);if(a.w<1.||b.w<1.){gl_Position=vec4(2.);return;}
 vec2 p=a.xy/a.w*uRis*.5,q=b.xy/b.w*uRis*.5,d=normalize(q-p+1e-4);float r=max(1.1,aA.w*uRis.y/b.w)*2.2;vec2 s=mix(p,q,k.y)+vec2(-d.y,d.x)*k.x*r;vX=k.x;vI=aB.w;gl_Position=vec4(s/uRis*2.,0.,1.);}`;
export const SAETTA_F = `in float vX,vI;out vec4 o;uniform float uForza;void main(){float r=abs(vX);o=vec4((vec3(.75,.82,1.)*smoothstep(.5,.0,r)*3.+vec3(.4,.45,1.)*pow(1.-r,3.))*vI*uForza,0.);}`;
