import {comandi} from './comandi.js'
const $=id=>document.getElementById(id), canvas=document.querySelector('canvas'),c=canvas.getContext('2d'),
 site=$('site'),mode=$('mode'),view=$('view'),{sin,cos,exp,min,max,sqrt,floor,PI}=Math
const scenes=[
 [0,350,59,.071,'Wolfgang Moroder','Naples_from_the_Castello_Sant_Elmo_with_Abbazia_San_Martino_the_port_and_the_Vesuv.jpg'],
 [5,451,88,.23,'Carsten Steger','Aerial_image_of_Stromboli_(view_from_the_northeast).jpg'],
 [3,370,61,.062,'BenAveling','Mt_Etna_and_Catania1.jpg'],
 [10,384,172,.081,'Michele Pizza','Panorama_con_Cratere_degli_Astroni.jpg'],
 [2,265,128,.10,'Qfl247','Pompeii%26Vesuvius.JPG']]
for(let [n,x,y,s,a,f] of scenes){
 const l=n===0||n===2?'3.0':'4.0'
 $('credits').innerHTML+='<p><a href="https://commons.wikimedia.org/wiki/File:'+f+'">'+a+'</a> · '+n+'.webp · <a href="https://creativecommons.org/licenses/by-sa/'+l+'/">CC BY-SA '+l+'</a></p>'
}
const types={
 p:['Pliniana','Una colonna sostenuta si espande a ombrello in quota. Dopo la crescita, una parte collassa e alimenta correnti piroclastiche.'],
 s:['Subpliniana','Colonna meno alta e minore portata. Osserva la deriva della cenere e le correnti lungo i versanti.'],
 b:['Stromboliana','Impulsi separati lanciano brandelli incandescenti. La gravità li riporta verso il pendio. Gli intervalli sono abbreviati.'],
 f:['Fontana di lava','Il getto continuo di brandelli incandescenti alimenta colate. Aumenta la velocità di uscita e confronta le altezze.'],
 l:['Effusiva','La lava si divide in più rami. La velocità dipende da spessore e viscosità. Cambia la viscosità e riparti per confrontare i fronti.'],
 m:['Freatomagmatica','Il contatto magma-acqua frammenta il magma. Impulsi di cenere e vapore producono una nube radente. Bocca ipotetica nella caldera, vista degli Astroni.'],
 v:['Fumarole','Vapore disperso dal vento. È degassamento, senza eruzione. Posizione illustrativa.'],
 o:['Solo paesaggio','Panorama di riferimento senza effetti eruttivi. Porta la luce al 100% per osservare i colori della foto.']}
