const D=Math.PI/180,T=Math.PI*2;
const wrap=x=>((x%T)+T)%T;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const sidereal=(ms,lon=0)=>wrap((18.697375+24.065709824279*(ms/86400000+2440587.5-2451545))*T/24+lon*D);
export function observerBasis(ms,lat,lon){
 const a=sidereal(ms,lon),p=lat*D,c=Math.cos(p),s=Math.sin(p),x=Math.cos(a),y=Math.sin(a);
 return {north:[-s*x,-s*y,c],east:[-y,x,0],up:[c*x,c*y,s]};
}
export function localDirection(b,az,el){
 return b.north.map((n,i)=>n*Math.cos(az)*Math.cos(el)+b.east[i]*Math.sin(az)*Math.cos(el)+b.up[i]*Math.sin(el));
}
export function altitudeAzimuth(b,d){
 return {az:wrap(Math.atan2(dot(d,b.east),dot(d,b.north))),el:Math.asin(Math.max(-1,Math.min(1,dot(d,b.up))))};
}
// Clip the viewport to the hemisphere below the local horizon. Screen rays are not
// normalized: the sign of their scalar product with zenith is unchanged.
export function groundPolygon(w,h,tan,camera,zenith){
 const f=(x,y)=>dot(camera.f,zenith)+dot(camera.r,zenith)*(x-w/2)*2*tan/h-dot(camera.u,zenith)*(y-h/2)*2*tan/h;
 const points=[[0,0],[w,0],[w,h],[0,h]], out=[];
 for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],u=f(...a),v=f(...b);if(u<=0)out.push(a);if((u>0)!==(v>0)){const t=u/(u-v);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}
 return out;
}
