// Composizione in spazio mondo. Le unità di scena e la cronologia sono illustrative.
export const vert=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const frag=`
precision highp sampler3D;
varying vec2 v;
uniform sampler2D colore,prof;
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
float a,y,r,h,calore,onda,flash,apertura;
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
vec3 planete(vec3 d){
 vec3 o=occhio+vec3(0,225.,0);float b=dot(o,d),k=b*b-dot(o,o)+225.*225.;
 float l=exp(-abs(k)*.00068);
 if(k<0.||b>0.)return vec3(.012,.026,.067)+vec3(.18,.48,.9)*l+step(.9988,hash(floor(gl_FragCoord.xy*.7)))*.55;
 vec3 p=(o+d*(-b-sqrt(k)))/225.;
 float g=f(p*7.+3.)+.085*f(p*94.);
 vec3 c=mix(vec3(.035,.18,.32),vec3(.32,.43,.33)*(.65+.65*n(p*86.)),smoothstep(.523,.543,g));
 vec3 z=p*12.;z.x+=sin(z.z*1.4)*.32;
 c=mix(c,vec3(.93,.95,1.),smoothstep(.49,.72,f(z*1.3)+n(z*24.)*.06));
 return mix(c,vec3(.32,.66,.97),pow(1.-sat(dot(p,-d)),3.))+.4*l;
}
float dens(vec3 p){
 float b=p.y-y;vec3 q=p;
 float z=sat((p.y-h)/max(1.,y-h));
 q.x-=z*z*(.055*a+.12*r*sin(a*.17));
 vec3 w=q/max(.12,r);
 w.y-=y/r;
 float rad=length(q.xz)/r;
 if(rad>1.46||w.y>1.4||p.y<-.1)return 0.;
 if(!terra&&!mare&&w.y<-.91&&rad>.88)return 0.;
 float s=n(w*2.7+vec3(1.,-.12*a,0.))-.5;
 float m=f(w*4.6+vec3(s,rad*.58-.045*a,s))-.5;
 float e=.27*s+.74*m+.105*(n(w*51.)-.5);
 float cap=.0;
 if(mare){
  float jet=rad+.048*w.y+.055*sin(w.y*5.)+.09*sin(24.*atan(q.x,q.z)+w.y)-.54;
  cap=max(jet,max(b/r-.055,-p.y/r));
  cap=min(cap,length(vec2(rad-.48,b/r*2.4))-.39+.5*smoothstep(8.,20.,a));
 }else if(terra){
  cap=length(vec2(rad,b/r*.87))-.82;
  cap=min(cap,max(rad-.75+.46*w.y,-p.y/r));
 }else{
  float cou=mix(1.,1.63,smoothstep(.7,12.,a));
  cap=length(vec2(rad,b/r*cou))-1.;
  float roule=length(vec2(rad-.70,b/r*1.15+.09))-.4;
  cap=min(cap,roule+.24*(1.-smoothstep(1.,7.,a)));
  float pied=.295+.165*pow(1.-z,3.)+.22*z*z*z+.05*sin(p.y*1.1+a*.3);
  float tronc=max(rad-pied,max((p.y-y)/r,(h*.15-p.y)/r));
  cap=min(cap,tronc-.42*e+max(0.,(h*.9-a*1.4)/r));
 }
 float nuage=smoothstep(-.075,.11,-cap+e);
 return nuage*sat(.79+1.85*m)*apertura;
}
vec3 volume(vec3 ro,vec3 d,float limite,vec3 fond){
 if(t<=0.||apertura<.005)return fond;
 float R=r*1.65+.08*a+.3;
 vec3 box=vec3(R,y*.5+1.55*r,R);
 vec3 centre=vec3(0,y*.5,0);
 vec3 di=1./(d+vec3(.000001));
 vec3 m=(centre-ro)*di,del=abs(di)*box;
 vec3 mi=m-del,ma=m+del;
 float beg=max(0.,max(mi.x,max(mi.y,mi.z))),fin=min(limite,min(ma.x,min(ma.y,ma.z)));
 if(beg>=fin)return fond;
 float stepLen=min((fin-beg)/passi,r*(passi<27.?.22:.126));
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
   float lum=sat(.56+.45*max(-.72,z)-.23*p.x/r+.32*rho-.88*ombre);
   vec3 base=mix(vec3(.218,.213,.217),vec3(1.09,1.025,.93),lum);
   if(mare)base=mix(vec3(.25,.33,.41),vec3(.98,1.,1.),lum*.82+.15+.33*rho);
   if(terra)base*=vec3(1.03,.82,.62);
   float feu=calore*sat(.97+z*.55)*(.25+.94*rho+.5*lum+.12*sin(z*18.+a));
   vec3 braise=mix(vec3(.39,.075,.018),vec3(1.65,.53,.065),smoothstep(.04,.54,feu));
   braise=mix(braise,vec3(2.,1.72,.98),smoothstep(.54,1.02,feu));
   braise+=vec3(1.,.72,.34)*smoothstep(.9,1.35,feu);
   base=mix(base,braise,smoothstep(.06,.48,feu));
   base=mix(base,vec3(.77,.74,.72),.16*sat(dist/120.));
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
 vec4 farP=inv*vec4(v*2.-1.,1.,1.);
 vec3 d=normalize(farP.xyz/farP.w-ro);
 float depth=texture2D(prof,v).x;
 vec4 obj=inv*vec4(v*2.-1.,depth*2.-1.,1.);
 float dst=depth<1.?length(obj.xyz/obj.w-ro):5000.;
 mare=modo==2.;terra=modo==3.;
 a=max(.0,t-(mare||terra?quota*2.4:0.));
 h=modo==0.?quota*13.:0.;
 float k=1.-exp(-a*.37);
 apertura=smoothstep(.0,.11,a)*(1.-smoothstep(48.,86.,a)*.79);
 if(mare||terra)apertura*=1.-smoothstep(.48,1.,quota);
 r=max(.06,scala*(.54*pow(a,.36)+1.55*k+1.45*sqrt(a))*.86);
 y=h+r*(.79+.86*smoothstep(.7,10.,a))+scala*a*.35;
 if(mare||terra){
   r=scala*(.3+6.*k+.041*a)*(1.-quota*.52);
   y=r*(mare?2.32:.93)*k*exp(-max(0.,a-8.)*.047);
   apertura*=1.-smoothstep(mare?13.:20.,mare?35.:52.,a);
 }
 calore=(mare||terra?0.:1.67*exp(-a*.116))*smoothstep(.0,.045,a);
 onda=(sqrt(a)*6.+a*1.13)*sqrt(scala);
 flash=exp(-a*2.25)*smoothstep(.0,.048,a)*(mare||terra?.12:1.)*(1.-.76*attenua);
 vec3 c=texture2D(colore,v).rgb;
 float piano=d.y<-.00001?-ro.y/d.y:5000.;
 if(orbita>.5){
   c=planete(d);dst=piano;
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
   float nebbia=1.-exp(-dst*.006);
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
  if(a>.02&&d.y<.15){
   float g=clamp(dot(-ro.xz,d.xz)/max(.001,dot(d.xz,d.xz)),0.,dst);
   float off=sqrt(max(0.,sq(onda)-dot(ro.xz+d.xz*g,ro.xz+d.xz*g)));
   for(int i=0;i<4;i++){
    float m=clamp(g+(i==0?-off:(i==1?off:(i==2?-r:0.))),0.,dst);
    vec3 p=ro+m*d;
    float l=length(p.xz),z=f(p*.42-vec3(0,a*.33,0));
    float humid=exp(-abs(l-onda)*.4)*exp(-max(.0,p.y)/(.6+2.7*z))*sat(1.4-a*.047);
    float poussiere=sat(1.-l/(onda+.1))*exp(-max(.0,p.y)/(r*.29+.1))*sat(z*1.65)*smoothstep(.1,3.,a);
    vec3 gris=mare?vec3(.84,.9,.94):vec3(.53,.46,.39)+.32*z;
    c=mix(c,mix(gris,vec3(.98,.96,.93),sat(humid)),sat(.8*humid+.53*poussiere)*apertura);
   }
  }
 }
 if(orbita<.5&&dst>220.)c=mix(c,aria(d),.68*exp(-abs(d.y)*36.));
 vec3 dir=vec3(0,y,0)-ro;
 float halo=length(cross(d,dir))/max(.1,r);
 float visible=step(length(dir)-r,dst)*step(.0,dot(dir,d));
 c+=visible*vec3(1.,.44,.115)*exp(-halo*1.35)*(calore*.92+flash*1.8);
 c=volume(ro,d,dst,c);
 c+=vec3(1.,.85,.64)*flash*.86;
 c=c*(1.-.23*dot(v-.5,v-.5));
 c=mix(c,1.-exp(-c*1.28),.49);
 c=clamp((c-.46)*1.14+.46,0.,1.)+(hash(gl_FragCoord.xy+43.)-.5)*.021;
 gl_FragColor=vec4(c,1.);
}`;