// Temporale, imbuto, polvere e pioggia in un solo volume; pianura, erba, oggetti e particelle.
import { PAN, RUMORE } from './shader_cielo.js';
import { GLSL_VENTO } from './tornado.js';
import { GLSL_QUOTA } from './mondo.js';

// ---------- Forma del temporale (uguale per luce, ombre e volume) ----------
const NUBE = `
uniform vec4 nubeC;uniform float estesa;
// Distanza dal bordo della base nuvolosa in metri: negativa sotto la nube. Il tornado sta verso la coda, la pioggia davanti.
float bordo(vec2 p){vec2 d=p-nubeC.xy,q=vec2(dot(d,nubeC.zw),dot(d,vec2(-nubeC.w,nubeC.z)));q.x-=2500.*estesa;return(length(q/vec2(6600.,5000.))-estesa)*5700.;}
float coperta(vec2 p){return smoothstep(1100.,-1900.,bordo(p));}
`;
// ---------- Illuminazione comune ----------
const LUCE = PAN + GLSL_VENTO + NUBE + `
uniform sampler2D P0,P1,ombre;uniform float mescola,livP,lampo,visib,ombraLato;uniform vec3 sole,luceSole,dirLampo,nubeLampo,cam;uniform vec2 ombraC;
vec3 W;
vec4 pan(vec3 d,float l){vec2 u=uvP(d);return mix(textureLod(P0,u,l),textureLod(P1,u,l),mescola);}
const vec3 TINTAL=vec3(.72,.82,1.);
vec3 giroL(){return(pan(vec3(sole.x,.16,sole.z),livP-3.).rgb+pan(vec3(-sole.x,.16,-sole.z),livP-3.).rgb+pan(vec3(-sole.z,.16,sole.x),livP-3.).rgb+pan(vec3(sole.z,.16,-sole.x),livP-3.).rgb)*.25;}
vec3 fondoNube(vec2 x){float e=exp(min(bordo(x),0.)/2600.);return giroL()*vec3(.94,1.,1.02)*(.085+.26*e)+TINTAL*lampo*.35;}
vec3 cieloL(vec3 d,float l){vec3 c=pan(d,l).rgb;float y=max(d.y,.004);vec2 h=W.xz+d.xz*max(tV.z-W.y,30.)/y;float k=coperta(h)*smoothstep(.004,.03,d.y);return mix(c,fondoNube(h),k);}
vec3 amb(vec3 n){float c=coperta(W.xz);vec3 up=mix(pan(vec3(0,1,0),livP-2.).rgb,fondoNube(W.xz)*1.9,c),o=pan(normalize(vec3(n.x,.22,n.z)+vec3(1e-3,0,0)),livP-3.5).rgb*mix(1.,.62,c);float k=n.y*.5+.5;return mix(o*.6,up*.68+o*.5,k);}
const float TERRENO=1.28; // luce rimbalzata dal suolo e dal lato chiaro del cielo
vec3 foschia(vec3 d){vec3 o=pan(normalize(vec3(d.x,.045,d.z)),livP-6.).rgb;return mix(o,giroL()*.17,.94*coperta(cam.xz+d.xz*1200.))+TINTAL*lampo*.12;}
vec3 orizzonte(vec3 d){return pan(normalize(vec3(d.x,.045,d.z)),livP-6.).rgb+TINTAL*lampo*.12;}
float ombraN(vec3 p){vec2 u=(p.xz-ombraC)/ombraLato+.5;float k=smoothstep(.5,.46,max(abs(u.x-.5),abs(u.y-.5)));vec2 h=p.xz+sole.xz*max(tV.z-p.y,0.)/max(sole.y,.02);return mix(1.-coperta(h),texture(ombre,u).r,k);}
`;
export const F_SFONDO = LUCE + `uniform mat4 invVP;in vec2 uv;out vec4 o;
void main(){W=cam;vec4 a=invVP*vec4(uv*2.-1.,1,1);vec3 d=normalize(a.xyz/a.w);vec4 p=pan(vec3(d.x,max(d.y,0.),d.z),.4);vec3 c=p.rgb;float dis=smoothstep(.0046,.0043,acos(clamp(dot(d,sole),-1.,1.)));c+=luceSole*dis*min(p.a,1.)*900.;
 float f=1.-exp(-3.9/visib*620./max(max(d.y,0.)+.012,.012));o=vec4(mix(c,orizzonte(d),f),1);}`;

// ---------- Volume: nube, imbuto, polvere, pioggia ----------
const DENS = `
uniform sampler3D R3;uniform float tMeso;uniform vec3 suoloC;
const float SN=.030,SF=.085,SP=.046;
mat2 rota(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
// Il disegno è trasportato dalla velocità angolare locale. Due fasi sfumate evitano che si avvolga all'infinito.
vec3 porta(vec2 d,float y,float R,float f,float sc,float su){float w=0.,om=3.1*tV.x/max(tS.w,1.)/(f*f*sqrt(1.+R*R*R*R));vec3 n=vec3(0);
 for(int k=0;k<2;k++){float q=tS.z/2.2+.5*float(k),a=fract(q),g=1.-abs(2.*a-1.);vec2 e=rota(-om*(a-.5))*d;vec3 p=vec3(e.x,(y-su*(a-.5))*.42,e.y)/sc+floor(q)*vec3(.371,.613,.177)+float(k)*.29;vec4 t=textureLod(R3,p,0.);vec4 u=textureLod(R3,p*2.9+.31,0.);n+=g*vec3(t.r*.6+t.b*.4,u.g,textureLod(R3,p*7.3+.7,0.).g);w+=g;}return n/w;}
vec3 portaN(vec2 d){float r=length(d),om=5.2/(1.+r/900.);vec3 n=vec3(0);for(int k=0;k<2;k++){float q=tMeso+.5*float(k),a=fract(q),g=1.-abs(2.*a-1.);vec2 e=rota(-om*(a-.5))*d+floor(q)*vec2(3571.,1733.)+float(k)*977.;n+=g*vec3(textureLod(R3,vec3(e/9300.,.13),0.).a,textureLod(R3,vec3(e/3100.,.41),0.).r,textureLod(R3,vec3(e/1050.,.77),0.).g);}return n;}
struct Den{float nube,polv,piog,e,imb;vec2 d;float r;};
float parete(float dm){float Rw=2.3*tV.y+420.;return tV.z*.34*exp(-pow(dm/Rw,2.4))+tV.z*.10*exp(-pow(dm/2600.,2.));}
Den dens(vec3 p,bool fine){Den q;q.nube=q.polv=q.piog=q.imb=0.;float y=p.y;vec2 c=asse(y);vec2 d=p.xz-c;float f=allarga(y),rm=tV.y*f,r=length(d),R=r/rm;q.d=d;q.r=r;q.e=-1e4;
 float R6=smoothstep(7.,4.,R);vec3 n=vec3(.5);bool vicino=R<5.&&y<tV.z*1.15;if(vicino&&fine)n=porta(d,y,R,f,tV.y*3.6+60.,tV.x*.9);
 // imbuto: metri oltre la soglia di condensazione
 float ec=-1e4,p0=tV.x*tV.x/(f*f)*.23;if(R6>0.&&y<tV.z*1.2){float dp=depr(d,f);dp*=1.-.85*min(1.,tA.y/1.5)*smoothstep(.62,.22,R);ec=dp*R6-(tV.z-y)-tV.z*.42*smoothstep(1.3,4.6,R)+((n.x-.5)*.62+(n.y-.5)*.26+(n.z-.5)*.10)*p0*.50;ec/=.030*p0+7.;}
 // base della nube
 float ed=-1e4;vec2 dm=p.xz-nubeC.xy;float lm=length(dm);
 float su=smoothstep(150.,1000.,y-tV.z);
 if(y>tV.z*.28&&su<1.){float ru=clamp(tV.z/1000.,.42,1.);float b=bordo(p.xz);if(b<1800.){vec3 m=portaN(dm);b+=(m.x-.5)*2600.+(m.y-.5)*900.;float k=smoothstep(0.,-900.,b);
  float sp=fine?sin(log(lm/200.+.3)*5.5+atan(dm.y,dm.x)*2.+tMeso*9.+m.x*5.)*18.*smoothstep(4200.,900.,lm)*smoothstep(200.,700.,lm):0.;
  float la=parete(lm*max(.3,1.+(m.x-.5)*1.5+(m.y-.5)*1.1))*(.55+.9*m.y)+ru*((m.x-.5)*360.+(m.y-.5)*330.+(m.z-.5)*190.)+(fine?(textureLod(R3,vec3((dm+vec2(0))/390.,y/900.),0.).g-.5)*95.*ru:0.)+sp,lm0=tV.z*.42;/* il fondo più basso si smorza, così non tocca mai il taglio */la=la>lm0?lm0+(la-lm0)*tV.z*.25/(la-lm0+tV.z*.25):la;float h=y-tV.z+la-(1.-k)*600.;
  ed=k>0.?h/110.:-1e4;}}
 // torre: cavolfiori in tre dimensioni che salgono con la corrente, poi si allargano sotto la tropopausa
 if(su>0.&&y<13200.){float b=bordo(p.xz);if(b<4200.||y>8000.){vec3 w=vec3(dm.x,y-tMeso*1700.,dm.y);float A=textureLod(R3,w/11000.,0.).a,B=textureLod(R3,w/7400.+.31,0.).g,C=textureLod(R3,w/2500.+.62,0.).g,D=fine?textureLod(R3,w/820.+.17,0.).g:.5;
  float al=smoothstep(7400.,10600.,y);vec2 a=dm-nubeC.zw*7500.*estesa*al;b=mix(b+500.+1700.*smoothstep(800.,6000.,y-tV.z),length(vec2(dot(a,nubeC.zw)/1.6,dot(a,vec2(-nubeC.w,nubeC.z))))-12500.*estesa,al*al);
  b+=(.5-A)*4800.+(.5-B)*mix(2300.,1500.,al)+(.5-C)*mix(900.,480.,al)+(.5-D)*400.;b=max(b,(y-11300.-(A-.5)*1600.+(.5-B)*700.)*1.6);
  if(y>7800.){float so=9000.+max(b+9000.,0.)*.10+(.5-B)*700.+(.5-C)*320.;b=max(b,min((so-y)*1.6,(bordo(p.xz)+(.5-A)*3000.+(.5-B)*2000.+1500.)));}
  float et=-b/140.;ed=ed<-9e3?mix(-6.,et,su):mix(ed,et,su);}}
 q.e=0.;
 q.imb=smoothstep(-.6,1.2,ec-max(ed,-1.));q.e=max(ec,ed);q.nube=clamp(q.e,0.,1.);
 // polvere sollevata: flusso di Bagnold oltre la soglia, poi portata in alto dalla corrente ascendente
 if(vicino&&polvere>0.){float vg=tV.x*(1.+.45*step(.5,tS.x)),u=20./max(vg,1.),fl=clamp((1.-u*u)*vg*vg*vg/2.6e5,0.,1.6)*polvere;float hd=tV.y*(.35+.9*min(1.5,vg/60.))+18.,rc=tV.y*(.95+.55*y/tV.y*exp(-y/(2.4*tV.y))),lar=tV.y*(.55+.35*min(1.,y/hd));float nn=fine?(n.x*.55+n.y*.45):.5;
  float gu=exp(-pow((r-rc+(n.x-.5)*tV.y*.9)/lar,2.))+.55*smoothstep(rc,rc*.5,r)+.42*exp(-max(r-rc,0.)/(tV.y*1.1))*exp(-y/(.26*hd+5.));
  q.polv=1.5*fl*gu*exp(-y/hd)*clamp((nn-.30)*2.7,.03,1.6)*smoothstep(5.,3.4,R);}
 // rovesci davanti e a sinistra della traiettoria, con l'uncino che gira dietro al vortice
 if(pioggiaT>0.&&y<tV.z+300.){vec2 g=vec2(dot(dm,nubeC.zw),dot(dm,vec2(nubeC.w,-nubeC.z)));float a=1.-smoothstep(.45,1.,length((g-vec2(2900.,2500.))/vec2(3300.,2500.))),b=0.;float an=atan(g.y,g.x);
  float ru=950.+2.6*tV.y+500.*(1.6-abs(an-2.3));b=exp(-pow((lm-ru)/420.,2.))*smoothstep(.2,1.1,an)*smoothstep(1.,.2,abs(an-2.)-1.)*max(0.,pioggiaT*1.5-.35);
  vec3 z=vec3((p.xz+tM*0.)/2600.,y/42000.+tMeso);float s=textureLod(R3,z.xzy,0.).r*.6+textureLod(R3,z.xzy*3.7,0.).g*.4;q.piog=(a*pioggiaT+b)*clamp((s-.22)*2.2,.12,1.5);}
 return q;}
// Versione per le ombre: senza dettagli
float ottica(vec3 p){Den q=dens(p,false);return q.nube*SN+q.polv*SP*.8;}
`;
export const F_OMBRA = LUCE.replace('uniform sampler2D P0,P1,ombre', 'uniform sampler2D P0,P1,ombre0').replace('texture(ombre,u)', 'vec4(1)') + DENS + `in vec2 uv;out vec4 o;
void main(){vec3 p=vec3((uv.x-.5)*ombraLato+ombraC.x,2.,(uv.y-.5)*ombraLato+ombraC.y);float t=0.,sy=max(sole.y,.03),L=min(tV.z/sy,ombraLato),s=L/34.;for(int i=0;i<34;i++)t+=ottica(p+sole*(float(i)+.5)*s)*s;
 vec2 h=p.xz+sole.xz*tV.z/sy;o=vec4(max(exp(-t*.55)*(1.-.985*coperta(h)),.0),0,0,1);}`;
