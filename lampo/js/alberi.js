// Alberi di città: chiome di latifoglie dove la foto satellitare è verde scuro (parchi, viali, colline), non posate a caso.
// Ordine casuale dentro ogni cella: da lontano se ne disegna una parte, con chiome più larghe, così la copertura resta uguale.
import { programma } from './motore/gl.js';
import { COMUNE, POLVERONE, MATERIALE } from './shader.js';
const V = COMUNE + `layout(location=0) in vec3 aP;layout(location=1) in vec4 aA;layout(location=2) in vec4 aC; // x, z, suolo, raggio | colore, altezza
uniform mat4 uVP;uniform vec4 uUrto,uUrto2;uniform float uLargo;out vec3 vP,vN,vC;out float vY;
void main(){float r=length(aA.xy),a=hash(aA.xy*.31)*6.283,b=hash(aA.yx*.17+2.);gl_Position=vec4(2.,2.,2.,1.);if(r<uUrto2.x*1.04)return;
 float dt=(uUrto.x-r)/420.,giu=step(0.,dt)*smoothstep(uUrto.y*1.05,uUrto.y*.75,r)*clamp(dt/2.,0.,1.);float s=sin(a),c=cos(a),H=aC.w;vec3 p=aP,n=normalize(vec3(aP.x,aP.y*.8+.12,aP.z));p.xz=mat2(c,s,-s,c)*p.xz;n.xz=mat2(c,s,-s,c)*n.xz;
 float gb=.82+.36*hash(aP.xz*3.1+aA.xy);p*=gb;vec3 q=vec3(p.x*aA.w*uLargo,max(H*(.42+.58*p.y),0.),p.z*aA.w*uLargo*(.85+.3*b));if(aP.y<0.)q.y=H*.12;q.y*=mix(1.,.45+.3*b,giu);q.xz*=mix(1.,.028+.02*b,giu);vec2 e=aA.xy/max(r,1.);float on=dt>0.?sin(min(dt,8.)*3.)*exp(-dt*.5)*.18*(1.-giu):0.;q.xz+=e*(on+giu*(.04+.6*b*b*b))*q.y;
 vec2 Q=aA.xy+q.xz;vP=vec3(Q.x,aA.z+q.y-dot(Q,Q)/(2.*RT),Q.y);vN=n;vC=mix(aC.rgb*(.75+.6*b),vec3(.03,.026,.022),giu);vY=clamp(aP.y+.15,0.,1.);gl_Position=uVP*vec4(vP,1.);}`;
const F = COMUNE + POLVERONE + MATERIALE + `in vec3 vP,vN,vC;in float vY;layout(location=0) out vec4 o;uniform sampler2D uOmbra;uniform vec3 uOmbraC;
void main(){vec3 V=uCam-vP;float D=length(V);vec3 n1=r3(vP*.16),n2=r3(vP*.47+.3),N0=normalize(vN);float vic=exp(-D/700.);vec3 n3=vic>.05?r3(vP*1.35+.7):vec3(.5);float orlo=1.-abs(dot(N0,V/D)),fo=n2.r*.5+n3.g*.5;if(vic>.05&&fo<.18+.42*smoothstep(.45,1.,orlo)*min(vic*1.6,1.))discard; // da vicino la chioma si sfrangia in foglie
 vec3 N=normalize(N0+(n1-.5)*1.5+(n2-.5)*1.1*exp(-D/900.)+(n3-.5)*1.5*vic);
 float f=mix(n1.r*.55+n2.g*.45,n1.r*.3+n2.g*.35+n3.r*.35,vic);vec3 c=vC*(.45+1.25*smoothstep(.3,.72,f))*mix(.35,1.1,vY);vec2 q=sulSuolo(vP),uo=(q-uOmbraC.xy)/uOmbraC.z+.5;vec2 om=uo.x>0.&&uo.y>0.&&uo.x<1.&&uo.y<1.?textureLod(uOmbra,uo,0.).rg:vec2(1.);
 vec3 sl=soleA(vP),ci=cieloA(dot(su(vP),uSole));float ks=max(dot(N,uSole)*.8+.2,0.)*om.g;vec3 cs=c*sl*ks,cl=c*lume(vP,N,.2);o.rgb=cs+cl+c*ci*diffuso(N)*(.35+.65*vY)*.9;float lt=max(lumi(o.rgb),1e-5);
 o=vec4(polverone(o.rgb,vP,q,max(vP.y,0.),D,sl,ci),codD(D));oM=materia(N,0.,.95,lumi(cs)/lt*(1.-gK),lumi(cl)/lt*(1.-gK),hash(gl_FragCoord.xy+3.));}`;
