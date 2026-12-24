// Lente dei buchi neri: usa il modulo condiviso con Orizzonte (motore/buconero.js), con una riserva su CPU.
import {creaGL,seContestoPerso} from './js/motore/gl.js';
import {Luce} from './js/motore/luce.js';
import {BucoNero} from './js/motore/buconero.js';
import {Qualita} from './js/motore/qualita.js';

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
function webgl(canvas,scheda){
  let buco,luce,qualita,ultimo=0,perso=false;
  const crea=()=>{buco=new BucoNero(scheda.gl);luce=new Luce(scheda);qualita=new Qualita(scheda.gl,{min:.6,max:2.5,inizio:1});perso=false};
  crea();
  seContestoPerso(canvas,()=>{perso=true},crea);
  return {mode:'WebGL2',canvas,render(o){
    const settings=options(o),view=pose(settings);if(!view||perso)return false;
    const {time,disk,grid,tan,offset}=settings,ora=performance.now(),libera=!settings.maxPixels;
    // Nella finestra la lente si ridisegna a ogni fotogramma e la risoluzione segue la scheda grafica;
    // nella vista di volo chi chiama fissa un tetto di pixel.
    const [w,h]=bounds(canvas,630*(libera?qualita.passo(ora-ultimo):1),settings);ultimo=ora;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    if(libera)qualita.inizio();
    luce.scena(w,h);
    buco.disegna(w,h,{pos:view.p,r:view.r,u:view.u,f:view.f},{tan,tempo:time,disco:[3,14,disk?1.15:0],scarto:offset,griglia:grid?1:0,esposizione:1.05});
    // Bagliore più tenue che in Orizzonte: qui l'esposizione è doppia e l'ombra deve restare nera.
    luce.mostra(w,h,{forza:.07,soglia:.8,grana:time*60|0});
    if(libera)qualita.fine();
    return true;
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
  try{const scheda=creaGL(canvas,{preserveDrawingBuffer:false});if(scheda){gl=scheda.gl;return webgl(canvas,scheda)}}
  catch(e){if(gl&&canvas.cloneNode){const next=canvas.cloneNode(false);canvas.replaceWith(next);canvas=next}}
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('Nessun contesto grafico disponibile per la lente');
  return cpu(canvas,ctx);
}
