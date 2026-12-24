// Cielo, rumori, fulmini e fotografia: da Burrasca. Prefisso V = vertici, F = frammenti.
export const V_PIENO = `out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
export const RUMORE = `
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
export const F_TRAMA = RUMORE + `in vec2 uv;out vec4 o;
vec2 f12(vec3 x,int m){x*=float(m);ivec3 i=ivec3(floor(x));vec3 f=fract(x);vec2 d=vec2(9);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){ivec3 g=ivec3(a,b,0);vec3 r=vec3(g)+H(i+g,m)-f;r.z=0.;float q=length(r);if(q<d.x)d=vec2(q,d.x);else if(q<d.y)d.y=q;}return d;}
void main(){vec3 p=vec3(uv,0);vec3 w=vec3(pf(p,6),pf(p+vec3(0,0,.37),6),0)*.16+vec3(pf(p+vec3(0,0,.5),17),pf(p+vec3(0,0,.87),17),0)*.05;
 float l=0.;float a=.52;int m=8;for(int i=0;i<5;i++){vec2 d=f12(p+w*(1.+float(i)*.15),m);float loc=.55+.9*pf(p+vec3(0,0,.11*float(i)),5+i*3);l+=a*loc*(1.-smoothstep(0.,.34,d.y-d.x));a*=.74;m=m*2-1;}
 float fr=clamp(pf(p+w*.4,14)*1.3+.5,0.,1.);l=l*.62+fr*.32;
 float b=.55*(1.-worley(p+w,44))+.45*(1.-worley(p,97));
 float s=pf(p+vec3(0,0,.7),8);
 o=vec4(clamp(l,0.,1.),b,clamp(s*1.2+.5,0.,1.),clamp(pf(p+w*.5+vec3(0,0,.2),5)*1.1+.5,0.,1.));}`;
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
export const F_MULTI = ATMO + `uniform sampler2D T;in vec2 uv;out vec4 o;void main(){float ms=uv.x*2.-1.,r=RT+uv.y*(RA-RT)*.999+.01;vec3 S=vec3(sqrt(1.-ms*ms),ms,0);vec3 L=vec3(0),F=vec3(0);
 for(int i=0;i<8;i++)for(int j=0;j<8;j++){float c=(float(i)+.5)/4.-1.,f=(float(j)+.5)*PI/4.;vec3 d=vec3(sqrt(1.-c*c)*cos(f),c,sqrt(1.-c*c)*sin(f));float g=suolo(r,c),D=g>0.?g:esce(r,c,RA),s=D/20.;vec3 t=vec3(1);
  for(int k=0;k<20;k++){vec3 p=vec3(0,r,0)+d*(float(k)+.5)*s;float R=length(p);vec3 a,e;float b;mezzo(R-RT,a,b,e);vec3 st=exp(-e*s),sc=a+b,in_=(sc-sc*st)/e;L+=t*in_*textureLod(T,uvT(R-RT,dot(p,S)/R),0.).rgb/(4.*PI);F+=t*in_;t*=st;}
  if(g>0.){vec3 p=normalize(vec3(0,r,0)+d*g);L+=t*max(0.,dot(p,S))*textureLod(T,uvT(0.,dot(p,S)),0.).rgb*.06/PI;}}
 L/=64.;F/=64.;o=vec4(L/(1.-F),1);}`;
export const PAN = `
const float RAD90=1.57079633;
vec2 uvP(vec3 d){return vec2(atan(d.z,d.x)/6.28318531+.5,sqrt(clamp(asin(clamp(d.y,-1.,1.))/RAD90,0.,1.)));}
`;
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
export const V_FULMINE = `layout(location=0) in vec4 p;layout(location=1) in vec4 q;uniform mat4 VP;uniform float altPx,px,rami,fronte;out float b;out vec2 u;out float lungo,meta;
void main(){float g=mix(p.w,q.w,float(gl_VertexID>>1)),k=abs(g);b=g>0.?k:k*rami;if(p.y<fronte)b=0.;if(b<.002){gl_Position=vec4(9,9,9,1);return;}
 vec4 A=VP*vec4(p.xyz,1),B=VP*vec4(q.xyz,1);if(A.w<1.||B.w<1.){gl_Position=vec4(9,9,9,1);return;}vec2 a=A.xy/A.w*vec2(altPx,1),c=B.xy/B.w*vec2(altPx,1),d=c-a;float l=length(d);d=l>1e-6?d/l:vec2(0,1);
 float r=px*(1.1+1.7*sqrt(k));float e=float(gl_VertexID>>1),s=float(gl_VertexID&1)*2.-1.;vec2 x=mix(a,c,e)+d*r*(e*2.-1.)+vec2(-d.y,d.x)*s*r;meta=l/r*.5;u=vec2((e*2.-1.)*(meta+1.),s);vec4 z=mix(A,B,e);gl_Position=vec4(x/vec2(altPx,1)*z.w,z.zw);}`;
