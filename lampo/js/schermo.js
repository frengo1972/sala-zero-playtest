// Passate a schermo intero: occlusione e luce rimbalzata, ombre di contatto, ombre dei palazzi, riflessi, antialias temporale.
// Lavorano su ciò che la geometria ha scritto: colore e distanza (uScena), normale e materiale (uMat), profondità (uProfz).
import { COMUNE } from './shader.js';

const LEGGI = `
vec3 unott(vec2 e){vec3 n=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);float t=max(-n.y,0.);n.xz-=vec2(n.x<0.?-t:t,n.z<0.?-t:t);return normalize(n);}
float lumi(vec3 c){return dot(c,vec3(.3,.59,.11));}
`;

export const SCHERMO_F = COMUNE + LEGGI + `in vec2 vUv;out vec4 o;uniform sampler2D uScena,uMat,uNube;uniform highp sampler2D uProfz,uOmbreZ;uniform mat4 uVPr,uInv,uOmbreM;uniform vec2 uAB,uRis;uniform float uGiro,uNubeSi,uFuoco,uOmbreL,uOmbreSi,uSotto;uniform vec3 uCentro;uniform int uNao,uNssr,uNcon,uNpcf;uniform vec2 uAoGi;
float caso(float k){return fract(52.9829189*fract(dot(gl_FragCoord.xy+(uGiro+k*7.)*5.588238,vec2(.06711056,.00583715))));}
float lontano(vec2 uv){float z=textureLod(uProfz,uv,0.).r;return z>=1.?1e9:uAB.y/(2.*(z-1.)+uAB.x);} // distanza lungo l'asse della camera
vec3 raggio_(vec2 uv){return (uInv*vec4(uv*2.-1.,1.,1.)).xyz;}
// marcia nello spazio vero e confronto con la profondità dello schermo; restituisce il punto colpito in uv, oppure z=0
vec3 marcia(vec3 Q,vec3 d,float t0,float lung,int n,float j,float spesso){float k=pow(lung/t0,1./float(n)),t=t0*mix(1.,k,j),tp=0.;
 for(int i=0;i<n;i++){vec4 q=uVPr*vec4(Q+d*t,1.);if(q.w<=0.)break;vec2 u=q.xy/q.w*.5+.5;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))break;float z=lontano(u),e=q.w-z;
  if(e>0.&&e<(t-tp)*spesso+q.w*.002){float a=tp,b=t;for(int m=0;m<4;m++){float c=(a+b)*.5;q=uVPr*vec4(Q+d*c,1.);u=q.xy/q.w*.5+.5;if(q.w>lontano(u))b=c;else a=c;}return vec3(u,1.);}tp=t;t*=k;}
 return vec3(0.);}
// ombre dei palazzi: la penombra si allarga con la distanza da chi fa ombra, secondo il diametro vero del Sole
float palazzi(vec3 P,vec3 N){if(uOmbreSi<.5)return 1.;vec3 s=(uOmbreM*vec4(P+N*uOmbreL*.0009,1.)).xyz*.5+.5;vec2 b=abs(s.xy-.5);if(max(b.x,b.y)>.495||s.z>.995)return 1.;float f=smoothstep(.495,.44,max(b.x,b.y)),a=caso(1.)*6.2831853,zb=0.,nb=0.,px=1./float(textureSize(uOmbreZ,0).x);
 for(int i=0;i<5;i++){float r=sqrt((float(i)+.5)/5.),g=a+float(i)*2.39996;float z=textureLod(uOmbreZ,s.xy+vec2(cos(g),sin(g))*r*px*7.,0.).r;if(z<s.z-.0002){zb+=z;nb+=1.;}}if(nb<.5)return 1.;
 float pen=clamp((s.z-zb/nb)*.0186,px*.8,px*14.),l=0.;for(int i=0;i<uNpcf;i++){float r=sqrt((float(i)+.5)/float(uNpcf)),g=a+float(i)*2.39996;l+=step(s.z-.0002,textureLod(uOmbreZ,s.xy+vec2(cos(g),sin(g))*r*pen,0.).r);}return mix(1.,l/float(uNpcf),f);}
void main(){vec4 s=textureLod(uScena,vUv,0.);o=s;float z=lontano(vUv);vec4 m=textureLod(uMat,vUv,0.);if(uSotto>.5||m.b==0.&&m.a==0.)return;bool mezzo=m.b<0.;
 vec3 v=raggio_(vUv);float D=decD(s.a);vec3 Q=z<1e8?v*z:normalize(v)*D,P=uCam+Q,N=unott(m.xy);if(z<1e8)D=length(v)*z;float mb=abs(m.b),F=floor(mb/16.)/63.,ruv=mod(mb,16.)/15.,so=floor(m.a/32.)/31.,lu=mod(m.a,32.)/31.;if(D>9e4||z>1e8&&F<.001)return;
 vec3 V=-normalize(Q),c=s.rgb;float vicino=smoothstep(9e4,3e4,D);
 if(z<1e8){
  // occlusione dell'ambiente e primo rimbalzo della luce, sugli stessi campioni
  float Rm=mezzo?D*.06:clamp(D*.045,2.,900.),pr=clamp(Rm/z*uRis.y*.9,4.,uRis.y*.12),occ=0.,a0=caso(2.)*6.2831853;vec3 gi=vec3(0.);float n=max(float(uNao),1.);
  for(int i=0;i<uNao;i++){float r=(float(i)+caso(3.))/n,g=a0+float(i)*2.39996;vec2 u=vUv+vec2(cos(g),sin(g))*max(r*pr,1.5)/uRis;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))continue;float zq=lontano(u);if(zq>1e8)continue;
   vec3 w=raggio_(u)*zq-Q;float l=length(w),h=max(dot(w/max(l,1e-4),N)-.06,0.),k=h/(1.+l*l/(Rm*Rm)*2.);occ+=k;gi+=min(textureLod(uScena,u,0.).rgb,vec3(40.)*(.02+lumi(c)))*k;}
  float ao=mix(1.,max(1.-occ*2.3/n,.12),uAoGi.x),amb=clamp(1.-so-lu,0.,1.)*(1.-min(F*1.5,1.));vec3 tinta=clamp(c/max(lumi(c),1e-4),.4,1.8);
  // luce diretta: ombre dei palazzi dal Sole, ombre di contatto verso il Sole e verso la palla di fuoco
  float os=1.,ol=1.;if(so>.04&&uSole.y>0.){if(!mezzo&&uNpcf>0&&uOmbreSi<1.5)os=palazzi(P,N);if(os>.02&&uNcon>0&&marcia(Q+N*D*.0015,uSole,D*.0015,D*.035,uNcon,caso(4.),1.2).z>.5)os*=.25;}
  if(lu>.04&&uNcon>0){vec3 l=uLume.xyz-uCam-Q;float dl=length(l);if(marcia(Q+N*D*.0015,l/dl,D*.002,min(D*.3,dl),uNcon+4,caso(5.),1.3).z>.5)ol=.16;}
  if(lu>.04&&uOmbreSi>1.5&&uNpcf>0)ol=min(ol,palazzi(P,N)*.97+.03);
  float k=1.-amb*(1.-ao)-so*(1.-os)-lu*(1.-ol);c=c*mix(1.,max(k,.03),vicino)+tinta*gi/n*.55*uAoGi.y*vicino*(1.-F);}
 // riflessi: prima ciò che si vede a schermo, poi la nube, altrimenti resta il cielo già calcolato
 if(F>.012&&!mezzo&&uNssr>0&&ruv<.7){vec3 R=reflect(-V,N),U=su(P);float ry=dot(R,U);if(ry<0.)R-=U*ry*2.;R=normalize(R+U*.01);vec3 h=marcia(Q+N*D*.001,R,max(D*.004,.5),min(D*6.,6e4),uNssr,caso(6.),1.4),ce=cielo(R);float piede=smoothstep(.55,.25,ruv);
  if(h.z>.5){vec2 b=smoothstep(vec2(0.),vec2(.06),h.xy)*smoothstep(vec2(1.),vec2(.94),h.xy);c+=F*(min(textureLod(uScena,h.xy,0.).rgb,vec3(300.))-ce)*b.x*b.y*piede;}
  else if(uNubeSi>.5){ // le onde allungano il riflesso della nube in verticale: otto facce inclinate verso chi guarda e all'indietro
   float dn=length(uCentro-P),al=mix(.05,.16,smoothstep(.02,.2,ruv));vec3 av=normalize(V-U*dot(V,U)),Ta=exp(-vec3(6e-6,1.1e-5,2.4e-5)*dn*.75),A=vec3(0.);
   float la_=3.2*al*min(4.5,.55/max(dot(V,U),.08));for(int i=0;i<8;i++){float k_=(float(i)+caso(7.))/8.-.5;vec3 n_=normalize(mix(U,N,.5)+av*k_*2.*al+cross(U,av)*(caso(8.+float(i))+caso(21.+float(i))-1.)*la_),q_=reflect(-V,n_);q_-=U*min(dot(q_,U),0.)*2.;vec4 q=uVPr*vec4(Q+q_*dn,1.);if(q.w<=0.)continue;vec2 u=q.xy/q.w*.5+.5,b=smoothstep(vec2(0.),vec2(.1),u)*smoothstep(vec2(1.),vec2(.9),u);vec4 n=textureLod(uNube,clamp(u,0.,1.),0.);A+=(n.rgb-ce*(1.-n.a))*b.x*b.y;}
   c+=F*A*.085*Ta*vicino*smoothstep(.02,.2,F);}}
 o=vec4(any(isnan(c))?s.rgb:max(c,0.),s.a);}`;

