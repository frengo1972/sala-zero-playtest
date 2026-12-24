// Disegno delle opere: una sola maglia per struttura. Ogni vertice sa a quale blocco appartiene; posizione, rotazione,
// schiacciamento, sforzo e danno del blocco arrivano dalla fisica in una texture di dati.
import * as THREE from '../vendor/three.module.js';
import { RUMORE } from './cielo.js';

const BLOCCO = /* glsl */`
precision highp sampler2D; uniform sampler2D tStato; attribute float aB;
vec3 ruota(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
`;
const LEGGI = /* glsl */`
int riga=int(aB+.5); vec4 bA=texelFetch(tStato,ivec2(0,riga),0),bQ=texelFetch(tStato,ivec2(1,riga),0),bC=texelFetch(tStato,ivec2(2,riga),0); vec3 bS=vec3(bA.w,bC.xy);
`;
// Facciate procedurali: tipo, colori e passi vengono dalla tavola delle tinte.
const TINTE = /* glsl */`
uniform sampler2D tTinte; uniform float uSforzo,uNotte; varying vec2 vU; varying float vM,vSemeB; varying vec2 vDanno; varying vec3 vLoc,vMondo;
float tRuv=.7,tMet=0.,tAlt=0.,tVetro=0.; vec3 tLuce=vec3(0.);
${RUMORE}
float integ(float x,float w){ return floor(x)*w+min(fract(x),w); }                        // integrale di un'onda quadra
float banda(float x,float w,float f){ f=max(f,1e-4); return clamp((integ(x+f*.5,w)-integ(x-f*.5,w))/f,0.,1.); }   // media esatta sotto il pixel
vec3 caldo(float s){ s=clamp(s,0.,1.); return s<.5?mix(vec3(.05,.22,.55),vec3(.12,.65,.35),s*2.):s<.8?mix(vec3(.12,.65,.35),vec3(1.,.72,.08),(s-.5)/.3):mix(vec3(1.,.72,.08),vec3(.9,.06,.03),(s-.8)/.2); }
vec3 facciata(vec3 N,vec3 V){
  int m=int(vM+.5); vec4 A=texelFetch(tTinte,ivec2(0,m),0),B=texelFetch(tTinte,ivec2(1,m),0),P=texelFetch(tTinte,ivec2(2,m),0),D=texelFetch(tTinte,ivec2(3,m),0); int t=int(A.w+.5); vec3 c=A.rgb; tRuv=B.w; tMet=D.x;
  vec2 u=vU,f=fwidth(u); float lon=clamp(max(f.x,f.y)*1.4,0.,1.); vec3 L=vLoc+vSemeB*13.; vec2 pl=abs(N.y)>.7?vMondo.xz:vec2(vMondo.x+vMondo.z,vMondo.y);
  float gr=fbm(u*.35+vSemeB*3.),fine=mix(rum(u*9.)*.6+rum(u*27.)*.4,.5,lon),cola=rum(vec2(u.x*1.3+vSemeB,u.y*.07));
  if(t==1){ // conci: file sfalsate, giunti, ogni blocco un poco diverso
    vec2 p=P.xy; float r=floor(u.y/p.y),x=u.x/p.x+mod(r,2.)*.5+h21(vec2(r,3.))*.2; vec2 id=vec2(floor(x),r),w=f/p; float g=min(.04/p.x,.12),gy=min(.035/p.y,.16);
    float pieno=(1.-banda(x+g*.5,g,w.x))*(1.-banda(u.y/p.y+gy*.5,gy,w.y)); float sv=mix(h21(id+vSemeB),.5,clamp(max(w.x,w.y)*1.2,0.,1.)); c*=.78+.40*sv; c=mix(c,c*vec3(1.05,.98,.88),h21(id+9.)*(1.-lon)); c*=mix(.42,1.,pieno); tAlt=pieno*.03+fine*.02; c*=.8+.4*gr; c*=mix(1.,.72,smoothstep(.55,.9,cola)); }
  else if(t==2||t==3||t==4){ // finestre: si legge la profondità vera del vano, spostando il vetro lungo lo sguardo
    vec2 p=P.xy,q=P.zw,w=f/p; bool parete=abs(N.y)<.8; vec3 dU=dFdx(vMondo)*dFdy(u.y)-dFdy(vMondo)*dFdx(u.y); float ln=length(dU); vec3 T=ln>1e-6?dU/ln:vec3(1,0,0); if(dFdx(u.x)*dFdy(u.y)-dFdy(u.x)*dFdx(u.y)<0.) T=-T;
    vec2 e=u/p+vec2(0.,.0); vec2 o=(1.-q)*.5; float fin=banda(e.x-o.x,q.x,w.x)*banda(e.y-o.y*.8,q.y,w.y); if(!parete) fin=0.;
    float prof=t==4?.05:t==3?.22:.34; vec3 VV=normalize(V); float vn=max(.18,dot(VV,N)); vec2 sp=vec2(dot(VV,T),VV.y)/vn*prof; vec2 e2=(u-sp)/p; float vetro=banda(e2.x-o.x,q.x,w.x)*banda(e2.y-o.y*.8,q.y,w.y); vetro=mix(vetro,1.,smoothstep(.15,.6,max(w.x,w.y))); vec2 id=floor(e2-vec2(o.x,o.y*.8));
    float vario=mix(h21(id+vSemeB*7.),.5,smoothstep(.3,1.,max(w.x,w.y))); vec3 mur=c*(.84+.3*gr)*(.93+.12*fine)*mix(1.,.8,smoothstep(.6,.95,cola));
    if(t==3&&D.z>.5) { float pil=1.-banda(e.x-o.x,q.x,w.x); mur=mix(mix(c*.72,B.rgb*1.8,.35),mur,pil); tAlt=pil*.18; }
    if(D.y>.5){ float bug=banda(u.y/(p.y*.5)+.04,.08,w.y*2.); mur*=1.-.3*bug; float orn=banda(u.x/.34,.5,f.x/.34)*banda(u.y/p.y+.09,.13,w.y); mur*=1.-.22*orn; }
    float marc=banda(u.y/p.y,.055,w.y); if(t!=4) mur*=1.+.10*marc-.10*banda(u.y/p.y+.05,.05,w.y);
    vec3 ve=B.rgb*(.55+.9*vario); if(vario>.72&&t!=4) ve=mix(ve,vec3(.42,.40,.36),.55); if(t==4) ve=mix(B.rgb,A.rgb,.35)*(.8+.4*vario)*.7;
    float tel=t==4?0.:banda((e2.x-o.x)/q.x+.0,.0,w.x); vec2 z=fract(e2-vec2(o.x,o.y*.8))/q; float mont=max(1.-smoothstep(0.,.06+w.x,abs(z.x-.5)*q.x*p.x*.5),1.-smoothstep(0.,.05+w.y,abs(z.y-.5)*q.y*p.y*.5)); if(t==2) ve=mix(ve,mur*.55,mont*.7*(1.-smoothstep(.05,.3,w.x)));
    float rotto=step(h21(id+31.),vDanno.x*1.6); ve=mix(ve,vec3(.018),rotto); vetro*=1.-rotto*.0; vec3 vano=mur*.45; vec3 den=mix(vano,ve,vetro);
    c=mix(mur,den,fin); tVetro=fin*vetro*(1.-rotto); tRuv=mix(tRuv,t==4?B.w:.07,tVetro); tMet=mix(t==4?D.x*.6:0.,t==4?D.x+.25:.55,tVetro); tAlt+=(1.-fin)*.02*fine; }
  else if(t==5){ // acciaio verniciato: chiodi, colature, macchie di ruggine
    float ru=smoothstep(.62,.86,fbm(L.xy*.45+L.z*.3)); vec2 ch=fract(u/.42)-.5; float bul=(1.-smoothstep(.10,.16,length(ch)))*(1.-smoothstep(.1,.35,lon)); c*=.86+.26*gr; c=mix(c,vec3(.20,.10,.055),ru*(1.-D.x)*.38); c*=1.+bul*.12; tAlt=bul*.012; tRuv=clamp(tRuv+ru*.25+(fine-.5)*.12,.08,1.); }
  else if(t==6){ vec2 p=P.xy,w=f/p,z=u/p; float s=banda(z.x+.1,.78,w.x)*banda(z.y,.6,w.y); c=mix(vec3(.42,.41,.39),c*(.8+.4*h21(floor(z))),s*.9); tRuv=.6; }
  else if(t==7){ float st=banda(u.x/22.,.5,f.x/22.); c=mix(c*.82,c*1.12,st)*(.85+.3*fine); vec2 z=abs(vLoc.xz); float r=0.; float ex=max(f.x,.08); r=max(r,1.-smoothstep(.06,.06+ex,abs(z.x-52.5)))*step(z.y,34.); r=max(r,(1.-smoothstep(.06,.06+ex,abs(z.y-34.)))*step(z.x,52.5)); r=max(r,(1.-smoothstep(.06,.06+ex,z.x))*step(z.y,34.)); r=max(r,1.-smoothstep(.06,.06+ex,abs(length(z)-9.15))); r=max(r,(1.-smoothstep(.06,.06+ex,abs(z.x-36.)))*step(z.y,20.1)); r=max(r,(1.-smoothstep(.06,.06+ex,abs(z.y-20.1)))*step(36.,z.x)*step(z.x,52.5)); c=mix(c,vec3(.85),r*.85); tRuv=.95; }
  else if(t==8){ float l=P.x/P.y,x=u.y/l+P.y*.5,ex=f.y/l; float n=abs(fract(x+.5)-.5)*l; float lin=(1.-smoothstep(.07,.07+f.y,n))*step(.4,x)*step(x,P.y-.4)*banda(u.x/9.,.38,f.x/9.); float mez=1.-smoothstep(.05,.05+f.y,abs(abs(u.y)-.16)); float bor=1.-smoothstep(.07,.07+f.y,abs(abs(u.y)-P.x*.5+.35)); c*=.72+.35*gr+.12*fine; c*=1.-.14*(1.-smoothstep(.2,.6,abs(abs(fract(x)-.5)-.25)*l)); c=mix(c,vec3(.78,.77,.72),max(lin*(1.-mez),bor)*.8); c=mix(c,vec3(.72,.55,.12),mez*.75); tRuv=.86; }
  else if(t==9){ vec2 p=P.xy,w=f/p,z=vec2(u.x/p.x,u.y/p.y); float tr=step(abs(fract(z.x)-.5)*2.,1.-fract(z.y))*step(.18,fract(z.y)); tr=mix(tr,.4,smoothstep(.2,.8,max(w.x,w.y))); float gi=banda(u.y/.55,.05,f.y/.55); c*=(.86+.2*gr)*(1.-.35*gi); c=mix(c,B.rgb*.5,tr); tMet=mix(.95,.4,tr); tRuv=mix(.24+.08*fine,.08,tr); tVetro=tr; }
  else { c*=.80+.34*gr+.10*(fine-.5); c*=mix(1.,.74,smoothstep(.58,.92,cola)*step(abs(N.y),.6)); float g=banda(u.y/2.4,.012,f.y/2.4); c*=1.-.3*g; tAlt=fine*.015; }
  // danno: crepe, polvere chiara, bruciature
  float da=vDanno.x; if(da>.01){ float n=fbm(pl*.45+vSemeB),cr=abs(fbm(pl*.9+4.)-.5); float crepa=(1.-smoothstep(.0,.018+lon*.03,cr))*smoothstep(0.,.35,da); c=mix(c,vec3(.36,.34,.31)*(.8+.4*fine),smoothstep(.75,.25,n)*min(.62,da*.8)); c*=1.-crepa*.6; tRuv=mix(tRuv,.92,min(.8,da)); tMet*=1.-min(.6,da); }
  float te=vDanno.y; if(te>.12){ c=mix(c,vec3(.025),smoothstep(.12,.5,te)*.8); tLuce+=vec3(1.,.24,.04)*pow(max(0.,te-.42)*1.7,2.)*3.*(.6+.8*rum(pl*1.4)); }
  return c;
}
`;
const FACCIATA_COLORE = /* glsl */`
vec3 N0=normalize(cross(dFdx(vMondo),dFdy(vMondo))); if(dot(N0,cameraPosition-vMondo)<0.) N0=-N0;
diffuseColor.rgb=facciata(N0,cameraPosition-vMondo); if(uSforzo>.5){ diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.33)))*.35,caldo(vSf),.86); tMet=0.; tRuv=.7; }
`;

