// Città: ogni edificio è una scatola orientata, presa dalle sagome e dalle altezze vere di OpenStreetMap.
// L'onda d'urto la raggiunge al tempo giusto e la abbatte se la pressione supera la sua resistenza.
import { programma } from './motore/gl.js';
import { COMUNE, POLVERONE, MATERIALE } from './shader.js';

const V = COMUNE + `
layout(location=0) in vec4 aA;layout(location=1) in vec4 aB;layout(location=2) in vec2 aC; // x, z, largo, fondo | angolo, base, cima, punta | suolo, altezza dell'edificio
uniform mat4 uVP;uniform vec4 uUrto;uniform vec4 uUrto2; // fronte, raggio case, raggio torri, raggio vetri | cratere, tempo, secondi in cui crolla tutto
out vec3 vP,vN;out vec3 vL;flat out vec4 vI;flat out vec2 vH;out float vB;
const vec3 S[5]=vec3[5](vec3(1.,0.,0.),vec3(-1.,0.,0.),vec3(0.,0.,1.),vec3(0.,0.,-1.),vec3(0.,1.,0.));
void main(){int f=gl_VertexID/6,k=gl_VertexID%6;vec2 c=vec2(k==1||k==2||k==4?1.:0.,k==2||k==4||k==5?1.:0.);vec3 n=S[f],p;
 if(f<2)p=vec3(n.x*.5,c.y,(c.x-.5)*-n.x);else if(f<4)p=vec3((c.x-.5)*n.z,c.y,n.z*.5);else p=vec3(c.x-.5,1.,.5-c.y);
 float h1=hash(floor(aA.xy*.5)),h2=hash(aA.yx*.37+3.),r=length(aA.xy);vec2 e=aA.xy/max(r,1.);gl_Position=vec4(2.,2.,2.,1.);if(r<uUrto2.x*1.04)return;
 float dt=(uUrto.x-r)/420.,lim=mix(uUrto.y,uUrto.z,smoothstep(22.,85.,aC.y))*(.82+.36*h1),giu=0.,H=aC.y;
 float cade=step(r,lim)*step(0.,dt),dur=1.6+sqrt(H)*.42*(1.+h2*.5);if(cade>.5)giu=clamp((dt-h2*1.2)/dur,0.,1.);giu=giu*giu*(1.6-.6*giu);
 float resto=mix(.05,.16,h2)+smoothstep(uUrto.z,uUrto.y,r)*.12,sc=mix(1.,resto,giu),y=mix(aB.y,aB.z,p.y)*sc;
 float sp=mix(1.,aB.w,p.y)*(1.+giu*.35*(1.-p.y*.3));vec2 q=p.xz*aA.zw*sp;float s=sin(aB.x),co=cos(aB.x);q=vec2(q.x*co-q.y*s,q.x*s+q.y*co);vec2 nn=vec2(n.x*co-n.z*s,n.x*s+n.z*co);
 // si inclina nella direzione del vento dello scoppio mentre cede
 float onda=dt>0.?sin(min(dt,6.)*4.)*exp(-dt*.6)*.012*(1.-cade):0.;q+=e*(giu*(1.-giu)*(.3+1.1*h2)+giu*.22+onda)*mix(aB.y,aB.z,p.y)*(.6+.8*h1);
 if(giu>.6){float j=hash(aA.xy+p.xz*3.7+p.y);y*=.55+.9*j;q+=(vec2(j,fract(j*7.3))-.5)*5.;}
 vec2 Q=aA.xy+q;vP=vec3(Q.x,aC.x+y-dot(Q,Q)/(2.*RT),Q.y);vN=vec3(nn.x,n.y,nn.y);if(aB.w<.9&&f<4)vN=normalize(vN+vec3(0.,(1.-aB.w)*.5*min(aA.z,aA.w)/max(aB.z-aB.y,1.),0.));
 vL=vec3((f<2?p.z*aA.w:p.x*aA.z),y,p.z*aA.w);vI=vec4(h1,h2,H,giu);vH=vec2(f==4?1.:0.,step(r,uUrto.w)*smoothstep(0.,.4,dt));vB=y;gl_Position=uVP*vec4(vP,1.);}`;
