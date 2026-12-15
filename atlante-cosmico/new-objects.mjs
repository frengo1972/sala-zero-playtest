import {AU,DEG,ecliptic} from './physics.mjs?v=0.1.0-2';
export {COMETS} from './comet-data.mjs?v=0.1.11';
export function eccentricAnomaly(m,e){m=((m+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;let lo=-Math.PI,hi=Math.PI,E=m;for(let i=0;i<32;i++){const f=E-e*Math.sin(E)-m;if(Math.abs(f)<1e-13)break;if(f>0)hi=E;else lo=E;const next=E-f/(1-e*Math.cos(E));E=next>lo&&next<hi?next:(lo+hi)/2}return E}
export function cometPosition(c,jd,mean=null){const E=eccentricAnomaly((mean??(c.M+c.n*(jd-c.epochJD)))*DEG,c.e),x=c.a*(Math.cos(E)-c.e),y=c.a*Math.sqrt(1-c.e*c.e)*Math.sin(E),w=c.peri*DEG,n=c.node*DEG,i=c.i*DEG;return ecliptic((Math.cos(w)*Math.cos(n)-Math.sin(w)*Math.sin(n)*Math.cos(i))*x+(-Math.sin(w)*Math.cos(n)-Math.cos(w)*Math.sin(n)*Math.cos(i))*y,(Math.cos(w)*Math.sin(n)+Math.sin(w)*Math.cos(n)*Math.cos(i))*x+(-Math.sin(w)*Math.sin(n)+Math.cos(w)*Math.cos(n)*Math.cos(i))*y,Math.sin(w)*Math.sin(i)*x+Math.cos(w)*Math.sin(i)*y).map(v=>v*AU)}
export function cometActivity(distanceAU){return Math.min(1,Math.max(0,(4-distanceAU)/3))**2}
export const NEBULAE=[
 {id:'m42',name:'Orione · M42',ra:5+35/60+16.8/3600,dec:-(5+23/60+15/3600),distance:1500,radius:12,color:0xdf8aa0,source:'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-42/',desc:'Regione di formazione stellare in Orione, a circa 1.500 anni luce (valore divulgativo NASA).'},
 {id:'m1',name:'Granchio · M1',ra:5+34/60+31.8/3600,dec:22+1/60+3/3600,distance:6500,radius:3,color:0xda9678,source:'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-1/',desc:'Resto della supernova osservata nel 1054, nel Toro, con una pulsar al centro. Distanza indicativa NASA: 6.500 anni luce; estensione circa 6 anni luce.'}
];
// Particelle di gas illustrative: non singole stelle né tomografia NASA.
export function nebulaSamples(id,count=7000){let seed=id==='m1'?713:429;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296},normal=()=>Math.sqrt(-2*Math.log(Math.max(1e-9,random())))*Math.cos(2*Math.PI*random());const positions=[],colors=[];
 for(let k=0;k<count;k++){const a=random()*2*Math.PI,z=random()*2-1,q=Math.sqrt(1-z*z);let r,x,y,Z;
  if(id==='m1'){r=.62+random()*.23+.065*Math.sin(a*19+z*13);x=r*q*Math.cos(a);y=.7*r*q*Math.sin(a);Z=.85*r*z}
  else{r=Math.cbrt(random())*(.62+.23*Math.sin(a*3+z*2));x=r*q*Math.cos(a);y=r*q*Math.sin(a);Z=.42*r*z+.12*Math.sin(a*2);x+=.08*normal()}
  positions.push(x,y,Z);const filament=id==='m1'&&Math.sin(a*19+z*13)>.15;colors.push(...(id==='m1'?(filament?[.75,.25,.12]:[.12,.34,.48]):[.48+.2*random(),.17+.14*random(),.32+.15*random()]));
 }
 return {positions,colors};
}
