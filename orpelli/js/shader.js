// Tutti gli shader. Colori lineari, luce in HDR.
const COMUNE = `precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow; precision highp samplerCube;
uniform vec3 uCam; uniform float uT, uLamp, uFuoco, uVivo; uniform mat4 uOmbraM; uniform vec3 uChiave;`;
const RUMORE = `
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ru(p);p=p*2.03+17.3;a*=.5;}return s;}
vec3 ruota(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}`;
const OMBRA = `uniform sampler2DShadow uOmbra;
float ombra(vec3 p,vec3 n){vec4 s=uOmbraM*vec4(p+n*.012,1.);vec3 c=s.xyz/s.w*.5+.5;if(s.w<=0.||c.x<.01||c.y<.01||c.x>.99||c.y>.99)return 1.;float a=h2(gl_FragCoord.xy)*6.28,r=0.;for(int i=0;i<5;i++){float t=a+float(i)*2.4;r+=texture(uOmbra,vec3(c.xy+vec2(cos(t),sin(t))*.0026*sqrt((float(i)+.5)/5.),c.z-.0007));}return r*.2;}`;
const VOL = `uniform sampler3D uVol; const vec3 VMIN=vec3(-1.05,.02,-1.05),VDIM=vec3(2.1,2.46,2.1);
vec3 vol(vec3 p){vec3 e=texture(uVol,(p-VMIN)/VDIM).rgb;return e*e*9.;}`;
const GGX = `float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=max(r*r,.0016),nh=max(dot(n,h),0.),d=nh*nh*(a*a-1.)+1.;return a*a/(3.1416*d*d)*.25/max(.08,pow(max(dot(l,h),0.),2.))*max(dot(n,l),0.);}`;

// ── oggetti a triangoli: colore e materiale per vertice; stanza oppure decorazioni
export const COSE_V = (d = '') => `${d}\n${COMUNE}${RUMORE}
in vec3 position,normal; in vec4 aCol,aMat;
#ifdef IST
in vec4 iPos,iRot,iCol,iInfo;
#endif
uniform mat4 viewMatrix,projectionMatrix; out vec3 vP,vN,vO; out vec4 vCol,vMat; flat out vec4 vTin,vInf;
void main(){vec3 p=position,n=normal;vO=p;vTin=vec4(1);vInf=vec4(0,0,-1,0);
#ifdef IST
 float e=max(0.,uT-iInfo.x),a=.42*exp(-1.5*e)*cos(7.5*e);if(iInfo.w<-.5)a=0.;p*=iPos.w;float c=cos(a),s=sin(a);p.yz=mat2(c,-s,s,c)*p.yz;n.yz=mat2(c,-s,s,c)*n.yz;
 p*=smoothstep(0.,.16,e+.02);p=ruota(iRot,p)+iPos.xyz;n=ruota(iRot,n);vTin=iCol;vInf=iInfo;
#endif
 vP=p;vN=n;vCol=aCol;vMat=aMat;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const COSE_F = (d = '') => `${d}\n${COMUNE}${RUMORE}${OMBRA}${GGX}
in vec3 vP,vN,vO; in vec4 vCol,vMat; flat in vec4 vTin,vInf; out vec4 o;
#ifdef STANZA
uniform vec3 uVP[18],uVC[18]; uniform vec4 uDisco; uniform vec3 uCornice; uniform float uLume;
const float Z0=-3.9,LX=3.9;
vec3 fuori(vec3 d,vec2 q){float s=.02+.05*exp(-max(d.y,0.)*5.);vec3 c=vec3(.10,.17,.42)*s*1.6;
 float az=d.x/-d.z,el=d.y/-d.z;float m=.045+.05*fb(vec2(az*3.,2.))+.02*ru(vec2(az*18.,4.));
 if(el<m){float n=fb(vec2(az*9.,el*22.));c=mix(vec3(.05,.075,.15),vec3(.012,.02,.045),smoothstep(.35,.62,n))*.5;
  for(int k=0;k<2;k++){vec2 g=vec2(az*(13.+float(k)*8.),el*30.)+float(k)*7.;vec2 i=floor(g),f=fract(g)-.5;float h=h2(i+3.);if(h>.6)c+=mix(vec3(1.,.5,.16),vec3(1.,.82,.5),h2(i))*smoothstep(.36,.2,length(f+(h-.8)))*1.1*h2(i+9.);}}
 for(int k=1;k<4;k++){float z=float(k);vec2 g=vec2(az*7.*z+sin(uT*.4+z)*.2,el*7.*z+uT*(.7+.12*z));vec2 i=floor(g),f=fract(g)-.5;vec2 r=vec2(h2(i),h2(i+31.))-.5;c+=vec3(.5,.6,.85)*.11*smoothstep(.11,.03,length(f-r*.7));}
 return c;}
