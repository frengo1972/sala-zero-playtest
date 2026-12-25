// Colata di lava sul rilievo vero. Ogni cella passa lava alle otto vicine più basse con la legge di un fluido
// viscoso in strato sottile, portata = ρ·g·h³·pendenza / (3·μ), e si ferma sotto lo sforzo di soglia (Bingham).
// La viscosità cresce mentre la lava si raffredda, quindi la colata si costruisce da sola gli argini e si ramifica.
//   r spessore (m) · g temperatura del nucleo (0 = 700 °C, 1 = 1150 °C) · b temperatura della crosta · a argine di terra (m)
import { programma, bersaglio, VS_PIENO } from './motore/gl.js';

const PASSO = `
in vec2 vUv;out vec4 o;uniform sampler2D uA,uG;uniform float uDt,uLogMu,uDx,uT;uniform vec4 uBocche[8];uniform vec4 uTratto;uniform vec3 uCorona;uniform float uAlto;uniform vec4 uCampo;
float muta(float T){return pow(10.,-(uLogMu+3.1*(1.-T)*(1.-T)+1.2*(1.-T)));}
void main(){ivec2 c=ivec2(gl_FragCoord.xy),n=textureSize(uA,0);vec4 a=texelFetch(uA,c,0);float g=texelFetch(uG,c,0).r,H=g+a.a+a.r;
 float h=a.r,e=a.r*a.g,moto=0.,entra=0.,caldo=0.;
 if(min(c.x,c.y)<2||max(c.x-n.x,c.y-n.y)>-3){o=vec4(0.,0.,0.,a.a);return;}
 for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){if(i==0&&j==0)continue;ivec2 k=c+ivec2(i,j);vec4 b=texelFetch(uA,k,0);if(a.r<.001&&b.r<.001)continue;
  float Hb=texelFetch(uG,k,0).r+b.a+b.r,d=(i*j==0?1.:1.4142)*uDx,p=(H-Hb)/d;vec4 s=p>0.?a:b;float P=abs(p),hs=s.r;if(hs<.02)continue;
  float soglia=(120.+9000.*pow(1.-s.g,2.))/(2600.*9.81*hs);if(P<=soglia)continue;
  float q=2600.*9.81*hs*hs*hs*(P-soglia)*muta(s.g)/3.*uDt/(uDx*uDx)*uDx/d*uDx*.6;
  q=min(q,min(hs*.115,abs(H-Hb)*.115));
  if(p>0.){h-=q;e-=q*a.g;moto+=q;}else{h+=q;e+=q*b.g;entra+=q;caldo+=q*max(b.b,b.g*.8);moto+=q;}}
 vec2 w=uCampo.xy+(vUv-.5)*uCampo.z;
 for(int i=0;i<8;i++){vec4 b=uBocche[i];if(b.w<=0.)continue;float r=length(w-b.xy)/b.z;if(r<1.){float q=b.w*(1.-r*r)*uDt;h+=q;e+=q;entra+=q*3.;caldo+=q*3.;}}
 h=max(h,0.);float T=h>1e-4?clamp(e/h,0.,1.):0.;
 float K=T*.42+.6; // irraggiamento: εσT⁴, più lento dove lo strato è spesso
 T-=uDt*4.2e-5*K*K*K*K/max(h,.35)*6.;T=max(T,0.);
 float C=a.b;if(entra>0.)C=mix(C,caldo/entra,clamp(entra/max(h,.05)*2.2,0.,1.));
 C=mix(C,max(C,T),clamp(moto/max(h,.1)*.5,0.,1.));
 C-=uDt*.0021*(.12+C*C)*(T>.02?1.-.45*T:1.6);C=clamp(C,0.,1.);
 float A=a.a;if(uAlto>0.){vec2 v=uTratto.zw-uTratto.xy;float t=clamp(dot(w-uTratto.xy,v)/max(dot(v,v),1.),0.,1.);A=max(A,uAlto*smoothstep(34.,9.,length(w-uTratto.xy-v*t)));}
 o=vec4(h<.004?0.:h,h<.004?0.:T,h<.004?0.:C,A);}`;

const SOMMARIO = `in vec2 vUv;out vec4 o;uniform sampler2D uA;
void main(){ivec2 n=textureSize(uA,0)/64,b=ivec2(gl_FragCoord.xy)*n;vec4 m=vec4(0.);for(int j=0;j<n.y;j+=2)for(int i=0;i<n.x;i+=2){vec4 a=texelFetch(uA,b+ivec2(i,j),0);m.r=max(m.r,a.r);m.g=max(m.g,a.b);m.b+=a.r;m.a=max(m.a,a.a);}o=m;}`;

// Braci: i frammenti caduti scaldano il suolo e si spengono piano.
const BRACE_V = `in vec4 aP;uniform vec4 uCampoB;uniform float uLato;out float vC;void main(){vC=aP.w;gl_Position=vec4((aP.xy-uCampoB.xy)/uCampoB.z*2.,0.,1.);gl_PointSize=max(1.5,aP.z/uCampoB.z*uLato);}`;
const BRACE_F = `in float vC;out vec4 o;void main(){float r=length(gl_PointCoord*2.-1.);o=vec4(vC*smoothstep(1.,.2,r),0.,0.,1.);}`;
const VELO = `out vec4 o;uniform float uTogli;void main(){o=vec4(0.,0.,0.,uTogli);}`;