let tab=0,i=0,k='p',t=0,run=true,rate=1,zoom=1,dx=0,dy=0,W,H,S,photo,sky,drag,dirty=true
const val=id=>+$(id).value,clamp=(x,a=0,b=1)=>max(a,min(x,b))
function scene(){
 i=site.selectedIndex||tab;view.hidden=site.selectedIndex!==0;view.textContent=(tab?'Pompei':'Napoli')+' ⇄'
 mode.replaceChildren(...[...'psbo bflo flbo mvo'.split(' ')[site.selectedIndex]].map(j=>new Option(types[j][0],j)))
 const img=new Image();photo=img
 img.onload=()=>{
 if(photo!==img)return
 sky=document.createElement('canvas');sky.width=9;sky.height=1
 sky.getContext('2d').drawImage(img,0,0,img.width,5,0,0,9,1)
 dirty=true}
 img.src=scenes[i][0]+'.webp';resetCam();change()
}
function change(){
 k=mode.value;t=({p:630,s:300,b:2,f:12,l:28,m:14,v:65,o:0})[k];run=true
 $('desc').textContent=types[k][1];$('viscLabel').hidden=!'fl'.includes(k)
 $('play').textContent='Pausa';dirty=true
}
function resetCam(){zoom=1;dx=dy=0;dirty=true}
function magnify(m){zoom=clamp(zoom*m,1,5);dirty=true}
$('plus').onclick=()=>magnify(1.3);$('minus').onclick=()=>magnify(1/1.3);$('center').onclick=resetCam
site.onchange=scene;mode.onchange=change;view.onclick=()=>{tab=4-tab;scene()}
$('restart').onclick=()=>{change();t=0}
$('play').onclick=()=>{run=!run;$('play').textContent=run?'Pausa':'Riprendi'}
$('speed').onclick=()=>{rate=rate===1?5:rate===5?30:rate===30?.25:1;$('speed').textContent=rate+'×'}
$('info').onclick=()=>$('guide').showModal();$('params').onclick=()=>$('settings').showModal()
document.querySelectorAll('dialog>button:first-child').forEach(b=>b.onclick=()=>b.parentNode.close())
function sliders(){for(const el of document.querySelectorAll('input'))el.previousElementSibling.value=el.id==='visc'?Math.round(10**el.value)+' Pa·s':el.value+(el.id==='wind'?' m/s':'%');dirty=true}
$('settings').oninput=sliders;$('defaults').onclick=()=>{document.querySelectorAll('input').forEach(e=>e.value=e.defaultValue);sliders()}
canvas.onpointerdown=e=>{drag=e;canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(drag){dx+=e.clientX-drag.clientX;dy+=e.clientY-drag.clientY;drag=e;dirty=true}}
canvas.onlostpointercapture=()=>drag=null
canvas.onwheel=e=>magnify(exp(-e.deltaY*.001))
window.onkeydown=e=>{if(document.querySelector('dialog[open]')||e.target.matches('select,input'))return
 if(e.key===' '&&!e.target.matches('button'))$('play').click()
 if(e.key==='r')$('restart').click()
 if('+-'.includes(e.key))magnify(e.key==='+'?1.2:1/1.2)
 dx+=40*((e.key==='ArrowLeft')-(e.key==='ArrowRight'));dy+=40*((e.key==='ArrowUp')-(e.key==='ArrowDown'));dirty=true}
comandi({dove:'header',nascondi:'header,footer,aside'})
// Tessiture di cenere con rumore a più scale e illuminazione laterale.
let seed=17
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const lattice=Float32Array.from({length:65536},rand)
function noise(x,y){
 let j=floor(x)+256*floor(y),u=x%1,v=y%1
 u*=u*(3-2*u);v*=v*(3-2*v)
 return (lattice[j]*(1-u)+lattice[j+1]*u)*(1-v)+(lattice[j+256]*(1-u)+lattice[j+257]*u)*v}
function puff(n){
 let a=document.createElement('canvas');a.width=a.height=128
 let d=a.getContext('2d'),im=d.createImageData(128,128),z=new Float32Array(16384)
 for(let j=0;j<z.length;j++){
 let x=j%128,y=j>>7,h=1-Math.hypot(x-64,y-64)/54
 for(let f=3;f<=96;f*=2)h+=(noise(x*f/128+n*6,y*f/128+4)-.5)*1.58/f**.69
 z[j]=h}
 for(let j=129;j<z.length;j++){
 const h=z[j],v=clamp(.24+.43*h+(z[j]-z[j-129])*2.4+.22*(1-(j>>7)/128)),q=n>=8?161+91*v:33+120*v
 im.data.set([q+4,q+1,q,245*clamp(h*3)],j*4)}
 d.putImageData(im,0,0);return a}
const clouds=Array.from({length:16},(_,n)=>puff(n))
function smoke(x,y,r,alpha,j,white=false){
 c.globalAlpha=clamp(alpha);c.drawImage(clouds[j%8+(white?8:0)],x-r,y-r,2*r,2*r);c.globalAlpha=1}
