import * as T from './js/vendor/three.module.js';
import {AU,LY_KM} from './physics.mjs?v=0.1.0-2';
import {nebulaSamples,cometActivity} from './new-objects.mjs?v=0.1.11';
const noise=(k,n=1)=>{const v=Math.sin(k*127.1+n*311.7)*43758.5453;return v-Math.floor(v)};
export function pointCloud(scene,o,positions,colors){const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));const material=new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{pixels:{value:3},alpha:{value:.65},exposure:{value:1.3}},vertexShader:'varying vec3 c;uniform float pixels;void main(){c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=pixels;}',fragmentShader:'varying vec3 c;uniform float alpha;uniform float exposure;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.-exp(-c*exposure),exp(-r*r*4.)*(1.-smoothstep(.75,1.,r))*alpha);}'});o.cloud=new T.Points(geometry,material);o.cloud.frustumCulled=false;o.detailCount=positions.length/3;scene.add(o.cloud)}
export function makeNebula(scene,o){const {positions,colors}=nebulaSamples(o.id);pointCloud(scene,o,positions,colors);o.cloudRadius=o.radius;o.cloudOpacity=.12;
 const map=new T.TextureLoader().load('./assets/'+o.id+'.webp',texture=>{const im=texture.image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='destination-in';const g=x.createRadialGradient(c.width/2,c.height/2,c.width*.25,c.width/2,c.height/2,c.width*.5);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);texture.image=c;texture.needsUpdate=true});map.colorSpace=T.SRGBColorSpace;
 o.sheet=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
 const radial=o.pos.clone().normalize(),east=new T.Vector3(-radial.y,radial.x,0).normalize(),north=new T.Vector3().crossVectors(radial,east).normalize();o.sheet.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(east,north,radial));o.photoAxis=radial;scene.add(o.sheet);
}
export function makeComet(scene,o){const g=new T.SphereGeometry(1,32,20).toNonIndexed(),a=g.attributes.position;const data=[];
 const lobe=(sx,sy,sz,dx)=>{for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),rough=1+.045*Math.sin(x*31+y*19)*Math.sin(z*27+x*13);data.push(x*sx*rough+dx,y*sy*rough,z*sz*rough)}};
 if(o.id==='67p'){lobe(.66,.65,.36,-.30);lobe(.43,.45,.36,.60)}else lobe(1,.53,.53,0);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(data,3));geometry.computeVertexNormals();o.body.geometry=geometry;o.body.material.color.set(0x69625b);o.body.material.flatShading=true;o.body.material.needsUpdate=true;
 const positions=[],colors=[];
 for(let k=0;k<2000;k++){const t=(k+.5)/2000,a=noise(k,4)*Math.PI*2,w=(.008+.10*t)*Math.sqrt(noise(k,5));positions.push(Math.cos(a)*w*Math.sqrt(t),Math.sin(a)*w*Math.sqrt(t),t);colors.push(.1,.34*(1-t)+.08,.65*(1-t)+.1)}
 for(let k=0;k<1300;k++){const t=(k+.5)/1300,a=noise(k,6)*Math.PI*2,w=Math.sqrt(noise(k,7));positions.push(.18*t*t+Math.cos(a)*.11*t*w,Math.sin(a)*.09*t*w,.7*t);colors.push(.6*(1-t)+.05,.42*(1-t)+.05,.18*(1-t)+.03)}
 pointCloud(scene,o,positions,colors);o.cloudRadius=.02*AU;
}
export function updateComet(o,seconds){const activity=cometActivity(o.pos.length()/AU);o.cloudOpacity=activity*.65;o.cloudRadius=AU*(.0001+.025*activity);o.cloud.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),o.pos.clone().normalize());o.body.rotation.y=seconds/(o.id==='67p'?12.4*3600:2.2*86400)*Math.PI*2;}
export function makeQuasar(scene,o){o.body.material.color.set(0x131016);const ring=new T.Mesh(new T.RingGeometry(1.3,5,96),new T.MeshBasicMaterial({color:0xffcb96,side:T.DoubleSide,transparent:true,opacity:.8}));ring.rotation.x=.45;o.mesh.add(ring);o.mesh.userData.quasarDisk=true;
 const positions=[],colors=[];
 for(let k=0;k<5000;k++){const t=(k+noise(k,1))/5000,a=noise(k,2)*Math.PI*2,w=(.002+.025*t)*Math.sqrt(noise(k,3));positions.push(Math.cos(a)*w,Math.sin(a)*w,t);const knot=.6+.4*Math.sin(t*90)**2;colors.push(.18*knot,.38*knot,.8*knot)}
 pointCloud(scene,o,positions,colors);o.cloudRadius=300000;o.cloudOpacity=.7;o.cloud.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(-.6,.5,.6).normalize());o.viewRadius=450000;
}
