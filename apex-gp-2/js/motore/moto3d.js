// Sala Zero, motore 1.4.0. Copia generata: si modifica in motore/ e si rilancia incorpora_motore.mjs
// Moto da corsa con pilota: un solo disegno per moto (ossa rigide), livrea calcolata nello shader, pilota in posa con cinematica inversa.
// Modelli: strumenti/blender/moto.py e pilota.py. Assi locali: x avanti, y alto, z destra; origine a terra a metà interasse.
// Varianti: carica(dir, { nuda: true }) toglie carena e cupolino e mette faro e manubrio alto; crea({ neon: colore }) accende cerchi e profili.
// const O = await Officina.carica('modelli/'); const m = O.crea({ c1, c2, c3, num, scritta, vicina: true }); scena.add(m.g); m.posa({ piega, sporge, ... })
import * as THREE from '../vendor/three.module.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), M4 = THREE.Matrix4;
export function pezziBin(buf) { const n = new DataView(buf).getUint32(0, true), testa = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), da = 4 + n, al4 = x => (x + 3) & ~3, o = {}; for (const h of testa) { let k = da + h.da; const I = new Int16Array(buf.slice(k, k + h.vertici * 6)); k += al4(h.vertici * 6); const N = new Int8Array(buf.slice(k, k + h.vertici * 4)); k += h.vertici * 4; const C = new Uint8Array(buf.slice(k, k + h.vertici * 4)); k += h.vertici * 4; o[h.nome] = { n: h.vertici, p: Float32Array.from(I, v => v / 32767 * h.scala), N, C, i: new Uint16Array(buf.slice(k, k + h.indici * 2)) }; } return o; }

const OSSA = ['corpo', 'sterzo', 'rant', 'rpost', 'busto', 'testa', 'braccioS', 'braccioD', 'avamS', 'avamD', 'cosciaS', 'cosciaD', 'stincoS', 'stincoD', 'piedeS', 'piedeD', 'guantoS', 'guantoD'], OX = Object.fromEntries(OSSA.map((k, i) => [k, i]));
const T = { vernice: 0, nero: 1, lega: 2, oro: 3, motore: 4, titanio: 5, cerchio: 6, gomma: 7, disco: 8, tuta: 9, guanto: 10, stivale: 11, casco: 12, visiera: 13, plexi: 14, comandi: 15, forcella: 16 };
const R1 = .300, R2 = .318, AX = .70;                                    // raggi delle ruote e mezzo interasse
export const RUOTE = { davanti: R1, dietro: R2, passo: AX * 2 };

function gomma(R, largo, giri) { // profilo da pista: spalla tonda, battistrada liscio
  const p = [], N = [], ix = [], L = 14, h = R - .214; for (let i = 0; i <= giri; i++) for (let j = 0; j <= L; j++) { const a = i / giri * 6.28319, f = (j / L * 2 - 1) * 1.92, z = Math.sin(Math.max(-1.571, Math.min(1.571, f))) * largo / 2 * (Math.abs(f) > 1.571 ? 1 - (Math.abs(f) - 1.571) * .5 : 1), r = R - h * (1 - Math.cos(f)) * .74, nr = Math.cos(f), nz = Math.sin(f); p.push(Math.cos(a) * r, Math.sin(a) * r, z); N.push(Math.cos(a) * nr * 127, Math.sin(a) * nr * 127, nz * 127, 0); }
  for (let i = 0; i < giri; i++) for (let j = 0; j < L; j++) { const a = i * (L + 1) + j, b = a + L + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } return { n: p.length / 3, p: new Float32Array(p), N: new Int8Array(N), C: new Uint8Array(p.length / 3 * 4), i: new Uint16Array(ix) };
}
function disco(R, r, z, giri) { const p = [], N = [], ix = []; for (const l of [-1, 1]) for (let i = 0; i <= giri; i++) { const a = i / giri * 6.28319; for (const q of [r, R]) { p.push(Math.cos(a) * q, Math.sin(a) * q, z + l * .0025); N.push(0, 0, l * 127, 0); } } const w = (giri + 1) * 2; for (let i = 0; i < giri; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3, w + a, w + a + 1, w + a + 2, w + a + 1, w + a + 3, w + a + 2); } return { n: p.length / 3, p: new Float32Array(p), N: new Int8Array(N), C: new Uint8Array(p.length / 3 * 4), i: new Uint16Array(ix) }; }

