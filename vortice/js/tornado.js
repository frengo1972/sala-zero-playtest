// Il vortice: vento, pressione, condensazione e ciclo di vita. Le stesse formule sono negli shader (GLSL_VENTO).
//
// Coordinate: x est, y alto, z sud. Rotazione ciclonica dell'emisfero nord: antioraria vista dall'alto.
//  - componente tangenziale: vortice di Vatistas n = 2, V(R) = Vm·√2·R/√(1+R⁴), R = r/rm
//  - pressione: equilibrio ciclostrofico dp/dr = ρV²/r, da cui Δp(R) = −ρVm²(π/2 − atan R²)
//  - componenti radiale e verticale da una funzione di corrente ψ = A·F(R)·(1 − e^(−y/hm)): la massa si conserva sempre
//  - vicino al suolo l'attrito riduce la tangenziale con la legge di potenza 1/7
//  - rapporto di swirl S = Vm/(2W): se cresce l'aria scende al centro, poi il vortice si divide in vortici minori
//  - condensazione: l'aria che entra si raffredda per espansione; la nube nasce dove ρg·y + |Δp| ≥ ρg·LCL
export const G = 9.81, RHO = 1.12, RAD = Math.PI / 180;
// Con la legge 1/7 il vento a circa 60 m è 1,3 volte quello a 10 m. La pressione la decide il vento sopra lo strato d'attrito.
export const QUOTA = 1.3, PQ = QUOTA * QUOTA;
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// Scala Fujita migliorata: limite inferiore in miglia orarie, raffica di 3 secondi a 10 m (National Weather Service).
export const EF = [65, 86, 111, 136, 166, 201].map(x => x * 0.44704);
export const scalaEF = v => { let k = -1; while (k < 5 && v >= EF[k + 1]) k++; return k; };
// Livello di condensazione: regola di Espy, 125 m per ogni grado tra temperatura e punto di rugiada.
export const lcl = (T, Td) => Math.max(150, 125 * (T - Td));

export const BASE = { V: 72, rm: 90, S: 0.5, T: 27, Td: 20.5, vt: 13, rotta: -38, polvere: 0.7, pioggia: 0.6, tilt: 0.25 };