export function tavolaTinte(tinte) {
  const n = Math.max(1, tinte.length), a = new Float32Array(n * 16), c = new THREE.Color();
  tinte.forEach((t, i) => { const o = i * 16; c.set(t.c || '#888'); a.set([c.r, c.g, c.b, t.t], o); c.set(t.c2 || '#222'); a.set([c.r, c.g, c.b, t.r ?? .75], o + 4); a.set(t.p ? [t.p[0], t.p[1], t.p[2] ?? .5, t.p[3] ?? .5] : [1, 1, .5, .5], o + 8); a.set([t.m || 0, t.rilievo || 0, t.vert || 0, 0], o + 12); });
  const T = new THREE.DataTexture(a, 4, n, THREE.RGBAFormat, THREE.FloatType); T.needsUpdate = true; return T;
}
export function textureStato(N) { const T = new THREE.DataTexture(new Float32Array(N * 12), 3, N, THREE.RGBAFormat, THREE.FloatType); T.needsUpdate = true; return T; }

export function materialeOpera(tTinte, tStato, u) {
  const agg = sh => { sh.uniforms.tStato = tStato; }, m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, envMapIntensity: 1 });
  m.onBeforeCompile = sh => {
    agg(sh); sh.uniforms.tTinte = { value: tTinte }; sh.uniforms.uSforzo = u.uSforzo; sh.uniforms.uNotte = { value: 0 };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + BLOCCO + 'attribute float aM; attribute vec2 aU; varying vec2 vU,vDanno; varying float vM,vSemeB,vSf; varying vec3 vLoc,vMondo;')
      .replace('#include <beginnormal_vertex>', LEGGI + 'vec3 objectNormal=normalize(ruota(bQ,normal/max(bS,vec3(.01))));')
      .replace('#include <begin_vertex>', 'vec3 transformed=bA.xyz+ruota(bQ,position*bS); vU=aU; vM=aM; vLoc=position; vSemeB=fract(aB*.6180339); vSf=bC.z; vDanno=vec2(fract(bC.w),floor(bC.w)*.01); vMondo=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSf;\n' + TINTE)
      .replace('#include <color_fragment>', FACCIATA_COLORE).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=tRuv;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=tMet;')
      .replace('#include <normal_fragment_maps>', '{ vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition); float hx=dFdx(tAlt),hy=dFdy(tAlt); vec3 r1=cross(sy,normal),r2=cross(normal,sx); float de=dot(sx,r1); vec3 g=sign(de)*(hx*r1+hy*r2); normal=normalize(abs(de)*normal-g*clamp(1.-length(sx)*2.,0.,1.)); }')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=tLuce;');
  };
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  d.onBeforeCompile = sh => { agg(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + BLOCCO).replace('#include <begin_vertex>', LEGGI + 'vec3 transformed=bA.xyz+ruota(bQ,position*bS);'); };
  return { m, d };
}
export function magliaOpera(g, mat) {
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g.v), 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(g.n), 3)); G.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(g.uv), 2)); G.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(g.b), 1)); G.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(g.m), 1)); G.setIndex(new THREE.BufferAttribute(new Uint32Array(g.i), 1));
  const M = new THREE.Mesh(G, mat.m); M.customDepthMaterial = mat.d; M.frustumCulled = false; M.castShadow = M.receiveShadow = true; return M;
}

