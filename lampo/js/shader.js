// Shader della scena, nati in Bolide. Origine sotto lo scoppio, y verso l'alto, x est, z sud, metri. La Terra è una sfera vera:
// q è la posizione sul suolo misurata lungo la superficie, e da q si passa ai punti nello spazio.
import { GLSL_CAMPO } from './campo.js';
import { GLSL_MATERIALI } from './motore/materiali.js';

export const COMUNE = `
const float PI=3.14159265,RT=6.371e6;
uniform vec3 uCam,uSole;uniform float uTempo,uNotte;uniform vec4 uLume;uniform vec3 uLumeC;
uniform sampler2D uTras,uCielo;uniform highp sampler3D uRum;uniform vec3 uSh[4];uniform float uAng,uOnda; // angolo di un punto dello schermo, orologio delle onde (tempo guardato: non corre quando la sequenza accelera)
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 r3(vec3 p){return textureLod(uRum,p,0.).rgb;}vec3 rL(vec3 p,float l){return textureLod(uRum,p,l).rgb;}
float sq(float x){return x*x;}
// quota sul livello zero, stabile anche con numeri a 32 bit
float quota(vec3 p){float a=dot(p,p)+2.*RT*p.y;return a/(sqrt(RT*RT+a)+RT);}
float arco(vec3 p){float l=length(p.xz);return RT*atan(l,RT+p.y);}
vec2 sulSuolo(vec3 p){float l=length(p.xz);return l<1.?p.xz:p.xz/l*RT*atan(l,RT+p.y);}
vec3 nelloSpazio(vec2 q,float h){float r=length(q),a=r/RT,s=sin(a),m=sin(a*.5);vec2 d=r>1e-3?q/r:vec2(0.);return vec3(d.x*s*(RT+h),h-2.*m*m*(RT+h),d.y*s*(RT+h));}
vec3 su(vec3 p){return normalize(vec3(p.x,RT+p.y,p.z));}
vec2 sfera(vec3 o,vec3 d,float h){float b=o.y*d.y+dot(o.xz,d.xz)+RT*d.y,c=dot(o,o)+2.*RT*o.y-h*(2.*RT+h),D=b*b-c;if(D<0.)return vec2(1.,-1.);D=sqrt(D);float q=b>0.?-b-D:-b+D;vec2 t=vec2(c/q,q);return t.x<t.y?t:t.yx;}
// luce del sole che arriva a quota h con il sole ad altezza mu (seno)
vec3 trasmissione(float h,float mu){return textureLod(uTras,vec2(.5+.5*sign(mu)*sqrt(min(1.,abs(mu))),sqrt(clamp(h/9e4,0.,1.))),0.).rgb;}
const vec3 SOLE0=vec3(3.3,3.15,3.0);
vec3 soleA(vec3 p){return SOLE0*trasmissione(max(quota(p),0.),dot(su(p),uSole));}
vec3 cieloA(float mu){float k=smoothstep(-.16,.42,mu),c=exp(-sq((mu+.02)/.1));return vec3(.33,.42,.58)*k+vec3(.07,.06,.085)*c+vec3(.0011,.0016,.0028);}
vec3 cielo(vec3 d){return textureLod(uCielo,vec2(atan(d.z,d.x)/(2.*PI)+.5,sqrt(clamp(asin(clamp(d.y,0.,1.))/(PI*.5),0.,1.))*.98+.01),0.).rgb;}
// cielo sfocato per le superfici ruvide, dalle copie ridotte del panorama
vec3 cieloR(vec3 d,float r){return textureLod(uCielo,vec2(atan(d.z,d.x)/(2.*PI)+.5,sqrt(clamp(asin(clamp(d.y,0.,1.))/(PI*.5),0.,1.))*.98+.01),r*5.).rgb;}
// luce diffusa del cielo secondo l'orientamento: armoniche sferiche del panorama, con il verso dell'alto che vale 1
vec3 diffuso(vec3 N){return max(uSh[0]+uSh[1]*N.x+uSh[2]*N.y+uSh[3]*N.z,vec3(.03));}
// riflesso speculare GGX con geometria di Smith e Fresnel di Schlick
vec3 ggx(vec3 N,vec3 V,vec3 L,float r,vec3 F0){vec3 H=normalize(V+L);float a=max(r*r,.002),a2=a*a,nh=max(dot(N,H),0.),nv=max(dot(N,V),.02),nl=max(dot(N,L),0.),d=nh*nh*(a2-1.)+1.;float g=.5/(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2)+1e-5);return (F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.))*min(a2/(PI*d*d),4e3)*g*nl;}
// Corpo nero: T in kelvin, bianco a 6000 K. Tre lunghezze d'onda della legge di Planck.
vec3 calore(float T){return 900.*exp(-vec3(22130.,26160.,31970.)*(1./max(T,300.)-1./6000.));}
// distanze nel canale alfa: logaritmo, perché vanno da un metro a centomila chilometri
float codD(float d){return log2(max(d,.5));}float decD(float a){return exp2(a);}
// irraggiamento della palla di fuoco: uLume.xyz posizione, uLume.w raggio; uLumeC radianza
vec3 lume(vec3 p,vec3 N,float avvolge){vec3 l=uLume.xyz-p;float d2=dot(l,l),d=sqrt(d2);return uLumeC*PI*uLume.w*uLume.w/max(d2,uLume.w*uLume.w)*max(0.,(dot(N,l/d)+avvolge)/(1.+avvolge));}
`;

// Materiale in due numeri da dieci bit: b = riflettenza e ruvidità (negativo per i mezzi), a = quota di sole e quota di palla di fuoco nel colore.
export const MATERIALE = `layout(location=1) out vec4 oM;
vec2 ott(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 p=n.xz;if(n.y<0.)p=(1.-abs(p.yx))*vec2(p.x<0.?-1.:1.,p.y<0.?-1.:1.);return p;}
float lumi(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec4 materia(vec3 N,float rifl,float ruv,float so,float lu,float caso){return vec4(ott(N),floor(clamp(rifl,0.,1.)*63.+caso)*16.+floor(clamp(ruv,0.,1.)*15.+.5),floor(clamp(so,0.,1.)*31.+caso)*32.+floor(clamp(lu,0.,1.)*31.+caso));}
`;

// Polvere dei crolli: uno strato basso che cresce dietro il fronte d'urto e si posa lentamente.
export const POLVERONE = `float gK=0.;uniform vec4 uPolverone; // fronte, raggio dei crolli, tempo, forza
uniform float uPassiP_;vec3 polverone(vec3 c,vec3 P,vec2 q,float alt,float D,vec3 sl,vec3 ci){if(uPolverone.w<=0.)return c;float r=length(q),x=r/uPolverone.y;if(x>1.7||r>uPolverone.x)return c;
 float T=uPolverone.z,e=(uPolverone.x-r)/420.;vec2 u=q/max(r,1.);vec3 n1=r3(vec3((q-u*T*9.)*.00045,T*.004)),n2=r3(vec3((q-u*T*14.)*.0019,T*.011+.4)),n3=r3(vec3((q-u*T*16.)*.0074,alt*.006-T*.02));
 float n=n1.b*.5+n2.b*.3+n3.r*.2,H=(18.+min(e,40.)*5.)*(.35+1.3*n1.b),d=uPolverone.w*smoothstep(1.5,.6,x+(n1.g-.5)*.8)*smoothstep(0.,4.,e)*(.12+.88*exp(-e/13.))*smoothstep(.36,.74,n+.1);
 vec3 V=(uCam-P)/D;float k=1.-exp(-d*.62*(1.-.8*uPassiP_)*exp(-max(alt,0.)/H)*min(1./max(V.y,.12),5.));vec3 a=vec3(.36,.34,.315)*(sl*(.16+.5*max(uSole.y,0.))*(.45+1.1*n)+ci*.62+lume(P+vec3(0.,H,0.),vec3(0.,1.,0.),.5)*.25);gK=clamp(k,0.,.985);return mix(c,a,gK);}
`;

export const TRAS_F = `in vec2 vUv;out vec4 o;const float RT=6.371e6;
void main(){float s=vUv.x*2.-1.,mu=sign(s)*s*s,h=vUv.y*vUv.y*9e4,r=RT+h;float b=r*mu,c=r*r-(RT+1e5)*(RT+1e5),t=-b+sqrt(max(0.,b*b-c));
 float g=b*b-(r*r-RT*RT);vec3 od=vec3(0.);for(int i=0;i<48;i++){float f=(float(i)+.5)/48.,x=t*f*f,w=t*2.*f/48.,k=max(sqrt(r*r+x*x+2.*r*x*mu)-RT,0.);od+=vec3(exp(-k/8e3),exp(-k/1200.),max(0.,1.-abs(k-25e3)/15e3))*w;}
 vec3 T=exp(-vec3(5.8e-6,13.5e-6,33.1e-6)*od.x-4.4e-6*od.y-vec3(.65,1.88,.085)*1e-6*od.z);
 float omb=mu<0.?smoothstep(-6e9,3e9,-g):1.;o=vec4(T*omb,1.);}`;

