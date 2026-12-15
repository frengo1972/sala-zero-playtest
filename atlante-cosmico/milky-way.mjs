// Modello morfologico illustrativo, non un catalogo di stelle né una simulazione N-body.
// Unità: raggio del disco (52.000 anni luce). NASA/WISE ed ESO/VVV:
// https://www.jpl.nasa.gov/news/x-marks-the-spot-for-milky-way-formation/
// https://www.eso.org/public/news/eso1339/
export const MILKY_WAY = Object.freeze({barAngle:27*Math.PI/180, diskScale:.17});

export function sampleMilkyWay(random) {
 const gaussian=()=>Math.sqrt(-2*Math.log(Math.max(1e-12,random())))*Math.cos(2*Math.PI*random());
 const component=random();let x,y,z,population;
 if(component<.15){
  population='bulge';
  // Volume ellissoidale: niente singolarità cilindrica r→0 con altezza costante.
  // Spessore dolcemente maggiore ai lati del centro: accenno box/peanut,
  // senza disegnare una X artificiale. Parametri scelti per la visualizzazione.
  x=gaussian()*.09;y=gaussian()*.045;
  const height=.018+.014*Math.exp(-(((Math.abs(x)-.075)/.045)**2));
  z=gaussian()*height;
 }else if(component<.25){
  population='bar';x=gaussian()*.15;y=gaussian()*.035;z=gaussian()*.011;
 }else{
  population='disk';let r;
  // PDF radiale r exp(-r/h): rigetto al bordo, nessun anello di punti clampati.
  do{r=-MILKY_WAY.diskScale*Math.log(Math.max(1e-12,random()*random()));}while(r>.98);
  let a=random()*Math.PI*2;
  if(random()<.45&&r>.18)a=Math.floor(random()*4)*Math.PI/2+Math.log(r)*2.7+gaussian()*.18;
  x=r*Math.cos(a);y=r*Math.sin(a);z=gaussian()*.010*(1+r);
  return {x,y,z,population};
 }
 const c=Math.cos(MILKY_WAY.barAngle),s=Math.sin(MILKY_WAY.barAngle);
 return {x:c*x-s*y,y:s*x+c*y,z,population};
}