export class Tornado {
  constructor() { this.x = 0; this.z = 0; this.t = 0; this.fase = 0; this.sub = 0; this.intensita = 1; this.corda = 0; this.par = { ...BASE }; this.vx = this.vz = 0; this.tara(); }
  imposta(p) { Object.assign(this.par, p); this.tara(); }
  // Il parametro è il vento massimo a 10 m, la grandezza della scala EF: si cerca la Vm che lo produce
  tara() { const i = this.intensita, c = this.corda; this.intensita = 1; this.corda = 0; const s = [this.vx, this.vz], d = this.dirP || [1, 0]; this.vx = this.par.vt * d[0]; this.vz = this.par.vt * d[1]; this.VmT = this.par.V * 0.75; for (let k = 0; k < 4; k++) { this.aggiorna(); this.VmT = Math.max(3, this.VmT + (this.par.V - this.misura().v) * 0.72); } [this.vx, this.vz] = s; this.intensita = i; this.corda = c; this.aggiorna(); }
  // Grandezze derivate dai parametri e dallo stadio di vita
  aggiorna() {
    const p = this.par, i = this.intensita, c = this.corda;
    this.H = lcl(p.T, p.Td); this.Vm = this.VmT * i; this.rm = p.rm * (1 - 0.62 * c) * (0.55 + 0.45 * Math.min(1, i)); this.S = p.S; this.hm = 0.4 * this.rm;
    this.due = sm(0.6, 1.2, this.S) * 1.7;                          // peso della corrente discendente centrale
    this.multi = sm(0.95, 1.5, this.S); this.nSub = this.multi > 0 ? Math.round(cl(1.2 + this.S * 1.5, 2, 5)) : 0;
    this.rs = 0.3 * this.rm; this.Vs = 0.55 * this.Vm * this.multi; this.V0 = this.Vm * (1 - 0.38 * this.multi);
    this.A = this.rm * this.rm * this.Vm / (4 * this.S);            // portata della corrente ascendente / 2π
    const q = p.rotta * RAD; this.dir = [Math.cos(q), Math.sin(q)];
    const l = this.H * Math.tan(p.tilt * (1 + 1.6 * c)); this.incl = [this.dir[0] * l, this.dir[1] * l]; this.serp = 0.05 * this.H * (0.25 + 2.6 * c);
  }
  passo(dt) {
    this.t += dt; const v = this.par.vt, o = Math.sin(this.t * 0.31) * 0.35 + Math.sin(this.t * 0.127 + 1) * 0.3, c = Math.cos(o), s = Math.sin(o);
    this.vx = v * (this.dir[0] * c - this.dir[1] * s); this.vz = v * (this.dir[0] * s + this.dir[1] * c); this.x += this.vx * dt; this.z += this.vz * dt;
    const om = this.Vm / Math.max(10, this.rm); this.fase = (this.fase + om * dt) % 6283.18; this.sub -= 0.5 * om * dt;
  }
  // Ciclo di vita: u da 0 (formazione) a 1 (dissolvimento a corda)
  vita(u) { this.intensita = sm(-0.04, 0.2, u) * (1 - 0.92 * sm(0.86, 1, u)) || 0.001; this.corda = sm(0.62, 0.94, u); this.aggiorna(); }
  asse(y, o = [0, 0]) { const k = Math.min(1.4, y / this.H), a = k * 5.2 + this.t * 0.23, w = this.serp * k * (1.4 - k) * 2; o[0] = this.x + this.incl[0] * k * k + w * Math.sin(a); o[1] = this.z + this.incl[1] * k * k + w * Math.cos(a * 0.83 + 1); return o; }
  allarga(y) { const k = Math.min(1.5, y / this.H); return 1 + 1.1 * k * k; }
  // Vento medio in un punto (y sopra il suolo). Restituisce anche la depressione in Pa in o[3].
  vento(x, y, z, o = [0, 0, 0, 0]) {
    const c = AX; this.asse(y, c); const f = this.allarga(y), rm = this.rm * f, dx = x - c[0], dz = z - c[1], r = Math.hypot(dx, dz) + 1e-3, R = r / rm, R2 = R * R, at = Math.min(QUOTA, Math.pow((y + 0.35) / 10, 1 / 7));
    let vt = this.V0 / f * Math.SQRT2 * R / Math.sqrt(1 + R2 * R2) * at, e = Math.exp(-Math.max(0, y) / this.hm);
    const F = R2 / (1 + R2) - this.due * R2 * Math.exp(-3 * R2), dF = 1 / (1 + R2) ** 2 - this.due * (1 - 3 * R2) * Math.exp(-3 * R2);
    // la portata si spegne lontano: l'afflusso esterno è quello del temporale, non del solo vortice
    const vr = -this.A / r * F * e / this.hm * Math.min(1, at) / (1 + (R / 9) ** 2), vy = 2 * this.A / (rm * rm) * dF * (1 - e);
    let p = PQ * this.V0 * this.V0 / (f * f) * (Math.PI / 2 - Math.atan(R2)); o[0] = (dz * vt + dx * vr) / r; o[2] = (-dx * vt + dz * vr) / r; o[1] = vy;
    for (let i = 0; i < this.nSub; i++) { const a = this.sub + i * 6.28318 / this.nSub, sx = dx - Math.cos(a) * rm, sz = dz - Math.sin(a) * rm, q2 = (sx * sx + sz * sz) / (this.rs * this.rs * f * f), k = this.Vs / f * Math.SQRT2 / Math.sqrt(1 + q2 * q2) / (this.rs * f) * at; o[0] += sz * k; o[2] -= sx * k; o[1] += this.Vs * 0.5 * Math.exp(-q2); p += PQ * this.Vs * this.Vs / (f * f) * (Math.PI / 2 - Math.atan(q2)); }
    // traslazione, che si somma al vortice, e afflusso caldo da sud-est
    const v = 1 / (1 + R2 * 0.02); o[0] += this.vx * v * at - 5 * at * (1 - v); o[2] += this.vz * v * at - 4 * at * (1 - v); o[3] = RHO * p; return o;
  }
  // Raffica: il vento medio con turbolenza, come la sente un oggetto
  raffica(x, y, z, t, o) { this.vento(x, y, z, o); const v = Math.hypot(o[0], o[2]), g = 1 + 0.16 * Math.sin(t * 5.1 + x * 0.21) * Math.sin(t * 3.3 + z * 0.17) + 0.09 * Math.sin(t * 11.7 + x * 0.6 - z * 0.4); o[0] *= g; o[2] *= g; o[1] += v * 0.07 * Math.sin(t * 7.3 + x * 0.33 + z * 0.29); return o; }
  // Vento massimo orizzontale a 10 m e depressione al centro, misurati sul campo
  misura() { let v = 0, p = 0, y = 10; const c = this.asse(y), o = [0, 0, 0, 0]; for (let a = 0; a < 6.28; a += 0.26) for (let R = 0.2; R < 1.8; R += 0.1) { this.vento(c[0] + Math.cos(a) * R * this.rm, y, c[1] + Math.sin(a) * R * this.rm, o); v = Math.max(v, Math.hypot(o[0], o[2])); p = Math.max(p, o[3]); } return { v, p }; }
  // Quota a cui arriva la condensazione sull'asse (0 = tocca il suolo)
  imbuto() { let p = 0; for (let y = 0; y < this.H; y += this.H / 60) { const c = this.asse(y), f = this.allarga(y); p = PQ * this.V0 ** 2 / (f * f) * Math.PI / 2; if (this.nSub) p = Math.max(p, PQ * (this.V0 ** 2 / (f * f) * Math.PI / 4 + this.Vs ** 2 / (f * f) * Math.PI / 2)); if (y + p / G >= this.H) return y; } return this.H; }
  uniformi() { const a = this.par; return { tC: [this.x, this.z], tV: [this.V0, this.rm, this.H, this.hm], tA: [this.A, this.due, this.Vs, this.rs], tI: [this.incl[0], this.incl[1], this.serp, this.t % 5000], tS: [this.nSub, this.sub % 6.283185, this.fase, this.Vm], tM: [this.vx || 0, this.vz || 0], tD: this.dir, polvere: a.polvere, pioggiaT: a.pioggia }; }
}
const AX = [0, 0];