// Cavi, pendini e aste a traliccio: ogni asta è disegnata in due metà, così quando si spezza i monconi restano appesi.
export class Aste {
  constructor(aste, tinte, ombra = true) {
    this.a = aste; this.n = aste.length; this.vive = new Uint8Array(this.n).fill(1); this.liberi = new Float32Array(this.n * 6); this.vel = new Float32Array(this.n * 6); this.moto = new Set(); if (!this.n) return;
    const col = new THREE.Color(), fa = (idx, geo) => { if (!idx.length) return null; const M = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .5, metalness: .15, side: THREE.DoubleSide }), idx.length * 2); M.frustumCulled = false; M.castShadow = ombra; M.receiveShadow = true; idx.forEach((e, k) => { col.set((tinte[aste[e].tinta] || {}).c || '#888'); M.setColorAt(2 * k, col); M.setColorAt(2 * k + 1, col); }); return { M, idx }; };
    const cil = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); cil.rotateZ(-Math.PI / 2); const tond = [], tral = []; aste.forEach((a, e) => (a.forma ? tral : tond).push(e)); this.gruppi = [fa(tond, cil), fa(tral, traliccio())].filter(Boolean); this.o = new THREE.Matrix4(); this.p = new Float32Array(6);
  }
  estremo(S, i, p, q, o, k) { // punto fissato al blocco: stato S, coordinate del progetto p
    const b = i * 12, d = this.loc[q]; const x = d[0] * S[b + 3], y = d[1] * S[b + 8], z = d[2] * S[b + 9], a = S[b + 4], c = S[b + 5], e = S[b + 6], w = S[b + 7], tx = 2 * (c * z - e * y), ty = 2 * (e * x - a * z), tz = 2 * (a * y - c * x);
    o[k] = S[b] + x + w * tx + c * tz - e * ty; o[k + 1] = S[b + 1] + y + w * ty + e * tx - a * tz; o[k + 2] = S[b + 2] + z + w * tz + a * ty - c * tx;
  }
  prepara(C) { this.loc = []; this.a.forEach(a => this.loc.push(C.loc(a.i, a.pa), C.loc(a.j, a.pb))); }
  spezza(e, S) { if (!this.vive[e]) return; this.vive[e] = 0; const p = this.p, a = this.a[e]; this.estremo(S, a.i, 0, 2 * e, p, 0); this.estremo(S, a.j, 0, 2 * e + 1, p, 3); const o = e * 6; for (let k = 0; k < 3; k++) { const m = (p[k] + p[k + 3]) / 2; this.liberi[o + k] = this.liberi[o + 3 + k] = m; const v = (p[k] - p[k + 3]) * (a.cavo ? .35 : .05); this.vel[o + k] = v + (Math.random() - .5) * 4; this.vel[o + 3 + k] = -v + (Math.random() - .5) * 4; } this.moto.add(e); }
  ripristina() { this.vive.fill(1); this.moto.clear(); }
  aggiorna(S, dt, suolo) {
    if (!this.n) return; const p = this.p;
    for (const { M, idx } of this.gruppi) { const A = M.instanceMatrix.array; idx.forEach((e, k) => {
      const a = this.a[e]; this.estremo(S, a.i, 0, 2 * e, p, 0); this.estremo(S, a.j, 0, 2 * e + 1, p, 3); const r = a.r;
      if (this.vive[e]) { const mx = (p[0] + p[3]) / 2, my = (p[1] + p[4]) / 2, mz = (p[2] + p[5]) / 2; this.segno(A, 2 * k, p[0], p[1], p[2], mx, my, mz, r); this.segno(A, 2 * k + 1, mx, my, mz, p[3], p[4], p[5], r); return; }
      const L = Math.hypot(...[0, 1, 2].map(c => a.pa[c] - a.pb[c])) / 2;
      for (let s = 0; s < 2; s++) { const o = e * 6 + s * 3, f = this.liberi, v = this.vel, q = s * 3; if (dt > 0) { v[o + 1] -= 9.81 * dt; for (let c = 0; c < 3; c++) { v[o + c] *= 1 - .25 * dt; f[o + c] += v[o + c] * dt; } const g = suolo(f[o], f[o + 2]) + r; if (f[o + 1] < g) { f[o + 1] = g; v[o + 1] = 0; v[o] *= .8; v[o + 2] *= .8; }
          let dx = f[o] - p[q], dy = f[o + 1] - p[q + 1], dz = f[o + 2] - p[q + 2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; f[o] = p[q] + dx * L; f[o + 1] = p[q + 1] + dy * L; f[o + 2] = p[q + 2] + dz * L; const vr = v[o] * dx + v[o + 1] * dy + v[o + 2] * dz; v[o] -= dx * vr; v[o + 1] -= dy * vr; v[o + 2] -= dz * vr; }
        if (s) this.segno(A, 2 * k + 1, f[o], f[o + 1], f[o + 2], p[3], p[4], p[5], r); else this.segno(A, 2 * k, p[0], p[1], p[2], f[o], f[o + 1], f[o + 2], r); }
    }); M.instanceMatrix.needsUpdate = true; }
  }
  segno(A, i, ax, ay, az, bx, by, bz, r) { let X = bx - ax, Y = by - ay, Z = bz - az; const L = Math.hypot(X, Y, Z) || 1e-6; X /= L; Y /= L; Z /= L; let zx = -Z, zz = X, l = Math.hypot(zx, zz); if (l < 1e-3) { zx = 0; zz = 1; l = 1; } zx /= l; zz /= l; const yx = -zz * Y, yy = zz * X - zx * Z, yz = zx * Y, o = i * 16; A[o] = X * L; A[o + 1] = Y * L; A[o + 2] = Z * L; A[o + 3] = 0; A[o + 4] = yx * r; A[o + 5] = yy * r; A[o + 6] = yz * r; A[o + 7] = 0; A[o + 8] = zx * r; A[o + 9] = 0; A[o + 10] = zz * r; A[o + 11] = 0; A[o + 12] = (ax + bx) / 2; A[o + 13] = (ay + by) / 2; A[o + 14] = (az + bz) / 2; A[o + 15] = 1; }
}
function traliccio() { // asta reticolare unitaria lungo x: quattro correnti e croci sulle quattro facce
  // spessori lungo x già ridotti: l'istanza allunga x di parecchi metri
  const v = [], n = [], i = [], barra = (a, b, e, f) => { const P = (q, s, t) => q.map((c, k) => c + e[k] * s + f[k] * t); for (const [s0, t0, s1, t1, m] of [[-1, 1, 1, 1, f], [1, -1, -1, -1, f.map(c => -c)], [1, 1, 1, -1, e], [-1, -1, -1, 1, e.map(c => -c)]]) { const o = v.length / 3; v.push(...P(a, s0, t0), ...P(a, s1, t1), ...P(b, s1, t1), ...P(b, s0, t0)); const l = Math.hypot(...m); for (let k = 0; k < 4; k++) n.push(...m.map(c => c / l)); i.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
  for (const y of [-1, 1]) for (const z of [-1, 1]) barra([-.5, y, z], [.5, y, z], [0, .2, 0], [0, 0, .2]); const N = 6; for (let k = 0; k < N; k++) { const a = -.5 + k / N, b = a + 1 / N, s = k & 1 ? 1 : -1; for (const f of [-1, 1]) { barra([a, f, s], [b, f, -s], [.006, 0, 0], [0, .1, 0]); barra([a, s, f], [b, -s, f], [.006, 0, 0], [0, 0, .1]); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setIndex(i); return G;
}