export const F_FULMINE = `in float b;in vec2 u;in float lungo,meta;out vec4 o;uniform float lampo,velo;void main(){float d=length(vec2(max(abs(u.x)-meta,0.),u.y));o=vec4(mix(vec3(.62,.70,1.),vec3(.93,.96,1.),min(1.,b*1.4))*lampo*velo*70.*b*exp(-d*d*4.5)*smoothstep(1.,.7,d),1);}`;
export const V_ALONE = `uniform float prof;out vec2 u;void main(){u=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(u,prof,1);}`;
export const F_ALONE = `in vec2 u;out vec4 o;uniform vec4 tratti[24];uniform float altPx,quanto,suolo;void main(){vec2 p=u*vec2(altPx,1);float s=0.;for(int i=0;i<24;i++){vec4 t=tratti[i];vec2 d=t.zw-t.xy;float l=length(d);if(l<1e-6)continue;d/=l;vec2 q=p-t.xy;float x=dot(q,d),y=dot(q,vec2(-d.y,d.x)),e=sqrt(y*y+4e-5);s+=(atan((l-x)/e)+atan(x/e))/e;}
 o=vec4(vec3(.55,.68,1.)*quanto*(s+suolo*.0),0);}`;
export const F_GIU = `uniform sampler2D A;uniform vec2 px;uniform int primo;in vec2 uv;out vec4 o;vec3 s(vec2 d){vec3 c=texture(A,uv+d*px).rgb;if(primo==1)c=min(c,vec3(3e3));return c;}
void main(){vec3 c=s(vec2(0))*.125;c+=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125;c+=(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,2))+s(vec2(0,-2)))*.0625+(s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)))*.03125;o=vec4(c,1);}`;
export const F_SU = `uniform sampler2D A;uniform vec2 px;in vec2 uv;out vec4 o;void main(){vec3 c=texture(A,uv).rgb*4.;for(int i=0;i<4;i++){float a=float(i)*1.5708;vec2 d=vec2(cos(a),sin(a));c+=texture(A,uv+d*px).rgb*2.+texture(A,uv+vec2(d.x-d.y,d.x+d.y)*px).rgb;}o=vec4(c/16.,.62);}`;
export const F_ESPO = `uniform sampler2D A,E;uniform float dt,ev;out vec4 o;void main(){float s=0.,w=0.;for(int j=0;j<8;j++)for(int i=0;i<8;i++){vec2 u=(vec2(i,j)+.5)/8.;float l=dot(textureLod(A,u,0.).rgb,vec3(.2126,.7152,.0722));float k=1.-.6*abs(u.y-.45);s+=log(max(l,1e-4))*k;w+=k;}
 float m=exp(s/w);float e=.47*pow(2.,ev)/m*pow(clamp(m,.004,4.)/.9,.14);float p=texelFetch(E,ivec2(0),0).g;vec3 mc=textureLod(A,vec2(.5),0.).rgb;mc=vec3(0);for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec3 q=textureLod(A,(vec2(i,j)+.5)/4.,0.).rgb;mc+=q/(dot(q,vec3(.3333))+1e-4);}mc/=16.;vec3 wb=pow(vec3(1.)/max(mc,vec3(.2)),vec3(.24));wb/=dot(wb,vec3(.2126,.7152,.0722));float kk=p>0.&&p<1e6?1.-exp(-dt*1.4):1.;o=vec4(mix(texelFetch(E,ivec2(0),0).rgb,e*wb,kk),1);if(kk==1.)o.rgb=e*wb;}`;
export const F_FINALE = `uniform sampler2D A,Bl,E,trama;uniform float tempo,gocce,forzaB,asp;in vec2 uv;out vec4 o;
vec3 agx(vec3 v){const mat3 m=mat3(.842479062,.0423282423,.0423756950,.0784336,.878468636,.0784336,.0792237,.0791661,.879142973);v=m*v;v=clamp((log2(max(v,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=v*v,x4=x2*x2;
 v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;float l=dot(v,vec3(.2126,.7152,.0722));v=pow(max(v,0.),vec3(1.85));v=l+(v-l)*1.18;
 const mat3 n=mat3(1.19687900,-.0528968517,-.0529716355,-.0980208811,1.15190313,-.0980434501,-.0990297,-.0989611768,1.15107367);return clamp(n*v,0.,1.);}
float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 u=uv;
 if(gocce>0.){for(int k=0;k<2;k++){vec2 g=u*vec2(asp,1)*(k==0?5.:11.);vec2 c=floor(g);float r=hh(c+float(k)*7.),vita=fract(r*17.+tempo*.09);vec2 ce=vec2(hh(c+3.),hh(c+5.))*.5+.25;ce.y-=vita*.12;vec2 d=(fract(g)-ce)*vec2(1.,.82);float R=(.05+.13*hh(c+9.))*step(r,gocce*.62)*(1.-vita);float l=length(d);if(l<R)u-=d/(R)*pow(l/R,2.)*.045*sqrt(1.-vita);}}
 vec3 c=mix(texture(A,u).rgb,texture(Bl,u).rgb,forzaB);c*=texelFetch(E,ivec2(0),0).rgb;vec2 q=uv-.5;c*=1.-dot(q,q)*.42;c=agx(c);c+=(hh(gl_FragCoord.xy+fract(tempo)*61.)-.5)*.014;o=vec4(c,1);}`;