// Diffusione nell'aria tra due punti del raggio. Usata dal cielo, dal suolo lontano e dalla vista dallo spazio.
const ARIA = `
uniform float uCaligine,uPassiA;
#ifndef VELATO
#define VELATO(p,h) 1.
#endif
vec3 aria(vec3 o,vec3 d,float t1,out vec3 T,float caso){vec2 a=sfera(o,d,9e4);T=vec3(1.);float t0=max(a.x,0.);t1=min(t1,a.y);if(a.y<a.x||t1<=t0)return vec3(0.);
 float N=uPassiA,mu=dot(d,uSole),h0=quota(o),dentro=smoothstep(6e4,2e4,h0),L=t1-t0,od1=0.,od2=0.;vec3 R=vec3(0.),M=vec3(0.),X=vec3(0.),B=vec3(5.8e-6,13.5e-6,33.1e-6);float bM=4e-6*uCaligine;
 for(float i=0.;i<N;i++){float f=(i+caso)/N,g=mix(f,f*f,dentro),w=mix(1.,2.*f,dentro)*L/N;vec3 p=o+d*(t0+L*g);float h=max(quota(p),0.);vec2 e=vec2(exp(-h/8e3),exp(-h/1200.));od1+=e.x*w*.5;od2+=e.y*w*.5;
  vec3 Tv=exp(-B*od1-bM*1.1*od2);od1+=e.x*w*.5;od2+=e.y*w*.5;float ms=dot(su(p),uSole);vec3 s=trasmissione(h,ms)*VELATO(p,h);R+=Tv*s*e.x*w;M+=Tv*s*e.y*w;X+=Tv*(B*e.x+bM*e.y)*w*(cieloA(ms)-vec3(.0011,.0016,.0028));}
 T=exp(-B*od1-bM*1.1*od2);float g=.76,pr=3./(16.*PI)*(1.+mu*mu),pm=3./(8.*PI)*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
 vec3 c=SOLE0*4.*(R*B*pr+M*bM*pm)+X*.55;
 // bagliore della palla di fuoco nell'aria: integrale esatto di 1/d² lungo il raggio
 if(uLumeC.r>.001){vec3 l=uLume.xyz-o;float b=dot(l,d),q=sqrt(max(dot(l,l)-b*b,0.)+uLume.w*uLume.w);float I=(atan((t1-b)/q)+atan((b-t0)/q))/q;float hz=max(quota(o+d*clamp(b,t0,t1)),0.);c+=uLumeC*uLume.w*uLume.w*.25*I*(B*exp(-hz/8e3)+bM*2.*exp(-hz/1200.));}
 return c;}
`;
// Panorama del cielo per i riflessi e per la luce diffusa
export const CIELO_F = COMUNE + ARIA + `in vec2 vUv;out vec4 o;void main(){float a=(vUv.x-.5)*2.*PI,e=vUv.y*vUv.y*PI*.5;vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e)),T;o=vec4(aria(vec3(0.,200.,0.),d,1e8,T,.5)+vec3(.0005,.0007,.0012),1.);}`;

// Forma del suolo: rilievo vero vicino, più il cratere o le onde che dipendono solo dalla distanza dal centro.
export const RILIEVO = `
uniform highp sampler2D uH0,uH1,uH2,uProf;uniform float uBase,uRilievo;uniform vec4 uCrat; // raggio attuale, raggio massimo della tabella, acqua, tempo
float bil(highp sampler2D t,vec2 p){vec2 q=clamp(p*1024.-.5,vec2(0.),vec2(1022.999));ivec2 i=ivec2(q);vec2 f=q-vec2(i);
 return mix(mix(texelFetch(t,i,0).r,texelFetch(t,i+ivec2(1,0),0).r,f.x),mix(texelFetch(t,i+ivec2(0,1),0).r,texelFetch(t,i+ivec2(1,1),0).r,f.x),f.y);}
float suoloNudo(vec2 p){float m=max(abs(p.x),abs(p.y));if(uRilievo<.5||m>49000.)return 0.;float a=smoothstep(7200.,8000.,m),b=smoothstep(18500.,20200.,m),h;
 if(a<1.){h=bil(uH0,p/16384.+.5);if(a>0.)h=mix(h,bil(uH1,p/40960.+.5),a);}
 else if(b<1.){h=bil(uH1,p/40960.+.5);if(b>0.)h=mix(h,bil(uH2,p/98304.+.5),b);}else h=bil(uH2,p/98304.+.5);return (h-uBase)*smoothstep(48500.,40000.,length(p));}
// x scarto di quota, y spessore dei detriti, z calore residuo, w schiuma
vec4 profilo(float r){float u=sqrt(r/uCrat.y)*511.;if(u>=511.)return vec4(0.);int i=int(u);return mix(texelFetch(uProf,ivec2(i,0),0),texelFetch(uProf,ivec2(i+1,0),0),u-float(i));}
float hr(float a){float i=floor(a),f=a-i;f=f*f*(3.-2.*f);return mix(fract(sin(i*127.1)*43758.5),fract(sin((i+1.)*127.1)*43758.5),f);}
// l'orlo non è un cerchio perfetto: varia con l'angolo
float raggio(vec2 q){float r=length(q);if(uCrat.z>.5||uCrat.x<1.)return r;float a=atan(q.y,q.x);a=a<0.?a+6.2831853:a;float n=0.;for(float k=5.;k<50.;k*=2.6){float x=a/6.2831853*k,i=floor(x),f=x-i;f=f*f*(3.-2.*f);n+=(mix(fract(sin(i*127.1+k)*43758.5),fract(sin(mod(i+1.,floor(k)+1.)*127.1+k)*43758.5),f)-.5)*1.6/k;if(k<6.)n*=.9;}
 return r*(1.+n*smoothstep(.3,1.,r/uCrat.x)*smoothstep(5.,1.,r/uCrat.x)*.28);}
// Asperità del cratere: orlo frastagliato, canaloni sulle pareti, gobbe nei detriti
float rugo(vec2 q){float R=uCrat.x,r=length(q);if(uCrat.z>.5||R<2.||r>R*3.4)return 0.;float x=raggio(q)/R,A=min(R*(R<450.?.048:.022),60.)*smoothstep(0.,8.,uCrat.w);vec2 u=r>1.?q/r:vec2(0.),p=q/R;
 float or=(r3(vec3(u*.55,.37)).r-.5)*1.5+(r3(vec3(u*1.9,.81)).g-.5)*.9,g=1.-abs(r3(vec3(u*1.35+(r3(vec3(p*.9,.2)).rg-.5)*.12,x*.12)).b*2.-1.)*1.6,g2=1.-abs(r3(vec3(u*3.7,x*.2+.5)).r*2.-1.)*1.6;
 float go=(r3(vec3(p*.83,.13)).r-.5)*1.3+(r3(vec3(p*2.3+.2,.66)).g-.5)*.9+(r3(vec3(p*6.1+.6,.4)).b-.5)*.4;
 return A*(or*exp(-sq((x-1.)/.13))*.8-(g*.75+g2*.4)*smoothstep(.28,.6,x)*smoothstep(1.02,.85,x)+go*(x>1.?exp(-(x-1.)*1.9)*smoothstep(1.,1.12,x):.35*smoothstep(1.,.9,x)*smoothstep(0.,.3,x)));}
// Acqua sconvolta: creste e lingue dove c'è schiuma, orlo della cavità che non è mai un cerchio liscio
float mosso(vec2 q,float w){float R=uCrat.y/26.,r=length(q),x=r/R;if(w<.003||r<1.)return 0.;vec2 u=q/r,p=q/R;float t=uCrat.w/sqrt(R)*.05;
 float a=r3(vec3(p*.7,t)).b-.5,b=r3(vec3(p*1.9+a*.3,t*1.7+.3)).r-.45,c=r3(vec3(p*5.3+b*.2,t*2.6+.6)).r-.45,l=r3(vec3(u*1.9,x*.22-t)).g-.5;
 return R*min(w,1.)*(a*.085+b*.05+c*.02+l*.05*smoothstep(2.4,1.,x));}
float corona(vec2 q){float R=uCrat.y/26.,r=length(q);vec2 u=r>1.?q/r:vec2(0.);return 1.+((r3(vec3(u*.9,.2)).b-.5)*.9+(r3(vec3(u*3.1,.6)).r-.5)*.5)*smoothstep(.5,1.,r/R)*smoothstep(2.6,1.3,r/R);}
float suolo(vec2 q){float r=length(q),h=suoloNudo(q);if(r>uCrat.y)return h;vec4 p=profilo(raggio(q));if(uCrat.z>.5)return p.x*corona(q)+mosso(q,p.w);if(uCrat.z<.5)h*=smoothstep(.55,1.25,r/max(uCrat.x,1.));return h+p.x+rugo(q);}
`;

export const TERRA_V = COMUNE + RILIEVO + `uniform mat4 uVP;uniform vec4 uLiv;uniform float uMeta;out vec3 vP;out vec2 vQ;
void main(){int n=int(uMeta)*2+1;vec2 g=vec2(gl_VertexID%n,gl_VertexID/n)-uMeta;vec2 a=abs(g)/uMeta;float w=clamp((max(a.x,a.y)-.72)/.2,0.,1.);
 vec2 d=mod(g,2.);g-=d*w;vQ=uLiv.xy+g*uLiv.z;vP=nelloSpazio(vQ,suolo(vQ));gl_Position=uVP*vec4(vP,1.);}`;

