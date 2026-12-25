// Materiali fotografici: colore con occlusione (_c) e normale più ruvidità (_n: x, y, ruvidità). Le immagini vengono da
// strumenti/prepara_texture.py; crediti e licenze in texture/CREDITI.md. Lo shader rompe la ripetizione e aggiunge sporco e muschio.
import * as THREE from './vendor/three.module.js';
const RUMORE = `
float fh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);} float fn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fh(i),fh(i+vec2(1,0)),f.x),mix(fh(i+vec2(0,1)),fh(i+vec2(1,1)),f.x),f.y);} float ff(vec2 p){return .55*fn(p)+.3*fn(p*2.7+7.)+.15*fn(p*6.1+3.);}
vec4 sparso(sampler2D t,vec2 q,vec2 dx,vec2 dy,float k){ float i=floor(k),f=smoothstep(.35,.65,fract(k)); return mix(textureGrad(t,q+sin(vec2(3.,7.)*i),dx,dy),textureGrad(t,q+sin(vec2(3.,7.)*(i+1.)),dx,dy),f); }`;
export class Foto {
  constructor(liv, R) { this.liv = liv; this.dir = liv ? 'texture/' : 'texture/m/'; this.an = Math.min(liv > 1 ? 16 : liv ? 8 : 4, R.capabilities.getMaxAnisotropy()); this.T = {}; this.G = {}; this.R = R; }
  async carica(nomi, avanza = () => {}) {
    let n = 0; const L = new THREE.TextureLoader(); await Promise.all(nomi.map(async k => { const t = this.T[k] = await L.loadAsync(this.dir + k + '.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.an; t.colorSpace = k.endsWith('_c') || k === 'persone' || k === 'ciclista' ? THREE.SRGBColorSpace : THREE.NoColorSpace; avanza(++n / nomi.length); })); return this;
  }
  async modelli(nomi) { for (const k of nomi) { const r = await fetch('modelli/' + k); if (!r.ok) throw new Error('Manca modelli/' + k); this.G[k] = k.endsWith('.json') ? await r.json() : await r.arrayBuffer(); } }
  coppia(n) { return [this.T[n + '_c'], this.T[n + '_n']]; }
  // metri: lato della foto nel mondo. sparso: niente ripetizione visibile. lati: secondo materiale ai fianchi della pista. umido: macchie alla base dei muri
  materiale(nome, { metri = 2, rilievo = 1, sparso = false, macchie = .5, muschio = 0, lati = null, centro = .72, umido = false, luce = 1, satura = 1, ruvido = 1, ...altro } = {}) {
    const [c, n] = this.coppia(nome), dup = t => { const q = t.clone(); q.repeat.set(1 / metri, 1 / metri); return q; }, m = new THREE.MeshStandardMaterial({ map: dup(c), normalMap: dup(n), roughness: ruvido, vertexColors: true, ...altro }); m.normalScale.setScalar(rilievo);
    const l = lati && this.coppia(lati.nome), u = umido && this.coppia('umido');
    m.onBeforeCompile = s => {
      if (l) { s.uniforms.tL = { value: l[0] }; s.uniforms.tLn = { value: l[1] }; } if (u) s.uniforms.tU = { value: u[0] };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 pm=vec4(transformed,1.);\n#ifdef USE_INSTANCING\npm=instanceMatrix*pm;\n#endif\nvM=(modelMatrix*pm).xyz; }');
      const mt = metri.toFixed(3); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM; vec3 gNR;' + (l ? ' uniform sampler2D tL,tLn;' : '') + (u ? ' uniform sampler2D tU;' : '') + RUMORE)
        .replace('#include <map_fragment>', `vec2 q=vMapUv,dx=dFdx(q),dy=dFdy(q); vec2 w2=vec2(vM.x+vM.z*.31,vM.z-vM.x*.31); ${sparso ? `float kk=ff(w2*${(.55 / metri).toFixed(3)}+vM.y*.21)*7.; vec3 fc=sparso(map,q,dx,dy,kk).rgb; gNR=sparso(normalMap,q,dx,dy,kk).rgb;` : 'vec3 fc=texture2D(map,q).rgb; gNR=texture2D(normalMap,q).rgb;'}
${l ? `float nn=abs(q.x*${mt})+(fn(vec2(q.y*${mt}*3.,1.))-.5)*.014; float la=smoothstep(${centro.toFixed(2)},${(centro + .03).toFixed(2)},nn), cor=smoothstep(${(centro - .02).toFixed(2)},${centro.toFixed(2)},nn)*(1.-smoothstep(${(centro + .10).toFixed(2)},${(centro + .13).toFixed(2)},nn)); vec2 ql=q*${(metri / lati.metri).toFixed(4)}; vec3 lc=texture2D(tL,ql).rgb, ln=texture2D(tLn,ql).rgb; fc=mix(fc,lc*${(lati.luce || 1).toFixed(2)},la); gNR=mix(gNR,ln,la); fc=mix(fc,mix(vec3(.21,.2,.18),lc,.35)*(.55+.8*fn(vec2(q.y*${mt}*1.4,q.x*${mt}*5.)))*mix(1.,.3,smoothstep(.485,.495,abs(fract(q.y*${mt}/.95)-.5))),cor*.92); gNR.xy=mix(gNR.xy,vec2(.5),cor*.7);` : ''}
fc=mix(vec3(dot(fc,vec3(.3,.6,.1))),fc,${satura.toFixed(2)})*${luce.toFixed(3)}; float ma=ff(w2*.16+vM.y*.3),mb=ff(w2*.9+vM.y*.8+5.); fc*=1.+${macchie.toFixed(2)}*((ma-.5)*1.1+(mb-.5)*.55);
${muschio ? `float mu=smoothstep(.52,.74,ma*.6+mb*.4+(.18-dot(fc,vec3(.33)))*.8)*${muschio.toFixed(2)}; fc=mix(fc,vec3(.075,.095,.032)*(.6+1.2*fn(w2*24.)),mu); gNR.b=mix(gNR.b,.95,mu);` : ''}
${u ? `float hb=q.y*${mt}; vec3 uc=texture2D(tU,q*${(metri / 2.6).toFixed(3)}).rgb; float um=smoothstep(.35,.75,(1.-smoothstep(.1,1.7,hb))*.75+mb*.55+ma*.2-.18); fc=mix(fc,uc*mix(vec3(1.),fc*2.,.35),um*.9); gNR.xy=mix(gNR.xy,vec2(.5),um*.3); fc*=.62+.38*smoothstep(0.,.35,hb);` : ''}
diffuseColor.rgb*=fc;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness*gNR.b,.06,1.);').replace('#include <normal_fragment_maps>', 'vec3 nt=vec3(gNR.xy*2.-1.,0.); nt.xy*=normalScale; nt.z=sqrt(max(.04,1.-dot(nt.xy,nt.xy))); normal=normalize(tbn*nt);');
    }; m.customProgramCacheKey = () => JSON.stringify([metri, sparso, macchie, muschio, lati, centro, umido, luce, satura]); return m;
  }
}
export { RUMORE };
// Dati compatti: da base64 a vettori tipizzati
export const b64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export function pezziGuanto(buf) { const n = new DataView(buf).getUint32(0, true), testa = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), da = 4 + n, al4 = x => (x + 3) & ~3, o = {}; for (const h of testa) { let k = da + h.da; const g = new THREE.BufferGeometry(), I = new Int16Array(buf.slice(k, k + h.vertici * 6)), p = Float32Array.from(I, v => v / 32767 * h.scala); k += al4(h.vertici * 6); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const N = new Int8Array(buf.slice(k, k + h.vertici * 4)), nn = new Float32Array(h.vertici * 3); for (let i = 0; i < h.vertici; i++) for (let j = 0; j < 3; j++) nn[i * 3 + j] = N[i * 4 + j] / 127; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); k += h.vertici * 4; const C = new Uint8Array(buf.slice(k, k + h.vertici * 4)), cc = new Float32Array(h.vertici * 3); for (let i = 0; i < h.vertici; i++) for (let j = 0; j < 3; j++) cc[i * 3 + j] = C[i * 4 + j] / 255; g.setAttribute('zona', new THREE.BufferAttribute(cc, 3)); k += h.vertici * 4; g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(k, k + h.indici * 2)), 1)); o[h.nome] = g; } return o; }
