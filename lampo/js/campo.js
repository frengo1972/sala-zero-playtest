// Fotogrammi chiave della nube (fluido.js) sulla scheda grafica: due alla volta, con la scena che interpola seguendo la corrente.
import { bersaglio } from './motore/gl.js';

export const GLSL_CAMPO = `
uniform sampler2D uK0,uK1,uW0,uW1;uniform vec4 uG0,uG1,uVento; // raggio, altezza, velocità massima, secondi dal (al) fotogramma | spostamento del vento: x, z per quota di riferimento, esponente, quota
uniform vec3 uBox;uniform vec3 uCentro;uniform vec4 uMoto;uniform vec3 uNasce;uniform float uCoppa,uNubeSi,uMix,uLam,uTc,uFase,uEst,uStorto,uMossa;uniform vec4 uForma;uniform vec4 uGonna,uGonna2;
// uBox: raggio, altezza, larghezza della nube | uMoto: velocità di salita del centro, tasso di crescita, quota dello scoppio | uNasce: quanto è grande la palla mentre cresce
float spinta_(float z){return pow(clamp(z/uVento.w,0.,2.),uVento.z);}
vec3 asse(vec3 p){float z=quota(p);vec2 q=p.xz-uVento.xy*spinta_(max(z,0.));return vec3(q,z);}
vec2 merid(vec3 p,out vec3 a){a=asse(p);float r=length(a.xy),z=a.z;if(uNasce.x<1.){vec2 k=vec2(r,z-uNasce.y)/uNasce.x;if(length(k)<uNasce.z*1.3)return vec2(k.x,uNasce.y+k.y);}
 if(uStorto>0.){vec3 P=(p-uCentro)/uLam,w=r3(P*.46+.13)-.5,w2=r3(P*1.25+.5)-.5;float g0=uStorto*uLam*uMossa,g=g0*min(1.,z/uLam*5.);vec3 w3=r3(P*.27+vec3(.7,.2,.4))-.5;r=abs(r+(w3.b*.30+w.b*.26+w2.r*.12)*mix(g,g0*(.2+r/uLam*1.1),uCoppa*(1.-min(1.,z/uLam*2.))));z+=(w3.g*.2+w.g*.20+w2.g*.10)*g;}return vec2(r,z);}
vec2 corr(vec2 c){vec2 a=textureLod(uW0,c/uG0.xy,0.).rg*uG0.z,b=textureLod(uW1,c/uG1.xy,0.).rg*uG1.z;return mix(a,b,uMix);}
vec4 apri_(vec4 s){return vec4(s.x*s.x,s.y*s.y*1.25,s.z,s.w*s.w*4.);}
vec4 presa(vec2 c){if(c.x>=uG1.x||c.y>=uG1.y||c.y<-uBox.y*.01)return vec4(0.);c.y=max(c.y,0.);vec2 v=corr(c);vec2 a=(c-v*uG0.w),b=(c+v*uG1.w);a.x=abs(a.x);b.x=abs(b.x);vec4 A=a.x<uG0.x&&a.y<uG0.y?apri_(textureLod(uK0,a/uG0.xy,0.)):vec4(0.);return mix(A,apri_(textureLod(uK1,b/uG1.xy,0.)),uMix);}
// gonne: strati d'aria umida trascinati in alto attorno al gambo, che condensano in campane sottili
uniform vec4 uCorona; // raggio, spessore, altezza, forza
// corona di Baker: la parete della colonna d'acqua buca la cupola di nebbia con un orlo di getti
float corona_(vec3 a){if(uCorona.w<=0.||a.z>uCorona.z*1.4)return 0.;float r=length(a.xy);vec2 u=a.xy/max(r,1.);float h=uCorona.z*(.9+(r3(vec3(u*.62,.3)).r-.5)*.26+(r3(vec3(u*1.9,.7)).g-.5)*.3),R=uCorona.x*(.9+.16*sq(a.z/uCorona.z)),x=(r-R)/uCorona.y;return exp(-x*x)*smoothstep(h*1.03,h*.86,a.z)*uCorona.w;}
float gonne(vec2 c){float k=0.;if(uGonna.w>0.){for(int i=0;i<2;i++){vec4 g=i==0?uGonna:uGonna2;float x=c.x/g.y,z=c.y-g.x+g.y*.34*x*x;k+=exp(-sq(z/g.z))*smoothstep(1.,.7,x)*smoothstep(.12,.3,x)*g.w;}}return k;}
// Getti di terra (Sedan, 1962): zolle su traiettorie balistiche dentro settori d'angolo, ognuna con la polvere che perde e che ricade a velo.
uniform vec4 uGetti; // raggio del cratere, tempo dalla rottura, scala, spessore
float getto_(vec2 q,float z,float i,float N,float su_){float a0=hash(vec2(i,su_+3.)),a1=hash(vec2(i,su_+17.)),a2=hash(vec2(i,su_+41.)),a3=hash(vec2(i,su_+67.)),an=(i+.5+(a0-.5)*.8)*6.2831853/N;vec2 u=vec2(cos(an),sin(an));
 float r=dot(q,u);if(r<0.)return 0.;float K=uGetti.z,el=su_>.5?.95+.42*a1:.72+.5*a1,v=(su_>.5?88.+52.*a2:46.+40.*a2)*K,vo=v*cos(el),vy=v*sin(el),t=uGetti.y-(su_>.5?.5+2.*a3:.1+1.6*a3),r0=uGetti.x*(.35+.5*a0);if(t<=0.)return 0.;
 float f=(r-r0)/vo,g=clamp(f,0.,t);float y=vy*g-4.905*g*g,e=t-g,s=uGetti.w*(su_>.5?.62+.5*a3:.8+.8*a3)*(.55+.45*min(g,1.))*(su_>.5?smoothstep(-1.5,4.,e)*.8+.2:1.)+sqrt(e)*(su_>.5?2.2:4.)*K,pend=vo/sqrt(vo*vo+sq(vy-9.81*g));
 if(y<-s)return 0.;float giu=min(e*(su_>.5?3.:9.),su_>.5?45.*K:400.),dz=z-y;dz=dz<0.?min(0.,dz+giu):dz;float fuori=(f-g)*vo;float d=length(vec3(q.x*u.y-q.y*u.x,dz*pend,fuori));return max(0.,1.-d/s)*smoothstep(su_>.5?24.:46.,su_>.5?9.:16.,e)*(su_>.5?.8:1.);}
float getti_(vec3 a){if(uGetti.y<=0.)return 0.;float r=length(a.xy);if(r>uGetti.x*9.||a.z>uGetti.x*9.)return 0.;float an=atan(a.y,a.x)/6.2831853;an=an<0.?an+1.:an;float m=0.;vec3 w=(r3(a/uGetti.w*.11)-.5)*.9+(r3(a/uGetti.w*.31+.4)-.5)*.45;a+=w*uGetti.w*min(1.,r/uGetti.x);
 for(float j=-1.;j<2.;j++){m=max(m,getto_(a.xy,a.z,mod(floor(an*58.)+j,58.),58.,0.));m=max(m,getto_(a.xy,a.z,mod(floor(an*17.)+j,17.),17.,1.));}return m>0.?.012*exp2(pow(m,.75)*7.5):0.;}
// finché volano le zolle la nube bassa larga non c'è ancora: la fanno loro ricadendo
float presto_(vec2 c){return uGetti.y<=0.?1.:1.-smoothstep(1.15,1.9,c.x/uGetti.x+.25*c.y/uGetti.x*0.)*smoothstep(26.,13.,uGetti.y);}
// sotto il cappello la nube si stringe fino al gambo: nelle foto di Nagasaki e Hiroshima l'anello si chiude in basso, non è un cono
float sotto_(vec2 c){float R=uLam*.57,z=(c.y-uCentro.y)/R,w=smoothstep(.55,1.1,uCentro.y/R)*smoothstep(.0,.8,uStorto),L=R*uForma.x*mix(.36/uForma.x,1.35,smoothstep(-.62,.1,z));return mix(1.,smoothstep(L*1.22,L*.9,c.x),w*smoothstep(.25,.6,c.y/R));}
// La testa quando smette di salire: si appiattisce contro l'aria più calda in alto e si allarga. uForma: larghezza, schiacciamento, quota della cima, distacco dal gambo
vec2 forma_(vec2 c){float h=uForma.z-c.y,g=uLam*.62;if(h>g*1.6)return c;float k=smoothstep(g*1.5,g*.55,h);c.x/=mix(1.,uForma.x,k);c.y=uForma.z-h*mix(1.,uForma.y,smoothstep(g*1.6,g*.3,h));return c;}
vec4 sagoma(vec2 c){if(uCoppa<.5)return presa(c);float y=c.y/uForma.z;return presa(forma_(c))*sotto_(c)*(1.-uForma.w*smoothstep(.17-.13*uForma.w,.27-.12*uForma.w,y)*smoothstep(.55+.07*uForma.w*uForma.w,.43+.1*uForma.w*uForma.w,y));}
vec4 campo2(vec3 p,out vec2 c){vec3 a;c=merid(p,a);vec4 s=sagoma(c);if(uNasce.x<1.){float l=length(vec2(length(a.xy),a.z-uNasce.y))/uNasce.z/uNasce.x;s*=l<1.3?smoothstep(1.3,1.24,l):smoothstep(1.25,1.45,l*uNasce.x)*uNasce.x*uNasce.x*uNasce.x;}s*=presto_(c);if(uCoppa>.5&&c.y<uLam*.4&&c.x>uLam*.3){vec2 q=a.xy/uLam;float k=r3(vec3(q*.21,.3)).b*.7+r3(vec3(q*.83,.7)).b*.3;s*=mix(1.,smoothstep(.36,.62,k-.12*smoothstep(.5,1.,c.x/uBox.x))*1.15,smoothstep(.3,.75,c.x/uLam)*smoothstep(.4,.25,c.y/uLam));}s.y+=gonne(c)+corona_(a);s.x+=getti_(a);return s;}
vec4 campo(vec3 p){vec2 c;return campo2(p,c);}
vec4 campoL(vec3 p){vec3 a=asse(p);vec2 c=vec2(length(a.xy),a.z);if(uNasce.x<1.)c=vec2(0.,uNasce.y)+(c-vec2(0.,uNasce.y))/uNasce.x;vec4 s=sagoma(c);s*=presto_(c);s.y+=gonne(c)+corona_(a);s.x+=getti_(a)*.07;return s;}
float corpo(vec4 s){return s.x+s.y+s.z*.9+s.w*.12;}
// corrente relativa alla nube, in lunghezze del rumore per ciclo
// quanto si è mossa in s cicli: a metà strada si rilegge la velocità, così i lobi girano con l'anello invece di tirare dritto
vec3 correnteN(vec3 p,vec2 c,float s){vec3 a=asse(p);float r=max(length(a.xy),1.);vec2 e=a.xy/r,k=vec2(uMoto.y),o=c-vec2(0.,uCentro.y),v=corr(c)-vec2(0.,uMoto.x)-o*k;vec2 h=clamp(v*uTc*s*.5,-uLam*.16,uLam*.16);vec2 m=c-h;float g=m.x<0.?-1.:1.;v=corr(vec2(abs(m.x),max(m.y,0.)))*vec2(g,1.)-vec2(0.,uMoto.x)-(m-vec2(0.,uCentro.y))*k;vec2 d=clamp(v*uTc*s/uLam,-.4,.4);return vec3(e.x*d.x,d.y,e.y*d.x);}
vec2 cilindro(vec3 o,vec3 d){ // cilindro che contiene la nube, piegato dal vento: si allarga quanto serve
 vec2 m=uVento.xy*.5*spinta_(uBox.y);float R=uBox.x+length(m);vec2 q=o.xz-m;float A=dot(d.xz,d.xz),B=dot(q,d.xz),C=dot(q,q)-R*R;float h=B*B-A*C;if(h<0.)return vec2(1.,-1.);h=sqrt(h);vec2 t=A>1e-9?vec2(-B-h,-B+h)/A:(C<0.?vec2(-1e9,1e9):vec2(1.,-1.));
 vec2 s=sfera(o,d,uBox.y);if(s.y<s.x)return vec2(1.,-1.);t.x=max(t.x,s.x);t.y=min(t.y,s.y);return vec2(max(t.x,0.),t.y);}
// c: il punto prima della deformazione, così una gobba spinta in dentro resta superficie e non finisce nel buio dell'interno
vec2 luceN(sampler2D L,vec3 p,vec2 c){vec3 a=asse(p);float an=atan(a.y,a.x)/6.2831853;an=an<0.?an+1.:an;vec2 f=clamp(c/uBox.xy,vec2(.012,.01),vec2(.988,.99));float k=an*24.-.5,i=floor(k),m=k-i;i=mod(i+24.,24.);float j=mod(i+1.,24.);
 vec2 g=vec2(6.,4.);return mix(textureLod(L,(vec2(mod(i,6.),floor(i/6.))+f)/g,0.).rg,textureLod(L,(vec2(mod(j,6.),floor(j/6.))+f)/g,0.).rg,m);}
`;