export const F_VOLUME = LUCE + DENS + `
uniform sampler2D prof;uniform mat4 invVP;uniform float passi,giro;uniform vec2 piani;in vec2 uv;layout(location=0) out vec4 o;layout(location=1) out vec4 di;
float hg(float c,float g){return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);}
void main(){vec4 a=invVP*vec4(uv*2.-1.,1,1);vec3 d=a.xyz/a.w;float lz=length(d);d/=lz;
 // profondità della scena: la più lontana dei quattro campioni, il bordo lo sistema la ricomposizione
 vec2 px=1./vec2(textureSize(prof,0));float z=max(max(textureLod(prof,uv+px*vec2(-.5,-.5),0.).r,textureLod(prof,uv+px*vec2(.5,-.5),0.).r),max(textureLod(prof,uv+px*vec2(-.5,.5),0.).r,textureLod(prof,uv+px*vec2(.5,.5),0.).r));
 float lin=z>=1.?1e6:piani.x*piani.y/(piani.y-z*(piani.y-piani.x));float fine=z>=1.?60000.:lin*lz;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+giro);
 vec3 L=vec3(0);float tr=1.,x=0.,s=0.,dist=0.,pes=0.;float c=dot(d,sole);W=cam;vec3 gi=giroL(),su=amb(vec3(0,1,0));
 float smin=max(tV.y*.8,24.)/passi*4.,lib=0.;
 float xmax=min(fine,d.y>.0?min(60000.,(12300.-cam.y)/max(d.y,1e-3)):60000.);
 for(int i=0;i<320;i++){
  x+=s;if(x>xmax||tr<.012)break;vec3 p=cam+d*x;float y=max(p.y,0.);p.y=y;
  vec2 ax=asse(y);float f=allarga(min(y,tV.z*1.2)),dA=y<tV.z*1.15?length(p.xz-ax)-tV.y*f*4.4-40.:1e5,bo=bordo(p.xz),dB=y<tV.z*.32?(tV.z*.32-y)/max(abs(d.y),.02)*(d.y>0.?1.:9.):max((bo-1800.)*.7,y>8000.?250.:0.);
  if(y>=8000.)dB=min(dB,max(250.,abs(y-10500.)*.4));
  float dP=pioggiaT>0.&&y<tV.z+300.?max(130.,length(p.xz-nubeC.xy)-7500.):1e5;
  float base=max(smin,x*.0042*50./passi);s=clamp(min(dA*.75,dB*.8),max(base*(y>tV.z*.6&&dA>0.?1.9:1.),min(lib,dA*.75)),1500.);s=min(s,dP);
  float xx=x+s*j;if(xx>xmax)break;p=cam+d*xx;p.y=max(p.y,0.);Den q=dens(p,true);/* aria libera fino alla nube: passo più lungo */lib=q.e<-.3&&q.e>-9e3?min(-q.e*48.,900.):0.;float kq=smoothstep(tV.z*.72,tV.z*1.12,p.y),ds=q.nube*mix(SF,SN,kq),dp=q.polv*SP,dr=q.piog*.00078,e=ds+dp+dr;if(e<1e-6)continue;
  W=p;float ts=0.,l=max(9.,tV.y*.16),xl=0.,so=1.;{vec2 h=p.xz+sole.xz*max(tV.z-p.y,0.)/max(sole.y,.02);so=mix(1.-coperta(h),min(1.,smoothstep(150.,2200.,p.y-tV.z)+smoothstep(-1500.,600.,bo)),kq);}
  if(ds+dp>1e-4&&so>.01){for(int k=0;k<5;k++){vec3 y2=p+sole*(xl+l*.5);ts+=ottica(y2)*l;xl+=l;l*=2.1;}}
  float fm=0.,A=1.,B=1.,g=1.;for(int k=0;k<4;k++){fm+=A*exp(-ts*B)*mix(hg(c,-.2*g),hg(c,.80*g),.62);A*=.56;B*=.36;g*=.6;}
  vec3 S=luceSole*so*fm*mix(1.,2.3,smoothstep(300.,2500.,p.y-tV.z)); // in alto conta la luce rimbalzata molte volte dentro la nube
  // luce diffusa: dall'orizzonte aperto verso cui guarda la superficie, più debole in profondità
  float dentro=exp(-1.5*clamp(q.e,0.,3.));vec2 nr=q.r>1.?q.d/q.r:vec2(0);float imb=q.imb*(1.-smoothstep(tV.z*.8,tV.z*1.2,p.y));
  // sotto la nube la luce arriva di lato, dal bordo aperto: le gobbe si fanno ombra a vicenda
  float lat=1.;if(ds>1e-4&&so<.6&&p.y<tV.z+1500.){vec2 k=p.xz-nubeC.xy-nubeC.zw*2500.*estesa;vec3 u=normalize(vec3(k/(length(k)+1.)+sole.xz*.7,-.34).xzy);float th=dens(p+u*75.,true).nube*110.+dens(p+u*250.,false).nube*240.;lat=.22+1.25*exp(-th*.011);}
  vec3 or=pan(normalize(vec3(nr.x,.14,nr.y)+vec3(1e-3,0,0)),livP-3.8).rgb*(.20+.26*imb)*mix(1.,.55+.45*smoothstep(0.,tV.z*.55,p.y),imb);float ed=exp(min(bo,0.)/2600.);
  vec3 am=mix(mix(gi*(.040+.25*ed)*lat,mix(gi*.5,pan(vec3(0,1,0),livP-2.).rgb,.5)*1.1,smoothstep(tV.z+700.,tV.z+3500.,p.y))*(.42+.58*dentro),mix(gi*.16,or,.62)*(.35+.65*dentro),imb);
  am+=TINTAL*lampo*(3.2*exp(-length(p-nubeLampo)/650.)+.5*exp(-length(p-nubeLampo)/2600.));
  vec3 te=mix(vec3(1),vec3(.86,1.,.94),smoothstep(0.,-3000.,bo)*smoothstep(tV.z*.35,tV.z*1.1,p.y));
  vec3 C=(ds*(S+am*te)+dp*suoloC*(S*3.4+am*2.7+su*.35)+dr*(S*.6+gi*.36))/e;
  float st=exp(-e*s),w=tr*(1.-st);float fo=1.-exp(-3.912*xx/visib*(1.-.55*smoothstep(0.,3000.,p.y)));W=cam;C=mix(C,foschia(d),fo);L+=w*C;pes+=w;dist+=w*xx;tr*=st;}
 o=vec4(min(L,vec3(300.)),tr);di=vec4(pes>.003?dist/pes:min(fine,60000.),min(fine,60000.),0,1);}`;