function glow(x,y,r,a){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,172,54,'+a+')');g.addColorStop(.28,'rgba(255,67,9,'+a*.54+')');g.addColorStop(1,'#ff350000');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function frame(){
 const [n,X,Y,px]=scenes[i],w=val('wind'),a=val('power')/100,L=val('light')/100
 W=innerWidth;H=innerHeight
 const d=min(devicePixelRatio,1.7,2100/W)
 if(canvas.width!==floor(W*d)||canvas.height!==floor(H*d)){canvas.width=floor(W*d);canvas.height=floor(H*d)}
 S=max(W/800,H/(i===2?501:640))*zoom
 const bottom=photo.height/photo.width*800-Y
 let cx=clamp(W*.5+dx,(800-X)*-S+W,X*S),cy=clamp(H*.535+dy,max(0,H-bottom*S),H*.95)
 dx=cx-W*.5; dy=cy-H*.535
 c.setTransform(S*d,0,0,S*d,cx*d,cy*d)
 c.drawImage(sky,-X,-cy/S-1,800,cy/S+2)
 let skyLight=c.createLinearGradient(0,-Y,0,-Y-350)
 skyLight.addColorStop(0,'#27496500');skyLight.addColorStop(1,'#153052ed')
 c.fillStyle=skyLight;c.fillRect(-X,-cy/S-1,800,cy/S+1)
 c.drawImage(photo,-X,-Y,800,bottom+Y)
 c.fillStyle='rgba(6,15,34,'+(1-L)+')';c.fillRect(-X,-cy/S-1,800,H/S+2)
 seed=123
 let sustained='ps'.includes(k),steam=k==='v',wet=k==='m',burst=k==='b',lava='lf'.includes(k)
 let Q=(k==='p'?38000:3800)*a,h=2000*Q**.241,tau=h/105
 let speed=(burst?53:i===1?73:137)*sqrt(a),peak=speed**2/19.62
 let u=2600*9.81*(.75*sqrt(a))**2*sin(PI/10)/(3*10**val('visc'))
 let state='Quiete',metric='VISTA',value='Foto'
 if(sustained||steam||wet||burst||k==='f'){
 const cap=sustained?min(200,h*px*.115,H/W*325):steam?22:wet?117*sqrt(a):burst?42:93
 const life=sustained?tau*3:steam?58:wet?34:burst?14:32
 const count=sustained?310:steam?70:145
 const pulse=wet?12:burst?9:0
 for(let j=count-1;j>=0;j--){
 let age=(j+rand()+t*count/life)%count/count*life,b=age/life,rx=rand()-.5,ry=rand()-.5,em=t-age
 if(em<0||pulse&&em%pulse>(wet?4:1.75))continue
 let up=1-exp(-b*3.6),umbrella=clamp((b-.41)*2.8),span=cap*(.05+.15*up+(sustained?1.16:.18)*umbrella)
 let x=w*age*px*(sustained?.15:.85)+rx*span+sin(age*12/life)*span*.09
 let y=-up*cap+ry*span*.19
 let r=(3+cap*(.032+up*.135+umbrella*.062))*(.51+rand()*.65)
 smoke(x,y,r,(1-b**3)*(steam?.36:burst?.5:.84),j,steam||burst||wet&&j%3===0)}
 if(sustained||wet){
 const start=wet?2:tau*.83,age=t-start
 if(age>0){
 for(let side of [-1,1])for(let j=0;j<125;j++){
 let b=rand(),distance=(side===1?1:.73)*(wet?138:i===4?119:155)*(1-exp(-age/(wet?10:85)))*b
 let y=wet?distance*.055:distance*(i===4?.44:side===1?.36:.24)+sin(distance*.071)*4+distance*(rand()-.5)*.19
 let r=(7+distance*.16)*(.41+rand()*.95)*min(1,age/3)
 smoke(side*distance,y+sin(distance*.12+t*.3)*r*.26,r,.68,j,wet&&j%4===0)}
 }
 for(let j=0;j<480;j++){
 let age=rand()*life;if(age>t)continue
 let x=(rand()-.5)*cap*.8+w*age*px*.24,y=cap*(age/life*1.6-.81)
 c.fillStyle='#30292059';c.fillRect(x,y,.55,.72)}
 state=age>0?'Correnti':wet?'Esplosione':'Risalita'
 metric=wet?'IMPULSI':'COLONNA*';value=wet?1+floor(t/12):(h*(1-exp(-t/tau))/1000).toFixed(1)+' km'
 }else if(steam){state='Degassamento';metric='VAPORE';value='Diffuso'}
 }
 if(lava){
 let front=min(i===1?68:104,t*u*60*px)
 c.lineJoin='round';c.lineCap='round'
 for(let branch=0;branch<3;branch++){
 let x=0,y=0
 for(let j=1;j<=front;j++){
 let nx=j*(i===1?.79:-.55)+sin(j*.21)*2+sin(j*.55)+max(0,j-14)*branch*(i===1?.22:.48)+rand()*1.7
 let ny=j*(i===1?.44:.76)+sin(j*.12)*2+rand()
 c.beginPath();c.moveTo(x,y);c.lineTo(nx,ny)
 for(let [color,width] of [['#2f1917',3],['#fc370a',1.8],['#ffdc64',.55]]){
 c.globalAlpha=color==='#ffdc64'?.6+.39*sin(t*4-j*.4):.83;c.strokeStyle=color;c.lineWidth=width*(1-.45*j/105);c.stroke()}
 c.globalAlpha=1;if(j%4===0)glow(nx,ny,6,.22);x=nx;y=ny}}
 state='Colata';metric='VELOCITÀ';value=u.toFixed(2)+' m/s'
 }
 if(burst||k==='f'||sustained||k==='l'){
 let phase=t%9
 if(burst||k==='f'){state=burst?(phase<2?'Esplosione':'Ricaduta'):'Fontana';metric='APICE MAX';value=Math.round(peak)+' m'}
 c.globalCompositeOperation='lighter'
 glow(0,0,(burst&&phase>2?9:k==='l'?13:32)*sqrt(a),.7+.17*sin(t*9))
 if(k!=='l')for(let j=0;j<360;j++){
 let v=speed*(.22+rand()*.78),vx=(rand()-.5)*speed*(burst?1.04:.46)
 let age=burst?phase-rand()*1.7:(t+rand()*2*speed/9.81)%(2*speed/9.81)
 if(age<0||age>t)continue
 let x=vx*age*px,y=(4.905*age*age-v*age)*px
 if(y>Math.abs(x)*.39||sustained&&y< -20)continue
 c.globalAlpha=clamp(1-age*3.6/speed,.18,.9);c.strokeStyle=j%4?'#ff500b':'#ffb441';c.lineWidth=.25+rand()*.68
 c.beginPath();c.moveTo(x,y);c.lineTo(x-vx*.085*px,y+(v-9.81*age)*.085*px);c.stroke()
 if(j%16===0)glow(x,y,3,.54)}
 c.globalAlpha=1;c.globalCompositeOperation='source-over'
 }
 $('clock').textContent=floor(t/60)+':'+String(floor(t%60)).padStart(2,'0')
 $('air').textContent=(w<0?'← ':w>0?'→ ':'')+Math.abs(w)+' m/s'
 $('phase').textContent=state;$('metric').textContent=metric;$('value').textContent=value
 $('note').textContent=sustained?'Q = '+Math.round(Q)+' m³/s equivalenti. *Altezza stimata sopra la bocca, scala visiva compressa.':lava?'Lava a '+u.toFixed(2)+' m/s. Fronte accelerato 60×.':types[k][1]
}
let last=0
function animate(now){
 if(photo.complete&&photo.naturalWidth&&sky&&((run&&k!=='o')||dirty)){
 if(run&&k!=="o")t+=min(.25,(now-last)/1000)*rate
 frame();dirty=false}
 last=now;requestAnimationFrame(animate)}
window.onresize=resetCam
scene();sliders();requestAnimationFrame(animate)
