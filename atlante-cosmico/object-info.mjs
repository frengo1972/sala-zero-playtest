import {observationsOffline} from './observation-images.mjs?v=0.1.7';
const NASA='https://science.nasa.gov/';
const gallery=NASA+'solar-system/planets/planet-sizes-and-locations-in-our-solar-system/';
const photo=(name,caption,id)=>[NASA+'wp-content/uploads/2024/03/'+name+'.jpg?w=768',caption,gallery,({
 mercury:'NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington',
 venus:'NASA/JPL-Caltech',earth:'NASA',mars:'NASA',jupiter:'Kevin M. Gill (CC BY), da immagini NASA/JPL-Caltech/SwRI/MSSS',saturn:'NASA/JPL-Caltech',uranus:'NASA/JPL-Caltech',neptune:'NASA/JPL-Caltech'
})[id]];
export const solarInfo={
 mercury:['Pianeta roccioso','È il pianeta più interno. La sua superficie è segnata da crateri e bacini da impatto, tra cui il bacino Caloris.','88 giorni','pia15162-mercury-basins-messenger-16x9-1','Mercurio ripreso da MESSENGER'],
 venus:['Pianeta roccioso','Un’atmosfera densa, dominata dall’anidride carbonica, trattiene il calore. La mappa del simulatore mostra il suolo, mentre nella foto si vedono le nubi.','225 giorni','venus-mariner-10-pia23791-fig2-16x9-1','Venere ripreso da Mariner 10'],
 earth:['Pianeta roccioso','La maggior parte della superficie è coperta da oceani. È l’unico mondo su cui abbiamo osservato la vita.','365,25 giorni','blue-marble-apollo-17-16x9-1','La Terra vista dall’Apollo 17'],
 mars:['Pianeta roccioso','Gli ossidi di ferro conferiscono al suolo la tinta rossastra. Le Valles Marineris, visibili nel mosaico, attraversano un’ampia parte del pianeta.','687 giorni','mars-full-globe-16x9-1','Mosaico di Marte e delle Valles Marineris'],
 jupiter:['Gigante gassoso','È il maggiore degli otto pianeti. La Grande Macchia Rossa è un enorme vortice nelle sue bande nuvolose.','11,86 anni','jupiter-marble-pia22946-16x9-1','Nubi e Grande Macchia Rossa riprese da Juno'],
 saturn:['Gigante gassoso','Gli anelli sono costituiti in gran parte da ghiaccio. Nel confronto non contano come parte del diametro del pianeta.','29,45 anni','saturn-farewell-pia21345','Saturno e gli anelli ripresi da Cassini'],
 uranus:['Gigante ghiacciato','Ha un asse di rotazione fortemente inclinato. Il metano nell’atmosfera contribuisce al suo colore azzurro-verde.','84 anni','uranus-pia18182-16x9-1','Urano ripreso da Voyager 2'],
 neptune:['Gigante ghiacciato','È il più lontano degli otto pianeti. Nella sua atmosfera si formano nubi luminose e venti molto intensi.','165 anni','pia01492-neptune-full-disk-16x9-1','Nettuno ripreso da Voyager 2 · colori elaborati']
};
const special={
 sun:['Stella','Il Sole alimenta il Sistema solare con l’energia della fusione dell’idrogeno. La granulazione visibile nel modello rappresenta i moti convettivi della fotosfera.',NASA+'sun/facts/'],
 moon:['Satellite naturale','La Luna ruota in sincronia con la propria orbita: da Terra vediamo all’incirca lo stesso emisfero. La mappa nel modello è una ricostruzione dalla superficie osservata.',NASA+'moon/facts/'],
 betelgeuse:['Supergigante rossa','Segna una spalla di Orione. Hubble ne ha osservato l’atmosfera in ultravioletto. Le dimensioni dipendono da come si misura la fotosfera e sono stimate.',NASA+'universe/what-is-betelgeuse-inside-the-strange-volatile-star/'],
 psrj0030:['Pulsar','I dati nei raggi X di NICER hanno permesso di ricostruire la distribuzione delle regioni calde sulla superficie. Non è una fotografia diretta.',NASA+'svs/nasas-nicer-sizes-up-a-pulsar-reveals-first-ever-surface-map/'],
 psrj0740:['Pulsar','NICER ne ha stimato le dimensioni con osservazioni nei raggi X. È un oggetto estremamente denso e la misura ha un margine di incertezza.',NASA+'svs/nasas-nicer-tests-matters-limits/']
};
const ext='https://assets.science.nasa.gov/dynamicimage/assets/science/';
const observations={
 m42:['./assets/m42.webp','Mosaico Hubble di Orione · NASA, ESA, M. Robberto (STScI/ESA) e Hubble Space Telescope Orion Treasury Project Team',NASA+'mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-42/'],
 m1:['./assets/m1.webp','Mosaico Hubble del Granchio · NASA, ESA, J. Hester e A. Loll (Arizona State University)',NASA+'mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-1/'],
 sun:[ext+'cds/svs/a000000/a003700/a003716/AIA304FullDisk100.jpg?w=720','Disco solare a 304 Å · SDO/AIA, NASA/GSFC',NASA+'svs/sdoaia-full-disk-view-of-launching-filament-band-304/'],
 moon:[ext+'psd/solar/internal_resources/5583/Earthrise-4.jpeg?w=720','Superficie lunare e levata della Terra · Apollo 8 / NASA',NASA+'moon/facts/'],
 betelgeuse:[ext+'missions/hubble/releases/1996/12/STScI-01EVTASFNAT35WSB0DW9XR49ZX.jpg?w=720','Betelgeuse in ultravioletto e schema di orientamento · NASA/ESA/STScI',NASA+'asset/hubble/hubble-space-telescope-captures-first-direct-image-of-a-star/'],
 psrj0030:[ext+'cds/svs/a010000/a013200/a013240/Two_NS_Model_Still.jpg?w=720','Mappe dei punti caldi ricostruite dai dati di NICER · non una fotografia',NASA+'svs/nasas-nicer-sizes-up-a-pulsar-reveals-first-ever-surface-map/'],
 sgra:['https://cdn.eso.org/images/screen/eso2208-eht-mwa.jpg','Sagittarius A*: immagine radio ricostruita · EHT Collaboration', 'https://www.eso.org/public/images/eso2208-eht-mwa/'],
 m87bh:['https://cdn.eso.org/images/screen/eso1907a.jpg','M87*: immagine radio ricostruita · EHT Collaboration', 'https://www.eso.org/public/images/eso1907a/']
};
export function buildInfo(row,o,formatDistance){
 const key=row?.[0]||o?.id;
 if(!key)return null;
 const p=solarInfo[key],s=special[key];
 const type=p?.[0]||s?.[0]||({blackhole:'Buco nero',neutron:'Stella di neutroni',galaxy:'Galassia',quasar:'Quasar',comet:'Cometa',nebula:'Nebulosa',star:'Stella'})[o?.kind]||'Oggetto astronomico';
 const desc=p?.[1]||s?.[1]||o?.desc||'';
 const primary=p?NASA+key+'/facts/':s?.[2]||o?.source||row?.[5];
 const attrs=[];
 if(p)attrs.push(['Periodo orbitale',p[2]]);
 if(o?.mass)attrs.push(['Massa stimata',new Intl.NumberFormat('it-IT',{maximumSignificantDigits:4}).format(o.mass)+' M☉']);
 if(o?.ra!==undefined)attrs.push(['Coordinate J2000','α '+o.ra.toFixed(4)+' h · δ '+o.dec.toFixed(3)+'°']);
 if(o?.distanceKnown===false)attrs.push(['Distanza','Non determinata']);
 else if(o?.pos&&formatDistance)attrs.push([['planet','moon','comet'].includes(o.kind)?'Distanza attuale dal Sole':'Distanza dal Sole',formatDistance(o.pos.length())]);
 return {key,name:row?.[1]||o.name,type,desc,primary,photo:(()=>{const pht=p?photo(p[3],p[4],key):observations[key];return pht?[observationsOffline[key]||pht[0],...pht.slice(1)]:null})(),attrs,note:o?.note};
}
