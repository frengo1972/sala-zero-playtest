// Città: ogni edificio è una scatola orientata, presa dalle sagome e dalle altezze vere di OpenStreetMap.
// L'onda d'urto la raggiunge al tempo giusto e la abbatte se la pressione supera la sua resistenza.
import { programma } from './motore/gl.js';
import { COMUNE, POLVERONE, MATERIALE } from './shader.js';
import { GLSL_MATERIALI } from './motore/materiali.js';

// Tre maglie, tutte senza vertici in memoria. SCATOLA: il palazzo lontano. PEZZI: facciate divise in lastre, solai e cumulo di macerie.
// CASA: casa di legno con tetto a due falde. Ogni pezzo ha la sua caduta: funzione del tempo, quindi si può scorrere avanti e indietro.
const TESTA_V = COMUNE + `
layout(location=0) in vec4 aA;layout(location=1) in vec4 aB;layout(location=2) in vec2 aC; // x, z, largo, fondo | angolo, base, cima, punta | suolo, altezza dell'edificio
uniform mat4 uVP;uniform float uResta;uniform vec4 uUrto;uniform vec4 uUrto2; // fronte, raggio case, raggio torri, raggio vetri | cratere, tempo, secondi in cui crolla tutto, arso
uniform float uCresce;out vec3 vP,vN;out vec3 vL;flat out vec4 vI;flat out vec2 vH;out float vB;out vec4 vPz;flat out vec2 vSe; // vPz: posto nella lastra, quanto è staccata, genere (0 facciata, 1 solaio, 2 macerie, 3 tetto di tegole, 4 muro di casa)
const vec3 S[5]=vec3[5](vec3(1.,0.,0.),vec3(-1.,0.,0.),vec3(0.,0.,1.),vec3(0.,0.,-1.),vec3(0.,1.,0.));
vec3 gira(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
`;
// Un palazzo cede così: l'urto strappa vetri e facciata dal lato dello scoppio, poi la base si schiaccia e tutto il resto scende quasi in caduta libera, piegandosi sottovento.
// Le quote sotto terra non si disegnano; al loro posto cresce un cumulo continuo di macerie. Uno su sei resta in piedi come scheletro, spezzato in alto.
const CADE = `
#define HT floor(aC.y) // altezza di tutto l'edificio; la parte decimale è il suo numero a caso, uguale per tutte le sue parti

struct Crollo{float dt,cade,T,d,Hm,resta,Hc;vec2 el;};
Crollo crollo(float h1,float h2,float r,vec2 e,float s,float co){Crollo C;float H=HT;C.el=vec2(e.x*co+e.y*s,-e.x*s+e.y*co);C.dt=(uUrto.x-r)/420.;float lim=mix(uUrto.y,uUrto.z,smoothstep(22.,85.,H))*(.82+.36*h1);C.cade=step(r,lim)*step(0.,C.dt);
 C.T=C.cade*max(C.dt-.15-h2*(.3+min(H,160.)*.011),0.);C.d=3.9*C.T*C.T;C.Hm=(1.6+min(H,120.)*.055)*(.75+.5*h1);C.resta=step(.83,h2)*C.cade*step(aB.y,8.);C.Hc=H*(.14+.4*fract(h2*41.));return C;}
vec3 piega(vec3 x,Crollo C,float h1,float h2){float H=max(HT,1.),y=max(x.y-aB.y,0.)/max(aB.z-aB.y,1.),pr=clamp(C.d/H,0.,1.);if(C.resta>.5)pr*=.12;float l=(.05+.30*h1*h1)*smoothstep(0.,.5,pr)*H;vec2 tr=vec2(-C.el.y,C.el.x)*(h2-.5)*.5;
 x.xz+=(C.el+tr)*l*y*y;x.y-=l*.35*y*y*.5;float on=C.dt>0.?sin(min(C.dt,6.)*4.)*exp(-C.dt*.6)*.012*(1.-C.cade):0.;x.xz+=C.el*on*x.y;if(C.resta<.5){x.y-=C.d;x.xz*=1.+.10*pr*(1.-y);}return x;}
void cumulo(int i,int n,Crollo C,float s,float co,float a,float b){int q=i/6,k=i%6;vec2 c=vec2(k==1||k==2||k==4?1.:0.,k==2||k==4||k==5?1.:0.),u=(vec2(q%n,q/n)+c)/float(n)-.5;float gi=clamp(C.d/max(HT*.8,1.),0.,1.)*(C.resta>.5?.55:1.);vec2 x=u*(aA.zw+vec2(2.)+C.Hm*2.6);vec2 w=vec2(x.x*co-x.y*s,x.x*s+x.y*co)+(C.el.x*vec2(co,s)+C.el.y*vec2(-s,co))*C.Hm*.7;vec2 W=aA.xy+w;
 #define ALT(W,u) ((C.Hm*(1.-pow(min(max(abs((u).x),abs((u).y))*2.,1.),2.2))*(.25+1.9*smoothstep(.3,.75,textureLod(uRum,vec3((W)*.021,.2),0.).r)*.8+.9*(textureLod(uRum,vec3((W)*.083,.6),0.).r-.3)))*gi-.35)
 float h=ALT(W,u)+gi*C.Hm*.5*(hash(floor(W*.35))-.4),hx=ALT(W+vec2(4.,0.),u),hz=ALT(W+vec2(0.,4.),u);vP=vec3(W.x,aC.x+h-dot(W,W)/(2.*RT),W.y);vN=normalize(vec3((h-hx)/4.+u.x*.4,1.,(h-hz)/4.+u.y*.4));vL=vec3(x.x,h,x.y);vB=h;vPz=vec4(c,0.,2.);vH=vec2(1.);gl_Position=uVP*vec4(vP,1.);}
`;
const V = TESTA_V + CADE + `uniform float uTondo;
void main(){gl_Position=vec4(2.,2.,2.,1.);float h1=fract(aC.y),h2=hash(vec2(h1*91.7,3.)),r=length(aA.xy);if(r<uUrto2.x*1.04)return;vec2 e=aA.xy/max(r,1.);float s=sin(aB.x),co=cos(aB.x),H=HT;Crollo C=crollo(h1,h2,r,e,s,co);vSe=vec2(h1,h2);vI=vec4(h1,h2,aB.z,0.);
 if(gl_VertexID>=30){if(C.T<=0.)return;cumulo(gl_VertexID-30,4,C,s,co,h1,h2);return;}
 int f=gl_VertexID/6,k=gl_VertexID%6;vec2 c=vec2(k==1||k==2||k==4?1.:0.,k==2||k==4||k==5?1.:0.);vec3 n=S[f],p;if(f<2)p=vec3(n.x*.5,c.y,(c.x-.5)*-n.x);else if(f<4)p=vec3((c.x-.5)*n.z,c.y,n.z*.5);else p=vec3(c.x-.5,1.,.5-c.y);
 float sp=mix(1.,aB.w,p.y),y=mix(aB.y,aB.z,p.y);vec3 x=piega(vec3(p.x*aA.z*sp,y,p.z*aA.w*sp),C,h1,h2);if(uTondo<.5)x.y=max(x.y,C.cade*min(C.T,1.)*C.Hm*(.3+.9*hash(aA.xy+p.xz*3.7)));
 vec2 q=vec2(x.x*co-x.z*s,x.x*s+x.z*co),Q=aA.xy+q;vP=vec3(Q.x,aC.x+x.y-dot(Q,Q)/(2.*RT),Q.y);vN=vec3(n.x*co-n.z*s,n.y,n.x*s+n.z*co);if(aB.w<.9&&f<4)vN=normalize(vN+vec3(0.,(1.-aB.w)*.5*min(aA.z,aA.w)/max(aB.z-aB.y,1.),0.));
 vL=vec3((f<2?p.z*aA.w:p.x*aA.z),y,p.z*aA.w);vI.w=uTondo<.5?smoothstep(H*.3,H,C.d)*C.cade:0.;vH=vec2(f==4?1.:0.,step(r,uUrto.w)*smoothstep(0.,.4,C.dt));vB=x.y;float cad=smoothstep(0.,.35,C.d/H);vPz=vec4(f==4?0.:C.cade*(.16+.3*max(0.,-dot(n.xz,C.el))+.3*cad),C.resta>.5?max(C.Hc,H-C.d):1e4,0.,0.);if(f==4&&C.resta>.5&&C.d>1.)return;gl_Position=uVP*vec4(vP,1.);}`;
