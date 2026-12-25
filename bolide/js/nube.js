// Nube dell'esplosione calcolata come un fluido su una griglia 3D nella scheda grafica.
// La griglia è fitta vicino allo scoppio e larga lontano: x = a·senh(b·s). Le fette orizzontali stanno affiancate in una tessitura.
//   campo V: velocità (m/s)
//   campo S: polvere, spinta (m/s²), vapore condensato, calore che si vede
// Nata in Vulcani; qui cambiano le sorgenti e la griglia si allarga mentre la nube sale.
import { programma, VS_PIENO } from './motore/gl.js';

// Funzioni comuni a chi legge la nube: griglia ⇄ mondo e lettura trilineare.
export const GLSL_NUBE = `
uniform vec3 uN;uniform vec2 uTess;uniform vec4 uGX,uGY,uGZ;
float asinh_(float x){return sign(x)*log(abs(x)+sqrt(x*x+1.));}
float sinh_(float x){return .5*(exp(x)-exp(-x));}
vec3 mondo(vec3 u){vec2 s=u.xz*2.-1.;return vec3(uGX.x+uGX.y*sinh_(uGX.z*s.x),uGY.x+uGY.y*sinh_(uGY.z*(u.y-uGY.w)),uGZ.x+uGZ.y*sinh_(uGZ.z*s.y));}
vec3 griglia(vec3 p){return vec3(asinh_((p.x-uGX.x)/uGX.y)/uGX.z*.5+.5,asinh_((p.y-uGY.x)/uGY.y)/uGY.z+uGY.w,asinh_((p.z-uGZ.x)/uGZ.y)/uGZ.z*.5+.5);}
vec3 passo(vec3 p){vec3 d=p-vec3(uGX.x,uGY.x,uGZ.x);return vec3(2.*uGX.z,uGY.z,2.*uGZ.z)/uN*sqrt(d*d+vec3(uGX.y*uGX.y,uGY.y*uGY.y,uGZ.y*uGZ.y));}
ivec2 cella(ivec3 c){return ivec2((c.y%int(uTess.x))*int(uN.x)+c.x,(c.y/int(uTess.x))*int(uN.z)+c.z);}
vec4 tri(sampler2D t,vec3 u){
 float y=clamp(u.y*uN.y-.5,0.,uN.y-1.),a=floor(y),b=min(a+1.,uN.y-1.);
 vec2 q=clamp(u.xz*uN.xz,vec2(.5),uN.xz-.5),T=uTess*uN.xz;
 vec2 A=(vec2(mod(a,uTess.x),floor(a/uTess.x))*uN.xz+q)/T,B=(vec2(mod(b,uTess.x),floor(b/uTess.x))*uN.xz+q)/T;
 return mix(textureLod(t,A,0.),textureLod(t,B,0.),y-a);}
`;
const TESTA = GLSL_NUBE + `
in vec2 vUv;
ivec3 qui(){ivec2 p=ivec2(gl_FragCoord.xy),n=ivec2(uN.xz),t=p/n;return ivec3(p.x%n.x,t.x+t.y*int(uTess.x),p.y%n.y);}
vec3 centro(ivec3 c){return (vec3(c)+.5)/uN;}
bool fuori(ivec3 c){return any(lessThan(c,ivec3(0)))||any(greaterThanEqual(c,ivec3(uN)));}
`;

const TRASPORTA = TESTA + `
layout(location=0) out vec4 oV;layout(location=1) out vec4 oS;uniform sampler2D uV,uS;uniform float uDt;
void main(){ivec3 c=qui();vec3 u=centro(c),p=mondo(u),v=texelFetch(uV,cella(c),0).xyz;
 vec3 m=griglia(p-.5*uDt*v);v=tri(uV,m).xyz;
 vec3 b=griglia(p-uDt*v);oV=tri(uV,b);oS=tri(uS,b);}`;

