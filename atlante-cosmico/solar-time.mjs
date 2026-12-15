import {LY_KM,DEG,ecliptic,orbit} from './physics.mjs?v=0.1.0-2';
export const DAY=86400;
export const SCENE_EPOCH=Date.UTC(2026,11,14,12);
export const JPL_INTERVAL_END_SECONDS=(Date.UTC(2050,0,1)-SCENE_EPOCH)/1000;
const TAU=Math.PI*2;
export const centuriesAt=seconds=>((SCENE_EPOCH/86400000+2440587.5-2451545)+seconds/DAY)/36525;
// Demonstration orbit, not a phase-accurate Moon ephemeris.
export function moonOffset(seconds){
 const t=(seconds/(27.321661*DAY)%1)*TAU,r=384400/LY_KM,i=5.145*DEG;
 return ecliptic(r*Math.cos(t),r*Math.sin(t)*Math.cos(i),r*Math.sin(t)*Math.sin(i));
}
// Sidereal turn rate; longitude zero at start is illustrative.
export const earthSpin=seconds=>(seconds/86164.0905%1)*TAU;

// Approximate sidereal rates: NASA planetary facts, rounded. Pole directions except
// Earth and the schematic Moon are illustrative rather than an IAU orientation solution.
const spinHours={sun:25.38*24,mercury:1407.6,venus:-5832.5,mars:24.6,jupiter:9.9,saturn:10.7,uranus:-17.2,neptune:16.1,moon:27.321661*24};
const effectiveTilts={sun:7.25,mercury:.034,venus:2.6,mars:25.2,jupiter:3.1,saturn:26.7,uranus:82.2,neptune:28.3};
export function solarSpin(id,seconds){
 if(id==='earth')return earthSpin(seconds);
 const period=spinHours[id];
 return period?((seconds/(period*3600))%1)*TAU:0;
}
export function solarPole(id){
 if(id==='earth')return [0,0,1];
 if(id==='moon'){const i=5.145*DEG;return ecliptic(0,-Math.sin(i),Math.cos(i))}
 const tilt=effectiveTilts[id]*DEG;
 return Number.isFinite(tilt)?ecliptic(Math.sin(tilt),0,Math.cos(tilt)):null;
}

// Oltre il 2050 continua una dimostrazione a elementi fissi, evitando l’extrapolazione
// secolare indefinita dei parametri JPL. Nessun arresto del calendario.
export function planetPosition(elements,rates,seconds){
 if(seconds<=JPL_INTERVAL_END_SECONDS)return orbit(elements,rates,centuriesAt(seconds));
 const t=centuriesAt(JPL_INTERVAL_END_SECONDS),el=elements.map((v,k)=>v+rates[k]*t);
 const periodDays=2*Math.PI*Math.sqrt(el[0]**3)/.01720209895;
 const phase=((seconds-JPL_INTERVAL_END_SECONDS)/DAY%periodDays)/periodDays*TAU;
 return orbit(el,[0,0,0,0,0,0],0,((el[3]-el[4])*DEG+phase)%TAU);
}
export function stepScene(seconds,realSeconds,rate,end=Infinity){
 const delta=Math.max(0,realSeconds)*Math.max(0,rate);
 return Math.min(end,seconds+delta);
}
export function sceneCalendar(seconds,formatter){
 const date=new Date(SCENE_EPOCH+seconds*1000);
 const label=Number.isFinite(date.getTime())?formatter.format(date)+' UTC':'+'+(seconds/31557600).toLocaleString('it-IT',{maximumFractionDigits:1})+' anni dalla scena iniziale';
 return label+(seconds>JPL_INTERVAL_END_SECONDS?' · Orbite dimostrative oltre il 2050':'');
}
