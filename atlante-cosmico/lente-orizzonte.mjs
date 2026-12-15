// Orizzonte, Sala Zero: shader RK4 delle geodetiche nulle di Schwarzschild.
  const VS=`#version 300 es
in vec2 aP;out vec2 vUv;void main(){vUv=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`;
  const FS=`#version 300 es
precision highp float;
in vec2 vUv;out vec4 frag;
uniform vec2 uRes;uniform vec3 uCam;uniform mat3 uBasis;uniform float uTan,uTime,uPix;
uniform vec3 uDisk;uniform vec2 uOff;uniform float uLens,uExp;uniform int uDop,uSky;uniform int uHDR,uN;uniform vec4 uO[16];uniform vec3 uOC[16];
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
  float dist=length(p-(c+.25+.5*h));float sz=.06+.05*h.y;
  col+=bb(3000.+h.z*9000.)*1.6*pow(h.x,40.)*(1.+band*4.)*exp(-dist*dist/(sz*sz))*6.;}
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
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec2 uv=(vUv*2.-1.)*uRes/min(uRes.x,uRes.y)-uOff;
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
 col*=exp2(uExp);
 frag=uHDR==1?vec4(col,1.):vec4(pow(aces(col),vec3(1./2.2)),1.);}`;

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const h=Math.hypot(...a)||1;return a.map(v=>v/h)};
const fract=x=>x-Math.floor(x);
const TAU=Math.PI*2;
function camera(yaw,pitch,distance){
  pitch=clamp(pitch,-1.25,1.25);distance=clamp(distance,5,50);
  const x=Math.cos(pitch)*Math.sin(yaw),y=Math.sin(pitch),z=Math.cos(pitch)*Math.cos(yaw);
  const p=[distance*x,distance*y,distance*z],f=[-x,-y,-z];
  const r=norm(cross(f,[0,1,0])),u=cross(r,f);
  return {p,r,u,f};
}
function bounds(canvas,max,{maxPixels,maxWidth}){
  const rect=canvas.getBoundingClientRect?.();
  const w=Math.max(2,rect?.width||canvas.clientWidth||canvas.width||640);
  const h=Math.max(2,rect?.height||canvas.clientHeight||canvas.height||360);
  const cap=(x,fallback,min)=>Number.isFinite(x)&&x>=min?x:fallback;
  const limit=cap(maxPixels,Infinity,4);
  const s=Math.min(1,max/Math.max(w,h),cap(maxWidth,Infinity,2)/w,Math.sqrt(limit/(w*h)));
  let width=Math.max(2,Math.floor(w*s)),height=Math.max(2,Math.floor(h*s));
  if(width*height>limit){if(width>height)width=Math.floor(limit/height);else height=Math.floor(limit/width)}
  return [width,height];
}
const defaults={yaw:.6,pitch:.25,distance:20,time:0,disk:true,grid:false};
const finiteOr=(x,y)=>Number.isFinite(x)?x:y;
const vec=(v,n)=>v&&v.length===n&&Array.from(v).every(Number.isFinite);
function options(o={}){
  const settings={...defaults,...o};
  for(const key of ['yaw','pitch','distance','time'])settings[key]=finiteOr(settings[key],defaults[key]);
  settings.tan=clamp(finiteOr(settings.tan,.53),.00001,50);
  settings.offset=vec(settings.offset,2)?settings.offset:[0,0];
  return settings;
}
// The supplied pose is in the same right/up/forward camera convention as Orizzonte.
function pose(settings){
  const override=settings.camera;
  if(!override)return camera(settings.yaw,settings.pitch,settings.distance);
  const {p,r,u,f}=override;
  if(![p,r,u,f].every(v=>vec(v,3)))return null;
  const dist=Math.hypot(...p);
  if(!Number.isFinite(dist)||dist<=1||dist>1e6)return null;
  if([r,u,f].some(v=>{const n=Math.hypot(...v);return !Number.isFinite(n)||n<1e-8}))return null;
  const right=norm(Array.from(r)),up=norm(Array.from(u)),forward=norm(Array.from(f));
  if(Math.abs(dot(right,up))>.01||Math.abs(dot(right,forward))>.01||Math.abs(dot(up,forward))>.01)return null;
  return {p:Array.from(p),r:right,u:up,f:forward};
}
function webgl(canvas,gl){
  const shader=(type,source)=>{
    const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)||'Shader non disponibile');
    return sh;
  };
  const vs=shader(gl.VERTEX_SHADER,VS),fs=shader(gl.FRAGMENT_SHADER,FS);
  const pg=gl.createProgram();gl.attachShader(pg,vs);gl.attachShader(pg,fs);
  gl.bindAttribLocation(pg,0,'aP');gl.linkProgram(pg);
  if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg)||'Programma non disponibile');
  gl.deleteShader(vs);gl.deleteShader(fs);
  const loc={};for(const k of ['uRes','uCam','uBasis','uTan','uTime','uPix','uDisk','uOff','uLens','uExp','uDop','uSky','uHDR','uN'])loc[k]=gl.getUniformLocation(pg,k);
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  return {mode:'WebGL2',canvas,render(o){
    const settings=options(o),view=pose(settings);if(!view)return false;
    const {time,disk,grid,tan,offset}=settings,[w,h]=bounds(canvas,630,settings);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const {p,r,u,f}=view;
    gl.viewport(0,0,w,h);gl.useProgram(pg);gl.bindVertexArray(vao);
    gl.uniform2f(loc.uRes,w,h);gl.uniform3fv(loc.uCam,p);gl.uniformMatrix3fv(loc.uBasis,false,[...r,...u,...f]);
    gl.uniform1f(loc.uTan,tan);gl.uniform1f(loc.uTime,time);gl.uniform1f(loc.uPix,1/Math.min(w,h));
    gl.uniform3f(loc.uDisk,3,14,disk?1.15:0);gl.uniform2f(loc.uOff,offset[0],offset[1]);
    gl.uniform1f(loc.uLens,1);gl.uniform1f(loc.uExp,1.05);gl.uniform1i(loc.uDop,1);
    gl.uniform1i(loc.uSky,grid?1:0);gl.uniform1i(loc.uHDR,0);gl.uniform1i(loc.uN,0);
    gl.drawArrays(gl.TRIANGLES,0,3);return true;
  }};
}
// CPU renderer follows the same geodesic law as the WebGL shader; the sky
// and the accretion texture are simplified for low-resolution previews.
export function traceSchwarzschild(p,v,enableDisk=true){
  let [x,y,z]=p,[a,b,c]=v;
  const h=cross(p,v),q=-1.5*dot(h,h),Ly=-h[1],rEsc=Math.max(Math.hypot(...p)*1.3,40);
  const acc=(x,y,z)=>{const s=x*x+y*y+z*z;return q/(s*s*Math.sqrt(s))};
  let A=0,R=0,G=0,B=0,captured=false;
  for(let i=0;i<300;i++){
    const r=Math.hypot(x,y,z);
    if(r<1){captured=true;break}
    if(r>rEsc&&(x*a+y*b+z*c)>0)break;
    let dt=clamp(.035*r*r,.02,2.5)/Math.hypot(a,b,c);if(r<1.6)dt=Math.min(dt,.03);
    const f1=acc(x,y,z),s1=x*f1,t1=y*f1,u1=z*f1,k=dt*.5;
    const x2=x+k*a,y2=y+k*b,z2=z+k*c,a2=a+k*s1,b2=b+k*t1,c2=c+k*u1,f2=acc(x2,y2,z2);
    const s2=x2*f2,t2=y2*f2,u2=z2*f2,x3=x+k*a2,y3=y+k*b2,z3=z+k*c2,a3=a+k*s2,b3=b+k*t2,c3=c+k*u2,f3=acc(x3,y3,z3);
    const s3=x3*f3,t3=y3*f3,u3=z3*f3,x4=x+dt*a3,y4=y+dt*b3,z4=z+dt*c3,a4=a+dt*s3,b4=b+dt*t3,c4=c+dt*u3,f4=acc(x4,y4,z4),l=dt/6;
    const X=x+l*(a+2*a2+2*a3+a4),Y=y+l*(b+2*b2+2*b3+b4),Z=z+l*(c+2*c2+2*c3+c4);
    if(enableDisk&&y*Y<0){
      const frac=y/(y-Y),xx=x+frac*(X-x),zz=z+frac*(Z-z),d=Math.hypot(xx,zz);
      if(d>3&&d<14){
        const ph=Math.atan2(zz,xx),fn=(1-Math.sqrt(3/d))/(.00586*d*d*d);
        const g=Math.sqrt(1-1.5/d)/Math.max(.5,1-Math.sqrt(.5/(d*d*d))*Ly);
        const mottling=.84+.16*Math.sin(d*9+2*Math.sin(ph*5))+.105*Math.sin(ph*19-d*4);
        const lum=fn*g**4*mottling*clamp((14-d)/2,0,1)*clamp((d-3)*3,0,1);
        R+=(1-A)*lum*2.15;G+=(1-A)*lum*clamp(.48+.28*(g-1),.3,.7);
        B+=(1-A)*lum*.095;A+=(1-A)*clamp(mottling*.8,0,.94);
        if(A>.985)break;
      }
    }
    a+=l*(s1+2*s2+2*s3+x4*f4);b+=l*(t1+2*t2+2*t3+y4*f4);c+=l*(u1+2*u2+2*u3+z4*f4);
    x=X;y=Y;z=Z;
  }
  return {captured,direction:norm([a,b,c]),opacity:A,disk:[R,G,B]};
}
function cpu(canvas,ctx){
  let previous='';
  return {mode:'Canvas2D',canvas,render(o){
    const settings=options(o),view=pose(settings);if(!view)return false;
    const {disk,grid,tan,offset}=settings,[w,h]=bounds(canvas,168,settings);
    const {p,r,u,f}=view;
    const key=[w,h,...p,...r,...u,...f,tan,...offset,disk,grid].join('|');
    if(key===previous)return true;
    previous=key;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const im=ctx.createImageData(w,h),pix=im.data;
    const unit=Math.min(w,h), gamma=x=>clamp((x/(1+x))**(1/2.2)*255,0,255);
    for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
      const sx=((2*i+1-w)/unit-offset[0])*tan,sy=((h-2*j-1)/unit-offset[1])*tan;
      const ray=norm(f.map((d,k)=>d+r[k]*sx+u[k]*sy)),result=traceSchwarzschild(p,ray,disk);
      const {captured,direction:[x,y,z],opacity,disk:[R,G,B]}=result;
      let s=0,bgR=0,bgG=0,bgB=0;
      if(!captured&&opacity<.985){
        if(grid){
          const gx=Math.atan2(z,x)/TAU*24,gy=Math.asin(clamp(y,-1,1))/Math.PI*12;
          const line=Math.abs(fract(gx)-.5)>.457||Math.abs(fract(gy)-.5)>.457;
          const cell=(Math.floor(gx)+Math.floor(gy))&1;
          bgR=line?(y<0?.6:.08):.025+cell*.027;bgG=line?.20:.038+cell*.033;bgB=line?(y<0?.04:.65):.059+cell*.049;
        }else{
          const cell=[Math.round(x*116),Math.round(y*116),Math.round(z*116)];
          s=fract(Math.sin(cell[0]*13.131+cell[1]*70.37+cell[2]*371.87)*47359.21);
          s=s>.993?(s-.993)*49:0;
          const band=Math.exp(-(((x*.28+y*.87+z*.37)/.19)**2))*.034;
          bgR=.002+band+s*.8;bgG=.003+band*.68+s*.88;bgB=.006+band*.95+s;
        }
      }
      pix[k]=gamma(2.16*(R+(1-opacity)*bgR));pix[k+1]=gamma(2.16*(G+(1-opacity)*bgG));pix[k+2]=gamma(2.16*(B+(1-opacity)*bgB));pix[k+3]=255;
    }
    ctx.putImageData(im,0,0);return true;
  }};
}
export function createLens(canvas){
  let gl=null;
  try{gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false});if(gl)return webgl(canvas,gl)}
  catch(e){if(gl&&canvas.cloneNode){const next=canvas.cloneNode(false);canvas.replaceWith(next);canvas=next}}
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('Nessun contesto grafico disponibile per la lente');
  return cpu(canvas,ctx);
}
