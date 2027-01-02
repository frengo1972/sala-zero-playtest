// Disegno della scena in luce HDR.
import { programma, bersaglio, VS_PIENO } from './motore/gl.js';
import { Luce } from './motore/luce.js';
import * as S from './shader.js';
import { SCHERMO_F, TEMPO_F } from './schermo.js';

// Matrici per colonne, come le vuole WebGL.
const per = (a, b) => { const o = new Float64Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return new Float32Array(o); };
export function vista(occhio, punto, fov, aspetto, vicino, lontano, alto = [0, 1, 0], sposta = [0, 0]) {
  const n = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const f = n([0, 1, 2].map(i => punto[i] - occhio[i])), r = n(X(f, alto)), u = X(r, f), g = 1 / Math.tan(fov / 2), A = (lontano + vicino) / (vicino - lontano), B = 2 * lontano * vicino / (vicino - lontano);
  const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -D(r, occhio), -D(u, occhio), D(f, occhio), 1], P = [g / aspetto, 0, 0, 0, 0, g, 0, 0, 0, 0, A, -1, 0, 0, B, 0];
  // stessa vista senza lo spostamento di una frazione di pixel: serve alla storia dell'antialias
  const P0 = [...P], [jx, jy] = sposta; P[8] = jx; P[9] = jy;
  const Pi = [aspetto / g, 0, 0, 0, 0, 1 / g, 0, 0, 0, 0, 0, 1 / B, jx * aspetto / g, jy / g, -1, A / B], Pi0 = Pi.map((v, i) => i === 12 || i === 13 ? 0 : v), Vi = [r[0], r[1], r[2], 0, u[0], u[1], u[2], 0, -f[0], -f[1], -f[2], 0, 0, 0, 0, 1]; // senza traslazione: dà le direzioni dei raggi, precise anche dall'orbita
  return { vp: per(P, V), inv: per(Vi, Pi), vpL: per(P0, V), invL: per(Vi, Pi0), f, r, u, occhio, B, AB: [2 * vicino / (vicino - lontano), B], sposta };
}

// Rumore 3D che si ripete: r cellule sovrapposte (cavolfiori), g cellule fini, b rumore morbido.
export function rumore3D(gl, n = 64) {
  let s = 12345; const caso = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
  const d = new Uint8Array(n * n * n * 4), cellule = k => { const p = Array.from({ length: k ** 3 * 3 }, caso), c = n / k; const o = new Float32Array(n ** 3);
    for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const X = x / c, Y = y / c, Z = z / c, a = X | 0, b = Y | 0, e = Z | 0; let m = 9;
      for (let w = -1; w < 2; w++) for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const q = (((e + w + k) % k) * k * k + ((b + v + k) % k) * k + (a + u + k) % k) * 3, f = a + u + p[q] - X, g = b + v + p[q + 1] - Y, h = e + w + p[q + 2] - Z, r = f * f + g * g + h * h; if (r < m) m = r; } o[i] = 1 - Math.min(1, Math.sqrt(m) / 1.05); } return o; };
  const morbido = k => { const p = Float32Array.from({ length: k ** 3 }, caso), t = v => v * v * (3 - 2 * v), o = new Float32Array(n ** 3), c = n / k, L = (a, b, f) => a + (b - a) * f;
    for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const X = x / c, Y = y / c, Z = z / c, a = X | 0, b = Y | 0, e = Z | 0, g = (u, v, w) => p[((e + w) % k) * k * k + ((b + v) % k) * k + (a + u) % k], f = t(X - a), h = t(Y - b), j = t(Z - e); o[i] = L(L(L(g(0, 0, 0), g(1, 0, 0), f), L(g(0, 1, 0), g(1, 1, 0), f), h), L(L(g(0, 0, 1), g(1, 0, 1), f), L(g(0, 1, 1), g(1, 1, 1), f), h), j); } return o; };
  const A = cellule(4), B = cellule(8), C = cellule(16), M = morbido(4), N = morbido(8), O = morbido(16), P = morbido(32);
  for (let i = 0; i < n ** 3; i++) { d[i * 4] = 255 * Math.min(1, Math.max(0, (A[i] * 0.6 + B[i] * 0.28 + C[i] * 0.12 - 0.18) * 1.55)); d[i * 4 + 1] = 255 * Math.min(1, B[i] * 0.45 + C[i] * 0.3 + O[i] * 0.3); d[i * 4 + 2] = 255 * (M[i] * 0.45 + N[i] * 0.3 + O[i] * 0.16 + P[i] * 0.09); d[i * 4 + 3] = 255; }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, n, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_3D);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
  return t;
}


