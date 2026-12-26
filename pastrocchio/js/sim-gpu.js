// Slime viscoelastico in 3D sulla scheda grafica: MLS-MPM con particelle che ricordano la deformazione elastica (Maxwell).
// Ogni particella: posizione e dose di attivatore, velocità e danno, matrice affine, deformazione b, pigmenti.
// Il risultato è un volume di densità e colore, uguale a quello della riserva su processore.
import { CIOTOLA, LATO, ALTO, CY, DITA, BOLLE, PIANO, MURO, MURO_WGSL, PALA, VASCA, PASSO_GRIGLIA, CELLA, MAX_BRILLI, RAGGIO_PERLINA, VOLUME_MAX, LEGGE_WGSL, FISICA_WGSL, LIVELLI } from './materia.js';
import { MAX_GIOCHI, SFERE } from './giocattoli.js';

const f = x => { const s = String(x); return /[.e]/.test(s) ? s : s + '.'; };
const COMUNE = L => `
struct P{x:vec3f,chim:f32,v:vec3f,danno:f32,c0:vec3f,ro:f32,c1:vec3f,i0:f32,c2:vec3f,i1:f32,bd:vec3f,i2:f32,bo:vec3f,i3:f32,col:vec4u}
struct E{x:vec3f,r:f32,v:vec3f,urto:f32}
struct Dito{p:vec3f,r:f32,v:vec3f,modo:f32}
struct U{n:u32,m:u32,dt:f32,carica:f32,colla:f32,tempo:f32,scambio:f32,spinta:f32,piatto:f32,mAttr:f32,z1:f32,muro:f32,pugno:vec4f,dita:array<Dito,${DITA}>,imp:vec4f,tin:vec4f,gs:array<vec4f,${MAX_GIOCHI * SFERE}>,gw:array<vec4f,${MAX_GIOCHI}>}
const NX=${L.nx};const NY=${L.ny};const NZ=${L.nx};const DX=${f(LATO / L.nx)};const INV=${f(L.nx / LATO)};
const VX=${L.vx};const VY=${L.vy};const VZ=${L.vx};const VINV=${f(L.vx / LATO)};
const PIENO=${f((LATO / L.nx / L.passo) ** 3)};const VPIENO=${f((LATO / L.vx / L.passo) ** 3)};const PASSO=${f(L.passo)};
const KP=${f(L.k ?? 2.2)};const COES=${f(L.coes ?? 0.8)};const KT=${f(L.kt ?? 1.8)};const TJ=${f(L.tj ?? 0.3)};const IND=${f(L.ind ?? 0.12)};const FIS=1048576.;const PALAM=${f(PALA.mezza)};const PG=${f(PASSO_GRIGLIA)};const PALAH=${f(PALA.alta)};const MEZZO=${f(LATO / 2)};const ALTO=${f(ALTO)};
fn nodo(i:vec3i)->u32{return u32((i.x*NY+i.y)*NZ+i.z);}
fn cella(i:vec3i)->u32{return u32((i.z*VY+i.y)*VX+i.x);}
fn pesi(fx:vec3f)->array<vec3f,3>{return array<vec3f,3>(.5*(1.5-fx)*(1.5-fx),.75-(fx-1.)*(fx-1.),.5*(fx-.5)*(fx-.5));}
fn dentro(x:vec3f)->vec3f{return clamp(x,vec3f(DX*2.1-MEZZO,DX*2.1,DX*2.1-MEZZO),vec3f(MEZZO-DX*2.1,ALTO-DX*2.1,MEZZO-DX*2.1));}
// col: pigmenti e bianco, poi argilla, neve, metallo, cangiante; sedici bit ciascuno. i2: posto di nascita, per la grana.
fn tinta(c:vec4u)->vec4f{return vec4f(unpack2x16unorm(c.x),unpack2x16unorm(c.y));}
fn pasta(c:vec4u)->vec4f{return vec4f(unpack2x16unorm(c.z),unpack2x16unorm(c.w));}
fn chiudi(t:vec4f,m:vec4f)->vec4u{return vec4u(pack2x16unorm(t.xy),pack2x16unorm(t.zw),pack2x16unorm(m.xy),pack2x16unorm(m.zw));}
@group(0) @binding(0) var<uniform> u:U;
`;
const P2G = L => COMUNE(L) + LEGGE_WGSL + FISICA_WGSL + `
@group(0) @binding(1) var<storage,read> p:array<P>;
@group(0) @binding(2) var<storage,read_write> g:array<atomic<i32>>;
@group(0) @binding(3) var<storage,read> e:array<E>;
fn versa(x:vec3f,m:f32,mv:vec3f,A:mat3x3f){
 let q=(x+vec3f(MEZZO,0.,MEZZO))*INV;let b=vec3i(floor(q-.5));let w=pesi(q-vec3f(b));
 for(var i=0;i<3;i++){for(var j=0;j<3;j++){for(var k=0;k<3;k++){
  let d=vec3i(i,j,k);let pe=w[i].x*w[j].y*w[k].z;let dp=(vec3f(b+d)-q)*DX;let a=nodo(b+d)*4u;
  let mo=(mv+A*dp)*pe;
  atomicAdd(&g[a],i32(mo.x*FIS));atomicAdd(&g[a+1u],i32(mo.y*FIS));atomicAdd(&g[a+2u],i32(mo.z*FIS));atomicAdd(&g[a+3u],i32(pe*m*FIS));
 }}}}
// Sotto la densità piena c'è coesione: tiene uniti i fili e arrotonda la superficie.
fn press(ro:f32,x:f32,co:f32)->f32{let r=ro/PIENO;if(r<1.){return -COES*co*(.12+.88*smoothstep(0.,.7,x))*(1.-r)*r*r;}return KP*min(r-1.,.6);}
@compute @workgroup_size(64) fn slime(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=u.n){return;}
 let a=p[id.x];if(a.x.y<0.){return;}let l=legge(a.chim);let fi=conF(fisica(unpack2x16unorm(a.col.z)),u.imp);
 let duro=min(1.,fi.ced*.06); // argilla: il taglio non la rammollisce, ma i due bordi non si riprendono
 let G=l.x*fi.G*(1.+2.5*u.carica+6.*u.carica*u.carica)*(1.-.85*a.danno*(1.-duro))*(1.+IND*max(0.,a.bd.x+a.bd.y+a.bd.z-3.));
 let t=(a.bd.x+a.bd.y+a.bd.z)/3.;let pr=press(a.ro*u.imp.w,a.chim,fi.coes*(1.-.9*a.danno*duro))-KT*a.i1*(1.-.8*a.danno);
 let S=mat3x3f(vec3f(a.bd.x-t,a.bo.x,a.bo.y)*G-vec3f(pr,0.,0.),vec3f(a.bo.x,a.bd.y-t,a.bo.z)*G-vec3f(0.,pr,0.),vec3f(a.bo.y,a.bo.z,a.bd.z-t)*G-vec3f(0.,0.,pr));
 versa(a.x,1.,a.v,mat3x3f(a.c0,a.c1,a.c2)-S*(u.dt*4.*INV*INV));
}
@compute @workgroup_size(64) fn corpi(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=u.m){return;}
 let a=e[id.x];if(a.r<=0.){return;}
 // Una perlina o una bolla occupa il volume di molte particelle: lo sposta, e sente la stessa pressione.
 let m=min(26.,4.18879*a.r*a.r*a.r/(PASSO*PASSO*PASSO));
 versa(a.x,m,a.v*m,mat3x3f(vec3f(0.),vec3f(0.),vec3f(0.)));
}`;
const GRIGLIA = L => COMUNE(L) + `
@group(0) @binding(1) var<storage,read_write> g:array<atomic<i32>>;
@group(0) @binding(2) var<storage,read_write> gv:array<vec4f>;
@group(0) @binding(3) var<storage,read_write> s:array<atomic<i32>>;
@group(0) @binding(4) var<storage,read> e:array<E>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){
 let n=id.x+id.y*65535u*64u;if(n>=u32(NX*NY*NZ)){return;}
 let m=f32(atomicExchange(&g[n*4u+3u],0))/FIS;
 let mo=vec3f(f32(atomicExchange(&g[n*4u],0)),f32(atomicExchange(&g[n*4u+1u],0)),f32(atomicExchange(&g[n*4u+2u],0)))/FIS;
 if(m<=1e-5){gv[n]=vec4f(0.);return;}
 var v=mo/m;if(u.muro>.5){v.z+=9.81*u.dt*(2.-u.muro);}else{v.y-=9.81*u.dt;}
 let i=vec3i(i32(n)/(NY*NZ),(i32(n)/NZ)%NY,i32(n)%NZ);let x=vec3f(i)*DX-vec3f(MEZZO,0.,MEZZO);
 for(var k=0u;k<${BOLLE}u;k++){ // l'aria chiusa non si comprime: spinge via lo slime
  let b=e[k];let d=x-b.x;let l=length(d);
  if(b.r>.0025&&l<b.r+DX*.3&&l>1e-6){let q=d/l;let vn=dot(v-b.v,q);let fuori=.12*(1.-l/(b.r+DX*.3));if(vn<fuori){v+=q*(fuori-vn);}}
 }
  for(var t=0u;t<${MAX_GIOCHI}u;t++){ // giocattoli: spingono via la massa, che però resta attaccata
  if(u.gs[t*${SFERE}u].w<=0.){break;}let gv0=u.gw[t].xyz;
  for(var j=0u;j<${SFERE}u;j++){let sf=u.gs[t*${SFERE}u+j];let q=x-sf.xyz-gv0*u.tempo;let l=length(q);
   if(l<sf.w+DX*.35&&l>1e-6){let nn=q/l;var r=v-gv0;let vn=dot(r,nn);let fuori=.10*max(0.,1.-l/sf.w);r-=(r-nn*vn)*min(1.,u.dt*(30.+500.*u.colla));
    if(vn<fuori){r+=nn*(fuori-vn);}else{r-=nn*(vn-fuori)*min(1.,u.dt*350.*u.colla);}v=r+gv0;}}
 }
 for(var k=0u;k<${DITA}u;k++){
  let d=u.dita[k];if(d.modo<.5){continue;}
  let c=d.p+d.v*u.tempo;
  if(d.modo<1.5){ // dito che preme: una capsula inclinata verso chi guarda
   let asse=normalize(vec3f(0.,.9,.42));let q=x-c;let h=clamp(dot(q,asse),0.,.09);let z=q-asse*h;let l=length(z);
   if(l<d.r){let nn=select(vec3f(0.,-1.,0.),z/l,l>1e-5);var r=v-d.v;let vn=dot(r,nn);let prima=v;
    if(vn<0.){r-=nn*vn;}
    r-=(r-nn*dot(r,nn))*min(1.,u.dt*(30.+500.*u.colla));
    v=r+d.v;atomicAdd(&s[8u+k],i32(length(v-prima)*m*4096.));}
  }else if(d.modo>5.5){ // griglia: le lame scendono e scostano la massa dai due lati
   let kd=k;let q=x-c;let b=DX*1.5;let g=q.xz-round(q.xz/PG)*PG;let w=1.-abs(g)/b;
   if(q.y>-.002&&q.y<.05&&max(abs(q.x),abs(q.z))<d.r+b&&max(w.x,w.y)>0.){let prima=v;let sp=min(.05,abs(d.v.y))*clamp(g/(DX*.5),vec2f(-1.),vec2f(1.))*(.2+.8*w);
    if(w.x>0.){v.x=sp.x;}if(w.y>0.){v.z=sp.y;}
    atomicAdd(&s[8u+kd],i32(length(v-prima)*m*4096.));}
  }else if(d.modo>=4.){ // spatola: bordo tondo in basso, parete sopra. L'angolo sta nella parte decimale di modo
   let an=(d.modo-4.)*6.4;let ax=vec3f(cos(an),0.,sin(an));let q=x-c;var z=q-ax*clamp(dot(q,ax),-PALAM,PALAM);z.y-=clamp(z.y,0.,PALAH);let l=length(z);
   if(l<d.r){let nn=select(vec3f(0.,-1.,0.),z/l,l>1e-5);var r=v-d.v;let vn=dot(r,nn);let prima=v;if(vn<0.){r-=nn*vn;}
    r-=(r-nn*dot(r,nn))*min(1.,u.dt*45.);v=r+d.v;atomicAdd(&s[8u+k],i32(length(v-prima)*m*4096.));}
  }else{let l=length(x-c)/d.r;if(l<1.){let w=min(1.,(1.-l*l)*u.dt*900.);let prima=v;v=mix(v,d.v,w);atomicAdd(&s[8u+k],i32(length(v-prima)*m*4096.));}}
 }
 // Vetro: sfera sotto l'orlo, cilindro invisibile sopra per non versare fuori.
 let q=x-vec3f(0.,${f(CY)},0.);let l=length(q);let rr=length(x.xz);
 if(u.muro>.5){ // il muro ferma solo l'urto: quanto trattiene lo decide ogni particella
  if(x.y<=max(${f(PIANO.y)},DX*2.05)){v.y=max(v.y,0.);}
  if(abs(x.x)>${f(MURO.x)}&&x.x*v.x>0.){v.x=0.;}if(x.z<${f(MURO.su)}&&v.z<0.){v.z=0.;}
  if(x.z>${f(MURO.mensola)}){v.z=min(v.z,0.);let f=1.-min(1.,u.dt*500.);v.x*=f;v.y*=f;}
 }else if(u.piatto>.5){
  if(x.y<=max(${f(PIANO.y)},DX*2.05)){v.y=max(v.y,0.);let f=1.-min(1.,u.dt*(12.+2200.*u.colla*u.colla)*u.mAttr);v.x*=f;v.z*=f;}
  if(u.piatto>2.5&&x.y<${f(CELLA.alta)}){let w=x.xz/${f(CELLA.lato)}-.5;let k=abs(w-round(w))*${f(CELLA.lato)};if(min(k.x,k.y)<DX*.5){v=vec3f(0.);}}
  if(u.piatto>1.5){if(abs(x.x)>${f(VASCA.x)}&&x.x*v.x>0.){v.x=0.;}if(abs(x.z)>${f(VASCA.z)}&&x.z*v.z>0.){v.z=0.;}}
  else if(rr>${f(PIANO.r-0.002)}){let nn=vec3f(-x.x,0.,-x.z)/rr;let vn=dot(v,nn);if(vn<0.){v-=nn*vn;}}
 }else if(x.y<${f(CIOTOLA.orlo)}&&l>${f(CIOTOLA.R)}){
  let nn=-q/l;let vn=dot(v,nn);if(vn<0.){v-=nn*vn;}
  let vt=v-nn*dot(v,nn);v-=vt*min(1.,u.dt*(12.+2200.*u.colla*u.colla)*u.mAttr);
 }else if(x.y>=${f(CIOTOLA.orlo)}&&rr>.0835){let nn=vec3f(-x.x,0.,-x.z)/rr;let vn=dot(v,nn);if(vn<0.02){v+=nn*(.02-vn);}}
 if(i.y<2&&v.y<0.){v.y=0.;}if(i.y>NY-3&&v.y>0.){v.y=0.;}
 let lv=length(v);let vm=.45*DX/u.dt;if(lv>vm){v*=vm/lv;}
 gv[n]=vec4f(v,m);
}`;
const G2P = L => COMUNE(L) + LEGGE_WGSL + FISICA_WGSL + MURO_WGSL + `
@group(0) @binding(1) var<storage,read_write> p:array<P>;
@group(0) @binding(2) var<storage,read> gv:array<vec4f>;
@group(0) @binding(3) var<storage,read_write> s:array<atomic<i32>>;
@group(0) @binding(4) var<storage,read_write> e:array<E>;
// Presa: chi si trova tra le dita all'inizio resta in mano finché non si lascia. i0 = dito + 1 + forza della presa.
fn presa(a:ptr<function,P>)->f32{
 for(var k=0u;k<4u;k++){if(u.dita[k].modo>2.5&&u.dita[k].modo<3.5&&(*a).i0<1.){let q=((*a).x-u.dita[k].p-u.dita[k].v*u.tempo)/u.dita[k].r;let l=length(q*vec3f(.85,1.25,1.))*(1.+.22*sin(q.x*3.1+f32(k)*2.)*sin(q.z*2.7+1.)+.15*sin(q.x*5.+q.y*4.));if(l<1.){(*a).i0=f32(k)+1.+.98*(1.-l*l);}}}
 if((*a).i0<1.){return 0.;}
 let k=u32((*a).i0)-1u;if(k>3u||u.dita[k].modo<1.5||u.dita[k].modo>=4.){(*a).i0=0.;return 0.;}
 return min(1.,3.*fract((*a).i0))*min(1.,u.dt*4000.);
}
@compute @workgroup_size(64) fn slime(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=u.n){return;}
 var a=p[id.x];if(a.x.y<0.){atomicAdd(&s[13],1);return;}let fi=conF(fisica(unpack2x16unorm(a.col.z)),u.imp);let q=(a.x+vec3f(MEZZO,0.,MEZZO))*INV;let b=vec3i(floor(q-.5));let w=pesi(q-vec3f(b));
 var v=vec3f(0.);var c0=vec3f(0.);var c1=vec3f(0.);var c2=vec3f(0.);var ro=0.;
 let preso=presa(&a);
 for(var i=0;i<3;i++){for(var j=0;j<3;j++){for(var k=0;k<3;k++){
  let d=vec3i(i,j,k);let g=gv[nodo(b+d)];let pe=w[i].x*w[j].y*w[k].z;let dp=vec3f(b+d)-q;
  v+=g.xyz*pe;ro+=g.w*pe;let z=g.xyz*pe;c0+=z*dp.x;c1+=z*dp.y;c2+=z*dp.z;
 }}}
 let h=4.*INV;c0*=h;c1*=h;c2*=h;
 if(preso>0.){let k=u32(a.i0)-1u;v=mix(v,u.dita[k].v,preso);c0*=1.-preso;c1*=1.-preso;c2*=1.-preso;}
 if(u.muro>.5&&preso<=0.&&a.x.y<${f(PIANO.y)}+DX*1.5){ // attaccato al muro: in corsa scivola, da fermo tiene
  let ad=aderisce(unpack2x16unorm(a.col.z),a.x);let sp=length(v.xz);let k=(ad.x*u.mAttr+ad.y/(1.+sp*sp*1e4))/(1.+sp*sp*400.);
  let t=1./(1.+k*u.dt);v.x*=t;v.z*=t;if(v.y>0.){v.y/=1.+ad.z*(1.-.9*a.danno)*u.dt;}c0*=t;c2*=t;}
 a.v=v;a.x=dentro(a.x+v*u.dt);a.ro=ro;a.c0=c0;a.c1=c1;a.c2=c2;
 // Deformazione elastica: segue il moto e si rilassa verso il riposo con il tempo tau.
 let tr=(c0.x+c1.y+c2.z)/3.;var lm=mat3x3f(c0-vec3f(tr,0.,0.),c1-vec3f(0.,tr,0.),c2-vec3f(0.,0.,tr));
 let gr=max(max(length(lm[0]),length(lm[1])),length(lm[2]))*u.dt;if(gr>.25){lm*=.25/gr;}
 var B=mat3x3f(vec3f(a.bd.x,a.bo.x,a.bo.y),vec3f(a.bo.x,a.bd.y,a.bo.z),vec3f(a.bo.y,a.bo.z,a.bd.z));
 let LB=lm*B;B=B+(LB+transpose(LB))*u.dt;
 let l=legge(a.chim);var ced=0.;var lama=0.; // sotto la spatola e tra le dita la pasta cede: resta dove la si porta
 for(var k=0u;k<4u;k++){let d=u.dita[k];if(d.modo>5.5){if(d.modo<6.5&&max(abs(a.x.x-d.p.x),abs(a.x.z-d.p.z))<d.r+.004){let z=1.-smoothstep(.003,.012,abs(a.x.y-d.p.y-.025)-.025);ced=max(ced,45.*z);let g=a.x.xz-d.p.xz;let t=abs(g-round(g/PG)*PG);lama=z*(1.-smoothstep(DX*1.2,DX*2.4,min(t.x,t.y)));}}
  else if(d.modo>=4.){let an=(d.modo-4.)*6.4;let ax=vec3f(cos(an),0.,sin(an));let q=a.x-d.p;var z=q-ax*clamp(dot(q,ax),-PALAM,PALAM);z.y-=clamp(z.y,0.,PALAH);ced=max(ced,90.*(1.-smoothstep(d.r,d.r+.012,length(z))));}
  else if(d.modo>1.1&&d.modo<1.5){ced=max(ced,30.*(1.-smoothstep(d.r,d.r+.010,length(a.x-d.p))));}}
 if(u.muro>.5){ced+=160.*smoothstep(8.,40.,gr/u.dt)*(1.-smoothstep(.03,.05,a.x.y));} // urto: i legami si rifanno nella forma schiacciata, niente rimbalzo
 let r=exp(-u.dt*(1./(l.y*fi.tau)+ced));
 a.bd=vec3f(1.)+(vec3f(B[0].x,B[1].y,B[2].z)-1.)*r;a.bo=vec3f(B[1].x,B[2].x,B[2].y)*r;
 // Volume: chi si dilata tira a sé i vicini. La memoria svanisce in fretta, così non si accumulano errori.
 a.i1=clamp((a.i1+(1.+a.i1)*tr*3.*u.dt)*exp(-u.dt/TJ),0.,.5);
 let det=a.bd.x*(a.bd.y*a.bd.z-a.bo.z*a.bo.z)-a.bo.x*(a.bo.x*a.bd.z-a.bo.z*a.bo.y)+a.bo.y*(a.bo.x*a.bo.z-a.bd.y*a.bo.y);
 if(det>.05){let z=pow(det,-1./3.);a.bd*=z;a.bo*=z;}else{a.bd=vec3f(1.);a.bo=vec3f(0.);}
 var t=a.bd.x+a.bd.y+a.bd.z;let lim=l.z*fi.lim*(1.-min(.86,2.1*u.carica));
 a.danno=max(a.danno*exp(-u.dt*2.2/(1.+.6*fi.ced)),lama); // tagliata: sul bordo non si riattacca subito, e quasi mai nell'argilla
 let mCede=1./max(fi.ced,1e-6);if(t-3.>mCede){let k=sqrt(mCede/(t-3.));a.bd=vec3f(1.)+(a.bd-1.)*k;a.bo*=k;t=3.+mCede;if(fi.coes<.4){a.danno=max(a.danno,.7);}} // plastico: oltre la soglia scorre e non torna indietro
 if(t>3.+lim){ // legami rotti tutti insieme: strappo
  a.bd=vec3f(1.);a.bo=vec3f(0.);if(a.danno<.3){atomicAdd(&s[0],1);atomicAdd(&s[1],i32(a.x.x*10000.));}a.danno=1.;}
 if((id.x&15u)==0u){let sf=l.x*(t-3.);atomicAdd(&s[2],i32(min(sf,50.)*256.));atomicAdd(&s[3],i32(min(length(lm[0])+length(lm[1])+length(lm[2]),400.)*16.));atomicAdd(&s[4],i32(a.chim*1024.));atomicMax(&s[5],i32(a.x.y*1e5));}
 p[id.x]=a;
}
@compute @workgroup_size(64) fn corpi(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=u.m){return;}
 var a=e[id.x];if(a.r<=0.){return;}
 let q=(a.x+vec3f(MEZZO,0.,MEZZO))*INV;let b=vec3i(floor(q-.5));let w=pesi(q-vec3f(b));
 var v=vec3f(0.);var gr=vec3f(0.);var ro=0.;
 for(var i=0;i<3;i++){for(var j=0;j<3;j++){for(var k=0;k<3;k++){let d=vec3i(i,j,k);let g=gv[nodo(b+d)];let pe=w[i].x*w[j].y*w[k].z;v+=g.xyz*pe;ro+=g.w*pe;gr+=(vec3f(b+d)-q)*g.w*pe;}}}
 let bolla=id.x<${BOLLE}u;
 if(bolla){ // l'aria sale: piano nello slime, in fretta nella colla (Stokes)
  let su=min(.05,2.2*a.r*a.r*1000.*9.81/(9.*max(.3,1000.*u.spinta)));if(u.muro>.5){v.z-=su;}else{v.y+=su;}
  a.v=v;
 }else{a.v=v;}
 a.x+=a.v*u.dt;
 let c=a.x-vec3f(0.,${f(CY)},0.);let l=length(c);if(u.muro>.5){a.x.y=max(a.x.y,${f(PIANO.y)}+a.r);a.x.x=clamp(a.x.x,a.r-${f(MURO.x)},${f(MURO.x)}-a.r);a.x.z=clamp(a.x.z,${f(MURO.su)}+a.r,${f(MURO.mensola)}-a.r);}else if(u.piatto>.5){a.x.y=max(a.x.y,${f(PIANO.y)}+a.r);if(u.piatto>1.5){let b=vec2f(${f(VASCA.x)},${f(VASCA.z)})-a.r;a.x.x=clamp(a.x.x,-b.x,b.x);a.x.z=clamp(a.x.z,-b.y,b.y);}let z=length(a.x.xz);let R=${f(PIANO.r)}-a.r;if(z>R){a.x.x*=R/z;a.x.z*=R/z;}}else if(a.x.y<${f(CIOTOLA.orlo)}&&l>${f(CIOTOLA.R)}-a.r){a.x-=c/l*(l-${f(CIOTOLA.R)}+a.r);}
 a.x=dentro(a.x);if(bolla){a.urto=ro/PIENO;}
 e[id.x]=a;
}`;
// Urti tra perline, una volta per fotogramma: correzione delle posizioni e conteggio dei colpi per il suono.
const URTI = L => COMUNE(L) + `
@group(0) @binding(1) var<storage,read_write> e:array<E>;
@group(0) @binding(2) var<storage,read_write> d:array<vec4f>;
@group(0) @binding(3) var<storage,read_write> s:array<atomic<i32>>;
@compute @workgroup_size(64) fn trova(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=u.m){return;}let a=e[id.x];var z=vec3f(0.);var n=0.;
 if(a.r>0.){for(var i=0u;i<u.m;i++){let b=e[i];let q=a.x-b.x;let R=a.r+b.r;let l2=dot(q,q);
  if(i!=id.x&&b.r>0.&&l2<R*R&&l2>1e-12){let l=sqrt(l2);z+=q/l*(R-l)*.5;n+=1.;
   if(i>id.x&&id.x>=${BOLLE}u){let vn=length(a.v-b.v);if(vn>.012){atomicAdd(&s[6],1);atomicAdd(&s[7],i32(min(vn,1.)*1024.));atomicAdd(&s[12],i32(a.x.x*10000.));}}}}}
 d[id.x]=vec4f(z,n);
}
@compute @workgroup_size(64) fn applica(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=u.m){return;}var a=e[id.x];let z=d[id.x];if(a.r<=0.||z.w<.5){return;}
 a.x=dentro(a.x+z.xyz*min(1.,1.6/z.w));e[id.x]=a;
}`;
const VOLUME = L => COMUNE(L) + `
@group(0) @binding(1) var<storage,read_write> p:array<P>;
@group(0) @binding(2) var<storage,read_write> g:array<atomic<i32>>;
@group(0) @binding(3) var<storage,read_write> a:array<vec4f>;
@group(0) @binding(4) var<storage,read_write> b:array<vec4f>;
@group(0) @binding(5) var<storage,read_write> o:array<u32>;
const N=${L.vx * L.vy * L.vx}u;const F=8192.;
@compute @workgroup_size(64) fn versa(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=u.n){return;}let z=p[id.x];if(z.x.y<0.){return;}let tc=tinta(z.col);let pc=pasta(z.col);let nato=vec3f(f32(bitcast<u32>(z.i2)&1023u),f32((bitcast<u32>(z.i2)>>10u)&1023u),f32((bitcast<u32>(z.i2)>>20u)&1023u))/1023.;let q=(z.x+vec3f(MEZZO,0.,MEZZO))*VINV-.5;let c=vec3i(floor(q-.5));let w=pesi(q-vec3f(c));
 for(var i=0;i<3;i++){for(var j=0;j<3;j++){for(var k=0;k<3;k++){
  let d=c+vec3i(i,j,k);if(any(d<vec3i(0))||any(d>=vec3i(VX,VY,VZ))){continue;}
  let pe=w[i].x*w[j].y*w[k].z*F;let n=cella(d)*10u;
  atomicAdd(&g[n],i32(pe));atomicAdd(&g[n+1u],i32(pe*tc.x));atomicAdd(&g[n+2u],i32(pe*tc.y));atomicAdd(&g[n+3u],i32(pe*tc.z));atomicAdd(&g[n+4u],i32(pe*tc.w));atomicAdd(&g[n+5u],i32(pe*z.chim));
  if(any(pc>vec4f(0.))){atomicAdd(&g[n+6u],i32(pe*pc.x));atomicAdd(&g[n+7u],i32(pe*pc.y));atomicAdd(&g[n+8u],i32(pe*pc.z));atomicAdd(&g[n+9u],i32(pe*pc.w));}
 }}}
 if(pc.x+pc.y>.02){ // grana: il posto di nascita viaggia con la materia, su una maglia larga il doppio
  let h=(z.x+vec3f(MEZZO,0.,MEZZO))*VINV*.5-.5;let b=vec3i(floor(h));let r=h-vec3f(b);
  for(var i=0;i<8;i++){let o=vec3i(i&1,(i>>1u)&1,i>>2u);let d=b+o;if(any(d<vec3i(0))||any(d>=vec3i(VX,VY,VZ)/2)){continue;}
   let e=mix(1.-r,r,vec3f(o));let pe=e.x*e.y*e.z*F;let n=N*10u+u32((d.z*(VY/2)+d.y)*(VX/2)+d.x)*4u;
   atomicAdd(&g[n],i32(pe*nato.x));atomicAdd(&g[n+1u],i32(pe*nato.y));atomicAdd(&g[n+2u],i32(pe*nato.z));atomicAdd(&g[n+3u],i32(pe));}}
}
fn cel(id:vec3u)->u32{return id.x+id.y*65535u*64u;}
@compute @workgroup_size(64) fn legge_(@builtin(global_invocation_id) id:vec3u){
 let n=cel(id);if(n>=N){return;}var r:array<f32,10>;for(var k=0u;k<10u;k++){r[k]=f32(atomicExchange(&g[n*10u+k],0))/F;}
 a[n*3u]=vec4f(r[1],r[2],r[3],r[4]);a[n*3u+2u]=vec4f(r[6],r[7],r[8],r[9]);a[n*3u+1u]=vec4f(r[0]/VPIENO,r[5],0.,0.);
}
fn posto(n:u32)->vec3i{return vec3i(i32(n)%VX,(i32(n)/VX)%VY,i32(n)/(VX*VY));}
fn vic(i:vec3i)->u32{return cella(clamp(i,vec3i(0),vec3i(VX-1,VY-1,VZ-1)));}
@compute @workgroup_size(64) fn sfumaX(@builtin(global_invocation_id) id:vec3u){let n=cel(id);if(n>=N){return;}let i=posto(n);let l=vic(i-vec3i(1,0,0))*3u;let r=vic(i+vec3i(1,0,0))*3u;
 for(var k=0u;k<3u;k++){b[n*3u+k]=.5*a[n*3u+k]+.25*(a[l+k]+a[r+k]);}}
@compute @workgroup_size(64) fn sfumaY(@builtin(global_invocation_id) id:vec3u){let n=cel(id);if(n>=N){return;}let i=posto(n);let l=vic(i-vec3i(0,1,0))*3u;let r=vic(i+vec3i(0,1,0))*3u;
 for(var k=0u;k<3u;k++){a[n*3u+k]=.5*b[n*3u+k]+.25*(b[l+k]+b[r+k]);}}
@compute @workgroup_size(64) fn sfumaZ(@builtin(global_invocation_id) id:vec3u){let n=cel(id);if(n>=N){return;}let i=posto(n);let l=vic(i-vec3i(0,0,1))*3u;let r=vic(i+vec3i(0,0,1))*3u;
 for(var k=0u;k<3u;k++){b[n*3u+k]=.5*a[n*3u+k]+.25*(a[l+k]+a[r+k]);}}
@compute @workgroup_size(64) fn impacca(@builtin(global_invocation_id) id:vec3u){let n=cel(id);if(n>=N){return;}
 if((n&1u)==0u){o[N+n/2u]=pack2x16float(vec2f(b[n*3u+1u].x,b[n*3u+4u].x));}
 let m=b[n*3u+1u].x*VPIENO;let si=m>1e-4;o[n]=pack4x8unorm(select(vec4f(0.),b[n*3u]/max(m,1e-5),si));o[N*3u/2u+n]=pack4x8unorm(select(vec4f(0.),b[n*3u+2u]/max(m,1e-5),si));
 if(n<N/8u){let k=N*10u+n*4u;let e=vec4f(f32(atomicExchange(&g[k],0)),f32(atomicExchange(&g[k+1u],0)),f32(atomicExchange(&g[k+2u],0)),f32(atomicExchange(&g[k+3u],0)))/F;let z=N*5u/2u+n*2u;o[z]=pack2x16float(e.xy);o[z+1u]=pack2x16float(e.zw);}}
// L'attivatore passa alle particelle vicine. Colori e materiali si uniscono solo dove la massa si deforma:
// altrove restano strisce e venature. La mano che impasta unisce tutto quello che ha nel pugno (u.pugno, la media).
@compute @workgroup_size(64) fn sciogli(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=u.n||p[id.x].x.y<0.){return;}let q=vec3i(floor((p[id.x].x+vec3f(MEZZO,0.,MEZZO))*VINV));let n=vic(q)*3u;let m=b[n+1u].x*VPIENO;
 if(m>.05){let z=p[id.x];let mosso=min(1.,max(0.,length(z.c0)+length(z.c1)+length(z.c2)-1.5)/14.);let k=.03*mosso;
  let vic=1.-smoothstep(.016,.036,length(z.x-(u.dita[0].p+u.dita[1].p+u.dita[2].p+u.dita[3].p)*.25));
  // Ricetta: ciò che passa tra i fili della frusta o nella mano prende anche dose e colore dell'insieme.
  let me=select(0.,.0025+.0095*vic,u.tin.x>=0.&&u.pugno.x>=0.);
  p[id.x].chim=mix(mix(z.chim,b[n+1u].y/m,u.scambio),u.z1,me);p[id.x].col=chiudi(mix(mix(tinta(z.col),b[n]/m,k*.4),max(u.tin,vec4f(0.)),me),mix(mix(pasta(z.col),b[n+2u]/m,k),u.pugno,select(0.,.016*vic,u.pugno.x>=0.)));}
}`;