const CORREGGI = TESTA + `
layout(location=0) out vec4 oV;layout(location=1) out vec4 oS;
uniform highp sampler3D uRum;uniform sampler2D uV,uS,uV1,uS1,uSuolo;uniform vec4 uPalla,uPallaV,uAnello,uPolv; // centro e raggio | velocità, spinta, polvere, vapore | raggio, larghezza, velocità, forza | raggio, forza, mare, umidità
uniform float uDt,uT,uPreciso,uVento;
void main(){ivec3 c=qui();vec3 u=centro(c),p=mondo(u),h=passo(p);ivec2 k=cella(c);
 vec4 V=texelFetch(uV1,k,0),S=texelFetch(uS1,k,0);
 vec3 v0=texelFetch(uV,k,0).xyz;
 if(uPreciso>.5){ // MacCormack: errore stimato tornando indietro, limitato ai valori vicini per non creare oscillazioni
  vec3 f=griglia(p+uDt*v0);
  vec4 V2=tri(uV1,f),S2=tri(uS1,f);
  vec3 b=clamp(griglia(p-uDt*v0)*uN-.5,vec3(0.),uN-1.001);ivec3 i=ivec3(b);
  vec4 va=vec4(1e9),vb=-va,sa=va,sb=vb;
  for(int j=0;j<8;j++){ivec2 q=cella(min(i+ivec3(j&1,(j>>1)&1,j>>2),ivec3(uN)-1));vec4 a=texelFetch(uV,q,0),s=texelFetch(uS,q,0);va=min(va,a);vb=max(vb,a);sa=min(sa,s);sb=max(sb,s);}
  V=clamp(V+.5*(texelFetch(uV,k,0)-V2),va,vb);S=clamp(S+.5*(texelFetch(uS,k,0)-S2),sa,sb);}
 float suolo=texelFetch(uSuolo,c.xz,0).r;
 if(p.y+h.y*.5<suolo){oV=vec4(0.);oS=vec4(0.);return;}
 float z=max(0.,p.y);
 // aria stratificata: chi sale trova aria più leggera e perde spinta; sopra 11 km molto di più
 V.y+=uDt*S.y;S.y-=mix(1.1e-4,4.6e-4,smoothstep(9500.,13000.,z))*V.y*uDt;S.y*=1.-uDt*.0012;
 float corpo=min(1.,S.x*5.+S.z*4.+S.w);
 vec3 r=textureLod(uRum,p/(h.x*22.)+vec3(0.,-uT*.011,uT*.007),0.).rgb-.5;
 V.xyz+=r*uDt*corpo*(.35*length(V.xyz)/max(h.x*.02,1.)+.6);
 // palla di fuoco: gas rovente che si espande e poi galleggia
 vec3 e=p-uPalla.xyz;float l=length(e)/uPalla.w;
 if(uPallaV.y>0.&&l<1.25){vec3 n=textureLod(uRum,e/uPalla.w*.45+.2,0.).rgb-.5;float g=smoothstep(1.2,.75,l*(1.+n.r*.5));
  V.xyz=mix(V.xyz,e/uPalla.w*uPallaV.x*(1.+n.g*1.2)+n*uPallaV.x*.35,g);S.y=mix(S.y,uPallaV.y*(1.+n.b*.6),g);S.x=max(S.x,uPallaV.z*g*(.5+n.g+.4*smoothstep(.2,1.,l)));S.z=max(S.z,uPallaV.w*g);S.w=max(S.w,g);}
 float alt=p.y-suolo,ra=length(p.xz),basso=smoothstep(3.2*h.y,.6*h.y,alt);
 // i detriti che ricadono mettono in moto una corrente di polvere rasente al suolo
 if(uAnello.w>0.){float g=exp(-pow((ra-uAnello.x)/uAnello.y,2.))*basso;vec2 q=p.xz/max(ra,1.);float n=textureLod(uRum,vec3(q*2.7,.3),0.).r;V.xz=mix(V.xz,q*uAnello.z*(.5+n),min(1.,g*uAnello.w));V.y+=uDt*g*uAnello.w*uAnello.z*.1;float m=.3*uAnello.w*g*(.55+.8*n);if(uPolv.z>.5)S.z=max(S.z,m);else S.x=max(S.x,m);}
 // vento di richiamo: dove l'aria corre sul suolo battuto solleva altra polvere
 {float g=basso*smoothstep(uPolv.x,uPolv.x*.55,ra)*smoothstep(9.,55.,length(V.xz))*uPolv.y*uDt;if(uPolv.z>.5)S.z=min(.6,S.z+g*.12);else S.x=min(.6,S.x+g);}
 // l'aria umida trascinata in alto condensa: la testa della nube diventa bianca
 S.z+=uDt*max(V.y,0.)/5200.*smoothstep(1800.,4200.,z)*smoothstep(1.7e4,1.1e4,z)*corpo*uPolv.w*smoothstep(.5,.1,S.w);
 // salendo l'aria si espande: la stessa massa occupa più volume
 S.xz*=1.-clamp(uDt*V.y/8500.,-.05,.2);
 vec3 b=abs(u*2.-1.);float lato=smoothstep(.84,1.,max(b.x,b.z)),cima=smoothstep(.88,1.,u.y),ve=uVento*(.3+.7*smoothstep(0.,9000.,z));
 V.xyz=mix(V.xyz,vec3(ve,0.,0.),min(1.,uDt*(.0006+lato*.25+cima*.2)));S*=1.-min(1.,uDt*(lato*.06+cima*.05));
 if(alt<h.y*1.1)V.xz*=1.-min(.5,uDt*.02);
 S.w*=1.-min(.9,uDt*.0012);S.x*=1.-uDt*.0005;S.z*=1.-uDt*.0007;
 oV=vec4(clamp(V.xyz,-900.,900.),0.);oS=vec4(clamp(S.x,0.,1.),clamp(S.y,-250.,250.),clamp(S.z,0.,1.),clamp(S.w,0.,1.));}`;

