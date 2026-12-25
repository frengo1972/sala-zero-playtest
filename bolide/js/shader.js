// Shader della scena. Origine nel punto d'impatto, y verso l'alto, x est, z sud, metri. La Terra è una sfera vera:
// q è la posizione sul suolo misurata lungo la superficie, e da q si passa ai punti nello spazio.
import { GLSL_NUBE } from './nube.js';

export const COMUNE = `
const float PI=3.14159265,RT=6.371e6;
uniform vec3 uCam,uSole;uniform float uTempo,uNotte;uniform vec4 uLume;uniform vec3 uLumeC;
uniform sampler2D uTras,uCielo;uniform highp sampler3D uRum;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 r3(vec3 p){return textureLod(uRum,p,0.).rgb;}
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
// Corpo nero: T in kelvin, bianco a 6000 K. Tre lunghezze d'onda della legge di Planck.
vec3 calore(float T){return 900.*exp(-vec3(22130.,26160.,31970.)*(1./max(T,300.)-1./6000.));}
// distanze nel canale alfa: logaritmo, perché vanno da un metro a centomila chilometri
float codD(float d){return log2(max(d,.5));}float decD(float a){return exp2(a);}
// irraggiamento della palla di fuoco: uLume.xyz posizione, uLume.w raggio; uLumeC radianza
vec3 lume(vec3 p,vec3 N,float avvolge){vec3 l=uLume.xyz-p;float d2=dot(l,l),d=sqrt(d2);return uLumeC*PI*uLume.w*uLume.w/max(d2,uLume.w*uLume.w)*max(0.,(dot(N,l/d)+avvolge)/(1.+avvolge));}
`;

// Polvere dei crolli: uno strato basso che cresce dietro il fronte d'urto e si posa lentamente.
export const POLVERONE = `uniform vec4 uPolverone; // fronte, raggio dei crolli, tempo, forza
vec3 polverone(vec3 c,vec3 P,vec2 q,float alt,float D,vec3 sl,vec3 ci){if(uPolverone.w<=0.)return c;float r=length(q),x=r/uPolverone.y;if(x>1.7||r>uPolverone.x)return c;
 float T=uPolverone.z,e=(uPolverone.x-r)/420.;vec2 u=q/max(r,1.);vec3 n1=r3(vec3((q-u*T*9.)*.00045,T*.004)),n2=r3(vec3((q-u*T*14.)*.0019,T*.011+.4)),n3=r3(vec3((q-u*T*16.)*.0074,alt*.006-T*.02));
 float n=n1.b*.5+n2.b*.3+n3.r*.2,H=(18.+min(e,40.)*5.)*(.35+1.3*n1.b),d=uPolverone.w*smoothstep(1.5,.6,x+(n1.g-.5)*.8)*smoothstep(0.,4.,e)*(.2+.8*exp(-e/16.))*smoothstep(.3,.68,n+.1);
 vec3 V=(uCam-P)/D;float k=1.-exp(-d*1.25*exp(-max(alt,0.)/H)*min(1./max(V.y,.12),5.));vec3 a=vec3(.36,.34,.315)*(sl*(.16+.5*max(uSole.y,0.))*(.45+1.1*n)+ci*.62+lume(P+vec3(0.,H,0.),vec3(0.,1.,0.),.5)*.25);return mix(c,a,clamp(k,0.,.985));}
`;

export const TRAS_F = `in vec2 vUv;out vec4 o;const float RT=6.371e6;
void main(){float s=vUv.x*2.-1.,mu=sign(s)*s*s,h=vUv.y*vUv.y*9e4,r=RT+h;float b=r*mu,c=r*r-(RT+1e5)*(RT+1e5),t=-b+sqrt(max(0.,b*b-c));
 float g=b*b-(r*r-RT*RT);vec3 od=vec3(0.);for(int i=0;i<48;i++){float f=(float(i)+.5)/48.,x=t*f*f,w=t*2.*f/48.,k=max(sqrt(r*r+x*x+2.*r*x*mu)-RT,0.);od+=vec3(exp(-k/8e3),exp(-k/1200.),max(0.,1.-abs(k-25e3)/15e3))*w;}
 vec3 T=exp(-vec3(5.8e-6,13.5e-6,33.1e-6)*od.x-4.4e-6*od.y-vec3(.65,1.88,.085)*1e-6*od.z);
 float omb=mu<0.?smoothstep(-6e9,3e9,-g):1.;o=vec4(T*omb,1.);}`;

