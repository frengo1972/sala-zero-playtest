import * as T from './vendor/three.module.js';

// Ogni elemento conserva il proprio perno. Il tempo può scorrere in entrambi i sensi.
const vertexShader=`
attribute vec4 info;
attribute vec3 perno;
varying vec3 P,N,C,L,S;
varying float tipo,urto,seme;
uniform float t,scala,modo,quota;
void main(){
 tipo=info.x;seme=info.y;
 vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
 vec3 nor=normalize(mat3(instanceMatrix)*normal);
 L=position;
 S=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 C=instanceColor;
 float l=length(perno.xz);
 float a=max(0.,t-(modo>=2.?quota*2.4:0.));
 float onda=(sqrt(a)*6.+a*1.13)*sqrt(scala);
 float fase=(onda-l)/3.;
 float forza=(1.-smoothstep(4.,28.,l/scala))*(modo>=2.?1.-smoothstep(.48,1.,quota):1.);
 float u=smoothstep(.0,2.+seme*2.,fase)*forza;
 vec2 dir=perno.xz/(l+.001);
 urto=u;
 if(tipo==0.)urto=0.;
 if(tipo==1.||tipo==2.){
  float k=u*(.22+.92*seme);
  p.xz+=dir*p.y*k*.53;
  p.y=perno.y+(p.y-perno.y)*max(.06,1.-k);
  p.xz+=dir*k*.33;
 }else if(tipo==3.||tipo==4.){
  float k=u*info.z;
  p.y-=k*max(0.,p.y-.09);
  p.xz+=dir*k*.68;
 }else if(tipo==5.||tipo==6.||tipo==7.){
  bool autoM=tipo==5.;
  float A=autoM?u*8.:u*(.24+.72*seme)+.022*sin(1.7*t+seme*31.)+.35*forza*sin(fase*2.)*exp(-abs(fase)*.55);
  mat2 rot=mat2(cos(A),sin(A),-sin(A),cos(A));
  p.xy=perno.xy+rot*(p.xy-perno.xy);
  nor.xy=rot*nor.xy;
  p.y+=autoM?forza*1.5*sin(3.14159*smoothstep(0.,2.8,fase))+.07*u:-(.18+.8*seme)*u;
  p.xz+=dir*u*(autoM?2.3:1.55);
  if(autoM)p.y-=u*info.z;
 }else if(tipo==8.){
  float b=clamp(fase*.37,0.,1.);
  p.y+=forza*(sin(3.14159*b)*info.z-b*perno.y*.95);
  p.xz+=dir*(b*info.w*forza);
  if(fase<=0.||forza<.1)p.y=-8.;
 }else if(tipo==9.){
  float b=clamp(a*.076*info.w,0.,1.);
  float k=scala*(1.-quota*.52);
  p.xz+=perno.xz*k*b;
  p.y+=k*4.*b*(1.-b)*info.z;
  if(modo!=3.||b<=0.||b>=1.||quota>.8)p.y=-9.;
 }
 P=p;N=nor;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const fragmentShader=`