const V_PEZZI = TESTA_V + CADE + `const int NX=3,NY=9,NS=12,NM=6,NF=54;
void main(){gl_Position=vec4(2.,2.,2.,1.);int Q=gl_VertexID/6,k=gl_VertexID%6;vec2 c=vec2(k==1||k==2||k==4?1.:0.,k==2||k==4||k==5?1.:0.);float h1=fract(aC.y),h2=hash(vec2(h1*91.7,3.)),r=length(aA.xy),H=HT;if(r<uUrto2.x*1.04)return;
 vec2 e=aA.xy/max(r,1.);float s=sin(aB.x),co=cos(aB.x);Crollo C=crollo(h1,h2,r,e,s,co);vI=vec4(h1,h2,aB.z,0.);vSe=vec2(h1,h2);float w0=aB.z-aB.y,cad=smoothstep(0.,.35,C.d/H),top=C.resta>.5?max(C.Hc,H-C.d):1e4,gen=0.;vec3 P,n,x;
 int A=4*NX*NY;
 if(Q<A){int f=Q/(NX*NY),i=(Q%(NX*NY))%NX,j=(Q%(NX*NY))/NX;n=S[f];vec2 u=(vec2(i,j)+c)/vec2(NX,NY);P=f<2?vec3(n.x*.5,u.y,(u.x-.5)*-n.x):vec3((u.x-.5)*n.z,u.y,n.z*.5);vL=vec3(f<2?P.z*aA.w:P.x*aA.z,mix(aB.y,aB.z,u.y),P.z*aA.w);
  vPz=vec4(C.cade*(.2+.42*max(0.,-dot(n.xz,C.el))+.16*hash(aA.xy+float(f))+.3*cad),top,0.,0.);if(uResta>.5&&H>0.&&C.dt>0.)vPz.xy=vec2(.14+.16*max(0.,-dot(n.xz,C.el)),H*(.6+.62*hash(aA.xy*.7))+5.);}
 else if(Q==A){n=vec3(0.,1.,0.);P=vec3(c.x-.5,1.,.5-c.y);vL=vec3(P.x*aA.z,H,P.z*aA.w);vPz=vec4(C.cade*(.1+.35*cad),top,0.,0.);if(C.resta>.5&&C.d>1.)return;if(uResta>.5&&H>0.&&C.dt>0.)vPz.x=.66;}
 else if(Q<A+1+NS){if(C.cade<.5&&!(uResta>.5&&H>0.&&C.dt>0.&&r<2600.))return;int j=Q-A-1;n=vec3(0.,1.,0.);gen=1.;float y=(float(j)+.5)/float(NS);if(uResta>.5){y=(float(j)+1.)*3.7/max(w0,1.);if(y*w0>H*(.6+.62*hash(aA.xy*.7))*.8||y>.97)return;}P=vec3((c.x-.5)*.98,y,(.5-c.y)*.98);vL=vec3(P.x*aA.z,0.,P.z*aA.w);vPz=vec4(c,0.,1.);if(mix(aB.y,aB.z,y)>top)return;}
 else if(Q<A+1+NS+NM*NM){if(C.T<=0.)return;cumulo((Q-A-1-NS)*6+k,NM,C,s,co,h1,h2);return;}
 else{ // schegge: pezzi di facciata e di solaio, piccoli e irregolari, strappati dal vento e poi dal crollo
  int i=Q-A-1-NS-NM*NM;if(C.cade<.5)return;float se=float(i)*.173,a=hash(aA.xy*.13+se),b=hash(aA.yx*.29+se*1.7),g=hash(aA.xy*.071+se*3.1),m=hash(aA.yx*.053+se*2.3);float y0=mix(aB.y,aB.z,pow(a,.7)),t0=i<NF/2?a*.5:sqrt(max(y0*.25,.0)/3.9)*(.5+b)+.3;float T=C.dt-t0;if(T<=0.)return;
  vec2 lato=b<.5?vec2(sign(b-.25)*.52,g-.5):vec2(g-.5,sign(b-.75)*.52);vec3 pc=vec3(lato.x*aA.z,y0,lato.y*aA.w);float v=(8.+30.*g)*(i<NF/2?1.:.45),tc=sqrt(max(pc.y-.3,0.)/4.4),Ta=min(T,tc);pc.xz+=C.el*v*(1.-exp(-Ta*.9))/.9+(vec2(m,a)-.5)*7.*Ta;pc.y=max(pc.y-4.4*T*T,.25+.5*m);
  float dim=mix(.7,3.6,m*m)*(.7+min(H,90.)*.006);vec3 ax=normalize(vec3(a-.5,g-.5,b-.5)+1e-3),o=vec3((c-.5)*vec2(dim,dim*(.5+b)),0.);n=vec3(0.,0.,1.);float an=Ta*(2.+6.*g)+a*6.;o=gira(o,ax,an);n=gira(n,ax,an);if(T>tc){o=mix(o,vec3((c.x-.5)*dim,o.y*.3,(c.y-.5)*dim),.8);n=normalize(mix(n,vec3(0.,1.,0.),.7));}
  x=pc+o;vec2 q=vec2(x.x*co-x.z*s,x.x*s+x.z*co),W=aA.xy+q;vP=vec3(W.x,aC.x+x.y-dot(W,W)/(2.*RT),W.y);vN=vec3(n.x*co-n.z*s,n.y,n.x*s+n.z*co);vL=vec3((c-.5)*dim,a*40.);vB=x.y;vPz=vec4(c,0.,6.);vSe=vec2(a,b);vH=vec2(1.);gl_Position=uVP*vec4(vP,1.);return;}
 float sp=mix(1.,aB.w,P.y);x=piega(vec3(P.x*aA.z*sp,mix(aB.y,aB.z,P.y),P.z*aA.w*sp),C,h1,h2);
 // la facciata si gonfia e si accartoccia mentre scende
 if(C.d>0.&&C.resta<.5){float gf=cad*min(aA.z,aA.w)*.10;vec3 rr=textureLod(uRum,vec3(aA.xy*.013+P.xz*.7,P.y*HT*.02),0.).rgb-.5;x+=rr*gf*2.;}
 vec2 q=vec2(x.x*co-x.z*s,x.x*s+x.z*co),W=aA.xy+q;vP=vec3(W.x,aC.x+x.y-dot(W,W)/(2.*RT),W.y);vN=vec3(n.x*co-n.z*s,n.y,n.x*s+n.z*co);vH=vec2(n.y>.5?1.:0.,step(r,uUrto.w)*smoothstep(0.,.4,C.dt));vB=x.y;gl_Position=uVP*vec4(vP,1.);}`;
