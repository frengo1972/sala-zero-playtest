// Nube eruttiva calcolata come un fluido su una griglia 3D nella scheda grafica.
// La griglia è fitta alla bocca e larga in quota: x = a·senh(b·s). Le fette orizzontali stanno affiancate in una tessitura.
//   campo V: velocità (m/s)
//   campo S: q frazione di magma, θ scarto dalla stratificazione (m/s²), vapore, calore che si vede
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

// Densità della miscela (Woods, 1988): gas e ceneri a 1200 K mescolati ad aria che si scalda e si dilata.
// Miscela densa: più pesante dell'aria, ricade. Con abbastanza aria inglobata: più leggera, sale.
const SPINTA = `
// fini: parte dei frammenti abbastanza piccola da cedere il calore all'aria. Se è bassa anche la miscela diluita resta pesante.
float spinta(float q,float gas,float fini){float n=max(1.-q*(1.-gas),.02),T=1.+3.*1.1*fini*q/(1.1*q+1.-q);return 1.-1./(n*T);}
`;

// Il getto: quanta parte della cella sta sopra una bocca, con pulsazioni che cambiano nel tempo e lungo il bordo.
const GETTO = `
uniform highp sampler3D uRum;uniform float uT,uRaggio,uGetto,uForza;uniform vec3 uBocca,uBocca2;
float getto(vec3 p,vec3 h,int j,out float w,out float n,out vec2 d,out float R,out float alto){
 vec3 o=j==0?uBocca:uBocca2;R=max(uRaggio*(j==0?1.:.45),h.x*.9);alto=max(2.2*h.y,R*.5);d=p.xz-o.xz;w=n=0.;if(o.y<-900.)return 0.;
 float dr=length(d)/R;if(dr>1.25||p.y>o.y+alto||p.y<o.y-h.y)return 0.;
 float a=atan(d.y,d.x);n=textureLod(uRum,vec3(uT*.09,a*.16,.3+float(j)*.4),0.).r+.6*textureLod(uRum,vec3(uT*.31,a*.16+.5,.7),0.).g;
 // se la maglia è più larga della bocca vera, la velocità cala per conservare la portata
 float vera=uRaggio*(j==0?1.:.45);float g=smoothstep(1.25,.6,dr)*uForza*(j==0?1.:.6);w=uGetto*(.5+.62*n)*g*min(1.,vera*vera/(R*R)+.35);return g;}
`;

const TRASPORTA = TESTA + `
layout(location=0) out vec4 oV;layout(location=1) out vec4 oS;uniform sampler2D uV,uS;uniform float uDt;
void main(){ivec3 c=qui();vec3 u=centro(c),p=mondo(u),v=texelFetch(uV,cella(c),0).xyz;
 vec3 m=griglia(p-.5*uDt*v);v=tri(uV,m).xyz;
 vec3 b=griglia(p-uDt*v);oV=tri(uV,b);oS=tri(uS,b);}`;

const CORREGGI = TESTA + SPINTA + GETTO + `
layout(location=0) out vec4 oV;layout(location=1) out vec4 oS;
uniform sampler2D uV,uS,uV1,uS1,uSuolo;
uniform float uDt,uPreciso,uGas,uFini,uStrat,uVento,uQ,uVap,uScoppio;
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
 if(p.y<suolo){oV=vec4(0.);oS=vec4(0.);return;}
 float quota=max(0.,p.y-uGY.x),vento=uVento*(.35+.65*smoothstep(0.,uGY.y*4.,quota+200.));
 float B=spinta(clamp(S.x,0.,1.),uGas,uFini);if(B<0.)B*=1.9; // la parte pesante si concentra alla base della corrente
 // sul bordo la miscela pesante scorre a valle: accelerazione limitata alle correnti granulari diluite
 V.y+=uDt*(9.81*max(B,-2.4)+S.y+S.z*2.6);
 S.y=(S.y-uStrat*V.y*uDt)*(1.-uDt*.004);
 // vortici più piccoli della maglia: spinta casuale dove la nube si muove
 vec3 r=textureLod(uRum,p/(h.x*22.)+vec3(0.,-uT*.021,uT*.013),0.).rgb-.5;
 float nel=min(1.,(S.x*70.+S.z*9.))*(1.-min(1.,S.x*4.));
 V.xyz+=r*uDt*nel*(4.+.32*length(V.xyz));
 // bocca: getto con pulsazioni
 for(int j=0;j<2;j++){float w,n,R,alto;vec2 d;float g=getto(p,h,j,w,n,d,R,alto);
  if(g>.002){V.xyz=mix(V.xyz,vec3(d/R*w*.12,w).xzy+r*w*.6,min(1.,g*2.));
   S.x=max(S.x,uQ*g*(.55+.6*n));S.z=max(S.z,uVap*g);S.w=max(S.w,min(1.,g*1.4));S.y*=1.-g;}
  if(uScoppio>0.&&j==0){vec3 e=p-uBocca-vec3(0.,R*.3,0.);float l=length(e)/(R*1.6+h.x);if(l<1.){V.xyz+=normalize(e+vec3(0.,.35*R,0.)+r*R)*uScoppio*(1.-l);S.x=max(S.x,uQ*.9*(1.-l));S.w=max(S.w,1.-l);S.z=max(S.z,uVap*(1.-l));}}}
 // bordi aperti: l'aria torna al vento, la cenere esce
 vec3 e=abs(u*2.-1.);float lato=smoothstep(.84,1.,max(e.x,e.z)),cima=smoothstep(.86,1.,u.y);
 V.xyz=mix(V.xyz,vec3(vento,0.,0.),min(1.,uDt*(.012+lato*1.5+cima*1.2)));
 S*=1.-min(1.,uDt*(lato*.5+cima*.4));
 // aria pulita appena sopra il suolo: attrito
 if(p.y-suolo<h.y*1.1)V.xyz*=1.-min(.5,uDt*.05);
 S.w*=exp(-uDt*(.22+3.*max(0.,.1-S.x)));S.z*=1.-uDt*.006;S.x*=1.-uDt*.0016;
 oV=vec4(clamp(V.xyz,-420.,420.),0.);oS=vec4(clamp(S.x,0.,1.),clamp(S.y,-9.,9.),clamp(S.z,0.,1.),S.w);}`;

