// Tutti gli shader. Prefisso V = vertici, F = frammenti.
export const V_PIENO = `out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;

// ---------- Onde ----------
export const F_SPETTRO = `
uniform sampler2D h0,om;uniform float t;uniform vec4 lati;
layout(location=0) out vec4 a;layout(location=1) out vec4 b;
vec2 ii(vec2 z){return vec2(-z.y,z.x);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);int N=textureSize(h0,0).y;int c=p.x/N;
 vec2 n=vec2(p.x-c*N,p.y);n-=float(N)*step(float(N/2),n);
 vec2 k=n*6.28318531/lati[c];float kl=length(k);if(kl==0.){a=b=vec4(0);return;}
 vec4 H=texelFetch(h0,p,0);float f=texelFetch(om,p,0).r*t,C=cos(f),S=sin(f);
 vec2 h=vec2(H.x*C+H.y*S,H.y*C-H.x*S)+vec2(H.z*C-H.w*S,H.w*C+H.z*S);
 vec2 e=k/kl,ih=ii(h);
 vec2 Dx=e.x*ih,Dz=e.y*ih,Dxz=-k.x*e.y*h,Dxx=-k.x*e.x*h,Dzz=-k.y*e.y*h;
 a=vec4(h+ii(Dx),Dz+ii(Dxz));b=vec4(k.x*ih+ii(k.y*ih),Dxx+ii(Dzz));}`;
export const F_FFT = `
uniform sampler2D A,B;uniform int passo,vert;
layout(location=0) out vec4 a;layout(location=1) out vec4 b;
vec4 cm(vec2 w,vec4 z){return vec4(w.x*z.x-w.y*z.y,w.x*z.y+w.y*z.x,w.x*z.z-w.y*z.w,w.x*z.w+w.y*z.z);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);int N=textureSize(A,0).y;int base=vert==1?0:(p.x/N)*N;int i=vert==1?p.y:p.x-base;
 int r=i%(2*passo),j=(i/(2*passo))*passo+r%passo;float an=6.28318531*float(r)/float(2*passo);vec2 w=vec2(cos(an),sin(an));
 ivec2 q0=vert==1?ivec2(p.x,j):ivec2(base+j,p.y),q1=vert==1?ivec2(p.x,j+N/2):ivec2(base+j+N/2,p.y);
 a=texelFetch(A,q0,0)+cm(w,texelFetch(A,q1,0));b=texelFetch(B,q0,0)+cm(w,texelFetch(B,q1,0));}`;
export const F_MONTA = `
uniform sampler2D A,B;uniform int strato;
layout(location=0) out vec4 s;layout(location=1) out vec4 p;layout(location=2) out vec4 j;
void main(){ivec2 q=ivec2(gl_FragCoord.xy);q.x+=strato*textureSize(A,0).y;vec4 a=texelFetch(A,q,0),b=texelFetch(B,q,0);
 s=vec4(a.y,a.x,a.z,1);p=vec4(b.x,b.y,b.x*b.x,b.y*b.y);j=vec4(b.z,b.w,a.w,1);}`;

// Schiuma: dove lo jacobiano della superficie scende sotto soglia l'onda si ripiega e frange.
// Le coordinate sono quelle materiali, quindi la schiuma resta attaccata all'acqua.
export const F_SCHIUMA = `
uniform sampler2DArray Jt;uniform sampler2D prima;uniform vec4 lati;uniform vec4 offx,offz;uniform vec2 salto,vento;
uniform float lato,soglia,morb,dt,tau,forte;uniform int livello,nscie;uniform vec4 scie[8];in vec2 uv;out vec4 o;
void main(){vec2 x=(uv-.5)*lato;float tx=lato/float(textureSize(prima,0).x);vec3 d=vec3(0);
 for(int i=0;i<(livello==0?3:2);i++){float N=float(textureSize(Jt,0).x);d+=textureLod(Jt,vec3(x/lati[i]+vec2(offx[i],offz[i]),i),max(0.,log2(tx/(lati[i]/N)))).xyz;}
 float J=(1.+d.x)*(1.+d.y)-d.z*d.z;float at=smoothstep(soglia+morb,soglia-morb,J);
 vec2 g=uv+salto;vec4 p=vec4(0);if(all(lessThan(abs(g-.5),vec2(.5)))){vec2 dr=vento*.02*dt/lato;p=texture(prima,g-dr);
  vec2 e=vento*(.35/lato)*tx;vec4 str=max(texture(prima,g-dr-e),texture(prima,g-dr+e));p=mix(p,str,forte*min(1.,dt*3.));}
 float R=p.r*exp(-dt/tau),B=p.g*exp(-dt/(tau*1.9));
 R=max(R,at*.98);B=max(B,at);
 for(int i=0;i<nscie;i++){float q=length(x-scie[i].xy)/scie[i].z;float s=scie[i].w*smoothstep(1.,.35,q);R=max(R,s);B=max(B,min(1.,s*1.25));}
 o=vec4(R,B,at,1);}`;

// ---------- Rumori ----------
const RUMORE = `
uvec3 h3(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 H(ivec3 p,int m){p=((p%m)+m)%m;return vec3(h3(uvec3(p)+uvec3(m*7)))/4294967295.;}
float worley(vec3 x,int m){x*=float(m);ivec3 i=ivec3(floor(x));vec3 f=fract(x);float d=1.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){ivec3 g=ivec3(a,b,c);vec3 r=vec3(g)+H(i+g,m)-f;d=min(d,dot(r,r));}return sqrt(d);}
float perlin(vec3 x,int m){x*=float(m);ivec3 i=ivec3(floor(x));vec3 f=fract(x),u=f*f*f*(f*(f*6.-15.)+10.);float r=0.;
 for(int a=0;a<2;a++)for(int b=0;b<2;b++)for(int c=0;c<2;c++){ivec3 g=ivec3(a,b,c);vec3 q=H(i+g,m)*2.-1.;vec3 w=mix(1.-u,u,vec3(g));r+=w.x*w.y*w.z*dot(q,f-vec3(g));}return r;}
