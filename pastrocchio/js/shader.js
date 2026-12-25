// Disegno: piano, ciotola di vetro, slime da un volume, perline e bolle. Lunghezze in metri, luce lineare.
import { CIOTOLA, LATO, ALTO, CY } from './materia.js';
import { MAX_FILI } from './fili.js';
const f = x => { const s = String(x); return /[.e]/.test(s) ? s : s + '.'; };

const LUCI = `
const float RI=${f(CIOTOLA.R)},SP=${f(CIOTOLA.spessore)},RE=RI+SP,CYY=${f(CY)},ORLO=${f(CIOTOLA.orlo)};
const vec3 CC=vec3(0.,CYY,0.);
const vec3 CHIAVE=normalize(vec3(-.42,.86,-.52));
float sat(float x){return clamp(x,0.,1.);}
float casuale(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rumore(vec2 p){vec2 i=floor(p),g=fract(p);g=g*g*(3.-2.*g);return mix(mix(casuale(i),casuale(i+vec2(1.,0.)),g.x),mix(casuale(i+vec2(0.,1.)),casuale(i+vec2(1.,1.)),g.x),g.y);}
// Un pannello diffusore: rettangolo luminoso con bordi morbidi, visto da una direzione.
float pannello(vec3 d,vec3 n,vec3 u,vec2 m,float s){float c=dot(d,n);if(c<=0.)return 0.;vec3 q=d/c;vec3 v=cross(n,u);vec2 p=abs(vec2(dot(q,u),dot(q,v)))-m;return (1.-smoothstep(-s,s,p.x))*(1.-smoothstep(-s,s,p.y));}
vec3 studio(vec3 d,float s){
 vec3 c=mix(vec3(.17,.165,.17),vec3(.42,.43,.46),sat(d.y*.8+.25));
 c+=vec3(1.,.965,.91)*6.5*pannello(d,CHIAVE,normalize(vec3(.8,.0,-.6)),vec2(.40,.17),.03+s);
 c+=vec3(1.,.97,.93)*5.*pannello(d,normalize(vec3(.34,.80,-.72)),normalize(vec3(.9,.0,.42)),vec2(.055,.30),.02+s);
 c+=vec3(.82,.91,1.)*2.6*pannello(d,normalize(vec3(.86,.5,-.35)),vec3(0.,1.,0.),vec2(.75,.17),.05+s);
 c+=vec3(1.,.93,.86)*1.1*pannello(d,normalize(vec3(-.15,.55,.95)),vec3(1.,0.,0.),vec2(.6,.16),.08+s);
 return c;}
`;

export const SFERE_V = `layout(location=0) in vec4 aCorpo;layout(location=1) in vec4 aTinta;uniform mat4 uVP;uniform vec3 uDx,uSu,uOcchio;out vec2 vQ;flat out vec4 vC,vT;
void main(){vQ=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vC=aCorpo;vT=aTinta;float r=aCorpo.w*1.04;vec3 p=aCorpo.xyz+(uDx*vQ.x+uSu*vQ.y)*r;vQ*=1.04;gl_Position=aCorpo.w>0.?uVP*vec4(p,1.):vec4(2.,2.,2.,1.);}`;
// Perline e bolle: normale, distanza e tinta. Il colore si calcola dopo, quando si sa quanto slime c'è davanti.
export const SFERE_F = `in vec2 vQ;flat in vec4 vC,vT;uniform vec3 uDx,uSu,uAv,uOcchio;uniform mat4 uVP;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float q=dot(vQ,vQ);if(q>1.)discard;float z=sqrt(1.-q);vec3 n=uDx*vQ.x+uSu*vQ.y-uAv*z;vec3 p=vC.xyz+n*vC.w;vec4 c=uVP*vec4(p,1.);gl_FragDepth=c.z/c.w*.5+.5;o0=vec4(n,distance(p,uOcchio));o1=vT;}`;