// Diffusione nell'aria tra due punti del raggio. Usata dal cielo, dal suolo lontano e dalla vista dallo spazio.
const ARIA = `
uniform float uCaligine,uPassiA;
vec3 aria(vec3 o,vec3 d,float t1,out vec3 T,float caso){vec2 a=sfera(o,d,9e4);T=vec3(1.);float t0=max(a.x,0.);t1=min(t1,a.y);if(a.y<a.x||t1<=t0)return vec3(0.);
 float N=uPassiA,mu=dot(d,uSole),h0=quota(o),dentro=smoothstep(6e4,2e4,h0),L=t1-t0,od1=0.,od2=0.;vec3 R=vec3(0.),M=vec3(0.),X=vec3(0.),B=vec3(5.8e-6,13.5e-6,33.1e-6);float bM=4e-6*uCaligine;
 for(float i=0.;i<N;i++){float f=(i+caso)/N,g=mix(f,f*f,dentro),w=mix(1.,2.*f,dentro)*L/N;vec3 p=o+d*(t0+L*g);float h=max(quota(p),0.);vec2 e=vec2(exp(-h/8e3),exp(-h/1200.));od1+=e.x*w*.5;od2+=e.y*w*.5;
  vec3 Tv=exp(-B*od1-bM*1.1*od2);od1+=e.x*w*.5;od2+=e.y*w*.5;float ms=dot(su(p),uSole);vec3 s=trasmissione(h,ms);R+=Tv*s*e.x*w;M+=Tv*s*e.y*w;X+=Tv*(B*e.x+bM*e.y)*w*(cieloA(ms)-vec3(.0011,.0016,.0028));}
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
 return r*(1.+n*smoothstep(.3,1.,r/uCrat.x)*smoothstep(5.,1.,r/uCrat.x)*.85);}
// Asperità del cratere: orlo frastagliato, canaloni sulle pareti, gobbe nei detriti
float rugo(vec2 q){float R=uCrat.x,r=length(q);if(uCrat.z>.5||R<2.||r>R*3.4)return 0.;float x=raggio(q)/R,A=min(R*.05,140.)*smoothstep(0.,8.,uCrat.w);vec2 u=r>1.?q/r:vec2(0.),p=q/R;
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
uniform sampler2D uC0,uC1,uC2,uGlobo,uNuvole,uRegione;uniform vec4 uReg;uniform mat3 uGeo;uniform vec4 uTinta;uniform vec3 uPolvereC;
vec2 geo(vec2 q){vec3 n=uGeo*nelloSpazio(q,0.).xyz;return n.xy;}
vec2 lonlat(vec3 p){vec3 n=uGeo*normalize(vec3(p.x,p.y+RT,p.z));return vec2(atan(n.y,n.x)/(2.*PI)+.5,.5-asin(clamp(n.z,-1.,1.))/PI);}
vec3 globo(vec3 p,float lod){vec2 u=lonlat(p);vec3 c=textureLod(uGlobo,u,lod).rgb;vec2 r=(u-uReg.xy)*uReg.zw;vec2 b=abs(r-.5)*2.;float k=smoothstep(1.,.75,max(b.x,b.y));if(k>0.)c=mix(c,textureLod(uRegione,r,max(0.,lod-2.)).rgb,k);return c;}
`;
const SUPERFICIE = COMUNE + RILIEVO + PELLE + POLVERONE + `uniform float uAcqueV;
uniform sampler2D uM0,uM1,uM2;uniform vec4 uFronte;uniform vec4 uBruciato;uniform float uLiscia,uOndeT;uniform sampler2D uOmbra;uniform vec3 uOmbraC;

// il canale a 16 bit arrotonda le distanze: un po' di caso evita gli anelli nella foschia
float codR(float d){float v=codD(d);return v+(hash(gl_FragCoord.xy)-.5)*exp2(floor(log2(max(abs(v),.1)))-10.);}
// Roccia messa a nudo: strati di colore diverso alle diverse profondità
vec3 strati(float z,float n){float k=z/uTinta.w*7.+n*1.2;vec3 a=uPolvereC;return a*mix(vec3(.62,.5,.42),vec3(1.12,1.08,1.),smoothstep(.2,.8,hr(k)))*mix(1.,.78,smoothstep(.55,.9,hr(k*3.7+4.)));}
vec4 mare(vec3 P,vec2 q,vec3 V,float D,float h,vec4 pr){vec3 U=su(P);float f=exp(-D/2600.),f2=exp(-D/2.2e4);vec2 w=q*.011;float T=uTempo;
 vec3 n1=(r3(vec3(w+T*vec2(.012,.007),T*.01))+r3(vec3(w.yx*vec2(1.7,-1.6)+.3,T*.013))-1.)*.7,n2=(r3(vec3(w*3.7-T*vec2(.02,-.03),.4+T*.02))+r3(vec3(w.yx*vec2(-7.9,8.3)+T*.04,.1))-1.)*.7,n3=r3(vec3(q*.0012,T*.004))-.5,n4=r3(vec3(q*.00013,.3))-.5;
 float e=max(4.,D*.0016),dr=(profilo(length(q)+e).x-profilo(max(length(q)-e,0.)).x)/(2.*e);vec2 u=length(q)>1.?q/length(q):vec2(0.);float RC=uCrat.y/26.;vec2 gm=vec2(0.);if(uCrat.z>.5&&pr.w>.003){float eg=max(RC*.012,D*.0016),g0=mosso(q,pr.w);gm=vec2(mosso(q+vec2(eg,0.),pr.w)-g0,mosso(q+vec2(0.,eg),pr.w)-g0)/eg;}
 float am=mix(.07,.3,f);vec3 N=normalize(U*1.+vec3((n1.x*.6+n2.x*.5)*am+n3.x*.08*f2,0.,(n1.y*.6+n2.y*.5)*am+n3.y*.08*f2)-vec3(u.x*dr+gm.x,0.,u.y*dr+gm.y));
 float rug=mix(.2,.05,f);vec3 R=reflect(-V,N);R.y=abs(R.y)+.01;float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);F=mix(F,F*.6,1.-f);float ms=dot(U,uSole);vec3 sl=soleA(P),ci=cieloA(ms);
 vec3 fondo=vec3(.004,.022,.036)*(1.+n4.x*.5);fondo=mix(fondo,vec3(.02,.13,.14),clamp(dr*dr*.8+smoothstep(0.,uCrat.y*.02,h)*.4,0.,.75));
 vec3 c=fondo*(ci*1.5+sl*max(ms,0.)*.7+lume(P,U,.3)*.5);vec3 rifl=mix(cielo(normalize(R)),ci*.9,smoothstep(3e5,2e6,length(P)));c+=rifl*F;vec3 H=normalize(V+uSole);float c2=max(dot(N,H),.05);
 c+=sl*exp(-(1./(c2*c2)-1.)/(rug*rug))/(4.*PI*rug*rug)*F*2.2*step(0.,ms);
 vec3 Lv=uLume.xyz-P;float dl=length(Lv);H=normalize(V+Lv/dl);c2=max(dot(N,H),.05);c+=uLumeC*PI*sq(uLume.w/max(dl,uLume.w))*exp(-(1./(c2*c2)-1.)/(rug*rug*2.))/(8.*PI*rug*rug)*F;
 float sch=0.;if(uCrat.z>.5&&pr.w>.003){vec2 p=q/RC;float x=length(p),t=uCrat.w/sqrt(RC)*.05,w=min(pr.w,1.);
  // schiuma: vene stirate verso l'esterno sopra chiazze più larghe
  float s1=r3(vec3(u*2.3,x*.35-t)).r,s2=r3(vec3(u*7.1,x*1.1-t*2.)).r,s3=r3(vec3(p*2.7,t)).r,s4=r3(vec3(p*9.3+s3*.3,t*2.)).r,s5=r3(vec3(p*31.+s4*.4,t*3.)).r;
  float g=s1*.2+s2*.17+s3*.27+s4*.22+s5*.14;sch=smoothstep(1.-w*.98,1.35-w*.75,g*.95+.17)*(.55+.45*s4);}float bi=smoothstep(.6,.78,r3(vec3(q*.021,T*.015)).g)*smoothstep(.45,.7,r3(vec3(q*.0031,T*.004)).b)*.45*f;sch=clamp(sch+bi,0.,1.);
 {vec3 Ns=normalize(N+vec3(n1.x,0.,n1.y)*.25);float la=dot(Ns,uSole);c=mix(c,vec3(.74,.78,.8)*(sl*max(la*.85+.1,0.)+ci*(.5+.4*Ns.y)+lume(P,Ns,.15)*.2),min(sch,1.)*.94);}return vec4(c,1.);}
vec4 superficie(vec3 P,vec2 q,vec3 V,float D){
 float m=max(abs(q.x),abs(q.y)),r=length(q),rr=raggio(q);vec4 pr=profilo(rr);vec3 U=su(P);float ms=dot(U,uSole);
 vec3 C=globo(P,clamp(log2(D/2.2e6),0.,5.));float acqua=smoothstep(.012,.045,C.b-C.r*1.12)*step(C.r,.12);if(uCrat.z>.5&&r<6e5)acqua=max(acqua,smoothstep(6e5,1e5,r));
 float loc=uRilievo*smoothstep(48000.,38000.,r);vec4 M=vec4(.5,.5,1.,1.);
 if(loc>0.){float a=smoothstep(7200.,8000.,m),b=smoothstep(18500.,20200.,m);vec2 u0=q/16384.+.5,u1=q/40960.+.5,u2=q/98304.+.5;
  vec4 M0=texture(uM0,u0),M1=texture(uM1,u1),M2=texture(uM2,u2);vec3 C0=texture(uC0,u0).rgb,C1=texture(uC1,u1).rgb,C2=texture(uC2,u2).rgb;
  M=mix(mix(M0,M1,a),M2,b);C=mix(C,mix(mix(C0,C1,a),C2,b)*uTinta.rgb,loc);acqua=mix(acqua,uAcqueV*smoothstep(.525,.49,M.a),loc);}
 if(uCrat.z<.5&&uCrat.x>1.)acqua*=smoothstep(1.7,2.9,r/uCrat.x+(r3(vec3(q/uCrat.x*.7,.2)).b-.5)*1.4);
 if(acqua>.99){vec4 a=mare(P,q,V,D,pr.x,pr);if(uPolverone.w>0.)a.rgb=polverone(a.rgb,P,q,0.,D,soleA(P),cieloA(ms));return a;}
 vec3 N;N.xz=(M.xy*2.-1.)*mix(1.,smoothstep(.55,1.25,r/max(uCrat.x,1.)),step(r,uCrat.x*1.25));N.y=sqrt(max(.02,1.-dot(N.xz,N.xz)));
 float vic=exp(-D/900.),vic2=exp(-D/3500.),vic3=exp(-D/14000.);
 vec3 d1=r3(vec3(P.x,P.y*1.4,P.z)*.0062)-.5,d2=r3(P*.031+.3)-.5,d3=r3(P*.17+.7)-.5,d4=r3(P*.9)-.5,d0=r3(vec3(q*.0009,.2))-.5;
 float verde=smoothstep(0.,.05,C.g-max(C.r,C.b)*1.02);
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
  vec3 ro=strati(max(-pr.x,0.)+s2.b*R*.02,s3.b*.6)*(1.+s4.g*.6+s5.r*.7),de=uPolvereC*(1.12+s3.g*.3+s4.r*.6+s5.g*.7)*mix(1.,1.25,smoothstep(1.7,1.,x));
  float fo=smoothstep(.45,.1,x+s3.b*.12);ro=mix(ro,uPolvereC*.85*(1.+s4.r*.8),fo*dentro);C=mix(C,mix(de,ro,dentro),nudo);}
 // città abbattuta: macerie grigie con la trama delle strade ancora leggibile
 if(uAcqueV>.5&&r<uPolverone.x){float f=smoothstep(uPolverone.y*1.1,uPolverone.y*.45,r*(1.+d0.r*.4))*smoothstep(0.,1500.,uPolverone.x-r)*(1.-nudo),l=dot(C,vec3(.35,.45,.2));C=mix(C,vec3(.2,.185,.165)*(.35+l*1.9)*(1.+d1.r*.7*vic3+d2.r*1.2*vic2),f*.82);}
 // bruciatura del lampo e polvere sollevata dal vento dello scoppio
 float br=smoothstep(uBruciato.x*1.15,uBruciato.x*.5,r*(1.+d0.r*.5+d1.r*.25))*uBruciato.y*(1.-nudo);C=mix(C,vec3(.022,.019,.017)*(1.+d2.r),br*(.45+.5*verde));
 float ro=smoothstep(uBruciato.z,uBruciato.z*.35,r*(1.+d0.g*.6))*uBruciato.w*(1.-nudo);C=mix(C,uPolvereC*.95*(1.+d1.g*.5),ro*.6);
 float sas=1.-verde*.5;N=normalize(N+(d1*.26*vic3+d2*.38*vic2+d3*.5*vic+d4*.45*exp(-D/160.))*sas*vec3(1.,.3,1.)*uLiscia);
 C*=1.+(d1.r*.3*vic3+d2.g*.6*vic2+d3.r*.8*vic+d4.g*.8*exp(-D/160.))*uLiscia;C=max(C,.004);
 // la normale va riportata sulla sfera lontano dal centro
 if(r>2e4){vec3 t=normalize(vec3(1.,-U.x/U.y,0.)),b=cross(t,U);N=normalize(t*N.x+U*N.y+b*N.z);}
 vec3 sl=soleA(P),ci=cieloA(ms);vec2 uo=(q-uOmbraC.xy)/uOmbraC.z+.5;vec2 om=vec2(1.);float bo=smoothstep(0.,.03,min(min(uo.x,1.-uo.x),min(uo.y,1.-uo.y)));if(bo>0.)om=mix(vec2(1.),textureLod(uOmbra,uo,0.).rg,bo);
 vec3 c=C*(sl*max(dot(N,uSole),0.)*om.r*om.g+ci*M.b*(.65+.35*N.y)*(.45+.55*om.g)+lume(P,N,.12));
 // roccia fusa e ancora rovente
 float T=pr.z;if(T>500.){float n=r3(vec3(q/R*3.1,.2+uTempo*.002)).r*.5+r3(vec3(q/R*13.,.6)).r*.32+r3(vec3(q/R*47.,.1)).r*.18;c+=calore(T*(1.12-smoothstep(.3,.72,n)*.62))*.9;}
 // il fronte d'urto solleva una riga di polvere
 float w=max(uFronte.y,D*.0016),k=exp(-sq((r-uFronte.x)/w))*uFronte.z;c+=(sl*.5+ci)*mix(uPolvereC,vec3(.75),.4)*k*(.55+d0.r+d1.g);
 if(acqua>0.)c=mix(c,mare(P,q,V,D,pr.x,pr).rgb,acqua);
 if(uPolverone.w>0.)c=polverone(c,P,q,0.,D,sl,ci);return vec4(c,1.);}
`;
export const TERRA_F = SUPERFICIE + `in vec3 vP;in vec2 vQ;out vec4 o;uniform vec4 uFuori;
void main(){if(max(abs(vQ.x-uFuori.x),abs(vQ.y-uFuori.y))<uFuori.z)discard;vec3 V=uCam-vP;float D=length(V);o=vec4(superficie(vP,vQ,V/D,D).rgb,codR(D));}`;

