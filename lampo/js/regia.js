import * as T from './vendor/three.module.js';
import {comandi} from './motore/comandi.js';
import {genera,creaVettori} from './mondo.js';
import {ridotta} from './ridotta.js';
import {vert,frag} from './volume.js';

const $=s=>document.getElementById(s);
const disegni={
 audio:'M11 4 5 9H2v6h3l6 5z M16 9l6 6m0-6-6 6',voce:'M11 4 5 9H2v6h3l6 5z M15 8q5 4 0 8m3-11q8 7 0 14',
 info:'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20M12 11v6m0-10v.4',
 setIcon:'M3 6h4m4 0h10M7 4v4M3 12h12m4 0h2m-6-2v4M3 18h6m4 0h8M9 16v4',
 freccia:'m9 6 6 6-6 6',chiudi:'M5 5l14 14m0-14L5 19',
 piu:'M5 12h14M12 5v14',meno:'M5 12h14',centra:'M5 9V5h4m6 0h4v4m0 6v4h-4m-6 0H5v-4M12 9a3 3 0 1 0 .1 0',
 ripeti:'M4 10a8 8 0 1 1 1 7M4 4v6h6',indietro:'m11 5-9 7 9 7zm10 0-9 7 9 7z',
 camIcon:'M3 7h3l2-3h8l2 3h3v13H3z M12 9a4 4 0 1 0 .1 0',
 play:'M6 4v16l13-8z',pausa:'M8 5v14m8-14v14'
};
function icona(id){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+disegni[id]+'"/></svg>'}
for(const id in disegni)if($(id)){$(id).innerHTML=icona(id);$(id).title=$(id).ariaLabel||''}
$('fine').innerHTML=icona('chiudi');
document.querySelectorAll('dialog a').forEach(e=>{e.target='_blank';e.rel='noopener noreferrer'});
const hud=comandi({dove:'#strumenti',nascondi:'header,#apri,aside,footer,#lenti,#sezione,#velo,#attesa,#ridotta'});
const casi=[
 ['Hiroshima',15,0,1,0,28,0,'6 agosto 1945 · Giappone. Stima storica su uno scenario ricostruito liberamente.'],
 ['Nagasaki',21,0,1,0,24,0,'9 agosto 1945 · Giappone. Osserva il bordo chiaro della nube in vista Da lontano.'],
 ['Bomba Zar',50000,1,3,0,82,0,'30 ottobre 1961 · Novaja Zemlja. Test sovietico da circa 50 megatoni.'],
 ['Baker',23,0,2,2,16,3,'25 luglio 1946 · Bikini. Osserva la colonna d’acqua e la nebbia alla base.'],
 ['Sedan',104,1,3,3,27,3,'6 luglio 1962 · Nevada. Osserva i getti di terra e il cratere.'],
 ['Personalizzato',50,0,0,0,20,0,'Cambia i parametri anche a riproduzione ferma. Gli effetti sono indicativi.']
];
const idx=id=>$(id).selectedIndex;
for(const [nome,p] of casi)$('caso').add(new Option(nome+(nome==='Personalizzato'?'':' · '+equiv(p))));
function equiv(p){return (p>=1000?p/1000:p).toLocaleString('it-IT',{maximumFractionDigits:2})+(p>=1000?' Mt':' kt')}
let t=8.5,direzione=0,anteprima=true,energia,luogo,modo,q,scala,cam=0,yaw=0,tilt=0,zoom=1,dirty=true,last=0;
const canvas=$('mondo'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
if(!gl)$('ridotta').hidden=false;
const ctx=gl?null:canvas.getContext('2d');
const renderer=gl?new T.WebGLRenderer({canvas,context:gl,alpha:false}):null;
if(gl){renderer.setClearColor(0x000000);renderer.outputColorSpace=T.LinearSRGBColorSpace;}
const mondo=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.034,1800);
const rt=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
let seed=113;const rumore=new T.Data3DTexture(Uint8Array.from({length:64**3},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24)),64,64,64);
rumore.format=T.RedFormat;rumore.magFilter=rumore.minFilter=T.LinearFilter;
rumore.wrapR=rumore.wrapT=rumore.wrapS=T.RepeatWrapping;rumore.needsUpdate=true;
const U={};for(const [k,v] of Object.entries({occhio:camera.position,inv:new T.Matrix4(),colore:rt.texture,prof:rt.depthTexture,campo:rumore,passi:54,t,scala:1,modo:0,paese:0,quota:0,attenua:1,orbita:0}))U[k]={value:v};
const schermo=new T.Scene(),lente=new T.OrthographicCamera(-1,1,1,-1,0,1);
schermo.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms:U,depthTest:false,depthWrite:false})));
const muovi=creaVettori(mondo);
let pulisci;
function imposta(i){
 const [,p,tipo,z,m,h,v]=casi[i];
 $('caso').selectedIndex=i;$('tipo').selectedIndex=tipo;$('luogo').selectedIndex=z;
 $('mezzo').selectedIndex=m;$('quota').value=h;$('vettore').selectedIndex=v;
 limiti();$('potenza').value=Math.log10(p)*100;
 energia=p;aggiorna();
}
function limiti(){
 let term=idx('tipo')===1;
 $('potenza').min=term?200:0;$('potenza').max=term?470:270;
}
function aggiorna(){
 let z=idx('luogo');modo=idx('mezzo');q=modo===1?0:+$('quota').value/100;
 if(z!==luogo){pulisci?.();pulisci=genera(mondo,U,z);luogo=z}
 scala=.69+Math.log10(energia+1)*.31;
 $('nota').textContent=casi[idx('caso')][7];
 $('energia').value=equiv(energia);
 $('quotaLabel').hidden=modo===1;
 $('qNome').textContent=modo<2?'Quota scenica':'Profondità scenica';
 $('qVal').value=(modo===0?['Radente','Bassa','Media','Alta','Molto alta']:['Minima','Bassa','Media','Elevata','Molto elevata'])[Math.round(q*4)]+' · '+Math.round(q*100)+'%';
 $('sezione').hidden=modo<2;
 $('strato').textContent=modo===2?'Sezione · mare':'Sezione · terra';
 $('titolo').textContent=(idx('caso')===5?['New York','Baia','Oceano','Deserto'][luogo]:casi[idx('caso')][0])+' · '+equiv(energia);
 $('sotto').textContent=$('tipo').value+' · '+$('mezzo').value;
 for(let [k,x] of Object.entries({scala,modo,quota:q,paese:z,attenua:+$('attenua').checked}))U[k].value=x;
 dirty=true;
}
$('caso').onchange=()=>{imposta(idx('caso'));pausa();t=8.5;anteprima=true;vista(0)};
for(let id of ['luogo','tipo','mezzo','potenza','quota','vettore','attenua']){
 $(id).oninput=()=>{
  if(id!=='attenua')$('caso').selectedIndex=5;
  if(id==='mezzo'||id==='luogo'||id==='vettore'){
   if(id==='mezzo'&&idx('mezzo')>=2)$('vettore').selectedIndex=3;
   if(id==='mezzo'&&idx('mezzo')===2)$('luogo').selectedIndex=2;
   if(id==='mezzo'&&idx('mezzo')===3)$('luogo').selectedIndex=3;
   if(id==='luogo'&&idx('mezzo')>=2)$('mezzo').selectedIndex=idx('luogo')===2?2:idx('luogo')===3?3:0;
   if(id==='vettore'&&idx('vettore')===2&&idx('luogo')===3){$('luogo').selectedIndex=2;if(idx('mezzo')===3)$('mezzo').selectedIndex=2}
   if(idx('luogo')===3&&idx('vettore')===2)$('vettore').selectedIndex=3;
  }
  if(id==='tipo'||id==='potenza'){
   limiti();energia=Math.min(50000,Math.round(10**(+$('potenza').value/100)));
  }
  aggiorna();
 };
}
function pannello(v){$('pannello').hidden=!v;$('apri').setAttribute('aria-expanded',v);if(v)$('pannello').scrollTop=0}
$('apri').onclick=()=>pannello($('pannello').hidden);$('chiudi').onclick=()=>pannello(false);
$('info').onclick=()=>{pausa();pannello(false);$('guida').showModal()};$('fine').onclick=()=>$('guida').close();
function vista(i){cam=i;$('cam').selectedIndex=i;zoom=1;tilt=yaw=0;dirty=true}
$('cam').onchange=()=>{vista(idx('cam'));pannello(false)};
$('centra').onclick=()=>vista(cam);
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function avvicina(f){zoom=clamp(zoom*f,.25,4.7);dirty=true}
$('piu').onclick=()=>avvicina(1.25);$('meno').onclick=()=>avvicina(.8);
canvas.onwheel=e=>{e.preventDefault();avvicina(Math.exp(-e.deltaY*.0012))};
const tocchi=new Map();
function dist(){let [a,b]=tocchi.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{pannello(false);canvas.setPointerCapture(e.pointerId);tocchi.set(e.pointerId,{x:e.clientX,y:e.clientY})};
canvas.onpointerup=canvas.onpointercancel=e=>tocchi.delete(e.pointerId);
canvas.onpointermove=e=>{
 const p=tocchi.get(e.pointerId);if(!p)return;
 const b=tocchi.size===2?dist():0;
 if(tocchi.size===1){yaw-=(e.clientX-p.x)*.006;tilt=clamp(tilt+(e.clientY-p.y)*.005,-1.3,1.3)}
 p.x=e.clientX;p.y=e.clientY;
 if(b>0)avvicina(dist()/b);dirty=true;
};
function pausa(){direzione=0;dirty=true;suono?.suspend()}
function vai(dir){
 if((dir>0&&(anteprima||t>=72))||(dir<0&&t<=-8))t=dir>0?-8:72;
 anteprima=false;direzione=dir;last=performance.now();dirty=true;pannello(false);suono?.resume();
}
function play(){if(direzione)pausa();else {if(anteprima&&cam===0&&idx('vettore')!==3)vista(7);vai(1)}}
function fermo(x){pausa();anteprima=false;t=clamp(x,-8,72)}
$('start').onclick=()=>{t=-8;vista(idx('vettore')!==3?7:0);vai(1)};
$('play').onclick=play;$('indietro').onclick=()=>direzione<0?pausa():vai(-1);
$('ripeti').onclick=()=>{t=-8;vai(1)};$('zero').onclick=()=>fermo(0);
$('tempoSlider').oninput=e=>fermo(+e.target.value);
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||$('guida').open)return;
 if(e.key==='Escape'){pannello(false);return}
 if(e.target.matches('select,input')||e.target.matches('button')&&e.code==='Space'&&e.target.matches(':focus-visible'))return;
 const f={' ':play,r:()=>$('indietro').click(),arrowleft:()=>fermo(t-1),arrowright:()=>fermo(t+1),arrowup:()=>avvicina(1.14),arrowdown:()=>avvicina(.87),a:()=>yaw-=.11,d:()=>yaw+=.11,c:()=>vista((cam+1)%8)}[e.key.toLowerCase()];
 if(f){e.preventDefault();f();dirty=true}
});
let suono,gain,fil;
$('audio').onclick=()=>{
 if(suono){suono.close();suono=null;$('audio').innerHTML=icona('audio');$('audio').ariaLabel='Attiva il suono'}
 else{
  suono=new AudioContext();let n=suono.createBuffer(1,suono.sampleRate*4,suono.sampleRate),d=n.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  let s=suono.createBufferSource();s.buffer=n;s.loop=true;fil=suono.createBiquadFilter();gain=suono.createGain();gain.gain.value=0;
  s.connect(fil).connect(gain).connect(suono.destination);s.start();
  $('audio').innerHTML=icona('voce');$('audio').ariaLabel='Disattiva il suono';
 }
 $('audio').title=$('audio').ariaLabel;dirty=true;
};
function sezione(){
 const g=$('taglio').getContext('2d'),blu=modo===2,y=47+q*140;
 g.fillStyle='#8099ad';g.fillRect(0,0,440,210);
 for(let i=0;i<17;i++){
  g.fillStyle=blu?'hsl(201 56% '+(34-i*1.35)+'%)':'hsl(28 29% '+(38-i*1.43)+'%)';
  g.fillRect(0,37+i*10,440,11);
 }
 const b=Math.max(.0,t);
 g.save();g.beginPath();g.rect(0,37,440,173);g.clip();
 for(let i=0;i<3;i++){
  g.strokeStyle='rgba(254,240,199,'+(1-i*.26)+')';g.lineWidth=2;g.beginPath();g.arc(220,y,Math.max(0,b*29-i*13),0,7);g.stroke();
 }
 let r=3+Math.min(1,b*.8)*scala*(blu?31:21);
 let centro=blu?Math.max(37,y-b*4):y;
 g.fillStyle=blu?'#b8e4ed':'#292328';g.beginPath();g.arc(220,centro,r,0,7);g.fill();
 g.fillStyle='#ffc674';g.beginPath();g.arc(220,y,3+Math.exp(-b)*r*.77,0,7);g.fill();g.restore();
}
function testo(){
 $('tempo').textContent='T '+(t<0?'−':'+')+Math.abs(t).toFixed(2).replace('.',',')+' s';
 $('tempoSlider').value=t;$('tempoSlider').style.setProperty('--pct',(t+8)*1.25+'%');
 let fase=t<0?['Sgancio','Discesa','Lancio','Attesa'][idx('vettore')]:t<.6?'Lampo':t<4?'Espansione':modo>=2&&q>.9?'In profondità':t<16?['Colonna in salita','Colonna in salita','Getto d’acqua','Espulsione'][modo]:t<35?'Dispersione':'Residui';
 $('fase').textContent=(anteprima?'Anteprima':t>=72?'Fine':direzione<0?'Rewind':fase);
 const azione=direzione?'Pausa':anteprima||t>=72?'Avvia':'Riprendi';
 if($('play').ariaLabel!==azione){$('play').ariaLabel=azione;$('play').title=azione;$('play').innerHTML=icona(direzione?'pausa':'play')+'<span>'+azione+'</span>'}
 $('indietro').classList.toggle('on',direzione<0);
 if(modo>=2)sezione();
 const labels=luogo===3?['Dal villaggio','Dalle case']:luogo===2?['Dal mare','Dalla nave']:['Dal ponte','Flotta'];
 for(let i=0;i<2;i++){let el=$('cam').options[5+i];if(el.text!==labels[i])el.text=labels[i]}
}
// Budget ridotto durante il movimento sui dispositivi più lenti.
let ris=.74,frames=0;
const debug=gl?.getExtension('WEBGL_debug_renderer_info');
const software=debug&&/SwiftShader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
function resize(){
 let ratio=Math.min(1.18*devicePixelRatio,Math.sqrt((direzione?(software?87000:770000*ris):1620000)/(innerWidth*innerHeight)),2);
 let w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
 if(rt.width!==w||rt.height!==h){if(gl)renderer.setSize(w,h,false);else{canvas.width=w;canvas.height=h}rt.setSize(w,h)}
 camera.aspect=innerWidth/innerHeight;dirty=true;
}
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pausa()});
function render(){
 resize();testo();U.t.value=t;U.orbita.value=+(cam===3);
 U.passi.value=direzione?(software?16:ris<.65?29:42):67;
 const h=modo===0?q*13:0;
 const soggetto=muovi(t,idx('vettore'),h);
 const a=Math.max(0,t),vp=camera.aspect,basso=vp<.85;
 let y=modo<2?h+scala*(Math.sqrt(a)*2.1+a*.34+1.2):modo===2?7*scala:3*scala;
 if(modo>=2&&q>.7)y=1;
 if(modo===2)y*=Math.exp(-Math.max(0,a-9)*.053);
 let r=Math.max(41,32+y*1.48)*(basso?1.18:1),ang=.29,elev=-.053;
 let target=new T.Vector3(0,y*.72,0);
 if(modo===3)target.y+=1.8;
 if(cam===1){r*=.53;ang=-.64;elev=.26;target.y=y*1.17}
 if(cam===2){r*=1.83;ang=-.45;elev=.37}
 if(cam===3){r=305;ang=.28;elev=.64;target.y=-26}
 if(cam===6){r=luogo===2?27:12;ang=luogo===2?.55:.47;elev=.08;target.y=luogo===2?3:1.75;target.z=luogo===2?0:13}
 if(cam===7&&soggetto&&t<0){
   const b=clamp(-t/1.6,0,1);target.lerp(soggetto.position,b);r+=( (idx('vettore')===2?8:6)-r)*b;ang+=(-.57-ang)*b;elev+=(.23-elev)*b;
  }
 ang+=yaw;elev=clamp(elev+tilt,-.7,1.54);
 let pov=cam===4||cam===5;
 camera.fov=cam===3?55:pov?65:basso?54:44;
 camera.zoom=pov||cam===3?zoom:1;
 if(pov){
  camera.position.set(cam===4?1.5:1.63,cam===4?.36:1.69,cam===4?34:24.5);
  if(luogo>=2)camera.position.y=cam===4?.38:2.1;
  if(luogo===0&&cam===4)camera.position.set(1.5,1.94,31);
  target.set(camera.position.x+Math.sin(-yaw)*20, camera.position.y+20*Math.tan(clamp(.15-tilt,-1.4,1.4)),camera.position.z-Math.cos(yaw)*20);
 }else{
  if(cam!==3)r/=zoom;
  camera.position.setFromSphericalCoords(r,Math.PI/2-elev,ang).add(target);
  const limite=luogo===0?4.7:luogo===1||luogo===3?1.8:1.55;
  camera.position.y=Math.max(cam===7&&t<0?1.25:limite,camera.position.y);
 }
 camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 U.inv.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
 if(gl){renderer.setRenderTarget(rt);renderer.render(mondo,camera);
 renderer.setRenderTarget(null);renderer.render(schermo,lente)}else ridotta(ctx,camera,t,modo,luogo,scala,q,cam,idx('vettore'),soggetto,$('attenua').checked);
 if(suono){
  let vol=t<0?.075:t<.36?.04:.24*Math.exp(-a*.085)+.58*Math.exp(-(a-.36)*1.65);
  gain.gain.setTargetAtTime(direzione?vol:0,suono.currentTime,.042);
  fil.frequency.value=t<0?420:88+235*Math.exp(-a*.57);
 }
 dirty=false;$('attesa').hidden=true;
}
function ciclo(now){
 let dt=Math.max(0,now-last);last=now;
 if(direzione){
  if(++frames%9===0){if(dt>37)ris=Math.max(.23,ris*.76);else if(dt<20)ris=Math.min(1,ris*1.1)}
  t=clamp(t+Math.min(.32,dt*.001)*direzione*(+$('vel').value),-8,72);
  if(t===72&&direzione>0||t===-8&&direzione<0)pausa();
  dirty=true;
 }
 if(dirty)render();
 requestAnimationFrame(ciclo);
}
canvas.addEventListener('webglcontextrestored',()=>{dirty=true});
imposta(5);requestAnimationFrame(ciclo);