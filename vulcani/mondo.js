import * as T from './js/vendor/three.js'
import {comandi} from './comandi.js'
const $=s=>document.getElementById(s),val=s=>+$(s).value,V=T.Vector3,{abs,exp,sin,cos,min,max,sqrt,hypot,floor,PI,atan2,random:R}=Math,cl=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t
const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2',{antialias:false,alpha:false})
if(!gl){$('wait').innerHTML='WebGL 2 non disponibile su questo dispositivo. <a href="foto.html">Apri i panorami fotografici</a>';throw Error('WebGL2')}
const renderer=new T.WebGLRenderer({canvas,context:gl}),world=new T.Scene(),eye=new T.PerspectiveCamera(54,1,1,100000)
const uni={day:{value:.74},clock:{value:0},flash:{value:0},vent:{value:0},site:{value:0},fogRange:{value:15500}}
let seed=41
function rand(){return (seed=seed*16807%2147483647)/2147483647}
const tex=new T.DataTexture(Uint8Array.from({length:65536},()=>rand()*255),256,256,T.RedFormat)
tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
uni.noiseMap={value:tex}
const common=`uniform float day,clock,flash,vent,site,fogRange;
uniform sampler2D noiseMap;
float n(vec2 p){vec2 f=fract(p);return texture2D(noiseMap,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;}
float fb(vec2 p){return n(p)*.5+n(p*2.13)*.26+n(p*4.51)*.15+n(p*9.17)*.09;}
vec3 sunDir=normalize(vec3(-.72,.38,-.55));
vec3 haze(vec3 d){float sun=pow(max(0.,dot(d,sunDir)),6.);return mix(vec3(.085,.12,.19),vec3(.75,.82,.87),day)+vec3(.33,.17,.04)*sun;}
vec3 mist(vec3 col,vec3 p){vec3 d=p-cameraPosition;return mix(col,haze(normalize(d)),1.-exp(-length(d)/(fogRange+cameraPosition.y*1.6)));}
`
function shader(body,extra={}){return new T.ShaderMaterial({uniforms:uni,vertexShader:`varying vec3 p,N;void main(){p=position;N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:common+'varying vec3 p,N;void main(){'+body+'}',...extra})}
const sky=new T.Mesh(new T.SphereGeometry(68000,42,24),shader(`
vec3 d=normalize(p);float e=max(.001,d.y),s=max(0.,dot(d,sunDir));
vec3 col=mix(haze(d),mix(vec3(.008,.015,.05),vec3(.12,.37,.62),day),1.-exp(-e*4.));
vec2 q=d.xz/(e+.055)*1.75+clock*.003;
col=mix(col,vec3(.18+.82*day),smoothstep(.48,.82,fb(q+fb(q*.7)))*smoothstep(.02,.24,e)*.78);
gl_FragColor=vec4(col+vec3(1.,.74,.44)*(pow(s,110.)*.56+pow(s,4200.)*2.)*day,1.);`,{side:T.BackSide,depthWrite:false}))
sky.renderOrder=-2;world.add(sky)
const seaGeo=new T.PlaneGeometry(125000,125000);seaGeo.rotateX(-PI/2)
const sea=new T.Mesh(seaGeo,shader(`
vec3 d=normalize(p-cameraPosition);float t=clock*.3;
float rip=mix(fb(p.xz*vec2(.02,.11)+t),.5,smoothstep(500.,7000.,distance(p,cameraPosition))*.92);
float s=max(0.,dot(reflect(d,normalize(vec3(.05*(rip-.5),1.,(rip-.5)*.24))),sunDir));
vec3 c=mix(vec3(.02,.18,.24),vec3(.2,.44,.56),rip)*day+pow(s,95.)*vec3(1.,.78,.41)*day;
gl_FragColor=vec4(mist(c,p),1.);`));world.add(sea)
const earth=shader(`
vec2 q=p.xz;vec3 nor=normalize(N);float alt=p.y,dist=distance(cameraPosition,p);
float a=fb(q*.0028),b=fb(q*.042),c=n(q*.58),r=length(q);
b=mix(b,.5,smoothstep(1250.,10300.,dist)*.76);c=mix(c,.5,smoothstep(450.,2400.,dist));float line=fb(vec2(atan(q.y,q.x)*83.+a*2.,r*.002));
float rough=.56*a+.31*b+.13*c;
float slope=1.-nor.y;
float forest=smoothstep(.03,.24,rough-slope*.95+.06)*(1.-smoothstep(.48,.82,alt/max(200.,vent)+a*.28));
if(site>2.5)forest=smoothstep(.33,.58,a+b*.16);
float grain=n(q*.17);vec3 rock=mix(vec3(.105,.092,.091),vec3(.51,.42,.34),rough*.79+line*.35);
vec3 veg=mix(vec3(.07,.135,.086),vec3(.5,.52,.245),smoothstep(.25,.78,rough));
vec3 col=mix(rock,veg,forest);
if(site==2.)col=mix(col,vec3(.85,.89,.92),smoothstep(2750.,3060.,alt+400.*(a-.5)-slope*1850.)*smoothstep(310.,960.,r));
col=mix(vec3(.54,.46,.32),col,smoothstep(0.,14.,alt));
float dif=max(0.,dot(nor,sunDir)+.22*(b-.5)+.12*(c-.5));
col*=vec3(.09,.12,.2)+day*(vec3(.41,.44,.46)+vec3(1.35,1.19,.97)*dif);
col*=.51+.56*b+.22*c+.34*line+.14*grain;
 float towns=0.;
 if(site==0.) towns=max(1.-length((q-vec2(-11700.,-3200.))/vec2(6900.,4800.)),1.-length((q-vec2(2500.,7500.))/vec2(8500.,3800.)));
 if(site==2.) towns=1.-length((q-vec2(7400.,27500.))/vec2(6300.,6800.));
 if(site==3.) towns=max(1.-length((q-vec2(8900.,-2100.))/vec2(6900.,4600.)),1.-length((q-vec2(-2000.,800.))/vec2(3400.,2400.)));
 float city=smoothstep(.03,.25,towns+(a-.5)*.51)*(1.-smoothstep(.04,.2,slope));
 vec2 block=fract(q*.0102);float street=step(.08,min(block.x,block.y));
 col=mix(col,vec3(.62,.54,.49)*(.42+.75*b+.21*street)*day+vec3(1.,.51,.12)*step(.81,grain)*pow(1.-day,3.),city);
col+=vec3(1.,.22,.025)*flash*exp(-length(p-vec3(0.,vent,0.))/365.);
gl_FragColor=vec4(mist(col,p),1.);`)
const sites=[
 [28000,290,[-12900, -3400,'Napoli'],[5400,8000,'Pompei'],[-5900,3800,'Ercolano'],[-5100,5700,'Torre del Greco'],[-7800,2100,'Portici'],[7200,-1400,'Ottaviano'],[0,6800,'Torre Annunziata'],[-2200,-5100,'Somma Vesuviana']],
 [12500,68,[2150,-1200,'Stromboli'],[-1140,1150,'Ginostra']],
 [34000,150,[8000,27500,'Catania'],[2100,15200,'Nicolosi'],[14300,6000,'Zafferana'],[6200,14800,'Pedara'],[15400,18200,'Acireale']],
 [24000,95,[-1700,800,'Pozzuoli'],[10000,-2500,'Napoli'],[-6400,2700,'Bacoli'],[3200,1200,'Bagnoli']]]
let id=0,land,blocks,levels,axis,base,rim,t=0,flame=0,paused=false,rate=1,impacts=0,mode='p',loading=true,serial=0
const size=385
function cell(x){let lo=0,hi=384;while(hi-lo>1){let m=(lo+hi)>>1;if(axis[m]>x)hi=m;else lo=m}return lo}
function height(x,z){
 const a=cell(x),b=cell(z),j=a+size*b,u=cl((x-axis[a])/(axis[a+1]-axis[a])),v=cl((z-axis[b])/(axis[b+1]-axis[b]))
 return u+v<=1?levels[j]*(1-u-v)+levels[j+1]*u+levels[j+size]*v:levels[j+size+1]*(u+v-1)+levels[j+size]*(1-u)+levels[j+1]*(1-v)
}
function terrain(bin){
 let [radius,width]=sites[id];rim=width
 axis=Array.from({length:size},(_,j)=>{let u=j/192-1;return u*(3400+(radius-3400)*u*u)})
 levels=Float32Array.from(new Int16Array(bin),n=>n*.25)
 const geo=new T.BufferGeometry(),pos=[],idx=[]
 for(let j=0;j<size*size;j++){
 let x=axis[j%size],z=axis[floor(j/size)],r=hypot(x,z),h=levels[j]
 if(r<rim*1.35)h-=rim*.39*(1-cl(r/rim)**2)**2
 if(h>6)h+=(rand()-.5)*min(9,h*.009)
 if(h<=0)h=min(h,-18)
 levels[j]=h;pos.push(x,h,z)
 if(j%size<384&&j<384*size)idx.push(j,j+size,j+1,j+1,j+size,j+size+1)}
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals()
 if(land){world.remove(land,blocks);land.geometry.dispose();blocks.dispose();blocks.geometry.dispose();blocks.material.dispose()}
 land=new T.Mesh(geo,earth);world.add(land);base=height(0,0);uni.vent.value=base;uni.site.value=id;uni.fogRange.value=id===1?9500:21000
 blocks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),16000)
 const o=new T.Object3D(),color=new T.Color();let count=0
 for(let [X,Z,name] of sites[id].slice(2)){
 let scale=id===1?.13:name==='Napoli'||name==='Catania'?1.8:1
 for(let j=0;j<90*scale;j++){
 const ang=rand()*6.28,rad=rand()**.65*1950*scale,x=X+cos(ang)*rad,z=Z+sin(ang)*rad,rot=rand()*1.1
 for(let a=-2;a<3;a++)for(let b=-2;b<3;b++){
 let X1=x+(a*cos(rot)+b*sin(rot))*36,Z1=z+(b*cos(rot)-a*sin(rot))*36,y=height(X1,Z1)
 if(y<3||count>=16000||abs(height(X1+25,Z1)-y)>9)continue
 let h=(8+rand()*22)*(id===1?.42:1);o.position.set(X1,y+h*.32,Z1);o.rotation.y=rot;o.scale.set(14+rand()*15,h,12+rand()*15);o.updateMatrix()
 blocks.setMatrixAt(count,o.matrix);blocks.setColorAt(count++,color.setHSL(.04+rand()*.07,.18,.52+rand()*.36))}}}
 blocks.count=count;world.add(blocks)
}
const ambient=new T.HemisphereLight(0xfff3e5,0x443938,1.5),sun=new T.DirectionalLight(0xffe6c6,2.1);sun.position.set(-7,4,-5);world.add(ambient,sun)
// Un solo rilievo per geometria, collisioni, colate e camera.
let bombs=[],plume=[],tracks=[],flows=[],lastPulse=0,phase='',manual=0,source=0,front=new V(),speedFront=0
const hot=[],rocks=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),4800),matrix=new T.Object3D(),tone=new T.Color()
rocks.frustumCulled=false;world.add(rocks)
const streak=new T.BufferGeometry(),lines=new Float32Array(4800*6),colors=new Float32Array(lines.length)
streak.setAttribute('position',new T.BufferAttribute(lines,3));streak.setAttribute('color',new T.BufferAttribute(colors,3))
const sparks=new T.LineSegments(streak,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));sparks.frustumCulled=false;world.add(sparks)
function billboards(cap,ash){
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 const offset=new T.InstancedBufferAttribute(new Float32Array(cap*4),4),prop=new T.InstancedBufferAttribute(new Float32Array(cap*4),4)
 g.setAttribute('offset',offset);g.setAttribute('prop',prop)
 const m=new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,blending:ash?T.NormalBlending:T.AdditiveBlending,
 vertexShader:`attribute vec4 offset,prop;varying vec2 q;varying vec4 v;varying float depth;
 void main(){vec4 p=modelViewMatrix*vec4(offset.xyz,1.);q=position.xy;v=prop;depth=-p.z;p.xy+=position.xy*offset.w;gl_Position=projectionMatrix*p;}`,
 fragmentShader:common+`varying vec2 q;varying vec4 v;varying float depth;void main(){
 float r=length(q);if(r>1.)discard;`+(ash?`
 vec2 p=q*2.7+v.y;float f=fb(p+vec2(0.,-clock*.056));float a=1.-r+(f-.53)*1.12;
 float lit=clamp(.47-q.x*.28+q.y*.25+(f-.45)*.83,0.,1.);
 vec3 col=mix(vec3(.12,.105,.10),vec3(.69,.66,.61),lit)+v.z*vec3(.33,.36,.39);
 col*=.32+day*.78;col+=vec3(1.,.26,.033)*v.w*(.2+f*1.35);
 gl_FragColor=vec4(mix(col,haze(vec3(0.,0.,1.)),1.-exp(-depth/fogRange)),smoothstep(.0,.51,a)*v.x*smoothstep(0.,90.,depth));
 `:`gl_FragColor=vec4(1.,.24+.44*v.z,.046,(exp(-r*5.)-.0068)*v.x);`)+'}'})
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=ash?2:3;world.add(mesh)
 return {put(j,x,y,z,r,a,b,d,e){offset.setXYZW(j,x,y,z,r);prop.setXYZW(j,a,b,d,e)},finish(j){g.instanceCount=j;offset.needsUpdate=prop.needsUpdate=true}}
}
const smoke=billboards(500,true),glare=billboards(6500,false)
function fog(x,y,z,r,bias,up,ground=false){
 if(plume.length>=460){let q=plume.findIndex(p=>p.ground===ground);plume.splice(max(0,q),1)}
 plume.push({x,y,z,r,up,white:bias,life:ground?17:mode==='v'?25:48,age:0,seed:R()*93,ground,vx:(R()-.5)*up*.45,vz:(R()-.5)*up*.45})
}
function eject(n,v){
 let energy=sqrt(val('energy')/100)
 for(let j=0;j<n&&bombs.length<3400;j++){
 const angle=R()*PI*2,speed=v*energy*(.48+R()*.7),a=(.09+R()**1.8)*(mode==='f'?.47:1.04),sz=R()**4*5.7+.36
 let x=cos(angle)*R()*rim*.14,z=sin(angle)*R()*rim*.14
 bombs.push({x,y:height(x,z)+min(65,rim*.23),z,vx:cos(angle)*sin(a)*speed,vy:cos(a)*speed,vz:sin(angle)*sin(a)*speed,sz,life:0,stop:false})}
}
function blast(scale=1){
 const v=({p:218,s:175,b:116,f:162,l:89,m:148,v:85})[mode]
 flame=scale;lastPulse=t;eject(floor(530*scale),v);rumble(scale)
 for(let j=0;j<20*scale;j++)fog(0,base+16,0,35+R()*76,mode==='m'?.58:.04,(50+R()*100)*scale)
}
// Superficie incandescente della bocca e impulso di condensazione
const poolGeo=new T.CircleGeometry(1,80);poolGeo.rotateX(-PI/2)
const pool=new T.Mesh(poolGeo,shader(`
 float a=fb(p.xz*4.+vec2(clock*.14,0.))+.16*n(p.xz*32.-clock*.3);
 vec3 c=mix(vec3(.23,.045,.009),vec3(1.,.26,.012),smoothstep(.37,.63,a));
 gl_FragColor=vec4(c+vec3(.7,.55,.13)*smoothstep(.61,.78,a),1.);`,{side:T.DoubleSide}))
const wave=new T.Mesh(new T.SphereGeometry(1,56,24),new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:uni,blending:T.AdditiveBlending,
 vertexShader:`varying float edge;void main(){vec4 v=modelViewMatrix*vec4(position,1.);edge=1.-abs(dot(normalize(v.xyz),normalize(normalMatrix*normal)));gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying float edge;uniform float flash;void main(){gl_FragColor=vec4(1.,.82,.67,pow(edge,3.)*flash*.55);}`}))
world.add(wave,pool)
const lavaMat=new T.ShaderMaterial({uniforms:uni,side:T.DoubleSide,vertexShader:`attribute float born;varying vec3 p;varying float start;void main(){p=position;start=born;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:common+`varying vec3 p;varying float start;void main(){float age=max(clock-start,0.);
 float crust=fb(p.xz*.19+clock*.18)+.21*n(p.xz*1.8);float heat=exp(-age/90.)*(.54+crust*.72);
 vec3 c=mix(vec3(.095,.06,.045),vec3(1.,.095,.008),smoothstep(.25,.68,heat));
 c=mix(c,vec3(1.,.94,.39),smoothstep(.77,1.12,heat));gl_FragColor=vec4(mist(c,p),1.);}`})
function downhill(angle,len,lava){
 let x=0,z=0,points=[],last=angle
 for(let j=0;j<len;j++){
 const dr=lava?13:31,r=hypot(x,z)
 let best=Infinity,dir=angle
 if(r>rim*1.13)for(let k=-8;k<=8;k++){
 const a=last+k*.193,X=x+cos(a)*dr,Z=z+sin(a)*dr
 let cost=height(X,Z)+.28*height(x+cos(a)*dr*3,z+sin(a)*dr*3)+.09*k*k+R()*1.7
 if(hypot(X,Z)<r+2)continue
 if(cost<best){best=cost;dir=a}}
 else dir=angle+sin(j*.8)*.16
 const y=height(x,z)
 if(y<1)break
 points.push({x,z,y,dir})
 x+=cos(dir)*dr;z+=sin(dir)*dr;last=dir
 }
 return points
}
function lavaStream(a){
 const path=downhill(a,300,true),g=new T.BufferGeometry(),verts=[],idx=[],starts=new T.BufferAttribute(new Float32Array(path.length*3),1)
 path.forEach(({x,z,dir},j)=>{
 const w=(9+R()*8)*(id===1?.7:1)
 for(let k=-1;k<=1;k++){let X=x+sin(dir)*k*w,Z=z-cos(dir)*k*w;verts.push(X,height(X,Z)+(k?2:5),Z)}
 if(j>0)for(let k=0;k<2;k++){let m=(j-1)*3+k;idx.push(m,m+1,m+3,m+1,m+4,m+3)}})
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('born',starts);g.setIndex(idx);g.setDrawRange(0,0)
 const mesh=new T.Mesh(g,lavaMat);world.add(mesh)
 return {mesh,path,starts,index:0}
}
function reset(){
 for(const f of flows){world.remove(f.mesh);f.mesh.geometry.dispose()}
 focus=null;t=0;impacts=0;flame=0;lastPulse=-60;manual=0;source=0;paused=false;bombs=[];plume=[];tracks=[];flows=[];front.set(0,base,0);$('pause').textContent='Ⅱ'
 mode=$('type').value
 const a=[2.5,-2.36,1.12,.7][id]
 if('lfb'.includes(mode))for(let j of [0,.38,-.53,.81])flows.push(lavaStream(a+j))
 if('psm'.includes(mode))for(let j=0;j<15;j++)tracks.push(downhill(j*PI*2/15,165,false))
 phase='Degassamento'
}
function tick(dt){
 const w=val('wind'),prev=t;t+=dt;flame*=exp(-dt*1.25)
 if(floor(t/96)>floor(prev/96)){
 for(const f of flows){f.index=0;f.mesh.geometry.setDrawRange(0,0);f.starts.array.fill(t);f.starts.needsUpdate=true}
 front.set(0,base,0)}
 let cycle=t%96,gas=mode==='v',eff=mode==='l',expl='psm'.includes(mode),pulse=mode==='b',active=cycle>=3&&cycle<48
 if(!manual&&!gas&&!eff&&((cycle>=3&&prev%96<3)||(pulse&&active&&t-lastPulse>8)))blast()
 if(manual){blast();manual=0}
 let collapse=expl&&cycle>20&&cycle<63
 phase=t-lastPulse<2.8?'Esplosione':gas?'Fumarole':collapse?'Collasso':cycle<3?'Degassamento':cycle>70?'Raffreddamento':eff?'Colata':active?(pulse?'Ricaduta':expl?'Colonna':'Fontana'):'Deposizione'
 if(active&&!gas){
 const count=(eff?9:expl?55:pulse?8:125)*dt
 eject(floor(count+R()),eff?52:pulse?68:mode==='f'?146:155)}
 source+=dt*(gas?4:active?(expl?10:4):1)
 while(source>=1){source--
 const v=gas?11:active?(expl?(mode==='p'?154:93):48):20
 fog(0,base+7,0,gas?23:34+R()*46,gas?.95:mode==='m'?.7:active?.02:.67,v*(.69+R()*.59))}
 if(collapse&&floor(t*1.35)!==floor(prev*1.35))for(let path of tracks){
 if(path.length<2)continue;let j=min(path.length-1,floor((cycle-20)*2.8*(.75+R()*.38))),p=path[j]
 if(p)fog(p.x,p.y+18,p.z,48+R()*115,mode==='m'?.45:.06,17,true)}
 for(const p of plume){
 p.age+=dt;p.x+=dt*(p.vx+w*(1-exp(-p.age/4)));p.z+=dt*p.vz
 p.y+=dt*p.up;p.up*=exp(-dt*(p.ground?.15:.026));p.r+=dt*(p.up*.245+4)
 if(p.ground)p.y=height(p.x,p.z)+p.r*.22
 if(p.age>20){p.vx*=1+dt*.02;p.vz*=1+dt*.02}}
 plume=plume.filter(p=>p.age<p.life)
 for(const p of bombs){
 p.life+=dt;if(p.stop)continue
 let drag=.0022/(p.sz+.2)*hypot(p.vx-w,p.vy,p.vz)
 p.vx+=(w-p.vx)*drag*dt;p.vz-=p.vz*drag*dt;p.vy-=(9.81+p.vy*drag)*dt
 p.x+=dt*p.vx;p.y+=dt*p.vy;p.z+=dt*p.vz
 const h=max(0,height(p.x,p.z))
 if(p.y<=h){p.y=h+1;impacts++;p.stop=true;p.life=0
 if(p.sz>4.7)fog(p.x,p.y,p.z,9,.29,8,true)}
 }
 bombs=bombs.filter(p=>p.life<(p.stop?4:65))
 if(cycle>=3&&cycle<70)for(const [j,f] of flows.entries()){
 if(cycle<3+j*2)continue
 const m=floor(f.index),p=f.path[m],q=f.path[m+1];if(!q)continue
 const slope=cl((p.y-q.y)/13,.18,.85),u=2600*9.81*slope/(3*valMu())
 f.index=min(f.path.length-1,f.index+dt*cl(24*u,1,86)*(1-j*.11)/13)
 for(let k=m+1;k<=floor(f.index);k++){for(let a=0;a<3;a++)f.starts.setX(k*3+a,t);f.starts.needsUpdate=true}
 f.mesh.geometry.setDrawRange(0,floor(f.index)*12)
 if(j===0){front.set(q.x,q.y,q.z);speedFront=u}
 if(R()<dt*.55)fog(q.x,q.y+3,q.z,12,.5,7,true)}
}
function valMu(){return 10**val('mu')}
function display(){
 uni.clock.value=t;uni.flash.value=flame+.09;uni.day.value=val('sun')/100;ambient.intensity=uni.day.value*1.7;sun.intensity=uni.day.value*2.6
 pool.visible=mode!=='v'&&mode!=='m';pool.scale.setScalar(rim*.48);pool.position.set(0,base+rim*.16,0)
 wave.visible=flame>.04;wave.position.set(0,base+rim*.48,0);wave.scale.setScalar(30+max(0,t-lastPulse)*365)
 let i=0,j=0,L=0,air=0
 for(const p of bombs){
 let {x,y,z,sz,stop,life}=p,h=exp(-life/(stop?1.5:22))
 if(!stop)air++
 matrix.position.set(x,y,z);matrix.rotation.set(life*2,x,z);matrix.scale.set(sz,sz*.8,sz*1.15);matrix.updateMatrix()
 rocks.setMatrixAt(i,matrix.matrix);rocks.setColorAt(i++,tone.setRGB(h*2.2,h*h*.57,.02))
 let r=max(sz*6,eye.position.distanceTo(matrix.position)*.004)
 glare.put(j++,x,y,z,r,h*1.8,0,h*.45,0)
 if(!stop){
 lines.set([x,y,z,x-p.vx*.21,y-p.vy*.21,z-p.vz*.21],L)
 colors.set([h,h*.46,.05,.083,.009,0],L);L+=6}}
 rocks.count=i;rocks.instanceMatrix.needsUpdate=true;if(rocks.instanceColor)rocks.instanceColor.needsUpdate=true
 streak.setDrawRange(0,L/3);streak.attributes.position.needsUpdate=streak.attributes.color.needsUpdate=true
 for(const f of flows)for(let k=0;k<=floor(f.index);k+=2){let p=f.path[k];if(p)glare.put(j++,p.x,p.y+8,p.z,54,.53*exp(-(t-f.starts.getX(k*3))/60),0,0,0)}
 if(mode!=='v'||flame>.1)glare.put(j++,0,base+35,0,220+flame*430,.68+flame*3,0,.2,0)
 glare.finish(j)
 const dir=eye.getWorldDirection(new V())
 for(const p of plume)p.d=p.x*dir.x+p.y*dir.y+p.z*dir.z
 plume.sort((a,b)=>b.d-a.d);i=0
 for(const p of plume)smoke.put(i++,p.x,p.y,p.z,p.r,(p.ground?.54:ride?.22:.83)*cl((p.life-p.age)/8),p.seed,p.white,p.ground||mode==='v'?0:exp(-p.age*.84)*(.31+flame))
 smoke.finish(i)
 $('phase').textContent=phase;$('time').textContent=t.toFixed(1)+' s';$('count').textContent=air;$('hits').textContent=impacts;$('dist').textContent=Math.round(eye.position.distanceTo(new V(0,base,0)))+' m'
}
let ride=false,focus=null
let yaw=2.65,pitch=.29,distance=2900,goal=2900,target=new V(),orbit=false,follow=false,ctx,volume
function rumble(strength){
 if(!ctx||!volume)return
 const b=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),d=b.getChannelData(0)
 let v=0;for(let i=0;i<d.length;i++){v=.958*v+.042*(R()*2-1);d[i]=v*2.7*exp(-i/ctx.sampleRate)*strength}
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();filter.frequency.value=230;src.buffer=b;src.connect(filter).connect(volume);src.start()
}
$('audio').onclick=()=>{if(!ctx){ctx=new AudioContext();volume=ctx.createGain();volume.connect(ctx.destination);volume.gain.value=0}ctx.resume();volume.gain.value=volume.gain.value?0:.65;$('audio').classList.toggle('active',!!volume.gain.value);if(volume.gain.value)rumble(.4)}
function preset(){
 let k=$('cam').value;ride=k==='Bomba';focus=null;follow=k==='Fronte';target.set(0,base,0);pitch=.31;yaw=[-1.07,-2.16,1.05,2.52][id]
 goal=[3350,2100,3900,2600][id]
 if(k==='Cratere'){pitch=.81;goal=rim*2.35+155;target.y+=rim*.27}
 else if(ride){pitch=.22;goal=95;if(!bombs.some(p=>!p.stop))$('erupt').click()}
 else if(k==='Zenit'){pitch=1.54;goal=4400}
 else if(follow){pitch=.48;goal=510}
 else if(k==='Regione'){pitch=.69;goal=sites[id][0]*.91}
 else if(k==='Panorama')target.y+=id===1?150:330
 else{const [x,z]=sites[id].find(s=>s[2]===k);yaw=atan2(x,z);pitch=.1;goal=hypot(x,z);target.y+=130}
 distance=goal;auto(false)
}
function auto(b){orbit=b;$('orbit').classList.toggle('active',b)}
function camera(dt){
 if(orbit)yaw+=dt*.19
 if(ride){
  if(!focus)focus=bombs.filter(p=>!p.stop).sort((a,b)=>(b.sz+hypot(b.vx,b.vz)*.065)-(a.sz+hypot(a.vx,a.vz)*.065))[0]
  if(focus){target.set(focus.x,focus.y,focus.z);if(focus.stop&&focus.life>2)focus=null}
 }
 if(follow)target.lerp(front,1-exp(-dt*7))
 distance=mix(distance,goal,1-exp(-dt*8))
 eye.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(distance).add(target)
 eye.position.y=max(eye.position.y,28,28+height(eye.position.x,eye.position.z))
 eye.near=cl(distance*.003,.7,35);eye.updateProjectionMatrix();eye.lookAt(target);sky.position.copy(eye.position)
}
function zoom(f){goal=cl(goal*f,42,sites[id][0]*1.18);$('hint').hidden=true}
function pan(x,y){
 ride=false;follow=false;let r=sites[id][0]*.84
 target.x=cl(target.x-(cos(yaw)*x+sin(yaw)*y)*distance*.0014,-r,r)
 target.z=cl(target.z+(sin(yaw)*x-cos(yaw)*y)*distance*.0014,-r,r)
 target.y=max(25,height(target.x,target.z)+32)
}
const points=new Map()
canvas.onpointerdown=e=>{points.set(e.pointerId,e);canvas.setPointerCapture(e.pointerId);auto(false);$('hint').hidden=true}
canvas.onpointermove=e=>{
 const old=points.get(e.pointerId);if(!old)return
 const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY
 if(points.size>1){let other=[...points.values()].find(p=>p.pointerId!==e.pointerId),d=p=>hypot(p.clientX-other.clientX,p.clientY-other.clientY)
 zoom(max(4,d(old))/max(4,d(e)));pan(dx*.5,dy*.5)}
 else if(e.buttons===2||e.shiftKey)pan(dx,dy)
 else{yaw-=dx*.006;pitch=cl(pitch+dy*.005,-.4,1.555)}
 points.set(e.pointerId,e)}
canvas.onlostpointercapture=e=>points.delete(e.pointerId)
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onwheel=e=>zoom(exp(e.deltaY*.0012))
$('plus').onclick=()=>zoom(.63);$('minus').onclick=()=>zoom(1.58);$('orbit').onclick=()=>auto(!orbit)
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'▶':'Ⅱ'}
$('erupt').onclick=()=>{if(paused)$('pause').click();if(t%96<3)t+=3-t%96;manual=1}
$('reset').onclick=reset;$('speed').onclick=()=>{rate=rate===1?3:rate===3?8:rate===8?.25:1;$('speed').textContent=rate+'×'}
$('options').onclick=()=>$('panel').showModal();$('close').onclick=()=>$('panel').close()
for(const el of document.querySelectorAll('input')){
 el.oninput=()=>el.previousElementSibling.value=el.id==='mu'?Math.round(valMu())+' Pa·s':el.value+(el.id==='wind'?' m/s':'%');el.oninput()}
window.onkeydown=e=>{
 if(e.target.matches('select,input')||$('panel').open||loading)return
 if(e.key===' '&&!e.target.matches('button'))$('pause').click()
 if(e.key==='e')$('erupt').click()
 if(e.key==='+'||e.key==='-')zoom(e.key==='+'?.75:1.33)
 if(e.key.startsWith('Arrow'))pan(38*((e.key==='ArrowLeft')-(e.key==='ArrowRight')),38*((e.key==='ArrowUp')-(e.key==='ArrowDown')))}
const names={p:'Pliniana',s:'Subpliniana',b:'Stromboliana',f:'Fontana',l:'Effusiva',m:'Freatomagmatica',v:'Fumarole'}
async function load(){
 let seq=++serial;loading=true;id=$('site').selectedIndex;$('wait').hidden=false
 try{
 const res=await fetch(id+'.bin');if(!res.ok)throw Error(res.status)
 let data=await res.arrayBuffer();if(seq!==serial)return
 if(data.byteLength!==296450)throw Error('Rilievo incompleto')
 terrain(data)
 $('type').replaceChildren(...[...['psb','bfl','flb','mv'][id]].map(k=>new Option(names[k],k)))
 change();loading=false;$('wait').hidden=true
 }catch(e){console.error(e);$('wait').innerHTML='Rilievo non disponibile <a href="./">Riprova</a>'}
}
function change(){
 reset();$('cam').replaceChildren(...['Panorama','Cratere','Bomba','Zenit','Regione',...(flows.length?['Fronte']:[]),...sites[id].slice(2).map(p=>p[2])].map(k=>new Option(k,k)));preset()
}
$('cam').onchange=preset;$('site').onchange=load;$('type').onchange=change
comandi({dove:'header',nascondi:'header,footer,aside'})
let prev=0,slow=0,quality=1
function resize(){
 eye.aspect=innerWidth/innerHeight;eye.updateProjectionMatrix();renderer.setPixelRatio(min(devicePixelRatio,1.65,1540/innerWidth)*quality);renderer.setSize(innerWidth,innerHeight,false)}
window.onresize=resize;resize()
function frame(now){
 const dt=min(.24,(now-prev)/1000);prev=now
 if(dt>.05&&!document.hidden)slow++;else slow=max(0,slow-1)
 if(slow>=16&&quality>.64){quality*=.8;slow=0;resize()}
 if(!loading){
 if(!paused){let rem=dt*rate;while(rem>.000001){let step=min(rem,1/30);tick(step);rem-=step}}
 camera(dt);display();renderer.render(world,eye)
 if(t>6)$('hint').hidden=true}
 requestAnimationFrame(frame)}
load();requestAnimationFrame(frame)
