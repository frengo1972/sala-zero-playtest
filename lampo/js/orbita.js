import {RAGGIO} from './profili.js';

// Sfondo comune a WebGL e Canvas. Si ricalcola solo al cambio della camera.
// Coordinate del mondo locale: est, verticale, sud. Mappa equirettangolare.
export function creaTerra(aggiorna){
 const sfondo=document.createElement('canvas'),g=sfondo.getContext('2d',{alpha:false});
 let chiave='',suolo,meteo;
 function leggi(nome,scala,ok){
  const img=new Image();
  img.onload=()=>{
   const c=document.createElement('canvas');c.width=4096;c.height=2048;
   let ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);
   const p=ctx.getImageData(0,0,4096,2048).data;
   if(scala){const a=new Uint8Array(4096*2048);for(let i=0;i<a.length;i++)a[i]=p[i*4];ok(a)}
   else ok(p);
   chiave='';aggiorna();
  };
  img.src=new URL('../dati/'+nome+'.webp',import.meta.url);
 }
 let richiesto=false;
 function disegna(camera,site,W,H,rapida){
  if(!richiesto){richiesto=true;leggi('terra',false,p=>suolo=p);leggi('nuvole',true,p=>meteo=p)}
  const m=camera.matrixWorld.elements,pr=camera.projectionMatrix.elements;
  const id=[site.lat,site.lon,...m,pr[0],pr[5],W,H,rapida].join('|');
  if(id===chiave)return false;
  chiave=id;
  const k=Math.min(1,Math.sqrt((rapida?125000:1420000)/(W*H)));
  const w=sfondo.width=Math.max(2,Math.round(W*k)),h=sfondo.height=Math.max(2,Math.round(H*k));
  const img=g.createImageData(w,h),p=img.data;
  const X=m[12],Y=m[13]+RAGGIO,Z=m[14],C=X*X+Y*Y+Z*Z-RAGGIO*RAGGIO;
  const lat=site.lat*Math.PI/180,lon=site.lon/360,co=Math.cos(lat),si=Math.sin(lat);
  const a=2/(w*pr[0]),b=2/(h*pr[5]);
  const sat=x=>Math.min(1,Math.max(0,x));
  for(let j=0,o=0;j<h;j++){
   const sy=(h*.5-j-.5)*b,dx=sy*m[4]-m[8],dy=sy*m[5]-m[9],dz=sy*m[6]-m[10];
   for(let i=0;i<w;i++,o+=4){
    const sx=(i+.5-w*.5)*a;
    const x=dx+m[0]*sx,y=dy+m[1]*sx,z=dz+m[2]*sx;
    const D=1+sx*sx+sy*sy,B=x*X+y*Y+z*Z,L=B*B-D*C;
    p[o+3]=255;
    if(L<0||B>=0){
     const glow=B<0?Math.exp(L/(D*RAGGIO*32)):0;
     p[o]=2+88*glow;p[o+1]=5+160*glow;p[o+2]=12+228*glow;
     continue;
    }
    const s=Math.sqrt(L),t=C/(-B+s),px=(X+t*x)/RAGGIO,py=(Y+t*y)/RAGGIO,pz=(Z+t*z)/RAGGIO;
    const u=(.5+lon+Math.atan2(px,co*py+si*pz)/(2*Math.PI)+1)%1*4096;
    const v=Math.max(0,Math.min(2046.99,(.5-Math.asin(Math.max(-1,Math.min(1,si*py-co*pz)))/Math.PI)*2048));
    const U=u|0,V=v|0,du=u-U,dv=v-V,aa=V*4096+U,ab=V*4096+((U+1)&4095);
    const ca=(1-du)*(1-dv),cb=du*(1-dv),cc=(1-du)*dv,cd=du*dv;
    let n=meteo?(meteo[aa]*ca+meteo[ab]*cb+meteo[aa+4096]*cc+meteo[ab+4096]*cd)/255:0;
    const solar=px*-.73+py*.62-pz*.29;
    const light=Math.sqrt(sat(solar*1.35+.06)),haze=Math.pow(1-sat(s/(RAGGIO*Math.sqrt(D))),3);
    const br=(.08+light*1.28)*(1-haze*.8);
    const cloud=n*(.13+.87*light)*(1-.59*haze);
    for(let k=0;k<3;k++){
     let albedo=suolo?(suolo[aa*4+k]*ca+suolo[ab*4+k]*cb+suolo[(aa+4096)*4+k]*cc+suolo[(ab+4096)*4+k]*cd):10;
     p[o+k]=(albedo*(1-.83*n)+(.6+light*.4)*(5+k*k*7))*br+cloud*(215+7*k)+haze*(light*.89+.11)*(126+58*k);
    }
   }
  }
  g.putImageData(img,0,0);
  return true;
 }
 return {sfondo,disegna};
}