vec3 fiamma(vec3 p){vec2 u=vec2(p.z*2.6,(p.y-.14)*2.2);float t=uT*1.5,n=fb(vec2(u.x*3.,u.y*2.4-t))+.5*fb(vec2(u.x*7.,u.y*5.-t*1.8));float f=n*1.05-u.y*1.05-u.x*u.x*1.5+.12;f=clamp(f,0.,1.);return vec3(1.,.36,.06)*pow(f,1.6)*13.+vec3(1.,.8,.35)*pow(f,4.)*20.;}
#else
uniform samplerCube uEnv; uniform sampler2D uVicini,uLuci; ${VOL}
#endif
void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 base=mix(vCol.rgb,vTin.rgb*vCol.rgb,vCol.a);float ro=vMat.x,me=vMat.y,gl=vMat.z,em=vMat.w;vec3 emi=vec3(0);float sp=.04;
#ifdef STANZA
 int ti=int(gl+.5);vec3 G=N;float dist=length(uCam-vP);
 if(ti==1){ // parquet a spina
  vec2 q=mat2(.7071,.7071,-.7071,.7071)*vP.xz/.09;vec2 c=floor(q);float k=mod(c.x-c.y,10.);vec2 u;vec2 id;bool or=k<5.;if(or){id=vec2(c.y,c.x-k);u=vec2(q.x-id.y,fract(q.y));}else{float k2=mod(c.y-c.x-1.,10.);id=vec2(c.x+71.,c.y-k2);u=vec2(q.y-id.y,fract(q.x));}
  float h=h2(id),v=fb(vec2(u.x*.55+h*40.,u.y*7.+h*9.)),w=ru(vec2(u.x*1.5+h*20.,u.y*42.));base=mix(vec3(.25,.115,.042),vec3(.44,.235,.10),h*.55+v*.55)*(.8+.3*w);float b=min(min(u.y,1.-u.y),min(u.x,5.-u.x));float fw=fwidth(q.x)*1.2;base*=mix(.35,1.,smoothstep(.0,.035+fw,b));N=normalize(N+vec3(h-.5,0,h2(id+5.)-.5)*.012);ro=.22+.2*v;sp=.05;}
 else if(ti==2){float n=fb(vP.xz*2.+vP.yy*2.);base*=.93+.14*n;N=normalize(N+(vec3(ru(vP.yz*90.),ru(vP.xz*90.),ru(vP.xy*90.))-.5)*.05);}
 else if(ti==3){vec2 q=vP.xz;vec2 a=abs(q)/vec2(1.75,1.3);float e=max(a.x,a.y),fw=fwidth(q.x)*2.+.002;vec3 r=vec3(.16,.02,.018),bl=vec3(.018,.026,.055),cr=vec3(.24,.17,.1),og=vec3(.15,.075,.028);
  float bo=smoothstep(.80,.80+fw,e);float ce=mix(.29,.15,step(.80,e));vec2 g=q/ce+vec2(.5)*step(.80,e),f=fract(g)-.5;float k=mod(floor(g.x)+floor(g.y),2.),R=length(f),t=atan(f.y,f.x),w=fw/ce;
  base=mix(r,bl,bo);float lo=R-(.36+.05*cos(8.*t));base=mix(base,mix(cr,og,k),smoothstep(w,-w,lo));base=mix(base,mix(bl,r,k),smoothstep(w,-w,R-(.27+.04*cos(8.*t+3.14))));base=mix(base,cr,smoothstep(w,-w,abs(R-.15)-.02));base=mix(base,mix(r,bl,k),smoothstep(w,-w,R-.075));
  vec2 h=abs(abs(f)-.5);base=mix(base,og,smoothstep(w,-w,h.x+h.y-.13));base=mix(base,cr,smoothstep(w,-w,h.x+h.y-.05));
  base=mix(base,cr,smoothstep(fw,0.,min(abs(e-.80),abs(e-.945))-.006));if(e>.955)base=bl;base*=.7+.5*h2(floor(vP.xz*300.));base*=.85+.3*fb(vP.xz*3.);ro=1.;sp=.01;}
 else if(ti==4){vec3 d=-V;o=vec4(fuori(d,vP.xy)+vec3(.004,.006,.012),dist);return;}
 else if(ti==5){o=vec4(fiamma(vP)*uFuoco,dist);return;}
 else if(ti==6){base*=.82+.36*ru(vP.xy*170.+vP.zz*170.);ro=1.;sp=.02;}
 else if(ti==7){vec2 g=abs(N.y)>.6?vP.xz:vP.yz+vP.yx;base*=.6+.75*fb(vec2(g.x*3.,g.y*34.));ro=.38;}
 else if(ti==8){vec3 q=vP;float s=(abs(N.x)>.5?q.z:q.x);base*=.75+.4*ru(vec2(s*60.,q.y*4.));}
 else if(ti==9){vec2 q=vO.xy;base*=.65+.6*fb(q*5.);}
 else if(ti==10){vec2 g=vP.zy/vec2(.24,.075);g.x+=mod(floor(g.y),2.)*.5;vec2 i=floor(g),f=fract(g);float b=smoothstep(0.,.05,min(f.x,1.-f.x))*smoothstep(0.,.13,min(f.y,1.-f.y));base=mix(vec3(.3,.27,.24),mix(vec3(.28,.085,.05),vec3(.42,.17,.10),h2(i))*(.75+.5*fb(vP.zy*30.)),b);}
 float ao=1.;vec3 da=vec3(3.9-abs(vP.x),vP.y,3.9-abs(vP.z));if(abs(G.y)<.7)ao*=1.-.38*exp(-da.y*5.);if(abs(G.x)<.7)ao*=1.-.32*exp(-da.x*4.);if(abs(G.z)<.7)ao*=1.-.32*exp(-da.z*4.);if(G.y>.7&&vP.y<.05)ao*=.42+.58*smoothstep(.15,1.05,length(vP.xz));
 vec3 L=normalize(uChiave-vP);float s=ombra(vP,G);float dl=max(dot(N,L),0.)*(G.y<-.5?0.:1.);
 vec3 luce=uLamp*(vec3(1.,.80,.58)*(1.0*dl*s+(.27+.12*N.y)*ao));
 vec3 P2=vec3(-2.95,1.62,2.75),l2=P2-vP;float r2=dot(l2,l2);luce+=uLume*vec3(1.,.58,.25)*1.5*max(dot(N,normalize(l2))*.7+.3,0.)/(r2+.12)*ao*smoothstep(-1.2,1.,abs(l2.y)*2.-length(l2.xz)*.35);
 vec3 l3=vec3(-3.35,.42,0.)-vP;float r3=dot(l3,l3);luce+=uFuoco*vec3(1.,.33,.07)*.85*max(dot(N,normalize(l3))*.8+.2,0.)/(r3+.25)*ao*smoothstep(-3.62,-3.2,vP.x);
 vec3 l4=vec3(0.,1.7,-3.8)-vP;luce+=vec3(.05,.09,.2)*.32*max(dot(N,normalize(l4)),0.)*max(l4.z*-1.,0.)/(dot(l4,l4)+.4);
 vec3 spc=vec3(0);float fr=sp+(1.-sp)*pow(1.-max(dot(N,V),0.),5.);
 vec3 som=vec3(0);for(int i=0;i<18;i++){vec3 l=uVP[i]-vP;float r=dot(l,l);l/=sqrt(r);vec3 f=normalize(vec3(uVP[i].x,.12,uVP[i].z));float vis=smoothstep(-.35,.7,dot(-l,f));som+=uVC[i]*vis*(max(dot(N,l),0.)*.85+.15)/(r+.05);}
 luce+=som*ao+(uVC[0]+uVC[4]+uVC[8]+uVC[12]+uVC[16])*.018*ao;
 if(uDisco.w>0.){vec3 d=normalize(vP-uDisco.xyz);float a=atan(d.z,d.x)+uT*.35,e=asin(d.y);vec2 g=vec2(a*14./6.2832*4.,e*9.);vec2 i=floor(g),f=fract(g)-.5;vec3 c=.5+.5*cos(6.28*(h2(i)+vec3(0,.33,.67)));luce+=c*c*uDisco.w*smoothstep(.3,.16,length(f*vec2(max(cos(e),.3),1.)))*step(.35,h2(i+4.))*2.2;}
 spc+=uLamp*vec3(1.,.8,.55)*ggx(N,V,L,ro)*s*fr*1.2;
 if(ti==1){vec3 R=reflect(-V,N);float t=R.y>0.?1.:0.;vec3 hit=vP+R*min((3.9-vP.x*sign(R.x))/abs(R.x+1e-4),(3.9-vP.z*sign(R.z))/abs(R.z+1e-4));vec3 rc=vec3(1.,.78,.5)*uLamp*.32+som*.25;if(hit.z<-3.8&&abs(hit.x)<1.15&&hit.y>.8&&hit.y<2.3)rc+=vec3(.03,.05,.12);rc+=uFuoco*vec3(1.,.4,.1)*2.*smoothstep(-3.5,-3.75,hit.x)*smoothstep(.75,.2,abs(hit.z))*smoothstep(1.,.35,hit.y);float at=smoothstep(.25,1.1,length(cross(vP-vec3(0,0,0),R))+vP.y);spc+=rc*fr*t*mix(.25,1.,at);}
 vec3 c=base*luce+spc;if(em>0.)c+=base*em*(vMat.y>.5?uLume:uLamp);if(em<0.)c+=vec3(1.,.55,.2)*-em*(.8+.2*sin(uT*9.+vP.x*30.)*sin(uT*5.3));
 o=vec4(c,dist);