// Case di legno di un centro giapponese del 1945: muri di assi o intonaco, tetto a due falde con le tegole
const V_CASA = TESTA_V + `uniform vec3 uVicino;void main(){int f=gl_VertexID/6,k=gl_VertexID%6;vec2 c=vec2(k==1||k==2||k==4?1.:0.,k==2||k==4||k==5?1.:0.);gl_Position=vec4(2.,2.,2.,1.);if(distance(aA.xy,uVicino.xy)<uVicino.z)return;float h1=hash(floor(aA.xy*.5)),h2=hash(aA.yx*.37+3.),r=length(aA.xy);vec2 e=aA.xy/max(r,1.);
 float dt=(uUrto.x-r)/420.,cade=step(r,uUrto.y*(.86+.3*h1))*step(0.,dt),g=cade*clamp((dt-h2*.35)/(.55+.5*h1),0.,1.);g=g*g*(3.-2.*g);float hm=aB.y,H=aB.z,gen=4.;vec3 p,n,d=vec3(aA.z,1.,aA.w)*vec3(uCresce,1.,uCresce);vec2 uv;
 if(f<4){n=S[f];p=f<2?vec3(n.x*.5,c.y*hm,(c.x-.5)*-n.x):vec3((c.x-.5)*n.z,c.y*hm,n.z*.5);uv=vec2(f<2?p.z*d.z:p.x*d.x,p.y);}
 else if(f<6){float l=f==4?1.:-1.;gen=3.;p=vec3((c.x-.5)*l*1.08,mix(hm-.25,H,c.y),l*(1.-c.y)*.58);n=normalize(vec3(0.,.5*aA.w,l*(H-hm)));uv=vec2(p.x*d.x,c.y*length(vec2(H-hm,.5*d.z)));}
 else{float l=f==6?1.:-1.;p=vec3(l*.495,mix(hm-.1,H,c.y),(c.x-.5)*-l*(1.-c.y)*.98);n=vec3(l,0.,0.);uv=vec2(p.z*d.z,p.y);}

 // dopo il crollo e l'incendio: ogni casa è un tappeto basso di tegole rotte, cenere e travi, a volte con un camino o un palo in piedi
 {float ar=uUrto2.w*step(0.,dt)*cade;bool base=f<4&&g>.97;if(base||f>3&&g>.97&&hash(aA.xy*.41+float(f)*.7)<ar*1.05){float s=sin(aB.x),co=cos(aB.x),su=hash(aA.yx*.77+float(f));vec3 x;vPz=vec4(c,g,2.);
  if(base||f<6){vec2 u=base?(vec2(f&1,f>>1)+c)*.5-.5*vec2(1.):(c-.5)*vec2(.55,.35)+vec2(h1-.5,h2-.5)*.5;u=base?u:u;vec2 q=u*(aA.zw+(base?5.:1.));vec2 W=aA.xy+vec2(q.x*co-q.y*s,q.x*s+q.y*co);
    #define HM(W) (.95*textureLod(uRum,vec3((W)*.055,.3),0.).r+1.1*hash(floor((W)*1.7))*.42-.25)
    float bo=base?1.-smoothstep(.36,.5,max(abs(u.x),abs(u.y))):1.-2.*max(abs(c.x-.5),abs(c.y-.5))*.99;float y=HM(W)*bo*(base?1.15:1.9)-.06;vec3 nn=normalize(vec3(hash(W*3.1)-.5,1.1,hash(W*2.3+1.)-.5));vP=vec3(W.x,aC.x+y-dot(W,W)/(2.*RT),W.y);vN=nn;vB=y;vL=vec3(q.x,y,q.y);vPz.z=0.;vPz.xy=base?abs(u)*2.:vec2(0.);}
  else{float lun=f==6?(su<.10?3.+4.*h2:0.):2.5+3.*h1;if(lun<=0.)return;vec2 o=(vec2(h1,h2)-.5)*aA.zw*.8;float an=su*6.28;vec3 dir=f==6?normalize(vec3(.12*(h1-.5),1.,.1*(h2-.5))):normalize(vec3(cos(an),.22*h2,sin(an))),sd=normalize(cross(dir,uCam-vec3(aA.x,aC.x,aA.y)));x=vec3(aA.x+o.x,aC.x+(f==6?0.:.35),aA.y+o.y)+dir*lun*c.y+sd*(c.x-.5)*(f==6?.5:.26);vP=x;vN=normalize(cross(sd,dir));if(dot(vN,uCam-x)<0.)vN=-vN;vB=x.y-aC.x;vL=vec3(c.x,c.y*lun,0.);vPz.w=f==6?1.:7.;vPz.xy=vec2(.5);}
  vI=vec4(h1,h2,H,1.);vH=vec2(1.);vSe=vec2(h1,ar);gl_Position=uVP*vec4(vP,1.);return;}}
 p.xz*=d.xz;float s=sin(aB.x),co=cos(aB.x),a=hash(aA.xy*.17+float(f)*1.9),b=hash(aA.yx*.23+float(f)*2.7);vec2 el=vec2(e.x*co+e.y*s,-e.x*s+e.y*co);
 // crolla in un attimo: i muri si piegano sottovento, le falde si aprono e cadono a pezzi, poi l'incendio consuma quasi tutto
 float arso=uUrto2.w*step(0.,dt)*cade;if(g>0.){vec3 ax=normalize(vec3(a-.5,0.,b-.5)+1e-3);if(f<4||f>5){float an=1.45*g*(a<.5?1.:-1.);vec3 k0=vec3(-n.z,0.,n.x);vec3 piede=vec3(n.x*d.x*.5,0.,n.z*d.z*.5),q=p-piede;q=gira(q,k0,an*(dot(n.xz,el)>0.?1.:-1.));p=piede*(1.+.3*g*a)+q;n=gira(n,k0,an);p.y=max(p.y,.1+.25*b);}
  else{float l=f==4?1.:-1.;vec3 cc=vec3(0.,(hm+H)*.5,l*.29*d.z),q=p-cc;float an=g*(b-.5)*.9+l*g*.42;q=gira(q,normalize(vec3(1.,0.,(a-.5)*.5)),an);q=gira(q,vec3(0.,1.,0.),g*(a-.5)*1.1);cc.y=mix(cc.y,.55+.7*b,g);cc.xz+=el*g*(2.+5.*a);p=cc+q*(1.-.25*g*a);n=gira(n,vec3(1.,0.,0.),an);p.y=max(p.y,.15);}
  p.xz+=el*g*1.5;p.y*=mix(1.,.45,arso);if(arso>.05&&hash(aA.xy*.41+float(f)*.7)<arso*.72)return;}
 else if(dt>0.)p.xz+=el*sin(min(dt,5.)*6.)*exp(-dt)*.05*p.y;
 vec2 q=vec2(p.x*co-p.z*s,p.x*s+p.z*co),W=aA.xy+q;vP=vec3(W.x,aC.x+p.y-dot(W,W)/(2.*RT),W.y);vN=vec3(n.x*co-n.z*s,n.y,n.x*s+n.z*co);vL=vec3(uv,p.z);vI=vec4(h1,h2,H,0.);vH=vec2(0.,g);vB=p.y;vPz=vec4(c,g,gen);vSe=vec2(a,arso);gl_Position=uVP*vec4(vP,1.);}`;
