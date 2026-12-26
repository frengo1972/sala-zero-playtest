// Tutti gli shader. I colori sono tinte già pronte per lo schermo: lo stile è disegnato, non fotografico.
export const COMUNE = `
uniform vec3 uOcchio; uniform vec2 uCurva; uniform float uOra;
uniform vec3 uAlto, uMedio, uBasso, uSole, uDirSole, uLuce, uOmbra, uNubeO, uNubeL, uNubeS, uSpentoO, uSpentoL, uOnda; uniform float uStelle, uAurora, uNotte;
uniform sampler2D tR;
vec3 piega(vec3 w){ float d=max(0.,uOcchio.z-w.z); w.x+=uCurva.x*d*d; w.y+=uCurva.y*d*d; return w; }
vec3 cieloBase(vec3 d){ float h=max(d.y,0.); vec3 c=mix(uBasso,uMedio,smoothstep(0.,.20,h)); c=mix(c,uAlto,smoothstep(.10,.62,h)); float s=max(dot(d,uDirSole),0.); c+=uSole*(pow(s,5.)*.10+pow(s,48.)*.16); return min(c,vec3(1.)); }
`;
export const ONDE = `
#define NO 6
uniform vec4 uOnde[NO];
float vivoIn(vec3 p,float n){ float v=0.; for(int i=0;i<NO;i++){ vec4 o=uOnde[i]; if(o.w<=0.) continue; v=max(v,smoothstep(o.w,o.w-7.,distance(p,o.xyz)+n)); } return v; }
vec2 vivoFronte(vec3 p,float n){ vec2 v=vec2(0.); for(int i=0;i<NO;i++){ vec4 o=uOnde[i]; float d=distance(p,o.xyz)+n-o.w, a=d/1.5; v=max(v,vec2(smoothstep(0.,-7.,d),exp(-a*a)*clamp(1.-o.w/90.,0.,1.))*step(.001,o.w)); } return v; }
`;
export const PEZZI_V = COMUNE + ONDE + `
attribute vec3 iPos,iScala,iGiro,iCol,iCol2; attribute vec4 iDati;
varying vec3 vW,vN,vL,vLn,vC,vC2; varying vec4 vD; varying float vDist;
mat3 giro(vec3 r){ vec3 c=cos(r),s=sin(r); mat3 X=mat3(1.,0.,0., 0.,c.x,s.x, 0.,-s.x,c.x), Y=mat3(c.y,0.,-s.y, 0.,1.,0., s.y,0.,c.y), Z=mat3(c.z,s.z,0., -s.z,c.z,0., 0.,0.,1.); return Y*X*Z; }
void main(){
  float viva=1.; if(iDati.y>.5){ float v=vivoIn(iPos,iDati.z*9.-2.); viva=v<=0.?.0:mix(0.,1.,v)*(1.+.35*sin(v*3.14159)); viva=max(viva,.12); }
  vec3 S=iScala*viva, l=position*S; mat3 R=giro(iGiro); vec3 r=R*l;
  if(iDati.x>8.5&&iDati.x<9.5) r+=vec3(sin(uOra*1.7+iPos.x*.6+iPos.z*.3+l.y),0.,cos(uOra*1.3+iPos.z*.5))*.10*length(l)*.35;
  vec3 w=iPos+r; vW=w; vN=normalize(R*(normal/max(iScala,vec3(.001)))); vL=l; vLn=normal; vC=iCol; vC2=iCol2; vD=iDati;
  w=piega(w); vDist=distance(w,uOcchio); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
export const LUCI = `
vec3 nebbia(vec3 c,vec3 w,float d){ vec3 dir=normalize(w-uOcchio); dir.y=max(dir.y,-.02); vec3 k=cieloBase(normalize(dir)); float f=1.-exp(-pow(d/340.,1.8)); c=mix(c,mix(uNubeO,uBasso,.4),.62*exp(-max(w.y+1.,0.)/5.)); return mix(c,k,clamp(f,0.,1.)); }
vec3 tinta(vec3 c,vec3 n,vec3 v,float ao){ vec3 K=normalize(vec3(-.45,.75,.55)); float k=smoothstep(-.35,.75,dot(n,K)); vec3 l=mix(uOmbra,uLuce,k)*(.62+.50*k); l+=uMedio*.16*max(n.y,0.); vec3 r=c*l*ao; float ri=pow(1.-clamp(dot(n,-v),0.,1.),3.); r+=uSole*ri*(.10+.34*max(dot(v,uDirSole),0.))*mix(vec3(1.),c,.5); return r; }
`;
export const PEZZI_F = COMUNE + ONDE + LUCI + `
varying vec3 vW,vN,vL,vLn,vC,vC2; varying vec4 vD; varying float vDist;
float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float riga(float x,float w,float f){ float a=abs(fract(x)-.5); return 1.-smoothstep(w,w+f,.5-a); }
void main(){
  float m=floor(vD.x+.5); vec3 n=normalize(vN), v=normalize(vW-uOcchio); if(!gl_FrontFacing) n=-n; vec3 c=vC, em=vec3(0.); float ao=1., nz=texture2D(tR,(vW.xz+vW.yy)*.021).r;
  vec3 an=abs(vLn); float u=an.x>an.z?vL.z:vL.x, q=vL.y; float fw=fwidth(u)+fwidth(q); float det=1.-smoothstep(.10,.55,fw);
  float n0=texture2D(tR,vW.xz*.013+vW.y*.017).g; vec2 vf=vivoFronte(vW,(n0-.5)*12.); float vivo=vf.x;
  bool lato=abs(vLn.y)<.5;
  if(m==1.){ c*=.93+.14*nz; if(lato){
      vec2 g=vec2(u/3.1+vD.z*7.,vW.y/3.7), id=floor(g), f=fract(g)-.5; float a=h1(id+vD.z*91.); vec2 p=f*vec2(3.1,3.7);
      float arc=length(vec2(p.x,max(p.y-.45,0.))), dentro=step(arc,.55)*step(-.95,p.y); float cor=step(arc,.74)*step(-1.12,p.y);
      float pers=step(abs(abs(p.x)-.98),.36)*step(abs(p.y+.12),.86); vec3 pc=vC2*(.86+.18*step(.5,fract(p.y*3.6)));
      float ok=step(.16,a); vec3 cw=c; cw=mix(cw,mix(c,vec3(1.,.97,.9),.6),cor*ok); cw=mix(cw,pc,pers*ok); vec3 vetro=mix(uAlto*.55,uMedio*.8,.5+.5*p.y); cw=mix(cw,vetro,dentro*ok);
      float acc=step(mix(.72,.30,uNotte),h1(id*1.7+3.1+vD.z)); em+=vec3(1.,.74,.38)*dentro*ok*acc*vivo*mix(.30,1.15,uNotte)*(1.-.35*abs(p.x));
      float fas=step(.965,fract(vW.y/11.1)); cw=mix(cw,vec3(1.,.97,.9),fas*.6); c=mix(mix(c,mix(c,vC2,.12),.6),cw,det); em*=mix(.35,1.,det);
      ao*=mix(1.,.86,smoothstep(.5,0.,abs(p.y+1.05))*ok*det); } else c*=.96; }
  else if(m==2.){ float r=(abs(vLn.y)>.9?vL.z:vL.y*1.3+(an.x>.3?0.:vL.z*.0)); float z=fract(r*1.15), k=fract(u*1.1+floor(r*1.15)*.5); vec3 t=c*(.80+.28*z)*(.93+.14*smoothstep(.0,.5,abs(k-.5))); t*=.92+.16*h1(floor(vec2(r*1.15,u*1.1+floor(r*1.15)*.5))+vD.z); c=mix(c,t,det); }
  else if(m==3.){ c=mix(vC,vC2,step(.5,fract(vL.x*.42+.25))); c*=.92+.10*nz; em+=c*.10; }
  else if(m==4.){ float k=.5+.5*n.z; em+=vC*(.55+.55*k)*mix(.30,1.,vivo)*mix(.55,1.25,uNotte); em*=.82+.18*step(.12,abs(fract(atan(n.x,n.z)*1.6)-.5)); c*=.55; }
  else if(m==5.){ float r=floor(vW.y/1.1); vec2 g=vec2(u/2.1+mod(r,2.)*.5,vW.y/1.1); vec2 f=abs(fract(g)-.5); float j=smoothstep(.44,.49,max(f.x,f.y)); float a=h1(floor(g)+vD.z); c=mix(c,c*(.90+.18*a)*(1.-.18*j),det); c*=.93+.14*nz; }
  else if(m==6.){ vec3 s=abs(vL); vec2 g; vec3 A=vL/1.7; if(an.x>.5) g=A.zy; else if(an.y>.5) g=A.xz; else g=A.xy; vec2 f=fract(g+.5)-.5; float d=min(abs(f.x-f.y),abs(f.x+f.y)); float e=.5-max(abs(f.x),abs(f.y)); if(d>.11&&e>.09) discard; c*=.85+.25*step(d,.11); }
  else if(m==7.){ float a=atan(vL.z,vL.x)*2.55, w=max(riga(a,.03,.03),riga(vL.y/2.1,.03,.03)); float fr=pow(1.-abs(dot(n,v)),2.); c=mix(mix(c,cieloBase(reflect(v,n)),.35+.5*fr),vec3(1.),w*.85); em+=c*.12*vivo; }
  else if(m==8.){ float fr=pow(1.-abs(dot(n,v)),2.2); float b=.5+.5*sin(vL.y*.9+dot(n,vec3(3.,1.,2.))*2.); c=mix(c*(.72+.4*b),cieloBase(reflect(v,n)),.30); c+=uSole*fr*.45; em+=mix(vC,uOnda,.4)*(.16+.30*fr)*vivo; }
  else if(m==9.){ c*=.80+.42*texture2D(tR,(vL.xz+vL.yy*vec2(1.,.7))*.16+vD.z).r; ao*=.80+.30*smoothstep(-1.,1.,vLn.y); em+=c*.08; }
  else if(m==10.){ vec3 r=reflect(v,n); float b=smoothstep(.1,.9,r.y*.5+.5+.25*sin(r.x*5.)); c=mix(vec3(.42,.36,.40),vec3(1.,.93,.78),b); float s=vD.w; c=mix(c,uOnda,.25*s); em+=uOnda*(.04+.38*s); em+=vec3(1.)*pow(max(dot(r,normalize(vec3(-.4,.7,.6))),0.),24.)*.6; }
  else c*=.95+.10*nz;
  vec3 col=tinta(c,n,v,ao);
  float lum=dot(col,vec3(.32,.56,.12)); vec3 sp=mix(uSpentoO,uSpentoL,clamp(lum*1.35-.12,0.,1.15)); float vv=m==10.?1.:vivo; col=mix(sp,col,vv)+em;
  col=mix(col,uOnda*1.12,vf.y*.62);
  gl_FragColor=vec4(nebbia(col,vW,vDist),1.);
}`;
export const CIELO_V = `varying vec3 vDir; void main(){ vDir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`;
export const CIELO_F = COMUNE + `varying vec3 vDir;
float h2(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453); }
void main(){ vec3 d=normalize(vDir); vec3 c=cieloBase(d); float s=dot(d,uDirSole);
  vec3 disco=mix(uSole,vec3(1.),.6); float R=mix(.9986,.9992,uNotte); c=mix(c,disco*1.28,smoothstep(R-.0004,R+.0001,s)); if(uNotte>.5&&s>R){ float cr=texture2D(tR,d.xy*9.).r; c*=.80+.35*cr; }
  float h=max(d.y,.015); vec2 q=d.xz/(h+.22); float n=texture2D(tR,q*.045+uOra*.0011).r*.6+texture2D(tR,q*.13-uOra*.0017).g*.4; float st=smoothstep(.52,.80,n)*smoothstep(.015,.16,d.y)*(1.-smoothstep(.5,.9,d.y)); c=mix(c,mix(uNubeL,uSole,.35*max(s,0.)),st*mix(.62,.22,uNotte));
  if(uStelle>.01&&d.y>0.){ vec2 a=vec2(atan(d.x,-d.z)*38.,asin(d.y)*38.), id=floor(a); vec2 f=fract(a)-.5; float r=h2(id); f-=(vec2(h2(id+3.),h2(id+9.))-.5)*.7; float b=step(.80,r)*smoothstep(.10,.0,length(f)); c+=vec3(.9,.95,1.)*b*uStelle*(.6+.6*sin(uOra*2.+r*90.))*smoothstep(.05,.3,d.y); }
  if(uAurora>.01&&d.y>.02){ float a=atan(d.x,-d.z); for(int i=0;i<3;i++){ float k=float(i); float o=.20+.11*k+.07*sin(a*2.3+uOra*.10+k*2.)+.05*texture2D(tR,vec2(a*.11+k*.3,uOra*.006)).r; float y=d.y-o; float t=smoothstep(-.012,.012,y)*exp(-max(y,0.)*mix(7.,5.,k*.5)); float r=.45+.75*texture2D(tR,vec2(a*1.4+k*.4,uOra*.012+k)).g; vec3 z=mix(vec3(.25,1.,.68),vec3(.72,.36,1.),clamp(y*4.+k*.22,0.,1.)); c+=z*t*r*.50*uAurora; } }
  gl_FragColor=vec4(c,1.); }`;
export const MARE_V = COMUNE + `varying vec3 vW; varying float vH,vDist; 
float alto(vec2 p){ float a=texture2D(tR,p*.0031+vec2(uOra*.0010,0.)).r, b=texture2D(tR,p*.0105-vec2(0.,uOra*.0016)).g, c=texture2D(tR,p*.031+uOra*.002).b; return a*9.+b*4.6+c*1.5-9.2; }
varying vec3 vN;
void main(){ vec3 w=vec3(position.x+floor(uOcchio.x/8.)*8.,0.,position.z+floor(uOcchio.z/8.)*8.); float h=alto(w.xz); float e=3.5; vN=normalize(vec3(h-alto(w.xz+vec2(e,0.)),e*.75,h-alto(w.xz+vec2(0.,e)))); w.y=h-1.; vH=h; vW=w; w=piega(w); vDist=distance(w,uOcchio); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
export const MARE_F = COMUNE + `varying vec3 vW,vN; varying float vH,vDist;
void main(){ vec3 n=normalize(vN+vec3(texture2D(tR,vW.xz*.045).rg-.5,0.).xzy*.9); vec3 v=normalize(vW-uOcchio); float k=smoothstep(-.1,.9,dot(n,normalize(vec3(-.4,.7,.35)))), b=smoothstep(-6.,4.,vH); vec3 c=mix(uNubeS,uNubeO,smoothstep(.0,.55,k*.6+b*.5)); c=mix(c,uNubeL,smoothstep(.45,.95,k*.55+b*.5)); c+=uSole*.32*pow(max(dot(v,uDirSole),0.),5.)*(.4+.6*b);
  vec3 d=v; d.y=max(d.y,.0); float f=1.-exp(-pow(vDist/330.,1.7)); gl_FragColor=vec4(mix(c,cieloBase(normalize(d)),f),1.); }`;
// ciuffi di nube sospesi
export const CIUFFI_V = COMUNE + `attribute vec4 iP; varying vec2 vU; varying float vS,vA; void main(){ vec3 w=piega(iP.xyz); vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vU=position.xy; vS=fract(iP.x*.137+iP.z*.071); w+=r*position.x*iP.w+u*position.y*iP.w*.5; float d=distance(w,uOcchio); vA=smoothstep(14.,55.,d)*(1.-smoothstep(230.,420.,d)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
export const CIUFFI_F = COMUNE + `varying vec2 vU; varying float vS,vA; void main(){ float n=texture2D(tR,vU*.16+vS*7.+uOra*.002).r*.65+texture2D(tR,vU*.42+vS*3.).g*.35; float r=length(vU*vec2(1.,1.25)); float a=smoothstep(.30,.62,n+.42-r*.72)*smoothstep(1.,.6,r); vec3 c=mix(uNubeO,uNubeL,smoothstep(-.5,.6,vU.y+n-.5)); gl_FragColor=vec4(c,a*vA*.72); }`;
// personaggio e oggetti singoli
export const PERSONA_V = COMUNE + `varying vec3 vN,vW; varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vP=position; vW=w.xyz; w.xyz=piega(w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`;
export const PERSONA_F = COMUNE + `uniform vec3 c; uniform float luce,alfa; varying vec3 vN,vW,vP; void main(){ vec3 n=normalize(vN), v=normalize(vW-uOcchio); float k=dot(n,normalize(vec3(-.45,.75,.6))); float t=smoothstep(-.12,.10,k)*.55+smoothstep(.45,.62,k)*.45; vec3 o=c*mix(mix(uOmbra,vec3(1.),.42)*.74,mix(uLuce,vec3(1.),.5)*1.08,t); float r=pow(1.-clamp(dot(n,-v),0.,1.),2.4); o+=mix(uSole,vec3(1.),.4)*r*.62; o+=c*luce; gl_FragColor=vec4(o,alfa); }`;
export const CONTORNO_V = COMUNE + `void main(){ vec4 w=modelMatrix*vec4(position,1.); w.xyz=piega(w.xyz); vec3 n=normalize(mat3(modelMatrix)*normal); float d=distance(w.xyz,uOcchio); w.xyz+=n*(.012+d*.0024); gl_Position=projectionMatrix*viewMatrix*w; }`;
export const CONTORNO_F = `uniform vec3 c; void main(){ gl_FragColor=vec4(c,1.); }`;
// nastri: sciarpa, scia, fune
export const NASTRO_V = COMUNE + `attribute vec4 col; varying vec4 vC; varying vec2 vU; varying float vVic; void main(){ vC=col; vU=uv; vVic=smoothstep(3.,7.5,uOcchio.z-position.z); gl_Position=projectionMatrix*viewMatrix*vec4(piega(position),1.); }`;
export const NASTRO_F = `uniform float modo; varying vec4 vC; varying vec2 vU; varying float vVic; void main(){ vec4 c=vC; float b=abs(vU.y-.5)*2.; if(modo<.5){ c.rgb*=.86+.22*(1.-b); c.a=1.; } else if(modo<1.5){ c.a*=pow(max(0.,1.-b),1.4)*vVic; } else { c.a*=smoothstep(1.,.35,b); c.rgb+=vec3(.5)*smoothstep(.45,.0,b); } gl_FragColor=c; }`;
// note da raccogliere, pulviscolo, scintille, anello di mira
export const NOTE_V = COMUNE + `attribute vec4 iP; varying vec3 vN; varying float vF; void main(){ float a=uOra*2.2+iP.z*.25; float c=cos(a*.5)*.5,s=sin(a*.5)*.5; mat3 R=mat3(cos(c),0.,-sin(c),0.,1.,0.,sin(c),0.,cos(c)); vec3 w=iP.xyz+R*position*iP.w+vec3(0.,sin(a)*.18,0.); vN=R*normal; float d=uOcchio.z-iP.z; vF=1.-smoothstep(150.,210.,d); w=piega(w); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
export const NOTE_F = COMUNE + `uniform vec3 c; varying vec3 vN; varying float vF; void main(){ float k=.5+.5*dot(normalize(vN),normalize(vec3(-.4,.7,.6))); if(vF<.02) discard; gl_FragColor=vec4(mix(c,mix(c,vec3(1.),.75),k*k)*1.12,vF); }`;
export const PUNTI_V = COMUNE + `attribute vec4 col; attribute float misura; uniform float uPx; varying vec4 vC; void main(){ vC=col; vec4 p=viewMatrix*vec4(piega(position),1.); gl_Position=projectionMatrix*p; gl_PointSize=min(90.,misura*uPx/max(.5,-p.z)); }`;
export const PUNTI_F = `varying vec4 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.25,r); if(a*vC.a<.01) discard; gl_FragColor=vec4(vC.rgb*(1.+.6*smoothstep(.5,0.,r)),vC.a*a); }`;
export const PULVISCOLO_V = COMUNE + `attribute vec4 iP; uniform float uPx; varying float vA; void main(){ vec3 b=vec3(46.,34.,90.); vec3 p=iP.xyz*b+vec3(sin(uOra*.7+iP.w*40.)*1.5,-uOra*(.8+iP.w),0.); p=mod(p-uOcchio+vec3(b.x*.5,b.y*.5,b.z),b)-vec3(b.x*.5,b.y*.5,b.z); vec4 q=viewMatrix*vec4(p+uOcchio,1.); gl_Position=projectionMatrix*q; vA=smoothstep(90.,50.,-q.z)*smoothstep(1.,6.,-q.z)*(.5+.5*sin(uOra*3.+iP.w*50.)); gl_PointSize=min(26.,(.10+.14*iP.w)*uPx/max(1.,-q.z)); }`;
export const PULVISCOLO_F = `uniform vec3 c; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.3,r)*vA; if(a<.02) discard; gl_FragColor=vec4(c*1.15,a*.85); }`;
export const MIRA_V = COMUNE + `uniform vec3 dove; uniform float raggio; varying vec2 vU; void main(){ vU=position.xy; vec3 w=piega(dove); vec4 p=viewMatrix*vec4(w,1.); p.xy+=position.xy*raggio; gl_Position=projectionMatrix*p; }`;
export const MIRA_F = COMUNE + `uniform vec4 c; varying vec2 vU; void main(){ float r=length(vU), a=atan(vU.y,vU.x); float s=smoothstep(.05,.02,abs(r-.86)); s*=step(.18,abs(fract(a/6.2832*4.+uOra*.25)-.5)*1.0+.05); s+=smoothstep(.03,.0,abs(r-.62))*.55; if(s<.02) discard; gl_FragColor=vec4(c.rgb,c.a*s); }`;
// dopo il disegno
export const Q_V = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
export const SFOCA_F = `varying vec2 v; uniform sampler2D t; uniform vec2 d; uniform float soglia; void main(){ vec3 c=vec3(0.); float w[5]; w[0]=.227; w[1]=.194; w[2]=.121; w[3]=.054; w[4]=.016; for(int i=-4;i<=4;i++){ vec3 q=min(texture2D(t,v+d*float(i)).rgb,vec3(4.)); if(soglia>0.){ float l=max(q.r,max(q.g,q.b)); q*=smoothstep(soglia,soglia+.45,l); } c+=q*w[abs(i)]; } gl_FragColor=vec4(c,1.); }`;
export const FINALE_F = `varying vec2 v; uniform sampler2D t,b1,b2,b3,tR; uniform float vel,uOra,quiete,lampo,rapp,sfondo; uniform vec2 fuga; uniform vec3 cLampo,cQuiete;
void main(){ vec2 p=v-fuga; float r=length(p*vec2(min(rapp,1.),min(1./rapp,1.))); float k=vel*smoothstep(.16,.62,r)*.085; vec3 c; float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  if(k>.002){ c=vec3(0.); for(int i=0;i<7;i++) c+=texture2D(t,v-p*k*((float(i)+j)/7.)).rgb; c/=7.; } else c=texture2D(t,v).rgb;
  c+=texture2D(b1,v).rgb*.20+texture2D(b2,v).rgb*.17+texture2D(b3,v).rgb*.15;
  c=mix(c,vec3(1.)-exp(-c*1.9),.32); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.14);
  c+=cLampo*lampo*(1.-.6*smoothstep(.0,.7,r));
  if(quiete>.001){ vec2 e=abs(v-.5)*2.; float b=max(e.x,e.y*.94); float a=atan(p.y,p.x); float n=texture2D(tR,vec2(a*.55,uOra*.05-r*.25)).r*.55+texture2D(tR,vec2(a*1.7+3.,uOra*.09-r*.6)).g*.45; float m=smoothstep(1.28-.62*quiete,1.42-.50*quiete,b+n*.62); float g=smoothstep(.1,.95,b+quiete*.7-.25)*quiete; c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.92,.96,1.05),g*.85); c=mix(c,cQuiete,m*.94); }
  c*=1.-.20*dot(v-.5,v-.5)*2.; if(sfondo>0.) c=mix(c,c*vec3(.62,.66,.80),sfondo*.45); gl_FragColor=vec4(c+(j-.5)*.008,1.); }`;