export const VOLTA_V = `out vec3 vD;out vec2 vUv;uniform mat4 uInv;uniform vec3 uCam;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;vUv=p*.5+.5;vec4 a=uInv*vec4(p,1.,1.);vD=a.xyz/a.w-uCam;gl_Position=vec4(p,1.,1.);}`;
// Oltre la maglia: il resto del globo, le stelle, il sole.
export const LONTANO_F = SUPERFICIE + `in vec3 vD;out vec4 o;
void main(){vec3 d=normalize(vD);vec2 t=sfera(uCam,d,0.);if(t.y>t.x&&t.x>0.){vec3 P=uCam+d*t.x;o=vec4(superficie(P,sulSuolo(P),-d,t.x).rgb,codR(t.x));return;}
 float s=dot(d,uSole);vec3 c=SOLE0*(smoothstep(.99992,.99996,s)*400.+exp((s-1.)*9000.)*2.);
 {vec3 q=d*170.;vec3 i=floor(q),f=fract(q)-.5;float h=hash(i.xy+i.z*37.1),k=hash(i.yz+i.x*17.7);vec3 j=vec3(h,k,hash(i.xz+9.))-.5;float m=pow(h,46.)*1.6+step(.996,k)*.35;
  c+=mix(vec3(1.,.78,.6),vec3(.7,.83,1.),k)*m*smoothstep(.13,0.,length(f-j*.6))*.09;c+=vec3(.55,.6,.75)*.0011*smoothstep(.34,0.,abs(dot(d,normalize(vec3(.5,.42,-.75)))))*(.4+textureLod(uRum,d*1.3,0.).r);}
 o=vec4(c,codD(1e9));}`;