// Colore del suolo in ogni punto della Terra: satellite vicino, regione, globo.
const PELLE = `
uniform sampler2D uC0,uC1,uC2,uGlobo,uNuvole,uRegione;uniform vec4 uReg;uniform mat3 uGeo;uniform vec4 uTinta;uniform vec3 uPolvereC;uniform float uSotto;
vec2 geo(vec2 q){vec3 n=uGeo*nelloSpazio(q,0.).xyz;return n.xy;}
vec2 lonlat(vec3 p){vec3 n=uGeo*normalize(vec3(p.x,p.y+RT,p.z));return vec2(atan(n.y,n.x)/(2.*PI)+.5,.5-asin(clamp(n.z,-1.,1.))/PI);}
vec3 globo(vec3 p,float lod){vec2 u=lonlat(p);vec3 c=textureLod(uGlobo,u,lod).rgb;c*=1.+1.5*smoothstep(-.004,.004,c.g-c.b*.9)*smoothstep(.25,.03,c.g);vec2 r=(u-uReg.xy)*uReg.zw;vec2 b=abs(r-.5)*2.;float k=smoothstep(1.,.75,max(b.x,b.y));if(k>0.)c=mix(c,textureLod(uRegione,r,max(0.,lod-2.)).rgb,k);return c;}
`;
const SUPERFICIE = COMUNE + RILIEVO + PELLE + POLVERONE + GLSL_MATERIALI + `uniform vec2 uMacerie;uniform vec2 uSuoloF; // foto del suolo nudo e sua forza
// La stessa foto a tre grandezze, ruotate: sassi da vicino, chiazze e cespugli da lontano. Le derivate si prendono una volta sola.
vec3 terrenoF(vec2 q,float s,float D,out vec2 inc){float a=exp(-D/260.),b=exp(-D/2200.),c=exp(-D/15000.);vec2 q2=mat2(.83,.56,-.56,.83)*q,q3=mat2(.35,-.94,.94,.35)*q;vec3 x=mix(vec3(1.),foto(q/2.7,s),a*.9),y=mix(vec3(1.),foto(q2/23.,s),b*.75),z=mix(vec3(1.),foto(q3/170.,s),c*.55);inc=rilievo(q/2.7,s).xy*a+rilievo(q2/23.,s).xy*mat2(.83,-.56,.56,.83)*b*.8+rilievo(q3/170.,s).xy*mat2(.35,.94,-.94,.35)*c*.35;return x*y*z;}
uniform float uAcqueV;vec3 gN=vec3(0.,1.,0.);vec4 gM=vec4(0.,1.,0.,0.); // normale; riflettenza, ruvidità, quota di sole, quota di palla di fuoco

uniform sampler2D uM0,uM1,uM2;uniform vec4 uFronte;uniform float uSbianca,uNeve,uAsfalto;uniform vec4 uBruciato;uniform float uLiscia,uOndeT,uChiome;uniform sampler2D uOmbra;uniform vec3 uOmbraC;

// il canale a 16 bit arrotonda le distanze: un po' di caso evita gli anelli nella foschia
float codR(float d){float v=codD(d);return v+(hash(gl_FragCoord.xy)-.5)*exp2(floor(log2(max(abs(v),.1)))-10.);}
// Roccia messa a nudo: strati di colore diverso alle diverse profondità
vec3 strati(float z,float n){float k=z/uTinta.w*7.+n*1.2;vec3 a=uPolvereC;return a*mix(vec3(.62,.5,.42),vec3(1.12,1.08,1.),smoothstep(.2,.8,hr(k)))*mix(1.,.78,smoothstep(.55,.9,hr(k*3.7+4.)));}
// la superficie vista da sotto: fuori dalla finestra di Snell riflette il blu del fondo
vec4 daSotto(vec3 P,vec2 q,vec3 V,float D){float T=uOnda;vec2 w=q*.03;vec3 a=r3(vec3(w+T*vec2(.03,.018),T*.02))-.5,b=r3(vec3(w*3.3-T*vec2(.05,-.06),.4+T*.05))-.5;vec3 N=normalize(vec3(a.x*.5+b.x*.35,-1.,a.y*.5+b.y*.35));float c=max(dot(N,V),0.),s=1.33*sqrt(1.-c*c),k=smoothstep(1.06,.9,s);vec3 R=refract(-V,N,1.33);vec3 ce=s<1.?cielo(normalize(vec3(R.x,abs(R.y)+.02,R.z)))*1.5+SOLE0*pow(max(dot(normalize(R),uSole),0.),60.)*2.5:vec3(0.);return vec4(mix(vec3(.004,.035,.055),ce,k),1.);}
uniform float uPassiO;uniform vec2 uChiazza; // macchia bianca: sotto il fronte la superficie si polverizza in spruzzi
vec4 mare(vec3 P,vec2 q,vec3 V,float D,float h,vec4 pr){if(uSotto>.5)return daSotto(P,q,V,D);vec3 U=su(P);float f=exp(-D/2600.),f2=exp(-D/2.2e4);float T=uOnda;
 // ogni punto dello schermo copre un tratto di mare molto più lungo che largo: si media su quel tratto, e le onde più piccole diventano ruvidità. Senza, il mare lontano sfarfalla.
 float fx=D*uAng,fy=min(fx/max(dot(V,su(P)),.004),4000.),Nt=D>6e4?1.:clamp(ceil(fy/4.),1.,floor(uPassiO)),fp=max(fx,fy/Nt*.3);vec2 Vh=normalize(V.xz+1e-5),q0=q;vec3 n1=vec3(0.),n2=vec3(0.);float L1=max(log2(fp*.011*1.4*64.),0.),L2=max(log2(fp*.011*6.*64.),0.);
 for(float i=.5;i<Nt;i++){vec2 w=mat2(.91,.41,-.41,.91)*(q0+Vh*fy*(i/Nt-.5))*.011;if(L1<5.)n1+=(rL(vec3(w+T*vec2(.012,.007),T*.01),L1)+rL(vec3(mat2(.97,1.31,-1.31,.97)*w+.3,T*.013),L1)-1.)*.7/Nt;if(L2<4.6)n2+=(rL(vec3(w*3.7-T*vec2(.02,-.03),.4+T*.02),L2)+rL(vec3(mat2(-5.1,6.3,-6.3,-5.1)*w+T*.04,.1),L2)-1.)*.7/Nt;}
 float perso=smoothstep(.6,40.,fy);
 vec3 n3=rL(vec3(q*.0012,T*.004),max(log2(fp*.0012*64.),0.))-.5,n4=(r3(vec3(q*.00013,.3))-.5)*smoothstep(2.2e5,5e4,D);
 float e=max(4.,D*.0016),dr=(profilo(length(q)+e).x-profilo(max(length(q)-e,0.)).x)/(2.*e);vec2 u=length(q)>1.?q/length(q):vec2(0.);float RC=uCrat.y/26.;vec2 gm=vec2(0.);if(uCrat.z>.5&&pr.w>.003){float eg=max(RC*.012,D*.0016),g0=mosso(q,pr.w);gm=vec2(mosso(q+vec2(eg,0.),pr.w)-g0,mosso(q+vec2(0.,eg),pr.w)-g0)/eg;}
 float am=mix(.07,.3,f);vec3 N=normalize(U*1.+vec3((n1.x*.6+n2.x*.5)*am+n3.x*.08*f2,0.,(n1.y*.6+n2.y*.5)*am+n3.y*.08*f2)+vec3(Vh.x,0.,Vh.y)*am*.3*perso-vec3(u.x*dr+gm.x,0.,u.y*dr+gm.y));
 float rug=sqrt(sq(mix(.2,.05,f))+sq(am*.5*perso));vec3 R=reflect(-V,N);R.y=abs(R.y)+.01;float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);F=mix(F,F*.6,1.-f);float ms=dot(U,uSole);vec3 sl=soleA(P),ci=cieloA(ms);
 vec3 fondo=mix(vec3(.004,.022,.036),vec3(.019,.029,.026),min(uAsfalto*1.5,1.))*(1.+n4.x*.5);fondo=mix(fondo,vec3(.02,.13,.14),clamp(dr*dr*.8+smoothstep(0.,uCrat.y*.02,h)*.4,0.,.75));
 vec3 c=fondo*(ci*1.5+sl*max(ms,0.)*.7+lume(P,U,.3)*.5);vec3 rifl=mix(cielo(normalize(R)),ci*.9,smoothstep(3e5,2e6,length(P)));c+=rifl*F;vec3 H=normalize(V+uSole);float c2=max(dot(N,H),.05);
 c+=sl*exp(-(1./(c2*c2)-1.)/(rug*rug))/(4.*PI*rug*rug)*F*2.2*step(0.,ms);
 vec3 Lv=uLume.xyz-P;float dl=length(Lv);H=normalize(V+Lv/dl);c2=max(dot(N,H),.05);c+=uLumeC*PI*sq(uLume.w/max(dl,uLume.w))*exp(-(1./(c2*c2)-1.)/(rug*rug*2.))/(8.*PI*rug*rug)*F;
 float sch=0.;if(uCrat.z>.5&&pr.w>.003){vec2 p=q/RC;float x=length(p),t=uCrat.w/sqrt(RC)*.05,w=min(pr.w,1.);
  // schiuma: vene stirate verso l'esterno sopra chiazze più larghe
  float s1=r3(vec3(u*2.3,x*.35-t)).r,s2=r3(vec3(u*7.1,x*1.1-t*2.)).r,s3=r3(vec3(p*2.7,t)).r,s4=r3(vec3(p*9.3+s3*.3,t*2.)).r,s5=r3(vec3(p*31.+s4*.4,t*3.)).r;
  float g=s1*.2+s2*.17+s3*.27+s4*.22+s5*.14;sch=smoothstep(1.-w*.98,1.35-w*.75,g*.95+.17)*(.55+.45*s4);}float bi=smoothstep(.6,.78,r3(vec3(q*.021,T*.015)).g)*smoothstep(.5,.75,r3(vec3(q*.0031,T*.004)).b)*(uAsfalto>0.?.06:.16)*f;sch=clamp(sch+bi,0.,1.);if(uChiazza.y>0.){float l=length(q);sch=max(sch,smoothstep(uChiazza.x,uChiazza.x*.985,l)*uChiazza.y*(.45+.5*smoothstep(-.2,.25,n3.r+n1.x*.3)+.25*smoothstep(.2,.9,l/uChiazza.x)));}
 {vec3 Ns=normalize(N+vec3(n1.x,0.,n1.y)*.25);float la=dot(Ns,uSole);c=mix(c,vec3(.74,.78,.8)*(sl*max(la*.85+.1,0.)+ci*(.5+.4*Ns.y)+lume(P,Ns,.15)*.2),min(sch,1.)*.94);}{float w=max(uFronte.y*.5,D*.0016),k=exp(-sq((length(q)-uFronte.x)/w))*uSbianca;c=mix(c,vec3(.72,.76,.78)*(sl*max(ms,0.)*.6+ci+lume(P,U,.3)*.12),clamp(k,0.,.8));sch=max(sch,k);}gN=N;gM=vec4(F*(1.-clamp(sch,0.,1.)),rug,0.,0.);return vec4(c,1.);}
vec4 superficie(vec3 P,vec2 q,vec3 V,float D){
 float m=max(abs(q.x),abs(q.y)),r=length(q),rr=raggio(q);vec4 pr=profilo(rr);vec3 U=su(P);float ms=dot(U,uSole);
 vec3 C=globo(P,clamp(log2(D/2.2e6),0.,5.));float acqua=smoothstep(.012,.045,C.b-C.r*1.12)*step(C.r,.12);if(uCrat.z>.5&&r<6e5)acqua=max(acqua,smoothstep(6e5,1e5,r));if(uAcqueV>1.5)acqua=max(acqua,smoothstep(6e5,1e5,r));
 float loc=uRilievo*smoothstep(48000.,38000.,r);vec4 M=vec4(.5,.5,1.,1.);
 if(loc>0.){float a=smoothstep(7200.,8000.,m),b=smoothstep(18500.,20200.,m);vec2 u0=q/16384.+.5,u1=q/40960.+.5,u2=q/98304.+.5;
  vec4 M0=texture(uM0,u0),M1=texture(uM1,u1),M2=texture(uM2,u2);vec3 C0=texture(uC0,u0).rgb,C1=texture(uC1,u1).rgb,C2=texture(uC2,u2).rgb;
  M=mix(mix(M0,M1,a),M2,b);C=mix(C,mix(mix(C0,C1,a),C2,b)*uTinta.rgb,loc);acqua=mix(acqua,uAcqueV*smoothstep(.525,.49,M.a),loc);if(uAsfalto>.5)acqua=max(acqua,smoothstep(.46,.54,C.b/max(C.g,.01))*smoothstep(.25,.19,C.r/max(C.g,.01))*step(C.g,.1)*loc);}
 if(uCrat.z<.5&&uCrat.x>1.)acqua*=smoothstep(1.7,2.9,r/uCrat.x+(r3(vec3(q/uCrat.x*.7,.2)).b-.5)*1.4);
 if(acqua>.99){vec4 a=mare(P,q,V,D,pr.x,pr);if(uPolverone.w>0.){a.rgb=polverone(a.rgb,P,q,0.,D,soleA(P),cieloA(ms));gM.x*=1.-gK;}return a;}
 vec3 N;N.xz=(M.xy*2.-1.)*mix(1.,smoothstep(.55,1.25,r/max(uCrat.x,1.)),step(r,uCrat.x*1.25));N.y=sqrt(max(.02,1.-dot(N.xz,N.xz)));
 float vic=exp(-D/900.),vic2=exp(-D/3500.),vic3=exp(-D/14000.);
 vec3 d1=r3(vec3(P.x,P.y*1.4,P.z)*.0062)-.5,d2=r3(P*.031+.3)-.5,d3=r3(P*.17+.7)-.5,d4=r3(P*.9)-.5,d0=r3(vec3(q*.0009,.2))-.5;
 float verde=smoothstep(0.,.03,C.g-max(C.r,C.b)*1.02);
 if(uAsfalto>0.){float l=dot(C,vec3(.3,.5,.2)),v=smoothstep(.0,.02,C.g-max(C.r,C.b)*1.0);C=mix(C,vec3(.96,.985,1.03)*l*mix(.62,1.,smoothstep(.05,.3,l)),uAsfalto*(1.-v*.8)*(1.-acqua));}
 if(uNeve>0.){float nv=uNeve*smoothstep(.62,.80,normalize(vec3(M.x*2.-1.,1.,M.y*2.-1.)).y+.12*d1.r+.1*d2.g);C=mix(C,vec3(.62,.66,.72)*(.92+.16*d0.r),clamp(nv,0.,1.)*(1.-acqua));}
 float R=max(uCrat.x,1.),x=rr/R,nudo=0.;
 if(uCrat.x>1.&&r<uCrat.y){ // cratere e detriti
  float e=max(R*.004,D*.0012),dr=(profilo(rr+e).x-profilo(max(rr-e,0.)).x)/(2.*e);vec2 u=r>1.?q/r:vec2(0.);float an=atan(q.y,q.x);
  vec3 s1=r3(vec3(u*1.6,rr/R*.5))-.5,s2=r3(vec3(q/R*1.1,.4))-.5,s3=r3(vec3(q/R*4.7,.1))-.5,s4=r3(vec3(q/R*13.+s2.rg*3.,.6+s3.b))-.5,s5=((r3(vec3(mat2(.8,.6,-.6,.8)*q/R*43.+s3.rg*4.,.3+s2.r*2.))+r3(vec3(mat2(.34,-.94,.94,.34)*q/R*29.+s3.gb*3.,s2.b*2.))-1.)*.8)*exp(-D/(R*5.));
  float eg=max(R*.006,D*.0016),g0=rugo(q);vec2 dg=vec2(rugo(q+vec2(eg,0.))-g0,rugo(q+vec2(0.,eg))-g0)/eg;
  // raggi: i detriti cadono a strisce che partono dal centro
  vec2 uw=u+(textureLod(uRum,vec3(q/R*.21,.8),0.).rg-.5)*.16;float ra=textureLod(uRum,vec3(uw*1.3,.35+x*.03),0.).r*.55+textureLod(uRum,vec3(uw*3.1,.7+x*.05),0.).r*.25+textureLod(uRum,vec3(q/R*.7,.5),0.).r*.2;ra=smoothstep(.28,.72,ra);
  float cop=1.-exp(-pr.y/max(R*.0011,.02)*(.12+1.9*ra*mix(1.,ra,smoothstep(1.5,3.5,x)))*(1.+s3.g*1.4));cop*=step(.0001,pr.y);
  float dentro=smoothstep(1.03,.97,x);nudo=max(cop,dentro);
  float solchi=(textureLod(uRum,vec3(u*5.,x*.35),0.).r-.5)*dentro*smoothstep(.15,.6,x)*smoothstep(1.5e4,2e3,R);
  N=normalize(vec3(N.x-u.x*dr-dg.x,N.y,N.z-u.y*dr-dg.y)+(s3*.2+s4*.24+s5*.34)*nudo*vec3(1.,.3,1.)*(dentro>.5?.8:clamp(pr.y/(R*.012)+.3,0.,1.5))+vec3(-u.y,0.,u.x)*solchi*1.1);
  vec3 ro=strati(max(-pr.x,0.)+s2.b*R*.02,s3.b*.6)*(1.+s4.g*.6+s5.r*.7),de=uPolvereC*(1.12+s3.g*.3+s4.r*.6+s5.g*.7)*mix(.86,1.05,smoothstep(1.7,1.,x));
  float fo=smoothstep(.45,.1,x+s3.b*.12);if(R<450.&&uCrat.z<.5&&uAcqueV<.5){de*=vec3(.74,.70,.62)*(.8+.5*ra);ro=mix(ro,uPolvereC*vec3(.95,.89,.78)*(1.+s4.g*.5+s5.r*.5),.7);}ro=mix(ro,uPolvereC*.85*(1.+s4.r*.8),fo*dentro);C=mix(C,mix(de,ro,dentro),nudo);}
 // città abbattuta: macerie grigie con la trama delle strade ancora leggibile
 if(uAcqueV>.5&&r<uPolverone.x){float f=smoothstep(uPolverone.y*1.1,uPolverone.y*.45,r*(1.+d0.r*.4))*smoothstep(0.,1500.,uPolverone.x-r)*(1.-nudo),l=dot(C,vec3(.35,.45,.2));C=mix(C,vec3(.2,.185,.165)*(.35+l*1.9)*(1.+d1.r*.7*vic3+d2.r*1.2*vic2),f*.82);}
 // bruciatura del lampo e polvere sollevata dal vento dello scoppio
 float br=smoothstep(uBruciato.x*1.15,uBruciato.x*.5,r*(1.+d0.r*.5+d1.r*.25))*uBruciato.y*(1.-nudo);C=mix(C,vec3(.022,.019,.017)*(1.+d2.r),br*(.45+.5*verde));
 float ro=smoothstep(uBruciato.z,uBruciato.z*.35,r*(1.+d0.g*.6))*uBruciato.w*(1.-nudo);C=mix(C,uPolvereC*.95*(1.+d1.g*.5),ro*.6);
 float sas=1.-verde*.5;N=normalize(N+(d1*.26*vic3+d2*.38*vic2+d3*.5*vic+d4*.45*exp(-D/160.))*sas*vec3(1.,.3,1.)*uLiscia);

 float mac=0.;if(uMacerie.x>0.){mac=smoothstep(uMacerie.x,uMacerie.x*.88,r*(1.+(d1.g-.5)*.3))*uMacerie.y*(1.-acqua)*smoothstep(45.,25.,P.y);float L=dot(C,vec3(.33));C=mix(C,mix(vec3(.088,.083,.078),vec3(.23,.22,.205),smoothstep(.10,.34,L))*(.72+.56*d2.r+.3*d1.g),mac);}
 if(uSuoloF.y>0.&&D<40000.){vec2 i1,i2=vec2(0.);vec3 f1=terrenoF(q,uSuoloF.x,D,i1);if(mac>.02){vec2 i3;f1=mix(f1,terrenoF(q*.33,5.,D*.33,i3)*.5+terrenoF(q.yx*.45+7.,6.,D*.45,i2)*.5,mac);i1=mix(i1,i3+i2*.5,mac);}if(verde>.02&&D<9000.){vec2 i3;f1=mix(f1,terrenoF(q,11.,D,i3),verde);i1=mix(i1,i3,verde);}if(nudo>.02){vec2 i3;f1=mix(f1,terrenoF(q,6.,D,i3),nudo*.7);i1=mix(i1,i3,nudo*.7);}float k=uSuoloF.y*(1.-acqua);C*=mix(vec3(1.),clamp(f1,0.,3.),k);N=normalize(N+vec3(i1.x,0.,-i1.y)*k*.9);}
 C*=1.+(d1.r*.3*vic3+d2.g*.6*vic2+d3.r*.8*vic+d4.g*.8*exp(-D/160.))*uLiscia;C=max(C,.004);float buio=1.;
 if(uLiscia>.3&&uChiome<.5&&verde>.1&&D<16000.&&acqua<.5){float al=verde*smoothstep(.27,.13,dot(C,vec3(.3,.5,.2)))*smoothstep(.34,.5,d0.g*.5+d1.b+d2.b*.4+.62),cg=9.5,px=sqrt(abs(dFdx(q).x*dFdy(q).y-dFdx(q).y*dFdy(q).x)+1e-6)/9.5;if(px>.3){cg=px>.6?34.:18.;px*=9.5/cg;}al*=clamp(1.5-px*1.5,0.,1.);if(al>.01){vec2 g=q/cg,gi=floor(g);float md=9.;vec2 mo=vec2(0.);float mh=0.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 c=gi+vec2(i,j);float h=hash(c),h2=hash(c.yx+7.3);vec2 o=g-c-vec2(.2+.6*h,.2+.6*h2);float d=dot(o,o)/(.28+.5*h*h2+.12);if(d<md){md=d;mo=o;mh=fract(h*7.7+h2);}}
  float cu=sqrt(max(0.,1.-md));N=normalize(mix(N,normalize(vec3(mo.x*1.25,.25+cu,mo.y*1.25)+(d3+d4*.7)*.9),al));buio=mix(1.,mix(.22,1.15,smoothstep(.0,.55,cu)),al);C=mix(C,C*mix(vec3(.62,.72,.6),vec3(1.3,1.2,.95),mh)*.85,al);}}
 // la normale va riportata sulla sfera lontano dal centro
 if(r>2e4){vec3 t=normalize(vec3(1.,-U.x/U.y,0.)),b=cross(t,U);N=normalize(t*N.x+U*N.y+b*N.z);}
 vec3 sl=soleA(P),ci=cieloA(ms);vec2 uo=(q-uOmbraC.xy)/uOmbraC.z+.5;vec2 om=vec2(1.);float bo=smoothstep(0.,.03,min(min(uo.x,1.-uo.x),min(uo.y,1.-uo.y)));if(bo>0.)om=mix(vec2(1.),textureLod(uOmbra,uo,0.).rg,bo);
 vec3 cs=C*sl*max(dot(N,uSole),0.)*om.r*om.g,cl=C*lume(P,N,.12),c=cs+cl+C*ci*M.b*diffuso(N)*(.45+.55*om.g)*buio;cs*=mix(buio,1.,.3);c=c*1.;
 // roccia fusa e ancora rovente
 float T=pr.z;if(T>500.){float n=r3(vec3(q/R*3.1,.2+uTempo*.002)).r*.5+r3(vec3(q/R*13.,.6)).r*.32+r3(vec3(q/R*47.,.1)).r*.18;c+=calore(T*(1.12-smoothstep(.3,.72,n)*.62))*.9;}
 // il fronte d'urto solleva una riga di polvere
 float w=max(uFronte.y,D*.0016),k=exp(-sq((r-uFronte.x)/w))*uFronte.z;c+=(sl*.5+ci)*mix(uPolvereC,vec3(.75),.4)*k*(.55+d0.r+d1.g);
 vec4 g=vec4(0.,.95,0.,0.);vec3 a=acqua>0.?mare(P,q,V,D,pr.x,pr).rgb:c;g.x=acqua>0.?gM.x*acqua:0.;g.y=mix(.95,gM.y,acqua);c=mix(c,a,acqua);gN=normalize(mix(N,gN,step(.5,acqua)));float lt=max(dot(c,vec3(.3,.59,.11)),1e-5);g.zw=vec2(dot(cs,vec3(.3,.59,.11)),dot(cl,vec3(.3,.59,.11)))/lt*(1.-acqua);
 if(uPolverone.w>0.){c=polverone(c,P,q,0.,D,sl,ci);g.xzw*=1.-gK;}gM=g;return vec4(c,1.);}
`;
export const TERRA_F = SUPERFICIE + MATERIALE + `in vec3 vP;in vec2 vQ;layout(location=0) out vec4 o;uniform vec4 uFuori;
void main(){if(max(abs(vQ.x-uFuori.x),abs(vQ.y-uFuori.y))<uFuori.z)discard;vec3 V=uCam-vP;float D=length(V);o=vec4(superficie(vP,vQ,V/D,D).rgb,codR(D));oM=materia(gN,gM.x,gM.y,gM.z,gM.w,hash(gl_FragCoord.xy+3.));}`;