// Accumulo nel tempo: riproietta il fotogramma prima e scarta ciò che era coperto
export const F_ACCUMULA = `uniform sampler2D A,B,H,Hb;uniform mat4 invVP,VPp;uniform vec3 dCam;uniform float nuovo,peso;in vec2 uv;layout(location=0) out vec4 o;layout(location=1) out vec4 di;
void main(){vec4 c=textureLod(A,uv,0.),b=textureLod(B,uv,0.);di=b;vec4 a=invVP*vec4(uv*2.-1.,1,1);vec3 d=normalize(a.xyz/a.w);vec4 q=VPp*vec4(d*b.r+dCam,1);vec2 u=q.xy/q.w*.5+.5;
 if(nuovo>.5||q.w<=0.||any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1)))){o=c;return;}
 ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(A,0)-1;vec4 s=vec4(0),s2=vec4(0);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec4 t=texelFetch(A,clamp(p+ivec2(i,j),ivec2(0),m),0);s+=t;s2+=t*t;}s/=9.;vec4 v=sqrt(max(s2/9.-s*s,0.))*1.5+1e-4;
 vec4 h=clamp(textureLod(H,u,0.),s-v,s+v);float pr=textureLod(Hb,u,0.).g;float ok=abs(pr-b.g)<b.g*.2+2.?1.:0.;o=mix(c,h,ok*peso);}`;
// Riporta il volume a piena risoluzione, scegliendo i campioni alla stessa profondità del pixel
export const F_RICOMPONI = `uniform sampler2D A,B,prof;uniform mat4 invVP;uniform vec2 piani;in vec2 uv;out vec4 o;
void main(){float z=textureLod(prof,uv,0.).r;vec4 a=invVP*vec4(uv*2.-1.,1,1);vec2 pz=1./vec2(textureSize(prof,0));/* i pixel misti di contorno seguono lo sfondo */z=max(z,max(max(textureLod(prof,uv+vec2(pz.x,0),0.).r,textureLod(prof,uv-vec2(pz.x,0),0.).r),max(textureLod(prof,uv+vec2(0,pz.y),0.).r,textureLod(prof,uv-vec2(0,pz.y),0.).r)));float D=min(z>=1.?6e4:piani.x*piani.y/(piani.y-z*(piani.y-piani.x))*length(a.xyz/a.w),6e4);
 vec2 n=vec2(textureSize(A,0)),x=uv*n-.5,f=fract(x);ivec2 i=ivec2(floor(x)),m=ivec2(n)-1;vec4 s=vec4(0);float w=0.,be=9.;for(int k=0;k<4;k++){ivec2 e=ivec2(k&1,k>>1),q=clamp(i+e,ivec2(0),m);float g=(e.x==1?f.x:1.-f.x)*(e.y==1?f.y:1.-f.y)+1e-3,dd=texelFetch(B,q,0).g;g*=1./(1e-3+abs(dd-D)/D);s+=texelFetch(A,q,0)*g;w+=g;be=min(be,abs(dd-D)/D);}o=s/w;
 // vicino a un bordo i quattro campioni possono stare tutti sull'altro oggetto: si cerca più in là
 if(be>.25){ivec2 c=ivec2(floor(uv*n));for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){ivec2 q=clamp(c+ivec2(x,y),ivec2(0),m);float e=abs(texelFetch(B,q,0).g-D)/D+.004*float(x*x+y*y);if(e<be){be=e;o=texelFetch(A,q,0);}}}
 // il sole non buca una nube quasi opaca
 o.a*=smoothstep(.03,.26,o.a);}`;

// ---------- Pianura ----------
const CAMPI = GLSL_QUOTA + `
uniform sampler2D tipi,aie,danni;uniform float lato;
// distanza dalla strada più vicina e se è asfaltata
vec4 strada(vec2 p){vec2 g=p/804.672,i=floor(g+.5),d=abs(g-i)*804.672;vec2 a=step(mod(i+400.,4.),vec2(.5));vec2 e=d-vec2(a.x>.5?3.7:3.1,a.y>.5?3.7:3.1);return e.x<e.y?vec4(d.x,a.x,p.y,sign(g.x-i.x)):vec4(d.y,a.y,p.x,sign(g.y-i.y));}
vec4 cella(vec2 p){return textureLod(tipi,(floor(p/402.336)+.5)/32.,0.);}
vec4 danno(vec2 p){vec2 u=p/lato+.5;return max(abs(u.x-.5),abs(u.y-.5))<.5?textureLod(danni,u,0.):vec4(0,0,.5,.5);}
vec4 aia(vec2 p){vec2 u=p/lato+.5;return max(abs(u.x-.5),abs(u.y-.5))<.5?textureLod(aie,u,0.):vec4(0);}
vec3 colT(int k,float r){return k==0?mix(vec3(.120,.140,.056),vec3(.172,.166,.078),r):k==1?mix(vec3(.225,.190,.085),vec3(.180,.170,.066),r):k==2?mix(vec3(.080,.122,.042),vec3(.112,.146,.054),r):k==3?vec3(1.):k==4?vec3(.235,.175,.092):mix(vec3(.150,.150,.070),vec3(.205,.176,.092),r);}
`;
export const F_DANNI = GLSL_VENTO + `uniform sampler2D prima;uniform float lato,dt,azzera;in vec2 uv;out vec4 o;
void main(){if(azzera>.5){o=vec4(0,0,.5,.5);return;}vec4 a=texture(prima,uv);vec2 p=(uv-.5)*lato;o=a;if(distance(p,tC)>tV.y*6.+300.)return;vec3 v=vento(vec3(p.x,3.,p.y));float s=length(v.xz);
 // il danno segue il quadrato del vento; il raccolto resta steso nella direzione della raffica più forte
 float k=clamp(s/110.,0.,1.);if(k>a.r+.002){o.r=k;o.ba=v.xz/max(s,.1)*.5+.5;}o.g=min(1.,a.g+dt*max(0.,s-46.)*.012);}`;
export const V_TERRA = GLSL_QUOTA + `uniform mat4 VP;uniform vec3 cam;uniform vec4 cuneo;uniform vec2 apice,griglia;out vec3 pos;out vec2 x0;
void main(){float i=float(gl_VertexID%int(griglia.x)),j=float(gl_VertexID/int(griglia.x)),a=cuneo.x+(i/(griglia.x-1.)*2.-1.)*cuneo.y,q=j/(griglia.y-1.),e=log(48000./cuneo.z+1.),r=cuneo.z*(exp(q*e)-1.);
 vec2 l=apice+r*vec2(cos(a),sin(a));x0=l+cam.xz;pos=vec3(l.x,quota(x0)-cam.y,l.y);pos.y-=dot(l,l)/(2.*6371000.);gl_Position=VP*vec4(pos,1);}`;