export class Campo {
  constructor(gl) { this.gl = gl; this.K = []; this.luce = bersaglio(gl, 288, 256, { interno: gl.RG16F }); this.tex = [0, 1].map(() => ({ k: gl.createTexture(), w: gl.createTexture(), di: null })); this.azzera(); }
  azzera() { this.K = []; this.P = null; for (const t of this.tex) t.di = null; this.lavoro?.terminate(); this.lavoro = null; this.finito = false; }
  // Avvia il calcolo in un Worker: i fotogrammi arrivano mentre la scena è già partita.
  avvia(caso, pronto = () => {}) {
    this.azzera(); const l = this.lavoro = new Worker(new URL('./lavoro.js', import.meta.url), { type: 'module' });
    l.onmessage = ({ data: d }) => { if (l !== this.lavoro) return; if (d.fine) { this.finito = true; l.terminate(); this.lavoro = null; } else if (d.P) { this.P = d.P; } else this.K.push(d); pronto(d); }; l.onerror = e => { console.error('calcolo della nube', e.message); this.errore = true; }; l.postMessage(caso);
  }
  get fino() { return this.K.length ? this.K[this.K.length - 1].t : 0; }
  manda(i, k) {
    const { gl } = this, x = this.tex[i]; if (x.di === k) return; x.di = k; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    for (const [t, int, form, tipo, d] of [[x.k, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, k.a], [x.w, gl.RG8_SNORM, gl.RG, gl.BYTE, k.v]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, int, k.nr, k.nz, 0, form, tipo, d); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); }
  }
  // misura liscia della nube all'istante t
  misura(t) { const K = this.K, o = { cima: 0, lato: 0, testa: 0, tutto: 0 }; if (!K.length) return o; const i = this.cerca(t), a = K[i], b = K[Math.min(i + 1, K.length - 1)], f = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0; for (const k in o) o[k] = a[k] + (b[k] - a[k]) * f; return o; }
  // misura smussata nel tempo: i fotogrammi chiave contano celle intere, e lo zoom del rumore non deve tremare
  liscia(t) { const o = { cima: 0, lato: 0, testa: 0, tutto: 0 }, h = 0.8 + t * 0.09; for (let i = -3; i <= 3; i++) { const m = this.misura(Math.max(0, t + i * h / 3)); for (const k in o) o[k] += m[k] / 7; } return o; }
  cerca(t) { const K = this.K; let a = 0, b = K.length - 1; while (b - a > 1) { const m = (a + b) >> 1; K[m].t > t ? b = m : a = m; } return K.length > 1 && t >= K[K.length - 1].t ? K.length - 2 : a; }
  uniform(t) {
    const K = this.K; if (!K.length) return null; const i = this.cerca(t), a = K[i], b = K[Math.min(i + 1, K.length - 1)], q = Math.min(t, b.t), f = b.t > a.t ? (q - a.t) / (b.t - a.t) : 0;
    // ogni fotogramma tiene la sua tessitura finché serve
    const [A, B] = this.tex; let ia = A.di === a ? 0 : B.di === a ? 1 : A.di === b ? 1 : 0; this.manda(ia, a); this.manda(1 - ia, b); const x = this.tex[ia], y = this.tex[1 - ia];
    return { uK0: x.k, uW0: x.w, uK1: y.k, uW1: y.w, uG0: [a.R, a.H, a.vm, Math.max(0, q - a.t)], uG1: [b.R, b.H, b.vm, Math.max(0, b.t - q)], uMix: f };
  }
}