// Brillantini e pagliuzze: ogni scaglia viaggia con una particella dello slime. i3 = tipo, 0 se la particella è nuda.
const BRILLI = L => COMUNE(L).replace('@group(0) @binding(0) var<uniform> u:U;', '') + `
struct Q{c:vec3f,r:f32,n:f32,tipo:f32,quota:f32,seme:f32}
struct F{k:atomic<u32>,a:u32,b:u32,c:u32,d:array<vec4f>}
@group(0) @binding(0) var<uniform> q:Q;@group(0) @binding(1) var<storage,read_write> p:array<P>;@group(0) @binding(2) var<storage,read_write> o:F;
fn caso(x:u32)->f32{var h=x*747796405u+2891336453u;h=((h>>((h>>28u)+4u))^h)*277803737u;return f32((h>>22u)^h)/4294967296.;}
@compute @workgroup_size(64) fn semina(@builtin(global_invocation_id) id:vec3u){if(f32(id.x)>=q.n||p[id.x].x.y<0.){return;}
 let l=length((p[id.x].x-q.c)*vec3f(1.,2.6,1.))/q.r;if(l<1.&&p[id.x].i3<.5&&caso(id.x*31u+u32(q.seme))<q.quota*(1.-l*l)){p[id.x].i3=q.tipo;}
 if(q.r<0.){p[id.x].i3=0.;}}
@compute @workgroup_size(64) fn elenca(@builtin(global_invocation_id) id:vec3u){if(f32(id.x)>=q.n||p[id.x].i3<.5||p[id.x].x.y<0.){return;}
 let k=atomicAdd(&o.k,1u);if(k<${MAX_BRILLI}u){o.d[k]=vec4f(p[id.x].x,f32(id.x)*8.+p[id.x].i3);}}`;