export const F_TERRA = LUCE + CAMPI + `in vec3 pos;in vec2 x0;out vec4 o;uniform sampler2D trama;uniform sampler2DArray mater;uniform sampler2DShadow sm;uniform mat4 ombraVP;uniform vec3 suoloC;uniform float bagnato;uniform vec4 autoO;
float ombraV(vec3 p){vec4 b=ombraVP*vec4(p,1);vec3 z=b.xyz*.5+.5;if(any(lessThan(z,vec3(0)))||any(greaterThan(z,vec3(1))))return 1.;float s=0.;for(int i=0;i<6;i++){float f=float(i)*2.4;s+=textureLod(sm,vec3(z.xy+vec2(cos(f),sin(f))*.0011*sqrt(float(i)/6.),z.z-.0012),0.);}return mix(s/6.,1.,smoothstep(.40,.5,max(abs(z.x-.5),abs(z.y-.5))));}
void main(){float D=length(pos);vec3 V=-pos/D;W=pos+cam;vec2 p=x0;float px=D/900.;
 vec4 t1=texture(trama,p/3.1),t2=texture(trama,p.yx/11.7+.3),t3=texture(trama,p/173.),t4=texture(trama,p.yx/1130.+.17),t0=texture(trama,p/.83);
 vec4 me=textureLod(trama,vec2(.5),10.);t1=mix(me,t1,smoothstep(.04,.008,px));t0=mix(me,t0,smoothstep(.012,.003,px));t2=mix(me,t2,smoothstep(.16,.04,px));vec4 st=strada(p),ce=cella(p),da=danno(p),ai=aia(p+(t2.ab-.5)*9.);int k=int(ce.r*255.+.5);float r=clamp(t3.a*.6+t4.a*.6-.1+(ce.g-.5)*.5,0.,1.);
 vec3 suo=suoloC*(.62+.6*t2.a+.35*(t0.g-.4));vec3 al=k==3?suo:colT(k,r);vec2 gn=(t1.ga-.5);float ril=.5,erba=k==3?0.:1.;
 // filari e solchi, finché il pixel li distingue
 float u=ce.b>.5?p.x:p.y,pas=k==3?.95:k==2?.76:k==4?.5:0.;float ott=k==3||k==4?1.:.8;
 if(pas>0.){float w=smoothstep(.45,.12,px/pas),q=sin(u/pas*6.28318)*.5+.5;al=mix(al*(k==2?.86:1.),mix(k==2?suo:al*.62,al*1.12,smoothstep(.25,.75,q)),w*ott);}
 // passate della macchina, visibili da lontano
 {float w=smoothstep(4.5,1.2,px);al*=1.-.13*w*smoothstep(.93,.97,abs(fract(u/18.)-.5)*2.)*(k==0||k==5?0.:1.);}
 al*=.74+.36*t2.a+.24*t4.b;if(k==0||k==5)al=mix(al,al*vec3(1.35,1.12,.8),smoothstep(.5,.8,t3.b));
 // onde del vento sull'erba e sul grano, a due fasi
 vec3 v=vento(vec3(p.x,2.,p.y));float vs=length(v.xz);if(erba>0.){float n=0.;for(int i=0;i<2;i++){float q=tI.w*.4+.5*float(i),a=fract(q);n+=(1.-abs(2.*a-1.))*texture(trama,(p-v.xz*(a-.5)*2.1)/vec2(74.)+floor(q)*.37).a;}al*=1.+(n-.5)*1.25*smoothstep(3.,14.,vs)*(k==1||k==5?1.25:.75);}
 // ghiaia: sassi e polvere fine, in due misure
 vec4 gh=texture(mater,vec3(p*.62,1.)),g2=texture(mater,vec3(p.yx*1.9+.3,1.));float ghi=mix(1.,(.50+.80*gh.b)*(.72+.52*g2.b),smoothstep(.05,.008,px))*(.86+.28*t1.a);
 // margini, fossi, aie
 float bo=st.x-(st.y>.5?4.:3.3)+(t1.a-.5)*1.1,fo=smoothstep(9.5,6.5,st.x+(t2.a-.5)*3.);al=mix(al,colT(5,t2.a)*(.75+.5*t1.a),fo);erba=max(erba,fo);
 al=mix(al,colT(0,t2.a)*vec3(1.0,1.0,.84),ai.b);al=mix(al,mix(suo*1.35,vec3(.27,.24,.20),.55)*(.75+.40*t2.a)*ghi,smoothstep(.35,.62,ai.r+(t1.a-.5)*.3));al*=1.-.62*ai.a;erba*=1.-ai.r;
 // traccia del tornado: raccolto steso, poi suolo scoperto
 float ste=smoothstep(.24,.44,da.r)*erba,sco=smoothstep(.15,.95,da.g+(t2.a-.5)*.5+(t1.r-.5)*.2);vec2 dv=normalize(da.ba-.5+1e-4);float str=texture(trama,vec2(dot(p,dv)/31.,dot(p,vec2(-dv.y,dv.x))/2.3)).a;
 al=mix(al,al*vec3(1.22,1.13,1.0)*(.55+.95*str),ste*(1.-fo*.5));al=mix(al,suo*(.75+.6*str),sco*(1.-ai.a));
 // strade
 float spec=0.,rug=.9;vec3 n=normalize(vec3(-dqx(p)+gn.x*.35*ril*smoothstep(3.,.3,px),1.,-dqz(p)+gn.y*.35*ril*smoothstep(3.,.3,px)));
 float inS=smoothstep(.25,-.05,bo);if(inS>0.){vec3 as;if(st.y>.5){as=vec3(.066,.063,.058)*(.72+.45*t2.a+.42*(t0.g-.35));float x=st.x*st.w;as=mix(as,as*.68,smoothstep(.55,.15,abs(abs(st.x-1.75)-.75))*.55);float cr=smoothstep(.62,.75,texture(trama,p/6.3).r);as*=1.-.55*cr*smoothstep(.12,.02,px);
   float us=.62+.5*smoothstep(.3,.6,t1.a);float gi=smoothstep(.075+px,.045,abs(x-.11))*step(fract(st.z/12.2),.27)+smoothstep(.075+px,.045,abs(x+.11));float bi=smoothstep(.075+px,.045,abs(st.x-3.35));as=mix(as,vec3(.52,.33,.03)*us,clamp(gi,0.,1.)*.85*min(1.,.10/px));as=mix(as,vec3(.52)*us,bi*.8*min(1.,.08/px));spec=(.5+bagnato)*mix(.12,1.,exp(-D/260.));rug=mix(.62,.16,bagnato*smoothstep(.35,.7,t3.a+.25*t2.a));n=normalize(mix(n,vec3(0,1,0),.7));}
  else{as=mix(suo*1.5,vec3(.31,.275,.225),.55)*(.72+.46*t2.a)*ghi;n=normalize(n+vec3(gh.x-.5,0,gh.y-.5)*1.1*smoothstep(.03,.004,px));float so=smoothstep(.55,.1,abs(st.x-.85));as*=1.-.25*so;as=mix(as,al,smoothstep(.45,.05,st.x)*.35*smoothstep(.4,.7,t2.a));}al=mix(al,as,inS);}
 float so=ombraN(W)*ombraV(pos);vec3 S=luceSole*so;float nl=max(dot(n,sole),0.);
 // l'erba riflette e lascia passare la luce anche in controluce
 float ca=erba*(1.-inS);float con=pow(max(dot(-V,sole),0.),4.);vec3 dir=S*(nl/3.14159*mix(1.,.8,ca)+ca*(.05+.30*con)*.32);vec2 ad=p-autoO.xy,al2=vec2(dot(ad,autoO.zw),dot(ad,vec2(-autoO.w,autoO.z)));float ao=1.-.82*smoothstep(1.35,.45,length(max(abs(al2)-vec2(1.9,.45),0.)));float vi=ca*smoothstep(30.,5.,D);al=mix(al,vec3(.150,.118,.070)*(.45+.9*t0.g)*(.6+.8*t1.a),vi*.62);dir*=1.-.55*vi;vec3 A=amb(n)*TERRENO*(1.-.22*ca-.40*vi)*ao;vec3 c=al*(A+dir);
 if(spec>0.&&inS>0.){vec3 h=normalize(V+sole),R=reflect(-V,n);R.y=abs(R.y)+.01;float nv=max(dot(n,V),.03),F=.04+.96*pow(1.-nv,5.)*(1.-rug*.8);c+=cieloL(normalize(R),rug*7.)*F*inS*spec*ao;float a2=rug*rug*rug*rug,nh=max(dot(n,h),0.),dd=nh*nh*(a2-1.)+1.;c+=S*nl*a2/(3.14159*dd*dd)*F*inS*.25/max(nv,.1);}
 vec3 fd=foschia(-V);float f=1.-exp(-3.912*D/visib);o=vec4(mix(c,fd,f),1);}`;