// Rumore delle nubi: lobi convessi con solchi netti tra l'uno e l'altro, come le cime dei cumuli. Calcolato dalla scheda, fetta per fetta.
// r: lobi su quattro scale, g: lobi fini, b: turbolenza morbida, a: lobi grandi da soli
const NUVOLE_F = `in vec2 vUv;out vec4 o;uniform float uZ;
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float lobi(vec3 x,float k){x*=k;vec3 i=floor(x),f=x-i;float m=9.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){vec3 g=vec3(a,b,c),q=mod(i+g,k),d=g+.1+.8*h3(q+k*1.7)-f;m=min(m,dot(d,d)*(.75+.5*h3(q+k*3.1+5.).x));}return max(0.,1.-m*1.15);}
float soffice(vec3 x,float k){x*=k;vec3 i=floor(x),f=x-i;f=f*f*(3.-2.*f);float v=0.;for(int a=0;a<8;a++){vec3 g=vec3(a&1,(a>>1)&1,a>>2);vec3 w=mix(1.-f,f,g);v+=w.x*w.y*w.z*h3(mod(i+g,k)+k*2.3).x;}return v;}
void main(){vec3 p=vec3(vUv,uZ);float A=lobi(p,4.),B=lobi(p+.13,8.),C=lobi(p+.31,16.),D=lobi(p+.47,32.),s=soffice(p,4.)*.5+soffice(p+.2,8.)*.3+soffice(p+.6,16.)*.2;
 float r=A*.52+B*.27+C*.14+D*.07;o=vec4(clamp((r-.67)*2.1+.5,0.,1.),clamp(((B*.5+C*.3+D*.2)-.67)*1.9+.5,0.,1.),clamp((s-.5)*1.6+.5,0.,1.),A);}`;
export function rumoreNubi(gl, n) {
  const t = gl.createTexture(), fb = gl.createFramebuffer(), p = programma(gl, VS_PIENO, NUVOLE_F, 'rumore delle nubi'), v = gl.createVertexArray(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texStorage3D(gl.TEXTURE_3D, Math.log2(n) | 0, gl.RGBA8, n, n, n); gl.bindVertexArray(v); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, n, n); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  for (let z = 0; z < n; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, z); p.usa({ uZ: (z + 0.5) / n }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.bindTexture(gl.TEXTURE_3D, t); gl.generateMipmap(gl.TEXTURE_3D); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, x);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteProgram(p.p); gl.bindVertexArray(null); gl.deleteVertexArray(v); return t;
}

const FINALE = `uniform float uVelo,uAbbaglio,uPell,uNitido;
// curva ACES completa (adattamento di Stephen Hill): passa nello spazio AP1, così le luci forti scolorano verso il bianco come su pellicola
vec3 acesPieno(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
// pellicole d'epoca: 1 bianco e nero, 2 i filtri rossi delle prove Castle, 3 diapositiva sbiadita
vec3 pellicola(vec3 c){if(uPell<.5)return c;float l=dot(c,vec3(.35,.5,.15));if(uPell<1.5)return vec3(1.,.985,.95)*mix(.03,.98,smoothstep(.02,.95,dot(c,vec3(.55,.42,.03))));l*=.9;if(uPell<2.5)return vec3(smoothstep(.0,.6,l)*.95+.05,smoothstep(.2,.84,l)*.94+.02,smoothstep(.34,.96,l)*.8+.02);return mix(vec3(l/.9),c,.82)*vec3(1.04,.97,.86)*.92+vec3(.06,.045,.03);}
vec3 finale(vec3 c,vec2 uv){vec2 q=uv-.5;if(uNitido>0.){vec2 x=1./vec2(textureSize(uScena,0));const vec3 L=vec3(.3,.6,.1);float a=dot(scena(uv),L),b=dot(scena(uv+vec2(x.x,0.))+scena(uv-vec2(x.x,0.))+scena(uv+vec2(0.,x.y))+scena(uv-vec2(0.,x.y)),L)*.25;c*=clamp(1.+uNitido*(a-b)/(a+b+1e-4),.75,1.3);}c*=1.-dot(q,q)*.42;c=mix(c,vec3(.6),uVelo);
 float l=dot(c,vec3(.25,.65,.1));c=mix(vec3(l),c,1.2);c=pow(acesPieno(c*1.5),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.3);c=pellicola(c);return mix(c,vec3(1.,.995,.97),uAbbaglio*(1.-dot(q,q)*.25));}`;

