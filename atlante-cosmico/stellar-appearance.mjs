// Display helpers for Atlante. Coordinates and velocities must be in the same frame.
// This is an appearance model, not an atmosphere, stellar-spectrum, or MHD solver.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const unit=x=>Number.isFinite(x)?clamp(x,-1,1):0;
const TAU=2*Math.PI;
const mod=(n,d)=>(n%d+d)%d;
const DAY=86400;
const validBeta=b=>Number.isFinite(b)&&b>=0&&b<1;
const restFactor=b=>Math.sqrt((1-b)*(1+b));
const radial=(b,r)=>Number.isFinite(r)?clamp(r,-b,b):0;

// Ray measured IN THE SHIP frame; positive radial beta is toward the apparent source.
// https://courses.physics.ucsd.edu/2019/Winter/physics110b/LECTURES/110B_ALL.pdf#page=201
export function apparentDopplerFactor(speedBeta,radialBetaApparent,ftl=false){
  if(ftl||!validBeta(speedBeta))return 1;
  return restFactor(speedBeta)/(1-radial(speedBeta,radialBetaApparent));
}
// Ray measured in the ATLAS frame. Equivalent after aberration, no position-distance term.
export function stellarDopplerFactor(speedBeta,radialBetaAtlas,ftl=false){
  if(ftl||!validBeta(speedBeta))return 1;
  return (1+radial(speedBeta,radialBetaAtlas))/restFactor(speedBeta);
}
export function aberratedCosine(speedBeta,cosAtlas){
  const c=unit(cosAtlas);
  return validBeta(speedBeta)?clamp((c+speedBeta)/(1+speedBeta*c),-1,1):c;
}
export function blackbodyTemperature(bv){
  // Ballesteros B−V approximation; fallback is neutral solar-like white.
  if(!Number.isFinite(bv))return 5772;
  const x=clamp(bv,-.4,2.4);
  return clamp(4600*(1/(.92*x+1.7)+1/(.92*x+.62)),2300,42000);
}
export function dopplerTemperature(restKelvin,factor=1){
  const t=Number.isFinite(restKelvin)&&restKelvin>0?restKelvin:5772;
  const d=Number.isFinite(factor)&&factor>0?factor:1;
  return t*d;
}

// Approximate CIE 1931 wavelength functions (Wyman/Sloan/Shirley 2013),
// Planck integration and a D65 linear-sRGB matrix. Output tint, NOT intensity.
// In the display shadows (very cold tail) or far UV (very hot tail) the tint is
// gently compressed toward a readable red/blue rather than clamping channels harshly.
function cmf(w){
  const g=(mu,lo,hi)=>Math.exp(-.5*((w-mu)*(w<mu?lo:hi))**2);
  return [
    .362*g(442,.0624,.0374)+1.056*g(599.8,.0264,.0323)-.065*g(501.1,.049,.0382),
    .821*g(568.8,.0213,.0247)+.286*g(530.9,.0613,.0322),
    1.217*g(437,.0845,.0278)+.681*g(459,.0385,.0725)
  ];
}
const bands=Array.from({length:41},(_,i)=>{
  const nm=380+i*10;
  return {weight:(560/nm)**5,hc_k:14387768.77/nm,cie:cmf(nm)};
});
const lo=Math.log(1000),hi=Math.log(100000),steps=127;
const cached=new Array(steps+1);
function tintAt(bin){
  if(cached[bin])return cached[bin];
  const k=Math.exp(lo+bin/steps*(hi-lo));
  let X=0,Y=0,Z=0;
  for(const band of bands){
    const power=band.weight/Math.expm1(band.hc_k/k);
    X+=power*band.cie[0];Y+=power*band.cie[1];Z+=power*band.cie[2];
  }
  let R=3.2406*X-1.5372*Y-.4986*Z,G=-.9689*X+1.8758*Y+.0415*Z,B=.0557*X-.204*Y+1.057*Z;
  const span=Math.max(R,G,B,1e-20),neutral=Math.max(0,Y*.12,-Math.min(R,G,B)*1.13);
  R=(R+neutral)/(span+neutral);G=(G+neutral)/(span+neutral);B=(B+neutral)/(span+neutral);
  return cached[bin]=Object.freeze([clamp(R,.018,1),clamp(G,.018,1),clamp(B,.018,1)]);
}
export function stellarTint(kelvin){
  const k=Number.isFinite(kelvin)&&kelvin>0?kelvin:5772;
  const i=Math.round((Math.log(clamp(k,1000,100000))-lo)/(hi-lo)*steps);
  return tintAt(i);
}