// Aria davanti a tutto, nuvole lontane, deformazione del fronte d'urto.
export const ARIA_F = COMUNE + ARIA + PELLE + `in vec3 vD;in vec2 vUv;out vec4 o;uniform sampler2D uScena;uniform vec4 uFronte;uniform vec3 uScoppio;uniform mat4 uVP;uniform float uGiro,uAlte,uVarco,uAstro;
void main(){vec3 d=normalize(vD);vec2 uv=vUv;
 float lampo=0.;if(uFronte.w>0.){vec3 l=uScoppio-uCam;float b=dot(l,d),q=sqrt(max(0.,dot(l,l)-b*b)),R=uFronte.x,x=(R-q)/R;if(b>0.&&x>-.01&&x<.12){float k=exp(-x*55.)*smoothstep(-.004,.002,x);vec3 a=normalize(uCam+d*b-uScoppio);vec4 s=uVP*vec4(uCam+d*b+a*R*.03,1.);uv+=(s.xy/s.w*.5+.5-vUv)*k*uFronte.w;lampo=k*uFronte.w;}}
 vec4 s=textureLod(uScena,clamp(uv,0.,1.),0.);float D=decD(s.a),sfo=step(D,5e8);vec3 T;if(quota(uCam)>2e4){vec2 z=sfera(uCam,d,0.);if(z.y>z.x&&z.x>0.&&abs(D-z.x)<z.x*.03)D=z.x;}float g=fract(52.9829189*fract(dot(gl_FragCoord.xy+uGiro*5.588238,vec2(.06711056,.00583715))));
 vec3 c=s.rgb;
 // nuvole: uno strato vero dalla mappa, visto dall'alto; l'onda d'urto e il getto lo aprono
 float hc=quota(uCam);if(uAlte>0.){float H=6500.;vec2 t=sfera(uCam,d,H);float tt=hc>H?t.x:t.y;if(t.y>t.x&&tt>0.&&tt<D){vec3 p=uCam+d*tt;vec2 q=sulSuolo(p);vec2 u=lonlat(p);float lod=clamp(log2(tt/4e6),0.,5.),n=textureLod(uNuvole,u,lod).r;
   float k=1./max(tt/3e5,1.);vec3 r1=textureLod(uRum,vec3(q*1.1e-5,.3),0.).rgb,r2=textureLod(uRum,vec3(q*6.1e-5,.7),0.).rgb;n=clamp(n+(r1.r-.5)*.5*k*smoothstep(.02,.3,n)+(r2.r-.5)*.35*k*smoothstep(.05,.4,n),0.,1.);float a=smoothstep(.12,.85,n)*uAlte;
   a*=smoothstep(uVarco*.6,uVarco*1.5+1.,length(q));a*=hc>H?1.:smoothstep(.0,.12,d.y)*.7;vec3 U=su(p);float ms=dot(U,uSole);vec3 l=SOLE0*trasmissione(H,ms)*(max(ms,0.)*.5+.05)+cieloA(ms)*.6;c=mix(c,vec3(.86)*l+lume(p,-U,.6)*.4,a*.95);}}
 vec3 a=aria(uCam,d,D,T,.5);
 // come il filtro che si usa nelle foto aeree: davanti al suolo resta una parte della foschia
 float fil=mix(1.,.3,sfo*(1.-smoothstep(1e5,3e5,D))*smoothstep(.02,.16,-d.y));c=c*pow(T,vec3(fil))+a*fil;c+=(cieloA(uSole.y)+vec3(.02))*lampo*.35;
 if(uAstro>0.){vec3 l=uLume.xyz-uCam;float dl=length(l);if(dl<D){float an=length(cross(d,l/dl))/(uLume.w*.4/dl+.0012);if(dot(d,l)>0.)c+=uLumeC*uAstro*exp(-an*an);}}o=vec4(c,s.a);}`;

