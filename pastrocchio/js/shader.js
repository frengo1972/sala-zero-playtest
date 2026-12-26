// Disegno: piano, ciotola di vetro, slime da un volume, perline e bolle. Lunghezze in metri, luce lineare.
import { CIOTOLA, LATO, ALTO, CY, PIANO, PALA, MURO } from './materia.js';
import { MAX_FILI } from './fili.js';
const f = x => { const s = String(x); return /[.e]/.test(s) ? s : s + '.'; };

const norma = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const CHIAVE = norma([-0.42, 0.86, -0.52]);
// Pannelli diffusori: colore e forza, direzione, asse, mezze misure, morbidezza minima.
const PANNELLI = [
  [[6.5, 6.27, 5.92], CHIAVE, norma([0.8, 0, -0.6]), [0.40, 0.17], 0.03],
  [[5, 4.85, 4.65], norma([0.34, 0.80, -0.72]), norma([0.9, 0, 0.42]), [0.055, 0.30], 0.02],
  [[2.13, 2.37, 2.6], norma([0.86, 0.5, -0.35]), [0, 1, 0], [0.75, 0.17], 0.05],
  [[1.1, 1.02, 0.95], norma([-0.15, 0.55, 0.95]), [1, 0, 0], [0.6, 0.16], 0.08]
].map(([c, n, u, m, s]) => ({ c, n, u, v: [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], m, s }));
export const LATO_STUDIO = 384, STRATI_STUDIO = 4;
// Mappa ottaedrica con lo zenit al centro. Ogni strato è più sfocato del precedente di un fattore e, a partire da 0,015.
export function mappaStudio() {
  const N = LATO_STUDIO, o = new Float32Array(N * N * STRATI_STUDIO * 3), bordo = (x, s) => { x = Math.min(1, Math.max(0, (x + s) / (2 * s))); return 1 - x * x * (3 - 2 * x); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let x = (i + 0.5) / N * 2 - 1, z = (j + 0.5) / N * 2 - 1; const y = 1 - Math.abs(x) - Math.abs(z);
    if (y < 0) [x, z] = [(1 - Math.abs(z)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (z >= 0 ? 1 : -1)];
    const d = norma([x, y, z]), k = Math.min(1, Math.max(0, d[1] * 0.8 + 0.25)), base = [0.17 + 0.25 * k, 0.165 + 0.265 * k, 0.17 + 0.29 * k];
    const visti = PANNELLI.map(p => { const c = punto(d, p.n); return c > 0 && [p, Math.abs(punto(d, p.u) / c) - p.m[0], Math.abs(punto(d, p.v) / c) - p.m[1]]; }).filter(Boolean);
    for (let l = 0; l < STRATI_STUDIO; l++) {
      const s = 0.015 * Math.exp(l), q = ((l * N + j) * N + i) * 3; for (let a = 0; a < 3; a++) o[q + a] = base[a];
      for (const [p, a, b] of visti) { const w = bordo(a, s + p.s) * bordo(b, s + p.s); if (w) for (let e = 0; e < 3; e++) o[q + e] += p.c[e] * w; }
    }
  }
  return o;
}
const LUCI = `
const float RI=${f(CIOTOLA.R)},SP=${f(CIOTOLA.spessore)},RE=RI+SP,CYY=${f(CY)},ORLO=${f(CIOTOLA.orlo)};
const vec3 CC=vec3(0.,CYY,0.);const float PY=${f(PIANO.y)},PR=${f(PIANO.r + 0.003)};
const vec3 CHIAVE=vec3(${CHIAVE.map(f)});
float sat(float x){return clamp(x,0.,1.);}
float casuale(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rumore(vec2 p){vec2 i=floor(p),g=fract(p);g=g*g*(3.-2.*g);return mix(mix(casuale(i),casuale(i+vec2(1.,0.)),g.x),mix(casuale(i+vec2(0.,1.)),casuale(i+vec2(1.,1.)),g.x),g.y);}
float grana(vec3 p){float i=floor(p.z),g=p.z-i;g=g*g*(3.-2.*g);return mix(rumore(p.xy+i*17.31),rumore(p.xy+(i+1.)*17.31),g);}
uniform sampler3D uStudio;
// Luci dello studio lette da una mappa ottaedrica pronta: scriverle qui per esteso costava 18 s di compilazione su Windows.
vec3 studio(vec3 d,float s){d/=abs(d.x)+abs(d.y)+abs(d.z);vec2 q=d.y>=0.?d.xz:(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.);return textureLod(uStudio,vec3(q*.5+.5,(log(max(s,.015)/.015)+.5)/4.),0.).rgb;}
`;

export const SFERE_V = `layout(location=0) in vec4 aCorpo;layout(location=1) in vec4 aTinta;uniform mat4 uVP;uniform vec3 uDx,uSu,uOcchio;out vec2 vQ;flat out vec4 vC,vT;
void main(){vQ=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vC=aCorpo;vT=aTinta;float r=aCorpo.w*1.04;vec3 p=aCorpo.xyz+(uDx*vQ.x+uSu*vQ.y)*r;vQ*=1.04;gl_Position=aCorpo.w>0.?uVP*vec4(p,1.):vec4(2.,2.,2.,1.);}`;
// Brillantini e pagliuzze: lamine piatte orientate a caso, che girano mentre la materia scorre. w = identità*8 + tipo.
export const LAMINE_V = `layout(location=0) in vec4 aL;uniform mat4 uVP;uniform vec3 uOcchio;uniform float uMin;out vec2 vQ;out vec3 vP;flat out vec3 vN,vT,vSeme;flat out float vTipo;
vec3 caso3(float n){return fract(sin(vec3(n,n+17.3,n+41.7)*vec3(12.9898,78.233,37.719))*43758.5453);}
void main(){float id=floor(aL.w/8.),tipo=aL.w-id*8.;vec3 h=caso3(mod(id,4096.)*.731+1.)*2.-1.;vec3 p=aL.xyz;
 vec3 n=normalize(h+vec3(0.,.35,0.)+.7*sin(p.zxy*420.+h*9.));vec3 u=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));vec3 v=cross(n,u);float g=h.x*3.14;vec3 a=u*cos(g)+v*sin(g),b=cross(n,a);
 vec2 m=tipo>3.5?vec2(.0016+.0017*abs(h.y),.00024):vec2(.00036+.00026*abs(h.z));if(tipo>4.5)m=tipo<5.5?vec2(.0019):vec2(.0022+.0024*abs(h.y),.0018+.0016*abs(h.z));m=max(m,vec2(uMin*distance(p,uOcchio)));vQ=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
 vP=p+a*vQ.x*m.x+b*vQ.y*m.y;vN=n;vTipo=tipo;vec3 d=normalize(p-uOcchio);
 vec3 arco=.55+.45*cos(6.283*(dot(n,d)*1.4+h.y*.5+vec3(0.,.33,.67)));vSeme=h;vT=tipo>4.5&&tipo<5.5?mix(arco,vec3(1.,.75,.35),step(.3,h.x)):tipo<1.5?vec3(.9,.92,.95):tipo<2.5?vec3(1.,.70,.24):tipo<3.5?arco:vec3(1.,.66,.18);gl_Position=uVP*vec4(vP,1.);}`;
export const LAMINE_F = `in vec2 vQ;in vec3 vP;flat in vec3 vN,vT,vSeme;flat in float vTipo;uniform vec3 uOcchio;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){vec3 n=vN;float A=atan(vQ.y,vQ.x),R=length(vQ);if(vTipo>4.5&&vTipo<5.5){float g=abs(fract(A/1.2566)-.5)*2.;if(R>mix(.42,1.,g*g*.55+g*.45))discard;}else if(vTipo>5.5){if(R>.62+.2*sin(A*3.+vSeme.x*9.)+.14*sin(A*7.+vSeme.y*9.))discard;n=normalize(n+.38*sin(vQ.yxy*vec3(5.,7.,6.)+vSeme*6.));}else if(vTipo<3.5){vec2 q=abs(vQ);if(max(q.x*.866+q.y*.5,q.y)>.87)discard;}vec3 d=vP-uOcchio;o0=vec4(dot(n,d)>0.?-n:n,length(d));o1=vec4(vT,.2);}`;
// Perline e bolle: normale, distanza e tinta. Il colore si calcola dopo, quando si sa quanto slime c'è davanti.
// Alfa vicino a .47: tubetto, un cilindro con l'asse che gira mentre si sposta.
export const SFERE_F = `in vec2 vQ;flat in vec4 vC,vT;uniform vec3 uDx,uSu,uAv,uOcchio;uniform mat4 uVP;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
 if(vT.a>.44&&vT.a<.50){vec3 h=fract(vT.rgb*vec3(37.,53.,71.)+vC.w*900.)*6.283;vec3 k=normalize(sin(vC.xyz*160.+h)+vec3(.2,.1,.15));
  vec3 a=uOcchio-vC.xyz,d=normalize(vC.xyz+(uDx*vQ.x+uSu*vQ.y)*vC.w-uOcchio);float R=vC.w*.52,H=vC.w*.80;a+=d*-dot(a,d);float o=distance(uOcchio,vC.xyz+a);
  float dk=dot(d,k),ak=dot(a,k);vec3 u=d-k*dk,w=a-k*ak;float A=max(dot(u,u),1e-6),B=dot(u,w),C=dot(w,w)-R*R,D=B*B-A*C;if(D<0.)discard;D=sqrt(D);
  float t=(-B-D)/A,y=ak+dk*t;vec3 n=(w+u*t)/R;if(abs(y)>H){t=(sign(y)*H-ak)/dk;vec3 e=w+u*t;if(dot(e,e)>R*R||t>(-B+D)/A||t<(-B-D)/A)discard;n=k*sign(y);if(dot(e,e)<R*R*.30)n=normalize(-e+k*sign(y)*R*.25);}
  vec3 p=vC.xyz+a+d*t;vec4 c=uVP*vec4(p,1.);gl_FragDepth=c.z/c.w*.5+.5;o0=vec4(n,distance(p,uOcchio));o1=vT;return;}
 float q=dot(vQ,vQ);if(q>1.)discard;float z=sqrt(1.-q);vec3 n=uDx*vQ.x+uSu*vQ.y-uAv*z;vec3 p=vC.xyz+n*vC.w;vec4 c=uVP*vec4(p,1.);gl_FragDepth=c.z/c.w*.5+.5;o0=vec4(n,distance(p,uOcchio));o1=vT;}`;

const MASSA = LUCI + `
in vec2 vUv;out vec4 o;
uniform vec3 uOcchio,uDx,uSu,uAv;uniform vec2 uCampo,uPx;uniform float uScavo;uniform float uTempo,uIso,uPassi,uCima,uPieno;uniform vec3 uCella;
uniform sampler3D uDens,uCol;uniform sampler2D uSf0,uSf1;
uniform vec4 uFA[${MAX_FILI}],uFB[${MAX_FILI}];uniform int uNF,uUno;uniform vec4 uFC[${MAX_FILI}];uniform bool uMuro;uniform float uDensa;uniform vec3 uSmalto;uniform vec4 uGoccia,uGocciaT;uniform float uFm;uniform bool uPiatto;uniform vec4 uPala;uniform float uPalaOn;uniform sampler3D uPasta,uNato;uniform vec3 uRic;
const vec3 BMIN=vec3(-${f(LATO / 2)},0.,-${f(LATO / 2)}),BDIM=vec3(${f(LATO)},${f(ALTO)},${f(LATO)});

float gFilo;vec4 gFc=vec4(0.);
// Campo dei fili: distanza dal filo più vicino, con le estremità che si allargano nella massa.
float fili(vec3 p){float m=1.;for(int i=0;i<uNF;i++){vec3 a=uFA[i].xyz,b=uFB[i].xyz,e=b-a;float s=sat(dot(p-a,e)/dot(e,e));float l=length(e),t=uFB[i].w;
  float w=abs(2.*s-1.);float r=uFA[i].w*(1.+.35*sin(s*l*300.+float(i)*2.)*.12);
  if(t>0.){float k=s>.5?(s-.5)*2.:1.-s*2.;if(k<t){s=s>.5?.5+t*.5:.5-t*.5;w=t;}r*=1.+1.6*t*(1.-w);} // spezzato: le due metà si ritirano
  r+=min(.0065,uFA[i].w*1.6+.0016)*pow(w,7.);
  r=max(r,uFm);vec3 c=a+e*s;m=min(m,length(p-c)-r);}
 return m;}
// Colore del filo più vicino: ogni filo porta quello della massa da cui è nato.
void tingi(vec3 p){float m=1.;for(int i=0;i<uNF;i++){vec3 a=uFA[i].xyz,e=uFB[i].xyz-a;float k=length(p-a-e*sat(dot(p-a,e)/dot(e,e)))-uFA[i].w;if(k<m){m=k;gFc=uFC[i];gFc.a=max(gFc.a,.34);}}}
float grezza(vec3 p){vec3 q=(p-BMIN)/BDIM;if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 0.;return textureLod(uDens,q,0.).r;}
// Interpolazione cubica: toglie dai riflessi le facce della maglia.
float cubica(vec3 p){vec3 g=(p-BMIN)/uCella-.5,i=floor(g),x=g-i;vec3 w0=(1.-x)*(1.-x)*(1.-x)/6.,w1=(4.-6.*x*x+3.*x*x*x)/6.,w3=x*x*x/6.,w2=1.-w0-w1-w3;vec3 s0=w0+w1,s1=w2+w3;vec3 k=uCella/BDIM;vec3 a=(i-.5+w1/s0)*k,b=(i+1.5+w3/s1)*k;a+=0.*k;
 #define T(X,Y,Z) textureLod(uDens,vec3(X,Y,Z),0.).r
 return mix(mix(mix(T(b.x,b.y,b.z),T(a.x,b.y,b.z),s0.x),mix(T(b.x,a.y,b.z),T(a.x,a.y,b.z),s0.x),s0.y),mix(mix(T(b.x,b.y,a.z),T(a.x,b.y,a.z),s0.x),mix(T(b.x,a.y,a.z),T(a.x,a.y,a.z),s0.x),s0.y),s0.z);}
float conFili(float d,vec3 p){if(uNF>0){float k=fili(p);gFilo=k;d+=uIso*exp2(-clamp(k/.0011,-1.,8.))*.98;}return d;}
vec3 lungoVetro(vec3 p){if(uPiatto)return p;vec3 q=p-CC;float l=length(q),m=RI-.0045;return p.y<ORLO&&l>m&&l<RI+.002?CC+q*(m/l):p;}
float campo(vec3 p){return conFili(cubica(lungoVetro(p)),p);}
float rapido(vec3 p){return conFili(grezza(lungoVetro(p)),p);}
// uUno vale sempre 1: con un limite non costante il compilatore di Windows non prova a srotolare i cicli.
vec3 normale(vec3 p,float e){vec3 n=vec3(1e-9);for(int i=0;i<4*uUno;i++){vec3 k=vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))*2.-1.;n+=k*campo(p+k*e*.75);}return -normalize(n);}
// Pigmenti mescolati a lungo darebbero grigio: si toglie parte della quota comune e si tiene la stessa forza.
vec4 vivo(vec4 c){float a=max(c.r,max(c.g,c.b)),b=min(c.r,min(c.g,c.b));if(a<.02)return c;float s=b*.72*smoothstep(.14,.32,a);return vec4((c.rgb-s)*a/(a-s),c.a);}
vec4 pigmento(vec3 p){vec4 c=textureLod(uCol,(p-BMIN)/BDIM,0.);if(uNF>0)c=mix(gFc,c,smoothstep(.10,.45,grezza(p)));return vivo(c);}

// Che cosa c'è in quel punto: argilla, neve, metallo, cangiante. E il posto di nascita, a cui è attaccata la grana.
vec4 pasta(vec3 p){return textureLod(uPasta,(p-BMIN)/BDIM,0.);}
vec3 nato(vec3 p){vec4 c=textureLod(uNato,(p-BMIN)/BDIM,0.);return c.w>.02?c.xyz/c.w*${f(LATO)}:p;}

vec2 sfera(vec3 a,vec3 d,vec3 c,float r){vec3 q=a-c;float b=dot(q,d),h=b*b-dot(q,q)+r*r;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
// Ombra morbida della ciotola e della massa sul piano, senza raggi: basta un disco spostato dalla luce.
float ombra(vec3 p){vec2 q=p.xz+CHIAVE.xz/CHIAVE.y*.03;float r=length(q);float c=length(p.xz);
 return mix(.70,1.,smoothstep(.05,.14,r))*mix(.80,1.,smoothstep(.028,.07,c));}
// Muro di piastrelle smaltate: fughe opache, spigoli tondi, ogni piastrella un poco diversa.
vec3 muro(vec3 a,vec3 d){
 vec3 p=a+d*((PY-a.y)/d.y);vec2 u=p.xz/.0480+vec2(.5,.13),q=floor(u),g=abs(fract(u)-.5);float m=max(g.x,g.y),fuga=smoothstep(.476,.484,m),orlo=smoothstep(.445,.478,m)*(1.-fuga);
 vec3 n=normalize(vec3(0.,1.,0.)+vec3(rumore(u*2.3+q*7.)-.5,0.,rumore(u*2.3+q*7.+40.)-.5)*.035+vec3(step(g.y,g.x)*sign(fract(u.x)-.5),0.,step(g.x,g.y)*sign(fract(u.y)-.5))*orlo*.45);
 vec3 b=mix(uSmalto*(.94+.12*casuale(q))*(.97+.05*rumore(u*3.)),(uSmalto*.3+.17)*(.85+.3*rumore(p.xz*1500.)),fuga);
 float s=0.,s2=0.;for(int i=1;i<=5*uUno;i++){s+=min(1.,grezza(p+CHIAVE*.0055*float(i)));s2+=min(1.,grezza(p+vec3(0.,.004,0.)+CHIAVE*.014*float(i)));}
 vec4 k=pigmento(p+vec3(0.,.003,0.));float v=sat(dot(n,CHIAVE)*.8+.3);
 b*=(.50+.62*exp(-dot(p.xz-vec2(-.05,-.06),p.xz-vec2(-.05,-.06))*11.))*v*v*1.15*mix(vec3(1.),exp(-k.rgb*.8)*(1.-.4*k.a)*.74,sat(s*.45))*(1.-.28*sat(s2*.5));
 b*=1.-.45*smoothstep(${f(MURO.mensola - 0.02)},${f(MURO.mensola + 0.004)},p.z)*step(p.z,${f(MURO.mensola + 0.02)}); // ombra raccolta sopra la mensola
 return b+studio(reflect(d,n),mix(.05,.4,fuga))*(.035+.2*pow(1.-sat(-d.y),5.))*(1.-fuga)*sat(1.-s);}
vec3 piano(vec3 a,vec3 d){
 if(uMuro&&d.y<-1e-3)return muro(a,d);
 if(d.y>-1e-3)return studio(d,.3)*.5;
 if(uPiatto){ // lastra di marmo chiaro: lo slime ci fa ombra e la tinge appena
  vec3 p=a+d*((PY-a.y)/d.y);float g=length(p.xz);
  if(g<PR){vec2 u=p.xz;float w=rumore(u*26.+3.*rumore(u*17.)),v=rumore(u*60.+w*4.);float vena=pow(1.-abs(2.*w-1.),14.)*.5+pow(1.-abs(2.*v-1.),20.)*.2;
   vec3 b=mix(vec3(.66,.655,.64),vec3(.36,.38,.40),vena)*(.94+.06*rumore(u*900.));float s=0.;for(int i=1;i<=4*uUno;i++)s+=min(1.,grezza(p+CHIAVE*.0055*float(i)));vec4 k=pigmento(p+vec3(0.,.003,0.));
   b*=(.40+.80*exp(-dot(u-vec2(-.03,-.03),u-vec2(-.03,-.03))*14.))*mix(vec3(1.),exp(-k.rgb*.9)*(1.-.5*k.a)*.86,sat(s*.45));
   float F=.03+.2*pow(1.+d.y,5.);return b+studio(reflect(d,vec3(0.,1.,0.)),.11)*F*sat(1.-s);}
  vec3 q=a+d*((PY-.007-a.y)/d.y);if(length(q.xz)<PR){float k=sat(dot(normalize(q.xz),normalize(CHIAVE.xz))*.5+.5);return vec3(.40,.40,.39)*(.35+.6*k);}
 }
 float t=-a.y/d.y;vec3 p=a+d*t;vec2 u=p.xz;
 float v=rumore(u*38.)*.5+rumore(u*91.)*.3+rumore(u*310.)*.2;
 vec3 b=mix(vec3(.235,.335,.40),vec3(.275,.38,.445),v);b*=1.-.035*rumore(u*vec2(1500.,1400.));
 float l=.34+.92*exp(-dot(u-vec2(-.05,-.05),u-vec2(-.05,-.05))*9.);
 vec3 c=b*l*vec3(1.,.985,.96)*ombra(p);
 // La luce attraversa il vetro e si raccoglie in un arco dall'altro lato.
 vec2 q=u+CHIAVE.xz/CHIAVE.y*.052;float g=length(q);c+=vec3(1.,.95,.88)*.10*exp(-pow((g-.083)*105.,2.))*sat(dot(normalize(q),-normalize(CHIAVE.xz)));
 float F=.02+.1*pow(1.+d.y,5.);return c+studio(reflect(d,vec3(0.,1.,0.)),.35)*F;}
// Vetro: riflesso di Fresnel, un velo verde che cresce con il tragitto, e il bordo che piega la luce.
vec3 vetro(vec3 dietro,vec3 d,vec3 n,float tragitto){float c=abs(dot(d,n));float F=.04+.96*pow(1.-c,5.);vec3 r=studio(reflect(d,n),.02);return mix(dietro*exp(-vec3(26.,9.,15.)*tragitto),r,min(F,.92));}
// Materiale scritto nell'alfa: 1 plastica, .8 polistirolo, .6 perla, .4 vetro, .2 lamina di metallo, 0 bolla.
vec3 perlina(vec3 n,vec3 d,vec4 t){
 float m=t.a;bool lam=m<.3,vet=m<.5&&!lam,per=m>.5&&m<.7,pol=m>.7&&m<.9;
 if(pol)n=normalize(n+.22*(vec3(rumore(n.xy*7.+t.rg*9.),rumore(n.yz*7.),rumore(n.zx*7.))-.5));
 float l=sat(dot(n,CHIAVE)*.6+.4),z=sat(n.y*.5+.5),cs=sat(dot(-d,n));vec3 dif=t.rgb*(l*l*1.15*vec3(1.,.97,.92)+z*.36);
 float F=.045+.75*pow(1.-cs,5.),ruv=.06;vec3 sp=vec3(1.),c=dif+t.rgb*t.rgb*.16*sat(1.-cs);
 if(lam){c=t.rgb*.16;F=1.;ruv=.10;sp=t.rgb*1.25;}
 if(pol){c=dif*.96+t.rgb*.10;F=.02;ruv=.3;}
 if(per){c=dif*.62;F=.20+.6*pow(1.-cs,3.);ruv=.09;sp=mix(vec3(1.),.6+.4*cos(6.283*(cs*.9+vec3(.0,.33,.6))),.35);}
 if(vet){float b=sat(-dot(n,CHIAVE)*.8+.35);c=t.rgb*(.16+.95*b*b+.25*z)+.05;F=.05+.9*pow(1.-cs,4.);ruv=.02;}
 return c+studio(reflect(d,n),ruv)*sp*F;}
// Quanta luce arriva dalla lampada attraverso lo slime sopra il punto.
vec3 luceDentro(vec3 p,vec4 c){float s=0.;for(int i=1;i<=5*uUno;i++)s+=min(1.,grezza(p+CHIAVE*.0042*float(i))*1.4);return exp(-(vec3(.10)+c.rgb*.55+c.a*.24)*s);}
vec3 assorbe(vec4 c){return c.rgb*uDensa+vec3(2.2,1.2,1.6);} // sul muro lo strato è di pochi millimetri: pigmento più forte

// Spatola di silicone: una lastra con il bordo tondo e un manico corto.
vec3 conSpatola(vec3 c,vec3 a,vec3 d,inout float vicino){if(uPalaOn>0.){float ca=cos(uPala.w),sa=sin(uPala.w);vec3 q=a-uPala.xyz-vec3(0.,.012,0.);vec3 k=vec3(ca*q.x+sa*q.z,q.y,-sa*q.x+ca*q.z),e=vec3(ca*d.x+sa*d.z,d.y,-sa*d.x+ca*d.z);vec3 m=vec3(${f(PALA.mezza + PALA.r)},.018,${f(PALA.r * 0.55)});vec3 n1=(-sign(e)*m-k)/e,n2=(sign(e)*m-k)/e;float A=max(max(n1.x,n1.y),n1.z),B=min(min(n2.x,n2.y),n2.z);
  if(A<B&&A>0.&&A<vicino){vec3 h=k+e*A;vec3 f0=step(n1.yzx,n1.xyz)*step(n1.zxy,n1.xyz)*-sign(e);vec3 n=normalize(f0+pow(abs(h/m),vec3(8.))*sign(h)*.55);n=vec3(ca*n.x-sa*n.z,n.y,sa*n.x+ca*n.z);float l=sat(dot(n,CHIAVE)*.6+.4),F=.04+.5*pow(1.-sat(dot(-d,n)),5.);vec3 z=vec3(.86,.30,.40)*(l*l*1.0+.28);z=z+studio(reflect(d,n),.14)*F;c=mix(c,z,uPalaOn);vicino=A;}}return c;}
`;
export const SCENA_F = MASSA + `
// Quello che si vede dietro allo slime partendo da p in direzione d: parete interna, vetro, piano.
vec3 oltre(vec3 p,vec3 d,bool fuori){
 vec2 h=sfera(p,d,CC,RI);vec3 w=p+d*max(h.y,0.);
 // Un solo calcolo del piano, dentro o fuori dalla ciotola. Sotto il fondo c'è poca aria: il piano si vede quasi a contatto.
 bool v=!fuori&&!uPiatto&&w.y<ORLO;vec3 n=(CC-w)/RI;if(v)p=w+d*SP;vec3 c=piano(p,d);
 return v?vetro(c,d,n,SP/max(.2,abs(dot(d,n)))):c;}

void main(){
 vec2 s=(vUv*2.-1.)*uCampo;vec3 d=normalize(uAv+uDx*s.x+uSu*s.y),a=uOcchio;
 vec4 s0=texture(uSf0,vUv),s1=texture(uSf1,vUv);float tS=s0.w>0.?s0.w:1e9;
 // Pareti della ciotola lungo il raggio.
 vec2 he=sfera(a,d,CC,RE),hi=sfera(a,d,CC,RI);vec3 pe=a+d*he.x,pi=a+d*hi.x;
 bool fronte=!uPiatto&&he.x<1e8&&pe.y<ORLO;bool frontei=!uPiatto&&hi.x<1e8&&pi.y<ORLO;
 // Slime.
 float t0=max(0.,(uCima-a.y)/d.y),t1=uPiatto?(PY-a.y)/d.y+.0006:-a.y/d.y*.995;if(frontei)t0=max(t0,hi.x-.0005);if(!uPiatto&&hi.y>0.&&hi.y<1e8&&(a+d*hi.y).y<ORLO)t1=min(t1,hi.y+.001);
 vec2 bx=(vec2(-${f(LATO / 2)})*sign(d.xz)-a.xz)/d.xz,by=(vec2(${f(LATO / 2)})*sign(d.xz)-a.xz)/d.xz;t0=max(t0,max(bx.x,bx.y));t1=min(t1,min(by.x,by.y));
 float H=(t1-t0)/uPassi;H=clamp(H,.0011,.0024);float r0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float t=t0+H*r0,pr=0.,tp=t;bool preso=false,fine=false;
 if(t1>t0&&uPieno>0.)for(int i=0;i<150*uUno;i++){if(t>t1&&uMuro&&!fine){t=t1-.0002;fine=true;}if(t>t1||t>tS)break;vec3 p=a+d*t;float k=rapido(p);
  if(k>uIso){float x=tp,y=t;for(int j=0;j<5*uUno;j++){float m=(x+y)*.5;vec3 q=a+d*m;if(campo(q)>uIso)y=m;else x=m;}t=(x+y)*.5;preso=true;break;}
  tp=t;float h=H*(k<.02?1.5:1.);if(uNF>0)h=min(h,max(.00028,gFilo*.8));t+=h;}
 // Lo sfondo entra sempre in modo lineare: c + sfK * sfondo. Si calcola una volta sola, dopo i rami.
 vec3 c,sfP=a,sfD=d,sfK=vec3(0.);bool fuori=false,grano=false;vec3 gN;vec4 gT;float vicino=tS;
 bool sferaPrima=tS<1e8&&(!preso||tS<t);
 if(sferaPrima){vec3 p=a+d*tS;
  if(s1.w>.1){grano=true;gN=s0.xyz;gT=s1;c=vec3(0.);sfK=vec3(1.);}else{vec3 n=s0.xyz;float F=min(.9,.03+.97*pow(1.-sat(dot(-d,n)),4.));
   vec4 pg=pigmento(p+vec3(0.,-.007,0.));float vela=smoothstep(.03,.6,pg.a);float bordo=1.-sat(dot(-d,n)); // cupola: una pellicola di slime
   float o1=vela*(.62+.38*bordo);sfP=p;sfK=exp(-pg.rgb*.5)*(1.-o1)*(1.-F);c=exp(-pg.rgb*1.75)*(.42+.42*sat(dot(n,CHIAVE)))*vec3(1.,.985,.95)*o1*(1.-F)+studio(reflect(d,n),.03)*F;}
 }else if(preso){
  vec3 p=a+d*t;vicino=t;if(uNF>0)tingi(p);
  vec3 n=normale(p,max(.0016,uCella.x*1.05));
  // Contro il vetro la superficie è quella della ciotola, lucida e piatta.
  float dw=RI-length(p-CC);bool contro=frontei&&dw<.0035;if(contro)n=normalize(p-CC);
  if(uMuro)n=normalize(vec3(n.x,max(n.y,.45*(1.-smoothstep(0.,.004,p.y-PY))),n.z)); // dove lo slime finisce contro il muro il bordo è tondo, non a lama
  if(dot(n,d)>-.02)n=normalize(n-d*(dot(n,d)+.03));
  vec4 pg=pigmento(p-n*.0022);
  pg.a=max(pg.a,max(.62*uRic.y,.5*uRic.z));pg.rgb*=1.+.30*uRic.z; // amido e aria rendono opaco; il velluto schiarisce già, il colore compensa
  float bianco=smoothstep(.03,.6,pg.a);
  vec4 pa=pasta(p-n*.0025);float A=pa.x,Nv=pa.y; // da qui l'aspetto: ruvidezza, grana, velluto
  float ruv=.012+(.30*sat(A*1.5)*(1.-.55*pa.z)+.38*sat(Nv*1.9))*(1.-.4*pa.w),gr=min(.15,A*.22)+.92*Nv,vel=sat(max(A*(1.65-1.25*A),Nv*(3.-2.2*Nv)))*(1.-pa.z);ruv=ruv*(1.-.7*uRic.x)+.20*uRic.y+.14*uRic.z;vel=max(vel,.45*uRic.z+.25*uRic.y); // olio, amido di mais, aria
  if(gr>.01){vec3 g=nato(p-n*.0015)*680.;n=normalize(n+gr*1.5*(vec3(grana(g),grana(g.yzx*1.9+31.),grana(g.zxy*1.35+67.))-.5));}
  float cosv=sat(dot(-d,n));float F=contro?0.:.032+.035*uRic.x+.968*pow(1.-cosv,5.);
  // Dentro: raggio rifratto che assorbe, diffonde, incontra perline e bolle, ed esce verso il vetro.
  vec3 e=contro?d:refract(d,n,1./1.41);vec3 T=vec3(1.),L=vec3(0.);float ds=uMuro?.0010:.0021,x=ds*(.35+.6*r0);
  float corsa=uPiatto?(e.y<-.01?(PY-p.y)/e.y:.06):max(.0,sfera(p,e,CC,RI).y);bool urto=false;vec3 q=p;
  // Perline e bolle dentro: lo schermo dice dove sono, spostate dalla rifrazione.
  vec2 dev=vec2(dot(e-d,uDx),dot(e-d,uSu));vec4 b0=vec4(0.),b1=vec4(0.);float prof=1e9;
  float g0=s0.w-t;vec2 uv2=vUv+dev*clamp(g0,.004,.03)/(uCampo*2.*t);b0=texture(uSf0,uv2);b1=texture(uSf1,uv2);if(s1.w>.1&&s1.w<.3&&s0.w>t){b0=s0;b1=s1;}if(b0.w>t-.0006)prof=max(0.,(b0.w-t)*.96);else if(s0.w>t){b0=s0;b1=s1;prof=s0.w-t;}
  for(int i=0;i<34*uUno;i++){q=p+e*x;if(x>corsa||!uPiatto&&q.y<.0085)break;if(x>prof){urto=true;break;}
   float k=rapido(q);if(k<uIso*.8&&x>.003){break;}
   vec4 m=pigmento(q);vec3 ex=assorbe(m)*sat(k*1.3);float sc=(m.a*m.a*620.+m.a*60.+dot(m.rgb,vec3(1.))*26.)*sat(k*1.3);
   vec3 at=exp(-(ex+sc)*ds);vec3 lu=luceDentro(q,m)*vec3(1.,.97,.92)*1.15+vec3(.24,.25,.27);
   vec3 tinta=exp(-m.rgb*mix(1.5,2.1,m.a));L+=T*(1.-at)*(sc/(sc+ex+1.))*lu*tinta*1.35;T*=at;if(max(T.r,max(T.g,T.b))<.015)break;x+=ds;ds*=1.055;}
  vec3 fondo=vec3(0.);
  if(urto||max(T.r,max(T.g,T.b))>=.015){
   if(urto){vec3 nb=b0.xyz;if(b1.w>.1){grano=true;gN=nb;gT=b1;sfD=e;sfK=T*.92;}else{ // bolla: orlo scuro e un riflesso vivo, il centro lascia passare
      float cb=sat(dot(-e,nb));float ri=smoothstep(.62,.28,cb);float o1=ri*.75+.05;sfP=q;sfD=normalize(e+nb*.25);sfK=T*1.04*(1.-o1);fondo=studio(reflect(e,nb),.05)*.55*o1;}}
   else{sfP=q;sfD=contro?e:normalize(e+vec3(0.,-.12,0.));sfK=T;}}
  // Superficie bianca o molto colorata: la luce si sparge sotto la pelle.
  vec3 ld=luceDentro(p+n*.002,pg);float w=sat(dot(n,CHIAVE)*.62+.38);float occ=sat(.35+.65*(1.-smoothstep(.0,1.3,grezza(p+n*.006)+.5*grezza(p+n*.012+vec3(0.,.004,0.)))));
  vec3 tin=exp(-pg.rgb*1.75);vec3 pelle=tin*mix(vec3(1.),vec3(.93,.92,.9),.5)*(ld*w*w*.76*vec3(1.,.97,.92)+occ*mix(vec3(.27,.275,.29),vec3(.33,.345,.37),n.y*.5+.5));
  float velo=bianco*.93,zl=0.;if(urto&&b1.w>.1){float z=1.-smoothstep(b1.w<.3?.0016:.0006,b1.w<.3?.0070:.0048,prof);velo*=1.-z;if(b1.w<.3)zl=z;} // ciò che affiora si vede anche nel bianco
  c=mix(fondo*T+L,pelle,velo);sfK*=(1.-velo)*(1.-F);if(zl>0.){c*=1.-.92*zl;sfK=max(sfK,exp(-pg.rgb*prof*90.)*.95*zl);}
  float vis=occ;vec3 lu=studio(reflect(d,n),ruv);F*=1.-.85*vel;
  c+=tin*vel*.22*pow(1.-cosv,2.)*(1.-zl); // velluto: i bordi si schiariscono
  if(pa.z>.01){float h=cosv*1.3+dot(n,vec3(.55,.1,.35))+dot(p,vec3(6.,3.,5.));vec3 a1=.5+.5*cos(6.283*(h*vec3(1.,1.,.5)+vec3(.62,.12,.0)));vec3 mt=mix(tin*sqrt(tin),mix(tin*tin,vec3(.10+.55*a1.x*a1.x,.08+.72*a1.y,.42+.55*a1.z),.8),pa.w);
   vec3 lm=lu*1.15;lm=lm/(1.+.42*max(0.,lm.g-.4)); // lampade compresse: il metallo tiene la sua tinta anche nei riflessi
   c=mix(c,mt*(lm*(.72+.6*(1.-cosv))+.07*ld)*mix(.30,1.,vis),pa.z*velo*(1.-zl));F*=1.-.65*pa.z;}
  if(uScavo>0.){vec3 g1=normalize(cross(n,vec3(.31,.2,.93))),g2=cross(n,g1),o=p+n*.0016;float s=-4.*min(1.,grezza(o)),z=.0062; // solchi incisi: in fondo arriva meno luce
   s+=min(1.,grezza(o+g1*z))+min(1.,grezza(o-g1*z))+min(1.,grezza(o+g2*z))+min(1.,grezza(o-g2*z));float k=uScavo*smoothstep(.08,1.1,s);vis*=1.-.7*k;vec3 o3=mix(vec3(1.),vec3(.36,.33,.38),k);c*=o3;sfK*=o3;}
  c=c*(1.-F)+lu*F*mix(.45,1.,vis);
 }else{
  if(!uPiatto&&hi.y>0.&&hi.y<1e8&&(a+d*hi.y).y<ORLO&&(frontei||(a+d*((ORLO-a.y)/d.y)).y>0.&&length((a+d*((ORLO-a.y)/d.y)).xz)<sqrt(RI*RI-(ORLO-CYY)*(ORLO-CYY))))sfP=a+d*max(0.,min(hi.x,hi.y));else fuori=true;
  c=vec3(0.);sfK=vec3(1.);
 }
 if(grano)c+=sfK*perlina(gN,sfD,gT);else c+=sfK*oltre(sfP,sfD,fuori);
 // Goccia che cade dal contagocce.
 if(uGoccia.w>0.){vec2 g=sfera(a,d,uGoccia.xyz,uGoccia.w);if(g.x<1e8&&g.x<vicino){vec3 n=normalize(a+d*g.x-uGoccia.xyz);float F=.03+.97*pow(1.-sat(dot(-d,n)),4.);c=mix(c*uGocciaT.rgb,studio(reflect(d,n),.02),F);}}
 c=conSpatola(c,a,d,vicino);
 // Parete davanti e orlo arrotondato.
 if(fronte){vec3 n=(pe-CC)/RE;float cs=abs(dot(d,n));c=vetro(c,d,n,min(.02,SP/max(cs,.16)));if(frontei){vec3 m=(pi-CC)/RI;c=mix(c,studio(reflect(d,-m),.03),.035);}}
 if(!uPiatto){float rr=sqrt(RI*RI-(ORLO-CYY)*(ORLO-CYY))+SP*.5,ra=SP*.62;float tt=(ORLO-a.y)/d.y;tt-=.012;for(int i=0;i<14*uUno;i++){vec3 p=a+d*tt-vec3(0.,ORLO,0.);float D=length(vec2(length(p.xz)-rr,p.y))-ra;tt+=D;if(D<2e-5||D>.05)break;}
  vec3 p=a+d*tt-vec3(0.,ORLO,0.);float D=length(vec2(length(p.xz)-rr,p.y))-ra;float px=tt*uCampo.y*2.*uPx.y;
  if(D<px&&tt<vicino+.002){vec3 q=vec3(normalize(p.xz)*rr,0.).xzy;vec3 n=normalize(p-q);float cs=sat(dot(-d,n));float F=.05+.95*pow(1.-cs,4.);vec3 z=mix(c*vec3(.80,.87,.85)*(.72+.3*cs),studio(refract(d,n,.66),.12)*.32,.35);z=mix(z,studio(reflect(d,n),.02),min(1.,F));c=mix(z,c,sat(D/px));}}
 o=vec4(clamp(c,0.,8.),1.); // un pixel guasto non deve accendere tutto l'alone
}`;
// Controluce: lo slime sta su una lastra di vetro, davanti a uno sfondo qualsiasi (dipinto qui, o la telecamera).
// Lo sfondo passa rifratto e filtrato secondo lo spessore attraversato; dove lo slime è torbido arriva solo luce sparsa.
export const LUCE_F = MASSA + `
uniform sampler2D uSfondo,uDiffuso;uniform vec2 uCopri;uniform float uAmb,uRif,uPicco;uniform vec4 uLampi[3];uniform vec3 uLampiC[3];uniform bool uBordo;
vec2 verso(vec2 u){return (u-.5)*uCopri+.5;}
vec2 specchio(vec2 u){return 1.-abs(1.-mod(u,2.));}
vec3 dietro(vec2 u,float l){vec3 c=textureLod(uSfondo,specchio(verso(u)),l).rgb;float m=smoothstep(.6,1.,max(c.r,max(c.g,c.b)));return c*(1.+uPicco*m*m);}
vec3 sparsa(vec2 u){return textureLod(uDiffuso,specchio(verso(u)),0.).rgb;}
// Microbolle: una per celletta, attaccate al posto di nascita, così scorrono e si allungano con la materia. x orlo, y riflesso.
vec2 bollicine(vec3 g,vec3 e){vec2 o=vec2(0.);vec3 i=floor(g),x=g-i;i+=71.;float h=casuale(i.xy*1.37+i.z*17.7),k=casuale(i.yz*1.73+i.x*9.1+3.);if(h>.30)return o;
 vec3 c=.28+.44*fract(vec3(h*77.,k*91.,(h+k)*53.))-x;float r=.05+.22*k*k*k;c-=e*dot(c,e);float q=length(c)/r;if(q>1.3)return o;
 o.x=smoothstep(.45,.95,q)*(1.-smoothstep(.95,1.3,q));o.y=1.-smoothstep(.10,.34,length(c/r-vec3(-.35,.1,-.4)+e*dot(vec3(-.35,.1,-.4),e)));return o;}
void main(){
 vec2 s=(vUv*2.-1.)*uCampo;vec3 d=normalize(uAv+uDx*s.x+uSu*s.y),a=uOcchio;vec4 s0=texture(uSf0,vUv),s1=texture(uSf1,vUv);float tS=s0.w>0.?s0.w:1e9;
 float t0=max(0.,(uCima-a.y)/d.y),t1=(PY-a.y)/d.y,tv=t1;vec2 bx=(vec2(-MZ)*sign(d.xz)-a.xz)/d.xz,by=(vec2(MZ)*sign(d.xz)-a.xz)/d.xz;t0=max(t0,max(bx.x,bx.y));t1=min(t1,min(by.x,by.y));
 float H=clamp((t1-t0)/uPassi,.0011,.0024),r0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float t=t0+H*r0,tp=t;bool preso=false,fine=false;
 if(t1>t0&&uPieno>0.)for(int i=0;i<150*uUno;i++){if(t>t1&&!fine){t=t1-.0002;fine=true;}if(t>t1||t>tS)break;vec3 p=a+d*t;float k=rapido(p);
  if(k>uIso){float x=tp,y=t;for(int j=0;j<5*uUno;j++){float m=(x+y)*.5;if(campo(a+d*m)>uIso)y=m;else x=m;}t=(x+y)*.5;preso=true;break;}
  tp=t;float h=H*(k<.02?1.5:1.);if(uNF>0)h=min(h,max(.00028,gFilo*.8));t+=h;}
 vec3 c;float vicino=tS;vec3 gN=vec3(0.,1.,0.),gD=d,gK=vec3(0.);vec4 gT=vec4(0.);bool grano=false;
 if(!preso){
  c=dietro(vUv,0.);vec3 p=a+d*tv;vec2 q=abs(p.xz);float m=max(q.x,q.y);
  if(uBordo){float l=.0955,w=tv*uCampo.y*3.*uPx.y+.0006;c*=m<l?.96:1.;c=mix(c,sparsa(vUv)*vec3(.55,.9,.8)*.7+.05*uAmb,(1.-smoothstep(0.,w,abs(m-l)))*.75);}
  if(m<.0955)c+=studio(reflect(d,vec3(0.,1.,0.)),.03)*.03*uAmb;
  if(tS<1e8){if(s1.w>.1){grano=true;gN=s0.xyz;gT=s1;gK=vec3(1.);c*=0.;}else{float cs=sat(dot(-d,s0.xyz));c=c*(1.-.45*(1.-cs))+studio(reflect(d,s0.xyz),.03)*(.03+.9*pow(1.-cs,4.))*uRif;}}
 }else{
  vec3 p=a+d*t;vicino=t;if(uNF>0)tingi(p);vec3 n=normale(p,max(.0016,uCella.x*1.05));
  n=normalize(vec3(n.x,max(n.y,.45*(1.-smoothstep(0.,.004,p.y-PY))),n.z));if(dot(n,d)>-.02)n=normalize(n-d*(dot(n,d)+.03));
  vec4 pg=pigmento(p-n*.0022),pa=pasta(p-n*.0025);float A=pa.x,Nv=pa.y;
  float ruv=.012+.30*sat(A*1.5)*(1.-.55*pa.z)+.38*sat(Nv*1.9),gr=min(.15,A*.22)+.92*Nv;if(gr>.01){vec3 g=nato(p-n*.0015)*680.;n=normalize(n+gr*1.5*(vec3(grana(g),grana(g.yzx*1.9+31.),grana(g.zxy*1.35+67.))-.5));}
  float cosv=sat(dot(-d,n)),F=.032+.968*pow(1.-cosv,5.);vec3 e=refract(d,n,1./1.41);
  vec2 dev=vec2(dot(e-d,uDx),dot(e-d,uSu)),uv2=vUv+dev*clamp(s0.w-t,.003,.02)/(uCampo*2.*t);vec4 b0=texture(uSf0,uv2),b1=texture(uSf1,uv2);if(!(b0.w>t-.0006)){b0=s0;b1=s1;}float prof=b0.w>t-.0006?max(0.,(b0.w-t)*.96):1e9;
  // Tragitto dentro la massa, fino al vetro: spessore vero, colore per colore.
  float corsa=min(.09,(PY-p.y)/min(e.y,-.12)),ds=max(corsa/30.,.00022),x=ds*r0,sc=0.,spesso=0.;vec3 ab=vec3(0.),q=p;bool urto=false,contatto=false;float ult=0.;
  for(int i=0;i<30*uUno;i++){if(x>prof){urto=true;break;}if(x>corsa)break;q=p+e*x;float k=rapido(q);if(k>uIso*.7){vec4 m=pigmento(q),z=pasta(q);ab+=assorbe(m)*ds;sc+=(4.+m.a*m.a*1100.+m.a*22.+2600.*z.x*z.x+1900.*z.y+5000.*z.z)*ds;spesso+=ds;ult=x;}x+=ds;}
  contatto=!urto&&grezza(p+e*corsa)>uIso*.7;
  // Uscita: contro il vetro la faccia è piana, altrimenti è la superficie di dietro.
  vec3 w=e;if(!urto){vec3 nb=contatto?vec3(0.,1.,0.):-normale(p+e*ult,.0022);if(dot(nb,e)>0.)nb=-nb;w=refract(e,nb,1.41);if(dot(w,w)<.5)w=normalize(e+d);}
  vec2 u=vec2(dot(w,uDx),dot(w,uSu))/max(.3,dot(w,uAv))-s;u=vUv+clamp(u,-.9,.9)/(uCampo*2.)*.34;
  vec3 T=exp(-ab);float ball=exp(-sc),opaco=1.-exp(-sc*.8);
  // Tre strati di microbolle, dal davanti al vetro.
  vec2 mb=vec2(0.);float pulito=(1.-sat(sc*.5))*smoothstep(.0008,.003,spesso);if(pulito>.02)for(int i=0;i<3*uUno;i++){vec3 g=nato(p+e*spesso*(.2+.3*float(i)))*(330.+70.*float(i));g=vec3(.8*g.x+.6*g.z,g.y*1.6,.8*g.z-.6*g.x)+float(i)*13.7;mb+=bollicine(g,e)*(1.-.22*float(i));}mb=min(mb,1.)*pulito;
  vec3 sp=sparsa(u),fondo=dietro(u+mb.x*.05,.3+min(5.,sc*4.+ruv*5.*gr));
  vec3 am=vec3(.93,.98,1.)*uAmb;float lu=sat(dot(n,CHIAVE)*.62+.38);vec3 tin=exp(-pg.rgb*1.75);
  vec3 passa=T*ball*(1.-F);
  c=exp(-ab*1.35)*(1.-ball)/(1.+.55*sc)*sp*1.05+tin*opaco*(lu*lu*.75+.28)*am;
  // Bordi: poca materia e superficie inclinata raccolgono la luce delle lampade anche dove lo sfondo è scuro.
  float orlo=pow(1.-cosv,1.6);vec3 gl=sp*.55;for(int i=0;i<3*uUno;i++){vec2 r=(uLampi[i].xy-vUv)*vec2(uCampo.x/uCampo.y,1.);gl+=uLampiC[i]*(.10*exp(-dot(r,r)*5.)+.05*exp(-dot(r,r)*40.));}
  c+=exp(-ab*.75)*gl*(orlo*.75+.10*(1.-ball)+mb.x*.30+.05)*(1.-.8*opaco*(1.-orlo));c+=mb.y*(.35*uAmb+.25*gl)*T;
  if(urto){if(b1.w>.1){grano=true;gN=b0.xyz;gD=e;gT=b1;gK=passa;}else{float cb=sat(dot(-e,b0.xyz)),ri=smoothstep(.62,.28,cb);c+=passa*(fondo*(1.-.7*ri)+gl*ri*.5+studio(reflect(e,b0.xyz),.05)*.3*ri*uAmb);}}
  else c+=passa*fondo*(1.-.4*mb.x);
  vec3 lr=studio(reflect(d,n),ruv);
  if(pa.z>.01){float h=cosv*1.3+dot(n,vec3(.55,.1,.35))+dot(p,vec3(6.,3.,5.));vec3 a1=.5+.5*cos(6.283*(h*vec3(1.,1.,.5)+vec3(.62,.12,.0)));vec3 mt=mix(tin*sqrt(tin),mix(tin*tin,vec3(.10+.55*a1.x*a1.x,.08+.72*a1.y,.42+.55*a1.z),.8),pa.w);c=mix(c,mt*(lr*1.15/(1.+.42*max(0.,lr.g*1.15-.4)))*(.72+.6*(1.-cosv))*uAmb+c*.25,pa.z*opaco);}
  c+=lr*F*(1.-.7*sat(gr*2.))*uRif;
 }
 if(grano){vec3 k=perlina(gN,gD,gT);float cs=sat(dot(-gD,gN));vec3 sp=sparsa(vUv);bool vet=gT.a>.3&&gT.a<.45;k=k*uAmb+gT.rgb*sp*(gT.a<.3?.10:vet?.5+.6*cs:.16+.45*pow(1.-cs,2.));if(vet)k+=gT.rgb*dietro(vUv-vec2(dot(gN,uDx),dot(gN,uSu))*.12,2.)*.5*cs;c+=gK*k;}
 if(uGoccia.w>0.){vec2 g=sfera(a,d,uGoccia.xyz,uGoccia.w);if(g.x<1e8&&g.x<vicino){vec3 n=normalize(a+d*g.x-uGoccia.xyz);c=mix(c*uGocciaT.rgb,studio(reflect(d,n),.02),.03+.97*pow(1.-sat(dot(-d,n)),4.));}}
 c=conSpatola(c,a,d,vicino);
 o=vec4(clamp(c,0.,8.),1.);
}`.replaceAll('MZ', f(LATO / 2));
export const FINALE = `uniform float uVign;vec3 finale(vec3 c,vec2 uv){vec2 q=uv-.5;c*=1.-uVign*dot(q,q);c=aces(c*.92);c=pow(c,vec3(1./2.2));float g=dot(c,vec3(.3,.59,.11));return clamp(mix(vec3(g),c,1.1),0.,1.);}`;
