import {COMETS,NEBULAE,cometPosition} from './new-objects.mjs?v=0.1.11';
import {makeComet,updateComet,makeNebula,makeQuasar} from './object-visuals.mjs?v=0.1.11-r1';
import {signedSpeed} from './flight-speed.mjs?v=0.1.11';
import {TIME_RATES,rateAt,positionFor,rateLabel} from './time-controls.mjs?v=0.1.10';
import {sampleMilkyWay,MILKY_WAY} from './milky-way.mjs?v=0.1.10';
import {buildConstellationSky,aboveOrEnabled,horizonSegments} from './constellation-sky.mjs?v=0.1.10';
import {nakedEyeIds,catalogPage} from './star-catalog.mjs?v=0.1.11';
const TEXTURE_ASSETS={"venus_surface":"./assets/venus_surface.jpg","uranus":"./assets/uranus.jpg","sun":"./assets/sun.jpg","saturn":"./assets/saturn.jpg","neptune":"./assets/neptune.jpg","moon":"./assets/moon.jpg","mercury":"./assets/mercury.jpg","mars":"./assets/mars.jpg","jupiter":"./assets/jupiter.jpg","earth_daymap":"./assets/earth_daymap.jpg"};
import * as T from './js/vendor/three.module.js';
import {comandi} from './js/motore/comandi.js';
import {CanvasRenderer} from './canvas-renderer.mjs?v=0.1.11';
import {LY_KM,AU,YEAR,DEG,eq,ecliptic,properFactor,orbit,planets,formatDistance,formatTime} from './physics.mjs?v=0.1.0-2';
import {approachStep,entryDistance,damp,bindPointers,wheelPixels} from './navigation.mjs?v=0.1.7';
import {DAY,SCENE_EPOCH,centuriesAt,planetPosition,stepScene,sceneCalendar,moonOffset,solarSpin,solarPole} from './solar-time.mjs?v=0.1.12';
import {holes,neutronStars,TON_DISTANCE_NOTE,SCHWARZSCHILD_KM_PER_SOLAR_MASS} from './compact.mjs?v=0.1.7';
import {bindSizeCompare} from './size-compare.mjs?v=0.1.11';
import {bindLens} from './lens-dialog.mjs?v=0.1.13';
import {attachInlineLens} from './inline-lens.mjs?v=0.1.13';
import {observerBasis,localDirection,altitudeAzimuth,groundPolygon} from './celestial.mjs?v=0.1.7';
import {figures} from './constellations-data.mjs?v=0.1.7';
import {stellarDopplerFactor,dopplerTemperature,stellarTint,atmosphericTwinkle} from './stellar-appearance.mjs?v=0.1.7';
const $=s=>document.getElementById(s), V=a=>new T.Vector3(...a), clamp=T.MathUtils.clamp;
const centuries=centuriesAt(0);
let sceneSeconds=0,sceneRate=0,nextSolarUpdate=0,cometCycle=null;
const sceneDate=new Intl.DateTimeFormat('it-IT',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'UTC'});
const objects=[], byId=new Map(), E=V([0,0,0]), pos=new T.Vector3(), q=new T.Quaternion(), keys=new Set();
let renderer,scene,camera,selected,mode='orbit',moving=false,autopilot=false,earthTime=0,shipTime=0,warpTime=0,filter='featured',distance=1,theta=0.5,phi=1.2,unit=1,toastTimer,starPoints,lineObject,stars=[],ready=false;
let inlineLens=null,inlineTarget='',lensObjects=[];
let pointing=false,skyAz=2.4,skyAlt=.5,skyBasis=null,skyCode='Ori',skyMovingSelection=false;
const skyFigures=new Map(), hipStars=new Map(), shipVector=new T.Vector3(), tempQ=new T.Quaternion(), tempMat=new T.Matrix4(), zenithV=new T.Vector3();
const reducedMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
let lastDopplerStatus='';const motionReduced=reducedMotion();
let arrivalDistance=0,goalTheta=theta,goalPhi=phi,goalDistance=distance;
const syncOrbit=()=>{goalTheta=theta;goalPhi=phi;goalDistance=distance};
const standoff=o=>Math.max(worldFloor(o),o.radius*(o.kind==='galaxy'?2:o.kind==='blackhole'?36:4));
const epsFor=o=>Math.max(standoff(o)*.008,o.pos.length()*Number.EPSILON*12,1e-20);
const worldFloor=o=>Math.max(1e-21,o.pos.length()*Number.EPSILON*32);
let secondTarget=null,pairPicking=false,moonGuide=null;
const minOrbit=o=>Math.max(worldFloor(o),o.kind==='galaxy'?1e-8:o.radius*1.1);
const panNow=new T.Vector3(),panGoal=new T.Vector3();
const resetPan=()=>{panNow.set(0,0,0);panGoal.set(0,0,0)};
function orbitPan(dx,dy){
 const unitPerPx=2*distance*Math.tan(camera.fov*DEG*.5)/Math.max(1,innerHeight);
 panGoal.addScaledVector(V([1,0,0]).applyQuaternion(q),-dx*unitPerPx)
        .addScaledVector(V([0,1,0]).applyQuaternion(q),dy*unitPerPx);
}
const aliases={sirio:'sirius','proxima centauri':'proxima centauri','alfa centauri':'rigil kentaurus','stella polare':'polaris',antares:'antares',arturo:'arcturus',andromeda:'andromeda'};
let last=performance.now(),frame=0,drawer='';
function setDrawer(name,restore=false){
 const old=drawer;drawer=name;if(name!=='catalog'&&pairPicking){pairPicking=false;syncPairUI();}
 for(const [id,toggle,key] of [['catalog','catalogToggle','catalog'],['commandDrawer','commandsToggle','commands']]){
  $(id).hidden=name!==key;$(toggle).setAttribute('aria-expanded',String(name===key));
 }
 $('drawerShade').hidden=!name;
 if(name)$(name==='catalog'?'catalogClose':'commandsClose').focus();
 else if(restore&&old)$(old==='catalog'?'catalogToggle':'commandsToggle').focus();
}