// Ombra del rilievo (r) e della nube (g) sul terreno
export const OMBRA_F = COMUNE + RILIEVO + GLSL_NUBE + `in vec2 vUv;out vec4 o;uniform vec3 uOmbraC,uBMin,uBMax;uniform sampler2D uS,uDetr;uniform float uK,uFluido;uniform vec4 uDet;
void main(){vec2 q=uOmbraC.xy+(vUv-.5)*uOmbraC.z;vec3 l=normalize(vec3(uSole.x,max(uSole.y,.03),uSole.z)),p=vec3(q.x,suolo(q)+uOmbraC.z*.0006,q.y);float s=1.,t=uOmbraC.z*.002;
 for(int i=0;i<44;i++){vec3 x=p+l*t;float h=x.y-suolo(x.xz);s=min(s,.5+h/(t*.016+uOmbraC.z*.0004));if(s<=0.)break;t+=max(uOmbraC.z*.0018,abs(h)*.8)+t*.03;}s=clamp(s,0.,1.);
 float tau=0.;if(uFluido>.5){vec3 a=(uBMin-p)/l,b=(uBMax-p)/l,mi=min(a,b),ma=max(a,b);float t0=max(max(mi.x,mi.y),max(mi.z,0.)),t1=min(ma.x,min(ma.y,ma.z));
 if(t1>t0){float dt=(t1-t0)/24.;for(int i=0;i<24;i++){vec4 c=tri(uS,griglia(p+l*(t0+(float(i)+.5)*dt)));tau+=(c.x+c.z*.5)*uK*dt;}}}
 if(uDet.w>0.){float T=(uDet.x+uDet.y)*1.5,dt=T/30.;for(int i=0;i<30;i++){vec3 x=p+l*(float(i)+.5)*dt;vec2 u=vec2(length(x.xz)/uDet.x,x.y/uDet.y);if(u.x<1.&&u.y<1.)tau+=textureLod(uDetr,u,0.).r*uDet.w*dt*.35;}}
 o=vec4(s,exp(-tau*1.1)*.93+.07,0.,1.);}`;

