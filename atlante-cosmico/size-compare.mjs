import {comparisons} from './compact.mjs?v=0.1.7';
import {bindPointers,wheelPixels} from './navigation.mjs?v=0.1.7';
import {makeSizeVisual} from './size-visual.mjs?v=0.1.7';
import {solarInfo,buildInfo} from './object-info.mjs?v=0.1.11';
const $=id=>document.getElementById(id);
const fmt=new Intl.NumberFormat('it-IT',{maximumSignificantDigits:5});
const sci=new Intl.NumberFormat('it-IT',{notation:'scientific',maximumSignificantDigits:4});
const num=x=>x>1e8||x<.001?sci.format(x):fmt.format(x);
const earth=comparisons.find(r=>r[0]==='earth')[2];
const profiles={
 solar:['moon',...Object.keys(solarInfo),'sun'],giants:['jupiter','sun','betelgeuse'],compact:['psrj0030','psrj0740','gaiabh1','cygx1','earth'],
 holes:comparisons.filter(x=>x[4].includes('Schwarzschild')).map(x=>x[0]),all:comparisons.map(x=>x[0])
};
const ordered=comparisons.toSorted?.((a,b)=>a[2]-b[2])||[...comparisons].sort((a,b)=>a[2]-b[2]);
const rows=new Map(comparisons.map(r=>[r[0],r]));
const isHole=r=>r?.[4].includes('Schwarzschild');
const n=(name,txt)=>{const a=document.createElement(name);if(txt)a.textContent=txt;return a};
const link=(text,url)=>{const a=n('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
export function layoutSizes(rows){
 const sorted=[...rows].sort((a,b)=>a[2]-b[2]);let x=0,previous=0;
 const parts=sorted.map(row=>{
   if(previous>0)x+=.17*Math.min(previous,row[2]);
   const center=x+row[2]/2;x+=row[2];previous=row[2];return {row,center};
 });
 return {parts,span:Math.max(1,x)};
}
export function bindSizeCompare(pause,{textures,findObject,formatDistance,pointAt}){
 const panel=$('sizeView'),canvas=$('sizeCanvas'),card=$('sizeDetail'),work=$('sizeWork');
 const ctx=canvas.getContext('2d'),cardCanvas=$('objectPreview'),cardCtx=cardCanvas.getContext('2d');
 const paint=makeSizeVisual(textures),checks=$('sizeChecks'),body=$('sizeTableBody');
 let active=new Set(profiles.all),focus='earth',factor=1,offset=0,mode='linear',layout,frameId=0,lastPaint=-1,hit=[],currentCard=null,origin=null,entry=null;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const size=()=>({w:Math.max(1,canvas.clientWidth),h:Math.max(1,canvas.clientHeight)});
 const visible=(id,yes)=>$(id).hidden=!yes;
 function zoomBase(w,h){return Math.min(w*.86/layout.span,h*.70/(layout.parts.at(-1)?.row[2]||1))}
 function updateCount(){
   $('sizeCount').textContent=active.size+' / '+comparisons.length+' oggetti';
   $('sizeStatus').textContent=mode==='linear'?(factor===1?'Stessa scala · le tacche indicano gli oggetti sotto un pixel.':'Stessa scala · zoom ×'+num(factor)):'Scala logaritmica · le tacche non sono dischi in scala.';
 }
 function refresh(){
   const selected=ordered.filter(x=>active.has(x[0]));
   if(!active.has(focus))focus=selected[0]?.[0]||'';
   layout=layoutSizes(selected);
   const dropdown=$('sizeFocus');dropdown.replaceChildren(...selected.map(row=>{const el=n('option',row[1]);el.value=row[0];return el}));dropdown.value=focus;
   for(const node of checks.querySelectorAll('input'))node.checked=active.has(node.value);
   body.replaceChildren(...selected.map(([id,name,d,color,what,source])=>{
     const tr=n('tr');tr.dataset.id=id;
     const th=n('th');th.scope='row';const open=n('button',name);open.type='button';open.style.setProperty('--swatch',color);open.setAttribute('aria-label','Scheda: '+name);open.onclick=()=>openCard(id,open);th.append(open);
     const value=n('td',num(d)+' km'),multiple=n('td',num(d/earth)+'×');
     const kind=n('td');kind.append(link(isHole(rows.get(id))?'Orizzonte':what.includes('stim')||what.includes('Stima')?'Stima':'Fonte',source));
     tr.append(th,value,multiple,kind);return tr;
   }));
   if(!selected.length){const tr=n('tr'),td=n('td','Nessun oggetto selezionato. Cambia gruppo o apri «Scegli oggetti».');td.colSpan=4;tr.append(td);body.append(tr)}
   updateCount();draw(0);
 }
 function prepare(c,context,w,h){
   const ratio=Math.min(devicePixelRatio||1,2),cw=Math.round(w*ratio),ch=Math.round(h*ratio);
   if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}
   context.setTransform(ratio,0,0,ratio,0,0);context.clearRect(0,0,w,h);
 }
 function draw(t){
   if(panel.hidden||work.hidden||!ctx||!layout||canvas.clientWidth<2)return;
   hit=[];const {parts,span}=layout,{w,h}=size(),mid=h*.46;
   prepare(canvas,ctx,w,h);ctx.fillStyle='#070e1b';ctx.fillRect(0,0,w,h);
   ctx.font='12px system-ui';ctx.textAlign='center';
   if(!parts.length){ctx.fillStyle='#d5e5f7';ctx.fillText('Seleziona almeno un oggetto',w/2,mid);return}
   ctx.strokeStyle='#263a56';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,mid);ctx.lineTo(w,mid);ctx.stroke();
   if(mode==='linear'){
     const anchor=factor===1?span*.5:(parts.find(p=>p.row[0]===focus)?.center??span*.5),scale=zoomBase(w,h)*factor;
     for(const {row,center} of parts){
       const [id,label,diam,color]=row,x=w/2+(center-anchor)*scale+offset,r=diam*scale/2;
       if(x+r*(id==='saturn'?2.2:1)<0||x-r*(id==='saturn'?2.2:1)>w)continue;
       hit.push({id,x,y:mid,r:Math.max(10,r),tick:r<.5});
       if(r<.5){ctx.fillStyle=color;ctx.fillRect(x-1,mid+10,2,6);continue}
       paint(ctx,id,color,x,mid,r,t,isHole(row));
       if(id===focus&&r>.5){ctx.beginPath();ctx.arc(x,mid,r,0,2*Math.PI);ctx.strokeStyle='#e5f1ff88';ctx.lineWidth=1;ctx.stroke()}
       if(r>22&&x>30&&x<w-30){const y=Math.min(h-43,mid+r+17);ctx.fillStyle='#dfedff';ctx.fillText(label,x,y,Math.max(15,Math.min(w-8,r*3)))}
     }
     const magnitude=10**Math.floor(Math.log10(Math.max(1e-20,110/scale)));
     const step=(magnitude*5<=140/scale?5:magnitude*2<=140/scale?2:1)*magnitude;
     ctx.lineWidth=2;ctx.strokeStyle='#dee9ff';ctx.beginPath();ctx.moveTo(16,h-28);ctx.lineTo(16+step*scale,h-28);ctx.stroke();
     ctx.fillStyle='#dee9ff';ctx.textAlign='left';ctx.fillText(num(step)+' km',16,h-9);
   }else{
     const min=Math.log10(parts[0].row[2]),span=Math.log10(parts.at(-1).row[2])-min||1;
     for(const {row} of parts){
       const [id,_label,d,color]=row,x=28+(w-56)*(Math.log10(d)-min)/span;
       hit.push({id,x,y:mid,r:12,tick:true});
       ctx.beginPath();ctx.moveTo(x,mid-13);ctx.lineTo(x,mid+13);ctx.strokeStyle=color;ctx.lineWidth=id===focus?4:2;ctx.stroke();
     }
     ctx.fillStyle='#d5e5f7';ctx.fillText('Asse logaritmico',w/2,h-16);
   }
 }
 function drawCard(t){
   if(!cardCtx||!currentCard||card.hidden)return;
   const w=cardCanvas.clientWidth,h=cardCanvas.clientHeight;if(!w||!h)return;
   prepare(cardCanvas,cardCtx,w,h);
   const {row}=currentCard;
   if(row)paint(cardCtx,row[0],row[3],w*.5,h*.5,Math.min(w,h)*(row[0]==='saturn'?.21:.35),t,isHole(row));
   else{cardCtx.fillStyle='#b9ccdf';cardCtx.textAlign='center';cardCtx.font='13px system-ui';cardCtx.fillText('Modello disponibile nell’Atlante',w*.5,h*.5,Math.max(10,w-12));}
 }
 function animate(now){
   if(panel.hidden){frameId=0;return;}
   if(now-lastPaint>69){const t=reduced.matches?0:now/1000;draw(t);drawCard(t);lastPaint=now;}
   frameId=requestAnimationFrame(animate);
 }
 function goView(){
   currentCard=null;visible('sizeDetail',false);visible('sizeTools',true);visible('sizeWork',true);visible('sizeBottom',true);
   $('sizeTitle').textContent='Dimensioni';$('sizeClose').textContent='← Atlante';$('sizeShowList').hidden=false;$('sizeShowList').textContent=panel.classList.contains('size-list-only')?'Confronto':'Elenco';
 }
 function show(el){
   if(!panel.hidden)return;
   entry=el;pause();panel.hidden=false;document.body.classList.add('size-screen-open');
   for(const c of document.body.children)if(c!==panel&&c.tagName!=='SCRIPT')c.inert=true;
   goView();refresh();$('sizeClose').focus();if(!frameId)frameId=requestAnimationFrame(animate);
 }
 function close(){
   if(panel.hidden)return;
   panel.hidden=true;document.body.classList.remove('size-screen-open');
   for(const c of document.body.children)if(c!==panel&&c.tagName!=='SCRIPT')c.inert=false;
   currentCard=null;if(frameId){cancelAnimationFrame(frameId);frameId=0}entry?.focus();
 }
 function back(){
   if(!currentCard||currentCard.fromAtlas){close();return;}
   goView();(origin?.isConnected?origin:$('sizeShowList')).focus();
 }
 function openCard(id,trigger,explicit){
   const fromAtlas=panel.hidden,row=rows.get(id),o=explicit||findObject(id);
   const info=buildInfo(row,o,formatDistance);if(!info)return;
   if(fromAtlas)show(trigger);
   origin=trigger;currentCard={row,info,fromAtlas};visible('sizeTools',false);visible('sizeWork',false);visible('sizeBottom',false);visible('sizeDetail',true);
   $('sizeShowList').hidden=fromAtlas;$('sizeShowList').textContent='Elenco';
   $('sizeTitle').textContent=info.name;$('sizeClose').textContent=fromAtlas?'← Atlante':'← Indietro';$('cardReturn').textContent=fromAtlas?'Torna all’Atlante':'Torna al confronto';
   $('cardVisualNote').textContent=isHole(row)?'Contorno dell’orizzonte in scala. Non è il disco luminoso né una fotografia.':row?'Superficie con illuminazione fissa e rotazione accelerata.':'Puoi osservare questo oggetto nella scena principale.';
   $('cardType').textContent=info.type;$('cardDesc').textContent=info.desc;$('cardNote').textContent=info.note||'';
   $('cardFacts').replaceChildren(...[
     ...(row?[['Diametro usato nel confronto',num(row[2])+' km'],['Rispetto alla Terra',num(row[2]/earth)+'×'],['Misura',row[4]]]:[]),...info.attrs
   ].map(([label,val])=>{const div=n('div');div.append(n('dt',label),n('dd',val));return div}));
   const sources=$('cardSources');sources.replaceChildren();
   if(info.primary)sources.append(link('Approfondisci alla fonte ↗',info.primary));
   if(row?.[5]&&row[5]!==info.primary)sources.append(link('Fonte della misura ↗',row[5]));
   const imgBox=$('cardPhoto');imgBox.replaceChildren();imgBox.hidden=!info.photo;
   if(info.photo){
     const [url,label,page,credit]=info.photo,img=n('img'),caption=n('figcaption');
     img.alt=label;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
     img.onerror=()=>{img.hidden=true;caption.textContent=label+' · ';caption.append(link('Apri l’immagine alla fonte ↗',page))};
     caption.append(document.createTextNode(label+' · '+(credit?credit+' · ':'')),link('Immagine originale e crediti ↗',page));
     imgBox.append(img,caption);img.src=url;
   }
   $('cardPoint').hidden=!o;$('cardPoint').onclick=()=>{close();pointAt(o)};
   $('sizeDetail').scrollTop=0;$('sizeClose').focus();
 }
 function fitOne(){
   if(!focus||!layout)return;
   const row=rows.get(focus),{w,h}=size();if(w<2||h<2)return;
   factor=Math.max(1,(Math.min(h*.60,w*(focus==='saturn'?.38:.70))/row[2])/zoomBase(w,h));offset=0;mode='linear';$('sizeMode').value=mode;updateCount();draw(0);
 }
 function zoom(mult){if(mode!=='linear')return;offset*=mult;factor=Math.max(1,Math.min(1e12,factor*mult));if(factor===1)offset=0;updateCount();draw(0)}
 for(const row of ordered){const [id,label]=row,item=n('label'),check=n('input');check.type='checkbox';check.value=id;check.onchange=()=>{if(check.checked)active.add(id);else active.delete(id);factor=1;offset=0;refresh()};item.append(check,document.createTextNode(label));checks.append(item)}
 $('openSizes').onclick=()=>{panel.classList.remove('size-list-only');$('sizeShowList').textContent='Elenco';show($('openSizes'))};
 $('sizeClose').onclick=back;$('sizeBack').onclick=close;$('cardReturn').onclick=back;
 $('sizeShowList').onclick=()=>{if(currentCard){goView();panel.classList.add('size-list-only')}else panel.classList.toggle('size-list-only');const on=panel.classList.contains('size-list-only');$('sizeShowList').textContent=on?'Confronto':'Elenco';if(on)$('sizeList').focus();draw(0)};
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();back()}});
 $('sizePreset').onchange=e=>{active=new Set(profiles[e.target.value]);focus=active.has('earth')?'earth':ordered.find(r=>active.has(r[0]))?.[0];factor=1;offset=0;refresh()};
 $('sizeMode').onchange=e=>{mode=e.target.value;updateCount();draw(0)};
 $('sizeFocus').onchange=e=>{focus=e.target.value;panel.classList.remove('size-list-only');$('sizeShowList').textContent='Elenco';fitOne()};
 $('sizeFit').onclick=()=>{factor=1;offset=0;mode='linear';$('sizeMode').value=mode;updateCount();draw(0)};
 $('sizeObjectFit').onclick=fitOne;$('sizePlus').onclick=()=>zoom(2);$('sizeMinus').onclick=()=>zoom(.5);
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-Math.max(-650,Math.min(650,wheelPixels(e,canvas.clientHeight)))*.002))},{passive:false});
 bindPointers(canvas,{drag(dx){if(mode==='linear'){offset+=dx;draw(0)}},pinch(ratio){zoom(ratio)},tap(x,y){
   const box=canvas.getBoundingClientRect();x-=box.left;y-=box.top;
   const p=hit.filter(p=>Math.hypot(x-p.x,y-p.y-(p.tick?7:0))<p.r).sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y))[0];
   if(p)openCard(p.id,canvas);
 }});
 refresh();
 return o=>{if(o)openCard((/betelgeuse/i.test(o.name)?'betelgeuse':o.id),$('destinationDetails'),o)};
}