const sphere=new T.SphereGeometry(1,64,40), textureLoader=new T.TextureLoader(), labels=[];
const solRadius=695700/LY_KM, galaxyCenter=V(eq(17.761122,-28.936175,26673));
const galX=V(eq(17.761122,-28.936175,1)),galZ=V(eq(12.85948,27.12825,1)),galY=new T.Vector3().crossVectors(galZ,galX).normalize();
galX.projectOnPlane(galZ).normalize();galY.crossVectors(galZ,galX).normalize();
const kindNames={planet:'Pianeta',moon:'Satellite',star:'Stella',galaxy:'Galassia',blackhole:'Buco nero',neutron:'Stella di neutroni',quasar:'Quasar',comet:'Cometa',nebula:'Nebulosa',sun:'Stella'};
function tell(s){$('toast').textContent=s;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),4500)}
function add(o){objects.push(o);byId.set(o.id,o);return o}
function texture(name){const t=textureLoader.load(TEXTURE_ASSETS[name],undefined,undefined,()=>tell('Texture non disponibile: '+name));t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
function addLabel(o){if(o.label)return;o.label=true;const el=document.createElement('button');el.className='label';el.textContent=o.name;el.setAttribute('aria-label','Seleziona '+o.name);el.onclick=e=>chooseTarget(o,e);$('labels').append(el);labels.push({o,el});}
let glowMap;function glowMaterial(color,opacity=1){if(!glowMap){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'#ffffffff');g.addColorStop(.2,'#ffffffaa');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(0,0,64,64);glowMap=new T.CanvasTexture(c)}return new T.SpriteMaterial({map:glowMap,color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false})}
function logDepth(material){if(!material.isShaderMaterial)return;material.vertexShader=material.vertexShader.replace('void main(){','\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){').replace(/}\s*$/, '\n#include <logdepthbuf_vertex>\n}');material.fragmentShader=material.fragmentShader.replace('void main(){','\n#include <logdepthbuf_pars_fragment>\nvoid main(){\n#include <logdepthbuf_fragment>\n');material.needsUpdate=true;}
// Animated cellular surface: visual model of convection, not an MHD simulation.
function stellarSurface(o,map){
 const tex=map?texture(map):null;
 return new T.ShaderMaterial({
  uniforms:{time:{value:0},tint:{value:o.color instanceof T.Color?o.color:new T.Color(o.color)},photo:{value:tex},usePhoto:{value:!!tex}},
  vertexShader:`varying vec3 surface;varying vec2 texcoord;void main(){surface=position;texcoord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec3 surface;varying vec2 texcoord;uniform float time;uniform vec3 tint;uniform sampler2D photo;uniform bool usePhoto;
   vec3 jitter(vec3 p){
     return fract(sin(vec3(dot(p,vec3(73.3,17.1,41.7)),dot(p,vec3(21.9,37.7,51.3)),dot(p,vec3(53.3,67.1,19.7))))*43758.5453);
   }
   void main(){
     vec3 n=normalize(surface);
     float lon=time*.07*(1.-.25*n.y*n.y);
     vec3 grid=vec3(cos(lon)*n.x+sin(lon)*n.z,n.y,-sin(lon)*n.x+cos(lon)*n.z)*42.;
     vec3 cell=floor(grid),f=fract(grid);
     float nearest=8.,next=8.;
     for(int x=-1;x<=1;x++){for(int y=-1;y<=1;y++){for(int z=-1;z<=1;z++){
       vec3 j=vec3(float(x),float(y),float(z)),h=jitter(cell+j);
       vec3 r=j+.5+.31*sin(h*6.283185+time*(.8+.6*h.z))-f;
       float d=dot(r,r);next=d<nearest?nearest:min(next,d);nearest=min(nearest,d);
     }}}
     float lanes=smoothstep(.02,.23,next-nearest);
     vec3 base=usePhoto?texture2D(photo,vec2(fract(texcoord.x+lon/6.283185),texcoord.y)).rgb:tint;
     float deep=.62+.18*sin(12.*n.x+7.*n.z+time*.62+3.*sin(n.y*13.+time*.27));
     float medium=.84+.16*sin(47.*n.x+sin(28.*n.y+time*.64)+40.*n.z+time*.95);
     vec3 gran=base*(.62+deep*.31+medium*.25+.28*lanes);
     float hot=smoothstep(.72,1.,lanes)*(.5+.5*sin(time*1.5+deep*7.));
     vec3 c=gran+base*hot*.14;
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`
 });
}
function makeBody(o,map,emissive=false){
 const group=new T.Group();scene.add(group);o.mesh=group;
 const animated=(o.kind==='sun'||o.kind==='star')&&!renderer.isFallback;
 const mat=animated?stellarSurface(o,map):emissive?new T.MeshBasicMaterial({map:map?texture(map):null,color:map?0xffffff:o.color}):new T.MeshPhongMaterial({map:map?texture(map):null,color:map?0xffffff:o.color,shininess:8,specular:0x151515});
 const body=new T.Mesh(sphere,mat);group.add(body);o.body=body;if(animated)o.surface=mat;
 // Axes are equatorial north for Earth; other orientations are illustrative.
 body.rotation.x=Math.PI/2;
 // Keep this tilt fixed in the inertial scene while the surface spins about its own local axis.
 const pole=solarPole(o.id);
 if(pole)group.quaternion.setFromUnitVectors(V([0,0,1]),V(pole));
 if(o.id==='earth'){
  const atm=new T.Mesh(sphere,new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),3.);gl_FragColor=vec4(.15,.43,1.,f*.6);}`}));atm.scale.setScalar(1.035);group.add(atm);
 }
 if(o.id==='saturn'){
  const rg=new T.RingGeometry(1.24,2.27,160,1),col=[];
  for(let i=0;i<rg.attributes.position.count;i++){let x=rg.attributes.position.getX(i),y=rg.attributes.position.getY(i),r=Math.hypot(x,y);let k=.58+.18*Math.sin(r*115)+.12*Math.sin(r*353);if(r>1.91&&r<1.99)k=.08;col.push(k,k*.9,k*.72)}
  rg.setAttribute('color',new T.Float32BufferAttribute(col,3));const ring=new T.Mesh(rg,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.8,side:T.DoubleSide}));group.add(ring);
 }
 if(emissive&&o.kind!=='blackhole'){const glow=new T.Sprite(glowMaterial(o.color,.7));glow.scale.setScalar(6);group.add(glow)}
}
function colorTemperature(ci){return 4600*(1/(.92*ci+1.7)+1/(.92*ci+.62))}
function starColor(ci){let t=clamp(colorTemperature(ci),1800,30000)/100,r,g,b;if(t<=66){r=255;g=99.4708*Math.log(t)-161.1196;b=t<=19?0:138.5177*Math.log(t-10)-305.0448}else{r=329.6987*Math.pow(t-60,-.1332);g=288.1222*Math.pow(t-60,-.0755);b=255}return new T.Color(clamp(r,0,255)/255,clamp(g,0,255)/255,clamp(b,0,255)/255)}
function createStars(data){
 stars=data.map(r=>{const [id,name,ra,dec,d,mag,abs,ci,con,hip]=r;const p=V(eq(ra,dec,d===null?1e6:d*3.261563777));const color=new T.Color().setRGB(...stellarTint(clamp(colorTemperature(ci),1800,30000)));return add({id:'hyg'+id,name,kind:'star',pos:p,ra,dec,distanceKnown:d!==null,mag,abs,ci,con,hip,color,temperature:clamp(colorTemperature(ci),1800,30000),featured:['Sirius','Vega','Betelgeuse','Rigel','Polaris','Proxima Centauri','Rigil Kentaurus','Arcturus','Deneb','Antares','Altair','Capella'].includes(name),radius:solRadius*clamp(Math.pow(10,(4.83-abs)/5)*Math.pow(5772/colorTemperature(ci),2),.08,1500),desc:'Stella del catalogo HYG 4.1 · '+con+'. Coordinate J2000 e magnitudine osservata '+mag.toFixed(2)+'.',note:'Colore e temperatura stimati da B−V, non dal combustibile. La granulazione è illustrativa. '+(d===null?'Distanza non determinata: solo direzione osservata.':'Distanza di catalogo: '+formatDistance(d*3.261563777)+'.')})});
 const g=new T.BufferGeometry(),n=stars.length;g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('size',new T.BufferAttribute(new Float32Array(n),1));
 const m=new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{exposure:{value:1.3},pixel:{value:renderer.getPixelRatio()}},vertexShader:`attribute float size;varying vec3 c;uniform float pixel;void main(){c=color;gl_PointSize=size*pixel;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 c;uniform float exposure;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=exp(-r*r*4.5)*(1.-smoothstep(.8,1.,r));gl_FragColor=vec4(vec3(1.)-exp(-c*exposure),a);}`});starPoints=new T.Points(g,m);starPoints.frustumCulled=false;scene.add(starPoints);
 for(const o of stars.filter(x=>x.featured))addLabel(o);
 for(const o of stars)if(o.hip!=null&&!hipStars.has(Number(o.hip)))hipStars.set(Number(o.hip),o);
 const skyData=buildConstellationSky(figures,hipStars),pairs=skyData.pairs;
 skyFigures.clear();$('constellationLabels').replaceChildren();
 for(const [code,fig]of skyData.groups){
  const label=document.createElement('span');label.className='constellation-name';label.textContent=fig.name;label.dataset.code=code;label.hidden=true;
  $('constellationLabels').append(label);skyFigures.set(code,{...fig,center:V(fig.center),label});
 }
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(new Float32Array(pairs.length*4*6),3));
 lineObject=new T.LineSegments(lg,new T.LineBasicMaterial({color:0x78b5e1,transparent:true,opacity:.48,depthWrite:false}));
 lineObject.userData.pairs=pairs;lineObject.frustumCulled=false;scene.add(lineObject);

 $('dataStatus').textContent=stars.length.toLocaleString('it-IT')+' stelle HYG · '+skyFigures.size+' figure';
}
let seed=41721;function random(){seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}function normal(){return Math.sqrt(-2*Math.log(Math.max(1e-8,random())))*Math.cos(2*Math.PI*random())}
const galaxyMaps=new Map();
function milkyTexture(u,v,radius,angle){
 // Arm dust and bar are illustrative structures; the Gaia panel is never projected on this model.
 const warp=.1*Math.sin(angle*5+radius*36);
 const phase=(angle-Math.log(Math.max(.02,radius))*2.7+warp)*2;
 const lane=Math.exp(-((Math.sin(phase-.22))**2)*105);
 const arm=Math.exp(-(Math.sin(phase)**2)*13);
 const clumps=.5+.24*Math.sin(u*155+Math.sin(v*53)*3)+.19*Math.sin(v*137+Math.sin(u*65));
 const c=Math.cos(MILKY_WAY.barAngle),s=Math.sin(MILKY_WAY.barAngle);
 const bx=c*u+s*v,by=-s*u+c*v;
 const bar=.20*Math.exp(-(bx*bx*25+by*by*400));
 const bulge=.08*Math.exp(-radius*radius*160); // Il nucleo è soprattutto volumetrico, non dipinto sul disco.
 const dust=(.8*lane+.2*clumps)*Math.min(1,radius*6)*(1-radius);
 const spiral=(.22+arm*.78)*Math.exp(-radius*3.1)*(.46+.74*clumps)*(1-dust);
 const knots=arm*Math.max(0,clumps-.61)*Math.exp(-radius*2.7);
 const warm=Math.min(1,bar+bulge);
 return [148+warm*99+knots*90,160+warm*56-knots*70,185-warm*37+knots*80,Math.min(226,(bar+bulge+spiral+knots*.7)*210)];
}
function galaxyTexture(o){const type=o.id==='m87'?'elliptical':o.id==='ngc5128'?'dustlane':o.id==='lmc'||o.id==='smc'?'irregular':o.arms;const key=o.id==='milkyway'?'mw-structure':String(type);if(galaxyMaps.has(key))return galaxyMaps.get(key);const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const cx=canvas.getContext('2d'),im=cx.createImageData(512,512);for(let y=0;y<512;y++)for(let x=0;x<512;x++){const u=(x-255.5)/256,v=(y-255.5)/256,r=Math.hypot(u,v),a=Math.atan2(v,u);if(r>1)continue;if(o.id==='milkyway'){im.data.set(milkyTexture(u,v,r,a),(y*512+x)*4);continue}const noise=.5+.25*Math.sin(u*115+Math.sin(v*47)*2)+.18*Math.sin(v*179+Math.sin(u*71));const phase=Math.sin((a-Math.log(Math.max(.02,r))*2.7)*o.arms/2);const arm=Math.exp(-phase*phase*18);let disk=Math.exp(-r*4)*(0.13+arm*.9)*(0.6+noise*.4);if(type==='elliptical'||type==='dustlane')disk=Math.exp(-r*5)*.8;if(type==='irregular')disk*=.4+noise;const bulge=Math.exp(-r*r*180)*.75;let density=(disk+bulge)*Math.pow(1-r,1.3);if(type==='dustlane')density*=1-.88*Math.exp(-v*v*350);const k=(y*512+x)*4;im.data[k]=Math.min(255,155+bulge*100);im.data[k+1]=Math.min(255,155+bulge*66);im.data[k+2]=Math.min(255,170-bulge*30);im.data[k+3]=Math.min(210,density*210)}cx.putImageData(im,0,0);const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;galaxyMaps.set(key,map);return map}
function galaxy(o,count=12000,basis=null){
 const p=[],c=[];for(let i=0;i<count;i++){
  if(o.id==='milkyway'){
   const v=sampleMilkyWay(random);p.push(v.x,v.y,v.z);
   const central=v.population!=='disk';
   const color=new T.Color(central?0xffd5a5:random()<.18?0xaacbff:0xb8a7ae);
   color.multiplyScalar(central?.30:.20+random()*.35);c.push(color.r,color.g,color.b);continue;
  }
  let r,a,z,bulge=random()<.25;
  if(bulge){r=Math.pow(random(),1.7)*.25;a=random()*Math.PI*2;z=normal()*.07}else{r=Math.min(.99,-Math.log(Math.max(1e-5,random()*random()))*.17);a=(i%o.arms)*Math.PI*2/o.arms+Math.log(Math.max(.015,r))*2.7+normal()*.17;z=normal()*.013*(1+r)}
  let x=r*Math.cos(a),y=r*Math.sin(a);if(o.id==='m87'||o.id==='ngc5128'){r=Math.pow(random(),1.4)*.7;a=random()*Math.PI*2;x=r*Math.cos(a);y=r*Math.sin(a);z=normal()*.12*(1-r)}if(o.id==='lmc'||o.id==='smc'){x+=normal()*.1;y+=normal()*.08}p.push(x,y,z);let color=new T.Color(bulge?0xffd5a5:random()<.18?0xaacbff:0xb8a7ae);let k=bulge?.5:.2+random()*.35;color.multiplyScalar(k);c.push(color.r,color.g,color.b);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));o.detailCount=count;g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 const mat=new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{alpha:{value:1},exposure:{value:1.3},pixels:{value:1}},vertexShader:`varying vec3 c;uniform float pixels;void main(){c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=pixels;}`,fragmentShader:`varying vec3 c;uniform float alpha;uniform float exposure;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*3.)*(1.-smoothstep(.7,1.,r));gl_FragColor=vec4(vec3(1.)-exp(-c*exposure),a*alpha);}`});
 o.cloud=new T.Points(g,mat);o.cloud.frustumCulled=false;scene.add(o.cloud);
 if(basis){o.cloud.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(...basis))}
 else{
  const radial=o.pos.clone().normalize(),east=V([-radial.y,radial.x,0]).normalize(),north=new T.Vector3().crossVectors(radial,east).normalize(),pa=(o.pa||0)*DEG,inc=(o.inc||50)*DEG;
  const major=north.clone().multiplyScalar(Math.cos(pa)).addScaledVector(east,Math.sin(pa));const minor=new T.Vector3().crossVectors(radial,major).normalize();const tilted=minor.clone().multiplyScalar(Math.cos(inc)).addScaledVector(radial,Math.sin(inc));const axis=new T.Vector3().crossVectors(major,tilted).normalize();o.cloud.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(major,tilted,axis));
 }
 o.sheet=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:galaxyTexture(o),transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));o.sheet.quaternion.copy(o.cloud.quaternion);scene.add(o.sheet);
}
function initializeObjects(){
 const sun=add({id:'sun',name:'Sole',kind:'sun',pos:new T.Vector3(),radius:solRadius,color:0xffe6ad,featured:true,desc:'La nostra stella. Raggio medio 695.700 km; una unità astronomica separa circa il Sole dalla Terra.',note:'Texture fotografica, granulazione animata illustrativa in WebGL. Data della scena controllabile separatamente dai tempi di missione.'});makeBody(sun,'sun',true);addLabel(sun);
 for(const [id,name,r,el,rate,map,color]of planets){const o=add({id,name,kind:'planet',pos:V(orbit(el,rate,centuries)),radius:r/LY_KM,color,featured:true,desc:'Raggio medio '+r.toLocaleString('it-IT')+' km. Orbita calcolata con il modello kepleriano approssimato JPL.',note:'Posizione alla data della scena. Dimensioni fisiche; nessun ingrandimento dei pianeti.'});makeBody(o,map);addLabel(o);const points=[];for(let i=0;i<=256;i++)points.push(V(orbit(el,rate,centuries,i/256*Math.PI*2)));const g=new T.BufferGeometry().setFromPoints(points);o.orbit=new T.Line(g,new T.LineBasicMaterial({color,transparent:true,opacity:.16}));o.orbit.frustumCulled=false;scene.add(o.orbit);o.orbitReal=points;o.elements=[el,rate];}
 const earth=byId.get('earth'),moon=add({id:'moon',name:'Luna',kind:'moon',featured:true,pos:earth.pos.clone().add(V(moonOffset(0))),radius:1737.4/LY_KM,color:0xb8b8b5,desc:'Il satellite naturale della Terra. Raggio medio 1.737 km.',note:'Orbita lunare dimostrativa: il periodo è realistico, la fase iniziale è illustrativa.'});makeBody(moon,'moon');addLabel(moon);
 const mw=add({id:'milkyway',name:'Via Lattea',kind:'galaxy',pos:galaxyCenter.clone(),radius:52000,color:0xddbea0,arms:4,featured:true,desc:'La galassia che ci ospita. Il Sole è a circa 26.700 anni luce dal centro, vicino al braccio di Orione.',source:'https://www.jpl.nasa.gov/news/x-marks-the-spot-for-milky-way-formation/',note:'Modello illustrativo: disco, barra e rigonfiamento box/peanut ispirati a NASA/WISE ed ESO/VVV. Parametri visivi approssimati, non una ricostruzione dei dati né una simulazione NASA. Le particelle non sono stelle censite.'});galaxy(mw,52000,[galX,galY,galZ]);addLabel(mw);
 const gs=[['m31','Andromeda · M31',0.7123194444444444,41.26905555555555,2540000,110000,2,77.5,37.7],['m33','Triangolo · M33',1.5641361111111112,30.66022222222222,2730000,30000,2,54,23],['lmc','Grande Nube di Magellano',5.3911,-69.7561,163000,14000,1,35,170],['smc','Piccola Nube di Magellano',.8772,-72.8286,200000,8000,1,70,40],['m81','Bode · M81',9.925880555555555,69.06530555555555,11800000,45000,2,59,157],['m82','Sigaro · M82',9.931313888888889,69.6793888888889,12000000,19000,2,80,65],['m87','Virgo A · M87',12.513727777777778,12.39111111111111,55000000,65000,3,10,0],['ngc5128','Centaurus A',13.424338888888888,-43.01911111111111,13000000,48000,2,60,35]];
 for(const[id,name,ra,dec,d,r,arms,inc,pa]of gs){const o=add({id,name,kind:'galaxy',pos:V(eq(ra,dec,d)),ra,dec,radius:r,color:0xc2b6d2,arms,inc,pa,featured:id==='m31',desc:'Distanza indicativa dal Sole: '+formatDistance(d)+'. Centro in coordinate equatoriali J2000.',note:id==='m31'?'Disco ricostruito: inclinazione 77,5°, angolo di posizione 37,7°.':'Aspetto procedurale illustrativo; forma, orientazione e polvere non ricostruite da immagini.'});galaxy(o,9000);addLabel(o);}
 for(const [id,name,ra,dec,d,mass,source,diskDefault] of holes){
  const r=SCHWARZSCHILD_KM_PER_SOLAR_MASS*mass/LY_KM;
  const o=add({id,name,kind:'blackhole',pos:V(eq(ra,dec,d)),ra,dec,radius:r,mass,source,diskDefault,color:0xe6a45e,featured:id==='sgra'||id==='ton618',
   desc:'Massa indicativa: '+mass.toLocaleString('it-IT')+' masse solari. Diametro dell’orizzonte di Schwarzschild: '+formatDistance(r*2)+'.',
   note:(id==='ton618'?TON_DISTANCE_NOTE+' ':'')+'La lente si accende da vicino quando il buco nero è visibile. I controlli della lente aprono il modello separato.'});
  makeBody(o,null,true);o.body.material.color.set(0x000000);o.body.scale.setScalar(2.6);
  if(diskDefault){const disk=new T.Mesh(new T.RingGeometry(3,14,180,4),new T.MeshBasicMaterial({color:0xffa65e,side:T.DoubleSide,transparent:true,opacity:.7}));disk.rotation.x=.65;o.mesh.add(disk)}
  addLabel(o);
 }
 for(const [id,name,ra,dec,d,r,source] of neutronStars){
   const o=add({id,name,kind:'neutron',pos:V(eq(ra,dec,d)),ra,dec,radius:r/LY_KM,source,color:0xb5deff,featured:id==='psrj0740',
    desc:'Pulsar · raggio equatoriale stimato '+r.toLocaleString('it-IT')+' km.',note:'Aspetto illustrativo. La stima del raggio dipende dal modello.'});
   makeBody(o,null,true);addLabel(o);
 }
 const quasar=add({id:'3c273',name:'3C 273',kind:'quasar',pos:V(eq(12.485194,2.0525,2.5e9)),ra:12.485194,dec:2.0525,radius:solRadius*5000,color:0xb2d9ff,featured:true,desc:'Quasar nella Vergine: nucleo galattico attivo alimentato da accrescimento su un buco nero. Distanza divulgativa NASA: circa 2,5 miliardi di a.l.',note:'Posizione statica approssimata: non sono modellati espansione cosmica, distanza comovente e tempo di sguardo indietro.',source:'https://science.nasa.gov/missions/hubble/nasas-hubble-takes-the-closest-ever-look-at-a-quasar/'});makeBody(quasar,null,true);makeQuasar(scene,quasar);quasar.note+=' Disco e getto illustrativi, non una ricostruzione tomografica. Getto su scala di circa 300.000 anni luce (NASA 2024), orientamento 3D e luminosità non calibrati. Zoom per passare dal getto al disco.';addLabel(quasar);
 for(const c of COMETS){const o=add({...c,kind:'comet',pos:V(cometPosition(c,SCENE_EPOCH/86400000+2440587.5)),radius:c.radiusKm/LY_KM,color:0xb6aaa0,featured:true,desc:'Cometa periodica. Nucleo irregolare; elementi eliocentrici JPL Horizons al 14 dicembre 2026 TDB.',note:'Propagazione kepleriana a due corpi da elementi reali; non include perturbazioni o accelerazioni da getti. Differenza UTC/TDB trascurata. Forma, rotazione iniziale, chioma e code illustrative; attività attenuata oltre 4 UA. Per 67P: due lobi ispirati alle misure Rosetta, non il modello di forma ufficiale.'});makeBody(o,null);makeComet(scene,o);addLabel(o);const points=Array.from({length:513},(_,i)=>V(cometPosition(c,c.epochJD,i/512*360)));o.orbit=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0x9bd5de,transparent:true,opacity:.22}));o.orbit.frustumCulled=false;o.orbitReal=points;scene.add(o.orbit);}
 for(const n of NEBULAE){const o=add({...n,kind:'nebula',pos:V(eq(n.ra,n.dec,n.distance)),featured:true,note:'Centro J2000 da SIMBAD; distanza indicativa NASA. Volume, filamenti, profondità e colori illustrativi, non ricostruzione 3D NASA né luminosità calibrata. Le particelle rappresentano gas, non stelle individuali. Immagine Hubble su un piano di riferimento, attenuata di lato e dall’interno; non è una texture volumetrica.'});makeNebula(scene,o);addLabel(o);}

 const crabPulsar=add({id:'crabpulsar',name:'Pulsar del Granchio · PSR B0531+21',kind:'neutron',pos:V(eq(5+34/60+31.94/3600,22+52.1/3600,6500)),ra:5+34/60+31.94/3600,dec:22+52.1/3600,radius:12/LY_KM,color:0xbbdfff,source:'https://fermi.gsfc.nasa.gov/ssc/data/access/lat/3rd_PSR_catalog/3PC_HTML/J0534%2B2200.html',featured:false,desc:'Stella di neutroni che alimenta la Nebulosa del Granchio. Circa 30 rotazioni al secondo.',note:'Aspetto illustrativo. Raggio nominale di 12 km per visualizzazione, non una misura del raggio di questa pulsar. Distanza condivisa con M1; posizione J2000 del centro della pulsar.'});makeBody(crabPulsar,null,true);addLabel(crabPulsar);

}
function updateSolar(dt,reset=false){
 if(reset){sceneSeconds=0;cometCycle=null}else if(sceneRate)sceneSeconds=stepScene(sceneSeconds,dt,sceneRate,cometCycle?.end??Infinity);
 if(!reset&&!sceneRate)return;
 if(cometCycle&&sceneSeconds>=cometCycle.end){cometCycle.done=true;setSolarRate(0,true);tell('Giro completo di '+byId.get(cometCycle.id).name+': orbita terminata.')}
 // Positions and axial rotation use one calendar, not the ship clocks or animation time.
 for(const c of COMETS){const o=byId.get(c.id);o.pos.fromArray(cometPosition(c,(SCENE_EPOCH+sceneSeconds*1000)/86400000+2440587.5));updateComet(o,sceneSeconds)}
 for(const [id] of planets){const o=byId.get(id);o.pos.fromArray(planetPosition(...o.elements,sceneSeconds))}
 const earth=byId.get('earth'),moon=byId.get('moon');
 for(const id of ['sun','moon',...planets.map(p=>p[0])]){
   const o=byId.get(id);
   o.body.rotation.y=solarSpin(id,sceneSeconds);
 }
 moon.pos.fromArray(moonOffset(sceneSeconds)).add(earth.pos);
 if(reset||cometCycle?.done||performance.now()>=nextSolarUpdate){
   const label=sceneCalendar(sceneSeconds,sceneDate);$('solarDate').textContent=label;$('sceneCalendar').textContent=label;updateCometCycle();
   nextSolarUpdate=performance.now()+100;
 }
}
function select(o){if(cometCycle&&cometCycle.id!==o.id)setSolarRate(0);$('cometCycleControls').hidden=o.kind!=='comet';clearPair();stop();pointing=false;if(selected!==o)resetPan();selected=o;if(o.distanceKnown===false&&mode!=='sky')setMode('flight');$('targetBadge').textContent=(mode==='orbit'?'Segui: ':'Punta: ')+o.name;$('objectKind').textContent=kindNames[o.kind].toUpperCase()+(o.con?' · '+o.con:'');$('objectName').textContent=o.name;$('objectDesc').textContent=o.desc;$('objectNote').textContent=o.note||'';$('horizonLink').hidden=o.kind!=='blackhole';$('targetSource').hidden=!o.source;if(o.source)$('targetSource').href=o.source;$('gaiaLink').hidden=o.id!=='milkyway';$('coords').textContent=o.ra!==undefined?'α '+o.ra.toFixed(4)+' h · δ '+o.dec.toFixed(3)+'°':'Eliocentriche · J2000';$('visit').disabled=o.distanceKnown===false;$('travel').disabled=o.distanceKnown===false;for(const l of labels)l.el.classList.toggle('selected',l.o===o);markPairTargets();if(mode==='orbit'){distance=Math.max(pos.distanceTo(o.pos),minOrbit(o));const a=pos.clone().sub(o.pos);if(o.id==='milkyway')a.set(a.dot(galX),a.dot(galY),a.dot(galZ));theta=Math.atan2(a.y,a.x);phi=Math.acos(clamp(a.z/Math.max(a.length(),1e-25),-1,1));syncOrbit();}updateHud()}
function pointStarInSky(o){
 select(o);
 if(!skyBasis)return;
 const direction=o.pos.clone().sub(o.distanceKnown===false?E:pos).normalize().toArray();
 const where=altitudeAzimuth(skyBasis,direction);skyAz=where.az;skyAlt=Math.max(-1.48,Math.min(1.48,where.el));
 if(where.el<0)tell(o.name+' è sotto l’orizzonte a quest’ora.');
}
const isSolar=o=>o&&['sun','planet','moon'].includes(o.kind);
const earthMoon=()=>secondTarget&&[selected.id,secondTarget.id].sort().join('/')==='earth/moon';
const midpoint=()=>secondTarget?selected.pos.clone().lerp(secondTarget.pos,.5):selected.pos.clone();
function pairFrameDistance(){
 if(!secondTarget)return minOrbit(selected);
 const tan=Math.tan(camera.fov*DEG*.5)*Math.min(1,camera.aspect);
 const angular=Math.atan(tan*.86);
 const bound=selected.pos.distanceTo(secondTarget.pos)*.5+Math.max(selected.radius,secondTarget.radius);
 return Math.max(worldFloor(selected),worldFloor(secondTarget),bound/Math.sin(angular));
}
const orbitMinimum=()=>secondTarget?pairFrameDistance():minOrbit(selected);
function markPairTargets(){
 for(const el of $('results').querySelectorAll('button[data-id]')){
   const is=el.dataset.id===selected?.id||el.dataset.id===secondTarget?.id;
   el.classList.toggle('is-target',is);el.setAttribute('aria-pressed',String(is));
 }
 for(const l of labels)l.el.classList.toggle('paired',!!secondTarget&&(l.o===selected||l.o===secondTarget));
}
function syncPairUI(){
 $('pairGuide').hidden=!pairPicking;
 $('pairBanner').hidden=!secondTarget;
 $('pairAdd').textContent=pairPicking?'Annulla coppia':secondTarget?'Cambia secondo':'+ Secondo oggetto';
 $('pairAdd').setAttribute('aria-pressed',String(pairPicking));
 $('pairTime').hidden=!(secondTarget&&(isSolar(selected)||isSolar(secondTarget)));
 $('pairNames').textContent=secondTarget?selected.name+' + '+secondTarget.name:'';
 markPairTargets();
}
function clearPair(){
 if(!secondTarget&&!pairPicking)return;
 secondTarget=null;pairPicking=false;syncPairUI();
}
function chooseTarget(o,e){
 if(pairPicking||e?.ctrlKey||e?.metaKey){selectPair(o);return;}
 pickTarget(o);
}
function selectPair(o){
 if(!selected||!o||o===selected){tell('Scegli un oggetto diverso da '+(selected?.name||'quello attuale')+'.');return}
 if(selected.distanceKnown===false||o.distanceKnown===false){tell('Per seguire una coppia serve la distanza di entrambi gli oggetti.');return}
 stop();if(mode!=='orbit')setMode('orbit');
 secondTarget=o;pairPicking=false;framePair(true);syncPairUI();setDrawer('');updateHud();
}
function framePair(initial=false){
 if(!secondTarget)return;
 resetPan();
 if(initial){
   const axis=earthMoon()?V(solarPole('moon')):isSolar(selected)&&isSolar(secondTarget)?V(ecliptic(0,0,1)):V([.28,.45,.85]).normalize();
   theta=Math.atan2(axis.y,axis.x);phi=clamp(Math.acos(axis.z),.015,Math.PI-.015);
 }
 distance=pairFrameDistance()*1.04;syncOrbit();orbitCamera();
}
function updateCometCycle(){
 const progress=cometCycle?Math.min(1,Math.max(0,(sceneSeconds-cometCycle.start)/(cometCycle.end-cometCycle.start))):0;
 $('cometCycle').textContent=cometCycle&&!cometCycle.done?'Pausa giro':cometCycle?.done?'Ripeti giro completo · 20 s':'Un giro completo · 20 s';
 $('cometCycleState').textContent=cometCycle?(cometCycle.done?'Giro completato · in pausa':Math.round(progress*100)+'% dell’orbita'):'Orbita kepleriana dimostrativa';
}
function setSolarRate(rate,keepCycle=false){
 if(!keepCycle)cometCycle=null;updateCometCycle();sceneRate=rate;$('solarTime').value=String(positionFor(rate));$('solarValue').textContent=rateLabel(rate);$('solarTime').setAttribute('aria-valuetext',rateLabel(rate));$('pairRate').value=String(rate);
 $('pairPlay').textContent=rate?'Pausa orbite':'Avvia orbite';
}
function pickTarget(o){
 clearPair();
 if(mode==='sky'){pointStarInSky(o);return}
 if(mode==='orbit')setMode('flight');
 stop();select(o);pointing=true;
}
function skyDate(){
 const raw=$('skyUTC').value;const d=Date.parse(raw+'Z');return Number.isFinite(d)?d:Date.UTC(2026,11,15,21);
}
function getSkyBasis(){
 const lat=clamp(Number($('skyLat').value)||0,-89.9,89.9),lon=clamp(Number($('skyLon').value)||0,-180,180);
 return observerBasis(skyDate(),lat,lon);
}
function renderSkyCamera(){
 const earth=byId.get('earth'),up=zenithV.fromArray(skyBasis.up);
 pos.copy(earth.pos).addScaledVector(up,earth.radius+0.002/LY_KM);
 const view=new T.Vector3().fromArray(localDirection(skyBasis,skyAz,skyAlt));
 q.setFromRotationMatrix(tempMat.lookAt(E,view,up));
}
function selectFigure(code,resetTarget){
 skyCode=code;
 const fig=skyFigures.get(code);
 const opts=$('skyStars');opts.replaceChildren();
 const empty=document.createElement('option');empty.value='';empty.textContent='Scegli una stella';opts.append(empty);
 if(!fig)return;
 for(const o of fig.members){
   addLabel(o);const row=document.createElement('option');row.value=o.id;row.textContent=o.name+(o.distanceKnown===false?' · solo direzione':'');opts.append(row);
 }
 const dir=altitudeAzimuth(skyBasis,fig.center.toArray());
 skyAz=dir.az;skyAlt=clamp(dir.el,-1.48,1.48);
 if(resetTarget&&fig.members[0]){select(fig.members[0]);opts.value=fig.members[0].id;}
 if(dir.el<0)tell(fig.name+($('skyBelow').checked?' è sotto l’orizzonte: la stai esplorando in modalità didattica.':' è sotto l’orizzonte: attiva «Anche sotto l’orizzonte» per esplorarla.'));
}
function openSky(){
 stop();setMode('sky');skyBasis=getSkyBasis();
 $('showLines').checked=$('skyLines').checked;$('skyFigure').value='';selectFigure('',false);syncSkyOptions();
 renderSkyCamera();updateHud();
}
function drawHorizon(){
 const layer=$('skyHorizon');if(mode!=='sky'){layer.hidden=true;return}
 layer.hidden=false;
 const w=innerWidth,h=innerHeight;
 if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
 const ctx=layer.getContext('2d');if(!ctx)return;
 const basis=cameraBasis(),pts=groundPolygon(w,h,Math.tan(camera.fov*DEG*.5),basis,skyBasis.up);
 ctx.clearRect(0,0,w,h);if(!pts.length)return;
 if($('skyBelow').checked){ctx.beginPath();for(const [a,b]of horizonSegments(pts,w,h)){ctx.moveTo(...a);ctx.lineTo(...b)}ctx.setLineDash([9,6]);ctx.strokeStyle='#e2b971bb';ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([]);return;}
 ctx.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=pts[i];if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)}ctx.closePath();
 const grad=ctx.createLinearGradient(0,h*.45,0,h);grad.addColorStop(0,'#101d2e');grad.addColorStop(1,'#04080f');ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle='#5b88a88c';ctx.lineWidth=1;ctx.stroke();
}
function syncSkyOptions(){
 $('showLines').checked=$('skyLines').checked;
 $('skyViewState').textContent=$('skyBelow').checked?'Cielo completo · nomi sotto l’orizzonte in ambra. La parte sottostante non è osservabile da terra.':'Solo cielo sopra l’orizzonte locale.';
}
function updateConstellationLabels(ground){
 const container=$('constellationLabels');container.hidden=!ground||!$('skyNames').checked;
 if(container.hidden)return;
 for(const [code,fig]of skyFigures){
  const height=fig.center.dot(zenithV),below=height<0,screen=fig.center.clone().multiplyScalar(195).project(camera);
  const visible=aboveOrEnabled(height,$('skyBelow').checked)&&screen.z>-1&&screen.z<1&&Math.abs(screen.x)<.97&&Math.abs(screen.y)<.94;
  const label=fig.label;label.hidden=!visible;label.dataset.below=String(below);label.classList.toggle('constellation-selected',skyCode===code);
  if(visible){label.style.left=((screen.x+1)*innerWidth/2)+'px';label.style.top=((-screen.y+1)*innerHeight/2)+'px';}
 }
}
function cameraBasis(){return {r:V([1,0,0]).applyQuaternion(q).toArray(),u:V([0,1,0]).applyQuaternion(q).toArray(),f:V([0,0,-1]).applyQuaternion(q).toArray()}}
function setPlayState(){ $('play').textContent=moving?'■ Ferma':'▶ Play';$('play').setAttribute('aria-label',moving?'Ferma volo':'Avvia volo libero');$('travel').disabled=moving||selected?.distanceKnown===false;$('visit').disabled=selected?.distanceKnown===false; }
function stop(){moving=false;autopilot=false;keys.clear();setPlayState();}
function visit(o=selected){if(o.distanceKnown===false)return;stop();select(o);setMode('orbit');resetPan();distance=o.viewRadius?o.viewRadius*2:o.kind==='galaxy'||o.kind==='nebula'?o.radius*2.8:standoff(o);theta=.55;phi=o.id==='milkyway'?.45:1.2;if(o.kind==='nebula'){const view=o.pos.clone().negate().normalize();theta=Math.atan2(view.y,view.x);phi=Math.acos(view.z)}if(o.kind==='planet'||o.kind==='moon'){const lit=o.pos.clone().negate().normalize();const offset=new T.Vector3().crossVectors(lit,V([0,0,1])).normalize();const view=lit.multiplyScalar(.45).addScaledVector(offset,.9).normalize();theta=Math.atan2(view.y,view.x);phi=Math.acos(view.z)}syncOrbit();orbitCamera();updateHud();setDrawer('');}
function orbitCamera(dt=0){
 const a=damp(dt,13);
 theta+=(goalTheta-theta)*a;phi+=(goalPhi-phi)*a;
 if(secondTarget){const floor=pairFrameDistance();goalDistance=Math.max(goalDistance,floor);distance=Math.max(distance,floor)}
 distance*=Math.exp(Math.log(goalDistance/distance)*a);
 let v=V([Math.sin(phi)*Math.cos(theta),Math.sin(phi)*Math.sin(theta),Math.cos(phi)]);if(selected.id==='milkyway'&&!secondTarget)v=galX.clone().multiplyScalar(v.x).addScaledVector(galY,v.y).addScaledVector(galZ,v.z);panNow.lerp(panGoal,a);const pivot=midpoint().add(panNow);pos.copy(pivot).add(v.multiplyScalar(distance));lookAt(pivot)}
function lookAt(target){const m=new T.Matrix4().lookAt(pos,target,V([0,0,1]));q.setFromRotationMatrix(m)}
function setMode(m){if(m!=='orbit')clearPair();if(m==='orbit'&&selected?.distanceKnown===false){tell('Distanza non determinata: puoi puntare la direzione, ma non orbitarle attorno.');return}if(mode!==m)resetPan();mode=m;pointing=false;document.body.classList.toggle('atlas-sky',m==='sky');$('skyControls').hidden=m!=='sky';$('openSky').setAttribute('aria-pressed',String(m==='sky'));if(m!=='sky'){$('skyHorizon').hidden=true;camera.fov=55;camera.updateProjectionMatrix();}else{camera.fov=66;camera.updateProjectionMatrix();}$('recenterOrbit').hidden=m!=='orbit';if(selected)$('targetBadge').textContent=(m==='orbit'?'Segui: ':'Punta: ')+selected.name;$('orbitMode').classList.toggle('active',m==='orbit');$('flightMode').classList.toggle('active',m==='flight');$('reticle').hidden=m!=='flight';$('touchFlight').hidden=m!=='flight';$('navHelp').textContent=m==='orbit'?'Trascina per orbitare · rotella o pizzico: zoom · Shift + trascina o due dita: spostamento':'WASD spostamento · R/F quota · Q/E rollio · trascina per guardare · Spazio stop';if(m==='orbit'){stop();if(selected){distance=Math.max(pos.distanceTo(selected.pos),minOrbit(selected));let a=pos.clone().sub(selected.pos);if(selected.id==='milkyway')a.set(a.dot(galX),a.dot(galY),a.dot(galZ));theta=Math.atan2(a.y,a.x);phi=Math.acos(clamp(a.z/Math.max(a.length(),1e-25),-1,1));syncOrbit()}}}
function updateTimeScale(){const label=rateLabel(rateAt($('timeScale').value));$('timeValue').textContent=label;$('timeScale').setAttribute('aria-valuetext',label)}
function beta(){return signedSpeed($('speed').value,$('drive').checked)}
function updateSpeed(){$('driveHint').textContent=$('drive').checked?'Sotto la velocità della luce':'Superluminale · fantasia';const b=beta();$('speedValue').textContent=b.toLocaleString('it-IT',{maximumFractionDigits:Math.abs(b)<1?6:1})+' c';$('speedMax').textContent=(!$('drive').checked?'10¹² c':'0,999999 c')+' →';$('speedMin').textContent='← −'+(!$('drive').checked?'10¹² c':'0,999999 c');$('speed').setAttribute('aria-valuetext',b===0?'Fermo':(b<0?'Retromarcia ':'Avanti ')+Math.abs(b).toLocaleString('it-IT',{maximumFractionDigits:6})+' c');$('travel').textContent=b<0?'Allontanati':'Viaggia verso';$('travel').title=b<0?'Allontanati dal bersaglio mantenendolo in vista':'Raggiungi il bersaglio volando';$('timeMode').textContent=!$('drive').checked?'FTL · convenzione immaginaria':'Relatività speciale';$('gamma').textContent=!$('drive').checked?'γ non definito':'γ = '+(1/properFactor(b)).toLocaleString('it-IT',{maximumFractionDigits:4});}
function integrate(dt,b){if(!$('drive').checked)warpTime+=dt;else{earthTime+=dt;shipTime+=dt*properFactor(b)}}
function finishApproach(){
 stop();setMode('orbit');orbitCamera();tell('Arrivo a '+selected.name+' · orbita attiva');
}
function advance(dt,realDt){
 shipVector.set(0,0,0);
 const direction=new T.Vector3(),signed=beta(),b=Math.abs(signed),reverse=signed<0,warp=!$('drive').checked;
 if(!(moving||keys.size))return;
 if(b===0){integrate(dt,0);return}
 let limit=Infinity,epsilon=0,center=null;
 if(autopilot){
   center=selected.pos.clone().sub(pos);const dist=center.length();
   if(!reverse&&dist<=arrivalDistance){finishApproach();return}
   direction.copy(center).divideScalar(Math.max(dist,1e-30));if(reverse)direction.negate();
   limit=reverse?Infinity:dist-arrivalDistance;epsilon=epsFor(selected);
   lookAt(selected.pos);
 }else{
   direction.set((keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),(keys.has('KeyR')?1:0)-(keys.has('KeyF')?1:0),(keys.has('KeyS')?1:0)-((moving||keys.has('KeyW'))?1:0));
   if(direction.lengthSq()){
     direction.normalize().applyQuaternion(q);if(reverse)direction.negate();
     if(warp&&selected.distanceKnown!==false){
       center=selected.pos.clone().sub(pos);
       limit=entryDistance(...center.toArray(),...direction.toArray(),standoff(selected));
       epsilon=epsFor(selected);
     }
   }
 }
 if(direction.lengthSq()&&b>0){
   const wanted=b*dt/YEAR;
   const step=warp&&Number.isFinite(limit)?approachStep(limit,wanted/Math.max(realDt,1e-12),realDt,epsilon):Math.min(wanted,limit);
   if(autopilot&&step===limit){
     pos.copy(selected.pos).addScaledVector(direction,-arrivalDistance);
   }else pos.addScaledVector(direction,step);
   if(!warp&&step>0)shipVector.copy(direction).multiplyScalar(b);
   integrate(step/b*YEAR,b);
   if(Number.isFinite(limit)&&step===limit){finishApproach();return}
 }
 if(keys.has('KeyQ')||keys.has('KeyE'))q.multiply(new T.Quaternion().setFromAxisAngle(V([0,0,1]),(keys.has('KeyQ')?1:-1)*1.5*realDt));
 // Volo libero: protezione FTL per il bersaglio selezionato, non dinamica di collisione generale.
}
let catalogIndex=0,visibleStarIds=new Set();
function list(){let term=$('search').value.toLowerCase().trim();term=aliases[term]||term;const page=catalogPage(objects,{filter,query:term,visibleIds:visibleStarIds,page:catalogIndex});catalogIndex=page.page;const result=page.items;$('catalogCount').textContent=page.total.toLocaleString('it-IT')+' risultati · '+page.start+'–'+page.end;$('catalogPage').textContent=(page.page+1)+' / '+page.pages;$('catalogPrev').disabled=page.page===0;$('catalogNext').disabled=page.page+1>=page.pages;$('catalogPager').hidden=page.pages<=1;$('nakedEyeNote').hidden=filter!=='naked';$('results').replaceChildren();for(const o of result){const b=document.createElement('button'),dot=document.createElement('span'),txt=document.createElement('span'),title=document.createElement('span'),meta=document.createElement('span');dot.className='object-dot';let color=o.color instanceof T.Color?'#'+o.color.getHexString():'#'+new T.Color(o.color).getHexString();dot.style.background=o.kind==='blackhole'?'radial-gradient(circle,#000 35%,#e0a268 65%,#000)':o.kind==='galaxy'?'radial-gradient(ellipse,#ffe2bb, #847aaf 35%, transparent 72%)':color;title.className='object-title';title.textContent=o.name;meta.className='object-meta';meta.textContent=kindNames[o.kind]+' · '+(o.distanceKnown===false?'distanza sconosciuta':formatDistance(o.pos.length()));txt.append(title,meta);b.append(dot,txt);b.dataset.id=o.id;b.onclick=e=>{chooseTarget(o,e);if(!pairPicking)setDrawer('')};$('results').append(b)}if(!result.length){let p=document.createElement('p');p.className='muted';p.textContent='Nessun oggetto nel campione.';$('results').append(p)}markPairTargets()}
function updateHud(){if(!selected)return;if(secondTarget){const separation=selected.pos.distanceTo(secondTarget.pos);$('pairDistance').textContent=separation<.02*AU?Math.round(separation*LY_KM).toLocaleString('it-IT')+' km':formatDistance(separation);}$('distance').textContent=selected.distanceKnown===false?'Non determinata':formatDistance(pos.distanceTo(selected.pos));$('earthClock').textContent=formatTime(earthTime);$('shipClock').textContent=formatTime(shipTime);$('warpClock').hidden=warpTime===0;$('warpClock').textContent='Registro FTL separato: '+formatTime(warpTime)+' convenzionali';const d=pos.length();$('scaleName').textContent=d<.001?'SISTEMA SOLARE':d<1000?'VICINATO STELLARE':d<120000?'VIA LATTEA':d<1e8?'SPAZIO INTERGALATTICO':'UNIVERSO PROFONDO';$('sceneNote').textContent=pos.distanceTo(galaxyCenter)>50000?'Galassie: ricostruzioni illustrative':'Data della scena sotto gli orologi';}
function updateWorld(){
 scene.traverse(o=>{if(o.material?.isShaderMaterial&&!o.material.userData.logReady){logDepth(o.material);o.material.userData.logReady=true}});
 unit=Math.max(selected.radius*.05,Math.min(1e9,pos.distanceTo(selected.pos)),1e-12);camera.quaternion.copy(q);
 for(const o of objects){if(o.mesh){o.mesh.position.copy(o.pos).sub(pos).divideScalar(unit);o.mesh.scale.setScalar(o.radius/unit);o.mesh.visible=mode!=='sky'&&o.id!==inlineTarget&&o.mesh.position.length()<1e10 && (o.radius/Math.max(o.pos.distanceTo(pos),1e-30)>.000015||o===selected);if(o.surface&&o.mesh.visible)o.surface.uniforms.time.value=motionReduced?0:(performance.now()*.001)%10000;}
  if(o.cloud){o.cloud.position.copy(o.pos).sub(pos).divideScalar(unit);o.cloud.scale.setScalar((o.cloudRadius||o.radius)/unit);const angular=(o.cloudRadius||o.radius)/Math.max(pos.distanceTo(o.pos),1);o.cloud.material.uniforms.alpha.value=o.id==='milkyway'?clamp((pos.distanceTo(galaxyCenter)-1000)/10000,.05,.8):o.cloudOpacity??.9;o.cloud.material.uniforms.pixels.value=clamp(Math.sqrt(angular*innerHeight)*.55,1.3,5)*renderer.getPixelRatio();o.cloud.material.uniforms.exposure.value=+$('exposure').value;o.cloud.visible=mode!=='sky'&&angular>.000001;if(o.id==='milkyway'){
   const d=pos.distanceTo(o.pos)/o.radius;
   const n=d>6?.24:d>2?.58:1;
   o.cloud.geometry.setDrawRange(0,Math.floor(o.detailCount*n));
  }
  if(o.sheet){o.sheet.position.copy(o.cloud.position);o.sheet.scale.copy(o.cloud.scale);o.sheet.visible=o.cloud.visible;o.sheet.material.opacity=o.cloud.material.uniforms.alpha.value;if(o.photoAxis){const view=pos.clone().sub(o.pos),d=view.length(),face=Math.abs(view.normalize().dot(o.photoAxis));o.sheet.material.opacity=.85*face*face*Math.min(1,d/o.radius);}}}
  if(o.orbit){o.orbit.visible=mode!=='sky'&&$('showOrbits').checked&&pos.length()<.015;if(o.orbit.visible){const a=o.orbit.geometry.attributes.position.array;for(let i=0;i<o.orbitReal.length;i++){const p=o.orbitReal[i];a[i*3]=(p.x-pos.x)/unit;a[i*3+1]=(p.y-pos.y)/unit;a[i*3+2]=(p.z-pos.z)/unit}o.orbit.geometry.attributes.position.needsUpdate=true;}}
 }
 if(moonGuide){moonGuide.visible=!!(earthMoon()&&$('showOrbits').checked);
 if(moonGuide.visible){const a=moonGuide.geometry.attributes.position,p=byId.get('earth').pos;
   for(let i=0;i<moonGuide.userData.offsets.length;i++){const v=moonGuide.userData.offsets[i];a.setXYZ(i,(p.x+v[0]-pos.x)/unit,(p.y+v[1]-pos.y)/unit,(p.z+v[2]-pos.z)/unit)}a.needsUpdate=true;
 }}
 const a=starPoints.geometry.attributes.position.array,c=starPoints.geometry.attributes.color.array,s=starPoints.geometry.attributes.size.array;
 const ground=mode==='sky',t0=performance.now()/1000,vel=shipVector.length(),doppler=vel>1e-7;
 const up=ground?skyBasis.up:null,twinkle=ground&&$('skyTwinkle').checked&&!motionReduced;
 for(let i=0;i<stars.length;i++){
   const o=stars[i];let dx=o.pos.x-pos.x,dy=o.pos.y-pos.y,dz=o.pos.z-pos.z;
   if(o.distanceKnown===false||ground){dx=o.pos.x;dy=o.pos.y;dz=o.pos.z}
   const d=Math.max(1e-10,Math.hypot(dx,dy,dz)),nx=dx/d,ny=dy/d,nz=dz/d;
   const renderD=ground?200:clamp(d/unit,.2,1e7);
   a[i*3]=nx*renderD;a[i*3+1]=ny*renderD;a[i*3+2]=nz*renderD;
   const mag=ground||o.distanceKnown===false?o.mag:o.abs+5*Math.log10((d/3.261563777)/10);
   const flux=Math.pow(10,-.4*(mag-2));
   const radial=shipVector.x*nx+shipVector.y*ny+shipVector.z*nz;
   const factor=doppler?stellarDopplerFactor(vel,radial):1;
   const tint=factor!==1?stellarTint(dopplerTemperature(o.temperature,factor)):null;
   const height=up?nx*up[0]+ny*up[1]+nz*up[2]:1;
   const motion=twinkle&&height>0&&mag<4.2?atmosphericTwinkle({altitudeKm:.002,zenithCos:height,timeSeconds:t0,seed:i,strength:.82}):1;
   const visible=aboveOrEnabled(height,ground&&$('skyBelow').checked);
   const light=clamp(Math.sqrt(flux),.002,50)*(visible?(height<0?.65:motion):0);
   c[i*3]=(tint?.[0]??o.color.r)*light;c[i*3+1]=(tint?.[1]??o.color.g)*light;c[i*3+2]=(tint?.[2]??o.color.b)*light;
   s[i]=clamp(2+Math.log2(1+flux)*1.1,1,18);
   if(o===selected){
     o.shiftD=factor;o.apparentTint=tint;
     if(o.surface)o.surface.uniforms.tint.value.setRGB(...(tint??[o.color.r,o.color.g,o.color.b]));
   }
 }
 const shift=selected.kind==='star'&&doppler?'Doppler: '+(selected.shiftD>1.015?'verso il blu':selected.shiftD<.985?'verso il rosso':'minimo')+' · D '+(selected.shiftD||1).toFixed(2):'';
 if(shift!==lastDopplerStatus){$('starShift').textContent=shift;lastDopplerStatus=shift}
 for(const at of Object.values(starPoints.geometry.attributes))at.needsUpdate=true;starPoints.material.uniforms.exposure.value=+$('exposure').value;
 const show=ground?$('showLines').checked:$('showLines').checked&&pos.length()<.05;
 lineObject.visible=show;
 if(show){
   const buf=lineObject.geometry.attributes.position.array;let k=0;
   for(const [x,y,code] of lineObject.userData.pairs){
     // Tutte le 88 figure restano visibili anche quando si centra una singola figura.
     const a0=x.pos.clone().normalize(),b0=y.pos.clone().normalize();
     for(let j=0;j<4;j++){
       for(const n of [j,j+1]){
         const d=a0.clone().lerp(b0,n/4).normalize().multiplyScalar(ground?195:1e5);
         buf[k++]=d.x;buf[k++]=d.y;buf[k++]=d.z;
       }
     }
   }
   lineObject.geometry.setDrawRange(0,k/3);lineObject.geometry.attributes.position.needsUpdate=true;
 }

 const worldLit=([selected,secondTarget]).find(o=>o?.kind==='planet'||o?.kind==='moon');const reference=worldLit?.pos||pos;const sunDirection=reference.clone().negate().normalize();scene.userData.sunlight.position.copy(sunDirection.multiplyScalar(10));
 for(const o of [selected,secondTarget])if(o?.kind==='star'&&o.distanceKnown!==false&&!o.mesh){makeBody(o,null,true)}
 camera.updateMatrixWorld();updateConstellationLabels(ground);for(const {o,el}of labels){const rel=o.pos.clone().sub(pos),d=rel.length(),pairMember=!!secondTarget&&(o===selected||o===secondTarget),screen=rel.clone().divideScalar(unit).project(camera);let visible=(pairMember||$('showLabels').checked)&&screen.z<1&&screen.z>-1&&Math.abs(screen.x)<.95&&Math.abs(screen.y)<.94;if(ground&&(o.kind!=='star'||!aboveOrEnabled(rel.clone().normalize().dot(zenithV),$('skyBelow').checked)||(!o.featured&&o!==selected&&!skyFigures.get(skyCode)?.ids.has(o.id))))visible=false;if(!pairMember){if(['planet','moon','comet'].includes(o.kind)&&pos.length()>.01)visible=false;if(o.kind==='neutron'&&o!==selected)visible=false;if(['galaxy','nebula'].includes(o.kind)&&o.radius/Math.max(d,1)<.0002&&o!==selected)visible=false;if(o.kind==='star'&&d>10000&&o!==selected)visible=false;if(o.kind==='blackhole'&&o!==selected)visible=false;}el.hidden=!visible;if(visible){el.classList.toggle('paired-left',pairMember&&screen.x>.57);el.style.left=((screen.x+1)*innerWidth/2)+'px';el.style.top=((-screen.y+1)*innerHeight/2)+'px';}}
}
function bind(){
 comandi({dove:'#atlasHeader .top-actions',nascondi:'#atlasHeader,#drawerShade,#catalog,#destination,#sceneInfo,#skyControls,#reticle,#commandDrawer,#flightDock,#showDock,#touchFlight,#toast',attivo:()=>$('sizeView').hidden,cambia:via=>{if(via)setDrawer('');}});
 const toggleDock=hidden=>{$('flightDock').hidden=hidden;$('showDock').hidden=!hidden;document.body.classList.toggle('dock-hidden',hidden);if(hidden)$('showDock').focus()};
 $('hideDock').onclick=()=>toggleDock(true);$('showDock').onclick=()=>{toggleDock(false);$('hideDock').focus()};
 $('zeroSpeed').onclick=()=>{$('speed').value=0;updateSpeed()};
 $('visit').onclick=()=>visit();
 $('pairAdd').onclick=()=>{
   if(pairPicking){pairPicking=false;syncPairUI();setDrawer('',true);return}
   if(selected.distanceKnown===false){tell('La distanza di '+selected.name+' non è determinata.');return}
   pairPicking=true;syncPairUI();setDrawer('catalog');
 };
 $('pairClear').onclick=()=>{clearPair();visit();};
 $('pairFrame').onclick=()=>framePair(true);
 $('pairRate').replaceChildren(...TIME_RATES.map(rate=>new Option(rateLabel(rate),String(rate))));
 $('pairRate').onchange=()=>setSolarRate(+$('pairRate').value);
 $('pairPlay').onclick=()=>setSolarRate(sceneRate?0:earthMoon()?86400:2592000);$('aim').onclick=()=>pickTarget(selected);
 $('openSky').onclick=()=>{setDrawer('');openSky()};$('exitSky').onclick=()=>{setMode('flight');stop()};
 for(const [code,fig] of [...skyFigures].sort((a,b)=>a[1].name.localeCompare(b[1].name,'it'))){const o=document.createElement('option');o.value=code;o.textContent=fig.name;$('skyFigure').append(o);}
 $('skyFigure').onchange=e=>selectFigure(e.target.value,true);
 $('skyLines').onchange=syncSkyOptions;$('skyBelow').onchange=syncSkyOptions;
 $('showLines').onchange=()=>{$('skyLines').checked=$('showLines').checked;};
 $('skyStars').onchange=e=>{const o=byId.get(e.target.value);if(o)pointStarInSky(o)};
 for(const id of ['skyUTC','skyLat','skyLon'])$(id).onchange=()=>{skyBasis=getSkyBasis();selectFigure(skyCode,false)};

 $('travel').onclick=()=>{if(selected.distanceKnown===false)return;const d=pos.distanceTo(selected.pos);arrivalDistance=selected.kind==='galaxy'?(d<selected.radius*2?Math.min(100,d*.1):selected.radius*2):standoff(selected);setMode('flight');lookAt(selected.pos);autopilot=true;moving=true;setPlayState();tell(beta()<0?'Retromarcia: ti allontani da '+selected.name+'.':'Navigazione verso '+selected.name+'. In FTL la camera rallenta prima dell’arrivo.')};
 $('orbitMode').onclick=()=>{if(secondTarget)framePair();else if(mode==='orbit'){panGoal.set(0,0,0)}else setMode('orbit')};$('recenterOrbit').onclick=()=>{if(secondTarget)framePair();else panGoal.set(0,0,0)};$('flightMode').onclick=()=>setMode('flight');$('play').onclick=()=>{if(moving){stop();return}setMode('flight');moving=true;setPlayState()};
 $('catalogPrev').onclick=()=>{catalogIndex--;list();$('catalog').scrollTop=0};$('catalogNext').onclick=()=>{catalogIndex++;list();$('catalog').scrollTop=0};$('search').oninput=()=>{catalogIndex=0;list()};$('filters').onclick=e=>{const b=e.target.closest('button');if(!b)return;filter=b.dataset.kind;catalogIndex=0;for(const x of $('filters').children)x.classList.toggle('active',x===b);$('search').value='';list()};$('speed').oninput=updateSpeed;$('drive').onchange=()=>{stop();updateSpeed();if(!$('drive').checked)tell('FTL immaginario: orologi relativistici sospesi; durata in un registro separato.')};
 $('resetClock').onclick=()=>{earthTime=shipTime=warpTime=0;updateHud()};$('catalogToggle').onclick=()=>setDrawer(drawer==='catalog'?'':'catalog',true);$('commandsToggle').onclick=()=>setDrawer(drawer==='commands'?'':'commands',true);$('catalogClose').onclick=$('commandsClose').onclick=$('drawerShade').onclick=()=>setDrawer('',true);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drawer){e.preventDefault();e.stopPropagation();setDrawer('',true);}});$('help').onclick=()=>{stop();$('guide').showModal()};$('closeGuide').onclick=()=>$('guide').close();$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>tell('Schermo intero non supportato'))};
 $('cometCycle').onclick=()=>{if(selected.kind!=='comet')return;if(cometCycle&&!cometCycle.done){setSolarRate(0);return}const o=selected;if(mode!=='orbit')visit(o);const duration=360/o.n*DAY;cometCycle={id:o.id,start:sceneSeconds,end:sceneSeconds+duration,done:false};setSolarRate(duration/20,true);tell('Un giro completo di '+o.name+' in circa 20 secondi.');};
 $('solarTime').oninput=()=>setSolarRate(rateAt($('solarTime').value));
 $('timeScale').oninput=updateTimeScale;updateTimeScale();setSolarRate(sceneRate);
 $('resetSolar').onclick=()=>{setSolarRate(0);updateSolar(0,true)};
 const canvas=$('universe');
 bindPointers(canvas,{
   drag(dx,dy,e){
     if(mode==='sky'){skyAz-=dx*.006;skyAlt=clamp(skyAlt+dy*.006,-1.48,1.48);return}
     if(mode==='orbit'&&e?.shiftKey){orbitPan(dx,dy);return}
     if(mode==='orbit'){goalTheta-=dx*.006;goalPhi=clamp(goalPhi-dy*.006,.01,Math.PI-.01)}
     else{q.multiply(new T.Quaternion().setFromEuler(new T.Euler(-dy*.003,-dx*.003,0,'YXZ')));autopilot=false;pointing=false}
   },
   pinch(ratio,_x,_y,dx,dy){if(mode==='sky'){camera.fov=clamp(camera.fov/ratio,18,99);camera.updateProjectionMatrix()}else if(mode==='orbit'){goalDistance=clamp(goalDistance/ratio,orbitMinimum(),Math.max(1e11,orbitMinimum()*2));orbitPan(dx,dy)}},
   tap(x,y,event){
     const coord=new T.Vector2(x/innerWidth*2-1,-y/innerHeight*2+1);let best=null,bestD=25;
     const pickables=mode==='sky'?(skyFigures.get(skyCode)?.members??stars.filter(o=>o.mag<3.8)):objects.filter(o=>o.mesh||o.featured);
     for(const o of pickables){
       const ray=o.pos.clone().sub(o.distanceKnown===false?E:pos);if(mode==='sky'&&ray.clone().normalize().dot(zenithV)<0)continue;const pr=(mode==='sky'?ray.normalize().multiplyScalar(200):ray.divideScalar(unit)).project(camera);
       const d=Math.hypot((pr.x-coord.x)*innerWidth/2,(pr.y-coord.y)*innerHeight/2);
       if(pr.z<1&&pr.z>-1&&d<bestD){best=o;bestD=d}
     }
     if(best&&(best!==selected||pairPicking||event?.ctrlKey||event?.metaKey))chooseTarget(best,event);
   }
 });
 canvas.addEventListener('wheel',e=>{
   e.preventDefault();const dy=clamp(wheelPixels(e,innerHeight),-650,650);
   if(mode==='sky'){camera.fov=clamp(camera.fov*Math.exp(dy*.0016),18,99);camera.updateProjectionMatrix()}
   else if(mode==='orbit')goalDistance=clamp(goalDistance*Math.exp(dy*.0017),orbitMinimum(),Math.max(1e11,orbitMinimum()*2));
   else{$('speed').value=clamp(+$('speed').value-dy*.02,-100,100);updateSpeed()}
 },{passive:false});
 bindGaia();const details=bindSizeCompare(stop,{textures:TEXTURE_ASSETS,findObject:id=>id==='betelgeuse'?stars.find(o=>o.name==='Betelgeuse'):byId.get(id),formatDistance,pointAt:pickTarget});$('destinationDetails').onclick=()=>details(selected);
 bindLens(()=>selected,stop);
 window.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA','BUTTON','SUMMARY','A'].includes(e.target.tagName)||$('guide').open||$('gaiaView').open||!$('sizeView').hidden||$('lensView').open||drawer)return;if(mode==='sky'&&e.code.startsWith('Arrow')){e.preventDefault();skyAz+=(e.code==='ArrowRight'?.09:e.code==='ArrowLeft'?-.09:0);skyAlt=clamp(skyAlt+(e.code==='ArrowUp'?.09:e.code==='ArrowDown'?-.09:0),-1.48,1.48);return}if(mode==='orbit'&&e.code.startsWith('Arrow')){e.preventDefault();orbitPan(e.code==='ArrowLeft'?28:e.code==='ArrowRight'?-28:0,e.code==='ArrowUp'?28:e.code==='ArrowDown'?-28:0);return}if(e.code==='Space'){e.preventDefault();stop()}else if(e.code==='KeyH')visit(byId.get('earth'));else if(['KeyW','KeyS','KeyA','KeyD','KeyR','KeyF','KeyQ','KeyE'].includes(e.code)){e.preventDefault();if(mode!=='flight')setMode('flight');keys.add(e.code);autopilot=false}});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',stop);document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden)stop()});for(const b of $('touchFlight').children){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);autopilot=false};b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.key)}
 window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});setDrawer('');
}
function bindGaia(){
 const panel=$('gaiaView'),stage=$('gaiaStage'),map=$('gaiaMap');
 let scale=1,tx=0,ty=0;
 const draw=()=>{
   const w=stage.clientWidth||1,h=stage.clientHeight||1;
   const fw=Math.min(w,2*h),fh=fw/2;
   const bx=Math.max(0,(fw*scale-w)/2),by=Math.max(0,(fh*scale-h)/2);
   tx=clamp(tx,-bx,bx);ty=clamp(ty,-by,by);
   map.style.width=fw+'px';map.style.height=fh+'px';
   map.style.transform='translate(calc(-50% + '+tx+'px),calc(-50% + '+ty+'px)) scale('+scale+')';
   $('gaiaZoomLabel').textContent=Math.round(scale*100)+'%';
 };
 const zoom=(factor,x,y)=>{
   const bounds=stage.getBoundingClientRect();
   const ax=x===undefined?0:x-bounds.left-bounds.width/2, ay=y===undefined?0:y-bounds.top-bounds.height/2;
   const next=clamp(scale*factor,1,6),ratio=next/scale;
   tx=ax-(ax-tx)*ratio;ty=ay-(ay-ty)*ratio;scale=next;draw();
 };
 $('openGaia').onclick=()=>{stop();$('openGaia').setAttribute('aria-pressed','true');panel.showModal();draw();stage.focus()};
 $('gaiaLink').onclick=e=>{e.preventDefault();$('openGaia').click()};
 $('closeGaia').onclick=()=>panel.close();
 panel.addEventListener('close',()=>{$('openGaia').setAttribute('aria-pressed','false');$('openGaia').focus()});
 $('gaiaToModel').onclick=$('showGalaxy').onclick=()=>{if(panel.open)panel.close();visit(byId.get('milkyway'));setDrawer('')};
 $('gaiaPlus').onclick=()=>zoom(1.3);
 $('gaiaMinus').onclick=()=>zoom(1/1.3);
 $('gaiaFit').onclick=()=>{scale=1;tx=0;ty=0;draw()};
 stage.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-clamp(wheelPixels(e,stage.clientHeight),-550,550)*.0018),e.clientX,e.clientY)},{passive:false});
 bindPointers(stage,{drag(dx,dy){tx+=dx;ty+=dy;draw()},pinch(ratio,x,y,dx,dy){tx+=dx;ty+=dy;zoom(ratio,x,y)}});
 stage.addEventListener('keydown',e=>{
   const dx=e.key==='ArrowLeft'?45:e.key==='ArrowRight'?-45:0,dy=e.key==='ArrowUp'?45:e.key==='ArrowDown'?-45:0;
   if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.3)}
   else if(e.key==='-'){e.preventDefault();zoom(1/1.3)}
   else if(dx||dy){e.preventDefault();tx+=dx;ty+=dy;draw()}
 });
 window.addEventListener('resize',()=>{if(panel.open)draw()});
}
function animate(now){requestAnimationFrame(animate);if(!ready)return;const dt=Math.min(.1,(now-last)/1000);last=now;updateSolar(dt);
 if($('lensView').open||!$('sizeView').hidden||$('gaiaView').open||$('guide').open){inlineLens.hide();inlineTarget='';return}
 if(mode==='sky'){shipVector.set(0,0,0);renderSkyCamera()}
 else if(mode==='orbit'){shipVector.set(0,0,0);orbitCamera(dt)}
 else {
   if(pointing&&!autopilot){
     const target=selected.distanceKnown===false?pos.clone().add(selected.pos.clone().normalize()):selected.pos;
     if(pos.distanceToSquared(target)>1e-28)q.slerp(tempQ.setFromRotationMatrix(tempMat.lookAt(pos,target,V([0,0,1]))),damp(dt,9));
   }
   advance(dt*rateAt($('timeScale').value),dt);
 }
 if(mode!=='sky'&&$('autoLensToggle').checked){
   const basis=cameraBasis();
   inlineTarget=inlineLens.draw(now,pos,basis,lensObjects,innerWidth,innerHeight,Math.tan(camera.fov*DEG*.5));
 }else{inlineLens.hide();inlineTarget=''}
 updateWorld();renderer.toneMappingExposure=+$('exposure').value;renderer.render(scene,camera);drawHorizon();if(++frame%8===0)updateHud()}
async function start(){try{try{renderer=new T.WebGLRenderer({canvas:$('universe'),antialias:true,logarithmicDepthBuffer:true,powerPreference:'high-performance'});}catch(webglError){const c=document.createElement('canvas');c.id='universe';c.setAttribute('aria-label','Universo tridimensionale · rendering compatibile');$('universe').replaceWith(c);renderer=new CanvasRenderer(c);tell('Modalità compatibile Canvas: WebGL non disponibile su questo dispositivo.');}renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;scene=new T.Scene();scene.background=new T.Color(0x03060b);camera=new T.PerspectiveCamera(55,innerWidth/innerHeight,1e-8,1e12);scene.add(new T.AmbientLight(0x8cadd1,.14));const light=new T.DirectionalLight(0xfff3e0,3.3);scene.add(light);scene.userData.sunlight=light;initializeObjects();lensObjects=objects.filter(o=>o.kind==='blackhole');
 {const offsets=Array.from({length:129},(_,i)=>moonOffset(i/128*27.321661*DAY));
  moonGuide=new T.Line(new T.BufferGeometry().setFromPoints(offsets.map(V)),new T.LineBasicMaterial({color:0x83c5e0,transparent:true,opacity:.43}));
  moonGuide.userData.offsets=offsets;moonGuide.userData.pairGuide=true;moonGuide.frustumCulled=false;moonGuide.visible=false;scene.add(moonGuide);}
 
 inlineLens=attachInlineLens($('inlineLensCanvas'),$('inlineLensStatus'),()=>$('autoLensToggle').checked);
 updateSolar(0,true);renderer.objects=objects;const chunks=await Promise.all(Array.from({length:6},async(_,i)=>{const response=await fetch('./data/stars-'+i+'.json');if(!response.ok)throw Error('Catalogo stellare non disponibile');return response.json()}));createStars(chunks.flat());visibleStarIds=nakedEyeIds(stars);bind();select(byId.get('earth'));visit();list();updateSpeed();ready=true;last=performance.now();$('loading').style.display='none';requestAnimationFrame(animate);window.sim={visit:id=>visit(byId.get(id)),select:id=>select(byId.get(id)),snapshot:()=>({ready,renderMode:renderer.isFallback?"Canvas2D":"WebGL",selected:selected.id,pair:secondTarget?.id??null,midpoint:midpoint().toArray(),pairScreen:secondTarget?[selected,secondTarget].map(o=>o.pos.clone().sub(pos).divideScalar(unit).project(camera).toArray()):null,mode,moving,pointing,skyCode,constellations:skyFigures.size,earthTime,shipTime,warpTime,sceneSeconds,inlineTarget,locked:mode==='orbit',pan:panNow.toArray(),offset:pos.clone().sub(selected.pos).toArray(),position:pos.toArray(),starCount:stars.length,objects:objects.length,drawCalls:renderer.info.render.calls}),advance:(dt,displayDt)=>advance(dt,displayDt??dt/rateAt($('timeScale').value)),objects,renderer};}catch(e){$('loadingText').textContent='Avvio non riuscito: '+e.message+'. Apri con un server web e verifica il supporto WebGL.';console.error(e)}}
start();