float pf(vec3 x,int m){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*perlin(x,m);a*=.5;m*=2;}return s;}
float wf(vec3 x,int m){return 1.-(worley(x,m)*.625+worley(x,m*2)*.25+worley(x,m*4)*.125);}`;
export const F_RUMORE3D = RUMORE + `uniform float z;in vec2 uv;out vec4 o;void main(){vec3 p=vec3(uv,z);
 float pe=clamp(pf(p,4)*.9+.5,0.,1.),w=clamp(wf(p,4)*1.35-.2,0.,1.);
 o=vec4(clamp((pe-(1.-w))/(w+1e-3)*.6+w*.55,0.,1.),clamp(wf(p,8)*1.35-.2,0.,1.),clamp(pf(p.zxy,6)*.9+.5,0.,1.),pe);}`;
// R trama a merletto, G bolle fitte, B strisce lungo il vento, A chiazze larghe
export const F_TRAMA = RUMORE + `in vec2 uv;out vec4 o;
vec2 f12(vec3 x,int m){x*=float(m);ivec3 i=ivec3(floor(x));vec3 f=fract(x);vec2 d=vec2(9);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){ivec3 g=ivec3(a,b,0);vec3 r=vec3(g)+H(i+g,m)-f;r.z=0.;float q=length(r);if(q<d.x)d=vec2(q,d.x);else if(q<d.y)d.y=q;}return d;}
void main(){vec3 p=vec3(uv,0);vec3 w=vec3(pf(p,6),pf(p+vec3(0,0,.37),6),0)*.16+vec3(pf(p+vec3(0,0,.5),17),pf(p+vec3(0,0,.87),17),0)*.05;
 float l=0.;float a=.52;int m=8;for(int i=0;i<5;i++){vec2 d=f12(p+w*(1.+float(i)*.15),m);float loc=.55+.9*pf(p+vec3(0,0,.11*float(i)),5+i*3);l+=a*loc*(1.-smoothstep(0.,.34,d.y-d.x));a*=.74;m=m*2-1;}
 float fr=clamp(pf(p+w*.4,14)*1.3+.5,0.,1.);l=l*.62+fr*.32;
 float b=.55*(1.-worley(p+w,44))+.45*(1.-worley(p,97));
 float s=pf(p+vec3(0,0,.7),8);
 o=vec4(clamp(l,0.,1.),b,clamp(s*1.2+.5,0.,1.),clamp(pf(p+w*.5+vec3(0,0,.2),5)*1.1+.5,0.,1.));}`;

// ---------- Atmosfera ----------
export const ATMO = `
const float PI=3.14159265,RT=6371.,RA=6451.;const vec3 bR=vec3(5.802e-3,13.558e-3,33.1e-3);const float bMs=3.996e-3,bMa=.444e-3;const vec3 bO=vec3(.650e-3,1.881e-3,.085e-3);
uniform float torbida;
void mezzo(float h,out vec3 sR,out float sM,out vec3 e){float r=exp(-h/8.),m=exp(-h/1.2)*torbida;sR=bR*r;sM=bMs*m;e=sR+(bMs+bMa)*m+bO*max(0.,1.-abs(h-25.)/15.);}
float esce(float r,float mu,float R){float d=r*r*(mu*mu-1.)+R*R;return d<0.?-1.:-r*mu+sqrt(d);}
float suolo(float r,float mu){float d=r*r*(mu*mu-1.)+RT*RT;return(mu>=0.||d<0.)?-1.:-r*mu-sqrt(d);}
vec2 uvT(float h,float mu){return vec2(.5+.5*sign(mu)*sqrt(abs(mu)),sqrt(clamp(h/(RA-RT),0.,1.)));}
float fR(float c){return .0596831*(1.+c*c);}
float fM(float c){const float g=.8;return .1193662*(1.-g*g)*(1.+c*c)/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5));}
const vec3 E0=vec3(19.4,18.5,17.6);
`;
export const F_TRASM = ATMO + `in vec2 uv;out vec4 o;void main(){float q=uv.x*2.-1.,mu=sign(q)*q*q,h=uv.y*uv.y*(RA-RT),r=RT+h+.001;if(suolo(r,mu)>0.){o=vec4(0,0,0,1);return;}
 float d=esce(r,mu,RA),s=d/64.;vec3 t=vec3(0),a,e;float b;for(int i=0;i<64;i++){float x=(float(i)+.5)*s;mezzo(sqrt(r*r+x*x+2.*r*x*mu)-RT,a,b,e);t+=e*s;}o=vec4(exp(-t),1);}`;
// Diffusione multipla isotropa (Hillaire 2020)
export const F_MULTI = ATMO + `uniform sampler2D T;in vec2 uv;out vec4 o;void main(){float ms=uv.x*2.-1.,r=RT+uv.y*(RA-RT)*.999+.01;vec3 S=vec3(sqrt(1.-ms*ms),ms,0);vec3 L=vec3(0),F=vec3(0);
 for(int i=0;i<8;i++)for(int j=0;j<8;j++){float c=(float(i)+.5)/4.-1.,f=(float(j)+.5)*PI/4.;vec3 d=vec3(sqrt(1.-c*c)*cos(f),c,sqrt(1.-c*c)*sin(f));float g=suolo(r,c),D=g>0.?g:esce(r,c,RA),s=D/20.;vec3 t=vec3(1);
  for(int k=0;k<20;k++){vec3 p=vec3(0,r,0)+d*(float(k)+.5)*s;float R=length(p);vec3 a,e;float b;mezzo(R-RT,a,b,e);vec3 st=exp(-e*s),sc=a+b,in_=(sc-sc*st)/e;L+=t*in_*textureLod(T,uvT(R-RT,dot(p,S)/R),0.).rgb/(4.*PI);F+=t*in_;t*=st;}
  if(g>0.){vec3 p=normalize(vec3(0,r,0)+d*g);L+=t*max(0.,dot(p,S))*textureLod(T,uvT(0.,dot(p,S)),0.).rgb*.06/PI;}}
 L/=64.;F/=64.;o=vec4(L/(1.-F),1);}`;

export const PAN = `
const float RAD90=1.57079633;
vec2 uvP(vec3 d){return vec2(atan(d.z,d.x)/6.28318531+.5,sqrt(clamp(asin(clamp(d.y,-1.,1.))/RAD90,0.,1.)));}
`;
// Nubi volumetriche (rumore Perlin-Worley) con diffusione multipla a ottave.
const NUBI = `
uniform sampler3D R3;uniform float cop,base,cima,tn,tempesta;uniform vec2 deriva;uniform vec3 sole;
const float RTm=6371000.;
float quotaN(vec3 p){return length(p+vec3(0,RTm,0))-RTm;}
float dens(vec3 p,float h,bool fine){float q=(h-base)/(cima-base);if(q<0.||q>1.)return 0.;vec2 x=p.xz+deriva*tn;
 float w=textureLod(R3,vec3(x/52000.,.13),0.).a*.65+textureLod(R3,vec3(x/19000.,.61),0.).a*.35;
 float squ=smoothstep(.55,.98,dot(normalize(p.xz+1.),normalize(sole.xz+1e-4)))*smoothstep(4000.,16000.,length(p.xz))*tempesta;
 float c=clamp(cop+(w-.5)*mix(1.5,.9,cop)-squ*.42,0.,1.);
 float prof=smoothstep(0.,.12,q)*mix(smoothstep(1.,.25,q),smoothstep(1.,.75,q),smoothstep(.45,.95,c));
 vec3 y=vec3(x.x,h*1.25,x.y);float n=textureLod(R3,y/7300.,0.).r;n=mix(n,textureLod(R3,y/2300.,0.).g,.28);
 float d=clamp((n*prof-(1.-c))/max(c,.05),0.,1.)*c;if(d<=0.)return 0.;
 if(fine){vec3 z=y+vec3(tn*2.,0,0);float e=textureLod(R3,z/820.,0.).g*.65+textureLod(R3,z/270.,0.).g*.35;d=clamp(d-(1.-e)*.34*(1.-d)*mix(1.,.45,smoothstep(9000.,30000.,length(p.xz))),0.,1.);}
 return d;}
float hg(float c,float g){return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);}
`;
export const F_CIELO = ATMO + PAN + NUBI + `
uniform sampler2D T,Ms;uniform float passi,cirri;in vec2 uv;out vec4 o;
vec3 aria(vec3 d,vec3 S,float D0,out vec3 tr){float r=RT+.02,g=esce(r,d.y,RA),s;vec3 L=vec3(0);tr=vec3(1);float c=dot(d,S),pr=fR(c),pm=fM(c),x0=0.;if(D0>0.)g=min(g,D0);
 for(int i=0;i<28;i++){float x1=g*pow(float(i+1)/28.,2.);s=x1-x0;vec3 p=vec3(0,r,0)+d*(x0+s*.5);x0=x1;float R=length(p),h=R-RT;vec3 a,e;float b;mezzo(h,a,b,e);float mu=dot(p,S)/R;vec3 st=exp(-e*s);
  vec3 q=textureLod(T,uvT(h,mu),0.).rgb*(a*pr+b*pm)+textureLod(Ms,vec2(mu*.5+.5,h/(RA-RT)),0.).rgb*(a+b);L+=tr*(q-q*st)/e;tr*=st;}return L*E0;}