// ---- volumi: nube fluida, cortina dei detriti, scia dell'ingresso
export const VOLUME_F = COMUNE + GLSL_NUBE + `in vec2 vUv;layout(location=0) out vec4 o;layout(location=1) out vec4 oD;uniform mat4 uInv;uniform sampler2D uScena;uniform float uPassi,uGiro;
uniform sampler2D uS,uS0,uL,uL0,uVel,uDetr,uScia;uniform float uF,uLam,uTc,uEst,uFluido,uTK;uniform vec3 uBMin,uBMax,uPolvereC;
uniform vec4 uDet;uniform vec4 uDet2; // raggio e altezza della tabella, scala, estinzione | direzione xz, obliquità, acqua
uniform vec3 uTr0,uTr1,uTrN;uniform vec4 uTr; // scia: estremi e normale; larghezza massima, scostamento massimo, testa 0..1, attiva
vec4 stato(vec3 u){return mix(tri(uS0,u),tri(uS,u),uF);}
float rumore(vec3 p){float a=textureLod(uRum,p,0.).r;return a*.58+textureLod(uRum,p*2.6+.37,0.).r*.27+textureLod(uRum,p*6.7+.11,0.).r*.1+textureLod(uRum,p*17.+.7,0.).g*.05;}
float quanta(vec4 s,float n){float b=s.x+s.z*.7;return smoothstep(0.,1.9,log2(b/.004+1e-5)-3.8*(1.-n))*uEst*(.15+pow(b,.5));}
vec3 terso(vec3 p){return soleA(p);}
void main(){vec4 a=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam);float D=decD(textureLod(uScena,vUv,0.).a);
 float caso=fract(52.9829189*fract(dot(gl_FragCoord.xy+uGiro*5.588238,vec2(.06711056,.00583715)))),mu=dot(d,uSole),fase=.75+.5*mu*mu+1.6*pow(max(mu,0.),14.);
 vec3 C=vec3(0.);float T=1.,zs=0.,za=0.;
 // intervalli utili lungo il raggio
 vec2 A=vec2(1.,-1.),B=vec2(1.,-1.);
 if(uFluido>.5){vec3 x=(uBMin-uCam)/d,y=(uBMax-uCam)/d,mi=min(x,y),ma=max(x,y);A=vec2(max(max(mi.x,mi.y),max(mi.z,0.)),min(min(ma.x,min(ma.y,ma.z)),D));}
 if(uDet.w>0.){float R=length(uDet.xy)*1.03;float b=dot(uCam,d),c=dot(uCam,uCam)-R*R,h=b*b-c;if(h>0.){h=sqrt(h);B=vec2(max(-b-h,0.),min(-b+h,D));vec2 s=sfera(uCam,d,uDet.y);if(s.y<s.x)B=vec2(1.,-1.);else{B.x=max(B.x,s.x);B.y=min(B.y,s.y);}}}
 bool ha=A.y>A.x,hb=B.y>B.x;float t0=ha&&hb?min(A.x,B.x):ha?A.x:B.x,t1=ha&&hb?max(A.y,B.y):ha?A.y:B.y;
 if(ha||hb){float mnA=(A.y-A.x)/uPassi,mnB=(B.y-B.x)/uPassi,mn=ha&&hb?min(mnA,mnB):ha?mnA:mnB,t=t0+mn*caso;
  float ph=fract(uTempo/uTc),ph2=fract(ph+.5),w=abs(ph*2.-1.);vec3 du=vec3(uDet2.x,0.,uDet2.y);
  for(int i=0;i<150;i++){if(t>=t1||T<.012)break;vec3 p=uCam+d*t;float ds=mn,k=0.;vec3 c=vec3(0.);
   if(hb&&t>=B.x&&t<=B.y){float z=quota(p),l=length(p.xz);vec2 e=p.xz/max(l,1.);float r=arco(p);float ob=dot(e,uDet2.xy)*uDet2.z;r/=1.+ob*.55;if(uDet2.w>.5){vec3 w1=r3(vec3(e*.8,.15)),w2=r3(vec3(e*2.9,.55));r/=1.+(w1.b-.5)*.5+(w2.r-.5)*.22;z/=1.+(w1.g-.5)*.9+(w2.b-.5)*.8;}vec2 u=vec2(r/uDet.x,z/uDet.y);
    ds=max(mnB*.6,uDet.x*.004);
    if(u.x<1.&&u.y<1.&&u.y>-.02){vec4 g=textureLod(uDetr,vec2(u.x,max(u.y,.004))+(vec2(fract(caso*7.3+t*.001),caso)-.5)*vec2(.016,.022),0.);if(g.r>1e-4){float x=g.g/g.r;
      // filamenti: seguono la direzione di lancio e restano attaccati al materiale
      float f1=textureLod(uRum,vec3(e*1.7,x*.35),0.).r,f2=textureLod(uRum,vec3(e*5.3,x*1.3+.3),0.).r,f3=rumore(vec3(e*(2.+3.*x),z/uDet.y*1.5)*1.4+vec3(0.,0.,x)),f4=textureLod(uRum,vec3(e*13.,x*4.),0.).r;float f=f1*.34+f2*.3+f3*.24+f4*.12;f=mix(f,f3*.8+f1*.2,smoothstep(1.2,1.6,x)*.75);
      if(uDet2.w>.5){ // acqua: dita di spruzzi che ricadono, con la nebbia che resta indietro
       float s1=textureLod(uRum,vec3(e*4.1,x*.9),0.).r,s2=textureLod(uRum,vec3(e*11.,x*2.2+.4),0.).r,s3=rumore(vec3(e*(3.+2.*x),z/uDet.x*2.2)*1.7+vec3(0.,uTempo*.004,0.));f=s1*.4+s2*.22+s3*.38;f=(f-.45)*1.9+.42;}
      float q=smoothstep(.0,.55,f-.40+.42*smoothstep(0.,.45,g.r))*g.r*(1.+ob*1.3)*uDet.w*smoothstep(1.,.8,u.x)*smoothstep(1.,.85,u.y);
      if(q>0.){vec3 al=mix(uPolvereC*.95,vec3(.8,.83,.86),uDet2.w);float sp=exp(-g.r*1.1),ril=clamp(.55+(f-.45)*2.6,.12,1.35);vec3 s=soleA(p);
       vec3 n=normalize(vec3(e.x,.35,e.y));vec3 lc=al*(s*(.09+.42*max(0.,dot(n,uSole)*.6+.4)*ril*(.4+.6*sp))*fase+cieloA(dot(su(p),uSole))*(.35+.4*ril)+lume(p,n,.7+2.*uDet2.w)*mix(.3,.12,uDet2.w));
       float TT=g.b/g.r;if(TT>500.)lc+=calore(TT*(.72+.45*f))*.6;c+=lc*q;k+=q;}}}}
   if(ha&&t>=A.x&&t<=A.y){vec3 u=griglia(p),h=passo(p);float dv=max(mnA*.5,.42*(h.x+h.y)*.5);vec4 s=stato(u);float b=s.x+s.z*.7;
    if(b<.004)dv*=1.8;else{
     vec3 v=tri(uVel,u).xyz;vec3 q1=(p-v*(ph-.5)*uTc)/uLam,q2=(p-v*(ph2-.5)*uTc)/uLam+.43;float n=mix(rumore(q1),rumore(q2),w),st=1.+.7*(1.-abs(w*2.-1.));n=clamp((n-.5)*st+.5,0.,1.);
     float q=quanta(s,n);if(q>1e-7){vec2 L=mix(tri(uL0,u),tri(uL,u),uF).rg;vec3 o1=uSole*.05;float m=mix(rumore(q1+o1),rumore(q2+o1),w);m=clamp((m-.5)*st+.5,0.,1.);
      float rl=clamp(.42+(n-m)*4.2,0.,1.),conca=smoothstep(.25,.85,n),vap=clamp(s.z*1.6/(s.x*.8+s.z*1.6+1e-4),0.,1.);vec3 al=mix(uPolvereC*.92,vec3(.94),vap);
      vec3 sl=soleA(p),ci=cieloA(dot(su(p),uSole));vec3 lc=al*(sl*.42*L.r*(.12+1.75*rl)*fase*(.3+.9*conca)+ci*L.g*(.22+.8*conca)*.95+sl*.03*L.g);
      vec3 lv=uLume.xyz-p;float dl=length(lv);lc+=al*uLumeC*sq(uLume.w/max(dl,uLume.w))*.35*exp(-dl/(uLume.w*4.))*(.3+.8*conca);
      float K=s.w*uTK*(.70+.5*(1.-n));lc+=calore(K)*smoothstep(700.,1500.,K);c+=lc*q;k+=q;}}
    ds=hb&&t>=B.x&&t<=B.y?min(ds,dv):dv;}
   else if(ha&&!(hb&&t>=B.x&&t<=B.y))ds=t<A.x?A.x-t+1.:t1-t+1.;
   ds=min(ds,t1-t+1.);if(k>0.){c/=k;float e=exp(-k*ds),f=T*(1.-e);C+=f*c;zs+=f*t;za+=f;T*=e;}t+=ds;}}
 // scia dell'ingresso: fumo in due lobi e gas ancora incandescente
 if(uTr.w>.5){vec3 ax=uTr1-uTr0;float L=length(ax);ax/=L;float b=dot(d,ax),q=1.-b*b,sc=0.,tc=0.,dv=0.,dm=1e9;
  // punto più vicino al raggio, sulla scia curva: si parte dalla corda e si corregge con lo scostamento letto dalla tabella
  for(int i=0;i<4;i++){vec3 w=uCam-uTr0-uTrN*dv;float dd=dot(d,w),e=dot(ax,w);sc=clamp((e-b*dd)/max(q,1e-4),0.,L);vec3 c=uTr0+uTrN*dv+ax*sc;tc=max(0.,dot(c-uCam,d));dm=length(uCam+d*tc-c);if(i<3)dv=textureLod(uScia,vec2(sc/L,.75),0.).r;}
  float fine=tc*.002,RR=uTr.x*2.6+uTr.y*.05+fine*2.6; // mai più sottile di un punto: si allarga e si attenua
  if(dm<RR&&tc<D){vec3 lat=normalize(cross(ax,vec3(0.,1.,0.)));vec4 g0=textureLod(uScia,vec2(sc/L,.25),0.);float mz=clamp(max(g0.g,fine)*3.4/max(sqrt(q),.06),uTr.x*.08,L),t2=max(0.,tc-mz),dt=mz*2./34.;vec3 S=vec3(0.);float TS=1.;
   for(int i=0;i<34;i++){float t=t2+(float(i)+caso)*dt;if(t>D||TS<.02)break;vec3 p=uCam+d*t,r=p-uTr0;float s=dot(r,ax)/L;if(s<0.||s>min(1.,uTr.z))continue;vec4 g=textureLod(uScia,vec2(s,.25),0.);if(g.r<=0.&&g.b<=300.)continue;r-=ax*s*L+uTrN*textureLod(uScia,vec2(s,.75),0.).r;r.y-=g.a;float R0=max(g.g,1.),R=max(R0,fine),stretta=R0/R,testa=smoothstep(0.,1.,(uTr.z-s)*L/(R*5.));
    vec3 nn=vec3(textureLod(uRum,vec3(p/(R*5.))+.1,0.).rgb)-.5;r+=nn*R*1.1;float x=dot(r,lat)/R,y=length(r-lat*dot(r,lat))/R;float lob=exp(-(sq(abs(x)-.62)*4.5+y*y*2.4)),n=rumore(p/(R*3.2));
    float k=g.r*lob*smoothstep(.18,.7,n+lob*.35)*2.,cal=exp(-(x*x+y*y)*7.);vec3 sl=soleA(p);vec3 c=vec3(.8,.78,.74)*(sl*.3*fase*(.5+n)+cieloA(dot(su(p),uSole))*.35+uLumeC*.6*sq(uLume.w)/max(dot(uLume.xyz-p,uLume.xyz-p),uLume.w*uLume.w*4.)*(.4+n));
    k*=testa*stretta*stretta;cal*=testa*stretta;float ke=k+cal*step(300.,g.b)*.6/R;if(ke>0.){c=(c*k+calore(g.b)*cal*step(300.,g.b)*.6/R)/ke;float e=exp(-ke*dt);S+=TS*(1.-e)*c;TS*=e;}}
   if(za>0.&&tc>zs/za){C+=T*S;T*=TS;}else{C=S+TS*C;if(TS<.999&&za<=0.){zs=tc;za=1.;}T*=TS;}}}
 zs=za>0.?zs/za:min(D,1e7);if(T<.012)T=0.;o=vec4(C,T);oD=vec4(zs,0.,0.,1.);}`;