export const VOLTA_V = `out vec3 vD;out vec2 vUv;uniform mat4 uInv;uniform vec3 uCam;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;vUv=p*.5+.5;vec4 a=uInv*vec4(p,1.,1.);vD=a.xyz;gl_Position=vec4(p,1.,1.);}`;
// Oltre la maglia: il resto del globo, le stelle, il sole.
export const LONTANO_F = SUPERFICIE + MATERIALE + `in vec3 vD;layout(location=0) out vec4 o;
void main(){oM=vec4(0.);vec3 d=normalize(vD);vec2 t=sfera(uCam,d,0.);if(t.y>t.x&&t.x>0.){vec3 P=uCam+d*t.x;o=vec4(superficie(P,sulSuolo(P),-d,t.x).rgb,codR(t.x));oM=materia(gN,gM.x,gM.y,0.,0.,.5);return;}
 float s=dot(d,uSole);vec3 c=SOLE0*(smoothstep(.99992,.99996,s)*400.+exp((s-1.)*9000.)*2.);
 {vec3 q=d*170.;vec3 i=floor(q),f=fract(q)-.5;float h=hash(i.xy+i.z*37.1),k=hash(i.yz+i.x*17.7);vec3 j=vec3(h,k,hash(i.xz+9.))-.5;float m=pow(h,46.)*1.6+step(.996,k)*.35;
  c+=mix(vec3(1.,.78,.6),vec3(.7,.83,1.),k)*m*smoothstep(.13,0.,length(f-j*.6))*.09;c+=vec3(.55,.6,.75)*.0011*smoothstep(.34,0.,abs(dot(d,normalize(vec3(.5,.42,-.75)))))*(.4+textureLod(uRum,d*1.3,0.).r);}
 o=vec4(c,codD(1e9));}`;

