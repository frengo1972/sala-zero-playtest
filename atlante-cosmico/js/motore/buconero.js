// Sala Zero, motore 1.2.0. Copia generata: si modifica in motore/ e si rilancia incorpora_motore.mjs
// Buco nero di Schwarzschild: raggi di luce RK4, disco di accrescimento con Doppler, cielo e sfere luminose.
// Unità: raggio dell'orizzonte = 1. Asse Y verso l'alto, disco nel piano y = 0. Nato in Orizzonte.
import { programma, VS_PIENO } from './gl.js';

const FS = `in vec2 vUv;out vec4 frag;
uniform vec2 uRes;uniform vec3 uCam;uniform mat3 uBasis;uniform float uTan,uTime,uPix;
uniform vec3 uDisk;uniform vec2 uOff;uniform float uLens,uExp;uniform int uDop,uSky;uniform int uN;uniform vec4 uO[16];uniform vec3 uOC[16];
float h13(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 bb(float t){t=clamp(t,1000.,40000.)/100.;
 float r=t<=66.?1.:clamp(1.292936*pow(t-60.,-.1332048),0.,1.);
 float g=t<=66.?clamp(.3900816*log(t)-.6318414,0.,1.):clamp(1.129891*pow(t-60.,-.0755148),0.,1.);
 float b=t>=66.?1.:(t<=19.?0.:clamp(.5432068*log(t-10.)-1.196254,0.,1.));
 return pow(vec3(r,g,b),vec3(2.2));}
vec3 sky(vec3 d){
 if(uSky==1){float ph=atan(d.z,d.x),th=asin(clamp(d.y,-1.,1.));vec2 q=vec2(ph/6.2831853*24.,th/3.14159265*12.);
  float ch=mod(floor(q.x)+floor(q.y),2.);vec2 fq=abs(fract(q)-.5);float ln=smoothstep(.47,.5,max(fq.x,fq.y));
  vec3 c=mix(vec3(.05,.07,.12),vec3(.12,.16,.26),ch);return mix(c,d.y>0.?vec3(.2,.55,1.):vec3(1.,.45,.2),ln*.9)*.6;}
 vec3 col=vec3(0);vec3 gn=normalize(vec3(.3,1.,.45));
 float band=exp(-pow(dot(d,gn)/.22,2.));
 col+=band*(.35+.65*fbm(d*3.5+3.))*vec3(.05,.045,.06)+pow(fbm(d*2.2),3.)*vec3(.03,.02,.05);
 for(int i=0;i<3;i++){float sc=60.*pow(1.9,float(i));vec3 p=d*sc,c=floor(p),h=h33(c+float(i)*31.7);
  float dist=length(p-(c+.25+.5*h));float sz0=.032+.03*h.y,sz=max(sz0,uPix*sc*.72);
  col+=bb(3000.+h.z*9000.)*20.*pow(h.x,75.)*(1.+band*4.)*exp(-dist*dist/(sz*sz))*sz0*sz0/(sz*sz);}
 return col;}
vec3 acc(vec3 p,float h2){float r2=dot(p,p);return -1.5*uLens*h2*p/(r2*r2*sqrt(r2));}
vec4 disk(vec3 p,float Ly){
 float r=length(p.xz);if(r<uDisk.x||r>uDisk.y)return vec4(0);
 float Om=sqrt(.5/(r*r*r)),phi=atan(p.z,p.x);
 float T=30.,t1=mod(uTime,T),t2=mod(uTime+T*.5,T),w1=1.-abs(2.*t1/T-1.);
 float a1=phi+Om*t1*6.,a2=phi+Om*t2*6.;
 float n=mix(fbm(vec3(cos(a2)*2.2+9.,sin(a2)*2.2,r*2.4+5.)),fbm(vec3(cos(a1)*2.2,sin(a1)*2.2,r*2.4)),w1);
 float dens=clamp(.25+1.4*pow(n,1.6),0.,1.6);
 float fn=pow(r,-3.)*(1.-sqrt(3./r))/.00586;
 float g=uDop==1?sqrt(1.-1.5/r)/(1.-Om*Ly):1.;
 float edge=(1.-smoothstep(uDisk.y-3.,uDisk.y,r))*smoothstep(uDisk.x,uDisk.x+.25,r);
 vec3 c=bb(5200.*pow(max(fn,0.),.25)*g)*fn*pow(g,4.)*dens*edge*2.2*uDisk.z;
 return vec4(c,clamp(dens*edge*.9*min(1.,uDisk.z+.3),0.,.97));}
vec3 glow(vec3 a,vec3 b,float trav,float A){
 vec3 d=b-a;float L=length(d);vec3 u=d/max(L,1e-5);vec3 c=vec3(0);
 for(int k=0;k<16;k++){if(k>=uN)break;
  vec3 ca=uO[k].xyz-a;float t0=dot(ca,u);float s0=uO[k].w;
  float s=max(s0,(trav+max(t0,0.))*uPix*1.4);
  if(t0<-4.*s||t0>L+4.*s)continue;
  float pp=dot(ca,ca)-t0*t0;if(pp>16.*s*s)continue;
  float I=exp(-pp/(s*s))*.886*(tanh(1.2025*(L-t0)/s)-tanh(-1.2025*t0/s));
  c+=uOC[k]*I*(s0/s);}
 return c*(1.-A);}
vec3 raggio(vec2 fc){
 vec2 uv=(fc*2.-uRes)/min(uRes.x,uRes.y)-uOff;
 vec3 v=normalize(uBasis*vec3(uv*uTan,1.)),p=uCam;
 vec3 hv=cross(p,v);float h2=dot(hv,hv),Ly=-hv.y;
 vec3 col=vec3(0);float A=0.,trav=0.;bool hole=false,esc=false;
 float rEsc=max(length(uCam)*1.3,40.);
 for(int i=0;i<300;i++){
  float r=length(p);
  if(r<1.){hole=true;break;}
  if(r>rEsc&&dot(p,v)>0.){esc=true;break;}
  float dt=clamp(.035*r*r,.02,2.5)/length(v);if(r<1.6)dt=min(dt,.03);
  vec3 k1v=acc(p,h2),k1p=v,k2v=acc(p+.5*dt*k1p,h2),k2p=v+.5*dt*k1v,
       k3v=acc(p+.5*dt*k2p,h2),k3p=v+.5*dt*k2v,k4v=acc(p+dt*k3p,h2),k4p=v+dt*k3v;
  vec3 np=p+dt/6.*(k1p+2.*k2p+2.*k3p+k4p),nv=v+dt/6.*(k1v+2.*k2v+2.*k3v+k4v);
  if(uN>0)col+=glow(p,np,trav,A);
  if(uDisk.z>0.&&p.y*np.y<0.){vec4 e=disk(mix(p,np,p.y/(p.y-np.y)),Ly);col+=(1.-A)*e.rgb;A+=(1.-A)*e.a;if(A>.985)break;}
  trav+=length(np-p);p=np;v=nv;}
 if(!hole&&A<.985)col+=(1.-A)*sky(esc?normalize(v):normalize(p));
 return col;}
// L'anello dei fotoni è più sottile di un pixel: solo lì si tracciano quattro raggi invece di uno.
void main(){
 vec2 uv=(gl_FragCoord.xy*2.-uRes)/min(uRes.x,uRes.y)-uOff;
 vec3 v=normalize(uBasis*vec3(uv*uTan,1.)),hv=cross(uCam,v);
 float r0=length(uCam),h2=dot(hv,hv),b=sqrt(h2/max(1e-3,1.-uLens*h2/(r0*r0*r0))),px=uPix*r0*1.5;
 vec3 col;
 if(uLens>.5&&b>2.598-px&&b<2.70+px){col=vec3(0);
  for(int i=0;i<4;i++){vec2 o=vec2(i==0?.125:i==1?.375:i==2?-.125:-.375,i==0?-.375:i==1?.125:i==2?.375:-.125);vec3 c=raggio(gl_FragCoord.xy+o);col+=c/(1.+max(c.r,max(c.g,c.b)));}
  col*=.25;col/=max(.02,1.-max(col.r,max(col.g,col.b)));
 }else col=raggio(gl_FragCoord.xy);
 frag=vec4(col*exp2(uExp),1.);}`;