export const FONDI_F = `in vec2 vUv;layout(location=0) out vec4 o;layout(location=1) out vec4 oD;uniform sampler2D uN_,uD_,uP_;uniform mat4 uInv,uVPp;uniform vec3 uCam;uniform float uMisto;uniform vec2 uPx;
float lu(vec3 c){return 1./(1.+max(c.r,max(c.g,c.b)));}
void main(){vec4 c=textureLod(uN_,vUv,0.),lo=c,hi=c,m=vec4(0.);float z=textureLod(uD_,vUv,0.).r;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec4 s=textureLod(uN_,vUv+vec2(i,j)*uPx,0.);lo=min(lo,s);hi=max(hi,s);m+=s;}
 vec4 a=uInv*vec4(vUv*2.-1.,1.,1.);vec3 p=uCam+normalize(a.xyz/a.w-uCam)*max(z,1.);vec4 q=uVPp*vec4(p,1.);vec2 u=q.xy/q.w*.5+.5;float k=uMisto;if(q.w<=0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))k=1.;
 m/=9.;vec4 h=textureLod(uP_,u,0.),e=(hi-lo)*.35+.004*abs(m);h=clamp(h,lo-e,hi+e);o=mix(h,c,k);if(any(isnan(o))||any(isinf(o)))o=vec4(0.,0.,0.,1.);oD=vec4(z,0.,0.,1.);}`;