const DIVERGENZA = TESTA + `
out vec4 o;uniform sampler2D uV,uSuolo;uniform vec4 uPalla,uPallaV;
vec4 leggi(ivec3 c,ivec3 d){ivec3 n=c+d;if(n.y<0)return vec4(0.,0.,0.,1.);if(fuori(n))return vec4(texelFetch(uV,cella(c),0).xyz,0.);
 vec3 p=mondo(centro(n));if(p.y+passo(p).y*.5<texelFetch(uSuolo,n.xz,0).r)return vec4(0.,0.,0.,1.);return vec4(texelFetch(uV,cella(n),0).xyz,0.);}
void main(){ivec3 c=qui();vec3 p=mondo(centro(c)),h=passo(p);
 vec4 a=leggi(c,ivec3(1,0,0)),b=leggi(c,ivec3(-1,0,0)),d=leggi(c,ivec3(0,1,0)),e=leggi(c,ivec3(0,-1,0)),f=leggi(c,ivec3(0,0,1)),g=leggi(c,ivec3(0,0,-1));
 float bit=a.w+2.*b.w+4.*d.w+8.*e.w+16.*f.w+32.*g.w;if(p.y+h.y*.5<texelFetch(uSuolo,c.xz,0).r)bit=64.;
 // sorgenti di volume: il gas che si espande nella palla di fuoco e l'aria che si dilata salendo
 float S=texelFetch(uV,cella(c),0).y/8500.;float l=length(p-uPalla.xyz)/uPalla.w;if(uPallaV.y>0.&&l<1.)S+=3.*uPallaV.x/uPalla.w*(1.-l*l*.4);
 o=vec4(.5*((a.x-b.x)/h.x+(d.y-e.y)/h.y+(f.z-g.z)/h.z)-S,bit,0.,1.);}`;

// Cambio di scala: la griglia si allarga quando la nube cresce, così il dettaglio resta dove serve.
const RICAMPIONA = TESTA + `layout(location=0) out vec4 oV;layout(location=1) out vec4 oS;uniform sampler2D uV,uS;uniform vec4 uOX,uOY,uOZ;
void main(){vec3 p=mondo(centro(qui()));vec3 u=vec3(asinh_((p.x-uOX.x)/uOX.y)/uOX.z*.5+.5,asinh_((p.y-uOY.x)/uOY.y)/uOY.z+uOY.w,asinh_((p.z-uOZ.x)/uOZ.y)/uOZ.z*.5+.5);
 if(any(lessThan(u,vec3(0.)))||any(greaterThan(u,vec3(1.)))){oV=oS=vec4(0.);return;}oV=tri(uV,u);oS=tri(uS,u);}`;

const PRESSIONE = TESTA + `
out vec4 o;uniform sampler2D uP,uD;
float s,w;int bit;float q;
void vicino(ivec3 n,int b,float k){if((bit&b)!=0)return;w+=k;if(!fuori(n))s+=k*texelFetch(uP,cella(n),0).r;}
void main(){ivec3 c=qui();vec2 d=texelFetch(uD,cella(c),0).rg;bit=int(d.y+.5);if(bit>=64){o=vec4(0.);return;}
 vec3 h=passo(mondo(centro(c))),k=1./(h*h);s=0.;w=1e-9;
 vicino(c+ivec3(1,0,0),1,k.x);vicino(c-ivec3(1,0,0),2,k.x);vicino(c+ivec3(0,1,0),4,k.y);vicino(c-ivec3(0,1,0),8,k.y);vicino(c+ivec3(0,0,1),16,k.z);vicino(c-ivec3(0,0,1),32,k.z);
 o=vec4((s-d.x)/w,0.,0.,1.);}`;