// Antialias temporale con ricostruzione: la scena è spostata di una frazione di pixel a ogni fotogramma e la storia sta a piena risoluzione.
export const TEMPO_F = COMUNE + `in vec2 vUv;out vec4 o;uniform sampler2D uOra,uStoria,uScena,uMat,uNube,uNubeZ;uniform mat4 uInvL,uVPp;uniform vec2 uRis,uTela,uSposta;uniform float uPeso,uEspo,uSegue;
vec3 yco(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 rgb_(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
vec3 giu(vec3 c){return c/(1.+max(c.r,max(c.g,c.b))*uEspo);}vec3 risu(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b))*uEspo,1e-3);}
vec3 storia(vec2 u){vec2 p=u*uTela,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2;vec2 a=(c-1.)/uTela,b=(c+w2/w)/uTela,d=(c+2.)/uTela;
 vec4 s=vec4(textureLod(uStoria,vec2(b.x,a.y),0.).rgb,1.)*w.x*w0.y+vec4(textureLod(uStoria,vec2(a.x,b.y),0.).rgb,1.)*w0.x*w.y+vec4(textureLod(uStoria,b,0.).rgb,1.)*w.x*w.y+vec4(textureLod(uStoria,vec2(d.x,b.y),0.).rgb,1.)*w3.x*w.y+vec4(textureLod(uStoria,vec2(b.x,d.y),0.).rgb,1.)*w.x*w3.y;return max(s.rgb/s.a,0.);}
void main(){vec2 q=(vUv-uSposta*.5)*uRis,i=floor(q)+.5;vec3 me=vec3(0.),m2=vec3(0.),cu=vec3(0.);float W=0.,near=1e9,w0=0.;vec2 un=i/uRis;
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 p=i+vec2(x,y),u=p/uRis;vec3 c=yco(giu(textureLod(uOra,u,0.).rgb));me+=c;m2+=c*c;vec2 d=p-q;float w=exp(-2.2*dot(d,d));cu+=c*w;W+=w;w0=max(w0,w);float z=textureLod(uScena,u,0.).a;if(z<near){near=z;un=u;}}
 cu/=W;me/=9.;vec3 dev=sqrt(max(m2/9.-me*me,0.));float D=decD(near);vec4 nu=textureLod(uNube,vUv,0.);if(nu.a<.5)D=min(D,max(textureLod(uNubeZ,vUv,0.).r,1.));
 vec2 u=vUv;if(!(uSegue>.5&&textureLod(uMat,un,0.).b<0.)){vec3 d=normalize((uInvL*vec4(vUv*2.-1.,1.,1.)).xyz);vec4 p=uVPp*vec4(uCam+d*min(D,1e8),1.);u=p.w>0.?p.xy/p.w*.5+.5:vec2(-1.);}
 float a=uPeso;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))a=1.;else a=max(a,uPeso<.99?uPeso*mix(.35,1.5,w0):1.);
 vec3 r=cu;if(a<1.){vec3 h=yco(giu(storia(u))),e=dev*1.25+1e-4,v=h-me,k=abs(v/e);float f=max(k.x,max(k.y,k.z));if(f>1.)h=me+v/f;r=mix(h,cu,a);}
 r=risu(max(rgb_(r),0.));o=vec4(any(isnan(r))||any(isinf(r))?vec3(0.):min(r,vec3(6e4)),1.);}`;
