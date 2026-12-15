// Figure di costellazioni: direzioni equatoriali delle stelle, indipendenti dalla loro distanza.
const xyz=o=>Array.isArray(o.pos)?o.pos:[o.pos.x,o.pos.y,o.pos.z];
const normalized=a=>{const d=Math.hypot(...a);return d>0?a.map(v=>v/d):[1,0,0]};
export function buildConstellationSky(figures,hipStars){
 const groups=new Map(),pairs=[];
 for(const [code,name,edges]of figures){
  const members=new Map();
  for(const [a,b]of edges){const x=hipStars.get(a),y=hipStars.get(b);if(x&&y){pairs.push([x,y,code]);members.set(a,x);members.set(b,y)}}
  const stars=[...members.values()].sort((a,b)=>a.mag-b.mag);
  if(!stars.length)continue;
  const center=normalized(stars.reduce((sum,o)=>{const p=normalized(xyz(o));return sum.map((v,i)=>v+p[i])},[0,0,0]));
  groups.set(code,{name,members:stars,ids:new Set(stars.map(o=>o.id)),center});
 }
 return {groups,pairs};
}
export function aboveOrEnabled(altitudeCos,includeBelow){return includeBelow||altitudeCos>=0;}
// Esclude i bordi dello schermo: restituisce solo il tratto del vero orizzonte.
export function horizonSegments(polygon,w,h){
 const edges=[],epsilon=1e-5;
 const border=(a,b)=>Math.abs(a[0])<epsilon&&Math.abs(b[0])<epsilon||Math.abs(a[1])<epsilon&&Math.abs(b[1])<epsilon||Math.abs(a[0]-w)<epsilon&&Math.abs(b[0]-w)<epsilon||Math.abs(a[1]-h)<epsilon&&Math.abs(b[1]-h)<epsilon;
 for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length];if(!border(a,b))edges.push([a,b])}
 return edges;
}