// Aria davanti a tutto, nuvole lontane, deformazione del fronte d'urto.
// raggi d'ombra nell'aria: dove la nube copre il Sole la foschia non si accende
const VELO = `uniform sampler2D uOmbra;uniform vec3 uOmbraC,uCentro;uniform float uNubeSi;
float velato(vec3 p,float h){if(uNubeSi<.5||uSole.y<.05)return 1.;vec2 u=(p.xz-uSole.xz/uSole.y*h-uOmbraC.xy)/uOmbraC.z+.5;vec2 b=smoothstep(vec2(0.),vec2(.06),u)*smoothstep(vec2(1.),vec2(.94),u);return mix(1.,textureLod(uOmbra,u,0.).g,b.x*b.y*smoothstep(uCentro.y,uCentro.y*.6,h));}
#define VELATO(p,h) velato(p,h)
`;
export const ARIA_F = COMUNE + VELO + ARIA + PELLE + `in vec3 vD;in vec2 vUv;out vec4 o;uniform sampler2D uScena;uniform vec4 uFronte;uniform vec3 uScoppio;uniform mat4 uVP;uniform float uGiro,uAlte,uVarco,uAstro,uQNuvole;
void main(){vec3 d=normalize(vD);vec2 uv=vUv;
 float lampo=0.;if(uFronte.w>0.){vec3 l=uScoppio-uCam;float b=dot(l,d),q=sqrt(max(0.,dot(l,l)-b*b)),R=uFronte.x,x=(R-q)/R;if(b>0.&&x>-.01&&x<.12){float k=exp(-x*55.)*smoothstep(-.004,.002,x);vec3 a=normalize(uCam+d*b-uScoppio);vec4 s=uVP*vec4(uCam+d*b+a*R*.03,1.);uv+=(s.xy/s.w*.5+.5-vUv)*k*uFronte.w;lampo=k*uFronte.w;}}
 vec4 s=textureLod(uScena,clamp(uv,0.,1.),0.);float D=decD(s.a),sfo=step(D,5e8);vec3 T;if(quota(uCam)>2e4){vec2 z=sfera(uCam,d,0.);if(z.y>z.x&&z.x>0.&&abs(D-z.x)<z.x*.03)D=z.x;}float g=fract(52.9829189*fract(dot(gl_FragCoord.xy+uGiro*5.588238,vec2(.06711056,.00583715))));
 vec3 c=s.rgb;
 if(uSotto>.5){D=min(D,900.);vec3 k=vec3(.07,.0135,.0095),W=exp(-k*D);float su_=max(d.y,0.);vec2 rg=d.xz/max(d.y+.35,.15);float raggi=pow(r3(vec3(rg*.55+uCam.xz*.002,uTempo*.03)).r,3.)*smoothstep(-.1,.8,d.y);vec3 f=vec3(.008,.085,.165)*exp(quota(uCam)*vec3(.03,.011,.008))*(.14+1.9*pow(.5+.5*d.y,3.)+raggi*2.2);o=vec4(c*W+f*(1.-W),s.a);return;}
 // nuvole: uno strato vero dalla mappa, visto dall'alto; l'onda d'urto e il getto lo aprono
 float hc=quota(uCam);if(uAlte>0.){float H=uQNuvole;vec2 t=sfera(uCam,d,H);float tt=hc>H?t.x:t.y;if(t.y>t.x&&tt>0.&&tt<D){vec3 p=uCam+d*tt;vec2 q=sulSuolo(p);vec2 u=lonlat(p);float lod=clamp(log2(tt/4e6),0.,5.),n=textureLod(uNuvole,u,lod).r;
   float k=1./max(tt/3e5,1.);vec3 r1=textureLod(uRum,vec3(q*1.1e-5,.3),0.).rgb,r2=textureLod(uRum,vec3(q*6.1e-5,.7),0.).rgb;n=clamp(n+((r1.b-.5)*1.1+(r2.r-.55)*.75)*k*smoothstep(.02,.3,n)+(textureLod(uRum,vec3(q*2.9e-4,.1),0.).r-.5)*.4*k*k*smoothstep(.05,.4,n),0.,1.);float rada=uVarco>2e5?.5*smoothstep(2.2e6,5e5,length(q)):0.;if(rada>0.){vec2 g=mat2(.79,.61,-.61,.79)*q;float l1=textureLod(uRum,vec3(g*1.3e-6,.15),0.).r,l2=textureLod(uRum,vec3(g.yx*4.7e-6+l1*.2,.62),0.).r,l3=textureLod(uRum,vec3(q*1.9e-5+l2*.15,.4),0.).r;n=mix(n,n*.6+(l1-.5)*1.5+(l2-.5)*1.2+(l3-.5)*.8*k+.1,rada);}float a=smoothstep(.18+rada*.5,.95,n)*uAlte;
   a*=smoothstep(uVarco*.6,uVarco*1.5+1.,length(q));a*=hc>H?1.:smoothstep(.0,.12,d.y)*.7;vec3 U=su(p);float ms=dot(U,uSole);vec3 l=SOLE0*trasmissione(H,ms)*(max(ms,0.)*.5+.05)+cieloA(ms)*.6;c=mix(c,vec3(.86)*(.72+.4*r2.r)*l+lume(p,-U,.6)*.4,a*.95);}}
 vec3 a=aria(uCam,d,D,T,.5);
 // come il filtro che si usa nelle foto aeree: davanti al suolo resta una parte della foschia
 float fil=mix(1.,.3,sfo*(1.-smoothstep(1e5,3e5,D))*smoothstep(.02,.16,-d.y));{float k=smoothstep(6e4,2e5,quota(uCam))*sfo;if(k>0.)fil=mix(fil,mix(1.,.36,smoothstep(.08,.42,-dot(d,su(uCam+d*D)))),k);}c=c*pow(T,vec3(fil))+a*fil;c+=(cieloA(uSole.y)+vec3(.02))*lampo*.35;
 if(uAstro>0.){vec3 l=uLume.xyz-uCam;float dl=length(l);if(dl<D){float an=length(cross(d,l/dl))/(uLume.w*.4/dl+.0012);if(dot(d,l)>0.)c+=uLumeC*uAstro*exp(-an*an);}}o=vec4(c,s.a);}`;

