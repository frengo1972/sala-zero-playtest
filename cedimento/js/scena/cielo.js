// Cielo, sole e luce d'ambiente. La stessa formula colora lo sfondo, i riflessi, la foschia e l'acqua.
import * as THREE from '../vendor/three.module.js';

export const LUCI = { // alt: altezza del sole in gradi, az: direzione, nubi 0..1
  giorno:   { alt: 42, az: 38,  sole: '#fff1dc', forza: 3.6, alto: '#2f69b3', basso: '#b7cfe2', nubi: .45, foschia: .00030, esp: 1.12 },
  mattina:  { alt: 24, az: 62,  sole: '#ffe2ba', forza: 3.7, alto: '#3a72b8', basso: '#cbd6de', nubi: .38, foschia: .00040, esp: 1.2 },
  tramonto: { alt: 17, az: 70,  sole: '#ffd2a0', forza: 3.9, alto: '#3f69a8', basso: '#d9c6b2', nubi: .5,  foschia: .00036, esp: 1.2 },
  coperto:  { alt: 36, az: 20,  sole: '#e9edf2', forza: 1.7, alto: '#7e8f9f', basso: '#bcc6cc', nubi: .95, foschia: .0005, esp: 1.25 },
  deserto:  { alt: 48, az: 30,  sole: '#ffeccb', forza: 3.9, alto: '#3f77b8', basso: '#cfd2cb', nubi: .08, foschia: .00032, esp: 1.02 }
};
export const RUMORE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float rum(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int k=0;k<5;k++){ s+=a*rum(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
`;
export const CIELO = /* glsl */`
uniform vec3 uAlto,uBasso,uSole,uDirSole; uniform float uNubi,uOra;
vec3 cieloBase(vec3 d){ float y=max(d.y,0.),s=max(dot(d,uDirSole),0.); vec3 c=mix(uBasso,uAlto,1.-exp(-y*3.2)); c+=uSole*(pow(s,6.)*.10+pow(s,60.)*.22)*(1.-uNubi*.6); return c; }
vec3 cielo(vec3 d,bool nubi){ vec3 c=cieloBase(d); if(nubi&&d.y>.015){ vec2 p=d.xz/(d.y+.12)*1.15+uOra*.004; float n=fbm(p+fbm(p*1.7)*.35),k=smoothstep(.78-uNubi*.5,1.02-uNubi*.42,n+.12),o=fbm(p*1.02+uDirSole.xz*.16);
  vec3 lum=mix(vec3(.62,.68,.76),vec3(1.35),clamp((n-o)*3.+.55,0.,1.))*mix(vec3(.85),uSole,.4); lum*=mix(1.,.72,uNubi*uNubi); c=mix(c,lum,k*.92*smoothstep(.015,.16,d.y)); } return c; }
`;
const lin = c => new THREE.Color(c);

export class Cielo {
  constructor(renderer, nome) {
    const L = this.L = LUCI[nome] || LUCI.giorno, a = L.alt * Math.PI / 180, z = L.az * Math.PI / 180; this.dir = new THREE.Vector3(Math.cos(a) * Math.sin(z), Math.sin(a), Math.cos(a) * Math.cos(z));
    this.u = { uAlto: { value: lin(L.alto) }, uBasso: { value: lin(L.basso) }, uSole: { value: lin(L.sole) }, uDirSole: { value: this.dir }, uNubi: { value: L.nubi }, uOra: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...this.u, uDisco: { value: 1 } },
      vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: RUMORE + CIELO + 'uniform float uDisco; varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=cielo(d.y<0.?normalize(vec3(d.x,.001,d.z)):d,true); if(d.y<0.) c=mix(c,vec3(.20,.20,.19)*1.2,smoothstep(0.,-.25,d.y)); c+=uSole*uDisco*smoothstep(.99985,.99995,dot(d,uDirSole))*30.*(1.-uNubi*.9); gl_FragColor=vec4(c,1.); }' });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = -10;
    const s = new THREE.Scene(), m2 = mat.clone(); m2.uniforms = { ...this.u, uDisco: { value: 0 } }; m2.vertexShader = 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position*50.,1.); }'; const e = new THREE.Mesh(this.mesh.geometry, m2); e.frustumCulled = false; s.add(e);
    const g = new THREE.PMREMGenerator(renderer); this.env = g.fromScene(s, .01, 1, 200).texture; g.dispose(); m2.dispose();
    this.nebbia = new THREE.FogExp2(lin(L.basso).multiplyScalar(.96), L.foschia);
  }
}