export const SCENA_F = LUCI + `
in vec2 vUv;out vec4 o;
uniform vec3 uOcchio,uDx,uSu,uAv;uniform vec2 uCampo,uPx;uniform float uTempo,uIso,uPassi,uCima,uPieno;uniform vec3 uCella;
uniform sampler3D uDens,uCol;uniform sampler2D uSf0,uSf1;
uniform vec4 uFA[${MAX_FILI}],uFB[${MAX_FILI}];uniform int uNF;uniform vec4 uFCol;uniform vec4 uGoccia,uGocciaT;uniform float uFm;
const vec3 BMIN=vec3(-${f(LATO / 2)},0.,-${f(LATO / 2)}),BDIM=vec3(${f(LATO)},${f(ALTO)},${f(LATO)});

float gFilo;
// Campo dei fili: distanza dal filo più vicino, con le estremità che si allargano nella massa.
float fili(vec3 p){float m=1.;for(int i=0;i<uNF;i++){vec3 a=uFA[i].xyz,b=uFB[i].xyz,e=b-a;float s=sat(dot(p-a,e)/dot(e,e));float l=length(e),t=uFB[i].w;
  float w=abs(2.*s-1.);float r=uFA[i].w*(1.+.35*sin(s*l*300.+float(i)*2.)*.12);
  if(t>0.){float k=s>.5?(s-.5)*2.:1.-s*2.;if(k<t){s=s>.5?.5+t*.5:.5-t*.5;w=t;}r*=1.+1.6*t*(1.-w);} // spezzato: le due metà si ritirano
  r+=min(.0065,uFA[i].w*1.6+.0016)*pow(w,7.);
  r=max(r,uFm);vec3 c=a+e*s;m=min(m,length(p-c)-r);}
 return m;}
float grezza(vec3 p){vec3 q=(p-BMIN)/BDIM;if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 0.;return textureLod(uDens,q,0.).r;}
// Interpolazione cubica: toglie dai riflessi le facce della maglia.
float cubica(vec3 p){vec3 g=(p-BMIN)/uCella-.5,i=floor(g),x=g-i;vec3 w0=(1.-x)*(1.-x)*(1.-x)/6.,w1=(4.-6.*x*x+3.*x*x*x)/6.,w3=x*x*x/6.,w2=1.-w0-w1-w3;vec3 s0=w0+w1,s1=w2+w3;vec3 k=uCella/BDIM;vec3 a=(i-.5+w1/s0)*k,b=(i+1.5+w3/s1)*k;a+=0.*k;
 #define T(X,Y,Z) textureLod(uDens,vec3(X,Y,Z),0.).r
 return mix(mix(mix(T(b.x,b.y,b.z),T(a.x,b.y,b.z),s0.x),mix(T(b.x,a.y,b.z),T(a.x,a.y,b.z),s0.x),s0.y),mix(mix(T(b.x,b.y,a.z),T(a.x,b.y,a.z),s0.x),mix(T(b.x,a.y,a.z),T(a.x,a.y,a.z),s0.x),s0.y),s0.z);}
float conFili(float d,vec3 p){if(uNF>0){float k=fili(p);gFilo=k;d+=uIso*exp2(-clamp(k/.0011,-1.,8.))*.98;}return d;}
vec3 lungoVetro(vec3 p){vec3 q=p-CC;float l=length(q),m=RI-.0045;return p.y<ORLO&&l>m&&l<RI+.002?CC+q*(m/l):p;}
float campo(vec3 p){return conFili(cubica(lungoVetro(p)),p);}
float rapido(vec3 p){return conFili(grezza(lungoVetro(p)),p);}
vec3 normale(vec3 p,float e){vec2 h=vec2(e,0.);return -normalize(vec3(campo(p+h.xyy)-campo(p-h.xyy),campo(p+h.yxy)-campo(p-h.yxy),campo(p+h.yyx)-campo(p-h.yyx))+1e-9);}
vec4 pigmento(vec3 p){vec4 c=textureLod(uCol,(p-BMIN)/BDIM,0.);float d=grezza(p);return d>.02?c:uFCol;}

vec2 sfera(vec3 a,vec3 d,vec3 c,float r){vec3 q=a-c;float b=dot(q,d),h=b*b-dot(q,q)+r*r;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
// Ombra morbida della ciotola e della massa sul piano, senza raggi: basta un disco spostato dalla luce.
float ombra(vec3 p){vec2 q=p.xz+CHIAVE.xz/CHIAVE.y*.03;float r=length(q);float c=length(p.xz);
 return mix(.70,1.,smoothstep(.05,.14,r))*mix(.80,1.,smoothstep(.028,.07,c));}
vec3 piano(vec3 a,vec3 d){
 if(d.y>-1e-3)return studio(d,.3)*.5;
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
vec3 perlina(vec3 n,vec3 d,vec4 t,vec3 p){ // sfera di plastica lucida
 float l=sat(dot(n,CHIAVE)*.6+.4),z=sat(n.y*.5+.5);vec3 c=t.rgb*(l*l*1.15*vec3(1.,.97,.92)+z*.36);
 c+=t.rgb*t.rgb*.16*sat(1.-dot(-d,n));float F=.045+.75*pow(1.-sat(dot(-d,n)),5.);return c+studio(reflect(d,n),.06)*F;}
// Quanta luce arriva dalla lampada attraverso lo slime sopra il punto.
vec3 luceDentro(vec3 p,vec4 c){float s=0.;for(int i=1;i<=5;i++)s+=min(1.,grezza(p+CHIAVE*.0042*float(i))*1.4);return exp(-(vec3(.10)+c.rgb*.55+c.a*.24)*s);}
vec3 assorbe(vec4 c){return c.rgb*330.+vec3(2.2,1.2,1.6);}

// Quello che si vede dietro allo slime partendo da p in direzione d: parete interna, vetro, piano.
vec3 oltre(vec3 p,vec3 d){
 vec2 h=sfera(p,d,CC,RI);vec3 w=p+d*max(h.y,0.);
 if(w.y<ORLO){vec3 n=(CC-w)/RI;vec3 e=refract(d,n,1.);vec3 q=w+e*SP;vec3 c=piano(q-vec3(0.,0.,0.),e);
  // sotto il fondo c'è poca aria: il piano si vede quasi a contatto
  return vetro(c,d,n,SP/max(.2,abs(dot(d,n))));}
 return piano(p,d);}

void main(){
 vec2 s=(vUv*2.-1.)*uCampo;vec3 d=normalize(uAv+uDx*s.x+uSu*s.y),a=uOcchio;
 vec4 s0=texture(uSf0,vUv),s1=texture(uSf1,vUv);float tS=s0.w>0.?s0.w:1e9;
 // Pareti della ciotola lungo il raggio.
 vec2 he=sfera(a,d,CC,RE),hi=sfera(a,d,CC,RI);vec3 pe=a+d*he.x,pi=a+d*hi.x;
 bool fronte=he.x<1e8&&pe.y<ORLO;bool frontei=hi.x<1e8&&pi.y<ORLO;
 // Slime.
 float t0=max(0.,(uCima-a.y)/d.y),t1=-a.y/d.y*.995;if(frontei)t0=max(t0,hi.x-.0005);if(hi.y>0.&&hi.y<1e8&&(a+d*hi.y).y<ORLO)t1=min(t1,hi.y+.001);
 vec2 bx=(vec2(-${f(LATO / 2)})*sign(d.xz)-a.xz)/d.xz,by=(vec2(${f(LATO / 2)})*sign(d.xz)-a.xz)/d.xz;t0=max(t0,max(bx.x,bx.y));t1=min(t1,min(by.x,by.y));
 float H=(t1-t0)/uPassi;H=clamp(H,.0011,.0024);float r0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float t=t0+H*r0,pr=0.,tp=t;bool preso=false;
 if(t1>t0&&uPieno>0.)for(int i=0;i<150;i++){if(t>t1||t>tS)break;vec3 p=a+d*t;float k=rapido(p);
  if(k>uIso){float x=tp,y=t;for(int j=0;j<5;j++){float m=(x+y)*.5;vec3 q=a+d*m;if(campo(q)>uIso)y=m;else x=m;}t=(x+y)*.5;preso=true;break;}
  tp=t;float h=H*(k<.02?1.5:1.);if(uNF>0)h=min(h,max(.00028,gFilo*.8));t+=h;}
 vec3 c;float vicino=tS;
 bool sferaPrima=tS<1e8&&(!preso||tS<t);
 if(sferaPrima){vec3 p=a+d*tS;
  if(s1.w>.5)c=perlina(s0.xyz,d,s1,p);else{vec3 n=s0.xyz;float F=.03+.97*pow(1.-sat(dot(-d,n)),4.);c=oltre(p,d);
   vec4 pg=pigmento(p+vec3(0.,-.007,0.));float vela=smoothstep(.03,.6,pg.a);float bordo=1.-sat(dot(-d,n)); // cupola: una pellicola di slime
   c=mix(c*exp(-pg.rgb*.5),exp(-pg.rgb*1.75)*(.42+.42*sat(dot(n,CHIAVE)))*vec3(1.,.985,.95),vela*(.62+.38*bordo));c=mix(c,studio(reflect(d,n),.03),min(.9,F));}
 }else if(preso){
  vec3 p=a+d*t;vicino=t;
  vec3 n=normale(p,max(.0016,uCella.x*1.05));
  // Contro il vetro la superficie è quella della ciotola, lucida e piatta.
  float dw=RI-length(p-CC);bool contro=frontei&&dw<.0035;if(contro)n=normalize(p-CC);
  if(dot(n,d)>-.02)n=normalize(n-d*(dot(n,d)+.03));
  vec4 pg=pigmento(p-n*.0022);
  float bianco=smoothstep(.03,.6,pg.a);
  float cosv=sat(dot(-d,n));float F=contro?0.:.032+.968*pow(1.-cosv,5.);
  // Dentro: raggio rifratto che assorbe, diffonde, incontra perline e bolle, ed esce verso il vetro.
  vec3 e=contro?d:refract(d,n,1./1.41);vec3 T=vec3(1.),L=vec3(0.);float ds=.0021,x=ds*(.35+.6*r0);
  float corsa=max(.0,sfera(p,e,CC,RI).y);bool urto=false;vec3 q=p;
  // Perline e bolle dentro: lo schermo dice dove sono, spostate dalla rifrazione.
  vec2 dev=vec2(dot(e-d,uDx),dot(e-d,uSu));vec4 b0=vec4(0.),b1=vec4(0.);float prof=1e9;
  float g0=s0.w-t;vec2 uv2=vUv+dev*clamp(g0,.004,.03)/(uCampo*2.*t);b0=texture(uSf0,uv2);b1=texture(uSf1,uv2);if(b0.w>t-.0006)prof=max(0.,(b0.w-t)*.96);else if(s0.w>t){b0=s0;b1=s1;prof=s0.w-t;}
  for(int i=0;i<34;i++){q=p+e*x;if(x>corsa||q.y<.0085)break;if(x>prof){urto=true;break;}
   float k=rapido(q);if(k<uIso*.8&&x>.003){break;}
   vec4 m=pigmento(q);vec3 ex=assorbe(m)*sat(k*1.3);float sc=(m.a*m.a*620.+m.a*60.+dot(m.rgb,vec3(1.))*26.)*sat(k*1.3);
   vec3 at=exp(-(ex+sc)*ds);vec3 lu=luceDentro(q,m)*vec3(1.,.97,.92)*1.15+vec3(.24,.25,.27);
   vec3 tinta=exp(-m.rgb*mix(1.5,2.1,m.a));L+=T*(1.-at)*(sc/(sc+ex+1.))*lu*tinta*1.35;T*=at;if(max(T.r,max(T.g,T.b))<.015)break;x+=ds;ds*=1.055;}
  vec3 fondo=vec3(0.);
  if(max(T.r,max(T.g,T.b))>=.015){
   if(urto){vec3 nb=b0.xyz;if(b1.w>.5)fondo=perlina(nb,e,b1,q)*.92;else{ // bolla: orlo scuro e un riflesso vivo, il centro lascia passare
      float cb=sat(dot(-e,nb));float ri=smoothstep(.62,.28,cb);vec3 v=oltre(q,normalize(e+nb*.25));fondo=mix(v*1.04,studio(reflect(e,nb),.05)*.55,ri*.75+.05);}}
   else fondo=oltre(q,contro?e:normalize(e+vec3(0.,-.12,0.)));}
  // Superficie bianca o molto colorata: la luce si sparge sotto la pelle.
  vec3 ld=luceDentro(p+n*.002,pg);float w=sat(dot(n,CHIAVE)*.62+.38);float occ=sat(.35+.65*(1.-smoothstep(.0,1.3,grezza(p+n*.006)+.5*grezza(p+n*.012+vec3(0.,.004,0.)))));
  vec3 tin=exp(-pg.rgb*1.75);vec3 pelle=tin*mix(vec3(1.),vec3(.93,.92,.9),.5)*(ld*w*w*.76*vec3(1.,.97,.92)+occ*mix(vec3(.27,.275,.29),vec3(.33,.345,.37),n.y*.5+.5));
  c=mix(fondo*T+L,pelle,bianco*.93);
  float ruv=.012;vec3 rf=reflect(d,n);float vis=occ;c=c*(1.-F)+studio(rf,ruv)*F*mix(.45,1.,vis);
 }else{
  if(hi.y>0.&&hi.y<1e8&&(a+d*hi.y).y<ORLO&&(frontei||(a+d*((ORLO-a.y)/d.y)).y>0.&&length((a+d*((ORLO-a.y)/d.y)).xz)<sqrt(RI*RI-(ORLO-CYY)*(ORLO-CYY)))){vec3 st=a+d*max(hi.x,0.);c=oltre(a+d*max(0.,min(hi.x,hi.y)),d);}
  else c=piano(a,d);
 }
 // Goccia che cade dal contagocce.
 if(uGoccia.w>0.){vec2 g=sfera(a,d,uGoccia.xyz,uGoccia.w);if(g.x<1e8&&g.x<vicino){vec3 n=normalize(a+d*g.x-uGoccia.xyz);float F=.03+.97*pow(1.-sat(dot(-d,n)),4.);c=mix(c*uGocciaT.rgb,studio(reflect(d,n),.02),F);}}
 // Parete davanti e orlo arrotondato.
 if(fronte){vec3 n=(pe-CC)/RE;float cs=abs(dot(d,n));c=vetro(c,d,n,min(.02,SP/max(cs,.16)));if(frontei){vec3 m=(pi-CC)/RI;c=mix(c,studio(reflect(d,-m),.03),.035);}}
 {float rr=sqrt(RI*RI-(ORLO-CYY)*(ORLO-CYY))+SP*.5,ra=SP*.62;float tt=(ORLO-a.y)/d.y;tt-=.012;for(int i=0;i<14;i++){vec3 p=a+d*tt-vec3(0.,ORLO,0.);float D=length(vec2(length(p.xz)-rr,p.y))-ra;tt+=D;if(D<2e-5||D>.05)break;}
  vec3 p=a+d*tt-vec3(0.,ORLO,0.);float D=length(vec2(length(p.xz)-rr,p.y))-ra;float px=tt*uCampo.y*2.*uPx.y;
  if(D<px&&tt<vicino+.002){vec3 q=vec3(normalize(p.xz)*rr,0.).xzy;vec3 n=normalize(p-q);float cs=sat(dot(-d,n));float F=.05+.95*pow(1.-cs,4.);vec3 z=mix(c*vec3(.80,.87,.85)*(.72+.3*cs),studio(refract(d,n,.66),.12)*.32,.35);z=mix(z,studio(reflect(d,n),.02),min(1.,F));c=mix(z,c,sat(D/px));}}
 o=vec4(c,1.);
}`;
export const FINALE = `uniform float uVign;vec3 finale(vec3 c,vec2 uv){vec2 q=uv-.5;c*=1.-uVign*dot(q,q);c=aces(c*.92);c=pow(c,vec3(1./2.2));float g=dot(c,vec3(.3,.59,.11));return clamp(mix(vec3(g),c,1.1),0.,1.);}`;