export const GLSL_VENTO = `
uniform vec2 tC,tM,tD;uniform vec4 tV,tA,tI,tS;uniform float polvere,pioggiaT;
vec2 asse(float y){float k=min(1.4,y/tV.z),a=k*5.2+tI.w*.23,w=tI.z*k*(1.4-k)*2.;return tC+tI.xy*k*k+w*vec2(sin(a),cos(a*.83+1.));}
float allarga(float y){float k=min(1.5,y/tV.z);return 1.+1.1*k*k;}
// Depressione espressa in metri di quota: |Δp|/(ρg)
float depr(vec2 d,float f){float R=dot(d,d)/(tV.y*tV.y*f*f),p=tV.x*tV.x/(f*f)*(1.5707963-atan(R));for(int i=0;i<int(tS.x);i++){float a=tS.y+float(i)*6.2831853/tS.x;vec2 s=d-vec2(cos(a),sin(a))*tV.y*f;p+=tA.z*tA.z/(f*f)*(1.5707963-atan(dot(s,s)/(tA.w*tA.w*f*f)));}return p*1.69/9.81;}
vec3 vento(vec3 p){vec2 d=p.xz-asse(p.y);float f=allarga(p.y),rm=tV.y*f,r=length(d)+1e-3,R=r/rm,R2=R*R,at=min(1.3,pow((max(p.y,0.)+.35)/10.,.142857)),e=exp(-max(p.y,0.)/tV.w);
 float vt=tV.x/f*1.41421*R/sqrt(1.+R2*R2)*at,F=R2/(1.+R2)-tA.y*R2*exp(-3.*R2),dF=1./((1.+R2)*(1.+R2))-tA.y*(1.-3.*R2)*exp(-3.*R2);
 float vr=-tA.x/r*F*e/tV.w*min(1.,at)/(1.+R2/81.),vy=2.*tA.x/(rm*rm)*dF*(1.-e);vec2 h=(vec2(d.y,-d.x)*vt+d*vr)/r;
 for(int i=0;i<int(tS.x);i++){float a=tS.y+float(i)*6.2831853/tS.x;vec2 s=d-vec2(cos(a),sin(a))*rm;float q=dot(s,s)/(tA.w*tA.w*f*f),k=tA.z/f*1.41421/sqrt(1.+q*q)/(tA.w*f)*at;h+=vec2(s.y,-s.x)*k;vy+=tA.z*.5*exp(-q);}
 float v=1./(1.+R2*.02);h+=tM*v*at-vec2(5.,4.)*at*(1.-v);return vec3(h.x,vy,h.y);}
`;