// Fili d'erba attorno alla camera, in tre anelli sempre più radi e larghi, piegati dal vento calcolato in quel punto
// anello: raggio interno, raggio esterno, larghezza, mezzo lato del quadrato; avanti: centro del quadrato davanti alla camera
export const V_ERBA = LUCE + CAMPI + `uniform mat4 VP;uniform vec4 anello;uniform vec2 avanti;uniform sampler2D trama;out vec3 col,pos,nor;out vec2 so;
float h1(float x){uint n=floatBitsToUint(x+1.5);n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;n^=n>>16;return float(n>>8)/16777216.;}
void main(){int id=gl_InstanceID,v=gl_VertexID%7,b=gl_VertexID/7;float fi=float(id),hs=anello.w,larga=anello.z;vec2 a=vec2(h1(fi),h1(fi+.37)),ce0=cam.xz+avanti,p=ce0+(fract(a-ce0/(2.*hs))-.5)*2.*hs;gl_Position=vec4(9,9,9,1);float dl=length(p-cam.xz),caso=h1(fi+.61);
 if(caso>1.-smoothstep(.72,1.,dl/anello.y)||caso<1.-smoothstep(.70,1.,dl/max(anello.x,.01)))return;vec4 q4=VP*vec4(p.x-cam.x,quota(p)-cam.y+.3,p.y-cam.z,1);if(abs(q4.x)>q4.w*1.05+1.5||q4.w<-1.)return;
 vec2 g0=vec2(h1(fi+float(b)*3.1+.7),h1(fi+float(b)*5.3+.2));float r3=h1(fi*1.7+float(b)*7.7+.4);p+=(g0-.5)*.16*(.6+larga);vec4 ce=cella(p),st=strada(p),ai=aia(p),da=danno(p);int k=int(ce.r*255.+.5);
 float H=k==0?.26:k==1?.78:k==2?.32:k==3?0.:k==4?.15:.55;vec3 c=colT(k,ce.g);float fo=smoothstep(9.5,6.5,st.x);if(fo>.4){H=.5;c=colT(5,g0.x);k=5;}if(st.x<4.5+.5*g0.x)H=0.;vec4 zo=textureLod(trama,p/7.3,3.),z2=textureLod(trama,p/1.9,3.);
 if(ai.r>(larga>2.?.20:.22+.5*g0.y))H=0.;else if(ai.b>.3){H=.085+.12*zo.a*z2.a+.10*smoothstep(.35,.0,ai.a)*smoothstep(.55,.75,zo.b);c=colT(0,zo.b);k=0;}
 if(k==2){float u=ce.b>.5?p.x:p.y;if(sin(u/.76*6.28318)<.1)H=0.;}H*=1.-smoothstep(.2,.8,da.g);if(H<=0.)return;H*=(.55+.75*g0.y)*(.72+.56*z2.a);
 // spighe e steli secchi fra i verdi
 bool spiga=(k==0||k==5)&&r3>.982;bool secco=r3<.13&&k!=1&&k!=4&&k!=2;if(spiga)H*=1.55;
 vec3 vv=vento(vec3(p.x,H,p.y));float s=length(vv.xz);vec2 di=vv.xz/max(s,.01);float on=0.;for(int i=0;i<2;i++){float q=tI.w*.4+.5*float(i),e=fract(q);on+=(1.-abs(2.*e-1.))*textureLod(trama,(p-vv.xz*(e-.5)*2.1)/74.+floor(q)*.37,0.).a;}
 float gu=s*(.55+.95*on)*(1.+.18*sin(tI.w*(9.+7.*g0.x)+fi)),pi=atan(gu*gu/(k==1?150.:210.))*.95;vec2 dd=normalize(da.ba-.5+1e-4);float ste=smoothstep(.24,.44,da.r);pi=mix(pi,1.45,ste);di=normalize(mix(di,dd,ste)+1e-4);
 float y=v==6?1.:float(v/2)/3.,lt=v==6?0.:float(v&1)*2.-1.,an=g0.x*6.283,pr=spiga?(v>3?1.9:.42):(1.-y*y*.62),w=(k==1?.0022:k==2?.0075:.0021+.0016*g0.y)*larga*pr+dl*.00022;vec2 e=vec2(cos(an),sin(an)),pe=e.yx*vec2(1,-1);float cur=(.12+.75*r3*r3)*(spiga?.25:1.);vec2 cu=pe*cur*H*y*y;
 float t=pi*y;vec3 q=vec3(0,H*y*cos(t*.8)*(1.-.35*cur*y),0);q.xz=cu+di*H*y*sin(t);vec3 tg=normalize(vec3(pe*2.*cur*y+di*sin(t)*1.2,1.).xzy),la=vec3(e.x,0,e.y);nor=normalize(cross(la,tg))+la*lt*.55;q.xz+=e*lt*w;vec3 P=vec3(p.x,quota(p)-.01,p.y)+q-cam;pos=P;W=P+cam;
 if(k==1&&y>.68)c*=vec3(1.18,1.12,1.0);if(secco)c=mix(c,vec3(.25,.205,.115),larga>1.5?.5:.8);if(spiga)c=mix(c,vec3(.25,.19,.11),y);float t2=h1(fi*.7+float(b)+.3);c*=mix(vec3(1.09,1.04,.82),vec3(.80,.98,.96),zo.b*.6+t2*.4)*(.72+.56*t2);c=mix(c,vec3(.17,.14,.080),.6*(1.-smoothstep(0.,.35,y))*(k==2?.2:1.));
 col=c*(1.+(on-.5)*.9*smoothstep(3.,14.,s));so=vec2(y,smoothstep(1.,.25,ai.a));gl_Position=VP*vec4(P,1);}`;
export const F_ERBA = LUCE + `in vec3 col,pos,nor;in vec2 so;out vec4 o;uniform sampler2DShadow sm;uniform mat4 ombraVP;uniform float bagnato;
void main(){W=pos+cam;float D=length(pos);vec3 V=-pos/D,n=normalize(nor);if(dot(n,V)<0.)n=-n;vec4 b=ombraVP*vec4(pos,1);vec3 z=b.xyz*.5+.5;float q=1.;if(all(greaterThan(z,vec3(0)))&&all(lessThan(z,vec3(1))))q=textureLod(sm,vec3(z.xy,z.z-.001),0.);
 // lontano la normale del singolo filo si perde nella media del prato
 vec3 N=normalize(mix(n,vec3(0,1,0),mix(.35,.8,smoothstep(8.,40.,D))));float ao=mix(.42,1.12,smoothstep(0.,.8,so.x))*mix(.6,1.,so.y);vec3 S=luceSole*ombraN(W)*q*mix(.45,1.,so.x);float nl=max(dot(N,sole),0.),con=pow(max(dot(-V,sole),0.),4.);
 vec3 h=normalize(V+sole);float ru=mix(.42,.26,bagnato),fr=.04+.5*pow(1.-max(dot(n,V),0.),5.),sp=pow(max(dot(n,h),0.),2./(ru*ru*ru*ru)*.06+6.);
 vec3 A=amb(N)*TERRENO;vec3 c=col*(A*ao+S*(nl*.9/3.14159+max(dot(-N,sole),0.)*.16+(.03+.30*con)*.30*so.x)+A*vec3(1.05,1.12,.55)*.22*so.x*max(0.,dot(-n,vec3(0,1,0))+.6));
 c+=(cieloL(normalize(reflect(-V,n)*vec3(1,0,1)+vec3(0,abs(reflect(-V,n).y)+.05,0)),7.)*fr*.55*ao+S*sp*fr*1.6)*so.x*smoothstep(60.,10.,D);
 float f=1.-exp(-3.912*D/visib);o=vec4(mix(c,foschia(-V),f),1);}`;

// ---------- Oggetti: tutto è un'istanza (3 righe di matrice, tinta) ----------
export const V_OGG = GLSL_VENTO + `layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 c;layout(location=3) in vec4 m;layout(location=4) in vec4 r0;layout(location=5) in vec4 r1;layout(location=6) in vec4 r2;layout(location=7) in vec4 ti;
uniform mat4 VP;uniform vec3 cam;uniform float albero;out vec3 pos,nor,loc,norL;out vec4 col;flat out vec4 mat;flat out vec3 A0,A1,A2;out float par;
void main(){vec3 q=p;vec3 s2=vec3(dot(vec3(r0.x,r1.x,r2.x),vec3(r0.x,r1.x,r2.x)),dot(vec3(r0.y,r1.y,r2.y),vec3(r0.y,r1.y,r2.y)),dot(vec3(r0.z,r1.z,r2.z),vec3(r0.z,r1.z,r2.z)));
 vec3 w=vec3(dot(r0,vec4(q,1)),dot(r1,vec4(q,1)),dot(r2,vec4(q,1)));vec3 k=n/max(s2,1e-8);nor=vec3(dot(r0.xyz,k),dot(r1.xyz,k),dot(r2.xyz,k));vec3 ms=sqrt(max(s2,1e-10));loc=p*ms;norL=n/ms;A0=vec3(r0.x,r1.x,r2.x)/ms.x;A1=vec3(r0.y,r1.y,r2.y)/ms.y;A2=vec3(r0.z,r1.z,r2.z)/ms.z;par=m.z>9.5&&m.z<10.5?m.y:ti.a;
 if(albero>.5&&ti.a>=0.){vec3 v=vento(vec3(r0.w,9.,r2.w));float s=length(v.xz),h=loc.y,g=1.+.22*sin(tI.w*2.1+r0.w)+.10*sin(tI.w*5.3+r2.w+h),b=min(.62,s*s*.00016*g);w.xz+=v.xz/max(s,.1)*b*h*h*.055;w.y-=b*b*h*h*.035;if(m.z>9.5&&m.z<10.5)w+=.05*min(1.6,s*.07)*sin(tI.w*(7.+4.*fract(p.x*7.))+p*5.);if(m.z>9.5&&m.z<10.5&&fract(c.r*937.1+c.g*613.7)>ti.a)w=vec3(r0.w,-50.,r2.w);}
 pos=w-cam;col=vec4(c.rgb*ti.rgb,c.a);mat=m;if(ti.a<-.5||(ti.a<.5&&m.z<.5&&m.w>.99&&m.x==.8)){float k=floor(.5-ti.a);if(k==20.){mat=vec4(m.xyz,(ti.a+k)*2.5);col.rgb=mix(c.rgb,c.rgb*ti.rgb,c.a);}else mat=vec4(k==3.||k==19.?.45:k==9.?.4:k==5.?.06:k==0.?.6:.86,k==3.||k==19.?.55:k==9.?.75:0.,k,(ti.a+k)*2.5);}gl_Position=VP*vec4(pos,1);}`;