export function earthAirMass(zenithCos){
  const c=unit(zenithCos);
  if(c<=0)return 0;
  const z=Math.acos(c)*180/Math.PI;
  // Kasten & Young, Appl. Opt. 28, 4735 (1989), 10.1364/AO.28.004735
  return 1/(c+.50572*(96.07995-z)**(-1.6364));
}
function hash(seed){
  if(Number.isFinite(seed))return seed>>>0;
  const s=typeof seed==='string'?seed:'0';
  let h=2166136261;
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
  return h>>>0;
}
const frac=x=>x-Math.floor(x);
const rand=(h,k)=>frac(Math.sin(h*.00001805+k*18.13031)*43758.5453);
// Deterministic scintillation, from terrestrial atmosphere only. No intrinsic variability.
// Point stars scintillate more than extended disks. Do not feed Galactic latitude;
// zenithCos is the star direction dot local geocentric up at the observer.
export function atmosphericTwinkle({altitudeKm=Infinity,zenithCos=0,timeSeconds=0,seed=0,azimuthRad=0,angularDiameterArcsec=0,strength=.65}={}){
  if(!Number.isFinite(altitudeKm)||altitudeKm< -0.5||altitudeKm>=75||!Number.isFinite(zenithCos)||zenithCos<=0||!Number.isFinite(timeSeconds)||!Number.isFinite(strength)||strength<=0)return 1;
  const a=earthAirMass(zenithCos);
  const diam=Number.isFinite(angularDiameterArcsec)?Math.max(0,angularDiameterArcsec):0;
  const atmosphere=Math.exp(-Math.max(0,altitudeKm)/7.5);
  const amp=clamp(strength,0,1)*clamp(.19*Math.sqrt(a),0,.7)*atmosphere/(1+(diam/.9)**1.17);
  if(amp<.0001)return 1;
  const h=hash(seed),az=Number.isFinite(azimuthRad)?azimuthRad:0;
  const t=mod(timeSeconds,86400);
  const wave=(i,f,d)=>Math.sin(TAU*(t*(f+.6*rand(h,i))+rand(h,i+5))+az*d);
  const field=.55*wave(1,1.3,1)+.3*wave(2,2.4,2)+.15*wave(3,3.8,3);
  return 1+amp*field;
}

// Sun-like parameters for visualization, calibrated in simulated seconds. Equator ~25 d;
// poles ~35 d; pedagogical latitude law, not kinematics of the individual catalog star.
// https://soho.nascom.nasa.gov/explore/lessons/diffrot9_12.html
export function differentialRotation(latitudeRad=0,equatorDays=25,poleDays=35){
  const days=(v,f)=>Number.isFinite(v)&&v>0?v:f;
  const equator=days(equatorDays,25),pole=days(poleDays,35);
  const s=Math.sin(Number.isFinite(latitudeRad)?clamp(latitudeRad,-Math.PI/2,Math.PI/2):0);
  return TAU*((1-s*s)/equator+s*s/pole)/DAY;
}
export function convectionLayers({latitudeRad=0,timeSeconds=0,seed=0,displaySpeed=1,equatorDays=25,poleDays=35}={}){
  const t=(Number.isFinite(timeSeconds)?timeSeconds:0)*(Number.isFinite(displaySpeed)?clamp(displaySpeed,0,1e6):1);
  const h=hash(seed);
  return {
    rotationRad:mod(t*differentialRotation(latitudeRad,equatorDays,poleDays),TAU),
    granulePhase:mod(t/420,1),
    mesoPhase:mod(t/21600,1),
    seedPhase:TAU*rand(h,0)
  };
}
// Add to a GLSL shader and use with normalized object-space surface coordinates.
// t is simulation seconds (or deliberate displayed time), seed is a fixed radians phase.
export const convectionGLSL=`
vec3 stellarSpinSolar(vec3 n,float t,float multiplier){
 float s2=n.y*n.y;
 float w=6.28318530718*(mix(1./25.,1./35.,s2))/86400.;
 float a=mod(t*w*multiplier,6.28318530718);
 return vec3(cos(a)*n.x+sin(a)*n.z,n.y,-sin(a)*n.x+cos(a)*n.z);
}
vec3 stellarGranuleOffset(float t,vec3 h,float seed){
 float life=mix(210.,720.,h.z);
 float phase=6.28318530718*fract(t/life);
 return .26*sin(6.28318530718*h+vec3(phase)+seed);
}
float stellarDeepFlow(vec3 n,float t,float seed){
 float a=6.28318530718*fract(t/21600.);
 return .5+.5*sin(dot(n,vec3(8.7,11.3,-4.2))+sin(n.z*11.1+a)*1.9+seed);
}`;

// Lightweight CPU counterpart. Object-space unit normal eliminates UV seams.
// Set `layers` once per surface/tile, or sample latitude-specific rotation.
export function convectionIntensity(x,y,z,layers){
  const {rotationRad=0,granulePhase=0,mesoPhase=0,seedPhase=0}=layers??{};
  const xs=x*Math.cos(rotationRad)+z*Math.sin(rotationRad);
  const zs=z*Math.cos(rotationRad)-x*Math.sin(rotationRad);
  const a=TAU*granulePhase,b=TAU*mesoPhase;
  const deep=Math.sin(8.7*xs+11.3*y-4.2*zs+1.9*Math.sin(11.1*zs+b)+seedPhase);
  const grid=Math.sin(79*xs+1.7*Math.sin(41*y-a))*Math.sin(76*y+.9*Math.sin(64*zs+a))*Math.sin(71*zs+1.2*Math.sin(45*xs+a));
  const small=Math.sin(126*xs+105*y-87*zs+a+seedPhase);
  return clamp(1+.075*deep+.135*grid+.028*small,.70,1.3);
}