void main(){float az=(uv.x-.5)*6.28318531,el=uv.y*uv.y*RAD90;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));vec3 ta;vec3 cielo=aria(d,sole,-1.,ta);
 if(cirri>0.&&d.y>.015){vec2 q=d.xz/(d.y+.03)*9000.+deriva*tn*2.;float w=textureLod(R3,vec3(q/90000.,.4),0.).a;q+=(w-.5)*16000.;float f=textureLod(R3,vec3(q.x/21000.,.2,q.y/74000.),0.).a*.6+textureLod(R3,vec3(q.x/6100.,.7,q.y/23000.),0.).a*.4;
  float k=1.-exp(-cirri*1.3*smoothstep(.40,.86,f*(.55+.9*w)+.08)*smoothstep(.015,.12,d.y));vec3 L9=E0*textureLod(T,uvT(9.,sole.y),0.).rgb;cielo=mix(cielo,L9*(hg(dot(d,sole),.72)*.55+.035)+cielo*.75,k);}
 float ro=RTm+5.,mu=d.y,t0=-ro*mu+sqrt(ro*ro*(mu*mu-1.)+(RTm+base)*(RTm+base)),t1=-ro*mu+sqrt(ro*ro*(mu*mu-1.)+(RTm+cima)*(RTm+cima));
 float tr=1.;vec3 L=vec3(0);float dist=0.,pes=0.;
 if(cop>.01&&t0<130000.){float fineC=min(t1,t0+60000.);
  float j=fract(sin(dot(gl_FragCoord.xy+fract(tn*.01)*97.,vec2(12.9898,78.233)))*43758.5453),x=t0,s=0.;
  float c=dot(d,sole);vec3 solN=E0*textureLod(T,uvT(base*.0012,sole.y),0.).rgb;
  vec3 zen=aria(normalize(vec3(-sole.x*.3,1.,-sole.z*.3)),sole,-1.,ta);vec3 lat=aria(normalize(vec3(sole.x,.2,sole.z)),sole,-1.,ta)*.14+zen*.86;
  for(int i=0;i<170;i++){x+=s;s=max(4600./passi,x*.85/passi);if(x>fineC||tr<.012)break;float xx=x+j*s;vec3 p=d*xx;float h=quotaN(p),D=dens(p,h,true);if(D<=.002)continue;
   float sg=D*mix(.085,.07,tempesta),q=(h-base)/(cima-base),ts=0.,l=60.,xl=0.;
   for(int k=0;k<6;k++){vec3 y=p+sole*(xl+l*.5);ts+=dens(y,quotaN(y),k<2)*l;xl+=l;l*=2.05;}ts*=mix(.085,.07,tempesta);
   float fm=0.,a=1.,b=1.,g=1.;for(int k=0;k<4;k++){fm+=a*exp(-ts*b)*mix(hg(c,-.18*g),hg(c,.82*g),.72);a*=.54;b*=.38;g*=.6;}
   float am=mix(.16,1.,q)*mix(1.,.62,tempesta)*(1.-.45*D);
   vec3 S=solN*fm*(1.-.75*exp(-sg*160.)*(1.-smoothstep(.2,.9,c)))+lat*am*.55+solN*max(sole.y,.03)*mix(.05,.13,tempesta)/(1.+.055*ts)*(.55+.45*q);
   float st=exp(-sg*s);L+=tr*(1.-st)*S;pes+=tr*(1.-st);dist+=tr*(1.-st)*xx;tr*=st;}
 }
 if(pes>0.){dist/=pes;float v=exp(-dist/mix(62000.,38000.,tempesta));L=mix(cielo*pes,L,v);}
 o=vec4(min(cielo*tr+L,vec3(400.)),tr);}`;
// Ombra delle nubi sul mare: trasmittanza lungo il raggio solare.
export const F_OMBRA = NUBI + `uniform float lato;uniform vec2 centro;in vec2 uv;out vec4 o;void main(){vec3 p=vec3(((uv-.5)*lato+centro).x,0,((uv-.5)*lato+centro).y);float sy=max(sole.y,.05),a=base/sy,b=min((cima-base)/sy,24000.)/14.,t=0.;
 for(int i=0;i<14;i++){vec3 q=p+sole*(a+(float(i)+.5)*b);t+=dens(q,q.y,false)*b;}float T=exp(-t*mix(.085,.07,tempesta)*.55);o=vec4(T,0,0,1);}`;

// ---------- Illuminazione comune ----------
export const LUCE = PAN + `
uniform sampler2D P0,P1;uniform float mescola,livP,lampo,visib,coperto,altoLampo;uniform vec3 sole,luceSole,dirLampo,nubeLampo;
vec4 pan(vec3 d,float l){vec2 u=uvP(d);return mix(textureLod(P0,u,l),textureLod(P1,u,l),mescola);}
// Il canale illumina la nube da dentro: alone stretto dove entra, largo attorno.
const vec3 TINTAL=vec3(.72,.82,1.);
vec3 lampi(vec3 d,float tr){float q=2.-2.*dot(d,nubeLampo);return TINTAL*lampo*(.95/(1.+q*170.)+.16/(1.+q*14.)+.022)*(1.-tr*.85);}
// Canale visto per riflesso su una superficie di rugosità s
vec3 colonna(vec3 d,float s){float l=length(d.xz)+1e-4,z=(d.x*dirLampo.z-d.z*dirLampo.x)/l,e=d.y/l;if(dot(d.xz,dirLampo.xz)<0.)return vec3(0);return TINTAL*lampo*exp(-z*z/(s*s))*smoothstep(altoLampo*1.15,altoLampo*.7,e)*.045/s;}
vec3 cieloL(vec3 d,float l){vec4 p=pan(d,l);return p.rgb+(lampo>0.?lampi(d,p.a):vec3(0));}
vec3 amb(vec3 n){vec3 a=cieloL(normalize(vec3(n.x,max(n.y,0.)*.8+.35,n.z)),livP-2.);return a*(.55+.45*n.y);}
vec3 foschia(vec3 d){vec3 o=cieloL(normalize(vec3(d.x,.045,d.z)),livP-6.);return coperto>0.?mix(o,amb(vec3(0,1,0)),coperto):o;}
`;
export const F_SFONDO = LUCE + `uniform mat4 invVP;in vec2 uv;out vec4 o;uniform float alone;
void main(){vec4 a=invVP*vec4(uv*2.-1.,1,1);vec3 d=normalize(a.xyz/a.w);float el=max(d.y,0.);vec4 p=pan(vec3(d.x,max(d.y,.0),d.z),.55);vec3 c=p.rgb;if(lampo>0.){vec4 g=pan(d,5.);float k=dot(p.rgb,vec3(1))/max(dot(g.rgb,vec3(1)),1e-4);c+=lampi(d,p.a)*clamp(pow(k,5.),.2,4.);}
 float cs=dot(d,sole);float dis=smoothstep(.0046,.0043,acos(clamp(cs,-1.,1.)));c+=luceSole*dis*min(p.a,1.)*900.;
 float f=1.-exp(-3.9/visib*260./max(el+.012,.012));c=mix(c,foschia(d),f);o=vec4(c,1);}`;

// ---------- Mare ----------
export const V_MARE = `
uniform sampler2DArray Dt;uniform mat4 VP;uniform vec4 lati,offx,offz;uniform vec3 cam;uniform vec4 cuneo;uniform vec2 apice,griglia;uniform float Ncas;
out vec2 x0;out vec3 pos;out float alt;
void main(){float i=float(gl_VertexID%int(griglia.x)),j=float(gl_VertexID/int(griglia.x));float a=cuneo.x+(i/(griglia.x-1.)*2.-1.)*cuneo.y;
 float q=j/(griglia.y-1.),e=log(45000./cuneo.z+1.),r=cuneo.z*(exp(q*e)-1.);
 x0=apice+r*vec2(cos(a),sin(a));float sp=max((r+cuneo.z)*e/(griglia.y-1.)*.6,r*cuneo.y*2./(griglia.x-1.));vec3 D=vec3(0);
 for(int c=0;c<4;c++){float l=log2(max(1.,sp/(lati[c]/Ncas)));float w=smoothstep(.5,.2,sp/lati[c]);if(w>0.)D+=w*textureLod(Dt,vec3(x0/lati[c]+vec2(offx[c],offz[c]),c),l).xyz;}
 pos=vec3(x0.x+D.x,D.y-cam.y,x0.y+D.z);alt=D.y;pos.y-=dot(pos.xz,pos.xz)/(2.*6371000.);gl_Position=VP*vec4(pos,1);}`;
export const F_MARE = LUCE + `
in vec2 x0;in vec3 pos;in float alt;out vec4 o;
uniform sampler2DArray St,Jt;uniform sampler2D S0,S1,trama,ombre;uniform sampler2DShadow sm;uniform mat4 ombraVP;uniform vec4 lati,offx,offz;uniform vec4 mapA,mapB;uniform vec3 cam,acqua,verde;uniform vec2 vento;uniform float forza,mssExtra,copertura,HsU,ombraLato,tempo,visNebbia;uniform vec2 ombraC;
uniform mat4 barcaInv;uniform float barcaQui;uniform vec4 origT;
float scatola(vec3 ro,vec3 rd,vec3 c,vec3 b){ro-=c;vec3 m=1./rd,n=m*ro,k=abs(m)*b,t1=-n-k,t2=-n+k;float a=max(max(t1.x,t1.y),t1.z),z=min(min(t2.x,t2.y),t2.z);return(a>z||z<0.)?-1.:max(a,0.);}
void main(){float dist=length(pos);vec3 V=-pos/dist;vec2 sl=vec2(0);vec2 q2=vec2(0);vec3 J=vec3(0);
 for(int c=0;c<4;c++){vec3 u=vec3(x0/lati[c]+vec2(offx[c],offz[c]),c);vec4 s=texture(St,u);sl+=s.xy;q2+=max(vec2(0),s.zw-s.xy*s.xy);if(c<3)J+=texture(Jt,u).xyz;}
 vec2 den=max(vec2(.35),1.+J.xy);sl/=den;vec3 n=normalize(vec3(-sl.x,1.,-sl.y));
 float s2=q2.x+q2.y+mssExtra;
 // le facce rivolte altrove non si vedono: la normale viene piegata verso chi guarda
 float nv=dot(n,V);if(nv<.02){n=normalize(n+V*(.02-nv)*1.02);nv=.02;}
 // schiuma
 vec2 ua=(x0-mapA.xy)/mapA.z+.5,ub=(x0-mapB.xy)/mapB.z+.5;vec2 ea=abs(ua-.5),eb=abs(ub-.5);float wa=smoothstep(.5,.44,max(ea.x,ea.y)),wb=smoothstep(.5,.42,max(eb.x,eb.y));
 vec4 fa=texture(S0,ua),fb=texture(S1,ub);float lontano=copertura*smoothstep(-.4,1.6,alt/max(HsU,.1)*4.+.6);vec4 fo=mix(mix(vec4(lontano,lontano,0,0),fb,wb),fa,wa);
 vec2 xm=x0+origT.xy;vec4 t1=texture(trama,xm/9.7),t2=texture(trama,xm.yx/2.9+.3),t3=texture(trama,xm/61.);
 vec2 vd=normalize(vento),xs=vec2(dot(xm,vd),dot(xm,vec2(-vd.y,vd.x)));xs.y+=(t3.a-.5)*9.;float stris=texture(trama,vec2(xs.x/310.,xs.y/21.)).a*.5+texture(trama,vec2(xs.x/130.,xs.y/7.3)).b*.5;
 float st=smoothstep(.60-.12*forza,.74-.08*forza,stris)*smoothstep(.25,.7,t3.b)*forza;
 float merl=clamp(t1.r*.6+t2.r*.4,0.,1.);
 float R=fo.r*(.72+.56*t3.a);float piena=smoothstep(.50,.95,R+(t2.g-.5)*.3+(merl-.42)*.75);
 float rete=smoothstep(.92-R*.95,1.16-R*.85,merl)*smoothstep(.03,.3,R);
 float Rb=fo.g*(.6+.7*t3.a);float velo=smoothstep(1.02-Rb*.56,1.3-Rb*.5,merl)*.36*smoothstep(.05,.35,Rb);
 float sch=clamp(max(max(piena,rete*.85),velo),0.,1.);
 float strsch=st*smoothstep(.26,.60,merl)*(.35+.65*smoothstep(0.,.3,fo.g+.1));sch=max(sch,strsch*.85);
 float grana=smoothstep(90.,700.,dist);sch=mix(sch,clamp(max(R*1.35-.8*(1.-texture(trama,xm/41.).r),Rb*.16)+st*.12,0.,1.),grana);
 // ombre
 float omb=mix(1.,texture(ombre,(x0-ombraC)/ombraLato+.5).r,step(max(abs((x0-ombraC).x),abs((x0-ombraC).y)),ombraLato*.5));
 if(barcaQui>0.){vec4 b=ombraVP*vec4(pos,1);vec3 z=b.xyz*.5+.5;if(all(greaterThan(z,vec3(0)))&&all(lessThan(z,vec3(1)))){float s=0.;for(int i=0;i<4;i++)s+=textureLod(sm,vec3(z.xy+(vec2(i&1,i>>1)-.5)*.0016,z.z-.0025),0.);omb*=s*.25;}}
 vec3 S=luceSole*omb;
 // Fresnel medio e riflesso del cielo su una superficie ruvida
 float sv=sqrt(s2*.5);float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sv))/(1.+22.7*pow(sv,1.5));
 vec3 r=reflect(-V,n);r.y=abs(r.y)*.97+.035+sv*.35;r=normalize(r);float lo=clamp(log2(1.+sv*70.),0.,6.);vec3 rif=cieloL(r,lo);if(lampo>0.)rif+=colonna(r,.035+sv*.5);
 if(barcaQui>0.){vec3 a=(barcaInv*vec4(pos,1)).xyz,d=(barcaInv*vec4(r,0)).xyz;float k=scatola(a,d,vec3(0,.6,0),vec3(6.6,1.,1.9)),k2=scatola(a,d,vec3(-.2,2.6,0),vec3(2.2,1.2,1.5));
  if(k>=0.&&k<14.)rif=mix(rif,amb(vec3(0,.4,0))*vec3(.05,.07,.1)+S*.01,.85*exp(-k*.12));else if(k2>=0.&&k2<14.)rif=mix(rif,(amb(vec3(0,.3,0))+S*.15)*vec3(.5,.13,.03),.45*exp(-k2*.1));}
 // riflesso del sole: distribuzione di pendenze gaussiana (Cox e Munk)
 vec3 h=normalize(V+sole);float vh=max(dot(V,h),.01);vec3 hn=h;float a2=max(s2,.0006);vec2 z=vec2(-h.x/h.y,-h.z/h.y)-sl;float pz=exp(-dot(z,z)/a2)/(3.14159*a2);
 float Fh=.02+.98*pow(1.-vh,5.);float sl_=max(dot(n,sole),0.);vec3 spec=S*Fh*pz/(4.*max(nv,.08)*pow(h.y,4.))*smoothstep(-.02,.05,sole.y)*smoothstep(0.,.04,sl_+.02);spec=min(spec,luceSole*90.);
 // luce che risale dall'acqua: R = 0,33·bb/a
 vec3 E=amb(vec3(0,1,0))*3.14159+S*max(sole.y,0.);vec3 cor=acqua*E/3.14159;
 cor+=verde*E*.032*clamp(fo.g*1.2-.1,0.,1.)*(1.-.6*grana);
 // trasparenza delle creste
 float cr=clamp(alt/max(HsU*.55,.35),0.,1.6);float contro=pow(max(0.,dot(-V,normalize(sole+vec3(0,.25,0)-n*.45))),3.);float sot=clamp(1.-n.y,0.,1.);
 cor+=verde*(S*(contro*.16*cr*(.1+2.4*sot)+.003*cr)+amb(vec3(0,.6,0))*.09*cr*cr*(.1+1.8*sot));
 vec3 col=mix(cor,rif,F)+spec;
 // schiuma lambertiana
 vec3 nf=normalize(n+vec3((t1.g-.5),0,(t2.g-.5))*.7*(1.-grana));float df=max(0.,dot(nf,sole))*.75+.25*max(0.,sole.y+.15);vec3 fs=vec3(.88,.90,.90)*(amb(nf)*1.12+S*df/3.14159)*(.8+.4*t2.g*(1.-grana)+.2*grana);
 col=mix(col,fs,sch);
 float f=1.-exp(-3.912*dist/visib);col=mix(col,foschia(-V),f);
 if(visNebbia<-1.)col=vec3(fo.r,fo.g,sch);
 o=vec4(min(col,vec3(2000.)),1);}`;

// ---------- Oggetti ----------
// Materiali ripetibili, uno per strato: XY pendenza del rilievo, B e A maschere.
// 0 vernice, 1 antiscivolo, 2 tessuto e gomma, 3 colature verticali
export const F_MATER = RUMORE + `in vec2 uv;out vec4 o;uniform int strato;uniform float px;
float v2(vec2 x,ivec2 m){x*=vec2(m);ivec2 i=ivec2(floor(x));vec2 f=fract(x);f=f*f*(3.-2.*f);float r=0.;for(int a=0;a<2;a++)for(int b=0;b<2;b++){ivec2 g=(i+ivec2(a,b)+m)%m;r+=mix(1.-f.x,f.x,float(a))*mix(1.-f.y,f.y,float(b))*H(ivec3(g,m.x),4096).x;}return r;}
float graffi(vec2 u){float r=0.;for(int k=0;k<3;k++){vec2 q=k==0?u:k==1?u.yx:vec2(u.x+u.y,u.y);r=max(r,smoothstep(.90,.97,v2(q,ivec2(210,3+k)))*smoothstep(.62,.8,v2(q+.37,ivec2(9,7))));}return r;}
float alt(vec2 u){vec3 p=vec3(u,.3);if(strato==0)return pf(p,46)*.011+perlin(p,5)*.05-graffi(u)*.006-smoothstep(.70,.72,.5+pf(p+.4,9)*.9)*.005;
 if(strato==1)return pow(1.-worley(p,70),2.)*.020+pf(p,60)*.005;
 if(strato==2){vec2 t=u*6.2832*90.;return (sin(t.x)*sin(t.y)+.4*sin(t.x+t.y))*.0011+(1.-abs(pf(p+vec3(0,0,.2),5)*2.))*.030;}
 return (v2(u,ivec2(90,5))*.5+v2(u+.3,ivec2(180,9))*.3)*.004;}