const F = COMUNE + POLVERONE + MATERIALE + GLSL_MATERIALI + `in vec3 vP,vN,vL;flat in vec4 vI;flat in vec2 vH,vSe;in float vB;in vec4 vPz;uniform float uFotoSi,uResta;layout(location=0) out vec4 o;uniform sampler2D uOmbra;uniform vec3 uOmbraC;uniform float uAccese;
vec4 rompi(vec3 c,vec3 N,vec3 V,float D,float ruv,bool macerie){vec2 q=sulSuolo(vP),uo=(q-uOmbraC.xy)/uOmbraC.z+.5;vec2 om=uo.x>0.&&uo.y>0.&&uo.x<1.&&uo.y<1.?textureLod(uOmbra,uo,0.).rg:vec2(1.);vec3 sl=soleA(vP),ci=cieloA(dot(su(vP),uSole));float la=max(dot(N,uSole),0.);vec3 cs=c*sl*la*om.g,cl=c*lume(vP,N,.05),l=cs+cl+c*ci*diffuso(N)*(.4+.6*om.g)*(macerie?.8:.9)+c*sl*max(uSole.y,0.)*.05;float lt=max(lumi(l),1e-5);vec3 r=polverone(l,vP,q,vB,D,sl,ci);oM=materia(N,0.,ruv,lumi(cs)/lt*(1.-gK),lumi(cl)/lt*(1.-gK),hash(gl_FragCoord.xy+3.));return vec4(r,codD(D));}
void main(){vec3 V=uCam-vP;float D=length(V);V/=D;float gen=vPz.w,sta=vPz.z;
 if(vB<-.6&&gen<1.5)discard;
 if(gen>1.5&&gen<2.5&&vI.w>.5&&vI.z<16.&&max(vPz.x,vPz.y)>.38+1.1*textureLod(uRum,vP*.09+.2,0.).r)discard;
 if(gen>6.5){vec3 N=normalize(vN);o=rompi(vec3(.028,.025,.023)*(.6+1.2*textureLod(uRum,vL*.3,0.).r),N,V,D,.95,false);return;}
 if(gen>.5&&gen<1.5&&uResta>.5&&textureLod(uRum,vec3(vL.xz*.045+vSe*5.,vP.y*.09),0.).r<.47)discard;
 if(gen>5.5){vec2 m=min(vPz.xy,1.-vPz.xy);float n=textureLod(uRum,vec3(vPz.xy*.5+vSe*7.,vSe.x*3.),0.).r;if(min(m.x,m.y)<(n-.3)*.6)discard;gen=1.2;}
 else if(gen<.5){
  // squarci: seguono piani e pilastri, con i bordi frastagliati; dentro si vedono i solai
  if(vL.y>vPz.y-9.){float j=textureLod(uRum,vec3(floor(vL.x/3.2)*.13,vSe.x*9.,.5),0.).r*.9+hash(vec2(floor(vL.x/3.2),vSe.y))*.35;if(vL.y>vPz.y-j*12.)discard;}
  if(vPz.x>.01&&vH.x<.5){vec2 m=vec2(3.2,3.6),ce=floor(vL.xy/m),f=fract(vL.xy/m);float gr=textureLod(uRum,vec3(ce*.045,vSe.x*5.+vSe.y),0.).r,fi=textureLod(uRum,vec3(vL.xy*.07,vSe.y*7.),0.).r,k=gr*.62+hash(ce+vSe*71.)*.2+fi*.3;float tel=step(.10,min(f.x,1.-f.x))*step(.09,min(f.y,1.-f.y));if(k<vPz.x*.78+.16&&(tel>.5||k<vPz.x*.62))discard;}
  else if(vPz.x>.01){float fi=textureLod(uRum,vec3(vL.xz*.05,vSe.y*7.),0.).r;if(fi<vPz.x*.9+.05)discard;}}
 if(gen>.5){vec3 N=normalize(vN),ln;if(dot(N,V)<0.)N=-N;vec3 c;float rf=.9;ln=N;
  if(gen<1.5){c=vec3(.25,.24,.22);if(uFotoSi>.5)c*=fotoTri(vL,ln,2.4,4.,.6,rf);float ar=textureLod(uRum,vL*.4,0.).r;c*=.6+.6*ar;}
  else if(gen<2.5){float gs=textureLod(uRum,vP*.017,0.).r,gf=textureLod(uRum,vP*.19+.1,0.).r,gg=textureLod(uRum,vP*.071+.7,0.).r;c=mix(vec3(.135,.13,.125),vec3(.20,.185,.165),smoothstep(.4,.65,gs));if(uFotoSi>.5){vec3 l2=N;float r2;c*=mix(vec3(1.),fotoTri(vP,ln,7.,5.,1.5,rf),exp(-D/1600.)*.85+.15)*mix(vec3(1.),fotoTri(vP.zyx,l2,31.,6.,1.6,r2),.8);ln=normalize(ln+l2+(vec3(gf,gg,hash(floor(vP.xz*.5)))-.45)*1.1*exp(-D/2500.));}c*=(.35+1.2*smoothstep(.3,.7,gg*.55+gf*.45));c=mix(c,vec3(.13,.07,.05),.35*step(.66,textureLod(uRum,vP*.03+.5,0.).g));if(vI.z<16.&&vI.w>.5){c=mix(c,vec3(dot(c,vec3(.33))),.75)*.72;float m1=textureLod(uRum,vP*.14,0.).r,m2=textureLod(uRum,vP*.5+.3,0.).r;c*=mix(vec3(1.),mix(vec3(.34,.32,.31),vec3(.72,.70,.67),smoothstep(.38,.62,m1*.6+m2*.4)),vSe.y);}}
  else{float ar=vSe.y,el=vI.x;if(gen<3.5){c=mix(vec3(.055,.058,.064),vec3(.125,.12,.118),vI.y*vI.y);if(vI.x>.9)c=vec3(.15,.12,.085);if(uFotoSi>.5){vec2 u=vL.xy/2.1;c*=mix(vec3(1.),foto(u,7.),.85*exp(-D/1500.));vec3 r=rilievo(u,7.);rf=r.z;vec3 t=normalize(cross(vec3(0.,1.,0.),N)+1e-4);N=normalize(N+(t*r.x+vec3(0.,1.,0.)*r.y)*.9*exp(-D/500.));}else c*=.8+.4*step(.5,fract(vL.y*3.));}
   else{bool leg=el>.38;c=leg?mix(vec3(.085,.062,.045),vec3(.15,.125,.10),vI.y):vec3(.26,.245,.215);if(uFotoSi>.5)c*=mix(vec3(1.),foto(vL.xy/vec2(2.2),leg?8.:4.),.9);vec2 q=vL.xy/vec2(1.9,2.6),f=abs(fract(q)-.5);float w=max(fwidth(q.x),fwidth(q.y));float ap=step(f.x,.33)*step(abs(fract(q.y)-.46),.27)*step(.35,hash(floor(q)+el*50.))*clamp(1.4-w*2.,0.,1.);c=mix(c,hash(floor(q)+el*9.)>.5?vec3(.02):vec3(.33,.31,.26),ap);}
   float n=textureLod(uRum,vP*.12,0.).r;c=mix(c,c*.7+vec3(.06,.05,.04)*n,sta*.6);c=mix(c,mix(vec3(.022,.02,.019),vec3(.19,.18,.17),smoothstep(.5,.72,n)),ar*.92);ln=N;o=rompi(c,N,V,D,.9,false);if(ar>.02&&ar<.97){float fu=smoothstep(.62,.8,textureLod(uRum,vP*.16+vec3(0.,-uTempo*.05,uTempo*.03),0.).r)*ar*(1.-ar)*4.;o.rgb+=calore(1250.)*fu*.5;}return;}
  o=rompi(c,ln,V,D,.9,true);return;}
 if(gen<.5&&vPz.x>.01&&!gl_FrontFacing){vec3 N=-normalize(vN);float rf;vec3 ln=N,c=vec3(.24,.23,.21);if(uFotoSi>.5)c*=fotoTri(vL,ln,2.4,4.,.5,rf);o=rompi(c,N,V,D,.9,false);return;}
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float a=vI.x,b=vI.y,H=vI.z,g=vI.w,rot=vH.y,spe=0.;vec3 Nv=N;
 float vetro=smoothstep(70.,130.,H)*step(.42,b)+step(.93,b)*step(25.,H);vetro=min(vetro,1.);
 float tono=fract(a*13.7+b*5.1);vec3 muro=a<.2?vec3(.205,.125,.095):a<.42?vec3(.31,.265,.205):a<.66?vec3(.40,.37,.315):a<.84?vec3(.25,.245,.235):vec3(.14,.125,.11);muro=mix(muro,vec3(dot(muro,vec3(.3,.5,.2))),tono*.5);muro*=.66+.62*b;if(fract(a*7.9+b*3.3)<.16)muro=mix(vec3(.045,.043,.042),vec3(.11,.06,.04),b);{float sp=textureLod(uRum,vec3(vL.x*.018+a*7.,vL.y*.009,b*3.),0.).b;muro*=.82+.36*sp;}if(uFotoSi>.5&&vH.x<.5)muro*=mix(vec3(1.),foto(vL.xy/mix(3.,6.,b),4.),.8*exp(-D/1400.));muro=mix(muro,muro*.35,uResta*vH.y*(.5+.5*textureLod(uRum,vP*.04,0.).r));vec3 c;
 if(vH.x>.5){float n=textureLod(uRum,vec3(vP.xz*.021,.3),0.).r;c=mix(vec3(.13,.125,.12),vec3(.42,.41,.39),step(.55,a)*b)*(.6+.5*n);vec2 t=vL.xz/mix(5.,9.,b),ti=floor(t),tf=abs(fract(t)-.5),tw=fwidth(t);float th=hash(ti+a*31.),tk=clamp(1.4-max(tw.x,tw.y)*2.,0.,1.);c*=mix(1.,mix(.55,1.35,th)*(1.-.5*smoothstep(.40,.47,max(tf.x,tf.y))*step(.6,th)),tk);vetro=0.;}
 else{vec2 m=vec2(mix(2.6,3.6,b),mix(3.3,3.9,a)),q=vL.xy/m,w=fwidth(q)+1e-4,f=abs(fract(q)-.5);vec2 l=mix(vec2(.27,.31),vec2(.46,.42),vetro),k=clamp((l-f)/w+.5,0.,1.);k=mix(k,l*2.,clamp(w*1.6-.5,0.,1.));float fin=k.x*k.y*step(.6,q.y);
  // disegno grande della facciata: pilastri, fasce di piano o griglia. Si legge anche da lontano, quando le finestre non si distinguono più
  {float st=fract(a*31.7+b*17.3);vec2 g=vL.xy/vec2(mix(5.5,10.,b),mix(8.,15.,a)),gw=fwidth(g)+1e-4,gf=clamp((vec2(.31,.33)-abs(fract(g)-.5))/gw+.5,0.,1.);gf=mix(gf,vec2(.63),clamp(gw*1.6-.5,0.,1.));float fa=st<.42?gf.x:st<.62?gf.y:gf.x*gf.y*1.5,cima=smoothstep(H-4.,H-4.6,vB)*smoothstep(3.,5.,vB);
   fin*=mix(1.,.3+1.1*fa,1.-vetro)*cima;fin=min(fin,1.);muro*=mix(mix(1.22,.5,fa),1.,vetro*.6)*mix(1.25,1.,cima);}
  vec2 id=floor(q);float hh=hash(id+a*91.);hh=mix(hh,.5,clamp(max(w.x,w.y)*2.-.6,0.,1.));
  // ogni lastra è montata con una piccola inclinazione sua e non è mai piana del tutto
  {vec2 in_=(vec2(hh,fract(hh*57.3))-.5)*.03+(r3(vec3(q*.9,a*9.)).rg-.5)*.016;vec3 tg=normalize(vec3(-N.z,0.,N.x)+1e-5);Nv=normalize(N+(tg*in_.x+vec3(0.,in_.y,0.))*fin*clamp(1.5-max(w.x,w.y)*2.,0.,1.));}
  vec3 R=reflect(-V,Nv);R.y=abs(R.y)+.02;float Fr=.05+.95*pow(1.-max(dot(N,V),0.),5.);vec3 ve=mix(vec3(.012,.014,.016),vec3(.02,.03,.036),a);
  if(uResta>.5&&rot>.5&&fin>.5&&H>0.&&D<5000.&&hash(id+b*13.)>.12)discard;float rotto=max(rot*step(.25,hh+.2*b),uResta*rot);c=mix(muro,ve*(1.-rotto*.6),fin);float sp=fin*(1.-rotto)*(.35+Fr)*mix(.3,mix(.28,.85,step(.45,fract(a*5.3+b*11.))),vetro);
  vec3 ce=cielo(normalize(R));spe=sp;o.rgb=ce*sp+soleA(vP)*ggx(Nv,V,uSole,.09,vec3(.06))*fin*(1.-rotto)*.5;
  float acc=step(.52,hash(id*1.7+b*37.))*fin*uAccese*(1.-rot);acc=mix(acc,.48*l.x*l.y*4.*uAccese*(1.-rot),clamp(max(w.x,w.y)*1.6-.5,0.,1.));o.rgb+=mix(vec3(1.,.62,.28),vec3(.85,.9,1.),step(.72,hash(vec2(b,id.y))))*acc*.024*(.25+1.5*fract(a*7.7+b*3.1));}
 if(vH.x>.5)o.rgb=vec3(0.);
 // macerie
 float n1=textureLod(uRum,vP*.05,0.).r,n2=textureLod(uRum,vP*.21,0.).g;c=mix(c,vec3(.27,.245,.215)*(.45+n1*.7+n2*.4),smoothstep(.25,.8,g));o.rgb*=1.-smoothstep(0.,.3,g);if(g>.5)N=normalize(N+(vec3(n1,n2,textureLod(uRum,vP*.09+.4,0.).b)-.5)*1.6);
 vec2 q=sulSuolo(vP),uo=(q-uOmbraC.xy)/uOmbraC.z+.5;vec2 om=uo.x>0.&&uo.y>0.&&uo.x<1.&&uo.y<1.?textureLod(uOmbra,uo,0.).rg:vec2(1.);float ms=dot(su(vP),uSole),basso=mix(.4,1.,smoothstep(0.,45.,vB));
 vec3 sl=soleA(vP),ci=cieloA(ms);float som=mix(1.,smoothstep(-5.,30.,vB),.55*(1.-abs(uSole.y)));
 vec3 l=sl*max(dot(N,uSole),0.)*om.g*som+ci*basso*diffuso(N)*(.5+.5*om.g)+sl*max(uSole.y,0.)*.09*(1.-vH.x)+lume(vP,N,.05);
 {vec3 cs=c*sl*max(dot(N,uSole),0.)*om.g*som,cl=c*lume(vP,N,.05);o.rgb+=c*l;float lt=max(lumi(o.rgb),1e-5);vec4 m=vec4(vH.x>.5?0.:spe*(1.-smoothstep(0.,.3,g)),vH.x>.5?.95:.1,lumi(cs)/lt,lumi(cl)/lt);o=vec4(polverone(o.rgb,vP,q,vB,D,sl,ci),codD(D));m.xzw*=1.-gK;oM=materia(Nv,m.x,m.y,m.z,m.w,hash(gl_FragCoord.xy+3.));}}`;