const LAVORI = L => COMUNE(L).replace('@group(0) @binding(0) var<uniform> u:U;', '') + `
@group(0) @binding(0) var<uniform> q:vec4f;@group(0) @binding(1) var<storage,read_write> p:array<P>;@group(0) @binding(2) var<storage,read> l:array<P>;@group(0) @binding(3) var<storage,read_write> k:atomic<u32>;
@compute @workgroup_size(64) fn togli(@builtin(global_invocation_id) id:vec3u){if(f32(id.x)<q.x&&floor(p[id.x].i0)==q.y+1.){p[id.x].x=vec3f(0.,-1.,0.);p[id.x].i0=0.;p[id.x].i3=0.;}}
@compute @workgroup_size(64) fn riempi(@builtin(global_invocation_id) id:vec3u){if(f32(id.x)<q.x&&p[id.x].x.y<0.){let i=atomicAdd(&k,1u);if(f32(i)<q.y){p[id.x]=l[i];}}}
// Dal muro: via quello che sta sotto una quota.
@compute @workgroup_size(64) fn libera(@builtin(global_invocation_id) id:vec3u){if(f32(id.x)<q.x&&p[id.x].x.y>0.&&p[id.x].x.z>q.y){p[id.x].x=vec3f(0.,-1.,0.);p[id.x].i0=0.;p[id.x].i3=0.;}}
// Nella ciotola la massa si raccoglie verso il centro e si alza quanto il fondo; nella vaschetta si stringe.
@compute @workgroup_size(64) fn travasa(@builtin(global_invocation_id) id:vec3u){if(f32(id.x)>=q.x||p[id.x].x.y<0.){return;}
 var x=p[id.x].x;if(q.z>.5){let k=.93*max(abs(x.x),abs(x.z))/max(length(x.xz),1e-5);x.x*=k;x.z*=k;p[id.x].x=x;if(q.y>.5&&q.y<1.5){p[id.x].v=vec3f(0.);return;}}if(q.y>1.5){p[id.x].x=vec3f(clamp(x.x*.76,-.067,.067),min(.125,${f(PIANO.y)}+(x.y-${f(PIANO.y)})*1.5),clamp(x.z*.54,-.047,.047));p[id.x].v=vec3f(0.);return;}let r=length(x.xz);let s=min(r,.066*(1.-exp(-r/.05)))/max(r,1e-5);x.x*=s;x.z*=s;x.y=min(.125,x.y+${f(CY)}-sqrt(${f((CIOTOLA.R - 0.002) ** 2)}-r*r*s*s)-${f(PIANO.y)});p[id.x].x=x;p[id.x].v=vec3f(0.);}`;