// Tessitura di numeri riempita dalla CPU
export class Tabella {
  constructor(gl, w, h, piena) { Object.assign(this, { gl, w, h, piena }); this.d = new Float32Array(w * h * 4); this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, piena ? gl.RGBA32F : gl.RGBA16F, w, h); const f = piena ? gl.NEAREST : gl.LINEAR; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  manda() { const { gl } = this; gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.w, this.h, gl.RGBA, gl.FLOAT, this.d); }
}
export async function immagine(gl, url, ripeti = true) {
  const i = new Image(); i.src = url; await i.decode(); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, ripeti ? gl.REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t;
}

export class Scena {
  constructor(contesto, { maglia = 64, passi = 72, nube = 0.5, massi = 6000, ombra = 2048 } = {}) {
    const gl = contesto.gl; Object.assign(this, { gl, contesto, maglia, passi, scalaNube: nube, massi });
    const P = (v, f, n) => programma(gl, v, f, n);
    this.p = { tras: P(VS_PIENO, S.TRAS_F, 'trasmissione'), lut: P(VS_PIENO, S.CIELO_F, 'cielo'), terra: P(S.TERRA_V, S.TERRA_F, 'terreno'), lontano: P(S.VOLTA_V, S.LONTANO_F, 'globo'), ombra: P(VS_PIENO, S.OMBRA_F, 'ombre'), aria: P(S.VOLTA_V, S.ARIA_F, 'aria'), volume: P(VS_PIENO, S.VOLUME_F, 'volumi'), luceN: P(VS_PIENO, S.LUCE_NUBE_F, 'luce nella nube'), fondi: P(VS_PIENO, S.FONDI_F, 'accumulo'), componi: P(VS_PIENO, S.COMPONI_F, 'composizione'), massi: P(S.MASSI_V, S.MASSI_F, 'massi'), schermo: P(VS_PIENO, SCHERMO_F, 'luce sullo schermo'), tempo: P(VS_PIENO, TEMPO_F, 'antialias temporale'), sopra: P(VS_PIENO, 'in vec2 vUv;out vec4 o;uniform sampler2D uT;void main(){o=texture(uT,vUv);}', 'sovrapposizione') };
    this.luce = new Luce(contesto, { finale: FINALE, livelli: 7, liscio: true });
    this.tras = bersaglio(gl, 256, 64, { interno: gl.RGBA16F }); this.lut = this.panorama(256, 128); this.ombP = this.mappa(ombra); this.peso = 0; this.pbo = gl.createBuffer(); this.sh = [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]; this.misura = 0;
    this.omb = bersaglio(gl, 768, 768, { interno: gl.RG8 }); this.vao = gl.createVertexArray();
    // maglia quadrata riusata a ogni livello di dettaglio
    const n = maglia * 2 + 1, ix = new Uint32Array((n - 1) * (n - 1) * 6); let k = 0;
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; ix.set((i + j) & 1 ? [a, a + n, a + 1, a + 1, a + n, a + n + 1] : [a, a + n, a + n + 1, a, a + n + 1, a + 1], k); k += 6; }
    this.vt = gl.createVertexArray(); gl.bindVertexArray(this.vt); this.bi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); this.nIdx = k; gl.bindVertexArray(null);
    this.w = this.h = 0; this.vpp = null; this.giro = 0; this.nuova = true;
    gl.bindVertexArray(this.vao); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); this.tras.lega(); this.p.tras.usa({}); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  }
  // panorama del cielo con le copie ridotte, per i riflessi sulle superfici ruvide
  panorama(w, h) {
    const { gl } = this, tex = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 6, gl.RGBA16F, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, fb, w, h, lega() { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); }, elimina() { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); } };
  }
  // sola profondità, per le ombre viste dal Sole
  mappa(n) { const { gl } = this, tex = this.profondita(n, n), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { tex, fb, n, elimina() { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); } }; }
  profondita(w, h) { const { gl } = this, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  ombrePalazzi(disegna) { const { gl, ombP: o } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.viewport(0, 0, o.n, o.n); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); disegna(); gl.disable(gl.POLYGON_OFFSET_FILL); }
  misure(w, h) {
    if (w === this.w && h === this.h) return;
    const { gl } = this, F = gl.RGBA16F; this.w = w; this.h = h; for (const b of [this.A, this.Am, this.B, this.C, this.S, ...(this.vol || [])]) b?.elimina(); if (this.Az) gl.deleteTexture(this.Az);
    this.A = bersaglio(gl, w, h, { interno: F, filtro: gl.NEAREST }); this.Am = bersaglio(gl, w, h, { interno: F, filtro: gl.NEAREST }); this.Az = this.profondita(w, h); this.S = bersaglio(gl, w, h, { interno: F, filtro: gl.NEAREST }); this.C = bersaglio(gl, w, h, { interno: F });
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.A.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.Am.tex, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.Az, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); this.B = bersaglio(gl, w, h, { interno: F });
    const W = Math.max(2, Math.round(w * this.scalaNube)), H = Math.max(2, Math.round(h * this.scalaNube));
    this.vol = [0, 1, 2].map(() => { const a = bersaglio(gl, W, H, { interno: F }), b = bersaglio(gl, W, H, { interno: gl.R32F, filtro: gl.NEAREST }); gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b.tex, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); return { ...a, z: b.tex, elimina() { a.elimina(); b.elimina(); } }; });
    this.nuova = true; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // Cielo di riflesso: si ricalcola solo quando il sole si sposta.
  cielo(u) { const { gl } = this; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(this.vao); this.lut.lega(); this.p.lut.usa(u, { uTras: this.tras, uPassiA: 32, uLumeC: [0, 0, 0] }); gl.drawArrays(gl.TRIANGLES, 0, 3); this.armoniche(); gl.bindTexture(gl.TEXTURE_2D, this.lut.tex); gl.generateMipmap(gl.TEXTURE_2D); }
  // Luce diffusa del cielo in quattro coefficienti per colore: metà alta dal panorama, metà bassa dal suolo illuminato dal cielo.
  armoniche() {
    const { gl, lut: { w, h } } = this, d = new Float32Array(w * h * 4), c = new Float64Array(12); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, d); const alto = [0, 0, 0];
    for (let j = 0; j < h; j += 2) { const v = (j + 0.5) / h, e = v * v * Math.PI / 2, s = Math.cos(e) * v * 2 / h * Math.PI / 2 * 4 * Math.PI / w; for (let i = 0; i < w; i += 2) { const a = ((i + 0.5) / w - 0.5) * 2 * Math.PI, n = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], k = (j * w + i) * 4; for (let q = 0; q < 3; q++) { const l = d[k + q] * s; alto[q] += l * n[1]; c[q] += l * 0.25; for (let m = 0; m < 3; m++) c[3 + m * 3 + q] += l * n[m] * 0.5; } } }
    const suolo = alto.map(v => v * 0.16); for (let q = 0; q < 3; q++) { c[q] += suolo[q] * 0.5; c[6 + q] -= suolo[q] * 0.5; }
    const su = [0, 1, 2].map(q => c[q] + c[6 + q]), L = su[0] * 0.3 + su[1] * 0.59 + su[2] * 0.11; if (L > 1e-9) this.sh = Array.from(c, (v, i) => v / (L * 0.25 + su[i % 3] * 0.75)); // il colore del cielo è già in cieloA: qui resta soprattutto la direzione
  }
  ombre(...u) { const { gl } = this; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(this.vao); this.omb.lega(); this.p.ombra.usa(...u); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  illumina(b, U, campo) { const { gl } = this; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(this.vao); b.lega(); this.p.luceN.usa(U, campo); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  disegna(q) {
    const { gl, p } = this, { cam, U, nube, W, H } = q, T = gl.TRIANGLES; const taglio = this.nuova || q.w !== this.w || q.h !== this.h; this.misure(q.w, q.h); this.giro++;
    const { vp, inv } = cam, rel = new Float32Array(vp); rel[12] = rel[13] = rel[15] = 0; rel[14] = cam.B; const base = { tz: cam.B, uVP: vp, uInv: inv, uCam: cam.occhio, uCielo: this.lut, uTras: this.tras, uOmbra: this.omb, uRis: [this.w, this.h], uVPp: this.vpp || vp, uGiro: this.giro % 32, uSh: this.sh, uAB: cam.AB, uInvL: cam.invL, uVPr: rel }, F = q.tecniche;
    const tutto = (pr, ...g) => { p[pr].usa(base, U, nube, ...g); };
    this.A.lega(); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 30]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]); gl.clearBufferfv(gl.DEPTH, 0, [1]);
    // livelli di maglia concentrici attorno alla camera, ognuno grande il doppio
    const c = cam.suolo, alto = cam.quota;
    if (alto < 1.5e6) {
      gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(this.vt); const l = Math.max(0, Math.floor(Math.log2(Math.max(1, alto / (this.maglia * 3.5))))); let prima = [0, 0, 0, 0];
      for (let cella = 4 * 2 ** l; cella * this.maglia < Math.max(9e4, Math.min(1.2e6, alto * 5)); cella *= 2) {
        const x = Math.round(c[0] / (2 * cella)) * 2 * cella, z = Math.round(c[1] / (2 * cella)) * 2 * cella;
        tutto('terra', { uLiv: [x, z, cella, 0], uMeta: this.maglia, uFuori: prima }); gl.drawElements(T, this.nIdx, gl.UNSIGNED_INT, 0); prima = [x, z, cella * this.maglia * 0.998, 0];
      }
    }
    gl.bindVertexArray(this.vao);
    if (q.alberi) q.alberi(base, U);
    if (q.citta) q.citta(base, U);
    if (q.mezzi) q.mezzi(base, U);
    gl.bindVertexArray(this.vao); gl.enable(gl.DEPTH_TEST); tutto('lontano'); gl.drawArrays(T, 0, 3);
    gl.disable(gl.DEPTH_TEST);
    // volumi a risoluzione ridotta, sommati nel tempo
    const [a, b, d] = this.vol, pieno = q.volumi;
    if (pieno) { a.lega(); tutto('volume', { uScena: this.A, uPassi: this.passi, uLuceN: q.luceN }); gl.drawArrays(T, 0, 3); b.lega(); p.fondi.usa(base, { uN_: a, uD_: a.z, uP_: d, uMisto: taglio || this.nubeNuova ? 1 : q.misto ?? 0.16, uPx: [1 / a.w, 1 / a.h] }); gl.drawArrays(T, 0, 3); this.vol = [a, d, b]; this.nubeNuova = false; }
    else { b.lega(); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); this.nubeNuova = true; }
    this.nuova = false;
    // luce calcolata sullo schermo: ogni tecnica a zero non costa nulla, tutte a zero saltano la passata
    let da = this.A; if (F.occlusione || F.rimbalzo || F.riflessi || F.contatto || F.ombre) { this.S.lega(); tutto('schermo', { uScena: this.A, uMat: this.Am, uProfz: this.Az, uNube: b, uOmbreZ: this.ombP, uOmbreM: q.ombra?.m, uOmbreL: q.ombra?.r, uOmbreSi: q.ombra && F.ombre ? q.ombra.fuoco ? 2 : 1 : 0, uNao: Math.max(F.occlusione, F.rimbalzo), uAoGi: [F.occlusione ? 1 : 0, F.rimbalzo ? 1 : 0], uNssr: F.riflessi, uNcon: F.contatto, uNpcf: F.ombre }); gl.drawArrays(T, 0, 3); da = this.S; }
    this.B.lega(); tutto('aria', { uScena: da, ...(F.raggi ? null : { uNubeSi: 0 }) }); gl.drawArrays(T, 0, 3);
    const TA = !!F.antialias; if (this.luce.liscio === TA) { this.luce.liscio = !TA; this.luce.w = 0; } this.luce.scena(TA ? W : this.w, TA ? H : this.h); if (TA) this.C.lega(); p.componi.usa(base, U, { uAria: this.B, uNube: b, uNubeZ: b.z, uPx: TA ? [0, 0] : [1 / b.w, 1 / b.h] }); gl.drawArrays(T, 0, 3);
    if (q.massi) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); tutto('massi', q.massi, { uScena: this.A }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.massi); gl.disable(gl.BLEND); }
    if (q.eliche) q.eliche(base, U, { uScena: this.A });
    if (q.motori) q.motori(base, U, { uScena: this.A });
    if (q.sbuffi && !q.ridotti) q.sbuffi(base, U, { uScena: this.A });
    if (q.sbuffi && q.ridotti) { // tanti sbuffi grandi: disegnati a risoluzione ridotta e poi sovrapposti, perché si coprono a vicenda e costano per punto
      const sw = Math.ceil(this.w * q.ridotti), sh = Math.ceil(this.h * q.ridotti); if (!this.sb || this.sb.w !== sw || this.sb.h !== sh) { this.sb?.elimina(); this.sb = bersaglio(gl, sw, sh, { interno: gl.RGBA16F }); }
      this.sb.lega(); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); q.sbuffi(base, U, { uScena: this.A, uRis: [sw, sh], uAng: U.uAng / q.ridotti }); if (TA) this.C.lega(); else this.luce.scena(this.w, this.h);
      gl.bindVertexArray(this.vao); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); p.sopra.usa({ uT: this.sb }); gl.drawArrays(T, 0, 3); gl.disable(gl.BLEND);
    }
    if (TA) {
      const L = this.luce; if (!this.storia || this.storia.w !== W || this.storia.h !== H) { this.storia?.elimina(); this.storia = bersaglio(gl, W, H, { interno: gl.RGBA16F }); this.peso = 0; }
      if (taglio) this.peso = 0; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.vao); L.sc.lega(); p.tempo.usa(base, { uOra: this.C, uStoria: this.storia, uScena: this.A, uMat: this.Am, uNube: b, uNubeZ: b.z, uTela: [W, H], uSposta: cam.sposta, uPeso: Math.max(1 / (this.peso + 1), 0.07), uEspo: q.esposizione, uSegue: q.segue ? 1 : 0 }); gl.drawArrays(T, 0, 3); this.peso++;
    }
    this.luce.mostra(W, H, { forza: F.bagliore ? q.bagliore ?? 0.4 : 0, esposizione: q.esposizione, grana: this.giro }, { uNitido: F.nitidezza ? (TA ? 1.1 : 0.5) : 0, uVelo: q.velo || 0, uAbbaglio: q.abbaglio || 0, uPell: q.pellicola || 0 });
    if (TA) { const a = this.luce.sc; this.luce.sc = this.storia; this.storia = a; }
    if (F.esposizione) this.espone(q.base, q.subito);
    this.vpp = cam.vpL;
  }
  // Esposimetro: legge il livello più piccolo del bagliore senza fermare la scheda e restituisce la luminanza media (logaritmica) di ciò che non è buio.
  espone(base, subito) {
    const { gl } = this, b = this.luce.piramide.at(-1), n = b.w * b.h * 4; if (this.sync) { const s = gl.clientWaitSync(this.sync, 0, 0); if (s === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(this.sync); this.sync = null; const d = new Float32Array(this.nPbo); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      let s0 = 0, w0 = 0; for (let i = 0; i < d.length; i += 4) { const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * base; if (!(l > 0.004)) continue; s0 += Math.log(Math.min(l, 8)); w0++; } this.misura = w0 > d.length / 4 * 0.06 ? Math.exp(s0 / w0) : 0; }
    b.lega(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, n * 4, gl.STREAM_READ); gl.readPixels(0, 0, b.w, b.h, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.nPbo = n; this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  }
  elimina() { for (const b of [this.Am, this.S, this.C, this.storia, this.ombP, this.A, this.B, this.lut, this.tras, this.omb, ...(this.vol || []), this.luce.sc, this.luce.ldr, ...this.luce.piramide]) b?.elimina(); for (const k in this.p) this.gl.deleteProgram(this.p[k].p); }
}