#else
 float col=vInf.y;int fin=vInf.w>=0.?int(vInf.w+.5):0;vec3 T=vO;float ver=1.;
 if(vCol.a>.5&&vInf.w>=0.&&vMat.w>1.5){em=0.;gl=0.;
  if(fin==0){ro=.045;me=1.;}
  else if(fin==1){ro=.34;me=.75;base*=.9;}
  else if(fin==2){ro=.3;me=.9;gl=1.;}
  else if(fin==3){ro=.06;me=1.;vec3 q=normalize(vO-vec3(0,-1.,0)*vMat.z);float la=q.y,a=atan(q.z,q.x);float r1=smoothstep(.02,.0,abs(abs(la)-.34)-.035),z=abs(fract(a*12./6.2832)-.5)*.34-.085,r2=smoothstep(.03,0.,abs(la-z)-.02);float pt=smoothstep(.3,.2,length(vec2(fract(a*24./6.2832)-.5,(abs(la)-.47)*6.)));float m=max(max(r1,r2),pt);vec3 dc=dot(base,vec3(.33))>.45?vec3(.55,.03,.03):vec3(1.,.72,.3);base=mix(base,dc,m);ro=mix(ro,.45,m);gl=m*.9;}
  else{vec3 q=normalize(vO-vec3(0,-1.,0)*vMat.z);float la=asin(clamp(q.y,-1.,1.)),nl=13.,il=floor(la/3.1416*nl),lc=(il+.5)*3.1416/nl,nn=max(4.,floor(cos(lc)*26.)),a=atan(q.z,q.x)/6.2832+.5,ia=floor(a*nn),ac=((ia+.5)/nn-.5)*6.2832;vec3 t=vec3(cos(lc)*cos(ac),sin(lc),cos(lc)*sin(ac));vec3 j=h3(vec3(ia,il,3.))-.5;N=normalize(N-q+t+j*.14);vec2 f=vec2(fract(a*nn),fract(la/3.1416*nl));float b=min(min(f.x,1.-f.x),min(f.y,1.-f.y));ver=smoothstep(.02,.09,b);ro=.03;me=1.;base=mix(base,vec3(.9),.35);}
 }
 if(gl>0.&&fin!=4){float px=length(fwidth(vP))*1.3,ce=.0011;ce*=exp2(ceil(max(0.,log2(px/ce))));vec3 i=floor(vO/ce*(vInf.x>=0.?1.:1.)+.5);vec3 r=h3(i+7.)-.5;N=normalize(N+r*1.5*gl);ro=mix(ro,.2,gl);base*=.7+.6*h1(i);}
 float vetro=em<0.?1.:0.;float f0=mix(.04,1.,me);
 vec3 R=reflect(-V,N),rag=normalize(vec3(vP.x,.18,vP.z));float dentro=1.-smoothstep(-.15,.35,dot(R,rag)+ (h2(floor(R.xy*38.+R.zz*21.))-.5)*.35);float cop=vP.y<.3?1.:.55+.45*smoothstep(-.3,.6,dot(N,rag));if(vP.y>2.2){dentro=0.;cop=1.;}
 vec3 L=normalize(uChiave-vP);float s=ombra(vP,normalize(vN));vec3 K=uLamp*vec3(1.,.80,.58)*2.;
 vec3 irr=textureLod(uEnv,N,6.).rgb*cop,v=vol(vP+N*.035);
 vec3 dif=K*max(dot(N,L),0.)*s+irr+v*.9;vec3 lod=textureLod(uEnv,R,clamp(ro*7.,0.,6.)).rgb;
 vec3 chioma=vec3(.022,.05,.014)*(irr*1.2+K*.25)+vol(vP+R*.09)*vec3(.10,.17,.06);vec3 rif=mix(lod,chioma,dentro);
 vec3 F=mix(vec3(.04),base,me);float fre=pow(1.-max(dot(N,V),0.),5.);F+=(1.-F)*fre*(1.-ro*.8);
 vec3 spc=rif*F+K*ggx(N,V,L,max(ro,.05))*s*F*.8;
 if(me>.5&&ro<.2)spc+=mix(textureLod(uEnv,R,.0).rgb,chioma,dentro)*.045;
 int row=int(vInf.z+.5);if(vInf.z>=0.)for(int k=0;k<8;k++){vec4 q=texelFetch(uVicini,ivec2(k,row),0);if(q.w<0.)break;vec3 lc=texelFetch(uLuci,ivec2(int(q.w)&63,int(q.w)>>6),0).rgb;vec3 l=q.xyz-vP;float r=dot(l,l);l/=sqrt(r);float at=.0011/(r+.0006);dif+=lc*max(dot(N,l)*.85+.15,0.)*at*1.3;float a=max(ro,.055);spc+=lc*ggx(N,V,l,a)*F*at*1.1;}
 vec3 c=base*(1.-me)*dif+spc*ver;
 if(vetro>.5){vec3 q=refract(-V,N,.72);vec3 q2=refract(-V,normalize(N+.35*sin(vO.yyy*vec3(900.,0.,700.))),.72);c=mix(textureLod(uEnv,q2,0.).rgb*.7,chioma*1.5,smoothstep(.15,.6,abs(dot(N,V))))*cop+vol(vP-V*.05)*.5+spc*2.2;}
 if(em>0.&&em<1.5)c+=base*em*7.*uVivo;
 o=vec4(c,1.);