const DIVERGENZA = TESTA + GETTO + `
out vec4 o;uniform sampler2D uV,uSuolo;
vec4 leggi(ivec3 c,ivec3 d){ivec3 n=c+d;if(n.y<0)return vec4(0.,0.,0.,1.);if(fuori(n))return vec4(texelFetch(uV,cella(c),0).xyz,0.);
 vec3 p=mondo(centro(n));if(p.y<texelFetch(uSuolo,n.xz,0).r)return vec4(0.,0.,0.,1.);return vec4(texelFetch(uV,cella(n),0).xyz,0.);}
void main(){ivec3 c=qui();vec3 p=mondo(centro(c)),h=passo(p);
 vec4 a=leggi(c,ivec3(1,0,0)),b=leggi(c,ivec3(-1,0,0)),d=leggi(c,ivec3(0,1,0)),e=leggi(c,ivec3(0,-1,0)),f=leggi(c,ivec3(0,0,1)),g=leggi(c,ivec3(0,0,-1));
 float bit=a.w+2.*b.w+4.*d.w+8.*e.w+16.*f.w+32.*g.w;if(p.y<texelFetch(uSuolo,c.xz,0).r)bit=64.;
 // la bocca immette volume: senza questa sorgente la pressione annullerebbe il getto
 float S=0.;for(int j=0;j<2;j++){float w,n,R,alto;vec2 q;if(getto(p,h,j,w,n,q,R,alto)>.002)S+=w/(alto+h.y);}
 o=vec4(.5*((a.x-b.x)/h.x+(d.y-e.y)/h.y+(f.z-g.z)/h.z)-S,bit,0.,1.);}`;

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
float den(vec3 p){vec3 u=griglia(p);if(any(lessThan(u,vec3(0.)))||any(greaterThan(u,vec3(1.))))return 0.;vec4 s=tri(uS,u);return (s.x+s.z*.2)*uK;}
void main(){ivec3 c=qui();vec3 p=mondo(centro(c)),h=passo(p);float m=(h.x+h.y)*.5;
 vec3 l=normalize(vec3(uSole.x,max(uSole.y,.04),uSole.z));float a=0.,d=m*1.1,x=m*1.1;
 for(int i=0;i<9;i++){a+=den(p+l*x)*d;d*=1.34;x+=d;}
 float b=0.;x=m*1.4;d=m*1.8;for(int i=0;i<3;i++){b+=(den(p+vec3(0.,x,0.))*2.+den(p+vec3(x,x*.35,0.))+den(p+vec3(-x,x*.35,0.))+den(p+vec3(0.,x*.35,x))+den(p+vec3(0.,x*.35,-x)))/6.*d;d*=2.;x+=d;}
 o=vec4(exp(-a)*.72+.28*exp(-a*.22),exp(-b*.6)*.7+.3*exp(-b*.14),0.,1.);}`;

// Profilo verticale per gli strumenti: quota massima, cenere sotto la bocca, massa.
const PROFILO = TESTA + `
out vec4 o;uniform sampler2D uS;
void main(){float y=floor(gl_FragCoord.x),m=0.,s=0.;for(int i=0;i<18;i++)for(int j=0;j<18;j++){vec4 q=tri(uS,vec3((float(i)+.5)/18.,(y+.5)/uN.y,(float(j)+.5)/18.));float a=q.x+q.z*.1;m=max(m,a);s+=a;}
 o=vec4(m,s/324.,0.,1.);}`;

// Cenere caduta al suolo, vista dall'alto sulla stessa griglia della nube.
const DEPOSITO = TESTA + `
out vec4 o;uniform sampler2D uS,uSuolo;uniform float uDt;
void main(){ivec2 c=ivec2(gl_FragCoord.xy);float s=texelFetch(uSuolo,c,0).r,a=0.,q=0.;int n=int(uN.y);
 float y0=griglia(vec3(uGX.x,s,uGZ.x)).y;
 for(int i=0;i<4;i++)q+=tri(uS,vec3(vUv.x,y0+(float(i)+.6)/uN.y,vUv.y)).x;
 for(int i=0;i<9;i++)a+=tri(uS,vec3(vUv.x,mix(y0,1.,(float(i)+.5)/9.),vUv.y)).x;
 o=vec4((q*.35+a*.09)*uDt,0.,0.,0.);}`;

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
    this.p = { tra: P(TRASPORTA, 'trasporto'), cor: P(CORREGGI, 'forze'), div: P(DIVERGENZA, 'divergenza'), pre: P(PRESSIONE, 'pressione'), pro: P(PROIETTA, 'proiezione'), luc: P(ILLUMINA, 'luce nella nube'), prof: P(PROFILO, 'profilo'), dep: P(DEPOSITO, 'deposito') };
    this.stato = [0, 1, 2].map(() => multi(gl, w, h, [[F, L], [F, L]]));
    this.vel = multi(gl, w, h, [[F, L]]);
    this.div = multi(gl, w, h, [[gl.RG16F, N]]);
    this.pr = [0, 1].map(() => multi(gl, w, h, [[gl.R32F, N]]));
    this.luce = [0, 1].map(() => multi(gl, w, h, [[gl.RG16F, L]]));
    this.prof = multi(gl, ny, 1, [[F, N]]);
    this.cenere = multi(gl, n, n, [[gl.R16F, L]]);
    this.suolo = gl.createTexture();
    this.vao = gl.createVertexArray();
    this.quota = 0; this.sotto = 0; this.tempo = 0; this.attesa = null;
    this.precedente = this.stato[1];
  }
  // Dispone la griglia attorno alla bocca. altezza(x,z) è il rilievo.
  prepara(bocca, tipo, altezza) {
    const { gl, n, ny } = this, b = 2.2, sh = Math.sinh, by = 2.1;
    let e0 = 0, e1 = 1;
    for (let i = 0; i < 40; i++) { const m = (e0 + e1) / 2; sh(by * m) / sh(by * (1 - m)) < tipo.giu / tipo.H ? e0 = m : e1 = m; }
    const ay = tipo.H / sh(by * (1 - e0)), a = tipo.L / sh(b), [x, y, z] = bocca;
    Object.assign(this.base, { uGX: [x, a, b, 0], uGY: [y, ay, by, e0], uGZ: [z, a, b, 0] });
    this.lim = { min: [x - tipo.L, y - tipo.giu, z - tipo.L], max: [x + tipo.L, y + tipo.H, z + tipo.L] };
    const g = new Float32Array(n * n), dove = i => a * sh(b * ((i + 0.5) / n * 2 - 1));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) g[j * n + i] = Math.max(0, altezza(x + dove(i), z + dove(j)));
    gl.bindTexture(gl.TEXTURE_2D, this.suolo);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, n, n, 0, gl.RED, gl.FLOAT, g);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    this.azzera();
  }
  azzera() {
    const { gl } = this; gl.clearColor(0, 0, 0, 0);
    for (const b of [...this.stato, this.vel, this.div, ...this.pr, this.cenere]) { b.lega(); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.clearColor(1, 1, 1, 1); for (const b of this.luce) { b.lega(); gl.clear(gl.COLOR_BUFFER_BIT); } gl.clearColor(0, 0, 0, 0);
    this.quota = this.sotto = this.tempo = 0; this.iniziata = false;
  }
  fai(b, prog, u) { b.lega(); this.p[prog].usa(this.base, u); this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }
  passo(dt, u) {
    const { gl } = this; gl.bindVertexArray(this.vao); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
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
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); this.fai(this.cenere, 'dep', { uS: B.t[1], uSuolo: this.suolo, uDt: dt }); gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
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
      const [y, ay, by, e] = this.base.uGY; let cima = 0, sotto = 0;
      for (let j = 0; j < this.ny; j++) { const q = ay * Math.sinh(by * ((j + 0.5) / this.ny - e)); if (d[j * 4] > 0.0022) cima = Math.max(cima, q); if (q < -120) sotto = Math.max(sotto, d[j * 4]); }
      this.quota = cima; this.sotto = sotto; return;
    }
    gl.bindVertexArray(this.vao); this.fai(this.prof, 'prof', { uS: this.stato[0].t[1] }); gl.bindVertexArray(null);
    if (!this.pbo) { this.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, this.ny * 16, gl.STREAM_READ); }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.readPixels(0, 0, this.ny, 1, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.attesa = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  }
  elimina() { for (const b of [...this.stato, this.vel, this.div, ...this.pr, ...this.luce, this.prof, this.cenere]) b.elimina(); }
}