const NULLA = 'void main(){}';

const CELLA = 1000, VPEZZI = (4 * 3 * 9 + 1 + 12 + 36 + 54) * 6, VTONDO = 30 + 16 * 6;
export class Citta {
  // quante: metri entro cui si disegna tutto; pezzi: quanti palazzi per cella si dividono in lastre quando crollano
  constructor(gl, quante, pezzi = 300) { this.gl = gl; this.quante = quante; this.pezzi = pezzi; this.p = programma(gl, V, F, 'città'); this.pp = programma(gl, V_PEZZI, F, 'palazzi a pezzi'); this.pc = programma(gl, V_CASA, F, 'case'); this.po = programma(gl, V, NULLA, 'ombre dei palazzi'); this.poc = programma(gl, V_CASA, NULLA, 'ombre delle case'); this.vao = gl.createVertexArray(); this.gruppi = []; this.mat = null; gl.bindVertexArray(this.vao); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); }
  libera() { for (const g of this.gruppi) this.gl.deleteBuffer(g.buf); this.gruppi = []; this.pronta = false; }
  async carica(url, ril) {
    const r = await fetch(url); if (!r.ok) throw new Error('edifici ' + r.status); const gz = await r.arrayBuffer(); let b = new Uint8Array(gz);
    if (b[0] === 31 && b[1] === 139) b = new Uint8Array(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const n = b.length / 10, C = i => b.subarray(i * n, (i + 1) * n), [x0, x1, z0, z1, w, d, a, q, h, s] = Array.from({ length: 10 }, (_, i) => C(i)), i16 = (l, u) => (l | u << 8) << 16 >> 17, L = [];
    for (let i = 0; i < n; i++) { const x = i16(x0[i], x1[i]) + (x0[i] & 1) / 2, z = i16(z0[i], z1[i]) + (z0[i] & 1) / 2, H = h[i] ** 2 * 0.0085; L.push([x, z, w[i] ** 2 * 0.004, d[i] ** 2 * 0.004, a[i] / 256 * Math.PI / 2, q[i] ** 2 * 0.0085 - (q[i] ? 0 : 6), H, s[i] / 255, ril.altezza(x, z), H]); }
    // le parti alte (arretramenti, guglie) cadono insieme al corpo su cui poggiano: stesso numero a caso, stessa altezza totale
    const G = new Map(), chiave = (x, z) => Math.floor(x / 60) + ',' + Math.floor(z / 60), corpi = L.map((e, i) => { const k = chiave(e[0], e[1]); if (!G.has(k)) G.set(k, []); G.get(k).push(i); const v = Math.sin(e[0] * 12.9898 + e[1] * 78.233) * 43758.5453; return { su: i, alto: e[6], caso: 0.01 + 0.97 * (v - Math.floor(v)) }; }), sotto = (e, x, z) => { const dx = x - e[0], dz = z - e[1], c = Math.cos(e[4]), s = Math.sin(e[4]); return Math.abs(dx * c + dz * s) < e[2] / 2 + 1 && Math.abs(-dx * s + dz * c) < e[3] / 2 + 1; };
    for (let i = 0; i < L.length; i++) { const e = L[i]; if (e[5] <= 0) continue; let m = -1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const j of G.get(chiave(e[0] + a * 60, e[1] + b * 60)) || []) if (L[j][5] < e[5] && (m < 0 || L[j][5] < L[m][5]) && sotto(L[j], e[0], e[1])) m = j; if (m >= 0) corpi[i].su = m; }
    const capo = i => { let n = 0; while (corpi[i].su !== i && n++ < 9) i = corpi[i].su; return i; }; for (let i = 0; i < L.length; i++) { const c = corpi[capo(i)]; c.alto = Math.max(c.alto, L[i][6]); } for (let i = 0; i < L.length; i++) { const c = corpi[capo(i)]; L[i][9] = Math.floor(c.alto) + c.caso; }
    this.libera(); this.metti('palazzi', L); // nel file le più alte vengono prima: a ogni distanza se ne disegna solo una parte
  }
  // Città del 1945: case di legno, edifici in cemento che restano in piedi bruciati, ponti. Formato in strumenti/citta1945.py
  async carica1945(url, ril) {
    const r = await fetch(url); if (!r.ok) throw new Error('edifici ' + r.status); const gz = await r.arrayBuffer(); let b = new Uint8Array(gz);
    if (b[0] === 31 && b[1] === 139) b = new Uint8Array(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const n = b.length / 10, C = k => b.subarray(k * n, (k + 1) * n), [x0, x1, z0, z1, w, d, a, q, h, t] = Array.from({ length: 10 }, (_, i) => C(i)), i16 = (l, u) => (l | u << 8) << 16 >> 16, case_ = [], fermi = [], muri = [];
    for (let i = 0; i < n; i++) { const x = i16(x0[i], x1[i]) / 4, z = i16(z0[i], z1[i]) / 4, e = [x, z, w[i] / 2, d[i] / 2, a[i] / 256 * Math.PI, q[i] / 8, h[i] / 4, 1, 0, h[i] / 4], T = t[i], p = T === 2; e[8] = p ? -(ril.base || 0) : ril.altezza(x, z); if (T === 1 || p) { e[5] -= p ? (q[i] ? 0 : 4) : 3; const v = fermi.find(f => f[9] > 0 && Math.hypot(f[0] - x, f[1] - z) < 32); e[9] = p ? -1 : Math.floor(e[6]) + (v ? v[9] % 1 : (Math.abs(Math.sin(x * 12.9 + z * 78.2)) * 437.58) % 0.54 + 0.44); fermi.push(e); } else if (T === 4) { e[5] = -3; muri.push(e); } else case_.push(e); }
    this.libera(); this.metti('case', case_); this.metti('fermi', fermi, { resta: true }); if (muri.length) this.metti('muri', muri);
  }
  // L: [x, z, largo, fondo, angolo, base, cima, punta, suolo, altezza]. Per le case base = altezza dei muri, cima = colmo. L'ordine dentro la cella decide chi sparisce per primo da lontano.
  metti(tipo, L, x = {}) {
    const celle = new Map(), f = new Float32Array(L.length * 10), g = { tipo, celle: [], dati: f, ...x }; let o = 0; for (const e of L) { const k = Math.floor(e[0] / CELLA) + ',' + Math.floor(e[1] / CELLA); if (!celle.has(k)) celle.set(k, []); celle.get(k).push(e); }
    for (const [k, M] of celle) { const [i, j] = k.split(',').map(Number), c = { x: (i + 0.5) * CELLA, z: (j + 0.5) * CELLA, da: o, n: M.length, h: M.map(e => e[6]), y: 0 }; c.alto = Math.max(...c.h); for (const e of M) { f.set(e, o++ * 10); c.y += e[8] / M.length; } g.celle.push(c); }
    const { gl } = this; g.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.buf); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); this.gruppi.push(g); this.pronta = true;
  }
  // case attorno a un punto: [x, z, largo, fondo, angolo, muri, colmo, -, suolo, -], dalla più vicina
  vicine(x, z, R) { const L = []; for (const g of this.gruppi) if (g.tipo === 'case') for (const c of g.celle) if (Math.abs(c.x - x) < CELLA / 2 + R && Math.abs(c.z - z) < CELLA / 2 + R) for (let i = c.da * 10, e = (c.da + c.n) * 10; i < e; i += 10) { const d = Math.hypot(g.dati[i] - x, g.dati[i + 1] - z); if (d < R) L.push({ d, r: g.dati.subarray(i, i + 10) }); } return L.sort((a, b) => a.d - b.d); }
  // tetto più alto nel raggio di pochi metri: serve a chi guarda dalla città
  tetto(x, z) { let m = 0; for (const { celle, dati: f } of this.gruppi) for (const c of celle) if (Math.abs(c.x - x) < CELLA * 0.6 && Math.abs(c.z - z) < CELLA * 0.6) for (let i = c.da * 10, e = (c.da + c.n) * 10; i < e; i += 10) if (Math.hypot(f[i] - x, f[i + 1] - z) < Math.max(f[i + 2], f[i + 3]) * 0.6 + 4) m = Math.max(m, f[i + 6]); return m; }
  // quanti edifici della cella servono alla distanza D
  quanti(g, c, D) { if (g.tipo === 'case') return Math.ceil(c.n * Math.min(1, this.quante * 0.33 / Math.max(D, 1))); const soglia = Math.max(0, (D - this.quante) / 1000) * 1.1; let a = 0, b = c.n; if (g.resta) return b; while (a < b) { const m = (a + b) >> 1; c.h[m] >= soglia ? a = m + 1 : b = m; } return a; }
  urti(g, u) { return g.resta ? { ...u, uUrto: [u.uUrto[0], 0, 0, 1e5], uResta: 1 } : { ...u, uResta: 0 }; }
  // mappa d'ombra vista dal Sole: solo le celle attorno al centro c, entro il raggio r
  ombre(vp, c, r, cam, urto) {
    const { gl } = this; gl.bindVertexArray(this.vao);
    for (const g of this.gruppi) { const p = g.tipo === 'case' ? this.poc : this.po; gl.bindBuffer(gl.ARRAY_BUFFER, g.buf); for (const q of g.celle) { if (Math.hypot(q.x - c[0], q.z - c[1]) > r * 1.5 + CELLA) continue; const a = this.quanti(g, q, Math.max(0, Math.hypot(q.x - cam.o[0], cam.o[1], q.z - cam.o[2]) - CELLA * 0.7)); if (!a) continue; this.punta(q); p.usa({ uVP: vp, uCresce: Math.min(1.5, Math.sqrt(q.n / a)), uTondo: 0, uRum: urto.uRum }, this.urti(g, urto)); gl.drawArraysInstanced(gl.TRIANGLES, 0, g.tipo === 'case' ? 48 : 30, a); } }
    gl.bindVertexArray(null);
  }
  punta(c, salta = 0) { const { gl } = this, o = (c.da + salta) * 40; gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 40, o); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 40, o + 16); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 40, o + 32); }
  disegna(base, U, cam, vp, urto, foto = 1) {
    if (!this.pronta) return; const { gl } = this, [X, Y, Z] = cam.o, comune = { ...(this.mat || {}), uFotoSi: this.mat && foto ? 1 : 0 }; gl.bindVertexArray(this.vao); gl.enable(gl.DEPTH_TEST); gl.cullFace(gl.BACK); this.disegnati = this.spezzati = 0;
    for (const g of this.gruppi) { const casa = g.tipo === 'case', u = this.urti(g, urto), P = casa ? this.pc : this.p; gl.bindBuffer(gl.ARRAY_BUFFER, g.buf); P.usa(base, U, comune, u, { uCresce: 1 }); let pz = false;
      for (const c of g.celle) {
        const y = 60 + c.y - (c.x * c.x + c.z * c.z) / 12.742e6, w = vp[3] * c.x + vp[7] * y + vp[11] * c.z + vp[15], R = CELLA * 0.75 + c.alto; if (w < -R) continue;
        const h = Math.abs(vp[0] * c.x + vp[4] * y + vp[8] * c.z + vp[12]), v = Math.abs(vp[1] * c.x + vp[5] * y + vp[9] * c.z + vp[13]); if (h > Math.max(w, 0) + R * 2.6 || v > Math.max(w, 0) + R * 2.6) continue;
        const D = Math.max(0, Math.hypot(c.x - X, Y, c.z - Z) - CELLA * 0.7), a = this.quanti(g, c, D); if (!a) continue;
        // dove il fronte è passato, i palazzi più alti delle celle vicine si dividono in lastre
        const rc = Math.hypot(c.x, c.z), colpita = !casa && !g.resta && urto.uUrto[0] > rc - CELLA * 0.75 && rc - CELLA * 0.75 < urto.uUrto[1] * 1.2, n1 = g.resta && urto.uUrto[0] > rc && D < 4200 ? a : colpita && D < 3600 ? Math.min(a, Math.round(this.pezzi * Math.min(1, 1300 / Math.max(D, 1)))) : 0;
        if (n1) { this.pp.usa(base, U, comune, u); this.punta(c); gl.disable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLES, 0, VPEZZI, n1); this.spezzati += n1; pz = true; }
        if (a > n1) { if (casa) P.usa(pz ? (pz = false, { ...base, ...U, ...comune, ...u }) : {}, { uCresce: Math.min(1.5, Math.sqrt(c.n / a)) }); else if (pz) { P.usa(base, U, comune, u); pz = false; } this.punta(c, n1); casa ? gl.disable(gl.CULL_FACE) : gl.enable(gl.CULL_FACE); const tondo = colpita && D < 5200; if (!casa) P.usa({}, { uTondo: tondo ? 1 : 0 }); if (tondo) gl.disable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLES, 0, casa ? 48 : tondo ? VTONDO : 30, a - n1); }
        this.disegnati += a;
      } }
    gl.disable(gl.CULL_FACE); gl.bindVertexArray(null);
  }
}