void main(){vec2 u=uv;float h=alt(u),hx=alt(u+vec2(px,0)),hy=alt(u+vec2(0,px));vec2 g=vec2(hx-h,hy-h)/px;vec3 p=vec3(u,.3);float b,a;
 if(strato==0){b=max(smoothstep(.69,.73,.5+pf(p+.4,9)*.9),graffi(u)*.7);a=.5+pf(p+.8,4)*.9;}
 else if(strato==1){b=1.-worley(p,70);a=.5+pf(p+.8,4)*.9;}
 else if(strato==2){b=.5+pf(p+.1,40)*.8;a=.5+pf(p+.8,5)*.9;}
 else{b=v2(u,ivec2(64,3))*.5+v2(u+.21,ivec2(131,5))*.3+v2(u+.6,ivec2(260,7))*.2;a=v2(u+.5,ivec2(23,2))*.6+v2(u+.8,ivec2(47,4))*.4;}
 o=vec4(clamp(.5+g*.5,0.,1.),clamp(b,0.,1.),clamp(a,0.,1.));}`;
export const V_OGG = `layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 c;layout(location=3) in vec4 m;uniform mat4 VP,Mo;out vec3 pos,nor,loc;out vec4 col;flat out vec4 mat;
void main(){vec4 q=Mo*vec4(p,1);pos=q.xyz;nor=mat3(Mo)*n;col=c;mat=m;loc=p;gl_Position=VP*q;}`;
export const F_OMBRAOGG = `void main(){}`;
export const F_OGG = LUCE + `in vec3 pos,nor,loc;in vec4 col;flat in vec4 mat;out vec4 o;uniform mat4 Mo;uniform sampler2DShadow sm;uniform mat4 ombraVP;uniform sampler2D ombre,decal;uniform sampler2DArray mater;uniform sampler3D occ;uniform float ombraLato,lampeggio,barca,bagna,passoOmbra;uniform vec2 ombraC;uniform vec3 coloreMare,volO,volD;
mat3 M;vec4 oc;
vec4 tri(float s,float l,vec3 w,out vec3 dn){vec3 p=loc*s;vec4 a=texture(mater,vec3(p.zy,l)),b=texture(mater,vec3(p.xz,l)),c=texture(mater,vec3(p.xy,l));dn=vec3(0,a.y-.5,a.x-.5)*2.*w.x+vec3(b.x-.5,0,b.y-.5)*2.*w.y+vec3(c.x-.5,c.y-.5,0)*2.*w.z;return a*w.x+b*w.y+c*w.z;}
// Quota di cielo visibile in una direzione, dal volume calcolato all'avvio
float vis(vec3 d){vec4 k=.5+.5*vec4(dot(d,vec3(.577)),dot(d,vec3(-.577,.577,-.577)),dot(d,vec3(.577,-.577,-.577)),dot(d,vec3(-.577,-.577,.577)));k*=k*k;return dot(k,oc)/dot(k,vec4(1));}
vec3 ambiente(vec3 d,float l){float w=.05+.045*l,k=smoothstep(-w,w,d.y);vec3 a=k>0.?cieloL(normalize(vec3(d.x,max(d.y,.01),d.z)),l):vec3(0),b=k<1.?mix(foschia(d)*.35,(coloreMare*2.+.035)*amb(vec3(0,1,0)),min(1.,max(0.,-d.y)*5.)):vec3(0);// le onde attorno nascondono la striscia più chiara dell'orizzonte
 vec3 c=mix(b,a,k)*mix(.42,1.,smoothstep(0.,.40,d.y));return c/(1.+max(0.,dot(c,vec3(.333))/max(1e-4,dot(amb(vec3(0,1,0)),vec3(.333)))-1.5)*.22);}