// Impatto sul muro: la spinta di lato non è uguale in tutte le direzioni, così nascono i bracci dello schizzo.
const MAX_BRACCI = 12, SCHIZZO = L => COMUNE(L).replace('@group(0) @binding(0) var<uniform> u:U;', '') + `
struct S{c:vec2f,r:f32,forza:f32,n:f32,danno:f32,k:f32,z:f32,b:array<vec4f,${MAX_BRACCI}>}
@group(0) @binding(0) var<uniform> q:S;@group(0) @binding(1) var<storage,read_write> p:array<P>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){if(f32(id.x)>=q.n||p[id.x].x.y<0.||p[id.x].v.y>-.25){return;}
 let d=p[id.x].x.xz-q.c;let l=length(d);if(l>q.r*1.8){return;}let e=d/max(l,1e-5);var g=.45;
 for(var i=0u;i<u32(q.k);i++){let b=q.b[i];g+=b.w*smoothstep(b.z,1.,dot(e,b.xy));}
 let s=q.forza*min(1.3,l/q.r)*g;p[id.x].v.x+=e.x*s;p[id.x].v.z+=e.y*s;p[id.x].danno=max(p[id.x].danno,q.danno);}`;
const ZERO = [0, 0, 0, 0], FERMO = [-1, 0, 0, 0], UNO = [1, 1, 1, 1];