export class BucoNero {
  constructor(gl) {
    Object.assign(this, { gl, prog: programma(gl, VS_PIENO, FS, 'buco nero'), vao: gl.createVertexArray(), pos: new Float32Array(64), col: new Float32Array(48) });
  }
  // Disegna in luce lineare sul bersaglio corrente, largo w×h. camera: pos, r, u, f (destra, alto, avanti).
  // tan: tangente di metà campo sul lato corto. disco: raggio interno, esterno, intensità (0 = assente).
  // oggetti: fino a 16 sfere luminose { p, s: raggio, c: colore }. esposizione in stop.
  disegna(w, h, camera, { tan = 0.577, tempo = 0, disco = [3, 10, 1], scarto = [0, 0], lente = 1, doppler = 1, griglia = 0, esposizione = 0, oggetti = [] } = {}) {
    const { gl, pos, col } = this, n = Math.min(16, oggetti.length);
    pos.fill(0); col.fill(0);
    for (let i = 0; i < n; i++) { const o = oggetti[i]; pos.set([o.p[0], o.p[1], o.p[2], o.s], i * 4); col.set(o.c, i * 3); }
    gl.bindVertexArray(this.vao);
    this.prog.usa({ uRes: [w, h], uCam: camera.pos, uBasis: [...camera.r, ...camera.u, ...camera.f], uTan: tan, uTime: tempo, uPix: 2 * tan / Math.min(w, h), uDisk: disco, uOff: scarto, uLens: lente, uExp: esposizione, uDop: doppler, uSky: griglia, uN: n, uO: pos, uOC: col });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