#endif
}`;

// ── rametti di aghi
export const AGHI_V = `${COMUNE}${RUMORE}
in vec3 position,normal; in vec2 uv; in vec4 iPos,iRot; in vec2 iInfo; uniform mat4 viewMatrix,projectionMatrix;
out vec3 vP,vN,vT; out vec2 vU; flat out vec2 vI; out float vL;
void main(){vec3 p=position*vec3(iPos.w*.14+.026,iPos.w*.14+.026,iPos.w*1.25);p.y+=.006*sin(position.z*3.);vL=position.z;vP=ruota(iRot,p)+iPos.xyz;vN=ruota(iRot,normal);vT=ruota(iRot,vec3(0,0,1));vU=vec2(uv.x*.5+(iInfo.y>.5?.5:0.),uv.y);vI=iInfo;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
export const AGHI_F = `${COMUNE}${RUMORE}${OMBRA}${VOL}${GGX}
in vec3 vP,vN,vT; in vec2 vU; flat in vec2 vI; in float vL; out vec4 o; uniform sampler2D uAghi,uAghiN; uniform samplerCube uEnv; uniform vec4 uTinta; uniform float uNeve;
void main(){vec4 t=texture(uAghi,vU);vec2 sz=vec2(textureSize(uAghi,0));vec2 dx=dFdx(vU*sz),dy=dFdy(vU*sz);float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));
 float a=t.a*(1.+lod*.28);a=(a-.42)/max(fwidth(a),.08)+.5;if(a<.06)discard;
 vec3 V=normalize(uCam-vP),Ng=normalize(vN);bool dietro=dot(Ng,V)<0.;vec3 S=normalize(cross(vT,Ng));vec3 q=texture(uAghiN,vU).xyz*2.-1.;vec3 N=normalize(-S*q.x+normalize(vT)*q.y+Ng*max(q.z,.25)*(dietro?-1.:1.));
 vec3 rag=normalize(vec3(vP.x,.25,vP.z)),Na=normalize(N+rag*.55);float ao=vI.x;
 vec3 base=t.rgb*mix(.72,1.35,fract(vI.y*7.3))*mix(vec3(1),vec3(1.12,1.04,.72),fract(vI.y*3.7)*.5);base=mix(base,uTinta.rgb*(.35+dot(t.rgb,vec3(5.))),uTinta.a);
 float ne=uNeve*smoothstep(.1,.75,N.y*.8+.35+(fb(vP.xz*38.+vP.yy*22.)-.5)*1.7-(1.-uNeve)*.8)*smoothstep(.12,.5,ao);base=mix(base,vec3(.82,.86,.92),ne);
 vec3 L=normalize(uChiave-vP);float s=ombra(vP,vec3(0));vec3 K=uLamp*vec3(1.,.80,.58)*2.7;
 float dl=max(dot(Na,L)*.8+.2,0.),tr=max(dot(-Na,L),0.)*.35;
 vec3 irr=textureLod(uEnv,Na,6.).rgb*(.12+.88*ao);vec3 v=vol(vP+N*.018);
 vec3 c=base*(K*(dl+tr*vec3(.9,1.2,.4))*s*mix(.55,1.,ao)+irr*(1.1+1.1*uLamp)+v*2.7*mix(vec3(1.),vec3(.95),ne));
 float fre=.03+.14*pow(1.-max(dot(N,V),0.),5.);c+=(K*ggx(N,V,L,.36)*s*.075+textureLod(uEnv,reflect(-V,N),4.).rgb*fre*ao*.45+v*(.012+fre*.12))*(1.-ne*.7);
 o=vec4(c,clamp(a,0.,1.));}`;
// La fotografia degli aghi: si disegna una volta sola all'avvio.
export const AGO_V = `precision highp float; in vec3 position,normal; in vec4 aCol; uniform mat4 uM; out vec3 vN; out vec4 vC; void main(){vN=normal;vC=aCol;gl_Position=uM*vec4(position,1.);}`;
export const AGO_F = `precision highp float; in vec3 vN; in vec4 vC; layout(location=0) out vec4 o; layout(location=1) out vec4 n; void main(){vec3 N=normalize(vN);if(N.z<0.)N=-N;o=vec4(vC.rgb,1.);n=vec4(N*.5+.5,1.);}`;

// ── festoni di lamine e piume
export const LAMINE_V = `${COMUNE}${RUMORE}
in vec3 position; in vec4 iPos; in vec3 iDir,iCol; in vec2 iInfo; uniform mat4 viewMatrix,projectionMatrix; out vec3 vP,vN,vC; out vec2 vU; flat out vec2 vI;
void main(){float s=position.y,pi=iInfo.y;vec3 d=normalize(iDir),a=normalize(cross(d,h3(vec3(iInfo.x*91.,3.,7.))-.5)),b=cross(d,a);float l=iPos.w,t=s*2.4+iInfo.x*20.;vec3 la=a*cos(t)+b*sin(t);float w=pi>.5?.0034*(1.-s*.75):.0012;w=max(w,distance(uCam,iPos.xyz)*.00042);
 vec3 p=iPos.xyz+d*l*s+la*position.x*w+vec3(0,-1,0)*l*s*s*(pi>.5?.25:.45);vP=p;vN=normalize(cross(d+vec3(0,-s*.8,0),la));vC=iCol;vU=vec2(position.x,s);vI=iInfo;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const LAMINE_F = `${COMUNE}${RUMORE}${OMBRA}${VOL}${GGX}
in vec3 vP,vN,vC; in vec2 vU; flat in vec2 vI; out vec4 o; uniform samplerCube uEnv;
void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 L=normalize(uChiave-vP),K=uLamp*vec3(1.,.80,.58)*2.;float s=ombra(vP,vec3(0));vec3 rag=normalize(vec3(vP.x,.2,vP.z));vec3 v=vol(vP+rag*.01),c;
 if(vI.y>.5){vec3 irr=textureLod(uEnv,normalize(N+rag),6.).rgb;c=vC*(K*(.35+.5*max(dot(N,L),0.))*s+irr+v*1.7)*(.45+.7*vU.y);}
 else{vec3 R=reflect(-V,N);float d=smoothstep(-.3,.3,dot(R,rag));vec3 e=mix(vec3(.02,.03,.012)*(uLamp+.1),textureLod(uEnv,R,1.5).rgb,d);float g=pow(abs(sin(vI.x*40.+dot(R,vec3(9.,7.,11.)))),24.);c=vC*(e*1.3+K*ggx(N,V,L,.2)*s*.7+v*(.35+3.4*g));}
 o=vec4(c,1.);}`;

// ── lampadine e aloni
export const BULBI_V = `${COMUNE}${RUMORE}
in vec3 position,normal; in vec4 aCol; in vec4 iPos,iRot; in float iN; uniform mat4 viewMatrix,projectionMatrix; uniform sampler2D uLuci; out vec3 vN,vP,vC,vQ; flat out vec3 vL,vB; out float vV;
void main(){vQ=position;vP=ruota(iRot,position)+iPos.xyz;vN=ruota(iRot,normal);vC=aCol.rgb;vV=aCol.a;int i=int(iN);vL=texelFetch(uLuci,ivec2(i&63,i>>6),0).rgb;vB=texelFetch(uLuci,ivec2(i&63,(i>>6)+16),0).rgb;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
export const BULBI_F = `${COMUNE}${RUMORE}${VOL}
in vec3 vN,vP,vC,vQ; flat in vec3 vL,vB; in float vV; out vec4 o; uniform samplerCube uEnv;
void main(){vec3 N=normalize(vN),V=normalize(uCam-vP);float an=atan(vQ.z,vQ.x)*10./6.2832,hy=vQ.y*210.;vec2 fa=vec2(an+hy*.5,an-hy*.5);vec2 ff=abs(fract(fa)-.5);float ta=vV*step(.009,length(vQ.xz)+vQ.y*.1);float sf=1.-ta*.62*smoothstep(.3,.5,max(ff.x,ff.y));float f=max(dot(N,V),0.);vec3 irr=textureLod(uEnv,N,5.).rgb+uLamp*vec3(1.,.80,.58)*.35;vec3 b=mix(vC,vB*.55+.05,vV);vec3 c=b*(irr+vol(vP)*(1.-vV))+textureLod(uEnv,reflect(-V,N),1.).rgb*(.05+.5*pow(1.-f,5.))*vV;
 float m=max(vL.r,max(vL.g,vL.b));float pi=vC.r;c+=sf*vV*mix(vL*(.22+.85*f*f)+(vL*.6+vec3(m)*.5)*pow(f,16.),vL*(1.5+6.*f*f)+vec3(m)*1.2*pow(f,6.),pi);o=vec4(c,1.);}`;
export const ALONI_V = `${COMUNE}${RUMORE}
in vec2 position; in vec4 iPos; in float iN; uniform mat4 viewMatrix,projectionMatrix; uniform sampler2D uLuci; uniform float uPx; uniform vec4 uPiano; out vec2 vU; flat out vec3 vL; flat out float vK;
void main(){int i=int(iN);vL=texelFetch(uLuci,ivec2(i&63,i>>6),0).rgb;vU=position;vec3 p=iPos.xyz;float d=distance(uCam,p);
 if(uPiano.w>.5){ // riflesso su un piano: pavimento (1) o vetro (2)
  vec3 c=uCam,m=p;vec3 P,a,b;if(uPiano.w<1.5){m.y=-p.y;float t=c.y/(c.y+p.y);P=c+(m-c)*t;P.y=.004;vec3 g=normalize(vec3(P.x-c.x,0,P.z-c.z));a=vec3(-g.z,0,g.x);b=g;float dd=distance(c,P)*(1.+p.y/c.y);P+=a*position.x*(.011+iPos.w)*dd*.55+b*position.y*(.05+p.y*.12)*dd*.6;float gr=clamp(c.y/length(P-c),.05,1.);vL*=(.035+.7*pow(1.-gr,4.))*2.2;vL*=(1.-step(abs(P.x),1.75)*step(abs(P.z),1.3))*step(abs(P.x),3.88)*step(abs(P.z),3.88);}
  else{float z=uPiano.z;m.z=2.*z-p.z;float t=(c.z-z)/(c.z-m.z);P=c+(m-c)*t;P.z=z+.02;P.xy+=position*.022;vL*=.1*step(abs(P.x),1.08)*step(.86,P.y)*step(P.y,2.36);}
  vec2 e=normalize(p.xz+1e-4),w=normalize(P.xz-p.xz);vL*=smoothstep(-.3,.35,dot(e,w));vK=1.;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);return;}
 float r=max(iPos.w*2.2+.002,d*uPx*4.5);vK=iPos.w>.0095?-1.:0.;vec4 q=viewMatrix*vec4(p,1.);q.xy+=position*r*1.6;q.z+=iPos.w*1.5+.004;vL*=min(1.,pow((iPos.w*2.2+.002)/r,1.2)+.3)*(iPos.w>.0095?mix(.07,.3,smoothstep(1.,3.5,d)):mix(.45,.9,smoothstep(.6,2.5,d)));gl_Position=projectionMatrix*q;}`;
export const ALONI_F = `precision highp float; in vec2 vU; flat in vec3 vL; flat in float vK; out vec4 o; void main(){float r=dot(vU,vU);if(r>1.)discard;float g=vK>.5?exp(-r*3.5)*(1.-r)*.55:(exp(-r*12.)*4.5+exp(-r*3.)*.3*(1.-r)*(1.-r));float m=max(vL.r,max(vL.g,vL.b));o=vec4((vL+(abs(vK)>.5?0.:m*.1*exp(-r*30.)))*g,0.);}`;

// ── passaggi a schermo intero
export const PIENO_V = `precision highp float; in vec2 position; out vec2 vU; void main(){vU=position*.5+.5;gl_Position=vec4(position,.99999,1.);}`;
const Q = `precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uA; uniform vec2 uPasso;`;
export const SFOCA_F = `${Q} uniform float uFoco,uApre; float cc(float d){return clamp(abs(1./uFoco-1./max(d,.2))*uApre,0.,.03);}
void main(){vec4 c=texture(uA,vU);float r0=cc(c.a);vec3 s=c.rgb;float w=1.;float a=0.,li=clamp(log2(cc(c.a)/uPasso.y*.6),0.,4.);for(int i=1;i<34;i++){a+=2.39996;float r=sqrt(float(i)/34.)*.02;vec2 d=vec2(cos(a),sin(a))*r;d.x*=uPasso.x/uPasso.y;vec4 t=textureLod(uA,vU+d,li);float k=smoothstep(r*.8,r*1.1+.0004,min(cc(t.a),max(r0,cc(t.a)*step(t.a,c.a))));s+=t.rgb*k;w+=k;}o=vec4(s/w,c.a);}`;
export const COPIA_F = `${Q} void main(){o=vec4(texture(uA,vU).rgb,1.);}`;
export const GIU_F = `${Q} uniform float uPrimo; void main(){vec2 p=uPasso;vec3 s=vec3(0);float w=0.;for(int i=0;i<13;i++){vec2 d=i<9?vec2(i%3-1,i/3-1)*2.:vec2((i-9)%2*2-1,(i-9)/2*2-1);float k=i<9?(i==4?.125:(i%2==1?.0625:.03125)):.125;vec3 t=min(texture(uA,vU+d*p*.5).rgb,vec3(60.));if(uPrimo>.5)k/=1.+max(t.r,max(t.g,t.b))*.12;s+=t*k;w+=k;}o=vec4(uPrimo>.5?s/w:s,1.);}`;
export const SU_F = `${Q} uniform float uK; void main(){vec3 s=vec3(0);for(int i=0;i<9;i++){vec2 d=vec2(i%3-1,i/3-1);s+=texture(uA,vU+d*uPasso).rgb*(i==4?.25:(i%2==1?.125:.0625));}o=vec4(s*uK,1.);}`;
export const FINE_F = `${Q} uniform sampler2D uB; uniform float uEsp,uBag,uTempo; uniform vec4 uFuga;
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
void main(){vec3 c=texture(uA,vU).rgb+texture(uB,vU).rgb*uBag;vec2 q=vU-.5;c*=uEsp*(1.-dot(q,q)*.55);c*=.95;vec3 k=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=mix(aces(c),clamp(k,0.,1.),.6);c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));float n=fract(sin(dot(gl_FragCoord.xy+uTempo*61.,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)*.02;o=vec4(c,1.);}`;