// Ombra del rilievo (r) e della nube (g) sul terreno
export const OMBRA_F = COMUNE + RILIEVO + GLSL_CAMPO + `in vec2 vUv;out vec4 o;uniform vec3 uOmbraC;
void main(){vec2 q=uOmbraC.xy+(vUv-.5)*uOmbraC.z;vec3 l=normalize(vec3(uSole.x,max(uSole.y,.03),uSole.z)),p=vec3(q.x,suolo(q)+uOmbraC.z*.0006,q.y);float s=1.,t=uOmbraC.z*.002;
 for(int i=0;i<44;i++){vec3 x=p+l*t;float h=x.y-suolo(x.xz);s=min(s,.5+h/(t*.016+uOmbraC.z*.0004));if(s<=0.)break;t+=max(uOmbraC.z*.0018,abs(h)*.8)+t*.03;}s=clamp(s,0.,1.);
 float tau=0.;if(uNubeSi>.5){vec2 j=cilindro(p,l);if(j.y>j.x){float dt=(j.y-j.x)/28.;for(int i=0;i<28;i++)tau+=corpo(campo(p+l*(j.x+(float(i)+.5)*dt)))*uEst*.22*dt;}}
 o=vec4(s,exp(-tau)*.9+.1,0.,1.);}`;