const PROIETTA = TESTA + `
out vec4 o;uniform sampler2D uV,uP,uD;
float P(ivec3 n,int b,int bit,float qui_){if((bit&b)!=0)return qui_;return fuori(n)?0.:texelFetch(uP,cella(n),0).r;}
void main(){ivec3 c=qui();ivec2 k=cella(c);int bit=int(texelFetch(uD,k,0).g+.5);if(bit>=64){o=vec4(0.);return;}
 vec3 h=passo(mondo(centro(c)));float p=texelFetch(uP,k,0).r;
 vec3 g=.5*vec3(P(c+ivec3(1,0,0),1,bit,p)-P(c-ivec3(1,0,0),2,bit,p),P(c+ivec3(0,1,0),4,bit,p)-P(c-ivec3(0,1,0),8,bit,p),P(c+ivec3(0,0,1),16,bit,p)-P(c-ivec3(0,0,1),32,bit,p))/h;
 o=vec4(texelFetch(uV,k,0).xyz-g,0.);}`;

// Luce nella nube: quanta ne arriva dal sole (r) e dal cielo (g).
const ILLUMINA = TESTA + `
out vec4 o;uniform sampler2D uS;uniform vec3 uSole;uniform float uK;
float den(vec3 p){vec3 u=griglia(p);if(any(lessThan(u,vec3(0.)))||any(greaterThan(u,vec3(1.))))return 0.;vec4 s=tri(uS,u);return (s.x+s.z*.7)*uK;}
void main(){ivec3 c=qui();vec3 p=mondo(centro(c)),h=passo(p);float m=(h.x+h.y)*.5;
 vec3 l=normalize(vec3(uSole.x,max(uSole.y,.04),uSole.z));float a=0.,d=m*1.1,x=m*1.1;
 for(int i=0;i<9;i++){a+=den(p+l*x)*d;d*=1.34;x+=d;}
 float b=0.;x=m*1.4;d=m*1.8;for(int i=0;i<3;i++){b+=(den(p+vec3(0.,x,0.))*2.+den(p+vec3(x,x*.35,0.))+den(p+vec3(-x,x*.35,0.))+den(p+vec3(0.,x*.35,x))+den(p+vec3(0.,x*.35,-x)))/6.*d;d*=2.;x+=d;}
 o=vec4(exp(-a)*.72+.28*exp(-a*.22),exp(-b*.6)*.7+.3*exp(-b*.14),0.,1.);}`;

// Profilo verticale per gli strumenti: quota massima, cenere sotto la bocca, massa.
const PROFILO = TESTA + `
out vec4 o;uniform sampler2D uS;
void main(){float y=floor(gl_FragCoord.x),m=0.,s=0.,r=0.;for(int i=0;i<18;i++)for(int j=0;j<18;j++){vec4 q=tri(uS,vec3((float(i)+.5)/18.,(y+.5)/uN.y,(float(j)+.5)/18.));float a=q.x+q.z*.7+q.w;m=max(m,a);s+=a;if(a>.03)r=max(r,max(abs(float(i)-8.5),abs(float(j)-8.5))/9.);}
 o=vec4(m,s/324.,r,1.);}`;

function multi(gl, w, h, formati) {
  const fb = gl.createFramebuffer(), t = [];
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  formati.forEach(([f, filtro], i) => {
    const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filtro], [gl.TEXTURE_MAG_FILTER, filtro], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0); t.push(x);
  });
  gl.drawBuffers(formati.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('griglia della nube non disponibile');
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  return { fb, w, h, t, tex: t[0], lega() { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); }, elimina() { t.forEach(x => gl.deleteTexture(x)); gl.deleteFramebuffer(fb); } };
}

export const GRIGLIE = { alta: [128, 96, 12, 8, 22, 1], media: [96, 80, 10, 8, 18, 1], bassa: [64, 64, 8, 8, 14, 0] };

