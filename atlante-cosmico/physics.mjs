// Riferimento eliocentrico equatoriale J2000, distanze in anni luce.
export const LY_KM=9460730472580.8, AU=149597870.7/LY_KM, YEAR=31557600, DEG=Math.PI/180;
export const eq=(ra,dec,d)=>{let a=ra*15*DEG,b=dec*DEG;return [d*Math.cos(b)*Math.cos(a),d*Math.cos(b)*Math.sin(a),d*Math.sin(b)]};
export const ecliptic=(x,y,z)=>[x,y*Math.cos(23.43928*DEG)-z*Math.sin(23.43928*DEG),y*Math.sin(23.43928*DEG)+z*Math.cos(23.43928*DEG)];
export const properFactor=beta=>Number.isFinite(beta)&&Math.abs(beta)<1?Math.sqrt((1-Math.abs(beta))*(1+Math.abs(beta))):null;
export function orbit(el,rate,t=0,anomaly=null){
 let [a,e,i,l,p,n]=el.map((v,k)=>v+rate[k]*t);i*=DEG;p*=DEG;n*=DEG;
 let m=anomaly??((l*DEG-p)%(Math.PI*2)),E=m;
 for(let k=0;k<12;k++)E-=(E-e*Math.sin(E)-m)/(1-e*Math.cos(E));
 let x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E),w=p-n;
 return ecliptic((Math.cos(w)*Math.cos(n)-Math.sin(w)*Math.sin(n)*Math.cos(i))*x+(-Math.sin(w)*Math.cos(n)-Math.cos(w)*Math.sin(n)*Math.cos(i))*y,(Math.cos(w)*Math.sin(n)+Math.sin(w)*Math.cos(n)*Math.cos(i))*x+(-Math.sin(w)*Math.sin(n)+Math.cos(w)*Math.cos(n)*Math.cos(i))*y,Math.sin(w)*Math.sin(i)*x+Math.cos(w)*Math.sin(i)*y).map(v=>v*AU);
}
export const planets=[
 ['mercury','Mercurio',2439.7,[.38709927,.20563593,7.00497902,252.2503235,77.45779628,48.33076593],[.00000037,.00001906,-.00594749,149472.67411175,.16047689,-.12534081],'mercury',0xb7aaa0],
 ['venus','Venere',6051.8,[.72333566,.00677672,3.39467605,181.9790995,131.60246718,76.67984255],[.0000039,-.00004107,-.0007889,58517.81538729,.00268329,-.27769418],'venus_atmosphere',0xe8c99a],
 ['earth','Terra',6371,[1.00000261,.01671123,-.00001531,100.46457166,102.93768193,0],[.00000562,-.00004392,-.01294668,35999.37244981,.32327364,0],'earth_daymap',0x4488bb],
 ['mars','Marte',3389.5,[1.52371034,.0933941,1.84969142,-4.55343205,-23.94362959,49.55953891],[.00001847,.00007882,-.00813131,19140.30268499,.44441088,-.29257343],'mars',0xca7454],
 ['jupiter','Giove',69911,[5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909],[-.00011607,-.00013253,-.00183714,3034.74612775,.21252668,.20469106],'jupiter',0xdcbf9c],
 ['saturn','Saturno',58232,[9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448],[-.0012506,-.00050991,.00193609,1222.49362201,-.41897216,-.28867794],'saturn',0xd6c495],
 ['uranus','Urano',25362,[19.18916464,.04725744,.77263783,313.23810451,170.9542763,74.01692503],[-.00196176,-.00004397,-.00242939,428.48202785,.40805281,.04240589],'uranus',0x9bd5da],
 ['neptune','Nettuno',24622,[30.06992276,.00859048,1.77004347,-55.12002969,44.96476227,131.78422574],[.00026291,.00005105,.00035372,218.45945325,-.32241464,-.00508664],'neptune',0x537ce0]
];
export function formatDistance(d){if(d<.001*AU)return (d*LY_KM).toLocaleString('it-IT',{maximumFractionDigits:0})+' km';if(d<.01)return (d/AU).toLocaleString('it-IT',{maximumFractionDigits:4})+' UA';return d.toLocaleString('it-IT',{maximumFractionDigits:d<100?3:0})+' a.l.'}
export function formatTime(s){if(s<60)return s.toFixed(1)+' s';if(s<3600)return(s/60).toFixed(1)+' min';if(s<86400)return(s/3600).toFixed(2)+' ore';if(s<YEAR)return(s/86400).toFixed(2)+' giorni';return(s/YEAR).toLocaleString('it-IT',{maximumFractionDigits:3})+' anni'}
