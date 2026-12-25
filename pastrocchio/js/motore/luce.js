// Sala Zero, motore 1.2.0. Copia generata: si modifica in motore/ e si rilancia incorpora_motore.mjs
// Luce HDR: la scena si disegna in virgola mobile, poi bagliore a piramide, curva tonale, antialias e dithering.
import { programma, bersaglio, VS_PIENO } from './gl.js';

const GIU = `in vec2 vUv;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uPrimo,uSoglia;
vec3 t(float x,float y){return min(textureLod(uT,vUv+vec2(x,y)*uPx,0.).rgb,vec3(6e4));}
float peso(vec3 c){return uPrimo>.5?1./(1.+max(c.r,max(c.g,c.b))):1.;}
void main(){
 vec3 g[5];
 vec3 a=t(-2.,-2.),b=t(0.,-2.),c=t(2.,-2.),d=t(-2.,0.),e=t(0.,0.),f=t(2.,0.),h=t(-2.,2.),i=t(0.,2.),l=t(2.,2.);
 g[0]=(t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.))*.25;
 g[1]=(a+b+d+e)*.25;g[2]=(b+c+e+f)*.25;g[3]=(d+e+h+i)*.25;g[4]=(e+f+i+l)*.25;
 vec3 s=vec3(0.);float w=0.;
 for(int k=0;k<5;k++){float p=(k==0?.5:.125)*peso(g[k]);s+=g[k]*p;w+=p;}
 s/=w;
 if(uPrimo>.5&&uSoglia>0.){float m=max(s.r,max(s.g,s.b));s*=max(m-uSoglia,0.)/max(m,1e-4);}
 o=vec4(max(s,0.),1.);}`;
const SU = `in vec2 vUv;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;
vec3 t(float x,float y){return textureLod(uT,vUv+vec2(x,y)*uPx,0.).rgb;}
void main(){o=vec4((t(0.,0.)*4.+(t(-1.,0.)+t(1.,0.)+t(0.,-1.)+t(0.,1.))*2.+t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.))/16.,1.);}`;
const FINE = finale => `in vec2 vUv;out vec4 o;uniform sampler2D uScena,uBagliore;uniform float uForza,uEsposizione,uGrana;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 scena(vec2 uv){return textureLod(uScena,uv,0.).rgb;}
float retino(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
${finale}
void main(){vec3 c=finale((scena(vUv)+textureLod(uBagliore,vUv,0.).rgb*uForza)*uEsposizione,vUv);
 o=vec4(c+(retino(gl_FragCoord.xy+5.588238*uGrana)-.5)/255.,1.);}`;
const LISCIO = `in vec2 vUv;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;
float l(vec3 c){return dot(c,vec3(.299,.587,.114));}vec3 t(vec2 d){return textureLod(uT,vUv+d*uPx,0.).rgb;}
void main(){
 vec3 m=t(vec2(0.));float a=l(t(vec2(-1.,-1.))),b=l(t(vec2(1.,-1.))),c=l(t(vec2(-1.,1.))),d=l(t(vec2(1.,1.))),e=l(m);
 float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));
 if(hi-lo<max(.03,hi*.1)){o=vec4(m,1.);return;}
 vec2 v=vec2(c+d-a-b,a+c-b-d);
 v=clamp(v/(min(abs(v.x),abs(v.y))+max((a+b+c+d)*.03125,.0078125)),-8.,8.);
 vec3 p=.5*(t(v*(1./3.-.5))+t(v*(2./3.-.5))),q=p*.5+.25*(t(v*-.5)+t(v*.5));float k=l(q);
 o=vec4(k<lo||k>hi?p:q,1.);}`;

// Curva tonale di base. Un gioco può passare la sua: vec3 finale(vec3 c, vec2 uv), con aces() e scena() a disposizione.
const FINALE = 'vec3 finale(vec3 c,vec2 uv){return pow(aces(c),vec3(1./2.2));}';

export class Luce {
  constructor({ gl, mezzo }, { finale = FINALE, profondita = false, livelli = 6, liscio = false } = {}) {
    Object.assign(this, { gl, mezzo, profondita, livelli, liscio, w: 0, h: 0, piramide: [] });
    this.giu = programma(gl, VS_PIENO, GIU, 'bagliore, discesa');
    this.su = programma(gl, VS_PIENO, SU, 'bagliore, salita');
    this.fine = programma(gl, VS_PIENO, FINE(finale), 'immagine finale');
    if (liscio) this.antialias = programma(gl, VS_PIENO, LISCIO, 'antialias');
    this.vao = gl.createVertexArray();
  }
  // Prepara la scena a w×h pixel e la rende il bersaglio corrente.
  scena(w, h) {
    const { gl } = this;
    if (w !== this.w || h !== this.h) {
      for (const b of [this.sc, this.ldr, ...this.piramide]) b?.elimina();
      this.w = w; this.h = h;
      const interno = this.mezzo ? gl.RGBA16F : gl.RGBA8;
      this.sc = bersaglio(gl, w, h, { interno, profondita: this.profondita });
      this.ldr = this.liscio ? bersaglio(gl, w, h) : null;
      this.piramide = [];
      for (let i = 1; i <= this.livelli && Math.min(w, h) >> i >= 2; i++) this.piramide.push(bersaglio(gl, w >> i, h >> i, { interno }));
    }
    this.sc.lega();
  }
  pieno() { this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }
  // Porta la scena sulla tela. `valori` sono gli uniform della funzione finale() del gioco.
  mostra(W, H, { forza = 0.06, soglia = 0, esposizione = 1, grana = 0 } = {}, valori = {}) {
    const { gl, piramide: P } = this;
    gl.bindVertexArray(this.vao); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    let da = this.sc;
    P.forEach((b, i) => { b.lega(); this.giu.usa({ uT: da, uPx: [1 / da.w, 1 / da.h], uPrimo: i ? 0 : 1, uSoglia: soglia }); this.pieno(); da = b; });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = P.length - 1; i > 0; i--) { P[i - 1].lega(); this.su.usa({ uT: P[i], uPx: [1 / P[i].w, 1 / P[i].h] }); this.pieno(); }
    gl.disable(gl.BLEND);
    const tela = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); };
    this.liscio ? this.ldr.lega() : tela();
    this.fine.usa({ uScena: this.sc, uBagliore: P[0], uForza: forza / P.length, uEsposizione: esposizione, uGrana: grana % 64 }, valori); this.pieno();
    if (this.liscio) { tela(); this.antialias.usa({ uT: this.ldr, uPx: [1 / this.w, 1 / this.h] }); this.pieno(); }
    gl.bindVertexArray(null);
  }
}
