import {createLens} from './lente-orizzonte.mjs?v=0.1.13';
import {bindPointers,wheelPixels} from './navigation.mjs?v=0.1.7';
import {SCHWARZSCHILD_KM_PER_SOLAR_MASS} from './compact.mjs?v=0.1.7';
const $=id=>document.getElementById(id);
const fmt=new Intl.NumberFormat('it-IT',{maximumSignificantDigits:5});
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
export function bindLens(getTarget,pause){
 const view=$('lensView');let renderer=null,pending=0,scene=null,last=0;
 const reset=()=>{scene={yaw:.6,pitch:.25,distance:20,time:0,disk:$('lensDisk').checked,grid:$('lensGrid').checked};last=performance.now()};
 function draw(now){
   pending=0;if(!view.open||!renderer)return;
   if(renderer.mode==='WebGL2')scene.time+=Math.min(.1,(now-last)/1000);
   last=now;renderer.render(scene);
   $('lensDistance').textContent=fmt.format(scene.distance)+' rₛ';
   if(renderer.mode==='WebGL2'&&scene.disk&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)queue();
 }
 function queue(){if(!pending)pending=requestAnimationFrame(draw)}
 function rotate(dx,dy){scene.yaw-=dx*.007;scene.pitch=clamp(scene.pitch+dy*.007,-1.47,1.47);queue()}
 function zoom(factor){scene.distance=clamp(scene.distance*factor,4.2,90);queue()}
 function attachCanvas(canvas){
   bindPointers(canvas,{drag:rotate,pinch:f=>zoom(1/f)});
   canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(wheelPixels(e,canvas.clientHeight),-650,650)*.0019))},{passive:false});
   canvas.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();rotate(e.key==='ArrowLeft'?-22:22,0)}
    else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();rotate(0,e.key==='ArrowUp'?-22:22)}
    else if(e.key==='+'||e.key==='='){e.preventDefault();zoom(.82)}
    else if(e.key==='-'){e.preventDefault();zoom(1.22)}
   });
 }
 $('horizonLink').onclick=()=>{
   const object=getTarget();if(object?.kind!=='blackhole'||view.open)return;
   pause();$('lensTitle').textContent=object.name;
   $('lensMass').textContent=fmt.format(object.mass)+' M☉ · diametro dell’orizzonte ≈ '+fmt.format(object.mass*2*SCHWARZSCHILD_KM_PER_SOLAR_MASS)+' km';
   $('lensDisk').checked=!!object.diskDefault;$('lensGrid').checked=false;
   $('lensSource').href=object.source;
   $('lensModelNote').textContent=object.diskDefault?'Disco e cielo sono illustrativi, non una fotografia di questo oggetto.':'Per questo modello non viene mostrato un disco di default. Puoi attivarne uno ipotetico.';
   view.showModal();reset();
   try{if(!renderer){renderer=createLens($('lensCanvas'));attachCanvas(renderer.canvas)}$('lensMode').textContent=renderer.mode==='WebGL2'?'WebGL2 · raggi di Orizzonte':'Canvas · raggi calcolati a risoluzione ridotta';queue()}
   catch{$('lensMode').textContent='Renderer non disponibile su questo dispositivo. È possibile aprire Orizzonte dal link.'}
 };
 $('lensClose').onclick=()=>view.close();
 $('lensDisk').onchange=()=>{if(scene){scene.disk=$('lensDisk').checked;queue()}};
 $('lensGrid').onchange=()=>{if(scene){scene.grid=$('lensGrid').checked;queue()}};
 $('lensIn').onclick=()=>zoom(.82);$('lensOut').onclick=()=>zoom(1.22);
 $('lensReset').onclick=()=>{reset();queue()};
 view.addEventListener('close',()=>{if(pending)cancelAnimationFrame(pending);pending=0;$('horizonLink').focus()});
 window.addEventListener('resize',()=>{if(view.open)queue()});
}
