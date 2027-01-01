// Composizione in spazio mondo. Le unità di scena e la cronologia sono illustrative.
export const vert=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const frag=`
precision highp sampler3D;
varying vec2 v;
uniform sampler2D colore,prof,pianeta;
uniform vec4 nube;
uniform float inizio;
uniform sampler3D campo;
uniform mat4 inv;
uniform vec3 occhio;
uniform float t,scala,quota,modo,paese,attenua,passi,orbita;
const vec3 sole=vec3(-.72,.59,-.36);
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float n(vec3 p){return textureLod(campo,p/64.,0.).r;}
float f(vec3 p){return n(p)*.54+n(p*2.13)*.26+n(p*4.4)*.13+n(p*9.1)*.07;}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float a,y,r,h,calore,onda,flash,apertura,tempoVortice;
bool mare,terra;
vec3 aria(vec3 d){
 float u=max(.0,d.y);
 vec3 c=mix(vec3(.94,.82,.68),vec3(.09,.27,.46),1.-exp(-5.3*u));
 c=mix(c,vec3(.53,.64,.71),.37*exp(-20.*u));
 float sol=sat(dot(d,sole));
 c+=vec3(1.,.72,.46)*(.33*pow(sol,7.)+1.4*pow(sol,340.));
 vec2 q=d.xz/(u+.085);
 float w=f(vec3(q*1.7,12.));
 float m=smoothstep(.48,.70,w+.08*n(vec3(q*19.,2.)))*smoothstep(0.,.19,u);
 c=mix(c,mix(vec3(.58,.62,.65),vec3(1.,.94,.84),sat(4.*(w-.47))),m*.83);
 return c;
}
float dens(vec3 p){
 float b=p.y-y;vec3 q=p;
 float z=sat((p.y-h)/max(.001,y-h));
 q.x-=r*z*z*(.048*log(1.+a)+.04*sin(tempoVortice*.32));
 q.z-=r*z*.075*sin(tempoVortice*.21+z*6.);
 vec3 w=q/r;
 w.y-=y/r;
 float rad=length(q.xz)/r;
 if(rad>1.46||w.y>1.4||p.y<-.1)return 0.;
 if(!terra&&!mare&&w.y<-.91&&rad>.88)return 0.;
 // Il rumore segue il ricircolo della sommità.
 float twist=exp(-3.2*(sq(rad-.61)+sq(w.y)))*1.48;

 vec2 pol=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*vec2(rad-.62,w.y);
 vec3 fl=w;
 if(!mare&&!terra){
   fl.xz*=mix(1.,(.62+pol.x)/max(.01,rad),smoothstep(.06,.32,rad));
   fl.y=pol.y;
 }
 float s=n(fl*2.8+vec3(1.,-.11*tempoVortice,0.))-.5;
 fl+=.18*vec3(s,n(fl*3.75+s)-.5,n(fl*3.3-s)-.5);
 float m=f(fl*6.2+vec3(s,rad*.58-.06*tempoVortice,s))-.5;
 float e=.32*s+.73*m+.17*(n(fl*48.+s)-.5);
 e+=.067*(n(fl*96.+m)-.5);
 float cap=.0;
 if(mare){
  float jet=rad+.025*w.y+.033*sin(w.y*5.)+.04*sin(24.*atan(q.x,q.z)+w.y)-.39;
  float gocce=n(vec3(w.x*18.,w.y*1.7,w.z*18.))-.5;
  float cilindro=max(jet+.12*gocce,max(w.y-.08,-p.y/r));
  float corona=length(vec2(rad-.51,(w.y+.15)*1.63))-.44;
  float vapore=length(vec2(rad-.67,(w.y+.45)*1.56))-.49;
  cap=min(cilindro+.25*e,min(corona,vapore+.64*smoothstep(7.,19.,a)));
  cap=max(cap,-p.y/r);
  cap+=max(0.,-.48-w.y)*smoothstep(12.,44.,a)*.79;
 }else if(terra){
  cap=length(vec2(rad,b/r*.87))-.82;
  cap=min(cap,max(rad-.54+.26*w.y+.13*sin(16.*atan(q.z,q.x)+w.y),max(w.y+.08,-p.y/r)));
 }else{
  float cou=mix(1.,1.85,smoothstep(.7,10.,a));
  cap=length(vec2(rad,b/r*cou))-1.;
  float roule=length(vec2(rad-.70,b/r*1.15+.09))-.4;
  cap=min(cap,roule+.24*(1.-smoothstep(1.,7.,a)));
  float pied=.22+.19*pow(1.-z,3.)+.24*z*z*z+.038*sin(12.*z+tempoVortice*.3);
  pied*=1.-.67*smoothstep(75.,590.,a)*smoothstep(.04,.4,z);
  float cenere=length(vec2(rad-.21,(p.y/r-.16)*1.65))-.37;
  cap=min(cap,cenere+.8*(1.-smoothstep(2.,11.,a))+.48*smoothstep(72.,350.,a));
  float tronc=max(rad-pied,max((p.y-y)/r,(h*.15-p.y)/r));
  cap=min(cap,tronc-.42*e+max(0.,(h*.9/r)*(1.-smoothstep(.5,8.,a))));
 }
 float nuage=smoothstep(-.045,.085,-cap+e);
 float tetto=mare?.22:terra?.79:.60;
 return nuage*sat(.74+1.35*m)*apertura*(1.-smoothstep(tetto-.22,tetto,w.y));
}
vec3 volume(vec3 ro,vec3 d,float limite,vec3 fond){
 if(t<=0.||apertura<.005)return fond;
 float R=r*1.86;
 vec3 box=vec3(R,y*.5+1.55*r,R);
 vec3 centre=vec3(0,y*.5,0);
 vec3 di=1./(d+vec3(.000001));
 vec3 m=(centre-ro)*di,del=abs(di)*box;
 vec3 mi=m-del,ma=m+del;
 float beg=max(0.,max(mi.x,max(mi.y,mi.z))),fin=min(limite,min(ma.x,min(ma.y,ma.z)));
 if(beg>=fin)return fond;
 float stepLen=max((fin-beg)/93.,min((fin-beg)/passi,r*(passi<27.?.22:.115)));
 float j=hash(gl_FragCoord.xy);
 float dist=beg+j*stepLen;
 vec3 col=vec3(0);float tr=1.;
 for(int i=0;i<94;i++){
  if(dist>=fin||tr<.018)break;
  vec3 p=ro+d*dist;
  float rho=dens(p);
  if(rho>.006&&p.y>-.025){
   float z=(p.y-y)/r;
   float ombre=dens(p+sole*r*.21)*.72;
   if(passi>26.)ombre+=dens(p+sole*r*.54)*.48;
   float lum=sat(.49+.34*max(-.78,z)-.17*p.x/r+.41*rho-.85*ombre);
   if(passi>26.){
    float pente=rho-dens(p+sole*r*.063);
    lum=sat(.79*lum+.12+.62*pente);
   }
   float luceBordo=pow(sat(dot(sole,d)),4.)*max(.0,1.-ombre);
   lum+=.34*luceBordo;
   if(a>15.&&!terra&&!mare)lum+=.10*smoothstep(-.63,.43,z);
   vec3 base=mix(vec3(.105,.113,.132),vec3(1.18,1.12,1.015),lum);
   if(mare)base=mix(vec3(.25,.33,.41),vec3(.98,1.,1.),lum*.82+.15+.33*rho);
   if(terra)base*=vec3(1.03,.82,.62);
   float feu=calore*sat(.97+z*.55)*(.11+.98*rho+.65*lum+.035*sin(z*18.+a));
   vec3 braise=mix(vec3(.39,.075,.018),vec3(1.65,.53,.065),smoothstep(.04,.54,feu));
   braise=mix(braise,vec3(2.,1.72,.98),smoothstep(.54,1.02,feu));
   braise+=vec3(1.,.72,.34)*smoothstep(.9,1.35,feu);
   base=mix(base,braise,smoothstep(.06,.48,feu));
   base=mix(base,vec3(.72,.76,.83),(orbita>.5?.14:.18)*sat(dist/120.));
   if(mare)base+=.14*smoothstep(-.9,.05,z);
   base+=vec3(.34,.14,.025)*calore*sat(1.-rho);
   float op=1.-exp(-rho*stepLen*12./r);
   col+=op*tr*base;tr*=1.-op;
  }
  dist+=stepLen;
 }
 return col+tr*fond;
}
vec3 sol(vec3 p,vec3 d,float dst){
 float l=length(p.xz);
 float front=l-onda;
 float mousse=exp(-abs(front)*1.3)*apertura;
 vec3 c;
 if(paese==3.){
  float g=f(p*.16)+.16*f(p*1.8);
  c=mix(vec3(.38,.275,.205),vec3(.86,.705,.52),g);
  if(terra)c*=1.-.74*smoothstep(.25,5.,a)*(1.-smoothstep(.62,1.,l/r+.18*g))*apertura;
 }else{
  vec3 q=p*vec3(1.7,.1,3.8);q.y=t*.27;
  float g=f(q*.52)+.32*n(q*2.8);
  float norm=1.-abs(d.y);
  float eau=sin(front*2.6)*exp(-abs(front)*.38)*apertura;
  c=mix(vec3(.042,.155,.20),vec3(.53,.635,.675),sat(pow(norm,4.)+g*.39+eau*.32));
  vec3 ref=reflect(d,vec3(0,1,0));
  float spec=pow(sat(dot(normalize(ref+vec3(g-.66,g-.65,0.)*.29),sole)),90.);
  c+=vec3(.99,.74,.51)*spec*1.7;
  vec3 axe=vec3(-p.x,y,-p.z);
  float miroir=pow(sat(dot(normalize(axe),ref)),mix(76.,3.,sat(r/(l+.2))));
  c+=vec3(1.,.45,.12)*miroir*(calore+.22*flash)*smoothstep(.35,.91,g)*1.7;
  c+=vec3(.64,.74,.77)*mousse*(g+.2)+smoothstep(.87,.98,g)*.26;
 }
 return c;
}
void main(){
 vec3 ro=occhio;
 vec4 farP=inv*vec4(v*2.-1.,.998,1.);
 vec3 d=normalize(farP.xyz/farP.w-ro);
 float depth=texture2D(prof,v).x;
 vec4 obj=inv*vec4(v*2.-1.,depth*2.-1.,1.);
 float dst=depth<1.?length(obj.xyz/obj.w-ro):5000.;
 mare=modo==2.;terra=modo==3.;
 a=max(.0,t);
 tempoVortice=9.*log(1.+a/9.);
 h=inizio;r=max(.00001,nube.x);y=nube.y;
 apertura=smoothstep(.0,.11,a)*nube.w;
 calore=nube.z;
 onda=(sqrt(a)*6.+a*1.13)*sqrt(scala);
 flash=exp(-a*2.25)*smoothstep(.0,.048,a)*(mare||terra?.12:1.)*(1.-.76*attenua);
 vec3 c=texture2D(colore,v).rgb;
 float piano=d.y<-.00001?-ro.y/d.y:5000.;
 if(orbita>.5){
   c=texture2D(pianeta,v).rgb;
   vec3 o=ro+vec3(0.,6371.,0.);float b=dot(o,d),k=b*b-dot(o,o)+6371.*6371.;
   dst=k>0.&&b<0.?-b-sqrt(k):100000.;
   // Il campo visivo resta quello dell'obiettivo anche per nubi sotto il pixel.
   if(t>0.&&dst<90000.){
    vec3 terraP=ro+dst*d;
    float ombra=length(terraP.xz+sole.xz*(y/sole.y));
    c*=1.-.37*(1.-smoothstep(.5,1.2,ombra/r))*apertura;
   }
 }else{
  if(piano<dst){dst=piano;c=sol(ro+d*dst,d,dst);}
  if(dst>4900.)c=aria(d);
  else{
   vec3 p=ro+d*dst;
   float l=length(p.xz);
   float shock=exp(-abs(l-onda)*.8)*apertura;
   
   if(paese==3.&&terra&&quota<.85)c*=1.-.6*exp(-sq(l/(scala*4.)))*smoothstep(1.,4.,a);
   float luce=(calore*.93+flash)*exp(-l/(r*2.3+4.));
   c=c*(1.+luce*vec3(.77,.32,.07))+vec3(.76,.31,.05)*luce;
   c=mix(c,vec3(.85,.81,.74),shock*.48);
   float nebbia=1.-exp(-min(dst,140.)*.005);
   float ombra=length(p.xz+sole.xz*(max(0.,y-p.y)/sole.y));
   c*=1.-.39*(1.-smoothstep(.39,1.26,ombra/r))*apertura*(1.-sat(calore));
   c=mix(c,vec3(.74,.754,.77),nebbia);
  }
  // Tre dorsali nella foschia lontana.
  if(paese!=2.&&dst>69.&&d.y<.14){
   for(int i=0;i<3;i++){
    float u=float(i);
    float D=218.-u*46.;
    vec3 b=normalize(vec3(d.x,.0,d.z))*7.+u*12.;
    float alt=(f(b)*.74+.24*f(b*6.)+.09*n(b*24.)-.34)*(paese==0.?.13:.31);
    float bordo=alt-.012*u-ro.y/D;
    float monte=smoothstep(.0,.004,bordo-d.y)*smoothstep(D-7.,D+8.,dst);
    vec3 grigio=paese==3.?vec3(.65,.535,.44):vec3(.37,.45,.48);
    c=mix(c,mix(vec3(.8,.78,.74),grigio,.44+u*.17+.21*(f(b+d.y*7.)-.5)),monte);
   }
  }
  // Foschia bassa, anello di condensazione e polvere in espansione.
  if(a>.02&&a<150.&&d.y<.15){
   float g=clamp(dot(-ro.xz,d.xz)/max(.001,dot(d.xz,d.xz)),0.,dst);
   float off=sqrt(max(0.,sq(onda)-dot(ro.xz+d.xz*g,ro.xz+d.xz*g)));
   for(int i=0;i<4;i++){
    float m=clamp(g+(i==0?-off:(i==1?off:(i==2?-r:0.))),0.,dst);
    vec3 p=ro+m*d;
    float l=length(p.xz),z=f(p*.42-vec3(0,a*.33,0));
    float humid=exp(-abs(l-onda)*.4)*exp(-max(.0,p.y)/(.6+2.7*z))*sat(1.4-a*.047);
    float poussiere=sat(1.-l/(onda+.1))*exp(-max(.0,p.y)/(r*.29+.1))*sat(z*1.65)*smoothstep(.1,3.,a)*(1.-smoothstep(22.,136.,a));
    vec3 gris=mare?vec3(.84,.9,.94):vec3(.53,.46,.39)+.32*z;
    c=mix(c,mix(gris,vec3(.98,.96,.93),sat(humid)),sat(.8*humid+.53*poussiere)*apertura);
   }
  }
 }
 if(orbita<.5&&dst>220.)c=mix(c,aria(d),.68*exp(-abs(d.y)*36.));
 vec3 dir=vec3(0,y,0)-ro;
 float halo=length(cross(d,dir))/max(.00001,r);
 float visible=step(length(dir)-r,dst)*step(.0,dot(dir,d));
 c+=visible*vec3(1.,.44,.115)*exp(-halo*1.35)*(calore*.92+flash*1.8);
 c=volume(ro,d,dst,c);
 c+=vec3(1.,.85,.64)*flash*(orbita>.5?.005:.86);
 if(orbita>.5){gl_FragColor=vec4(clamp(c,0.,1.),1.);return;}
 c=c*(1.-.23*dot(v-.5,v-.5));
 c=mix(c,1.-exp(-c*1.28),.49);
 c=clamp((c-.46)*1.14+.46,0.,1.)+(hash(gl_FragCoord.xy+43.)-.5)*.021;
 gl_FragColor=vec4(c,1.);
}`;