const F = COMUNE + POLVERONE + MATERIALE + `in vec3 vP,vN,vL;flat in vec4 vI;flat in vec2 vH;in float vB;layout(location=0) out vec4 o;uniform sampler2D uOmbra;uniform vec3 uOmbraC;uniform float uAccese;
void main(){vec3 V=uCam-vP;float D=length(V);V/=D;vec3 N=normalize(vN);float a=vI.x,b=vI.y,H=vI.z,g=vI.w,rot=vH.y,spe=0.;vec3 Nv=N;
 float vetro=smoothstep(70.,130.,H)*step(.42,b)+step(.93,b)*step(25.,H);vetro=min(vetro,1.);
 float tono=fract(a*13.7+b*5.1);vec3 muro=a<.2?vec3(.205,.125,.095):a<.42?vec3(.31,.265,.205):a<.66?vec3(.40,.37,.315):a<.84?vec3(.25,.245,.235):vec3(.14,.125,.11);muro=mix(muro,vec3(dot(muro,vec3(.3,.5,.2))),tono*.5);muro*=.66+.62*b;if(fract(a*7.9+b*3.3)<.16)muro=mix(vec3(.045,.043,.042),vec3(.11,.06,.04),b);{float sp=textureLod(uRum,vec3(vL.x*.018+a*7.,vL.y*.009,b*3.),0.).b;muro*=.82+.36*sp;}vec3 c;
 if(vH.x>.5){float n=textureLod(uRum,vec3(vP.xz*.021,.3),0.).r;c=mix(vec3(.13,.125,.12),vec3(.42,.41,.39),step(.55,a)*b)*(.6+.5*n);vec2 t=vL.xz/mix(5.,9.,b),ti=floor(t),tf=abs(fract(t)-.5),tw=fwidth(t);float th=hash(ti+a*31.),tk=clamp(1.4-max(tw.x,tw.y)*2.,0.,1.);c*=mix(1.,mix(.55,1.35,th)*(1.-.5*smoothstep(.40,.47,max(tf.x,tf.y))*step(.6,th)),tk);vetro=0.;}
 else{vec2 m=vec2(mix(2.6,3.6,b),mix(3.3,3.9,a)),q=vL.xy/m,w=fwidth(q)+1e-4,f=abs(fract(q)-.5);vec2 l=mix(vec2(.27,.31),vec2(.46,.42),vetro),k=clamp((l-f)/w+.5,0.,1.);k=mix(k,l*2.,clamp(w*1.6-.5,0.,1.));float fin=k.x*k.y*step(.6,q.y);
  // disegno grande della facciata: pilastri, fasce di piano o griglia. Si legge anche da lontano, quando le finestre non si distinguono più
  {float st=fract(a*31.7+b*17.3);vec2 g=vL.xy/vec2(mix(5.5,10.,b),mix(8.,15.,a)),gw=fwidth(g)+1e-4,gf=clamp((vec2(.31,.33)-abs(fract(g)-.5))/gw+.5,0.,1.);gf=mix(gf,vec2(.63),clamp(gw*1.6-.5,0.,1.));float fa=st<.42?gf.x:st<.62?gf.y:gf.x*gf.y*1.5,cima=smoothstep(H-4.,H-4.6,vB)*smoothstep(3.,5.,vB);
   fin*=mix(1.,.3+1.1*fa,1.-vetro)*cima;fin=min(fin,1.);muro*=mix(mix(1.22,.5,fa),1.,vetro*.6)*mix(1.25,1.,cima);}
  vec2 id=floor(q);float hh=hash(id+a*91.);hh=mix(hh,.5,clamp(max(w.x,w.y)*2.-.6,0.,1.));
  // ogni lastra è montata con una piccola inclinazione sua e non è mai piana del tutto
  {vec2 in_=(vec2(hh,fract(hh*57.3))-.5)*.03+(r3(vec3(q*.9,a*9.)).rg-.5)*.016;vec3 tg=normalize(vec3(-N.z,0.,N.x)+1e-5);Nv=normalize(N+(tg*in_.x+vec3(0.,in_.y,0.))*fin*clamp(1.5-max(w.x,w.y)*2.,0.,1.));}
  vec3 R=reflect(-V,Nv);R.y=abs(R.y)+.02;float Fr=.05+.95*pow(1.-max(dot(N,V),0.),5.);vec3 ve=mix(vec3(.012,.014,.016),vec3(.02,.03,.036),a);
  float rotto=rot*step(.25,hh+.2*b);c=mix(muro,ve*(1.-rotto*.6),fin);float sp=fin*(1.-rotto)*(.35+Fr)*mix(.3,mix(.28,.85,step(.45,fract(a*5.3+b*11.))),vetro);
  vec3 ce=cielo(normalize(R));spe=sp;o.rgb=ce*sp+soleA(vP)*ggx(Nv,V,uSole,.09,vec3(.06))*fin*(1.-rotto)*.5;
  float acc=step(.52,hash(id*1.7+b*37.))*fin*uAccese*(1.-rot);acc=mix(acc,.48*l.x*l.y*4.*uAccese*(1.-rot),clamp(max(w.x,w.y)*1.6-.5,0.,1.));o.rgb+=mix(vec3(1.,.62,.28),vec3(.85,.9,1.),step(.72,hash(vec2(b,id.y))))*acc*.024*(.25+1.5*fract(a*7.7+b*3.1));}
 if(vH.x>.5)o.rgb=vec3(0.);
 // macerie
 float n1=textureLod(uRum,vP*.05,0.).r,n2=textureLod(uRum,vP*.21,0.).g;c=mix(c,vec3(.27,.245,.215)*(.45+n1*.7+n2*.4),smoothstep(.25,.8,g));o.rgb*=1.-smoothstep(0.,.3,g);if(g>.5)N=normalize(N+(vec3(n1,n2,textureLod(uRum,vP*.09+.4,0.).b)-.5)*1.6);
 vec2 q=sulSuolo(vP),uo=(q-uOmbraC.xy)/uOmbraC.z+.5;vec2 om=uo.x>0.&&uo.y>0.&&uo.x<1.&&uo.y<1.?textureLod(uOmbra,uo,0.).rg:vec2(1.);float ms=dot(su(vP),uSole),basso=mix(.4,1.,smoothstep(0.,45.,vB));
 vec3 sl=soleA(vP),ci=cieloA(ms);float som=mix(1.,smoothstep(-5.,30.,vB),.55*(1.-abs(uSole.y)));
 vec3 l=sl*max(dot(N,uSole),0.)*om.g*som+ci*basso*diffuso(N)*(.5+.5*om.g)+sl*max(uSole.y,0.)*.09*(1.-vH.x)+lume(vP,N,.05);
 {vec3 cs=c*sl*max(dot(N,uSole),0.)*om.g*som,cl=c*lume(vP,N,.05);o.rgb+=c*l;float lt=max(lumi(o.rgb),1e-5);vec4 m=vec4(vH.x>.5?0.:spe*(1.-smoothstep(0.,.3,g)),vH.x>.5?.95:.1,lumi(cs)/lt,lumi(cl)/lt);o=vec4(polverone(o.rgb,vP,q,vB,D,sl,ci),codD(D));m.xzw*=1.-gK;oM=materia(Nv,m.x,m.y,m.z,m.w,hash(gl_FragCoord.xy+3.));}}`;