float cubo(vec3 p,vec3 d,vec3 a,vec3 b){vec3 t0=(a-p)/d,t1=(b-p)/d,lo=min(t0,t1),hi=max(t0,t1);float n=max(max(lo.x,lo.y),lo.z),f=min(min(hi.x,hi.y),hi.z);return n<f&&n>0.?n:1e3;}
float palla(vec3 p,vec3 d,vec3 c,float r){p-=c;float b=dot(p,d),q=b*b-dot(p,p)+r*r;return q>0.&&-b-sqrt(q)>0.?-b-sqrt(q):1e3;}
// Interno della timoneria visto attraverso i vetri
vec3 dentro(vec3 p,vec3 d){vec3 A=amb(vec3(0,1,0));if(p.y<2.)return A*.012;vec3 lo=vec3(-2.36,1.98,-1.34),hi=vec3(1.86,3.34,1.34);p=clamp(p,lo+.01,hi-.01);vec3 k=(mix(lo,hi,step(0.,d))-p)/d;float t=min(min(k.x,k.y),k.z);vec3 q=p+d*t,c;
 bool vetro=false;if(t==k.y)c=d.y>0.?vec3(.30):vec3(.035);else if(t==k.z){float x=mod(q.x+2.05,.875);vetro=q.y>2.38&&q.y<3.1&&x<.72&&q.x>-2.05&&q.x<1.4;c=vec3(.16);}else if(d.x>0.){float z=mod(q.z+1.16,.8);vetro=q.y>2.35&&q.y<3.15&&z<.72&&abs(q.z)<1.16;c=vec3(.12);}else{vetro=abs(q.z-.45)<.22&&abs(q.y-2.8)<.24;c=vec3(.16);}
 vec3 L=c*A*(.10+.22*smoothstep(1.98,3.2,q.y));if(vetro)L=ambiente(M*d,2.)*.42;
 float a=cubo(p,d,vec3(1.0,1.98,-1.25),vec3(1.8,2.46,1.25)),b=min(cubo(p,d,vec3(-.02,2.2,.42),vec3(.12,2.98,.90)),cubo(p,d,vec3(-.02,2.2,-.90),vec3(.12,2.98,-.42))),s=min(cubo(p,d,vec3(0,2.2,.42),vec3(.55,2.34,.90)),cubo(p,d,vec3(0,2.2,-.90),vec3(.55,2.34,-.42))),e=palla(p,d,vec3(.34,3.0,.66),.125),f=palla(p,d,vec3(.28,2.62,.66),.25);
 if(a<t){t=a;q=p+d*a;L=vec3(.03)*A*(.2+.8*step(2.455,q.y));if(q.x<1.01){vec2 g=vec2(q.z*2.2,(q.y-2.1)*3.4);vec2 h=fract(g);if(h.x>.12&&h.x<.88&&h.y>.14&&h.y<.86&&q.y>2.12)L+=mix(vec3(.02,.16,.20),vec3(.06,.18,.05),step(.5,fract(floor(g.x)*.5)))*(.6+.4*sin(h.y*40.));}}
 if(b<t){t=b;L=vec3(.03)*A*.5;}if(s<t){t=s;L=vec3(.04)*A*.6;}if(f<t){t=f;vec3 n=(p+d*f-vec3(.28,2.62,.66))/.25;L=vec3(.55,.20,.01)*A*(.14+.14*n.y);}if(e<t){t=e;vec3 n=(p+d*e-vec3(.34,3.,.66))/.125;L=vec3(.6)*A*(.16+.16*n.y);}
 return L;}