export const F_OMBRAOGG = `uniform sampler2DArray fogl;in vec4 col;flat in vec4 mat;in vec3 loc,pos,nor;in float par;void main(){if(mat.z>9.5&&mat.z<10.5){if(texture(fogl,vec3(col.a,1.-par,mat.x)).a<.40)discard;}}`;
export const F_OGG = LUCE + GLSL_QUOTA + `float hs(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
in vec3 pos,nor,loc,norL;in vec4 col;flat in vec4 mat;flat in vec3 A0,A1,A2;in float par;out vec4 o;uniform float vetri;uniform sampler2DArray fogl;uniform float a2c;uniform sampler2DShadow sm;uniform mat4 ombraVP;uniform sampler2D trama;uniform sampler2DArray mater;uniform float bagnato,luciV,dentro;
vec4 tri(float s,float l,vec3 w,out vec3 dn){vec3 p=loc*s;vec4 a=texture(mater,vec3(p.zy,l)),b=texture(mater,vec3(p.xz,l)),c=texture(mater,vec3(p.xy,l));dn=vec3(0,a.y-.5,a.x-.5)*2.*w.x+vec3(b.x-.5,0,b.y-.5)*2.*w.y+vec3(c.x-.5,c.y-.5,0)*2.*w.z;return a*w.x+b*w.y+c*w.z;}
void main(){W=pos+cam;vec3 N=normalize(nor),V=normalize(-pos),G=N;int id=int(mat.z+.5);vec3 al=col.rgb;float ru=mat.x,me=id==10?0.:mat.y,D=length(pos),px=D/900.,caso=mat.w,emi=0.,tra=0.,alfa=1.;
 // dall'abitacolo: niente vetri davanti agli occhi, montanti e tetto con il rivestimento scuro
 if(dentro>.5){if(id==13)discard;if(id==12&&loc.y>1.16&&loc.x<1.2&&D<4.){id=17;al=vec3(.045,.046,.048);ru=.9;me=0.;}}
 float occ=1.;
 if(vetri>.5&&id!=13||vetri<.5&&id==13)discard;
 if(id==12&&loc.y<1.24&&abs(loc.z)<.975&&loc.x>-2.49&&loc.x<1.14&&(dot(norL,vec3(0,loc.y-.75,loc.z))*dot(norL,vec3(dot(V,A0),dot(V,A1),dot(V,A2)))<0.||loc.y>1.10&&abs(loc.z)<.88&&norL.y>.3)){id=17;al=vec3(.010);ru=1.;me=0.;}
 if(id==10){vec2 uv=vec2(col.a,1.-par),dd=fwidth(uv)*512.;vec4 f=texture(fogl,vec3(uv,mat.x));float a=f.a*(1.+.24*log2(max(max(dd.x,dd.y),1.)));alfa=clamp((a-.45)/max(fwidth(a),.10)+.5,0.,1.);if(alfa<(a2c>.5?.06:.5))discard;
  vec3 T=normalize(cross(N,vec3(.13,.98,.11))),B=cross(N,T);N=normalize(N+(T*(f.g-.5)+B*(f.b-.5))*1.7);al*=.40+1.28*f.r;occ=mat.w*(.55+.75*f.r);ru=.50;tra=.42;}
 else{// i disegni seguono gli assi del pezzo, non quelli del mondo
 float ver=dot(N,V)<0.&&id!=13?-1.:1.;if(id==13&&dot(N,V)<0.)ver=-1.;N=normalize(norL)*ver;vec3 Vl=vec3(dot(V,A0),dot(V,A1),dot(V,A2));
 vec3 dn;vec3 an=abs(N);vec3 w=pow(an,vec3(4));w/=w.x+w.y+w.z;
 // coordinate della faccia, in metri
 vec2 q=an.y>.6?loc.xz:vec2(an.x>an.z?loc.z:loc.x,loc.y);
 // quanto si distingue un disegno a questa distanza e con questo scorcio
 vec2 fq=max(vec2(px),fwidth(q));float su=W.y-quota(W.xz);
 if(id==1){// doghe sovrapposte: labbro in ombra, giunti, vernice che si consuma
  vec4 t=tri(.45,3.,w,dn),t2=tri(.30,0.,w,dn);float g=q.y/.125,l=fract(g),i=floor(g),k=smoothstep(.42,.10,fq.y/.125),x=q.x/3.1+hs(vec2(i,caso*9.)),h=hs(vec2(i,floor(x)+caso*3.));al*=mix(1.,.90+.16*h,k)*(.90+.16*t2.a);
  float lw=max(.11,1.6*fq.y/.125),la=smoothstep(0.,lw,min(l,1.-l+lw*.45));al*=mix(.94,mix(1.,.50+.52*la,min(1.,.16/lw)),k);al*=1.-.45*k*smoothstep(.006,.0,abs(fract(x)-.5)*3.1-1.546)*0.;N=normalize(N+vec3(0,-.22,0)*k*(1.-smoothstep(0.,.14,l))+vec3(0,.05,0)*k-dn*.035);
  float us=smoothstep(.60,.80,t.a*.55+t2.a*.35+.30*smoothstep(1.6,.2,su)*t.b+.10*h);al=mix(al,vec3(.27,.245,.215)*(.55+.7*t.b),us*.62*k);al*=mix(vec3(.62,.58,.50),vec3(1),smoothstep(.0,1.5,su+(t.a-.5)*1.4));ru=mix(.55,.85,us);}
 else if(id==2){// tegole d'asfalto: file sfalsate, granelli, colature scure
  vec2 g=an.x>.3||an.z>.3?vec2((an.x>an.z?loc.z:loc.x)/.33,length(vec2(loc.y,an.x>an.z?loc.x:loc.z))/.145):vec2(loc.z/.33,loc.x/.145);vec2 fg=max(vec2(px)/vec2(.33,.145),fwidth(g));float rg=floor(g.y);g.x+=.5*mod(rg,2.)+hs(vec2(rg,3.))*.2;float h=hs(floor(g)+floor(caso*31.)),k=smoothstep(.6,.12,fg.y);vec4 t=tri(1.6,1.,w,dn),t2=tri(.16,0.,w,dn);
  al*=mix(1.,.72+.5*h,k)*(.72+.42*t.b)*(.74+.5*t2.a);al*=1.-k*(.55*smoothstep(.16,.0,fract(g.y))+.35*smoothstep(.04,.0,min(fract(g.x),1.-fract(g.x)))*step(.35,h));N=normalize(N-dn*.30*k);ru=.93;}
 else if(id==3){vec2 u2=vec2(loc.z,loc.x)/.23;float u=an.x>an.z?u2.x:u2.y;if(an.y>.9)u=u2.y;float k=smoothstep(.5,.12,max(px/.23,fwidth(u)));vec3 e=an.x>an.z?vec3(0,0,1):vec3(1,0,0);float ph=fract(u)-.5,rib=smoothstep(.5,.36,abs(ph))*1.;vec4 t=tri(.22,0.,w,dn);vec4 t2=tri(.5,3.,w,dn);N=normalize(N+e*k*sign(ph)*smoothstep(.20,.10,abs(abs(ph)-.12))*.55-dn*.05);al*=(.70+.44*t.a)*(1.-.25*k*smoothstep(.10,.22,abs(ph)));
  float gi=an.y>.3?loc.x:loc.y;float r=smoothstep(.60,.84,t.a*.50+t2.b*.40+.18*caso+.10*smoothstep(.06,.0,abs(fract(gi/.9)-.5)*.9));al=mix(al,vec3(.17,.070,.030)*(.7+.6*t2.b),r*.80);me*=1.-r;ru=mix(ru+.12*t.a,.88,r);}
 else if(id==19){// lamiera ondulata per il lungo, con giunti imbullonati
  float u=loc.y/.105,k=smoothstep(.5,.12,max(px/.105,fwidth(u))),an2=atan(loc.z,loc.x)*3.3/2.4+floor(loc.y/1.15+50.)*.5,ju=abs(fract(an2)-.5)*2.4;vec4 t=tri(.2,0.,w,dn),t2=tri(.5,3.,w,dn);N=normalize(N+vec3(0,1,0)*cos(u*6.283)*.55*k-dn*.05);al*=(.74+.40*t.a)*(1.-.18*k*(.5+.5*sin(u*6.283)))*(.90+.18*hs(vec2(floor(an2),floor(loc.y/1.15+50.)+caso*7.)));float kk=smoothstep(.05,.006,px);al*=1.-.35*kk*smoothstep(.03,.0,ju);float r=smoothstep(.72,.92,t.a*.55+t2.b*.45+.25*smoothstep(.10,.0,ju)*t2.a);al=mix(al,vec3(.18,.080,.035),r*.7);me*=1.-r;ru=mix(ru+.10*t.a,.88,r);}
 else if(id==4){// assi verticali: venature, fessure, vernice sbiadita dal sole e dalla pioggia
  vec4 t=tri(.35,3.,w,dn),t2=tri(.17,0.,w,dn);float l=fract(q.x/.19),h=hs(vec2(floor(q.x/.19)+floor(caso*97.),1.)),k=smoothstep(.5,.12,fq.x/.19);al*=(.74+.42*mix(.5,h,k))*(.66+.60*t.b);al=mix(al,vec3(dot(al,vec3(.4,.4,.2)))*vec3(1.12,1.02,.95),.10+.28*t2.a*h);al*=1.-.80*k*smoothstep(.055,.0,min(l,1.-l));
  float us=smoothstep(.62,.86,t.b*.42+t2.a*.38+.42*smoothstep(1.5,.0,su)*(.5+h)+.10*h);al=mix(al,vec3(.235,.215,.190)*(.45+.85*t.b),us*.75);al*=mix(vec3(.66,.60,.52),vec3(1),smoothstep(0.,1.,su+(t2.a-.5)));N=normalize(N-dn*.26);ru=.9;}
 else if(id==5){// vetro di casa: stanza buia, tende, a volte una lampada; sopra, il riflesso
  float ha=hs(floor(W.xz*.7+vec2(W.y*.4))),hb=caso;vec3 tv=vec3(Vl.z,Vl.y,max(Vl.x,.2));vec2 z=loc.zy-tv.xy/tv.z*.10;float ap=.13+.20*hb,la=smoothstep(ap+.02*sin(z.y*5.),ap-.03,abs(z.x))*step(.18,hb),pie=.70+.30*sin(z.x*95.+3.*sin(z.y*2.));
  float ve=hb>.62?smoothstep(.10,.13,z.y):0.;vec3 tenda=vec3(.42,.40,.35)*pie;al=mix(tenda,vec3(.020,.020,.020),la);al=mix(al,vec3(.36,.34,.29)*(.88+.12*step(.5,fract(z.y/.045))),ve);if(hb<=.18)al=vec3(.018);emi=step(.80,fract(hb*7.31))*(.16+.5*(1.-la));tra=0.;ru=.05;me=0.;al*=.55;N=normalize(N+(texture(trama,loc.zy*.35+hb).rga-.5)*.018);}
 else if(id==6){vec4 t=tri(.6,1.,w,dn),t2=tri(.15,0.,w,dn);al*=(.66+.4*t.a)*(.75+.45*t2.a);al*=mix(vec3(.60,.56,.48),vec3(1),smoothstep(0.,.5,su));N=normalize(N-dn*.10);}
 else if(id==21){// silo di doghe in cemento cerchiate
  float an2=atan(loc.z,loc.x)*2.3/.27,l=fract(an2),r=loc.y/.75+.5*mod(floor(an2),2.),k=smoothstep(.05,.008,px),k2=smoothstep(.14,.03,px);vec4 t=tri(.5,1.,w,dn),t2=tri(.12,3.,w,dn);al*=(.72+.36*t.a)*(.62+.62*t2.a)*(1.+.14*k2*(hs(vec2(floor(an2),floor(r)))-.5));al*=1.-.45*k*smoothstep(.05,.0,min(l,1.-l))-.35*k*smoothstep(.012,.0,min(fract(r),1.-fract(r)));N=normalize(N-dn*.10);float c=abs(fract(loc.y/.42)-.5)*.42,kc=smoothstep(.09,.02,px);al=mix(al,vec3(.20,.17,.15),kc*smoothstep(.014,.008,c));al*=1.-.30*kc*smoothstep(.05,.0,c-.012)*step(fract(loc.y/.42),.5);}
 else if(id==7||id==18){vec2 m=id==7?vec2(.215,.075):vec2(.40,.20);vec2 g=q/m;g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g);float h=hs(floor(g)+floor(caso*13.)),k=smoothstep(.5,.12,max(fq.y/m.y,fq.x/m.x)),ma=id==7?.010:.007,mo=max(smoothstep(ma,ma*.5,min(f.x,1.-f.x)*m.x),smoothstep(ma,ma*.5,min(f.y,1.-f.y)*m.y));vec4 t=tri(.8,1.,w,dn);al*=(id==7?.62+.65*h:.82+.28*h)*(.7+.5*t.a);al=mix(al,id==7?vec3(.33,.31,.28):al*.55,mo*k);N=normalize(N-dn*.14);al*=mix(vec3(.55,.52,.44),vec3(1),smoothstep(-.05,.6,su+(t.a-.5)*.5));}
 else if(id==9){vec4 t=tri(.4,0.,w,dn);al*=.75+.4*t.a;ru+=.18*t.b;N=normalize(N-dn*.04);}
 else if(id==8){vec4 t=tri(2.,1.,w,dn);al*=.8+.4*t.a;N=normalize(N-dn*.1);al=mix(al,vec3(.13,.085,.055),.35*t.b);}
 else if(id==11){vec4 t=tri(.7,3.,w,dn);al*=.5+.9*t.b;N=normalize(N-dn*.5);ru=.95;}
 else if(id==15){// paglia pressata: steli in tutti i versi
  vec3 d2;vec4 t=tri(1.3,3.,w,dn),t2=tri(.4,1.,w,d2);float a=texture(mater,vec3(q.yx*1.7+.4,3.)).b,b=texture(mater,vec3((q+q.yx*vec2(1,-1))*1.1,3.)).b;float s=max(t.b,max(a,b));al*=(.16+1.15*s)*(.70+.5*t2.a);N=normalize(N-dn*.55-d2*.15);ru=.95;}
 else if(id==0){vec4 t=tri(.5,0.,w,dn);vec4 t2=tri(.35,3.,w,dn);al*=(.84+.26*t.a)*(.90+.18*t2.a);N=normalize(N-dn*.03);ru=mix(ru,.75,t.b*.3);if(mat.x>.5&&col.g>.3){al=mix(al,vec3(.27,.245,.215)*(.5+.8*t2.b),.55*smoothstep(.66,.82,t2.a*.5+t.a*.4+.25*smoothstep(1.2,.1,su)));al*=mix(vec3(.70,.66,.58),vec3(1),smoothstep(-.1,.7,su));}}
 else if(id==12){// vernice con fango lanciato dalle ruote
  vec4 t=tri(.6,0.,w,dn);vec4 f=tri(.23,3.,w,dn);float fa=smoothstep(1.05,.28,loc.y+(f.b-.5)*.55)*(.35+.75*t.a);fa=max(fa,.10*t.a);
  // fessure fra i pannelli: porte, cofano, portellone, sportello del carburante
  float g=1.;vec3 l=loc;if(abs(l.z)>.72&&l.y<1.125&&l.y>.47){float a=min(abs(l.x-1.06),min(abs(l.x+.06),abs(l.x+1.02-.22*smoothstep(.95,.50,l.y))));if(l.x<1.1&&l.x>-1.08)a=min(a,abs(l.y-.50));g=min(g,a);g=min(g,abs(length(l.xy-vec2(-2.02,.95))-.085));}
  if(N.y>.55&&l.y<1.2&&l.x>1.0){g=min(g,abs(l.x-2.40));if(l.x<2.42)g=min(g,abs(abs(l.z)-(.80-.05*(l.x-1.1))));}if(N.x<-.6&&l.y<1.2){g=min(g,abs(abs(l.z)-.70));g=min(g,abs(l.y-.76));}
  float fe=smoothstep(.0055+px,.0020,g)*min(1.,.012/px);
  // scaglie metalliche, polvere e spruzzi asciutti
  float sc=hs(floor(loc.zy*900.)+floor(loc.xx*900.));N=normalize(N+(vec3(sc,fract(sc*7.),fract(sc*13.))-.5)*.018*smoothstep(.004,.001,px));float po=.10+.16*smoothstep(.4,.9,t.a)+.10*max(0.,N.y);al=mix(al,vec3(.17,.105,.062)*(.7+.6*t.a),max(fa*.85,po*.55));ru=mix(ru,.9,fa);me*=1.-fa;al*=1.-.92*fe;ru=mix(ru,.95,fe);}
 else if(id==14){float r=fract(length(loc.zy-vec2(sign(loc.z)*.66,.845))*46.);al*=.55+.45*r;me=.85;ru=.12;}
 else if(id==16){float r=smoothstep(.0,.25,abs(fract(loc.y/.022)-.5));al*=.55+.45*r;ru=.10;if(abs(norL.x)>.5&&loc.x>-2.56||abs(norL.z)>.5&&abs(loc.z)<.75){id=17;al=vec3(.01);}}
 N=normalize(A0*N.x+A1*N.y+A2*N.z);}
 float s=1.;{vec4 b=ombraVP*vec4(pos+G*sign(dot(G,V))*(.02+.05*(1.-abs(dot(G,sole)))),1);vec3 z=b.xyz*.5+.5;if(all(greaterThan(z,vec3(0)))&&all(lessThan(z,vec3(1)))){float g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283;mat2 R=mat2(cos(g),sin(g),-sin(g),cos(g));s=0.;for(int i=0;i<8;i++){float q=sqrt((float(i)+.5)/8.),f=float(i)*2.4;s+=textureLod(sm,vec3(z.xy+R*vec2(cos(f),sin(f))*q*.0011,z.z-.0009),0.);}s/=8.;}}
 vec3 S=luceSole*s*ombraN(W);float nl=max(dot(N,sole),0.),nv=max(dot(N,V),.04);
 vec3 terra=suoloC_()*0.+vec3(.10,.095,.045);
 vec3 A=amb(N)*(N.y>0.?1.:1.+.45*N.y)+terra*amb(vec3(0,1,0))*max(0.,.5-.5*N.y);A*=TERRENO*occ;if(id==17)A*=.35;
 float wet=bagnato*(id==10||id==15?.2:.6);al*=1.-.25*wet;ru=mix(ru,ru*.55,wet);
 vec3 dx=dFdx(N),dy=dFdy(N);float a=ru*ru;a=sqrt(min(1.,a*a+min(.25,.5*(dot(dx,dx)+dot(dy,dy)))));vec3 h=normalize(V+sole),f0=mix(vec3(.04),al,me);float nh=max(dot(N,h),0.),vh=max(dot(V,h),0.),a2=a*a,dd=nh*nh*(a2-1.)+1.;vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
 vec3 c=al*(1.-me)*(A+S*(id==10?vec3(max(0.,dot(N,sole)*.8+.2)*min(1.,occ*1.5))+vec3(1.25,1.2,.45)*tra*(.25+max(dot(-N,sole),0.)+1.6*pow(max(dot(-V,sole),0.),4.))*occ:vec3(nl))/3.14159)+S*nl*F*min(a2/(3.14159*dd*dd),300.)*.5/(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2)+1e-4);
 vec3 r=reflect(-V,N);float ra=sqrt(a);vec4 kr=ra*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a0=min(kr.x*kr.x,exp2(-9.28*nv))*kr.x+kr.y;vec2 br=vec2(-1.04,1.04)*a0+kr.zw;
 vec3 env=mix(cieloL(normalize(vec3(r.x,max(r.y,.01),r.z)),ra*8.),terra*1.6*amb(vec3(0,1,0)),smoothstep(.35*ra+.01,-.35*ra-.03,r.y));if(id==17)env*=.04;if(id==8)env*=.25;if(id==11||id==15)env*=.18;if(id==10)env*=.45*occ;c+=env*(f0*br.x+br.y);
 if(id==12){float fc=.04+.96*pow(1.-nv,5.);vec3 e2=r.y>0.?cieloL(normalize(vec3(r.x,max(r.y,.01),r.z)),1.2):mix(foschia(r)*.6,terra*1.6*amb(vec3(0,1,0)),smoothstep(0.,-.08,r.y));c=mix(c,c*(1.-fc)+e2*fc,.8*(1.-smoothstep(.5,.8,ru)));}
 if(lampo>0.)c+=al*TINTAL*lampo*.5*max(dot(N,normalize(dirLampo+vec3(0,.5,0))),0.);
 if(id==5)c+=al*vec3(1.,.62,.28)*emi*(1.6-1.2*min(1.,luceSole.g*.12));
 if(id==14)c+=al*(.15+luciV*(3.+26.*pow(max(dot(N,V),0.),6.)));if(id==16)c+=al*(.02+max(0.,par)*mix(.5,7.,max(0.,par)));
 if(id==13){// vetro vero: lascia vedere l'abitacolo e riflette il cielo
  float fr=.045+.955*pow(1.-nv,5.);vec3 rv=reflect(-V,N),e2=rv.y>0.?cieloL(normalize(vec3(rv.x,max(rv.y,.01),rv.z)),.8):mix(foschia(rv)*.6,terra*1.6*amb(vec3(0,1,0)),smoothstep(0.,-.08,rv.y));float po=.035*texture(trama,loc.xy*.8+loc.z).a,sc=loc.x<0.?.34:.66;
  // il vetro del lato opposto, visto da dentro, scurisce soltanto
  vec3 gg=cross(dFdx(loc),dFdy(loc)),vl=vec3(dot(V,A0),dot(V,A1),dot(V,A2));if(dot(gg,vl)*dot(gg,loc-vec3(-.6,1.2,0))<0.){o=vec4(0,0,0,sc+.15);return;}o=vec4(e2*fr+S*F*min(a2/(3.14159*dd*dd),300.)*nl*.25+amb(vec3(0,1,0))*po*.5,sc*(1.-fr)*(1.-po));return;}
 float f=1.-exp(-3.912*D/visib);o=vec4(mix(c,foschia(-V),f),alfa);}`.replace('suoloC_()*0.+', '');