const CELLA = 512, LATO = 16384;
export class Alberi {
  constructor(gl, quanti) { // quanti: metri entro cui si disegnano tutti
    this.gl = gl; this.quanti = quanti; if (!quanti) return; this.p = programma(gl, V, F, 'alberi'); const v = [], n = 7, G = [[0.62, -0.3], [1, 0.12], [0.74, 0.68], [0, 1]], P = (i, k) => { const a = (i + (k & 1) * 0.5) / n * Math.PI * 2; return [Math.cos(a) * G[k][0], G[k][1], Math.sin(a) * G[k][0]]; };
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { v.push(...P(i, k), ...P(i, k + 1), ...P(i + 1, k)); if (k < 2) v.push(...P(i + 1, k), ...P(i, k + 1), ...P(i + 1, k + 1)); }
    this.n = v.length / 3; this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); this.buf = gl.createBuffer(); for (const i of [1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  }
  async carica(url, ril, minimo = 0.6) { // minimo: quota sotto cui non crescono (città, risaie)
    if (!this.quanti) return; const m = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none' }), w = m.width, c = document.createElement('canvas'); c.width = w; c.height = m.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0); const d = x.getImageData(0, 0, w, w).data, px = LATO / w, celle = new Map(), caso = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, lin = Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
    let tutti = 0; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const o = (j * w + i) * 4, r = lin[d[o]], g = lin[d[o + 1]], b = lin[d[o + 2]], verde = g - Math.max(r, b) * 1.04, u = caso(i, j); if (verde < 0.004 + 0.012 * u || r * 0.3 + g * 0.5 + b * 0.2 > 0.085 + 0.07 * u || caso(j * 1.3, i * 0.9) < 0.1 || (b > g * 0.48 && r < g * 0.23)) continue;
      const X = (i + 0.5 + (caso(j, i) - 0.5) * 1.1) * px - LATO / 2, Z = (j + 0.5 + (u - 0.5) * 1.1) * px - LATO / 2, y = ril.altezza(X, Z); if (y + (ril.base || 0) < minimo) continue; const rado = Math.min(1, (3200 / Math.hypot(X, Z)) ** 2); if (caso(i * 0.7, j * 2.3) > rado) continue; const k = Math.floor(X / CELLA) * 4096 + Math.floor(Z / CELLA), e = caso(i * 3.1, j * 1.7), R = (4 + 3.6 * e) * Math.min(1.7, rado ** -0.4); if (!celle.has(k)) celle.set(k, []); celle.get(k).push([u, X, Z, y, R, r * 0.3 + 0.019 + 0.008 * u, g * 0.25 + 0.027 + 0.008 * u, b * 0.25 + 0.0135, 8 + 11 * e]); tutti++; }
    const f = new Float32Array(tutti * 8); let o = 0; this.celle = []; for (const [k, L] of celle) { L.sort((a, b) => caso(a[1], a[2]) - caso(b[1], b[2])); const i = Math.floor((k + 2048) / 4096), j = k - i * 4096; this.celle.push({ x: (i + 0.5) * CELLA, z: (j + 0.5) * CELLA, da: o, n: L.length }); for (const a of L) f.set(a.slice(1), o++ * 8); }
    const { gl } = this; gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); gl.bindVertexArray(null); this.tutti = tutti; this.pronti = true;
  }
  disegna(base, U, cam, vp, urto) {
    if (!this.pronti) return; const { gl } = this, [X, Y, Z] = cam.o; this.p.usa(base, U, urto); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.enable(gl.DEPTH_TEST); this.disegnati = 0;
    for (const c of this.celle) { const y = 30 - (c.x * c.x + c.z * c.z) / 12.742e6, R = CELLA * 0.8, w = vp[3] * c.x + vp[7] * y + vp[11] * c.z + vp[15]; if (w < -R) continue; const u = Math.abs(vp[0] * c.x + vp[4] * y + vp[8] * c.z + vp[12]), v = Math.abs(vp[1] * c.x + vp[5] * y + vp[9] * c.z + vp[13]), m = Math.max(w, 0) + R * 2.6; if (u > m || v > m) continue;
      const D = Math.max(0, Math.hypot(c.x - X, Y, c.z - Z) - CELLA * 0.6), k = Math.min(1, this.quanti / Math.max(D, 1)) ** 2; if (k < 0.012) continue; const n = Math.ceil(c.n * Math.max(k, 0.06)), o = c.da * 32; gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, o); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, o + 16); this.p.usa(base, U, { ...urto, uLargo: Math.min(3.4, Math.sqrt(c.n / n)) }); gl.drawArraysInstanced(gl.TRIANGLES, 0, this.n, n); this.disegnati += n; }
    gl.bindVertexArray(null);
  }
}
