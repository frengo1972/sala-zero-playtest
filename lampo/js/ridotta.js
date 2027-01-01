// Versione per browser senza WebGL 2. Stessa regia, proiezione prospettica su Canvas.
import {Vector3} from './vendor/three.module.js';
const v=new Vector3(),sagome=new Map();
function alone(c){
 if(sagome.has(c))return sagome.get(c);
 const img=document.createElement('canvas');img.width=img.height=96;
 const g=img.getContext('2d'),m=g.createRadialGradient(40,28,2,48,48,47);
 m.addColorStop(0,c+'fa');m.addColorStop(.64,c+'d0');m.addColorStop(1,c+'00');
 g.fillStyle=m;g.fillRect(0,0,96,96);sagome.set(c,img);return img;
}
export function ridotta(g,cam,t,modo,paese,k,q,vista,vettore,soggetto,attenua){
 const W=g.canvas.width,H=g.canvas.height,S=H*cam.projectionMatrix.elements[5]/2;
 let seme=611;
 const rnd=()=>((seme=Math.imul(seme,1664525)+1013904223>>>0)/4294967296);
 function punto(x,y,z){
  v.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);
  const s=-S/v.z;
  return [W/2+s*v.x,H/2-s*v.y,s];
 }
 const a=Math.max(0,t-(modo>=2?q*2.4:0)),alto=modo===0?q*13:0;
 const r=k*(.54*Math.pow(a,.36)+1.55*(1-Math.exp(-a*.37))+1.45*Math.sqrt(a))*.86;
 const h=alto+r*(.79+.86*Math.min(1,a/10))+k*a*.35;
 const onda=(Math.sqrt(a)*6+a*1.13)*Math.sqrt(k),acqua=modo===2,terra=modo===3;
 const vis=modo<2?1:Math.max(0,Math.min(1,(1-q)*2.1));
 const cielo=g.createLinearGradient(0,0,0,H);
 cielo.addColorStop(0,'#1c405f');cielo.addColorStop(.56,'#e1c4aa');cielo.addColorStop(1,'#667579');
 const [cx,cy,scala]=punto(0,0,0);
 g.fillStyle=vista===3?'#071327':cielo;g.fillRect(0,0,W,H);
 function ovale(x,y,w,b,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,Math.abs(w),Math.abs(b),0,0,7);g.fill()}
 if(vista===3){
  for(let i=0;i<230;i++)ovale(rnd()*W,rnd()*H,.8,.8,'#eee');
  g.save();g.shadowBlur=22;g.shadowColor='#88caff';
  const R=Math.max(10,Math.abs(scala*207));
  ovale(cx,cy+R,R,R,'#316692');g.clip();g.shadowBlur=0;
  for(let i=0;i<700;i++)ovale(cx+(rnd()-.5)*R*2,cy+rnd()*R*2,rnd()*R*.12,rnd()*R*.04,i%4?'#69978767':'#e5faff84');
  g.restore();
 }else{
  let hor=H*.5+S*cam.getWorldDirection(v).y;
  g.fillStyle=paese===3?'#b39a78':'#496979';g.fillRect(0,hor,W,H*3);
  for(let i=0;i<1100;i++){g.fillStyle='#ffedd71a';g.fillRect(rnd()*W,hor+rnd()*(H-hor),rnd()*27,1)}
  const lista=[];
  for(let i=-16;i<=16;i++)for(let j=-13;j<=14;j++){
   const x=i*2.8,z=j*2.8,b=Math.hypot(x,z),s=rnd();
   const nave=paese===2||paese!==3&&z>10&&z<30;
   if(nave&&s>.04||!nave&&paese!==0&&s>.47||!nave&&Math.abs(x)<3&&z>3)continue;
   const f=Math.max(0,Math.min(1,(onda-b)*.19))*Math.max(0,1-b/(k*34))*vis;
   const H0=nave?.7:paese===0?.55+6*s*s*(z>25?.16:1):.75;
   let [X,Y,M]=punto(x,0,z);
   if(M<=0||X<-5*M||X>W+5*M||Y<0||Y>H+M*H0)continue;
   lista.push([X,Y,M,H0,f,s,nave]);
  }
  lista.sort((a,b)=>a[2]-b[2]);
  for(let [x,y,m,H0,f,s,nave] of lista){
   const b=Math.max(.4,m*(nave?3.7:1.55)),h=m*H0*(1-f*.78);
   g.save();g.translate(x,y);g.rotate(f*(s-.5)*1.8);
   g.fillStyle=nave?'#343e47':s>.6?'#6c7377':'#82817d';g.fillRect(-b/2,-h,b,h);
   g.fillStyle=nave?'#e1d7bc':'#4d5154';g.fillRect(-b/2,-h,b*.32,h);
   if(nave)g.fillRect(-b*.3,-h*1.7,b*.23,h);
   else{
    g.fillStyle=paese===0?'#364552':'#894f36';g.fillRect(-b/2,-h,b,.11*m);
    if(b>4){g.fillStyle=f>.39&&s>.62?'#fda13e':'#33444d';for(let i=1;i<Math.min(28,H0*4);i++)g.fillRect(-b*.12,-h+h*i/(H0*4),b*.48,Math.min(2,m*.095))}
   }
   g.restore();
  }
  function linea(pts,col,width){
   g.beginPath();let start=false;
   for(let p of pts){let [x,y,m]=punto(...p);if(m<=0){start=false;continue}if(!start)g.moveTo(x,y);else g.lineTo(x,y);start=true}
   g.strokeStyle=col;g.lineWidth=width;g.stroke();
  }
  if(paese<=1){
   for(let x of [.8,2.2]){
    let deck=[],cavi=[];
    for(let i=0;i<=42;i++){
     let z=9+i*.5,d=Math.min(1,Math.max(0,(onda-z)/9))*vis,altezza=1.5-d*.95;
     let c=2+2.9*Math.min(1,Math.pow((z-20)/6,2))-d;
     deck.push([x,altezza,z]);cavi.push([x,c,z]);
     linea([[x,altezza,z],[x,c,z]],'#873e2f',1);
    }
    linea(deck,'#63372d',4);linea(cavi,'#a9573e',2);
    for(let z of [14,26])linea([[x,0,z],[x,5,z]],'#a3583e',5);
   }
  }
  if(a>0&&vis>0){
   const pts=Array.from({length:181},(_,i)=>[Math.cos(i*.034907)*onda,.3,Math.sin(i*.034907)*onda]);
   g.globalAlpha=vis;linea(pts,'#ffefe584',Math.max(2,H*.012));g.globalAlpha=1;
  }
 }
 if(t<0&&soggetto){
  let [x,y,s]=punto(...soggetto.position.toArray());
  if(s>0){
   g.save();g.translate(x,y);g.scale(s,s);g.rotate(vettore===0&&t<-4.16?-.2:1.8);
   if(vettore===0&&t<-4.16){g.fillStyle='#6c757a';g.fillRect(-.29,-1.15,.59,2.3);g.fillRect(-1.3,-.48,.29,.96)}
   ovale(0,0,vettore===0&&t<-4.16?1.65:.67,.17,'#b7b7b2');g.restore();
  }
 }
 if(a<=0||vis<=0)return;
 const R=modo>=2?k*(.3+6*(1-Math.exp(-a*.37)))*(1-q*.52):r;
 const Y=modo>=2?R*(acqua?2.32:.98)*(1-Math.exp(-a*.37))*Math.exp(-Math.max(0,a-8)*.047):h;
 const parts=[];
 for(let i=0;i<840;i++){
  const l=rnd(),b=rnd()*6.283,top=i<510,u=2*rnd()-1;
  let d=R*(top?Math.sqrt(1-u*u)*Math.sqrt(l)*.93:(acqua?.62:terra?.84:.25)*l);
  let y=top?Y+u*R*(acqua?.21:.55):Y*rnd();
  let x=d*Math.cos(b)+.065*a*(y/(Y+.01)),z=d*Math.sin(b);
  let [X,B,M]=punto(x,y,z);
  if(M<=0)continue;
  const lum=u*.29+rnd()*.27-.19*x/R;
  let pal=acqua?['#6f899b','#bdd3da','#e1ecee']:terra?['#513d32','#96765f','#d4b28b']:a<13&&top?['#a33e19','#fa8624','#ffdf88']:['#332f31','#5e5754','#aaa098'];
  parts.push([X,B,M,R*(.115+rnd()*.22),pal[lum<-.03?0:lum<.29?1:2]]);
 }
 g.globalAlpha=vis*(modo>=2?Math.max(0,1-Math.max(0,a-15)/26):.83);
 for(let [x,y,m,b,c] of parts.sort((a,b)=>a[2]-b[2])){
  let w=m*b;g.drawImage(alone(c),x-w,y-w,2*w,2*w);
 }
 g.globalAlpha=Math.exp(-a*2)*(attenua?.17:.68);g.fillStyle='#fff5cf';g.fillRect(0,0,W,H);g.globalAlpha=1;
}