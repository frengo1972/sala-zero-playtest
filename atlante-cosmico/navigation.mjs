// Exponential approach in display time; the cruise clock still uses the drive's time convention.
export function approachStep(remaining,speed,dt,epsilon,rate=4){
 if(!(remaining>0))return 0;
 if(!(speed>0&&dt>0))return 0;
 const boundary=speed/rate;
 const cruise=Math.min(dt,Math.max(0,(remaining-boundary)/speed));
 const rest=remaining-cruise*speed;
 let near=rest*-Math.expm1(-rate*(dt-cruise));
 if(rest-near<=epsilon && remaining<=speed*dt+epsilon) return remaining;
 return Math.min(remaining,remaining-rest+near);
}
// Earliest intersection of a forward ray with a spherical arrival boundary.
export function entryDistance(x,y,z,dx,dy,dz,r){
 const length=Math.hypot(x,y,z);
 if(!(length>r))return Infinity;
 const along=x*dx+y*dy+z*dz;
 if(!(along>0))return Infinity;
 const miss=Math.hypot(y*dz-z*dy,z*dx-x*dz,x*dy-y*dx);
 if(miss>r)return Infinity;
 return Math.max(0,along-Math.sqrt(Math.max(0,(r-miss)*(r+miss))));
}
export const damp=(dt,rate)=>-Math.expm1(-Math.max(0,dt)*rate);

export function wheelPixels(event,pageHeight){
 return event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?pageHeight:1);
}
// Shared pointer state for mouse, touch and pen; a pinch never becomes a tap or sudden drag.
export function bindPointers(surface,handlers){
 const pointers=new Map();
 let tap=null;
 const pt=e=>({x:e.clientX,y:e.clientY});
 const pair=()=>{
   const [a,b]=pointers.values();
   return a&&b?{span:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}:null;
 };
 surface.onpointerdown=e=>{
   if(e.pointerType==='mouse'&&e.button!==0)return;
   surface.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,pt(e));
   tap=pointers.size===1?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
 };
 surface.onpointermove=e=>{
   const prior=pointers.get(e.pointerId);
   if(!prior)return;
   const before=pair(),next=pt(e);
   pointers.set(e.pointerId,next);
   const dx=next.x-prior.x,dy=next.y-prior.y;
   if(tap&&Math.hypot(next.x-tap.x,next.y-tap.y)>5)tap=null;
   if(before){const after=pair();if(before.span>=4&&after.span>=4)handlers.pinch?.(after.span/before.span,after.x,after.y,after.x-before.x,after.y-before.y)}
   else handlers.drag?.(dx,dy,e);
 };
 const end=(e,cancelled)=>{
   if(!pointers.has(e.pointerId))return;
   const canTap=!cancelled&&pointers.size===1&&tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<5;
   pointers.delete(e.pointerId);tap=null;
   if(canTap)handlers.tap?.(e.clientX,e.clientY,e);
 };
 surface.onpointerup=e=>end(e,false);
 surface.onpointercancel=surface.onlostpointercapture=e=>end(e,true);
}