// Cavi elettrici e recinti
export const V_FILI = `layout(location=0) in vec3 p;uniform mat4 VP;uniform vec3 cam;out vec3 pos;void main(){pos=p-cam;gl_Position=VP*vec4(pos,1);}`;
export const F_FILI = LUCE + `in vec3 pos;out vec4 o;uniform float altPx;void main(){W=pos+cam;float d=length(pos),a=min(1.,26./d)*.85,f=1.-exp(-3.912*d/visib);o=vec4(mix(vec3(.02)*amb(vec3(0,1,0)),foschia(normalize(pos)),f)*a,a);}`;

// ---------- Particelle ----------
// p: posizione e raggio; c: colore e opacità (negativa = emette luce); v: velocità, seme
export const V_GOCCE = `layout(location=0) in vec4 p;layout(location=1) in vec4 c;layout(location=2) in vec4 v;uniform mat4 VP;uniform float altPx;out vec2 u;out vec4 col;out vec3 pos;out float sem;
void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;u=k;pos=p.xyz;col=c;sem=v.w;vec4 q=VP*vec4(p.xyz,1);vec2 e=k;
 if(q.w>.1&&c.a>0.){vec4 r=VP*vec4(p.xyz+v.xyz*.04,1);vec2 d=r.w>.1?(r.xy/r.w-q.xy/q.w)*vec2(altPx,1.)*q.w:vec2(0);float l=length(d);if(l>1e-4){d/=l;e=d*k.x*(1.+min(l/p.w*.6,2.2))+vec2(-d.y,d.x)*k.y;}}
 gl_Position=q+vec4(e.x*p.w*1.5/altPx,e.y*p.w*1.5,0,0);}`;