varying vec3 P,N,C,L,S;
varying float tipo,urto,seme;
uniform float t,modo,quota;
float hash(vec2 p){return fract(sin(dot(mod(p,113.),vec2(17.23,31.43)))*3405.123);}
void main(){
 if(P.y<-.01)discard;
 if(modo==3.&&tipo<8.&&length(P.xz)<5.*smoothstep(1.,4.,t)*(1.-smoothstep(.48,1.,quota)))discard;
 vec3 albedo=C;
 float nl=dot(N,vec3(-.72,.59,-.36));
 float cielo=smoothstep(.0,5.,P.y);
 float br=.59+.53*max(.0,nl)+.14*N.y;
 vec3 c=albedo*br;
 if(tipo==1.&&abs(N.y)<.2){
  vec2 uv=vec2(abs(N.x)>.5?L.z*S.z:L.x*S.x,(L.y+.5)*S.y);
  vec2 g=uv*vec2(9.,6.6);
  vec2 cel=fract(g);
  float dado=hash(floor(g)+seme);
  float ventana=smoothstep(.08,.14,cel.x)*smoothstep(.21,.32,cel.y);
  float aa=1.-smoothstep(.25,1.9,length(fwidth(g)));
  vec3 vidrio=mix(vec3(.076,.124,.16),vec3(.39,.55,.68),cielo*.72+.2*dado);
  vidrio+=.12*max(.0,nl);
  if(dado>.91&&urto<.1)vidrio=vec3(.96,.75,.49);
  c=mix(c,vidrio*br,mix(.37,ventana,aa));
  c*=.77+.23*cielo;
 }
 if(tipo==0.){
  c*=.85+.22*hash(floor(P.xz*9.));
 }
 if(tipo==9.&&modo==2.)c=vec3(.85,.94,1.);
 c*=1.-.68*urto;
 if(urto>.18&&modo<2.&&seme>.51&&tipo==1.){
  float f=hash(floor(P.xy*vec2(6.,4.))+floor(t*5.)*.1);
  c+=vec3(1.,.34,.04)*step(.81,f)*urto;
 }
 gl_FragColor=vec4(c,1.);
}`;
export function genera(scena,U,luogo){
 let seed=7221;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const dati=[],obj=new T.Object3D(),col=new T.Color();
 function cubo(x,y,z,w,h,d,c,tipo=0,pivot=[x,0,z],s=rnd(),k=1,b=1,rz=0,rx=0,ry=0){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);obj.updateMatrix();
  dati.push([obj.matrix.clone(),col.set(c).convertLinearToSRGB().clone(),pivot,[tipo,s,k,b]]);
 }
 const strada=0x4a5054,ferro=0xaa5038;
 function casa(x,z,H,torre=false){
  const w=.5+rnd()*.56,d=.6+rnd()*.46,p=[x,.13,z],s=rnd();
  const c=[0xbab3a4,0x939fa1,0xc0ad9a,0x657785,0x998474,0x88909a,0xb7b9b1][Math.floor(rnd()*7)];
  cubo(x,H/2+.13,z,w,H,d,c,1,p,s);
  if(H>1.3){
   cubo(x,H+.13+H*.047,z,w*.73,H*.094,d*.7,c,1,p,s);
   cubo(x,H*1.095+.18,z,w*.54,.12,d*.32,0x697478,2,p,s);
   if(torre||H>6.8)cubo(x,H*1.19,z,.038,H*.24,.038,0xa0a4a4,2,p,s);
  }else{
   for(let j of [-1,1])cubo(x+j*w*.254,H+.21,z,w*.62,.07,d*1.1,s>.5?0x9a5945:0x5c6670,2,p,s,1,1,-j*.38);
  }
  if(Math.abs(x)<20&&Math.abs(z)<18)for(let i=0;i<4;i++)cubo(x+rnd()*.4,H*rnd(),z,.045+rnd()*.12,.07,.07,c,8,p,s,1+3*rnd(),1+5*rnd());
 }
 function auto(x,z,y,ponte=false){
   const p=[x,y,z],s=rnd(),k=ponte?y*.93:0;
   cubo(x,y+.059,z,.116,.084,.257,[0xdd9b35,0xc9cbc5,0xa24a36,0x26374a][Math.floor(4*s)],5,p,s,k);
   cubo(x,y+.12,z,.108,.056,.14,0x3e5463,5,p,s,k);
   if(ponte){
    for(let m of [-1,1])cubo(x+m*.038,y+.07,z+.13,.023,.019,.01,0xff6531,5,p,s,k);
    cubo(x,y+.15,z,.11,.008,.13,0xa0a5a9,5,p,s,k);
   }
   for(let a of [-1,1])cubo(x,y+.025,z+a*.081,.13,.047,.048,0x232627,5,p,s,k);
 }
 function nave(x,z,k){
  let p=[x,.1,z],s=rnd();
  function pezzo(dx,y,dz,w,h,d,c){cubo(x+dx*k,y*k,z+dz*k,w*k,h*k,d*k,c,6,p,s)}
  pezzo(0,.15,0,3.8,.4,.88,0x323d46);pezzo(0,.034,0,3.78,.11,.9,0x983b28);
  pezzo(0,.38,0,3.96,.07,.91,0x818283);
  pezzo(-1.25,.65,0,.62,.56,.78,0xe2dfd2);pezzo(-1.25,.88,0,.71,.085,.8,0x263841);
  pezzo(-1.23,1.11,0,.03,.45,.03,0x45454a);pezzo(-1.66,.72,0,.19,.61,.24,0x8c4231);
  for(let i=0;i<5;i++)for(let j of [-1,1])pezzo(-.49+i*.47,.53,j*.19,.43,.28,.35,[0x9d503a,0xb2a47e,0x416165,0x6a7579][Math.floor(rnd()*4)]);
 }
 function ponte(x){
  const h=1.42;
  for(let i=0;i<48;i++){
   let z=8+i*.5,p=[x,0,z],s=.5,k=.51+.44*Math.cos((z-20)*.53);
   cubo(x,h,z,1.49,.14,.51,strada,3,p,s,k);
   for(let j of [-1,1]){
    let pos=x+j*.68;
    cubo(pos,h+.08,z,.07,.29,.51,ferro,3,p,s,k);
    let altezza=1.9+3.1*Math.pow((z-20)/6,2);
    if(z<14||z>26)altezza=5.-Math.abs(Math.abs(z-20)-6)*.54;
    let der=(z<14||z>26)?-Math.sign(z-20)*.54:.172*(z-20);
    cubo(pos,altezza,z,.058,.06,.55*Math.hypot(1,der),ferro,3,p,s,k,1,0,-Math.atan(der));
    cubo(pos,(altezza+h)/2,z,.019,altezza-h,.019,0x644337,4,p,s,k);
   }
   for(let j of [-1,1])cubo(x+j*.31,h+.075,z,.018,.009,.29,0xe4ddbb,3,p,s,k);
   if(i%3===0)auto(x+(rnd()>.5?.42:-.42),z,h+.08,true);
  }
  for(let z of [14,26]){
   for(let j of [-1,1])cubo(x+j*.68,2.65,z,.25,5.3,.33,ferro,3,[x,0,z],.41,.2);
   for(let y of [1,3.65,4.9])cubo(x,y,z,1.43,.22,.28,ferro,3,[x,0,z],.41,.2);
   cubo(x,.18,z,2.16,.52,.71,0x97918b);
  }
 }
 if(luogo!==2){
  for(let zona of (luogo===3?[[-44,44]]:[[-52,10],[30,53]])){
   let [da,a]=zona;
   if(luogo!==3)cubo(0,.02,(da+a)/2,114,.18,a-da,luogo===3?0xa98c68:0x505555);
   for(let i=-16;i<=16;i++)for(let j=Math.ceil(da/3);j<=Math.floor((a-1)/3);j++){
    let x=i*3,z=j*3;
    if(luogo===3&&Math.abs(z)>19)continue;
    if(luogo===0&&Math.abs(x)>35&&rnd()>.35)continue;
    if(luogo!==0&&rnd()>.39)continue;
    if(luogo!==3)cubo(x,.126,z,2.62,.023,2.53,luogo===0?0x848582:0x898467);
    for(let o of [-.61,.61])for(let q of [-.62,.62]){
     if((x===0||x===3)&&z>=6&&z<=33)continue;
     if(Math.abs(x-12)<3&&z>=30&&z<39)continue;
     let haut=.29+rnd()*.43;
     if(luogo===0){
      const amas=Math.exp(-((Math.abs(x)-10)**2+z*z)*.005);
      haut+=rnd()**2*(1.9+amas*6.4)*(z<10?1:.19);
     }
     casa(x+o,z+q,haut);
    }
    if(Math.abs(x)<21&&Math.abs(z)<35)auto(x+1.49,z,.13);
   }
  }
  if(luogo===0){
   // La guglia e gli arretramenti dei grattacieli storici.
   for(let [x,z,H] of [[-11,6,10.4],[10,-3,11.1],[-19,-10,8.5],[21,3,7.8]]){
    let pivot=[x,.13,z], s=rnd();
    for(let i=0;i<5;i++){
     let w=1.48-i*.24,y=i===0?0:H*(.5+.1*i),h=H*(i===0?.6:.1);
     cubo(x,.13+y+h*.5,z,w,h,w,0xbfb8aa,1,pivot,s);
    }
    cubo(x,H*1.11,z,.067,H*.24,.067,0x939999,2,pivot,s);
   }
  }
  if(luogo!==3){ponte(1.5);ponte(-30);for(let x of [-21,-10,8,17,28])nave(x,16+rnd()*9,.72+rnd()*.5)}
 }else{
   for(let i=0;i<48;i++){let b=rnd()*6.28,l=5+rnd()*38;nave(Math.cos(b)*l,Math.sin(b)*l,.48+rnd()*1.04)}
   nave(9,19,1.4);
 }
 // Getti di materiale disposti lungo archi, con dispersione crescente.
 for(let i=0;i<34;i++){
  const angle=rnd()*6.28,l=6+rnd()*11,h=2+rnd()*8;
  for(let j=0;j<85;j++){
   let b=angle+(rnd()-.5)*.11,r=.16+rnd()*.91,w=.026+.18*(1.-r);
   cubo(0,0,0,w,w,w,0xb6987e,9,[l*Math.cos(b),0,l*Math.sin(b)],rnd(),h*r,.28+r*.91);
  }
 }
 const geo=new T.BoxGeometry(),mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:U});
 const mesh=new T.InstancedMesh(geo,mat,dati.length);
 geo.setAttribute('perno',new T.InstancedBufferAttribute(new Float32Array(dati.flatMap(e=>e[2])),3));
 geo.setAttribute('info',new T.InstancedBufferAttribute(new Float32Array(dati.flatMap(e=>e[3])),4));
 dati.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
 mesh.frustumCulled=false;scena.add(mesh);
 return ()=>{scena.remove(mesh);geo.dispose();mat.dispose();mesh.dispose()};
}

export function creaVettori(scena){
 const mezzi=Array.from({length:4},()=>new T.Group());
 scena.add(...mezzi);
 function parte(i,x,y,z,w,h,d,c,angolo=0,sfera=false){
  let m=new T.Mesh(sfera?new T.SphereGeometry(.5,24,14):new T.BoxGeometry(),new T.MeshStandardMaterial({color:c}));
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.y=angolo;mezzi[i].add(m);
 }
 const argento=0xd6dde1,scuro=0x6a767e;
 parte(0,0,0,0,3.6,.47,.47,argento,0,true);parte(0,.97,.16,0,.79,.27,.39,scuro,0,true);
 for(let j of [-1,1]){
  parte(0,-.17,0,j*1.17,.77,.085,2.48,argento,-j*.27);
  parte(0,-1.31,.1,j*.46,.41,.075,.94,argento,-j*.26);
  for(let k of [.75,1.48])parte(0,.15-k*.23,-.13,k*j,.91,.26,.26,scuro,0,true);
 }
 parte(0,-1.39,.31,0,.48,.64,.08,0x737a7d);
 for(let j of [-1,1]){
  for(let k=0;k<8;k++)parte(0,.64-k*.21,.064,.209*j,.078,.073,.043,0x273342,0,true);
  parte(0,-.52,0,j*2.34,.53,.067,.11,0x833a30);
  for(let k of [.75,1.48])parte(0,.58-k*.23,-.13,k*j,.13,.17,.17,0x9ca5af,0,true);
 }
 parte(1,0,0,0,.26,1.88,.26,argento,0,true);parte(1,0,.82,0,.32,.31,.32,0x584d45);
 parte(1,0,.73,0,.68,.38,.04,scuro);parte(1,0,.73,0,.04,.38,.68,scuro);
 parte(2,0,0,0,7.,1.22,1.22,scuro,0,true);parte(2,-.55,.65,0,1.05,1.,.41,scuro);
 parte(2,-.64,1.24,0,.07,.42,.07,scuro);parte(2,-2.61,.46,0,.41,.78,.1,scuro);
 parte(3,0,0,0,.41,.87,.41,scuro,0,true);parte(3,0,.38,0,.38,.22,.38,argento);
 const luce=new T.DirectionalLight(0xfff2dc,2.2);luce.position.set(-20,30,4);scena.add(luce,new T.HemisphereLight(0xf0f6ff,0xa69483,1.36));
 return (t,tipo,h)=>{
  const [aereo,missile,sub,bomba]=mezzi;
  mezzi.forEach(o=>o.visible=false);
  let u=(t+8)/8;
  aereo.position.set(26*(u-.48),h+12,0);
  bomba.position.set(0,h+12*(1-Math.max(0,(u-.48)/.52)**2),0);
  missile.position.set(-9*(1-u),h+20*(1-u),0);missile.rotation.z=.43;
  if(tipo===0){aereo.visible=t<4;bomba.visible=t<0&&u>=.48;return u<.48?aereo:bomba}
  if(tipo===1||tipo===2){
   missile.visible=t<0;
   if(tipo===2){
    sub.visible=true;sub.position.set(-10,.04,17);
    missile.position.set(-10*(1-u),.5+Math.sin(u*Math.PI)*15+h*u,17*(1-u));
    missile.rotation.z=Math.atan2(10,-47*Math.cos(u*Math.PI));
   }
   return missile;
  }
  return null;
 };
}