export class Nube {
  constructor(gl, livello, rumore) {
    this.gl = gl; this.rumore = rumore;
    const [n, ny, tx, ty, giri, preciso] = GRIGLIE[livello];
    Object.assign(this, { n, ny, giri, preciso });
    this.base = { uN: [n, ny, n], uTess: [tx, ty] };
    const P = (s, nome) => programma(gl, VS_PIENO, s, nome), w = n * tx, h = n * ty, F = gl.RGBA16F, L = gl.LINEAR, N = gl.NEAREST;
    this.p = { tra: P(TRASPORTA, 'trasporto'), cor: P(CORREGGI, 'forze'), div: P(DIVERGENZA, 'divergenza'), ric: P(RICAMPIONA, 'cambio di scala'), pre: P(PRESSIONE, 'pressione'), pro: P(PROIETTA, 'proiezione'), luc: P(ILLUMINA, 'luce nella nube'), prof: P(PROFILO, 'profilo') };
    this.stato = [0, 1, 2].map(() => multi(gl, w, h, [[F, L], [F, L]]));
    this.vel = multi(gl, w, h, [[F, L]]);
    this.div = multi(gl, w, h, [[gl.RG16F, N]]);
    this.pr = [0, 1].map(() => multi(gl, w, h, [[gl.R32F, N]]));
    this.luce = [0, 1].map(() => multi(gl, w, h, [[gl.RG16F, L]]));
    this.prof = multi(gl, ny, 1, [[F, N]]);
    this.suolo = gl.createTexture();
    this.vao = gl.createVertexArray();
    this.quota = 0; this.sotto = 0; this.tempo = 0; this.attesa = null;
    this.precedente = this.stato[1];
  }
  // Dispone la griglia attorno al centro: fitta lì, larga lontano. H altezza sopra il centro, giu profondità sotto, L semilato.
  disponi({ centro: [x, y, z], H, giu, L }, altezza) {
    const { gl, n } = this, b = 2.3, sh = Math.sinh, by = 2.2; let e0 = 0, e1 = 1;
    for (let i = 0; i < 40; i++) { const m = (e0 + e1) / 2; sh(by * m) / sh(by * (1 - m)) < giu / H ? e0 = m : e1 = m; }
    const ay = H / sh(by * (1 - e0)), a = L / sh(b);
    Object.assign(this.base, { uGX: [x, a, b, 0], uGY: [y, ay, by, e0], uGZ: [z, a, b, 0] }); this.forma = { centro: [x, y, z], H, giu, L };
    this.lim = { min: [x - L, y - giu, z - L], max: [x + L, y + H, z + L] }; this.cella = Math.min(2 * b * a / n, by * ay / this.ny);
    const g = new Float32Array(n * n), dove = i => a * sh(b * ((i + 0.5) / n * 2 - 1));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) g[j * n + i] = altezza(x + dove(i), z + dove(j));
    gl.bindTexture(gl.TEXTURE_2D, this.suolo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, n, n, 0, gl.RED, gl.FLOAT, g);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  }
  prepara(forma, altezza) { this.disponi(forma, altezza); this.azzera(); }
  allarga(forma, altezza) {
    const { gl } = this, v = { uOX: this.base.uGX, uOY: this.base.uGY, uOZ: this.base.uGZ }; this.disponi(forma, altezza); gl.bindVertexArray(this.vao); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    const [A, B, C] = this.stato; this.fai(C, 'ric', { uV: this.vel, uS: A.t[1], ...v }); this.fai(A, 'ric', { uV: C.t[0], uS: B.t[1], ...v });
    // A tiene ora lo stato precedente, C quello presente con la velocità già a divergenza nulla
    this.stato = [C, A, B]; this.precedente = A; this.iniziata = false; for (let i = 0; i < 2; i++) this.fai(this.luce[i], 'luc', { uS: this.stato[i].t[1], ...this.ultimo }); for (const b of this.pr) { b.lega(); gl.clear(gl.COLOR_BUFFER_BIT); } gl.bindVertexArray(null);
  }
  azzera() {
    const { gl } = this; gl.clearColor(0, 0, 0, 0);
    for (const b of [...this.stato, this.vel, this.div, ...this.pr]) { b.lega(); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.clearColor(1, 1, 1, 1); for (const b of this.luce) { b.lega(); gl.clear(gl.COLOR_BUFFER_BIT); } gl.clearColor(0, 0, 0, 0);
    this.quota = this.sotto = this.tempo = this.lato = 0; this.iniziata = false;
  }
  fai(b, prog, u) { b.lega(); this.p[prog].usa(this.base, u); this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }
  passo(dt, u) {
    const { gl } = this; gl.bindVertexArray(this.vao); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); this.ultimo = { uSole: u.uSole, uK: u.uK };
    let [A, B, C] = this.stato; this.tempo += dt;
    // A: presente. La velocità corretta dalla pressione sta in this.vel.
    const uV = this.iniziata ? this.vel : A.t[0]; this.iniziata = true;
    this.fai(C, 'tra', { uV, uS: A.t[1], uDt: dt });
    this.fai(B, 'cor', { uV, uS: A.t[1], uV1: C.t[0], uS1: C.t[1], uSuolo: this.suolo, uRum: this.rumore, uDt: dt, uT: this.tempo, uPreciso: this.preciso, ...u });
    this.fai(this.div, 'div', { uV: B.t[0], uSuolo: this.suolo, uRum: this.rumore, uT: this.tempo, ...u });
    for (let i = 0; i < this.giri; i++) { this.fai(this.pr[1], 'pre', { uP: this.pr[0], uD: this.div }); this.pr.reverse(); }
    this.fai(this.vel, 'pro', { uV: B.t[0], uP: this.pr[0], uD: this.div });
    this.luce.reverse(); this.fai(this.luce[0], 'luc', { uS: B.t[1], uSole: u.uSole, uK: u.uK });
    this.stato = [B, A, C]; this.precedente = A;
    gl.bindVertexArray(null);
  }
  // Fotografia dello stato, per riavvolgere la scena: velocità e contenuto della nube più la forma della griglia.
  copia(da, attacco, a) { const { gl } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, da.fb); gl.readBuffer(gl.COLOR_ATTACHMENT0 + attacco); gl.bindTexture(gl.TEXTURE_2D, a); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, da.w, da.h); gl.readBuffer(gl.COLOR_ATTACHMENT0); }
  fotografa(piena) {
    const f = { forma: this.forma, quota: this.quota, lato: this.lato, tempo: this.tempo, u: this.ultimo };
    if (piena) { const { gl } = this, m = (this.libere ||= []).pop() || multi(gl, this.vel.w, this.vel.h, [[gl.RGBA16F, gl.LINEAR], [gl.RGBA16F, gl.LINEAR]]); this.copia(this.iniziata ? this.vel : this.stato[0], 0, m.t[0]); this.copia(this.stato[0], 1, m.t[1]); f.m = m; }
    return f;
  }
  lascia(f) { if (f.m) { this.libere.push(f.m); f.m = null; } }
  riprendi(f, altezza) {
    const { gl } = this; if (f.forma) this.disponi(f.forma, altezza); this.azzera(); if (this.attesa) { gl.deleteSync(this.attesa); this.attesa = null; } Object.assign(this, { quota: f.quota, lato: f.lato, tempo: f.tempo });
    if (f.m) { const [A, B] = this.stato; this.copia(f.m, 0, A.t[0]); this.copia(f.m, 0, this.vel.t[0]); for (const x of [A, B]) this.copia(f.m, 1, x.t[1]); this.precedente = B; if (f.u) { gl.bindVertexArray(this.vao); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); for (const l of this.luce) this.fai(l, 'luc', { uS: A.t[1], ...f.u }); gl.bindVertexArray(null); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // Uniform per chi disegna: campi presenti e precedenti da mescolare.
  uniform(f) { return { ...this.base, uS: this.stato[0].t[1], uS0: this.precedente.t[1], uL: this.luce[0], uL0: this.luce[1], uVel: this.vel, uF: f, uBMin: this.lim.min, uBMax: this.lim.max }; }
  // Lettura senza fermare la scheda: il risultato arriva qualche fotogramma dopo.
  misura() {
    const { gl } = this;
    if (this.attesa) {
      const s = gl.clientWaitSync(this.attesa, 0, 0);
      if (s === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(this.attesa); this.attesa = null;
      const d = new Float32Array(this.ny * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      const [y, ay, by, e] = this.base.uGY; let cima = 0, sotto = 0, lato = 0;
      for (let j = 0; j < this.ny; j++) { const q = y + ay * Math.sinh(by * ((j + 0.5) / this.ny - e)); if (d[j * 4] > 0.03) { cima = Math.max(cima, q); lato = Math.max(lato, d[j * 4 + 2]); } }
      this.quota = cima; this.lato = lato; this.sotto = sotto; return;
    }
    gl.bindVertexArray(this.vao); this.fai(this.prof, 'prof', { uS: this.stato[0].t[1] }); gl.bindVertexArray(null);
    if (!this.pbo) { this.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, this.ny * 16, gl.STREAM_READ); }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.readPixels(0, 0, this.ny, 1, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.attesa = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  }
  elimina() { for (const b of [...this.stato, this.vel, this.div, ...this.pr, ...this.luce, this.prof]) b.elimina(); }
}