// ---- volumi: la nube calcolata in fluido.js, il guscio di condensa dietro l'onda d'urto
export const VOLUME_F = COMUNE + GLSL_CAMPO + `in vec2 vUv;layout(location=0) out vec4 o;layout(location=1) out vec4 oD;uniform mat4 uInv;uniform sampler2D uScena;uniform float uPassi,uGiro;
uniform float uBianca,uTK,uRosso,uRuvido,uTerra,uDuro,uAcquaN,uCoppaT;uniform vec3 uPolvereC;uniform vec4 uWil; // centro y, raggio esterno, raggio interno, forza
uniform sampler2D uLuceN;
uniform highp sampler3D uRumN;uniform float uPassiL;
// Lobi a cavolfiore su quattro grandezze, ognuna ruotata rispetto all'altra; la grana più fitta di un punto dello schermo si legge già sfocata.
const mat3 G1=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6),G2=mat3(.72,-.42,.55,.66,.65,-.37,-.2,.63,.75);float gLod=0.;
float gFine=0.;float rumore(vec3 p){float f=max(gLod+3.5,0.),a=textureLod(uRumN,G2*p*3.7+.11,max(gLod+1.9,0.)).r,b=f>4.5?.5:textureLod(uRumN,G1*p.yzx*11.+.7,f).r;gFine=a*.55+b*.45;return textureLod(uRumN,p*.47,0.).r*.34+textureLod(uRumN,G1*p*1.25+.37,max(gLod+.3,0.)).r*.31+a*.22+b*.13;}
float grosso(vec3 p){return textureLod(uRumN,p*.47,0.).r*.38+textureLod(uRumN,G1*p*1.25+.37,1.).r*.40+.11;}
// due generazioni di lobi: una cresce mentre l'altra rientra. Restano sempre rotondi, non si dissolvono l'una nell'altra.
float nascono(float a,float b,float w){a-=w*.34;b-=(1.-w)*.34;float h=clamp(.5+.5*(a-b)/.1,0.,1.);return mix(b,a,h)+h*(1.-h)*.05+.07;}
// quanto è opaca: il rumore sposta la superficie in dentro e in fuori; il bordo resta stretto, come nei lobi veri
float quanta(float b,float n){return smoothstep(.0,.34,log2(b/.012+1e-5)*.8-(5.2+1.1*uBianca)*(1.-n)*uRuvido)*uEst*uDuro*(.25+.75*min(1.,b*3.));}
vec4 guscio(vec3 d,float a,float b,float caso){ // vapore d'acqua che condensa per pochi istanti nella depressione dietro il fronte
 vec3 S=vec3(0.);float T=1.;if(b<=a)return vec4(S,1.);float dt=(b-a)/9.;for(int i=0;i<9;i++){vec3 p=uCam+d*(a+(float(i)+caso)*dt);float z=quota(p);if(z<0.)continue;vec3 e=p-vec3(0.,uWil.x,0.);float r=length(e),x=(r-uWil.z)/(uWil.y-uWil.z);
  float st=r3(vec3(z/uWil.y*2.3+.1,.3,.6)).b,n=r3(e/uWil.y*.9).b*.6+r3(e/uWil.y*3.1+.3).r*.4;float k=smoothstep(0.,.3,x)*smoothstep(1.,.75,x)*smoothstep(.34,.7,n*.95+st*.22)*uWil.w*smoothstep(uWil.y*.8,uWil.y*.42,z+uWil.y*.06*n)/(uWil.y-uWil.z)*mix(1.6,5.,smoothstep(.35,.7,n));
  if(k>0.){vec3 N=e/r;vec3 c=vec3(.95)*(soleA(p)*(.04+.5*pow(max(dot(N,uSole)*.6+.4,0.),1.6))+cieloA(dot(su(p),uSole))*.42+lume(p,-N,1.)*.45);float f=exp(-k*dt);S+=T*(1.-f)*c;T*=f;}}return vec4(S,T);}
uniform vec4 uStrati[4];uniform vec4 uCumuli;uniform float uPassiC; // strati: quota, raggio, forza, seme | cumuli: base, cima, quantità, raggio sgombro
// Strati d'aria umida: dove passa la depressione condensano in dischi orizzontali sottili (Castle Bravo, Romeo)
vec4 strato(vec4 g,vec3 d,float D,out float t){t=-1.;if(g.z<.004)return vec4(0.);vec2 s=sfera(uCam,d,g.x);if(s.y<s.x)return vec4(0.);t=quota(uCam)>g.x?s.x:s.y;vec3 p=uCam+d*t;for(int i=0;i<2;i++){s=sfera(uCam,d,g.x+g.y*.1*max(0.,1.-dot(p.xz,p.xz)/(g.y*g.y)));if(s.y<s.x)break;t=quota(uCam)>g.x?s.x:s.y;p=uCam+d*t;}if(t<=0.||t>=D)return vec4(0.);float r=length(p.xz)/g.y;if(r>1.4)return vec4(0.);
 vec3 n=r3(vec3(p.xz/g.y*.55,g.w)),m=r3(vec3(p.xz/g.y*2.3+.3,g.w+.4));float b=smoothstep(1.02,.86,r*(1.+(n.r-.5)*.34+(m.r-.5)*.1)),a=g.z*b*(.55+.75*smoothstep(.3,.75,n.b*.7+m.b*.4));a=1.-pow(1.-clamp(a*.55,0.,.97),min(1./max(abs(d.y),.05),6.));
 vec3 c=vec3(.95)*(soleA(p)*.22+cieloA(dot(su(p),uSole))*.6+lume(p,vec3(0.,-1.,0.),1.)*.1);return vec4(c,a);}
// Cumuli bassi dei tropici: base piatta, cima a cavolfiore
float cumulo(vec3 p,float z,float x){float h=(z-uCumuli.x)/(uCumuli.y-uCumuli.x);if(h<0.||h>1.)return 0.;float l=length(p.xz);vec3 a=textureLod(uRum,vec3(p.xz*3.1e-5,.37),0.).rgb;float n=textureLod(uRum,p*1.35e-4,0.).r*.6+textureLod(uRum,p*4.3e-4+.3,0.).r*.27*x+textureLod(uRum,p*1.3e-3+.6,0.).r*.13*x+(1.-x)*.2;
 float q=n+(a.b-.5)*.75-(1.-uCumuli.z)-h*h*.3+.12;return smoothstep(0.,.16,q)*smoothstep(0.,.1,h)*smoothstep(uCumuli.w*.8,uCumuli.w*1.5+1.,l);}
vec4 cumuli(vec3 d,float a,float b,float caso){vec3 S=vec3(0.);float T=1.;if(b<=a)return vec4(S,1.);float dt=(b-a)/uPassiC;vec3 L=normalize(vec3(uSole.x,max(uSole.y,.12),uSole.z));for(float i=0.;i<uPassiC;i++){float t=a+(i+caso)*dt;vec3 p=uCam+d*t;float z=quota(p),x=smoothstep(6e4,1.5e4,t),k=cumulo(p,z,x)*smoothstep(1200.,5000.,t);if(k<.01)continue;
  float s=cumulo(p+L*260.,z+L.y*260.,x)+cumulo(p+L*700.,z+L.y*700.,x)*1.3,f=exp(-k*.0055*min(dt,1400.)),hz=exp(-t*9e-6),h=clamp((z-uCumuli.x)/(uCumuli.y-uCumuli.x),0.,1.);vec3 v=uLume.xyz-p;float mu=dot(d,uSole);
  vec3 ci=cieloA(dot(su(p),uSole)),c=vec3(.95)*(soleA(p)*(.1+.62*exp(-s*1.5))*(.8+.5*pow(max(mu,0.),6.))+ci*(.3+.5*h)+uLumeC*PI*sq(uLume.w)/max(dot(v,v),sq(uLume.w))*(.02+.11*exp(-3.*cumulo(p+normalize(v)*350.,z+normalize(v).y*350.,x))));
  f=mix(f,1.,smoothstep(5e4,1.1e5,t));S+=T*(1.-f)*mix(ci*.75,c,hz);T*=f;if(T<.02){T=0.;break;}}return vec4(S,T);}
vec2 fetta(vec3 d,float D){vec2 a=sfera(uCam,d,uCumuli.x),b=sfera(uCam,d,uCumuli.y);float h=quota(uCam);vec2 r=h>uCumuli.y?(b.y<b.x||b.x<0.?vec2(1.,-1.):vec2(b.x,a.y>a.x?a.x:b.y)):h<uCumuli.x?vec2(a.y,b.y):vec2(0.,a.y>a.x&&a.x>0.?a.x:b.y);return vec2(max(r.x,0.),min(min(r.y,D),1.6e5));}
// Polvere dei crolli: un muro che corre dietro l'onda d'urto, si gonfia per qualche secondo e poi si dirada a banchi. Volume vero, segue il rilievo.
uniform highp sampler2D uH0,uH1;uniform float uBase,uRilievo,uPassiP;uniform vec4 uPolverone,uPolv2; // uPolv2: altezza massima, quantità di fumo degli incendi, raggio degli incendi
float suoloV(vec2 p){if(uRilievo<.5)return 0.;float m=max(abs(p.x),abs(p.y));return (m<8000.?texelFetch(uH0,ivec2(p/16.+512.),0).r:m<20000.?texelFetch(uH1,ivec2(p/40.+512.),0).r:uBase)-uBase;}
float tettoP(vec2 q,float r,out float v){float e=uPolverone.x-r,x=r/uPolverone.y;v=0.;if(e<0.||x>1.6)return -1.;float te=e/420.;vec3 g=textureLod(uRum,vec3(q*.00037,.21),0.).rgb,g2=textureLod(uRum,vec3(q*.0017,uPolverone.z*.004),0.).rgb;float k=smoothstep(1.55,.55,x+(g.g-.5)*.9);
 v=k*uPolverone.w*(.05+.95*exp(-te/24.))*smoothstep(.0,.35,g.b*.8+g2.b*.5-.28-te*.0035);return (1.5+20.*smoothstep(0.,1.,te/3.2)+uPolv2.x*(1.-exp(-te/5.5))*smoothstep(0.,1.,te/2.5))*(.3+1.5*smoothstep(.3,.75,g2.r))*(.35+.65*k);}
vec4 polvere(vec3 d,float D,float caso,out float zd){vec3 S=vec3(0.);float T=1.,za=0.;zd=0.;float R=min(uPolverone.x,uPolverone.y*1.6),hm=uPolv2.x*1.9+40.;vec2 o=uCam.xz;float aa=dot(d.xz,d.xz),b=dot(o,d.xz),c=dot(o,o)-R*R,h=b*b-aa*c;if(h<=0.||aa<1e-9)return vec4(S,1.);h=sqrt(h);float t0=max((-b-h)/aa,0.),t1=min((-b+h)/aa,D);
 float hi=uRilievo>.5?hm+350.:hm;vec2 su_=sfera(uCam,d,hi);if(quota(uCam)>hi){if(su_.y<su_.x||su_.y<0.)return vec4(S,1.);t0=max(t0,su_.x);}else t1=min(t1,su_.y);if(t1<=t0)return vec4(S,1.);
 float t=t0,pr=0.,mu=dot(d,uSole),fase=.75+.5*mu*mu;t+=caso*max(12.,t*.01);for(float i=0.;i<uPassiP;i++){if(t>=t1||T<.02)break;vec3 p=uCam+d*t;vec2 q=sulSuolo(p);float r=length(q),v,H=tettoP(q,r,v),fine=max(7.,t*.011),z=quota(p)-suoloV(q);
  if(H<0.||v<.004||z>H*1.25){float su=z-max(H,20.)*1.1;t+=max(fine*1.5,min(su>0.?su/max(-d.y,.06)*.8:60.,420.));continue;}
  vec2 u=q/max(r,1.);vec3 w=vec3(q-u*(uPolverone.z*17.-min(uPolverone.x/420.,40.)*2.),z*1.15-uPolverone.z*5.).xzy/190.;float n=grosso(w)*.66+textureLod(uRumN,w*4.3+.3,0.).r*.24+textureLod(uRumN,w*13.,0.).g*.10,x=z/H;
  float q1=smoothstep(.0,.10,n-.25-.55*smoothstep(.1,1.2,x)+.10*(1.-x))*v*.07;
  if(q1>1e-4){float dt=min(fine,t1-t+1.),so=0.;vec3 L=vec3(uSole.x,max(uSole.y,.1),uSole.z)/190.;for(int k=0;k<2;k++){float l=k==0?14.:48.;vec3 w2=w+L.xyz*l;float x2=(z+max(uSole.y,.1)*l)/H;so+=smoothstep(.0,.16,grosso(w2)-.22-.55*smoothstep(.1,1.2,x2))*v*.05*(k==0?22.:60.);}
   float al=clamp(x,0.,1.),e=exp(-q1*dt);vec3 a=vec3(.40,.365,.325),sl=soleA(p),ci=cieloA(dot(su(p),uSole)),lv=uLume.xyz-p;float dl=length(lv);
   vec3 wl=w+lv/dl*vec3(26./190.);float ol=exp(-smoothstep(.0,.16,grosso(wl)-.2-.55*smoothstep(.1,1.2,(z+lv.y/dl*26.)/H))*v*2.2),cv=mix(.35,1.,smoothstep(.3,.72,n));vec3 lc=a*cv*(sl*fase*(exp(-so)*.34+exp(-so*.2)*.13)*mix(.55,1.,al)+ci*(.25+.5*al)+uLumeC*PI*sq(uLume.w/max(dl,uLume.w))*(.03+.30*ol*(.4+.6*al)));
   S+=T*(1.-e)*lc;zd+=T*(1.-e)*t;za+=T*(1.-e);T*=e;}
  t+=fine*(q1>1e-4?1.:1.7);}
 zd=za>0.?zd/za:D;return vec4(S,T<.02?0.:T);}
void main(){vec4 a=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(a.xyz);float D=decD(textureLod(uScena,vUv,0.).a);
 float caso=fract(52.9829189*fract(dot(gl_FragCoord.xy+uGiro*5.588238,vec2(.06711056,.00583715)))),mu=dot(d,uSole),fase=.72+.45*mu*mu+1.5*pow(max(mu,0.),12.);
 vec3 C=vec3(0.);float T=1.,zs=0.,za=0.;vec2 J=uNubeSi>.5?cilindro(uCam,d):vec2(1.,-1.);J=vec2(max(J.x,0.),min(J.y,D));
 if(J.y>J.x){float L=J.y-J.x,mn=max(min(L/uPassi,uBox.x*.05),L/110.),t=J.x+mn*caso,ph=fract(uFase),ph2=fract(ph+.5),w=abs(ph*2.-1.),dentro=0.,pr=0.;
  float fitto=uGetti.y>0.?mix(2.1,1.,smoothstep(20.,70.,uGetti.y)):1.;vec3 al0=(1.+.28)*mix(vec3(.58,.47,.36),vec3(1.),uTerra);
  for(int i=0;i<230;i++){if(t>=J.y||T<.012)break;vec3 p=uCam+d*t;float fine=max(uLam*.0078,t*.0011),dv=mn;vec2 c;vec4 s=campo2(p,c);float b=corpo(s);
   if(b>=.006){
    if(pr>fine*4.){t-=pr*(1.-caso*.3);pr=0.;dentro=ceil(mn/fine/2.)+2.;t+=fine*2.*caso;continue;}
    vec3 P=(p-uCentro)/uLam*fitto,q1=P-correnteN(p,c,ph-.5),q2=P-correnteN(p,c,ph2-.5)+.43;gLod=log2(t*uAng/uLam*fitto*float(textureSize(uRumN,0).x));float n1_=rumore(q1),g1_=gFine,n2_=rumore(q2);gFine=mix(gFine,g1_,smoothstep(-.06,.06,n1_-w*.34-n2_+(1.-w)*.34));float n=clamp(nascono(n1_,n2_,w),0.,1.),q=quanta(b,n);dv=q>uEst*1e-3?fine:fine*mix(2.,5.,smoothstep(.0,.35,1.-log2(b/.012+1e-5)*.25));dv=max(dv,fine*(1.+t/max(uLam,1.)*.0));
    if(q>uEst*1e-3){vec2 l=luceN(uLuceN,p,c);float so=0.,sc=0.;
     // luce del sole attraverso i lobi vicini, a passi che si allungano; poi uno sguardo verso l'alto per la luce del cielo
     vec3 A=asse(p);vec2 sposta=c-vec2(length(A.xy),A.z);float x=.006+.006*caso,dx=.016;for(float k=0.;k<uPassiL+.5;k++){bool alto=k>uPassiL-.5;vec3 D_=alto?vec3(0.,1.,0.):uSole;float h=alto?.035:x;vec3 p2=p+D_*h*uLam,A2=asse(p2);vec2 c2=vec2(length(A2.xy),A2.z)+sposta;vec4 s2=sagoma(c2);float b2=corpo(s2)+getti_(A2)*.3,n2=clamp(nascono(grosso(q1+D_*h*fitto),grosso(q2+D_*h*fitto),w),0.,1.),qq=quanta(b2,n2);if(alto)sc=qq*.05*uLam;else{so+=qq*dx*uLam;x+=dx;dx*=1.9;}}
     float vap=clamp(s.y*1.5/(s.x*.9+s.y*1.5+1e-4),0.,1.)*uTerra;if(uAcquaN>.5)vap=1.;vap=max(vap,uBianca*smoothstep(.34,.72,(c.y+(n-.5)*uLam*.12)/uCentro.y));vec3 al=mix(uPolvereC*al0,vec3(.9,.9,.895)*(uAcquaN>.5?.86:1.),vap);al=mix(al,vec3(.50,.235,.135),smoothstep(.015,.3,s.z)*uRosso*(1.-.55*vap));
     if(uGetti.y>0.){l=max(l,vec2(.42,.5));so=so/(1.+so*.38);} // terra chiara del deserto: la luce rimbalza tra i granelli e arriva anche in profondità
     vec3 sl=soleA(p),ci=cieloA(dot(su(p),uSole));float dir=mix(exp(-so)*.72+exp(-so*.22)*.28,exp(-so)*.66+exp(-so*.25)*.3+exp(-so*.05)*.2,uBianca),cav=.25+.75*exp(-sc*.7),riga=mix(mix(.5,.4,uBianca),mix(1.08,1.2,uBianca),smoothstep(.34,.76,n))*mix(1.,mix(.54,1.27,smoothstep(.3,.72,gFine)),.35+.65*uBianca);
     vec3 lc=al*(sl*l.r*(.02+.74*dir)*fase*riga+mix(vec3(dot(ci,vec3(.45,.4,.15)))*vec3(1.05,1.,.93),ci,mix(.35,.12,uCoppa)+.65*vap)*mix(1.,l.g,uGetti.y>0.?.72:1.)*cav*riga*.6+sl*(uGetti.y>0.?.045:.02)*(.3+l.g));
     vec3 lv=uLume.xyz-p;float dl=length(lv);lc+=al*uLumeC*sq(uLume.w/max(dl,uLume.w))*mix(.5,.16,min(uStorto*2.,1.))*exp(-dl/(uLume.w*5.))*(.12+1.05*smoothstep(.25,.85,n))*cav;lc+=al*sl*max(uSole.y,0.)*.16*cav*riga*exp(-max(p.y,0.)/uLam*3.)*uCoppaT;
     float K=pow(s.z,.55)*uTK*(1.32-.7*n*uRuvido-.62*smoothstep(.3,.75,n)*uStorto);lc+=calore(K)*smoothstep(700.,1500.,K)*mix(1.,.5,uStorto);float e=exp(-q*dv),f=T*(1.-e);C+=f*lc;zs+=f*t;za+=f;T*=e;dentro=6.;}
    pr=0.;}
   else if(dentro>0.){dv=fine*2.;dentro--;pr=0.;}else pr=dv;
   t+=dv;}}
 if(uWil.w>.002){vec3 oc=uCam-vec3(0.,uWil.x,0.);float b=dot(oc,d),c=dot(oc,oc)-uWil.y*uWil.y,h=b*b-c;if(h>0.){h=sqrt(h);float t0=max(-b-h,0.),t1=min(-b+h,D),c2=dot(oc,oc)-uWil.z*uWil.z,h2=b*b-c2;float i0=t1,i1=t1;if(h2>0.){h2=sqrt(h2);i0=clamp(-b-h2,t0,max(t1,t0));i1=clamp(-b+h2,t0,max(t1,t0));}else{i0=i1=mix(t0,t1,.5);}
  vec4 F=guscio(d,t0,i0,caso),B=guscio(d,i1,t1,caso);C=F.rgb+F.a*(C+T*B.rgb);if(za<.02){float f=1.-F.a*B.a;zs+=f*mix(t0,t1,.3);za+=f;}T*=F.a*B.a;}}
 zs=za>0.?zs/za:min(D,1e7);
 for(int i=0;i<4;i++){float t;vec4 g=strato(uStrati[i],d,D,t);if(g.a>.001){if(za>.02&&t>zs){C+=T*g.a*g.rgb;}else C=mix(C,g.rgb,g.a);T*=1.-g.a;if(za<.02){zs=t;}}}
 if(uPassiP>.5&&uPolverone.w>0.){float zp;vec4 F=polvere(d,D,caso,zp);if(F.a<.999){if(za>.02&&zs<zp)C+=T*F.rgb;else C=F.rgb+F.a*C;float f=1.-F.a;zs=za>.02?mix(zs,zp,f*(zs<zp?T:1.)):zp;za=max(za,f);T*=F.a;}}
 if(uCumuli.z>0.){vec2 f=fetta(d,D);if(f.y>f.x){float m=clamp(length(uCam.xz-uVento.xy),f.x,f.y);vec4 F=cumuli(d,f.x,m,caso);C=F.rgb+F.a*C;float T0=T*F.a;if(T>.02){vec4 B=cumuli(d,m,f.y,caso);C+=T0*B.rgb;T0*=B.a;}if(za<.02)zs=F.a<.9?mix(f.x,m,.5):zs;T=T0;}}if(T<.012)T=0.;o=vec4(C,T);oD=vec4(zs,0.,0.,1.);}`;

