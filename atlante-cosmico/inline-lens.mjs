import {createLens} from './lente-orizzonte.mjs?v=0.1.13';
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const flip=([x,y,z])=>[x,z,-y]; // right-handed Z-up Atlas → Y-up Orizzonte

// ROI expressed in the Atlas viewport, tested without DOM or renderer.
export function lensFrame(position,basis,objects,w,h,tanV,prior=''){
 if(!(w>0&&h>0&&tanV>0))return null;
 let best=null;
 for(const o of objects){
   if(!(o.radius>0))continue;
   const c=o.pos, delta=[(c.x-position.x)/o.radius,(c.y-position.y)/o.radius,(c.z-position.z)/o.radius];
   const dist=Math.hypot(...delta),sticky=o.id===prior;
   if(!(dist>1.08&&dist<(sticky?145:120)))continue;
   const depth=dot(delta,basis.f);
   if(!(depth>0))continue;
   const scale=h/(2*tanV*depth),shadow=2.6*scale;
   if(shadow<(sticky?5:7))continue;
   const cx=w/2+dot(delta,basis.r)*scale,cy=h/2-dot(delta,basis.u)*scale;
   if(cx<0||cx>w||cy<0||cy>h)continue;
   const radius=clamp(scale*18,23,Math.max(w,h)*1.6);
   const fit=clamp((1-dist/(sticky?145:120))*4,0,1);
   if(best&&shadow<=best.shadow*1.015)continue;
   const left=Math.max(0,Math.floor(cx-radius)),top=Math.max(0,Math.floor(cy-radius));
   const width=Math.min(w,Math.ceil(cx+radius))-left,height=Math.min(h,Math.ceil(cy+radius))-top,min=Math.min(width,height);
   if(min<2)continue;
   best={id:o.id,name:o.name,disk:o.diskDefault,dist,shadow,fit,left,top,width,height,
     x:cx-left,y:cy-top,radius,
     camera:{p:flip(delta.map(n=>-n)),r:flip(basis.r),u:flip(basis.u),f:flip(basis.f)},
     tan:tanV*min/h,offset:[(w-2*(left+width/2))/min,(2*(top+height/2)-h)/min]};
 }
 return best;
}
export function attachInlineLens(canvas,status,onEnabled) {
 let renderer=null,active='',lastDraw=-Infinity,lastKey='',failed=false;
 function hide(){
   if(canvas)canvas.hidden=true;
   if(status)status.hidden=true;
   active='';lastKey='';lastDraw=-Infinity;
   return '';
 }
 function draw(now,position,basis,objects,w,h,tanV){
   if(failed||!onEnabled())return hide();
   const fit=lensFrame(position,basis,objects,w,h,tanV,active);
   if(!fit)return hide();
   if(!renderer){
     try{renderer=createLens(canvas);canvas=renderer.canvas;}
     catch{failed=true;return hide()}
   }
   const newTarget=active!==fit.id,delay=renderer.mode==='Canvas2D'?145:38;
   if(!newTarget&&now-lastDraw<delay)return active;
   const movingKey=[fit.id,fit.left,fit.top,fit.width,fit.height,...fit.camera.p,...fit.camera.f,...fit.camera.r,fit.tan,...fit.offset]
      .map(x=>typeof x==='number'?Math.round(x*1e5):x).join('|');
   if(!newTarget&&renderer.mode==='Canvas2D'&&lastKey===movingKey)return active;
   const k=canvas.style;
   k.left=fit.left+'px';k.top=fit.top+'px';k.width=fit.width+'px';k.height=fit.height+'px';
   k.setProperty('--lens-x',fit.x+'px');k.setProperty('--lens-y',fit.y+'px');
   k.setProperty('--lens-core',fit.radius*.70+'px');k.setProperty('--lens-edge',fit.radius+'px');
   // The synthetic lens background is feathered into the catalog sky around the local ROI.
   k.opacity=String(clamp(fit.fit+.34,.5,1));canvas.hidden=false;
   try{
     if(!renderer.render({camera:fit.camera,tan:fit.tan,offset:fit.offset,disk:fit.disk,grid:false,
         time:now*.001,maxWidth:renderer.mode==='Canvas2D'?142:620,maxPixels:renderer.mode==='Canvas2D'?13500:260000}))return hide();
   }catch{failed=true;return hide()}
   if(newTarget){status.textContent='Lente attiva · '+fit.name;status.hidden=false}
   active=fit.id;lastDraw=now;lastKey=movingKey;
   return active;
 }
 return {draw,hide,get active(){return active}};
}
