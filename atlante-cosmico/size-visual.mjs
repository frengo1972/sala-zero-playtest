const N=156, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function makeCanvas(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const palettes={betelgeuse:[255,112,44],sun:[255,179,73],psrj0030:[125,182,239],psrj0740:[134,202,249]};
const speeds={mercury:.14,venus:-.065,earth:.40,moon:.21,mars:.37,jupiter:.60,saturn:.52,uranus:-.30,neptune:.36,sun:.22,betelgeuse:.12};
export function makeSizeVisual(urls){
 const assets=new Map(),sprites=new Map(),points=[];
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const x=(i+.5-N/2)/(N/2),y=(j+.5-N/2)/(N/2),q=x*x+y*y;
   if(q<1){
    const z=Math.sqrt(1-q),lat=Math.asin(clamp(-y*.985+z*.172,-1,1)),lon=Math.atan2(x,z*.985+y*.172);
    points.push({k:(j*N+i)*4,u:lon/(2*Math.PI)+.5,v:.5-lat/Math.PI,x,y,z,light:Math.min(1,.70+.30*z-.065*x-.045*y),alpha:clamp((1-Math.sqrt(q))*N/1.5,0,1)*255});
   }
 }
 function asset(key){
   if(!urls[key])return null;
   if(!assets.has(key)){
    const info={pixels:null,w:512,h:256};assets.set(key,info);
    const im=new Image();
    im.onload=()=>{try{const c=makeCanvas(info.w,info.h),cc=c.getContext('2d',{willReadFrequently:true});cc.drawImage(im,0,0,info.w,info.h);info.pixels=cc.getImageData(0,0,info.w,info.h).data;}catch{/* The renderer retains the procedural fallback. */}};
    im.src=urls[key];
   }
   return assets.get(key);
 }
 function sprite(id,color,t){
   let s=sprites.get(id);
   if(!s){const c=makeCanvas(N),cc=c.getContext('2d');s={c,cc,image:cc.createImageData(N,N),stamp:-1,pixels:null};sprites.set(id,s)}
   const a=asset(id==='earth'?'earth_daymap':id==='venus'?'venus_surface':id),stamp=Math.floor(t*14);
   if(s.stamp===stamp&&s.pixels===a?.pixels)return s.c;
   s.stamp=stamp;s.pixels=a?.pixels;
   const shift=t*(speeds[id]||.36), base=palettes[id]||[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)),out=s.image.data;
   const stellar=id==='sun'||id==='betelgeuse',pulsar=id.startsWith('psr');
   for(const p of points){
    const lon=p.u+shift/(2*Math.PI), k=p.k, wave1=Math.sin(38*lon+p.v*31+t*.75),wave2=Math.sin(p.v*49-lon*65+.8*wave1-t*.54);
    const idx=a?.pixels?(((p.v*a.h)|0)*a.w+(((lon-Math.floor(lon))*a.w)|0))*4:0;
    const fine=stellar?.88+.15*wave1*wave2+.08*Math.sin(91*lon+p.v*54+t*1.1):pulsar?.55+.38*Math.pow(Math.max(0,Math.cos(6.28*lon)*Math.cos(3.14*(p.v-.25))),8):a?.pixels?1:.88+.12*wave1*wave2;
    const light=stellar?.53+.47*p.z:pulsar?.5+.5*p.z:p.light;
    for(let n=0;n<3;n++)out[k+n]=(a?.pixels?a.pixels[idx+n]:base[n])*light*fine;
    out[k+3]=p.alpha;
   }
   s.cc.putImageData(s.image,0,0);return s.c;
 }
 return function paint(ctx,id,color,x,y,r,t,compact=false){
  if(!(r>0))return;
  const hole=compact&&!id.startsWith('psr');
  if(hole){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle='#020309';ctx.fill();
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.strokeStyle='#cbaa8d';ctx.lineWidth=Math.max(.55,Math.min(2,r*.05));ctx.stroke();return;
  }
  function ring(from,to){ctx.save();ctx.translate(x,y);ctx.rotate(-.27);
    for(const [rr,tint] of [[1.38,'#a69278'],[1.52,'#dac3a1'],[1.71,'#a88e70'],[1.97,'#cfb397'],[2.12,'#8e775b']]){
      ctx.beginPath();ctx.ellipse(0,0,r*rr,r*rr*.32,0,from,to);ctx.lineWidth=Math.max(.5,Math.min(9,r*.11));ctx.strokeStyle=tint;ctx.stroke();
    }ctx.restore();}
  if(id==='saturn'&&r>=8)ring(Math.PI,2*Math.PI);
  if(r<3){ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill()}
  else ctx.drawImage(sprite(id,color,t),x-r,y-r,2*r,2*r);
  if(id==='saturn'&&r>=8)ring(0,Math.PI);
 };
}