export class Lava {
  constructor(gl, lato = 768, dx = 10) {
    Object.assign(this, { gl, lato, dx });
    const F = gl.getExtension('OES_texture_float_linear') ? gl.RGBA32F : gl.RGBA16F;
    this.b = [0, 1].map(() => bersaglio(gl, lato, lato, { interno: F }));
    this.braci = bersaglio(gl, 1024, 1024, { interno: gl.R16F });
    this.som = bersaglio(gl, 64, 64, { interno: gl.RGBA32F, filtro: gl.NEAREST });
    this.p = programma(gl, VS_PIENO, PASSO, 'lava'); this.ps = programma(gl, VS_PIENO, SOMMARIO, 'sommario lava');
    this.pb = programma(gl, BRACE_V, BRACE_F, 'braci'); this.pv = programma(gl, VS_PIENO, VELO, 'braci spente');
    this.g = gl.createTexture(); this.vao = gl.createVertexArray();
    this.vb = gl.createVertexArray(); this.buf = gl.createBuffer(); gl.bindVertexArray(this.vb); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    const l = gl.getAttribLocation(this.pb.p, 'aP'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    this.bocche = []; this.tratti = []; this.nuove = []; this.dati = new Float32Array(64 * 64 * 4); this.area = 0; this.fronte = null;
  }
  prepara(cx, cz, altezza, campoBraci) {
    const { gl, lato, dx } = this, g = new Float32Array(lato * lato);
    this.campo = [cx, cz, lato * dx, dx]; this.campoB = [...campoBraci, 0];
    for (let j = 0, i = 0; j < lato; j++) for (let k = 0; k < lato; k++) g[i++] = altezza(cx + (k + 0.5 - lato / 2) * dx, cz + (j + 0.5 - lato / 2) * dx);
    this.alt = g;
    gl.bindTexture(gl.TEXTURE_2D, this.g); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, lato, lato, 0, gl.RED, gl.FLOAT, g);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    this.azzera();
  }
  azzera() {
    const { gl } = this; gl.clearColor(0, 0, 0, 0);
    for (const b of [...this.b, this.braci]) { b.lega(); gl.clear(gl.COLOR_BUFFER_BIT); }
    this.bocche = []; this.tratti = []; this.nuove = []; this.area = 0; this.fronte = null; this.dati.fill(0);
  }
  // Tempo della lava accelerato: dt è già moltiplicato.
  passo(dt, logMu, t) {
    const { gl } = this; gl.bindVertexArray(this.vao); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    const B = new Float32Array(32); this.bocche.slice(-8).forEach((b, i) => B.set(b, i * 4));
    const s = this.tratti.shift();
    this.b[1].lega(); this.p.usa({ uA: this.b[0], uG: this.g, uDt: dt, uLogMu: logMu, uDx: this.dx, uT: t, uBocche: B, uCampo: this.campo, uTratto: s || [0, 0, 0, 0], uAlto: s ? 16 : 0 });
    gl.drawArrays(gl.TRIANGLES, 0, 3); this.b.reverse(); gl.bindVertexArray(null);
  }
  scalda(dt) {
    const { gl } = this; this.braci.lega(); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.vao); this.pv.usa({ uTogli: 1 - Math.exp(-dt / 16) }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (this.nuove.length) {
      gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(this.vb); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.nuove), gl.STREAM_DRAW); this.pb.usa({ uCampoB: this.campoB, uLato: 1024 }); gl.drawArrays(gl.POINTS, 0, this.nuove.length / 4); this.nuove.length = 0;
    }
    gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  // Riassunto 64×64 riletto senza fermare la scheda: area coperta, fronte più avanzato, lava su un punto.
  misura() {
    const { gl } = this, n = 64;
    if (this.attesa) {
      if (gl.clientWaitSync(this.attesa, 0, 0) === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(this.attesa); this.attesa = null; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.dati); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      const [cx, cz, L] = this.campo, b = this.bocche[0]; let area = 0, lontano = 0, f = null;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4; if (this.dati[k] < 0.15) continue; area++; const x = cx + ((i + 0.5) / n - 0.5) * L, z = cz + ((j + 0.5) / n - 0.5) * L; if (b && this.dati[k + 1] > 0.35) { const d = Math.hypot(x - b[0], z - b[1]); if (d > lontano) { lontano = d; f = [x, z]; } } }
      this.area = area * (L / n) ** 2; this.lontano = lontano; this.fronte = f; return;
    }
    gl.bindVertexArray(this.vao); this.som.lega(); this.ps.usa({ uA: this.b[0] }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    if (!this.pbo) { this.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, n * n * 16, gl.STREAM_READ); }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.attesa = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  }
  // Spessore massimo entro un raggio, per le sfide.
  vicino(x, z, r) {
    const [cx, cz, L] = this.campo, n = 64; let m = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.hypot(cx + ((i + 0.5) / n - 0.5) * L - x, cz + ((j + 0.5) / n - 0.5) * L - z) < r) m = Math.max(m, this.dati[(j * n + i) * 4]);
    return m;
  }
  elimina() { for (const b of [...this.b, this.braci, this.som]) b.elimina(); }
}