export const F_GOCCE = LUCE + `in vec2 u;in vec4 col;in vec3 pos;in float sem;out vec4 o;uniform sampler2D trama;void main(){W=pos+cam;float d=dot(u,u);if(d>1.)discard;if(col.a<0.){o=vec4(col.rgb*-col.a*(exp(-d*6.)-.0025),0);return;}
 float a=col.a*(1.-d)*(1.-d)*(.25+texture(trama,u*.07+sem*3.).a*.6+texture(trama,u*.21+sem*5.).g*.6);a=min(a*smoothstep(.6,3.,length(pos)),1.);float c=max(0.,dot(normalize(pos),sole));vec3 L=col.rgb*(amb(vec3(0,1,0))*2.6+luceSole*ombraN(W)*(.12+.5*pow(c,6.)));float f=1.-exp(-3.912*length(pos)/visib);o=vec4(mix(L,foschia(normalize(pos)),f)*a,a);}`;
export const V_PIOGGIA = `uniform mat4 VP;uniform vec3 camM;uniform vec3 vel;uniform float tempo;out float al;float h1(float x){return fract(sin(x*91.7+3.1)*47453.5453);}
void main(){float id=float(gl_VertexID/2);vec3 b=vec3(26,16,26);vec3 p=vec3(h1(id),h1(id+.3),h1(id+.6))*b;p=mod(p+vel*tempo*(.85+.3*h1(id+.8))-camM,b)-b*.5;float e=float(gl_VertexID&1);p+=vel*.022*e;al=(e*.5+.5)*smoothstep(13.,5.,length(p))*smoothstep(.8,2.,length(p));gl_Position=VP*vec4(p,1);}`;
export const F_PIOGGIA = LUCE + `in float al;out vec4 o;void main(){W=cam;o=vec4(amb(vec3(0,1,0))*1.5*al*.2,al*.12);}`;

// ---------- Occlusione: quanto cielo coprono gli oggetti vicini, letta dalla profondità ----------
const RAGGI = `uniform highp sampler2D prof;uniform mat4 invVP;uniform vec2 piani;
vec3 raggio(vec2 u){vec4 a=invVP*vec4(u*2.-1.,1,1);return a.xyz/a.w;}float lin(float z){return piani.x*piani.y/(piani.y-z*(piani.y-piani.x));}`;
export const F_AO = RAGGI + `uniform float altP;in vec2 uv;out vec4 o;
vec3 punto(vec2 u){return raggio(u)*lin(textureLod(prof,u,0.).r);}
void main(){float z0=textureLod(prof,uv,0.).r,L=lin(z0);if(L>170.){o=vec4(1,L,0,1);return;}vec2 px=1./vec2(textureSize(prof,0));vec3 P=punto(uv),a=punto(uv+vec2(px.x,0))-P,b=P-punto(uv-vec2(px.x,0)),c=punto(uv+vec2(0,px.y))-P,d=P-punto(uv-vec2(0,px.y));
 vec3 x=dot(a,a)<dot(b,b)?a:b,y=dot(c,c)<dot(d,d)?c:d,n=normalize(cross(x,y));if(dot(n,P)>0.)n=-n;float R=.55+.030*L,rs=clamp(R*altP/L,3.*px.y,.16);vec2 asp=vec2(px.x/px.y,1);
 ivec2 q=ivec2(gl_FragCoord.xy)&3;float g=float((q.x*5+q.y*7+q.x*q.y*3)&15)/16.,s=0.;for(int i=0;i<11;i++){float t=(float(i)+g+.2)/11.2,f=(float(i)+g)*2.39996*1.0+g*6.283;vec3 v=punto(uv+vec2(cos(f),sin(f))*asp*rs*t)-P;float vv=dot(v,v),vn=dot(v,n)-.006*L-.01;s+=max(vn,0.)*max(0.,1.-vv/(R*R))/(sqrt(vv)+.02);}
 o=vec4(mix(pow(clamp(1.-s/11.*2.5,0.,1.),1.15),1.,smoothstep(90.,170.,L)),L,0,1);}`;
export const F_AOAPP = RAGGI + `uniform sampler2D A;in vec2 uv;out vec4 o;
void main(){float L=lin(textureLod(prof,uv,0.).r);if(L>170.){o=vec4(1);return;}ivec2 m=textureSize(A,0)-1,c=ivec2(uv*vec2(m+1)-.5);float s=0.,w=1e-4;for(int j=-1;j<3;j++)for(int i=-1;i<3;i++){vec2 t=texelFetch(A,clamp(c+ivec2(i,j),ivec2(0),m),0).rg;float k=max(1e-3,1.-abs(t.g-L)/(.05*L+.05));s+=t.r*k;w+=k;}s/=w;o=vec4(vec3(s,s,s)+vec3(.05,.03,0.)*s*(1.-s),1);}`;