export class SimGPU {
  static async crea(livello = 'alto', prove = {}) {
    const ad = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
    if (!ad || ad.limits.maxStorageBuffersPerShaderStage < 6) return null;
    const dev = await ad.requestDevice(), s = new SimGPU();
    s.dev = dev; s.nome = 'WebGPU'; s.livello = livello; s.L = { ...LIVELLI[livello], ...prove };
    dev.pushErrorScope('validation');
    await s.prepara();
    const err = await dev.popErrorScope();
    if (err) throw new Error(err.message);
    dev.addEventListener('uncapturederror', e => console.error('WebGPU: ' + e.error.message));
    dev.lost.then(i => { if (i.reason !== 'destroyed') { s.persa = true; s.alPerso?.(i); } });
    return s;
  }
  async prepara() {
    const { dev, L } = this, B = GPUBufferUsage, celle = L.vx * L.vy * L.vx, nodi = L.nx * L.ny * L.nx;
    this.celle = celle; this.nodi = nodi;
    this.max = Math.round(VOLUME_MAX * 1.02 / L.passo ** 3); this.maxCorpi = BOLLE + L.perline;
    this.n = 0; this.m = BOLLE; this.carica = 0; this.dose = 0;
    const buf = (size, usage = B.STORAGE | B.COPY_DST | B.COPY_SRC) => dev.createBuffer({ size, usage });
    this.bP = buf(this.max * 128); this.bG = buf(nodi * 16); this.bV = buf(nodi * 16); this.bE = buf(this.maxCorpi * 32); this.bD = buf(this.maxCorpi * 16);
    this.bS = buf(64); this.bVg = buf(celle * 42); this.bA = buf(celle * 48); this.bB = buf(celle * 48); this.dO = celle * 11; this.bO = buf(this.dO);
    this.PASSI = 64; this.bU = buf(512 * this.PASSI, B.UNIFORM | B.COPY_DST);
    this.dimLettura = this.dO + this.maxCorpi * 32 + 64 + 16 + MAX_BRILLI * 16; this.bF = buf(16 + MAX_BRILLI * 16); this.bQ = buf(32, B.UNIFORM | B.COPY_DST); this.brilla = false; this.piatto = 0;
    this.letture = Array.from({ length: 3 }, () => ({ b: buf(this.dimLettura, B.MAP_READ | B.COPY_DST), libera: true }));
    const mod = (code, label) => dev.createShaderModule({ code, label });
    const m1 = mod(P2G(L), 'p2g'), m2 = mod(GRIGLIA(L), 'griglia'), m3 = mod(G2P(L), 'g2p'), m4 = mod(URTI(L), 'urti'), m5 = mod(VOLUME(L), 'volume');
    const strati = (...tipi) => dev.createBindGroupLayout({ entries: [{ binding: 0, visibility: 4, buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: 96 + DITA * 32 + MAX_GIOCHI * (SFERE + 1) * 16 } }, ...tipi.map((t, i) => ({ binding: i + 1, visibility: 4, buffer: { type: t ? 'storage' : 'read-only-storage' } }))] });
    const gruppo = (l, ...b) => dev.createBindGroup({ layout: l, entries: [{ binding: 0, resource: { buffer: this.bU, size: 512 } }, ...b.map((buffer, i) => ({ binding: i + 1, resource: { buffer } }))] });
    const l1 = strati(0, 1, 0), l2 = strati(1, 1, 1, 0), l3 = strati(1, 0, 1, 1), l4 = strati(1, 1, 1), l5 = strati(1, 1, 1, 1, 1);
    this.g1 = gruppo(l1, this.bP, this.bG, this.bE); this.g2 = gruppo(l2, this.bG, this.bV, this.bS, this.bE); this.g3 = gruppo(l3, this.bP, this.bV, this.bS, this.bE);
    this.g4 = gruppo(l4, this.bE, this.bD, this.bS); this.g5 = gruppo(l5, this.bP, this.bVg, this.bA, this.bB, this.bO); this.g5b = gruppo(l5, this.bP, this.bVg, this.bB, this.bA, this.bO);
    const pipe = (l, module, entryPoint) => dev.createComputePipelineAsync({ layout: dev.createPipelineLayout({ bindGroupLayouts: [l] }), compute: { module, entryPoint } });
    [this.k1, this.k1e, this.k2, this.k3, this.k3e, this.k4, this.k4a, ...this.k5] = await Promise.all([pipe(l1, m1, 'slime'), pipe(l1, m1, 'corpi'), pipe(l2, m2, 'main'), pipe(l3, m3, 'slime'), pipe(l3, m3, 'corpi'), pipe(l4, m4, 'trova'), pipe(l4, m4, 'applica'),
      ...['versa', 'legge_', 'sfumaX', 'sfumaY', 'sfumaZ', 'impacca', 'sciogli'].map(e => pipe(l5, m5, e))]);
  }
  vuota() { this.brilla = false; this.n = 0; this.liberi = 0; this.inViaggio = 0; this.m = BOLLE; this.carica = 0; this.dev.queue.writeBuffer(this.bE, 0, new Float32Array(this.maxCorpi * 8)); this.dev.queue.writeBuffer(this.bG, 0, new Float32Array(this.nodi * 4)); this.epoca = (this.epoca || 0) + 1; }
  // Solco lungo il segmento a-b: lo stecco porta via quasi tutto quello che scava e lascia un poco di bordo. Intorno la massa perde la memoria elastica, così il solco non si richiude di scatto.
  incidi(a, b, w, alt, fondo) {
    if (!this.kIncidi) this.kIncidi = this.dev.createComputePipeline({ layout: 'auto', compute: { module: this.dev.createShaderModule({ label: 'incidi', code: COMUNE(this.L).replace('@group(0) @binding(0) var<uniform> u:U;', '') + `
struct I{a:vec2f,b:vec2f,w:f32,alt:f32,giu:f32,n:f32}
@group(0) @binding(0) var<uniform> q:I;@group(0) @binding(1) var<storage,read_write> p:array<P>;
fn caso(x:u32)->f32{var h=x*747796405u+2891336453u;h=((h>>((h>>28u)+4u))^h)*277803737u;return f32((h>>22u)^h)/4294967296.;}
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){if(f32(id.x)>=q.n||p[id.x].x.y<0.){return;}
 let x=p[id.x].x;let d=q.b-q.a;let t=clamp(dot(x.xz-q.a,d)/max(dot(d,d),1e-12),0.,1.);let e=x.xz-q.a-d*t;let l=length(e);if(l>q.w*1.7||x.y>q.alt+.02){return;}
 p[id.x].bd=vec3f(1.);p[id.x].bo=vec3f(0.);if(l>=q.w||x.y<mix(q.giu,q.alt,pow(l/q.w,6.))){return;}
 let z=select(vec2f(1.,0.),e/l,l>1e-5);let c=caso(id.x);if(c>.22){p[id.x].x.y=-1.;p[id.x].i0=0.;p[id.x].i3=0.;return;}let f=q.w*(1.15+2.5*c);p[id.x].x=vec3f(x.x-e.x+z.x*f,q.alt+.0004,x.z-e.y+z.y*f);p[id.x].v=vec3f(0.);}` }), entryPoint: 'main' } });
    this.inViaggio = 4; const { dev } = this, u = dev.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }); dev.queue.writeBuffer(u, 0, new Float32Array([...a, ...b, w, alt, fondo, this.n]));
    const enc = dev.createCommandEncoder(), c = enc.beginComputePass(); c.setPipeline(this.kIncidi); c.setBindGroup(0, dev.createBindGroup({ layout: this.kIncidi.getBindGroupLayout(0), entries: [u, this.bP].map((buffer, binding) => ({ binding, resource: { buffer } })) })); c.dispatchWorkgroups(Math.ceil(this.n / 64)); c.end(); dev.queue.submit([enc.finish()]);
  }
  // Copie della massa prima di ogni tratto, per annullarlo. Le bolle d'aria non si copiano: le segue il gioco.
  ricorda() {
    const { dev } = this, k = this.copie ||= [], f = k.length >= 6 ? k.shift() : { b: dev.createBuffer({ size: this.max * 128, usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST }), e: dev.createBuffer({ size: this.maxCorpi * 32, usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST }) }, enc = dev.createCommandEncoder();
    if (this.n) enc.copyBufferToBuffer(this.bP, 0, f.b, 0, this.n * 128); enc.copyBufferToBuffer(this.bE, 0, f.e, 0, this.maxCorpi * 32); dev.queue.submit([enc.finish()]); k.push(Object.assign(f, { n: this.n, m: this.m, liberi: this.liberi || 0, brilla: this.brilla })); return k.length;
  }
  scorda(tutto) { const k = this.copie || []; do { const f = k.pop(); f?.b.destroy(); f?.e.destroy(); } while (tutto && k.length); return k.length; }
  ritorna() {
    const f = this.copie?.at(-1); if (!f) return 0; const enc = this.dev.createCommandEncoder(); if (f.n) enc.copyBufferToBuffer(f.b, 0, this.bP, 0, f.n * 128); enc.copyBufferToBuffer(f.e, BOLLE * 32, this.bE, BOLLE * 32, (this.maxCorpi - BOLLE) * 32); this.dev.queue.submit([enc.finish()]);
    this.n = f.n; this.m = f.m; this.liberi = f.liberi; this.brilla = f.brilla; this.inViaggio = 0; this.epoca = (this.epoca || 0) + 1; return this.scorda();
  }
  // lista: [{x,y,z,vx,vy,vz,chim,col:[r,g,b,bianco],pasta:[argilla,neve,metallo,cangiante],brillo}]. Restituisce quante sono entrate.
  // Finiti i posti nuovi si riusano le particelle tolte con il cucchiaio.
  aggiungi(lista) {
    const k = Math.min(lista.length, this.max - this.n), j = Math.min(lista.length - k, this.liberi || 0); if (k + j <= 0) return 0;
    const d = new Float32Array((k + j) * 32), I = new Uint32Array(d.buffer), q16 = (a, b) => Math.round(Math.min(1, a) * 65535) | Math.round(Math.min(1, b) * 65535) << 16, sparso = () => (Math.random() - 0.5) * 0.026, dieci = v => Math.max(0, Math.min(1023, Math.round(v * 1023)));
    for (let i = 0; i < k + j; i++) {
      const q = lista[i], o = i * 32, m = q.pasta || ZERO; d.set([q.x, q.y, q.z, q.chim || 0, q.vx || 0, q.vy || 0, q.vz || 0, 0], o); d[o + 11] = 1; d.set([1, 1, 1], o + 20); d[o + 27] = q.brillo || 0; if (q.brillo) this.preparaBrilli();
      I[o + 23] = dieci(q.x / LATO + 0.5 + sparso()) | dieci(q.y / LATO + sparso()) << 10 | dieci(q.z / LATO + 0.5 + sparso()) << 20; I[o + 28] = q16(q.col[0], q.col[1]); I[o + 29] = q16(q.col[2], q.col[3]); I[o + 30] = q16(m[0], m[1]); I[o + 31] = q16(m[2], m[3]);
    }
    if (k > 0) { this.dev.queue.writeBuffer(this.bP, this.n * 128, d, 0, k * 32); this.n += k; }
    if (j > 0) { this.dev.queue.writeBuffer(this.bN ||= this.dev.createBuffer({ size: 6000 * 128, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST }), 0, d, k * 32, Math.min(6000, j) * 32); this.lavora('riempi', Math.min(6000, j)); this.liberi -= j; this.inViaggio = 4; }
    return k + j;
  }
  // Lavori rari su tutte le particelle: togliere quelle in mano al dito k, rimetterle in gioco, portare la massa nella ciotola.
  lavora(cosa, v = 0, w = 0) {
    const { dev } = this;
    if (!this.lL) {
      const e = (binding, type) => ({ binding, visibility: 4, buffer: { type } }), module = dev.createShaderModule({ code: LAVORI(this.L) }), l = this.lL = dev.createBindGroupLayout({ entries: [e(0, 'uniform'), e(1, 'storage'), e(2, 'read-only-storage'), e(3, 'storage')] }), layout = dev.createPipelineLayout({ bindGroupLayouts: [l] });
      this.kL = Object.fromEntries(['togli', 'libera', 'riempi', 'travasa'].map(n => [n, dev.createComputePipeline({ layout, compute: { module, entryPoint: n } })]));
    }
    const u = dev.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }), k = dev.createBuffer({ size: 16, usage: GPUBufferUsage.STORAGE }); dev.queue.writeBuffer(u, 0, new Float32Array([this.n, v, w, 0]));
    this.bN ||= dev.createBuffer({ size: 6000 * 128, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    const enc = dev.createCommandEncoder(), c = enc.beginComputePass(); c.setPipeline(this.kL[cosa]); c.setBindGroup(0, dev.createBindGroup({ layout: this.lL, entries: [u, this.bP, this.bN, k].map((buffer, binding) => ({ binding, resource: { buffer } })) })); c.dispatchWorkgroups(Math.ceil(this.n / 64)); c.end(); dev.queue.submit([enc.finish()]);
  }
  togli(dito) { this.lavora('togli', dito); this.inViaggio = 4; }
  libera(sotto) { this.lavora('libera', sotto); this.inViaggio = 4; }
  travasa(dove = 0, daMuro = false) { this.lavora('travasa', dove, +daMuro); }
  // braccia: [[cos, sin, larghezza, forza]]
  schizzo({ x, z, r, forza, danno, braccia }) {
    const { dev } = this; this.kSchizzo ||= dev.createComputePipeline({ layout: 'auto', compute: { module: dev.createShaderModule({ code: SCHIZZO(this.L), label: 'schizzo' }), entryPoint: 'main' } });
    const b = dev.createBuffer({ size: 32 + MAX_BRACCI * 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }), d = new Float32Array(8 + MAX_BRACCI * 4), k = Math.min(MAX_BRACCI, braccia.length); d.set([x, z, r, forza, this.n, danno, k, 0]); braccia.slice(0, k).forEach((q, i) => d.set(q, 8 + i * 4)); dev.queue.writeBuffer(b, 0, d);
    const enc = dev.createCommandEncoder(), c = enc.beginComputePass(); c.setPipeline(this.kSchizzo); c.setBindGroup(0, dev.createBindGroup({ layout: this.kSchizzo.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: b } }, { binding: 1, resource: { buffer: this.bP } }] })); c.dispatchWorkgroups(Math.ceil(this.n / 64)); c.end(); dev.queue.submit([enc.finish()]);
  }
  perlina(x, y, z, r = RAGGIO_PERLINA, v = [0, -0.3, 0]) { if (this.m >= this.maxCorpi) return -1; this.dev.queue.writeBuffer(this.bE, this.m * 32, new Float32Array([x, y, z, r, ...v, 0])); return this.m++; }
  bolla(k, x, y, z, r) { this.dev.queue.writeBuffer(this.bE, k * 32, new Float32Array([x, y, z, r, 0, 0, 0, 1])); }
  preparaBrilli() {
    this.brilla = true; if (!this.kSemina) { const module = this.dev.createShaderModule({ code: BRILLI(this.L) }), e = (binding, type) => ({ binding, visibility: 4, buffer: { type } }); const l = this.dev.createBindGroupLayout({ entries: [e(0, 'uniform'), e(1, 'storage'), e(2, 'storage')] }), layout = this.dev.createPipelineLayout({ bindGroupLayouts: [l] }); this.lF = l; this.kSemina = this.dev.createComputePipeline({ layout, compute: { module, entryPoint: 'semina' } }); this.kElenca = this.dev.createComputePipeline({ layout, compute: { module, entryPoint: 'elenca' } }); this.gF = this.dev.createBindGroup({ layout: this.lF, entries: [this.bQ, this.bP, this.bF].map((buffer, binding) => ({ binding, resource: { buffer } })) }); }
  }
  brillantini(x, y, z, r, tipo, quota) {
    this.preparaBrilli(); const enc = this.dev.createCommandEncoder(), c = enc.beginComputePass(); this.dev.queue.writeBuffer(this.bQ, 0, new Float32Array([x, y, z, r, this.n, tipo, quota, Math.random() * 1e6 | 0]));
    c.setPipeline(this.kSemina); c.setBindGroup(0, this.gF); c.dispatchWorkgroups(Math.ceil(this.n / 64)); c.end(); this.dev.queue.submit([enc.finish()]);
  }
  // Goccia di attivatore o pigmento: tocca le particelle entro r. Il lavoro si accoda alla prossima esecuzione.
  goccia(x, y, z, r, chim, col, forza = 1) {
    if (!this.kGoccia) {
      const code = COMUNE(this.L).replace('@group(0) @binding(0) var<uniform> u:U;', '') + `
struct G{c:vec3f,r:f32,col:vec4f,chim:f32,n:f32,forza:f32,z:f32}
@group(0) @binding(0) var<uniform> q:G;@group(0) @binding(1) var<storage,read_write> p:array<P>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){if(f32(id.x)>=q.n||p[id.x].x.y<0.){return;}let l=length(p[id.x].x-q.c)/q.r;if(l<1.){let w=(1.-l*l)*(1.-l*l);p[id.x].chim=max(p[id.x].chim,min(3.,p[id.x].chim+q.chim*w));let t=tinta(p[id.x].col);p[id.x].col=chiudi(mix(t,vec4f(q.col.rgb,max(t.w,q.col.w)),min(1.,w*q.forza)),pasta(p[id.x].col));}}`;
      this.kGoccia = this.dev.createComputePipeline({ layout: 'auto', compute: { module: this.dev.createShaderModule({ code }), entryPoint: 'main' } });
    }
    const b = this.dev.createBuffer({ size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.dev.queue.writeBuffer(b, 0, new Float32Array([x, y, z, r, ...col, chim, this.n, forza, 0]));
    const enc = this.dev.createCommandEncoder(), c = enc.beginComputePass();
    c.setPipeline(this.kGoccia); c.setBindGroup(0, this.dev.createBindGroup({ layout: this.kGoccia.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: b } }, { binding: 1, resource: { buffer: this.bP } }] }));
    c.dispatchWorkgroups(Math.ceil(this.n / 64)); c.end(); this.dev.queue.submit([enc.finish()]);
  }
  // Un fotogramma. dita: [{x,y,z,r,vx,vy,vz,modo}] con posizione all'inizio del fotogramma. Quando i dati sono pronti chiama ricevi().
  passo(dt, dita, ricevi) {
    const let_ = this.letture.find(l => l.libera); if (!let_ || this.persa) return false;
    const { dev, L } = this, k = Math.max(1, Math.min(this.PASSI, Math.round(dt / L.dt))), h = dt / k;
    const u = new ArrayBuffer(512 * k), F = new Float32Array(u), I = new Uint32Array(u);
    for (let i = 0; i < k; i++) {
      const o = i * 128; I[o] = this.n; I[o + 1] = this.m;
      F.set([h, this.carica, this.colla ?? 1, i * h, this.scambio ?? 0.03, this.spinta ?? 0.4, this.piatto ? +this.piatto : 0, this.attrito ?? 1, this.doseR || 0, +this.muro || 0, ...(this.pugno || FERMO)], o + 2);
      F.set(this.imp || UNO, o + 48); F.set(this.tin || FERMO, o + 52); this.giochi?.forEach((g, j) => { g.s.forEach((q, n) => F.set(q, o + 56 + (j * SFERE + n) * 4)); F.set(g.v, o + 56 + (MAX_GIOCHI * SFERE + j) * 4); });
      dita.slice(0, DITA).forEach((d, j) => F.set([d.x, d.y, d.z, d.r, d.vx, d.vy, d.vz, d.modo], o + 16 + j * 8));
    }
    dev.queue.writeBuffer(this.bU, 0, u);
    const enc = dev.createCommandEncoder(); enc.clearBuffer(this.bS); if (this.brilla) { enc.clearBuffer(this.bF, 0, 16); dev.queue.writeBuffer(this.bQ, 16, new Float32Array([this.n])); }
    const c = enc.beginComputePass(), wp = Math.ceil(this.n / 64), we = Math.ceil(this.m / 64), lancia = (p, g, o, x, y = 1) => { c.setPipeline(p); c.setBindGroup(0, g, [o]); c.dispatchWorkgroups(x, y); };
    const tanti = n => { const w = Math.ceil(n / 64); return w <= 65535 ? [w, 1] : [65535, Math.ceil(w / 65535)]; };
    for (let i = 0; i < k; i++) {
      const o = i * 512;
      if (wp) lancia(this.k1, this.g1, o, wp); lancia(this.k1e, this.g1, o, we); lancia(this.k2, this.g2, o, ...tanti(this.nodi));
      if (wp) lancia(this.k3, this.g3, o, wp); lancia(this.k3e, this.g3, o, we);
      if (this.m > BOLLE + 1 && (i === k - 1 || i === k >> 1)) { lancia(this.k4, this.g4, o, we); lancia(this.k4a, this.g4, o, we); }
    }
    const [versa, legge, sx, sy, sz, imp, sci] = this.k5, w = tanti(this.celle);
    if (wp) lancia(versa, this.g5, 0, wp);
    for (const q of [legge, sx, sy, sz]) lancia(q, this.g5, 0, ...w);
    for (const q of [sx, sy, sz, imp]) lancia(q, this.g5b, 0, ...w); // seconda sfumatura a ruoli scambiati, senza copiare
    if (wp) lancia(sci, this.g5b, 0, wp);
    if (this.brilla && wp) { c.setPipeline(this.kElenca); c.setBindGroup(0, this.gF); c.dispatchWorkgroups(wp); }
    c.end();
    const cel = this.celle, dO = this.dO, { b } = let_, nc = this.m;
    enc.copyBufferToBuffer(this.bO, 0, b, 0, dO); enc.copyBufferToBuffer(this.bE, 0, b, dO, this.maxCorpi * 32); enc.copyBufferToBuffer(this.bS, 0, b, dO + this.maxCorpi * 32, 64); const oF = dO + this.maxCorpi * 32 + 64, brilla = this.brilla; if (brilla) enc.copyBufferToBuffer(this.bF, 0, b, oF, 16 + MAX_BRILLI * 16);
    dev.queue.submit([enc.finish()]);
    let_.libera = false; const t0 = performance.now(), ep = this.epoca, n = this.n;
    b.mapAsync(GPUMapMode.READ).then(() => {
      const r = b.getMappedRange(); this.ms = performance.now() - t0; if (ep === this.epoca && !this.inViaggio) this.liberi = Math.round(new Int32Array(r, dO + this.maxCorpi * 32, 16)[13] / k); if (this.inViaggio) this.inViaggio--;
      if (ep === this.epoca) ricevi({ vx: L.vx, vy: L.vy, vz: L.vx, colore: new Uint8Array(r, 0, cel * 4), densita: new Uint16Array(r, cel * 4, cel), pasta: new Uint8Array(r, cel * 6, cel * 4), nascita: new Uint16Array(r, cel * 10, cel / 2), corpi: new Float32Array(r, dO, this.maxCorpi * 8), m: nc, n, brilli: brilla ? new Float32Array(r, oF + 16, Math.min(MAX_BRILLI, new Uint32Array(r, oF, 1)[0]) * 4) : null, stat: leggiStat(new Int32Array(r, dO + this.maxCorpi * 32, 16), k, n), dt });
      b.unmap(); let_.libera = true;
    }).catch(() => { let_.libera = true; });
    return true;
  }
  distruggi() { this.dev.destroy(); }
}
// Dai contatori interi alle grandezze usate dal suono.
export function leggiStat(s, k, n) {
  const campione = Math.max(1, n / 16) * k;
  return { strappi: s[0], xStrappo: s[0] ? s[1] / s[0] / 1e4 : 0, tensione: s[2] / 256 / campione, moto: s[3] / 16 / campione, dose: s[4] / 1024 / campione * n / Math.max(1, n - s[13] / k), cima: s[5] / 1e5, urti: s[6], forzaUrti: s[6] ? s[7] / s[6] / 1024 : 0, xUrti: s[6] ? s[12] / s[6] / 1e4 : 0, dita: [0, 1, 2, 3].map(i => s[8 + i] / 4096 / k) };
}
