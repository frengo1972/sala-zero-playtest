// Selezione per magnitudine V osservata dalla Terra, non dalla nave.
export const CATALOG_PAGE_SIZE=80;
export const NAKED_EYE_COUNT=6000;
export function nakedEyeIds(stars,count=NAKED_EYE_COUNT){
 return new Set(stars.filter(o=>Number.isFinite(o.mag)).slice().sort((a,b)=>a.mag-b.mag||Number(String(a.id).replace(/^hyg/,''))-Number(String(b.id).replace(/^hyg/,''))).slice(0,count).map(o=>o.id));
}
export function catalogPage(objects,{filter='featured',query='',visibleIds=new Set(),page=0,pageSize=CATALOG_PAGE_SIZE}={}){
 const term=query.trim().toLocaleLowerCase('it-IT');
 let entries=objects.filter(o=>{
  const match=term&&(o.name.toLocaleLowerCase('it-IT').includes(term)||o.id.toLowerCase().includes(term)||(o.hip&&('hip '+o.hip).includes(term))||(o.kind==='star'&&o.con?.toLowerCase()===term));
  if(filter==='naked')return o.kind==='star'&&visibleIds.has(o.id)&&(!term||match);
  if(term)return !!match;
  if(filter==='featured')return o.featured;
  if(filter==='planet')return ['planet','moon','sun','comet'].includes(o.kind);
  return o.kind===filter;
 });
 if(filter==='naked'||(!term&&filter==='star'))entries.sort((a,b)=>a.mag-b.mag||a.name.localeCompare(b.name));
 const total=entries.length,pages=Math.max(1,Math.ceil(total/pageSize));
 const current=Math.min(pages-1,Math.max(0,Math.floor(page)||0)),offset=current*pageSize;
 return {items:entries.slice(offset,offset+pageSize),total,pages,page:current,start:total?offset+1:0,end:Math.min(total,offset+pageSize)};
}
