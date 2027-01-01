// Stime storiche di sommità, in km sul suolo. I tempi privi di misura
// sono scelte di interpolazione per l'animazione. Fonti e limiti nella guida.
export const RAGGIO=6371;
export const rif=[
 {inizio:.58, cima:12,tempo:1500,nota:'Hiroshima · ≈12 km fra 20 e 30 min',lat:34.4,lon:132.5},
 {inizio:.50,cima:12,tempo:720,nota:'Nagasaki · ≈12 km a 12 min',lat:32.75,lon:129.9},
 {inizio:4,cima:67,tempo:600,nota:'Bomba Zar · ≈67 km al culmine, tempo indicativo',lat:73.8,lon:55},
 {inizio:0,cima:2.31648,tempo:60,nota:'Baker · ≈1,25 km a 10 s e 2,32 km a 60 s',lat:11.6,lon:165.4},
 {inizio:0,cima:3.6576,tempo:360,nota:'Sedan · cupola ≈91 m a 3 s, nube ≈3,66 km al culmine',lat:37.2,lon:-116},
 {inizio:0,tempo:600,nota:'Scenario libero · curva illustrativa',lat:40.7,lon:-74}
];
const limita=x=>Math.min(1,Math.max(0,x));
const curva=(u,tau)=>-Math.expm1(-limita(u)*tau)/-Math.expm1(-tau);
export function profilo(i,t,modo,q,scala,paese){
 const d=rif[i],libero=i===5, a=Math.max(0,t);
 const h0=libero?(modo===0?q*1.6:0):d.inizio;
 let H,R,op=1,caldo=0;
 const fattore=libero?scala/1.1:1;
 if(modo===2){
  // Due segmenti sulle osservazioni NPS della colonna e della nube insieme.
  H=(a<=10?1.24968*curva(a/10,.9):1.24968+1.0668*curva((a-10)/50,3))*fattore;
  R=H*(.49+.16*Math.exp(-a/6));op=Math.exp(-Math.max(0,a-60)/85);
 }else if(modo===3){
  H=(a<=3?.09144*curva(a/3,.35):.09144+(3.6576-.09144)*curva((a-3)/357,5))*fattore;
  R=H*(.64+.53*Math.exp(-a/7));op=Math.exp(-Math.max(0,a-340)/440);
 }else{
  const max=libero?12*fattore:d.cima;
  // Raccordo regolare fra crescita rapida e avvicinamento all'altezza di riferimento.
  const u=limita(a/d.tempo), f=curva(u,i===0?8:4);
  H=h0+(max-h0)*(.72*f+.28*Math.sqrt(f));
  R=(H-h0)*(.44+.24*Math.exp(-a/8)+.09*u);
  caldo=1.6*Math.exp(-a/(i===2?10:4.8))*limita(a/.06);
  op=Math.exp(-Math.max(0,a-d.tempo)/1000);
 }
 if(libero&&modo>=2){
  const k=1-limita((q-.48)/.52);H*=k;R*=k;op*=k;
 }
 const site=libero?[d,rif[1],rif[3],rif[4]][paese]:d;
 const base=modo===2?.22:modo===3?.79:.60;
 return {H:t<=0?0:H,R:t<=0?0:R,Y:Math.max(0,H-R*base),caldo,op,h0,site,nota:d.nota};
}
// Distanza obliqua a quota fissa.
// Elevazione dell’osservatore rispetto al piano tangente.
export function distanza(alt,el){
 const b=RAGGIO*Math.sin(el);
 return (2*RAGGIO*alt+alt*alt)/(Math.sqrt(b*b+2*RAGGIO*alt+alt*alt)+b);
}