// Luce dentro la nube: quanto sole (r) e quanto cielo (g) arrivano in ogni punto. Cilindro a fette d'angolo, affiancate in una tessitura.
export const LUCE_NUBE_F = COMUNE + GLSL_CAMPO + `in vec2 vUv;out vec4 o;
float den(vec3 p){float b=corpo(campoL(p));return b*smoothstep(.03,.2,b)*uEst;} // solo dove il fumo si vede: l'alone rado attorno non deve fare ombra
void main(){vec2 g=vUv*vec2(6.,4.);vec2 k=floor(g),f=fract(g);float an=(k.y*6.+k.x+.5)/24.*6.2831853;vec3 p=vec3(uVento.xy*spinta_(f.y*uBox.y),0.).xzy;p=vec3(cos(an)*f.x*uBox.x,f.y*uBox.y,sin(an)*f.x*uBox.x)+vec3(p.x,0.,p.z);
 vec3 l=normalize(vec3(uSole.x,max(uSole.y,.06),uSole.z));float m=uBox.z*.035,A=0.,x=m,d=m;for(int i=0;i<11;i++){A+=den(p+l*x)*d;d*=1.3;x+=d;}
 float B=0.;x=m*1.3;d=m*1.8;for(int i=0;i<4;i++){B+=(den(p+vec3(0.,x,0.))*2.+den(p+vec3(x,x*.35,0.))+den(p+vec3(-x,x*.35,0.))+den(p+vec3(0.,x*.35,x))+den(p+vec3(0.,x*.35,-x)))/6.*d;d*=1.9;x+=d;}
 o=vec4(exp(-A*.17)*.84+.16*exp(-A*.035),exp(-B*.13)*.78+.22*exp(-B*.03),0.,1.);}`;

export const FONDI_F = `in vec2 vUv;layout(location=0) out vec4 o;layout(location=1) out vec4 oD;uniform sampler2D uN_,uD_,uP_;uniform mat4 uInv,uVPp;uniform vec3 uCam;uniform float uMisto;uniform vec2 uPx;
float lu(vec3 c){return 1./(1.+max(c.r,max(c.g,c.b)));}
void main(){vec4 c=textureLod(uN_,vUv,0.),lo=c,hi=c,m=vec4(0.);float z=textureLod(uD_,vUv,0.).r;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec4 s=textureLod(uN_,vUv+vec2(i,j)*uPx,0.);lo=min(lo,s);hi=max(hi,s);m+=s;}
 vec4 a=uInv*vec4(vUv*2.-1.,1.,1.);vec3 p=uCam+normalize(a.xyz)*max(z,1.);vec4 q=uVPp*vec4(p,1.);vec2 u=q.xy/q.w*.5+.5;float k=uMisto;if(q.w<=0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))k=1.;
 m/=9.;vec4 h=textureLod(uP_,u,0.),e=(hi-lo)*.35+.004*abs(m);h=clamp(h,lo-e,hi+e);o=mix(h,c,k);if(any(isnan(o))||any(isinf(o)))o=vec4(0.,0.,0.,1.);oD=vec4(z,0.,0.,1.);}`;

export const COMPONI_F = COMUNE + `in vec2 vUv;out vec4 o;uniform sampler2D uScena,uNube,uNubeZ,uAria;uniform mat4 uInv;uniform vec2 uPx;uniform float uCaligine;
void main(){vec4 s=textureLod(uAria,vUv,0.),n=textureLod(uNube,vUv,0.)*.4+(textureLod(uNube,vUv+uPx*vec2(.5,.5),0.)+textureLod(uNube,vUv+uPx*vec2(-.5,.5),0.)+textureLod(uNube,vUv+uPx*vec2(.5,-.5),0.)+textureLod(uNube,vUv+uPx*vec2(-.5,-.5),0.))*.15;
 // aria davanti alla nube: quota media tra occhio e nube, senza ripetere l'integrale
 vec3 c=n.rgb;if(n.a<.999){float z=textureLod(uNubeZ,vUv,0.).r;vec4 a=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(a.xyz);float h0=max(quota(uCam),0.),h1=max(quota(uCam+d*z),0.),dh=h1-h0;vec2 H=vec2(8e3,1200.),m=abs(dh)>50.?H*(exp(-h0/H)-exp(-h1/H))/dh:exp(-h0/H);
  vec3 k=vec3(5.8e-6,13.5e-6,33.1e-6)*m.x*z+4.4e-6*uCaligine*m.y*z;k*=mix(1.,mix(.5,.3,smoothstep(.02,.16,-d.y)),1.-smoothstep(1e5,3e5,z));vec3 T=exp(-k);vec3 e=normalize(vec3(d.x,max(d.y,.02),d.z));c=c*T+cielo(e)*(1.-T)*(1.-n.a)*step(h0,6e4);}
 o=vec4(s.rgb*n.a+c,1.);}`;

// Blocchi e massi lanciati dal cratere: traiettoria balistica esatta calcolata nel vertice, un segmento tra due istanti.
export const MASSI_V = COMUNE + `uniform mat4 uVP;uniform vec2 uRis;uniform vec4 uMas,uMas2;uniform sampler2D uLanci;out vec2 vO;out vec3 vC;out float vA,vD;
vec3 dove(float t,vec4 h,out float v){float x=mix(.12,.98,sqrt(h.x)),ph=h.y*6.2831853;vec2 e=vec2(cos(ph),sin(ph));float tl=pow(x,2.5)*uMas.y,s=t-tl;vec4 L=textureLod(uLanci,vec2(x,.5),0.);float ob=1.+dot(e,uMas2.xy)*uMas2.z;v=L.r*(.62+.75*h.z)*ob;float a=.62+.34*h.w;s=max(s,0.);
 float r=x*uMas.x+v*cos(a)*s,z=v*sin(a)*s-4.905*s*s;if(t<tl)z=-1e6;return vec3(e.x*r,z-r*r/(2.*RT),e.y*r);}
void main(){float i=float(gl_InstanceID);vec4 h=vec4(hash(vec2(i,1.7)),hash(vec2(i,5.3)),hash(vec2(i,9.1)),hash(vec2(i,3.9)));float v;vec3 a=dove(uMas.z-uMas.w,h,v),b=dove(uMas.z,h,v);
 vO=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=vec4(2.,2.,2.,1.);if(b.y<-60.||a.y<-1e5)return;vec4 A=uVP*vec4(a,1.),B=uVP*vec4(b,1.);if(A.w<1.||B.w<1.)return;
 vec2 p=A.xy/A.w*uRis*.5,q=B.xy/B.w*uRis*.5,d=q-p;float l=length(d);d=l>.01?d/l:vec2(0.,1.);float g=uMas2.w*(.3+3.*pow(h.z*h.w,3.)),px=g*uRis.y/B.w,r=max(px,.55);if(r<.02)return;vec2 s=mix(p-d*r,q+d*r,vO.y*.5+.5)+vec2(-d.y,d.x)*vO.x*r;
 vA=min(1.,px/.55)*min(1.,3./(1.+l*.12));vD=B.w;float T=mix(2100.,500.,smoothstep(0.,1.,(uMas.z/uMas.y)*.12+h.x*.8));vC=calore(T)*step(900.,T);gl_Position=vec4(s/uRis*2.,0.,1.);}`;
export const MASSI_F = COMUNE + `in vec2 vO;in vec3 vC;in float vA,vD;out vec4 o;uniform sampler2D uScena;uniform vec2 uRis;uniform vec3 uPolvereC,uMassoL;
void main(){if(decD(textureLod(uScena,gl_FragCoord.xy/uRis,0.).a)<vD*.985)discard;float r=dot(vO,vO);if(r>1.)discard;vec3 n=vec3(vO,sqrt(1.-r));o=vec4((uPolvereC*.7*uMassoL*(.45+.55*max(0.,n.y))+vC),1.)*vA*smoothstep(1.,.7,r);}`;