void main(){M=mat3(Mo);vec3 N=normalize(nor),V=normalize(-pos);if(dot(N,V)<0.)N=-N;vec3 al=col.rgb,n=normalize(N*M),v=V*M;float ru=mat.x,me=mat.y,us=mat.w,emi=0.;int id=int(mat.z+.5);
 vec3 w=pow(abs(n),vec3(4));w/=w.x+w.y+w.z;vec3 d1,d2;float lato=1.-abs(n.y),wet=bagna*.55;oc=vec4(1);
 if(barca>.5)oc=texture(occ,(loc+n*.17-volO)/volD);
 // colature: stessa trama su tutte le pareti verticali
 float hz=abs(n.z)>abs(n.x)?loc.x:loc.z;vec4 co=texture(mater,vec3(hz*.9,loc.y*.21,3.));
 if(id==0||id==1||id==9){vec4 t=tri(.55,0.,w,d1);vec4 f=tri(2.7,0.,w,d2);n=normalize(n-d1*.026-d2*.012);al*=.80+.40*t.a;
  float sporco=smoothstep(.50,.80,co.b)*lato*us;al*=1.-.30*sporco;
  float sale=smoothstep(.52,.85,co.a+t.a*.25-.12)*us*(1.-.6*wet);al=mix(al,vec3(.42,.43,.42),sale*.055);ru=mix(ru,.6,sale*.5);
  if(id==1){wet=max(wet,smoothstep(1.15,.25,loc.y+(co.b-.5)*1.1)*min(1.,.35+bagna));
   vec4 q=vec4(0);if(loc.y<3.&&loc.y>-1.&&abs(loc.z)>.05&&abs(n.x)<.93){float u=(loc.x+8.)/16.;q=texture(decal,vec2(loc.z>0.?u:1.-u,((loc.z>0.?0.:1.)+(3.-loc.y)*.25)*.25));}
   al=mix(al,pow(q.rgb/max(q.a,1e-3),vec3(2.2)),q.a*(1.-.6*f.b));
   float lg=loc.y+(t.a-.5)*.05;if(loc.y<.04){al=mix(vec3(.115,.018,.011),vec3(.045,.05,.022),smoothstep(-.35,.04,lg)*smoothstep(.45,.7,co.a+.2*t.a))*(.6+.8*t.a);ru=.62;}else if(loc.y<.13){al=mix(vec3(.50),vec3(.10,.095,.05),smoothstep(.40,.80,t.a+(co.b-.5)*.3)*.8);ru=.45;}
   al=mix(al,vec3(.16,.10,.06),t.b*.5*us*smoothstep(.2,.9,f.a));}
  else if(id==0&&abs(loc.z)>1.2&&abs(n.z)>.6&&loc.y<3.&&loc.y>1.&&abs(loc.x)<4.){float u=(loc.x+4.)*.125;vec4 q=texture(decal,vec2(loc.z>0.?u:1.-u,((loc.z>0.?2.:3.)+(3.-loc.y)*.5)*.25));al=mix(al,pow(q.rgb/max(q.a,1e-3),vec3(2.2)),q.a*.92);al*=1.-.35*t.b*us;}
  else al*=1.-.30*t.b*us;
  // sporco che si raccoglie negli angoli chiusi
  if(barca>.5){float ch=smoothstep(.55,.12,dot(oc,vec4(.25)));al*=1.-.5*ch*us;}}
 else if(id==2){vec4 t=tri(1.9,1.,w,d1);vec4 g=tri(.31,1.,w,d2);n=normalize(n-d1*.20);al*=.72+.50*g.a+.14*t.b;float p=smoothstep(.50,.68,g.a)*bagna;wet=max(wet,p);n=normalize(mix(n,normalize(N*M),p*.8));al=mix(al,vec3(.30,.31,.30),(1.-wet)*.16*g.a);}
 else if(id==3){vec4 t=tri(1.4,2.,w,d1);n=normalize(n-d1*.10);al=mix(al,vec3(.10,.10,.095),smoothstep(.42,.75,t.a)*.55*us);ru=mix(.88,.66,t.b);}
 else if(id==5){vec4 t=tri(1.3,0.,w,d1);vec4 f=tri(5.,3.,w,d2);n=normalize(n-d1*.08-d2*.06);ru=clamp(ru+.22*(t.a-.4)+.10*f.b,.12,.9);float r=smoothstep(.62-.14*us,.80,t.a*.62+t.b*.55+f.b*.22)*us;al=mix(al*(.8+.3*t.a),mix(vec3(.20,.075,.022),vec3(.085,.03,.012),f.a),r*.85);me*=1.-r*.9;ru=mix(ru,.85,r);}
 else if(id==6){vec4 t=tri(1.7,2.,w,d1);n=normalize(n-d1*.42);al*=.62+.62*t.a;al*=1.-.22*wet;}
 // acqua sulle superfici: più scure e più lucide
 if(id!=4&&id<7||id==9){al*=1.-.28*wet*step(.35,mat.x);}
 N=normalize(M*n);
 float s=0.;vec4 b=ombraVP*vec4(pos+normalize(nor)*sign(dot(nor,V))*(.03+.05*(1.-abs(dot(normalize(nor),sole)))),1);vec3 z=b.xyz*.5+.5;if(all(greaterThan(z,vec3(0)))&&all(lessThan(z,vec3(1)))){float g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283;mat2 R=mat2(cos(g),sin(g),-sin(g),cos(g));for(int i=0;i<12;i++){float q=sqrt((float(i)+.5)/12.),f=float(i)*2.4;s+=textureLod(sm,vec3(z.xy+R*vec2(cos(f),sin(f))*q*passoOmbra,z.z-.0013),0.);}s/=12.;}else s=1.;
 {vec3 g=normalize(nor);s*=smoothstep(.01,.20,dot(dot(g,V)<0.?-g:g,sole));}
 s*=texture(ombre,(pos.xz-ombraC)/ombraLato+.5).r;vec3 S=luceSole*s;float nl=max(dot(N,sole),0.),nv=max(dot(N,V),.04);
 float cav=barca>.5?mix(vis(n),1.,.04):.65+.35*smoothstep(-.4,1.,loc.y);
 vec3 A=amb(vec3(N.x,max(N.y,0.),N.z))*(.5+.5*N.y)+((coloreMare*2.+.035)*amb(vec3(0,1,0)))*(.5-.5*N.y);
 A=A*cav+amb(vec3(0,1,0))*al*(1.-cav)*.16;
 // varianza delle normali dentro il pixel: niente scintille sui dettagli lontani
 vec3 dx=dFdx(N),dy=dFdy(N);float a=ru*ru;a=sqrt(min(1.,a*a+min(.25,.6*(dot(dx,dx)+dot(dy,dy)))));
 vec3 h=normalize(V+sole),f0=mix(vec3(.04),al,me);float nh=max(dot(N,h),0.),vh=max(dot(V,h),0.),a2=a*a,dd=nh*nh*(a2-1.)+1.;vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
 vec3 c=al*(1.-me)*(A+S*nl/3.14159)+S*nl*F*min(a2/(3.14159*dd*dd),400.)*.5/(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2)+1e-4);
 vec3 r=reflect(-V,N);float vr=barca>.5?smoothstep(0.,.85,vis(r*M)):cav;float ra=sqrt(a);vec4 kr=ra*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a0=min(kr.x*kr.x,exp2(-9.28*nv))*kr.x+kr.y;vec2 br=vec2(-1.04,1.04)*a0+kr.zw;
 vec3 env=ambiente(r,ra*8.)*vr+A*al*(1.-vr)*.4;c+=env*(f0*br.x+br.y);
 // velo d'acqua: secondo strato liscio
 if(wet>.01&&id!=4&&id<7){float fw=.02+.98*pow(1.-nv,5.);c=mix(c,c*(1.-fw)+ambiente(r,1.5)*vr*fw+S*nl*min(.0016/pow(nh*nh*(.0016-1.)+1.,2.),220.)*.02,wet*.6);}
 if(id==4){vec3 gN=normalize(nor);if(dot(gN,V)<0.)gN=-gN;float fw=.045+.955*pow(1.-max(dot(gN,V),0.),5.);vec4 t=tri(.9,0.,w,d1);gN=normalize(gN+M*d1*.006);r=reflect(-V,gN);c=dentro(loc,-v)*(1.-fw)*vec3(.72,.84,.80)+ambiente(r,.4)*(barca>.5?smoothstep(0.,.7,vis(r*M)):1.)*fw*1.25;vec3 gh=normalize(V+sole);float gn=max(dot(gN,gh),0.);c+=S*fw*min(.0004/pow(gn*gn*(.0004-1.)+1.,2.),900.)*.08;float vel=smoothstep(.45,.9,co.a*.6+t.a*.5)*.05;c=mix(c,A*.6+S*.05,vel);}
 // luce diretta del fulmine
 if(lampo>0.){vec3 dl=normalize(dirLampo+vec3(0,altoLampo*.45,0));c+=al*TINTAL*lampo*.75*max(dot(N,dl),0.)*(barca>.5?vis(dl*M):1.);}
 if(id==7)c+=al*col.a*(1.5+4.5*nv*nv);if(id==8)c+=al*col.a*(.12+lampeggio*(1.5+5.*nv));
 float f=1.-exp(-3.912*length(pos)/visib);o=vec4(mix(c,foschia(-V),f),1);}`;

// ---------- Spruzzi ----------
// Spuma strappata dalle creste: nasce dove la mappa della schiuma segna un frangente.
export const V_SPUMA = `
uniform sampler2DArray Dt;uniform sampler2D S0;uniform mat4 VP;uniform vec4 lati,offx,offz,mapA;uniform vec3 cam;uniform vec2 vento,giro;uniform float tempo,raggio,quanta,altPx,origS;out vec2 u;out float al;out vec3 pos;
float h1(float x){return fract(sin(x*127.1+1.7)*43758.5453);}
void main(){float id=float(gl_InstanceID);vec2 a=vec2(h1(id),h1(id+.37));float dur=.9+1.6*h1(id+.71),fa=tempo/dur+h1(id+.13),giroN=floor(fa),f=fract(fa);
 a=fract(a+vec2(h1(giroN*.137+id*.01),h1(giroN*.311+id*.017)));vec2 x=(fract(a-giro)-.5)*2.*raggio;
 vec4 s=textureLod(S0,(x-mapA.xy)/mapA.z+.5,1.);float g=s.b*quanta;vec3 D=vec3(0);for(int c=0;c<2;c++)D+=textureLod(Dt,vec3(x/lati[c]+vec2(offx[c],offz[c]),c),0.).xyz;
 float t=f*dur,w=length(vento);vec2 dv=vento*(.75*t-.35*(1.-exp(-2.*t))*.5);
 pos=vec3(x.x+D.x+dv.x,D.y-cam.y+.15+(1.2+.06*w)*t*(1.+h1(id+.5))-.9*t*t,x.y+D.z+dv.y);
 vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;u=c;float R=(.10+.014*w)*(.6+2.8*f)*(.5+1.*h1(id+.9));al=g*(1.-f)*smoothstep(0.,.12,f)*.16;
 if(al<.004){gl_Position=vec4(9,9,9,1);return;}
 vec4 q=VP*vec4(pos,1);vec4 q2=VP*vec4(pos+vec3(vento.x,0.,vento.y)/max(w,1.)*.05,1);vec2 di=(q2.xy/q2.w-q.xy/q.w)*vec2(altPx,1);di=length(di)>1e-5?normalize(di):vec2(1,0);
 vec2 e=(di*c.x*1.9+vec2(-di.y,di.x)*c.y)*R*1.2;gl_Position=q+vec4(e.x/altPx,e.y,0,0);al*=smoothstep(3.,14.,length(pos));}`;
export const F_SPUMA = LUCE + `in vec2 u;in float al;in vec3 pos;out vec4 o;uniform sampler2D trama;
void main(){float d=dot(u,u);if(d>1.)discard;float t=texture(trama,u*.11+pos.xz*.013).g;float a=al*(1.-d)*(1.-d)*(.4+1.2*t);vec3 V=normalize(pos);float c=dot(V,sole);
 vec3 L=amb(vec3(0,1,0))*.95+luceSole*pan(sole,3.).a*(.07+.35*pow(max(c,0.),8.));float f=1.-exp(-3.912*length(pos)/visib);o=vec4(mix(L,foschia(V),f)*a,a);}`;
// Gocce calcolate sulla CPU (urti di prua, eliche, segnali)
export const V_GOCCE = `layout(location=0) in vec4 p;layout(location=1) in vec4 c;layout(location=2) in vec4 v;uniform mat4 VP;uniform float altPx;out vec2 u;out vec4 col;out vec3 pos;out float lun;
void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;u=k;pos=p.xyz;col=c;vec4 q=VP*vec4(p.xyz,1);vec2 e=k;lun=1.;
 if(c.b<.5&&q.w>.1){vec4 r=VP*vec4(p.xyz+v.xyz*.05,1);vec2 d=r.w>.1?(r.xy/r.w-q.xy/q.w)*vec2(altPx,1.)*q.w:vec2(0);float l=length(d);if(l>1e-4){d/=l;lun=1.+min(l/p.w*.9,3.);e=d*k.x*lun+vec2(-d.y,d.x)*k.y;}}
 gl_Position=q+vec4(e.x*p.w*1.3/altPx,e.y*p.w*1.3,0,0);}`;
export const F_GOCCE = LUCE + `in vec2 u;in vec4 col;in vec3 pos;in float lun;out vec4 o;uniform sampler2D trama;void main(){float d=dot(u,u);if(d>1.)discard;
 if(col.a<0.){float g=exp(-d*7.)-.0009;o=vec4(col.rgb*g*-col.a,0);return;}
 vec2 w=vec2(u.x*lun,u.y);float s=(1.-d)*(1.-d),a;
 if(col.b>.5)a=col.a*(1.-d)*(.4+texture(trama,u*.055+col.rg*3.).a*.6+texture(trama,u*.19+col.gr*5.).g*.55);
 else{float n=texture(trama,w*.045+col.rg*3.).a,f=texture(trama,vec2(w.x*.10,w.y*.26)+col.gr*5.).g,h=texture(trama,vec2(w.x*.33,w.y*.75)+col.rg*7.).g;a=col.a*s*(.30*n+1.5*smoothstep(.42,.95,f*.65+n*.35)+1.3*smoothstep(.62,.9,h)*(.3+n));}
 float c=max(0.,dot(normalize(pos),sole));float ps=pan(sole,3.).a;vec3 L=amb(vec3(0,1,0))*.95+luceSole*ps*ps*(.035+.3*pow(c,8.));if(col.b>.5)L*=vec3(1.,.42,.18);else L=mix(L,vec3(dot(L,vec3(.2126,.7152,.0722))),.55);a=min(a,1.);o=vec4(L*a,a);}`;
export const V_PIOGGIA = `uniform mat4 VP;uniform vec3 cam;uniform vec3 vel;uniform float tempo;out float al;float h1(float x){return fract(sin(x*91.7+3.1)*47453.5453);}
void main(){float id=float(gl_VertexID/2);vec3 b=vec3(26,16,26);vec3 p=vec3(h1(id),h1(id+.3),h1(id+.6))*b;p=mod(p+vel*tempo*(.85+.3*h1(id+.8))-cam,b)-b*.5;float e=float(gl_VertexID&1);p+=vel*.022*e;al=(e*.5+.5)*smoothstep(13.,5.,length(p))*smoothstep(.8,2.,length(p));gl_Position=VP*vec4(p,1);}`;
export const F_PIOGGIA = LUCE + `in float al;out vec4 o;void main(){o=vec4(amb(vec3(0,1,0))*1.1*al*.16,al*.12);}`;
// Canale: un quadrilatero per segmento, largo pochi pixel. w > 0 canale principale, w < 0 ramo.
export const V_FULMINE = `layout(location=0) in vec4 p;layout(location=1) in vec4 q;uniform mat4 VP;uniform float altPx,px,rami,fronte;out float b;out vec2 u;out float lungo,meta;
void main(){float g=mix(p.w,q.w,float(gl_VertexID>>1)),k=abs(g);b=g>0.?k:k*rami;if(p.y<fronte)b=0.;if(b<.002){gl_Position=vec4(9,9,9,1);return;}
 vec4 A=VP*vec4(p.xyz,1),B=VP*vec4(q.xyz,1);if(A.w<1.||B.w<1.){gl_Position=vec4(9,9,9,1);return;}vec2 a=A.xy/A.w*vec2(altPx,1),c=B.xy/B.w*vec2(altPx,1),d=c-a;float l=length(d);d=l>1e-6?d/l:vec2(0,1);
 float r=px*(1.1+1.7*sqrt(k));float e=float(gl_VertexID>>1),s=float(gl_VertexID&1)*2.-1.;vec2 x=mix(a,c,e)+d*r*(e*2.-1.)+vec2(-d.y,d.x)*s*r;meta=l/r*.5;u=vec2((e*2.-1.)*(meta+1.),s);vec4 z=mix(A,B,e);gl_Position=vec4(x/vec2(altPx,1)*z.w,z.zw);}`;
export const F_FULMINE = `in float b;in vec2 u;in float lungo,meta;out vec4 o;uniform float lampo,velo;void main(){float d=length(vec2(max(abs(u.x)-meta,0.),u.y));o=vec4(mix(vec3(.62,.70,1.),vec3(.93,.96,1.),min(1.,b*1.4))*lampo*velo*70.*b*exp(-d*d*4.5)*smoothstep(1.,.7,d),1);}`;
// Alone: luce del canale diffusa dalla foschia. L'integrale di 1/r² lungo un segmento è esatto.
export const V_ALONE = `uniform float prof;out vec2 u;void main(){u=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(u,prof,1);}`;
export const F_ALONE = `in vec2 u;out vec4 o;uniform vec4 tratti[24];uniform float altPx,quanto,suolo;void main(){vec2 p=u*vec2(altPx,1);float s=0.;for(int i=0;i<24;i++){vec4 t=tratti[i];vec2 d=t.zw-t.xy;float l=length(d);if(l<1e-6)continue;d/=l;vec2 q=p-t.xy;float x=dot(q,d),y=dot(q,vec2(-d.y,d.x)),e=sqrt(y*y+4e-5);s+=(atan((l-x)/e)+atan(x/e))/e;}
 o=vec4(vec3(.55,.68,1.)*quanto*(s+suolo*.0),0);}`;

// ---------- Fotografia ----------
export const F_GIU = `uniform sampler2D A;uniform vec2 px;uniform int primo;in vec2 uv;out vec4 o;vec3 s(vec2 d){vec3 c=texture(A,uv+d*px).rgb;if(primo==1)c=min(c,vec3(3e3));return c;}
void main(){vec3 c=s(vec2(0))*.125;c+=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125;c+=(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,2))+s(vec2(0,-2)))*.0625+(s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)))*.03125;o=vec4(c,1);}`;
export const F_SU = `uniform sampler2D A;uniform vec2 px;in vec2 uv;out vec4 o;void main(){vec3 c=texture(A,uv).rgb*4.;for(int i=0;i<4;i++){float a=float(i)*1.5708;vec2 d=vec2(cos(a),sin(a));c+=texture(A,uv+d*px).rgb*2.+texture(A,uv+vec2(d.x-d.y,d.x+d.y)*px).rgb;}o=vec4(c/16.,.62);}`;
export const F_ESPO = `uniform sampler2D A,E;uniform float dt,ev;out vec4 o;void main(){float s=0.,w=0.;for(int j=0;j<8;j++)for(int i=0;i<8;i++){vec2 u=(vec2(i,j)+.5)/8.;float l=dot(textureLod(A,u,0.).rgb,vec3(.2126,.7152,.0722));float k=1.-.6*abs(u.y-.45);s+=log(max(l,1e-4))*k;w+=k;}
 float m=exp(s/w);float e=.345*pow(2.,ev)/m*pow(clamp(m,.004,4.)/.9,.14);float p=texelFetch(E,ivec2(0),0).g;vec3 mc=textureLod(A,vec2(.5),0.).rgb;mc=vec3(0);for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec3 q=textureLod(A,(vec2(i,j)+.5)/4.,0.).rgb;mc+=q/(dot(q,vec3(.3333))+1e-4);}mc/=16.;vec3 wb=pow(vec3(1.)/max(mc,vec3(.2)),vec3(.24));wb/=dot(wb,vec3(.2126,.7152,.0722));float kk=p>0.&&p<1e6?1.-exp(-dt*1.4):1.;o=vec4(mix(texelFetch(E,ivec2(0),0).rgb,e*wb,kk),1);if(kk==1.)o.rgb=e*wb;}`;
export const F_FINALE = `uniform sampler2D A,Bl,E,trama;uniform float tempo,gocce,forzaB,asp;in vec2 uv;out vec4 o;
vec3 agx(vec3 v){const mat3 m=mat3(.842479062,.0423282423,.0423756950,.0784336,.878468636,.0784336,.0792237,.0791661,.879142973);v=m*v;v=clamp((log2(max(v,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=v*v,x4=x2*x2;
 v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;float l=dot(v,vec3(.2126,.7152,.0722));v=pow(max(v,0.),vec3(1.3));v=l+(v-l)*1.36;
 const mat3 n=mat3(1.19687900,-.0528968517,-.0529716355,-.0980208811,1.15190313,-.0980434501,-.0990297,-.0989611768,1.15107367);return clamp(n*v,0.,1.);}
float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 u=uv;
 if(gocce>0.){for(int k=0;k<2;k++){vec2 g=u*vec2(asp,1)*(k==0?5.:11.);vec2 c=floor(g);float r=hh(c+float(k)*7.),vita=fract(r*17.+tempo*.09);vec2 ce=vec2(hh(c+3.),hh(c+5.))*.5+.25;ce.y-=vita*.12;vec2 d=(fract(g)-ce)*vec2(1.,.82);float R=(.05+.13*hh(c+9.))*step(r,gocce*.62)*(1.-vita);float l=length(d);if(l<R)u-=d/(R)*pow(l/R,2.)*.045*sqrt(1.-vita);}}
 vec3 c=mix(texture(A,u).rgb,texture(Bl,u).rgb,forzaB);c*=texelFetch(E,ivec2(0),0).rgb;vec2 q=uv-.5;c*=1.-dot(q,q)*.42;c=agx(c);c+=(hh(gl_FragCoord.xy+fract(tempo)*61.)-.5)*.014;o=vec4(c,1);}`;