export const COMPONI_F = COMUNE + `in vec2 vUv;out vec4 o;uniform sampler2D uScena,uNube,uNubeZ,uAria;uniform mat4 uInv;uniform vec2 uPx;uniform float uCaligine;
void main(){vec4 s=textureLod(uAria,vUv,0.),n=textureLod(uNube,vUv,0.)*.4+(textureLod(uNube,vUv+uPx*vec2(.5,.5),0.)+textureLod(uNube,vUv+uPx*vec2(-.5,.5),0.)+textureLod(uNube,vUv+uPx*vec2(.5,-.5),0.)+textureLod(uNube,vUv+uPx*vec2(-.5,-.5),0.))*.15;
 // aria davanti alla nube: quota media tra occhio e nube, senza ripetere l'integrale
 vec3 c=n.rgb;if(n.a<.999){float z=textureLod(uNubeZ,vUv,0.).r;vec4 a=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam);float h0=max(quota(uCam),0.),h1=max(quota(uCam+d*z),0.),dh=h1-h0;vec2 H=vec2(8e3,1200.),m=abs(dh)>50.?H*(exp(-h0/H)-exp(-h1/H))/dh:exp(-h0/H);
  vec3 k=vec3(5.8e-6,13.5e-6,33.1e-6)*m.x*z+4.4e-6*uCaligine*m.y*z,T=exp(-k);vec3 e=normalize(vec3(d.x,max(d.y,.02),d.z));c=c*T+cielo(e)*(1.-T)*(1.-n.a)*step(h0,6e4);}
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

// L'asteroide da vicino: corpo irregolare percorso dal raggio, crosta fusa, plasma davanti e dietro.
export const CORPO_V = `uniform mat4 uVP,uInv;uniform vec4 uCorpo;uniform vec3 uCam;out vec3 vP;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 a=uInv*vec4(p,1.,1.),c=uVP*vec4(uCorpo.xyz,1.);vP=a.xyz/a.w-uCam;gl_Position=vec4(p,0.,1.);if(c.w<-uCorpo.w*30.)gl_Position=vec4(2.);}`;
export const CORPO_F = COMUNE + `in vec3 vP;layout(location=0) out vec4 o;uniform vec4 uCorpo;uniform vec3 uVia,uGiroC,uRoccia,uRel;uniform float uCaldo,uCoda,uRotto;uniform sampler2D uScena;uniform vec2 uRis;
mat3 rot(vec3 a){vec3 s=sin(a),c=cos(a);return mat3(c.y*c.z,c.y*s.z,-s.y,s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y,c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y);}
float cra(vec3 p,float s){vec3 q=p*s,i=floor(q),f=q-i;float m=0.,o=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z),j=i+g;float h=hash(j.xy+j.z*17.3),R=.12+.42*h*h;vec3 e=g+vec3(h,hash(j.yz+j.x*3.1),hash(j.zx+j.y*7.7))*.8-f;float d=length(e)/R;if(d<1.5){m=min(m,-R*.42*smoothstep(1.,.15,d));o=max(o,R*.09*exp(-sq((d-1.03)*5.)));}}return (m+o)/s;}
// forma: due lobi fusi, gobbe larghe, crateri di tre misure e massi
float f(vec3 p){vec3 q=p*vec3(1.,1.3,1.12);float a=length(q-vec3(.34,.06,0.))-.7,c=length(q+vec3(.44,.05,.08))-.56,h=clamp(.5+.5*(c-a)/.42,0.,1.),b=mix(c,a,h)-.42*h*(1.-h)*.55;b-=(textureLod(uRum,p*.11,0.).b-.5)*.5+(textureLod(uRum,p*.27+.4,0.).b-.5)*.22;if(b<.25){b-=cra(p+1.7,.95)*.8+cra(p+4.,2.3)*.85+cra(p-2.,5.7)*.8+(textureLod(uRum,p*.9,0.).b-.5)*.07+(textureLod(uRum,p*2.7,0.).b-.5)*.028;b-=smoothstep(.62,.95,textureLod(uRum,p*1.7+.2,0.).r)*.03;}return b;}
void main(){if(decD(textureLod(uScena,gl_FragCoord.xy/uRis,0.).a)<length(uRel)*uCorpo.w*.97)discard;mat3 R=rot(uGiroC);vec3 d=normalize(vP),oc=uRel,e=R*oc,v=R*d;float b=dot(oc,d),lim=2.4,h=b*b-dot(oc,oc)+lim*lim,k=1.,t=0.;bool preso=false;
 if(h>0.&&uRotto<.5){t=max(0.,-b-sqrt(h));float tf=-b+sqrt(h);for(int i=0;i<70;i++){k=f(e+v*t);if(k<.0025*max(1.,t*.05)){preso=true;break;}t+=k*.55;if(t>tf)break;}}
 vec3 c=vec3(0.);float al=0.;
 if(preso){vec3 p=e+v*t;vec2 q=vec2(.006*max(1.,t*.08),0.);vec3 n=normalize(vec3(f(p+q.xyy)-f(p-q.xyy),f(p+q.yxy)-f(p-q.yxy),f(p+q.yyx)-f(p-q.yyx))),N=transpose(R)*n;float ao=clamp(.55+f(p+n*.12)*3.6,0.,1.),g=textureLod(uRum,p*1.9,0.).r;
  vec3 P=uCam+d*t*uCorpo.w,s=SOLE0*trasmissione(max(quota(P),0.),dot(su(P),uSole));float cie=smoothstep(8e4,1e4,quota(P));vec3 al2=uRoccia*(.75+.55*g);c=al2*(s*max(0.,dot(N,uSole))+cieloA(dot(su(P),uSole))*ao*cie+vec3(.1,.13,.18)*max(0.,-dot(N,su(P)))*.35*max(0.,uSole.y+.3)+.004);
  float fr=dot(N,uVia);c+=calore(uCaldo*(.62+.45*smoothstep(-.5,.9,fr))*(.86+.25*g))*step(600.,uCaldo);al=1.;}
 // plasma: strato d'urto davanti, coda dietro; integrato lungo il raggio
 if(uCaldo>700.){float L=uCoda,mz=lim+L;vec3 m=oc+uVia*L*.5;float R2=L*.5+2.6,bb=dot(m,d),hh=bb*bb-dot(m,m)+R2*R2;vec3 dl=d-uVia*dot(d,uVia),ol=oc-uVia*dot(oc,uVia);float qa=max(dot(dl,dl),1e-6),qb=dot(ol,dl),qh=qb*qb-qa*(dot(ol,ol)-30.);if(hh>0.&&qh>0.){hh=sqrt(hh);qh=sqrt(qh);float a=max(max(0.,-bb-hh),(-qb-qh)/qa),z=min(min(-bb+hh,(-qb+qh)/qa),preso?t:1e9),dt=max(0.,z-a)/(preso?110.:48.);float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 E=vec3(0.);
   for(int i=0;i<(preso?110:48);i++){vec3 p=oc+d*(a+(float(i)+g)*dt);float s=dot(p,uVia),r=length(p-uVia*s);float al3=max(0.,-s);float w=1.25+al3*.05+.28*sqrt(al3),T=0.,k2=0.;
     if(s>-.6){float q=length(p)-1.42;k2=exp(-q*q*26.)*smoothstep(-.3,.7,s)*1.5;T=1.25;}
     {float n=textureLod(uRum,vec3(p-uVia*s)*.13+uVia*(s*.035+uTempo*2.3),0.).r;float q=r/w*(1.25-n*.5);float c2=exp(-q*q*2.6)*step(s,.2)*exp(-al3/(L*.28))*(.35+1.3*n);T=max(T,mix(1.1,.52,clamp(al3/L,0.,1.)));k2+=c2*.75;}
     E+=calore(uCaldo*T)*k2*dt;}c+=E*.16;al=max(al,min(1.,dot(E,vec3(.0009))));}}
 if(al<1e-7&&!preso)discard;o=vec4(c,preso?1.:0.);}`;