// moto senza carena: faro, strumento e manubrio alto, radiatore, convogliatori
function pezzo(g, tinta, osso, zona = [0, 0, 0]) { g = g.index ? g : g.toNonIndexed(); const n = g.attributes.position.count, N = new Int8Array(n * 4), C = new Uint8Array(n * 4), q = g.attributes.normal; for (let i = 0; i < n; i++) { N[i * 4] = q.getX(i) * 127; N[i * 4 + 1] = q.getY(i) * 127; N[i * 4 + 2] = q.getZ(i) * 127; for (let j = 0; j < 3; j++) C[i * 4 + j] = zona[j] * 255; } const ix = g.index ? g.index.array : Uint16Array.from({ length: n }, (_, i) => i); return { g: { n, p: Float32Array.from(g.attributes.position.array), N, C, i: Uint16Array.from(ix) }, tinta: T[tinta], osso }; }
function nudo() {
  const S = (x, y, z, a, b, c) => new THREE.SphereGeometry(1, 28, 18).scale(a, b, c).translate(x, y, z), B = (x, y, z, a, b, c, r = 0) => new THREE.BoxGeometry(a, b, c).rotateZ(r).translate(x, y, z), tubo = (p, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => V(...q))), 36, r, 10);
  return [pezzo(S(.475, .862, 0, .115, .098, .125), 'vernice', 'sterzo'), pezzo(new THREE.TorusGeometry(.080, .010, 10, 36).rotateY(Math.PI / 2).translate(.578, .862, 0), 'nero', 'sterzo'), pezzo(S(.485, .945, 0, .045, .040, .100), 'nero', 'sterzo'),
    pezzo(tubo([[.215, .985, -.42], [.262, .985, -.33], [.318, .935, -.13], [.330, .915, 0], [.318, .935, .13], [.262, .985, .33], [.215, .985, .42]], .0125), 'nero', 'sterzo'), ...[-1, 1].flatMap(l => [pezzo(tubo([[.268, .985, l * .285], [.245, .985, l * .345], [.215, .985, l * .420]], .0185), 'nero', 'sterzo'), pezzo(tubo([[.300, .985, l * .27], [.322, .980, l * .34], [.300, .975, l * .42]], .006), 'lega', 'sterzo'), pezzo(tubo([[.285, .985, l * .27], [.27, 1.05, l * .33], [.25, 1.075, l * .38]], .006), 'nero', 'sterzo'), pezzo(S(.245, 1.088, l * .405, .014, .036, .062), 'nero', 'sterzo'), pezzo(B(.27, .615, l * .150, .24, .17, .018, -.35), 'vernice', 'corpo')]),
    pezzo(B(.345, .565, 0, .035, .26, .27, .22), 'nero', 'corpo'), pezzo(B(.12, .245, 0, .42, .07, .20, .05), 'vernice', 'corpo')];
}
// unisce i pezzi in una geometria: posizione, normale, zona (rgb + tinta), osso
function unisci(L) {
  let n = 0, m = 0; for (const q of L) { n += q.g.n; m += q.g.i.length; } const p = new Float32Array(n * 3), N = new Int8Array(n * 4), Z = new Uint8Array(n * 4), S = new Uint8Array(n * 4), W = new Uint8Array(n * 4), I = new Uint32Array(m); let a = 0, b = 0;
  for (const { g, tinta, osso, sp = false, dx = 0, dy = 0 } of L) { const s = sp ? -1 : 1; for (let i = 0; i < g.n; i++) { const k = (a + i) * 3, q = (a + i) * 4; p[k] = g.p[i * 3] + dx; p[k + 1] = g.p[i * 3 + 1] + dy; p[k + 2] = g.p[i * 3 + 2] * s; N[q] = g.N[i * 4]; N[q + 1] = g.N[i * 4 + 1]; N[q + 2] = g.N[i * 4 + 2] * s; Z[q] = g.C[i * 4]; Z[q + 1] = g.C[i * 4 + 1]; Z[q + 2] = g.C[i * 4 + 2]; Z[q + 3] = tinta * 10; S[q] = OX[osso]; W[q] = 255; }
    for (let i = 0; i < g.i.length; i += 3) { I[b + i] = a + g.i[i]; I[b + i + 1] = a + g.i[i + (sp ? 2 : 1)]; I[b + i + 2] = a + g.i[i + (sp ? 1 : 2)]; } a += g.n; b += g.i.length; }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); G.setAttribute('zona', new THREE.BufferAttribute(Z, 4, true)); G.setAttribute('skinIndex', new THREE.BufferAttribute(S, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); G.setIndex(new THREE.BufferAttribute(I, 1)); G.boundingSphere = new THREE.Sphere(V(0, .7, 0), 1.5); return G;
}
const DISEGNO = `
float gRu,gMe; vec3 gEm; float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);} float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float bo(float d){ float w=max(fwidth(d),1e-5); return clamp(.5-d/w,0.,1.); }
float segno(vec2 q){ return (q.x<0.||q.x>1.||q.y<0.||q.y>1.)?0.:1.; }
vec3 livrea(vec3 p,vec3 n,vec3 Z){ // carena: tre colori con una frusta che sale verso il codone, numero e scritta
  float onda=p.y-(.60+.26*p.x+.20*sin(p.x*3.1+.7)*step(-.3,p.x)-.55*max(0.,-p.x-.15)); vec3 c=mix(c1,c2,bo(onda+.10)); c=mix(c,c3,bo(abs(onda+.075)-.012));
  if(p.x<-.28){ c=mix(c1,c2,bo(p.y-(.845-.20*(p.x+.55)))); c=mix(c,c3,bo(abs(p.y-(.855-.20*(p.x+.55)))-.007)); vec2 q=vec2((p.x+.80)*3.7*(p.z>0.?1.:-1.)+(p.z>0.?0.:1.),(p.y-.850)*7.4); if(abs(n.z)>.3){ float a=texture2D(tN,vec2(q.x,.5+q.y*.5)).r*segno(q); c=mix(c,contr,a); } }
  else if(p.x>.58&&p.y<1.06&&n.x>.25){ vec2 q=vec2(.5-p.z*3.8,(p.y-.845)*6.3); vec2 e=(q-vec2(.5,.5))*vec2(1.,1.); float ta=bo(length(e*vec2(1.05,1.))-.52); c=mix(c,c3,ta*step(.80,p.y)); float a=texture2D(tN,vec2(q.x,.5+q.y*.5)).r*segno(q); c=mix(c,contr3,a*ta); }
  else if(abs(n.z)>.35&&p.y<.80){ vec2 q=vec2((p.x+.105)*2.5,(p.y-.462-.06*p.x)*11.5); if(p.z<0.) q.x=1.-q.x; float a=texture2D(tN,vec2(q.x,q.y*.5)).r*segno(q); c=mix(c,c3,a); }
  return c; }
vec3 tinge(vec3 p,vec3 n,vec4 Z){ int t=int(Z.a*25.5+.5); vec3 c=vec3(.02); gRu=.5; gMe=0.; gEm=vec3(0.);
  if(t==0){ c=livrea(p,n,Z.rgb); gRu=.16+.10*n1(p.xy*9.); gMe=.02; float in_=Z.r; if(oss<.5&&p.x>-.2&&(p.y<.86||p.x>.36)&&(n.z*p.z<-.004||(n.x<-.25&&p.x>.36&&p.y>.72))) in_=1.; c=mix(c,vec3(.016),in_); gRu=mix(gRu,.6,in_); }
  else if(t==1){ float w=step(.5,fract((p.x+p.y)*90.))*step(.5,fract((p.x-p.y)*90.)); c=vec3(.014+.010*w); gRu=.34; gMe=.2; c=mix(c,c3*.6,Z.g*.0); }
  else if(t==2){ c=vec3(.50,.51,.53)*(.86+.2*n1(p.xy*40.)); gRu=.42; gMe=.85; }
  else if(t==3){ c=vec3(.72,.44,.10); gRu=.24; gMe=.9; }
  else if(t==16){ c=mix(vec3(.72,.44,.10),vec3(.05,.052,.055),Z.g); c=mix(c,vec3(.33,.33,.34),Z.b); gRu=.26; gMe=.8; }
  else if(t==4){ c=vec3(.085,.085,.09)*(.7+.6*n1(p.xy*30.)); gRu=.55; gMe=.6; }
  else if(t==5){ float k=smoothstep(.25,-.55,p.x); c=mix(vec3(.34,.27,.36),vec3(.52,.50,.47),k); c=mix(c,vec3(.40,.28,.14),.5*smoothstep(.12,.0,abs(p.x+.02))); gRu=.30; gMe=.95; if(p.x<-.70) c*=.35; }
  else if(t==6){ c=mix(vec3(.022),c3,cer); float r=length(p.xy); c=mix(c,vec3(.18),smoothstep(.055,.045,r)); gRu=.30; gMe=.45; gEm=neon*smoothstep(.192,.202,r)*2.4; }
  else if(t==7){ float r=length(p.xy),b=abs(p.z); c=vec3(.017)*(.9+.35*n1(vec2(atan(p.y,p.x)*30.,p.z*160.))); float consumo=smoothstep(.02,.05,b)*smoothstep(.245,.262,r); c=mix(c,vec3(.034,.033,.035),consumo*.6); gRu=mix(.62,.86,consumo); float an=atan(p.y,p.x); if(r<.268&&r>.250){ c=mix(c,c3*.75,step(.62,abs(sin(an*1.5)))*step(.5,fract(an*9.))*.75);} }
  else if(t==8){ float an=atan(p.y,p.x),r=length(p.xy); float fo=step(.80,sin(an*36.+r*180.)); c=mix(vec3(.40,.39,.38),vec3(.03),fo*.8); gRu=.34; gMe=.9; }
  else if(t==9){ float pe=n1(p.xy*190.+p.z*90.); c=c1; if(oss<4.5){ float la=abs(p.z); c=mix(c1,c2,bo(.118-la)); c=mix(c,c3,bo(abs(la-.112)-.006)); if(p.x<-.02&&p.y>.27&&p.y<.40&&la<.12){ vec2 q=vec2(.5+p.z*4.2,(p.y-.28)*9.); float a=texture2D(tN,vec2(q.x,q.y*.5)).r*segno(q); c=mix(c,contr,a); } }
    else c=mix(c1,c2,bo(p.x+.012-.02*sin(p.y*9.))); c=mix(c,c3*.9,Z.g); if(oss<4.5) gEm=neon*bo(abs(abs(p.z)-.112)-.006)*.9; c=mix(c,vec3(.016),max(Z.r,Z.b*.8)); c*=.80+.30*pe; gRu=.44+.18*pe; }
  else if(t==10){ float pe=n1(p.xz*420.); c=mix(vec3(.022),c1*.8,bo(.135+p.x)*.9); c=mix(c,vec3(.030),Z.r); c=mix(c,mix(vec3(.05),c3,.35),Z.g*.8); c=mix(c,vec3(.008),Z.b); c*=.8+.4*pe; gRu=mix(.72,.30,Z.g); }
  else if(t==11){ c=mix(c3*.85,vec3(.018),max(Z.r,bo(p.y-.0))); c=mix(c,c1,Z.g); gRu=.38; }
  else if(t==12){ float s=p.y+.35*p.x; c=mix(c3,c1,bo(s-.045-.03*sin(p.x*22.))); c=mix(c,c2,bo(abs(p.z)-.030-.10*max(0.,-p.x))); c=mix(c,c2,bo(s+.055)); c=mix(c,vec3(.012),Z.r); c=mix(c,vec3(.05),Z.b*.8); gRu=mix(.12,.5,Z.r); }
  else if(t==13){ c=mix(vec3(.012,.013,.018),vec3(.10,.03,.16),smoothstep(-.05,.07,p.y)); c=mix(c,c2*.8,bo(.052-p.y)); gRu=.05; gMe=.6; }
  else if(t==14){ c=vec3(.020,.022,.026); gRu=.06; }
  else { c=mix(vec3(.020),vec3(.55,.55,.56),Z.g); c=mix(c,vec3(.52,.10,.08),Z.b*.8); gRu=mix(.8,.3,Z.g); gMe=Z.g*.8; }
  return c; }`;