const NULLA = 'void main(){}';

const CELLA = 1000;
export class Citta {
  constructor(gl, quante) { this.gl = gl; this.quante = quante; this.p = programma(gl, V, F, 'città'); this.po = programma(gl, V, NULLA, 'ombre dei palazzi'); this.vao = gl.createVertexArray(); }
  async carica(url, ril) {
    const r = await fetch(url); if (!r.ok) throw new Error('edifici ' + r.status); const gz = await r.arrayBuffer(); let b = new Uint8Array(gz);
    if (b[0] === 31 && b[1] === 139) b = new Uint8Array(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const n = this.n = b.length / 10, C = i => b.subarray(i * n, (i + 1) * n), [x0, x1, z0, z1, w, d, a, q, h, s] = Array.from({ length: 10 }, (_, i) => C(i)), i16 = (l, u) => (l | u << 8) << 16 >> 17, celle = new Map();
    // le più alte vengono prima: a ogni distanza se ne disegna solo una parte
    for (let i = 0; i < n; i++) { const x = i16(x0[i], x1[i]), z = i16(z0[i], z1[i]), k = Math.floor(x / CELLA) + ',' + Math.floor(z / CELLA); if (!celle.has(k)) celle.set(k, []); celle.get(k).push(i); }
    const f = this.dati = new Float32Array(n * 10); let o = 0; this.celle = [];
    for (const [k, L] of celle) { const [i, j] = k.split(',').map(Number); let alto = 0; const c = { x: (i + 0.5) * CELLA, z: (j + 0.5) * CELLA, da: o, n: L.length, h: [] };
      for (const e of L) { const x = i16(x0[e], x1[e]) + (x0[e] & 1) / 2, z = i16(z0[e], z1[e]) + (z0[e] & 1) / 2, H = h[e] ** 2 * 0.0085; alto = Math.max(alto, H); c.h.push(H); f.set([x, z, w[e] ** 2 * 0.004, d[e] ** 2 * 0.004, a[e] / 256 * Math.PI / 2, q[e] ** 2 * 0.0085 - (q[e] ? 0 : 6), H, s[e] / 255, ril.altezza(x, z), H], o * 10); o++; }
      c.alto = alto; this.celle.push(c); }
    const { gl } = this; if (this.buf) gl.deleteBuffer(this.buf); this.buf = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); this.pronta = true;
  }
  // tetto più alto nel raggio di pochi metri: serve a chi guarda dalla città
  tetto(x, z) { let m = 0; const f = this.dati; for (const c of this.celle) if (Math.abs(c.x - x) < CELLA * 0.6 && Math.abs(c.z - z) < CELLA * 0.6) for (let i = c.da * 10, e = (c.da + c.n) * 10; i < e; i += 10) if (Math.hypot(f[i] - x, f[i + 1] - z) < Math.max(f[i + 2], f[i + 3]) * 0.6 + 4) m = Math.max(m, f[i + 6]); return m; }
  // mappa d'ombra vista dal Sole: solo le celle attorno al centro c, entro il raggio r
  ombre(vp, c, r, cam, urto) {
    const { gl } = this; this.po.usa({ uVP: vp }, urto); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    for (const q of this.celle) { if (Math.hypot(q.x - c[0], q.z - c[1]) > r * 1.5 + CELLA) continue; const D = Math.max(0, Math.hypot(q.x - cam.o[0], cam.o[1], q.z - cam.o[2]) - CELLA * 0.7), soglia = Math.max(0, (D - this.quante) / 1000) * 1.1; let a = 0, b = q.n; while (a < b) { const m = (a + b) >> 1; q.h[m] >= soglia ? a = m + 1 : b = m; } if (!a) continue; this.punta(q); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, a); }
    gl.bindVertexArray(null);
  }
  punta(c) { const { gl } = this, o = c.da * 40; gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 40, o); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 40, o + 16); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 40, o + 32); }
  disegna(base, U, cam, vp, urto) {
    if (!this.pronta) return; const { gl } = this, [X, Y, Z] = cam.o; this.p.usa(base, U, urto); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    this.disegnati = 0;
    for (const c of this.celle) {
      const y = 60 - (c.x * c.x + c.z * c.z) / 12.742e6, w = vp[3] * c.x + vp[7] * y + vp[11] * c.z + vp[15], R = CELLA * 0.75 + c.alto; if (w < -R) continue;
      const u = Math.abs(vp[0] * c.x + vp[4] * y + vp[8] * c.z + vp[12]), v = Math.abs(vp[1] * c.x + vp[5] * y + vp[9] * c.z + vp[13]); if (u > Math.max(w, 0) + R * 2.6 || v > Math.max(w, 0) + R * 2.6) continue;
      const D = Math.max(0, Math.hypot(c.x - X, Y, c.z - Z) - CELLA * 0.7), soglia = Math.max(0, (D - this.quante) / 1000) * 1.1; let a = 0, b = c.n; while (a < b) { const m = (a + b) >> 1; c.h[m] >= soglia ? a = m + 1 : b = m; } if (!a) continue;
      this.punta(c); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, a); this.disegnati += a;
    }
    gl.disable(gl.CULL_FACE); gl.bindVertexArray(null);
  }
}
