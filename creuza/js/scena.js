// Disegno: luce, cielo, camere, ombra che segue la bici, bagliore e scia di velocità.
import * as THREE from './vendor/three.module.js';
const CIELO = `
float hq(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float nq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);} float fq(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*nq(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 cielo(vec3 d,vec3 S,float t){ float h=max(d.y,0.),m=max(dot(d,S),0.); vec3 c=mix(vec3(.62,.74,.86),vec3(.115,.285,.60),pow(h,.48)); c=mix(c,vec3(.93,.86,.74),pow(1.-h,9.)*.55); c+=vec3(1.,.72,.42)*(.10*pow(m,6.)+.30*pow(m,60.));
 if(d.y>.015){ vec2 p=d.xz/(d.y+.12)*1.05+vec2(t*.004,0.); float n=fq(p),n2=fq(p+S.xz*.12); float k=smoothstep(.47,.74,n)*smoothstep(.015,.16,d.y); vec3 nu=mix(vec3(.55,.60,.68),vec3(1.22,1.17,1.08),clamp(.55+(n-n2)*3.6,0.,1.)); c=mix(c,nu,k*.88);} return c; }`;
export class Scena {
  constructor(canvas, liv) {
    const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); R.shadowMap.enabled = liv > 0; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping; R.autoClear = false; this.liv = liv;
    this.s = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(78, 1, .06, 16000); this.s.fog = new THREE.FogExp2('#b4c4d2', .00021);
  }
  luce(sole) {
    const S = this.sole = new THREE.Vector3(...sole).normalize(), L = this.L = new THREE.DirectionalLight('#ffe6c2', 4.1); L.castShadow = this.liv > 0; const n = this.liv > 1 ? 3072 : 2048; L.shadow.mapSize.set(n, n); const c = L.shadow.camera, q = this.q = this.liv > 1 ? 38 : 30; c.left = c.bottom = -q; c.right = c.top = q; c.near = 1; c.far = 260; L.shadow.bias = -.0004; L.shadow.normalBias = .035; this.s.add(L, L.target, new THREE.HemisphereLight('#dfe4ea', '#b9a184', 1.35));
    const u = this.uc = { S: { value: S }, t: { value: 0 } }, geo = new THREE.SphereGeometry(1, 32, 20), mat = s => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position=p.xyww; }', fragmentShader: CIELO + `uniform vec3 S; uniform float t; varying vec3 d; void main(){ vec3 D=normalize(d); vec3 c=cielo(D,S,t); ${s ? 'c+=vec3(30.,24.,16.)*smoothstep(.99985,.99993,dot(D,S));' : 'if(D.y<0.) c=mix(vec3(.62,.70,.78),vec3(.27,.25,.22),smoothstep(0.,-.25,D.y));'} gl_FragColor=vec4(c,1.); }` });
    const v = this.volta = new THREE.Mesh(geo, mat(true)); v.frustumCulled = false; v.renderOrder = -10; this.s.add(v); const e = new THREE.Scene(); e.add(new THREE.Mesh(geo, mat(false))); const P = new THREE.PMREMGenerator(this.R); this.s.environment = P.fromScene(e, 0, .1, 10).texture; this.s.environmentIntensity = .5;
  }
  taglia(w, h, dpr) { this.w = w; this.h = h; const R = this.R; R.setPixelRatio(1); R.setSize(Math.round(w * dpr), Math.round(h * dpr), false); this.misura(Math.round(w * dpr), Math.round(h * dpr)); this.cam.aspect = w / h; }
  misura(W, H) {
    const H16 = THREE.HalfFloatType; this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(W, H, { type: H16, samples: this.liv ? 4 : 0 }); this.bl?.forEach(b => b.dispose()); this.bl = [4, 8, 16].flatMap(k => [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, W / k | 0), Math.max(2, H / k | 0), { type: H16, depthBuffer: false })));
    if (!this.qs) { const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', M = (f, u) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false }); this.oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.qs = new THREE.Scene(); this.qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.qm.frustumCulled = false; this.qs.add(this.qm);
      this.mSf = M('varying vec2 v; uniform sampler2D t; uniform vec2 d; uniform float soglia; void main(){ vec3 c=vec3(0.); float w[5]; w[0]=.227; w[1]=.194; w[2]=.121; w[3]=.054; w[4]=.016; for(int i=-4;i<=4;i++){ vec3 q=min(texture2D(t,v+d*float(i)).rgb,vec3(12.)); float l=max(q.r,max(q.g,q.b)); q*=max(0.,l-soglia)/max(l,.001); c+=q*w[abs(i)]; } gl_FragColor=vec4(c,1.); }', { t: { value: null }, d: { value: new THREE.Vector2() }, soglia: { value: 0 } });
      this.mF = M(`varying vec2 v; uniform sampler2D t,b1,b2,b3; uniform float vel,ora,buio; uniform vec2 fuga;
vec3 aces(vec3 x){ x*=.84; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 p=v-fuga; float r=length(p*vec2(1.,.8)); float k=vel*smoothstep(.20,.75,r)*.075*smoothstep(.10,.34,v.y); vec3 c=vec3(0.); float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); if(k>.0015){ for(int i=0;i<9;i++) c+=texture2D(t,v-p*k*((float(i)+j)/9.)).rgb; c/=9.; } else c=texture2D(t,v).rgb;
 c+=texture2D(b1,v).rgb*.10+texture2D(b2,v).rgb*.09+texture2D(b3,v).rgb*.08; c=aces(c); c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.08); c*=1.-.22*dot(v-.5,v-.5)*2.; c*=1.-buio; c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c+(j-.5)*.012,1.); }`, { t: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, vel: { value: 0 }, ora: { value: 0 }, buio: { value: 0 }, fuga: { value: new THREE.Vector2(.5, .5) } }); }
  }
  passa(m, a) { this.qm.material = m; this.R.setRenderTarget(a); this.R.render(this.qs, this.oc); }
  disegna(fuoco, vel = 0, ora = 0, buio = 0) {
    const R = this.R, L = this.L; if (this.liv) { const passo = this.q * 2 / L.shadow.mapSize.x * 8, c = new THREE.Vector3(Math.round(fuoco.x / passo) * passo, Math.round(fuoco.y / passo) * passo, Math.round(fuoco.z / passo) * passo); L.target.position.copy(c); L.position.copy(c).addScaledVector(this.sole, 120); } else { L.target.position.set(0, 0, 0); L.position.copy(this.sole); }
    this.uc.t.value = ora; this.volta.position.copy(this.cam.position); this.cam.updateProjectionMatrix(); R.setRenderTarget(this.rt); R.clear(); R.render(this.s, this.cam);
    const u = this.mSf.uniforms, B = this.bl; let src = this.rt.texture; for (let i = 0; i < 3; i++) { const [a, b] = [B[i * 2], B[i * 2 + 1]]; u.t.value = src; u.soglia.value = i ? 0 : 1.15; u.d.value.set(1 / a.width, 0); this.passa(this.mSf, a); u.t.value = a.texture; u.soglia.value = 0; u.d.value.set(0, 1 / a.height); this.passa(this.mSf, b); src = b.texture; }
    const f = this.mF.uniforms; f.t.value = this.rt.texture; f.b1.value = B[1].texture; f.b2.value = B[3].texture; f.b3.value = B[5].texture; f.vel.value = vel; f.buio.value = buio; this.passa(this.mF, null);
  }
}