const colore = c => c.isColor ? c : new THREE.Color(c);
export class Officina {
  static async carica(dir, { nuda = false } = {}) { const o = new Officina(); o.nuda = nuda; const f = async n => { const r = await fetch(dir + n); if (!r.ok) throw new Error('Manca ' + dir + n); return pezziBin(await r.arrayBuffer()); }; const [a, b, c, d] = await Promise.all(['moto.bin', 'pilota.bin', 'moto_l.bin', 'pilota_l.bin'].map(f)); o.G = { vicina: o.monta(a, b, true), piena: o.monta(a, b, false), lontana: o.monta(c, d, false) }; o.bolla = o.vetro(a.bolla); return o; }
  vetro(q) { const g = new THREE.BufferGeometry(), N = new Float32Array(q.n * 3); for (let i = 0; i < q.n; i++) for (let j = 0; j < 3; j++) N[i * 3 + j] = q.N[i * 4 + j] / 127; g.setAttribute('position', new THREE.BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(q.i, 1)); return g; }
  monta(m, p, trasparente) { // elenco dei pezzi con tinta e osso
    const c = (n, tinta, osso = 'corpo', x = {}) => ({ g: m[n], tinta: T[tinta], osso, ...x }), gi = trasparente ? 72 : 40;
    const L = [c('carena', 'vernice'), c('serbatoio', 'vernice'), c('codone', 'vernice'), c('parafango', 'vernice', 'sterzo'), c('alette', 'nero'), c('sella', 'nero'), c('telaio', 'lega'), c('forcellone', 'lega'), c('motore', 'motore'), c('scarico', 'titanio'), c('forcella', 'forcella', 'sterzo'), c('pinze', 'oro', 'sterzo'), c('comandi', 'comandi', 'sterzo'), c('cruscotto', 'nero'), c('pedane', 'lega'), c('cerchio', 'cerchio', 'rant'), c('cerchio', 'cerchio', 'rpost'), { g: gomma(R1, .124, gi), tinta: T.gomma, osso: 'rant' }, { g: gomma(R2, .196, gi), tinta: T.gomma, osso: 'rpost' }, { g: disco(.158, .108, .066, gi), tinta: T.disco, osso: 'rant' }, { g: disco(.158, .108, -.066, gi), tinta: T.disco, osso: 'rant' }, { g: disco(.108, .066, .055, gi), tinta: T.disco, osso: 'rpost' }];
    if (this.nuda) { const via = ['carena', 'alette', 'comandi'].map(k => m[k]); for (let k = L.length; k--;) if (via.includes(L[k].g)) L.splice(k, 1); L.push(...nudo()); }
    else if (!trasparente) L.push(c('bolla', 'plexi')); const q = (n, tinta, osso, sp) => L.push({ g: p[n], tinta: T[tinta], osso, sp }); q('busto', 'tuta', 'busto'); q('casco', 'casco', 'testa'); q('visiera', 'visiera', 'testa');
    for (const l of 'SD') { const d = l === 'D'; q('braccio', 'tuta', 'braccio' + l, d); q('avambraccio', 'tuta', 'avam' + l, d); q('coscia', 'tuta', 'coscia' + l, d); q('stinco', 'tuta', 'stinco' + l, d); q('stivale', 'stivale', 'piede' + l, !d); q('guanto', 'guanto', 'guanto' + l, !d); } return unisci(L);
  }
  materiale(u, fantasma) {
    if (fantasma) return new THREE.MeshBasicMaterial({ color: '#8fe9ff', transparent: true, opacity: .28, depthWrite: false });
    const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 zona; varying vec3 vO,vNo; varying vec4 vZ; varying float vOs;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vNo=normal; vZ=zona; vOs=skinIndex.x;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vNo; varying vec4 vZ; varying float vOs; uniform vec3 c1,c2,c3,contr,contr3; uniform float cer; uniform vec3 neon; uniform sampler2D tN; float oss;' + DISEGNO).replace('#include <map_fragment>', 'oss=vOs; diffuseColor.rgb=tinge(vO,normalize(vNo),vZ);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRu;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMe;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEm;'); }; m.customProgramCacheKey = () => 'moto3d'; return m;
  }
  numero(num, scritta) { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 118px Arial,sans-serif'; if (num !== '') x.fillText(String(num), 124, 70, 230); x.font = 'italic 900 74px Arial,sans-serif'; x.fillText(scritta, 128, 194, 244); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
  // quale: 'vicina' (cupolino trasparente, per chi guida), 'piena' o 'lontana'
  crea({ c1, c2, c3, num = '', scritta = '', quale = 'lontana', fantasma = false, cerchi = 0, neon = 0 }) { return new Moto3D(this, [c1, c2, c3].map(colore), num, scritta, quale, fantasma, cerchi, neon); }
}
const lumi = c => c.r * .3 + c.g * .59 + c.b * .11, X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), _a = V(0, 0, 0), _b = V(0, 0, 0), _c = V(0, 0, 0);
const asta = (a, b, polo) => { const y = b.clone().sub(a).normalize(), x = polo.clone().addScaledVector(y, -polo.dot(y)).normalize(), z = x.clone().cross(y); return new M4().makeBasis(x, y, z).setPosition(a); };
function piegato(a, b, l1, l2, polo) { const d = b.clone().sub(a), L = Math.min(d.length(), (l1 + l2) * .998), u = d.normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), v = polo.clone().addScaledVector(u, -polo.dot(u)).normalize(); return [a.clone().addScaledVector(u, x).addScaledVector(v, h), v]; }
const mix = (a, b, t) => a + (b - a) * t;
class Moto3D {
  constructor(O, [c1, c2, c3], num, scritta, quale, fantasma, cerchi, neon) {
    this.O = O; this.nuda = O.nuda; this.quale = quale; const nero = new THREE.Color(.012, .012, .014), bianco = new THREE.Color(.82, .82, .80), con = c => lumi(c) > .22 ? nero : bianco; this.u = { c1: { value: c1 }, c2: { value: c2 }, c3: { value: c3 }, contr: { value: con(c1) }, contr3: { value: con(c3) }, cer: { value: cerchi }, neon: { value: neon ? colore(neon) : new THREE.Color(0, 0, 0) }, tN: { value: fantasma ? null : O.numero(num, scritta) } };
    this.g = new THREE.Group(); this.piega = new THREE.Group(); this.g.add(this.piega); this.ossa = OSSA.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; });
    const m = this.m = new THREE.SkinnedMesh(O.G[quale], this.mat = O.materiale(this.u, fantasma)); for (const b of this.ossa) m.add(b); m.bind(new THREE.Skeleton(this.ossa, this.ossa.map(() => new M4())), new M4()); m.boundingSphere = new THREE.Sphere(V(0, .7, 0), 1.6); m.castShadow = m.receiveShadow = !fantasma; this.piega.add(m);
    this.fisso = new THREE.Group(); this.fisso.matrixAutoUpdate = false; this.piega.add(this.fisso); if (quale === 'vicina' && !O.nuda) { const b = this.bolla = new THREE.Mesh(O.bolla, this.matBolla = new THREE.MeshStandardMaterial({ color: '#9fb0bb', transparent: true, opacity: .13, roughness: .04, metalness: .1, side: THREE.DoubleSide, depthWrite: false })); b.renderOrder = 5; this.fisso.add(b); }
    this.occhio = V(0, 0, 0); this.posa({});
  }
  // piega: radianti, + a sinistra. sporge: -1..1, + a sinistra. carena: 0 busto alto (frenata), 1 nascosto dietro il cupolino. sterzo: + a sinistra.
  // becco: assetto (+ muso su). impenna: ruota davanti in aria (+) o ruota dietro in aria (-). giri: rotazione ruote. sguardo: imbardata della testa, + a sinistra. prima: vista dal pilota
  posa({ piega = 0, sporge = 0, carena = .7, sterzo = 0, becco = 0, impenna = 0, giri = 0, giri2 = giri, sguardo = 0, molla = 0, prima = false, volo = null }) {
    const O = this.ossa, I = this._W ||= new M4(), B = this._B ||= new M4(), S = this._S ||= new M4(), q = new M4(), h = sporge, ah = Math.abs(h), met = (k, m, c = B) => O[OX[k]].matrix.copy(c).multiply(m); this.piega.rotation.x = -piega; this.piega.position.y = .085 * (1 - Math.cos(piega));
    const px = impenna >= 0 ? -AX : AX; I.makeTranslation(px, 0, 0).multiply(q.makeRotationZ(impenna)).multiply(q.makeTranslation(-px, 0, 0)); B.copy(I).multiply(q.makeTranslation(0, molla, 0)).multiply(q.makeRotationZ(becco)); O[0].matrix.copy(B); const Bp = volo ? volo.clone().multiply(B) : B, via = m => prima ? m.scale(_c.set(1e-4, 1e-4, 1e-4)) : m;
    const ax = _a.set(-.405, .914, 0).normalize(), pe = V(.375, .86, 0); S.makeTranslation(pe.x, pe.y, pe.z).multiply(q.makeRotationAxis(ax, sterzo)).multiply(q.makeTranslation(-pe.x, -pe.y, -pe.z)); met('sterzo', S);
    const ra = V(AX, R1, 0).applyMatrix4(S); O[OX.rant].matrix.copy(I).multiply(q.makeTranslation(ra.x, ra.y, ra.z)).multiply(q.makeRotationAxis(ax, sterzo)).multiply(q.makeRotationZ(-giri)); O[OX.rpost].matrix.copy(I).multiply(q.makeTranslation(-AX, R2, 0)).multiply(q.makeRotationZ(-giri2));
    // pilota nello spazio della moto
    const an = mix(.86, .30, carena) + .06 * ah, bac = V(mix(-.33, -.43, carena) + .05 * ah, .935 - .035 * ah, -h * .19), dir = V(Math.cos(an), Math.sin(an), -h * .40).normalize(), pet = V(Math.sin(an), -Math.cos(an), 0); const Bu = asta(bac, bac.clone().add(dir), pet.clone().addScaledVector(Z, h * .10)); met('busto', via(q.copy(Bu)), Bp);
    const collo = V(.01, .515, 0).applyMatrix4(Bu), te = collo.clone().add(V(mix(.085, .135, carena), mix(.150, .095, carena), -h * .035)); this.occhio.copy(te).add(V(.03, .03, 0)).applyMatrix4(B); q.makeRotationFromEuler(new THREE.Euler(piega * .42, sguardo + h * .22, -.10 + .10 * carena, 'YXZ')).setPosition(te); met('testa', via(q), Bp);
    for (const l of [-1, 1]) { const n = l > 0 ? 'D' : 'S', dentro = Math.max(0, -l * h), fuori = Math.max(0, l * h), man = (this.nuda ? V(.262, .985, l * .330) : V(.335, .885, l * .285)).applyMatrix4(S), Gu = new M4().makeRotationY(sterzo - l * .10).multiply(new M4().makeRotationZ(.10 - .30 * (1 - carena) - .12 * dentro)).setPosition(man); met('guanto' + n, Gu, Bp);
      const sp = V(-.005, .440, l * .172).applyMatrix4(Bu), po = V(-.115, .006, 0).applyMatrix4(Gu), [go, v] = piegato(sp, po, .285, .262, V(-.45, -.55 - .4 * dentro, l * (.95 - .35 * fuori))); met('braccio' + n, via(asta(sp, go, v.clone().negate())), Bp); met('avam' + n, asta(go, po, v.clone().negate()), Bp);
      const pi = V(-.235, .505, l * .205), an2 = bac.clone().add(V(.01, -.03, l * .095)), [gi, w] = piegato(an2, pi, .44, .425, V(1, .15 - .25 * dentro, l * (.10 + 1.25 * dentro - .15 * fuori))); met('coscia' + n, asta(an2, gi, w), Bp); met('stinco' + n, asta(gi, pi, w.clone()), Bp); met('piede' + n, q.makeRotationY(l * -(.12 + .55 * dentro)).multiply(new M4().makeRotationZ(-.30)).setPosition(pi), Bp); }
    this.fisso.matrix.copy(B); this.fisso.matrixWorldNeedsUpdate = true; return this;
  }
  dettaglio(quale) { if (this.quale === quale) return; this.quale = quale; this.m.geometry = this.O.G[quale]; }
  // cruscotto disegnato dal gioco su una tela
  schermo(tex, rapporto = 2) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.176, .176 / rapporto), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); p.rotation.set(0, -Math.PI / 2, 0, 'YXZ'); p.rotation.x = -.42; p.position.set(.402, .972, 0); this.fisso.add(p); const c = new THREE.Mesh(new THREE.BoxGeometry(.188, .176 / rapporto + .012, .012), new THREE.MeshStandardMaterial({ color: '#0c0d0f', roughness: .5 })); c.position.z = -.0075; p.add(c); this.tft = p; }
  butta() { this.tft?.traverse(o => { o.geometry.dispose(); o.material.dispose(); }); this.mat.dispose(); this.matBolla?.dispose(); this.u.tN.value?.dispose(); this.m.skeleton.dispose(); this.g.removeFromParent(); }
}
