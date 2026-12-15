# Atlante cosmico 0.1.2 — fonti e crediti

- **Three.js r170**: https://github.com/mrdoob/three.js/tree/r170, MIT. Copia locale minificata in `js/vendor/three.module.js`; licenza completa accanto.
- **HYG Stellar Database v4.1**, David Nash / Astronexus: https://github.com/astronexus/HYG-Database, `hyg/CURRENT/hygdata_v41.csv`, CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/. Il JSON derivato resta CC BY-SA 4.0. Filtraggio: magnitudine V ≤ 7, oppure distanza ≤ 30 pc, oppure nome proprio. Sole escluso. 18.862 record; 434 distanze sentinella convertite in null. Coordinate arrotondate, nomi preservati, campi ridotti. Ordine dei campi: id HYG, nome o identificativo, ascensione retta (ore), declinazione (gradi), distanza (pc o null), magnitudine apparente V, magnitudine assoluta V, indice B−V, costellazione, HIP. Indice B−V mancante sostituito con 0,65 (approssimazione solare). Distanze e luminosità sono quelle del catalogo, non una revisione scientifica aggiornata. Le figure di otto costellazioni sono definite nel codice dai nomi delle stelle; per γ Cas viene usato HIP 4427.
- **Texture dei corpi**, Solar System Scope / INOVE, CC BY 4.0: https://www.solarsystemscope.com/textures/ (basate anche su dati NASA). Copie reperite da https://github.com/Sanghel/solar-system-3d/tree/develop/public/textures, ridotte a 1536 × 768 JPEG. Luna da `satellites/moon.jpg`. Nessun asset caricato da remoto durante il gioco. Alcune regioni delle texture sono ricostruite; i colori sono adattati. `venus.jpg` nella fonte è indicata come superficie: il simulatore la usa come texture illustrativa, non come mappa fotografica delle nubi venusiane.
- **Pianeti**: JPL Solar System Dynamics, E. M. Standish, Keplerian Elements for Approximate Positions of the Major Planets: https://ssd.jpl.nasa.gov/planets/approx_pos.html, tabella 1 (1800–2050), equazione di Keplero con Newton e rotazione eclittica → equatore J2000. Epoca iniziale 2026-12-14 12:00 UTC, usata come approssimazione di TDB. Terra = baricentro Terra-Luna. Raggi medi indicativi; non si tratta di effemeridi Horizons di precisione. Posizione lunare circolare e fase iniziale illustrative. Il calendario del Sistema solare è separato dagli orologi di missione. Rotazioni siderali approssimate da NASA Planetary Fact Sheet: https://nssdc.gsfc.nasa.gov/planetary/factsheet/; assi e orientamento iniziale illustrativi.
- **Centri galattici M31, M33, M81, M82, M87, NGC 5128**: OpenNGC, Mattia Verga et al., https://github.com/mattiaverga/OpenNGC, `database_files/NGC.csv`, CC BY-SA 4.0. Coordinate equatoriali J2000 trascritte nel codice, sottoposte alla stessa licenza. Distanze arrotondate divulgative; non rappresentano soluzioni cosmologiche omogenee. LMC/SMC: centri convenzionali arrotondati. Via Lattea: Sole a 8,178 kpc circa; raggio illustrativo 52.000 a.l. Piano galattico dalla trasformazione IAU J2000 (polo α=192,85948°, δ=27,12825°).
- **Mappa osservata Gaia DR4, proiezione Hammer**: ESA/Gaia/DPAC; Sandro Moreira, Andre Moitinho (University of Lisbon), Gaia Archive Visualisation Service (GAVS). [Fonte ESA e immagine originale](https://www.esa.int/media/about-us/directorates/science/gaia/the-milky-way-in-full-colour-from-gaia-s-data-release-4-hammer-projection). [CC BY-SA 3.0 IGO](https://creativecommons.org/licenses/by-sa/3.0/igo/). Il file locale `assets/gaia-dr4-hammer.webp` è la copia di anteprima WebP fornita da ESA, senza ritagli né modifiche cromatiche. Mostra il cielo osservato dall’interno e non è una texture del modello esterno.
- **M31 inclinazione e PA**: https://academic.oup.com/mnras/article/464/4/4858/2417454, tabella 1: i=77,5°, PA=37,7°. Altre orientazioni e dettagli sono illustrativi. Galassie renderizzate con densità procedurale, bracci logaritmici e polvere illustrativa. Le particelle non sono un catalogo stellare delle galassie.
- **3C 273**: https://science.nasa.gov/asset/hubble/quasar-3c-273-2/, centro α=12:29:06.7, δ=+02:03:09, distanza divulgativa circa 2,5 miliardi a.l. Non sono modellate espansione cosmica e differenze fra distanza comovente, luminosità e tempo di sguardo indietro.
- **Sagittarius A* / M87***: masse indicative 4,3 milioni / 6,5 miliardi di masse solari. Raggio illustrativo di Schwarzschild rₛ = 2GM/c² ≈ 2,95325 km per massa solare. Disco e ombra stilizzati; nessuna integrazione delle geodetiche.
- **Relatività**: tempo proprio integrato con dτ=dt√((1−β)(1+β)), β<1, rispetto a un riferimento inerziale approssimato solidale alla Terra. Gravità, ritardo della luce, Doppler, aberrazione e accelerazioni fisiche non inclusi. In FTL gli orologi relativistici sono sospesi e la durata convenzionale viene registrata separatamente.

La modalità Canvas è una rappresentazione software di compatibilità con meno particelle e illuminazione approssimata. La modalità principale usa WebGL. Nessuna immagine generata con IA. Nessun tracciamento, servizio online, cookie o salvataggio personale. I numeri degli orologi sono tempi trascorsi di missione; mentre si orbita o si usa il trasferimento istantaneo della camera, la missione è in pausa.


## Anteprima 0.1.3
- Lente: shader e integrazione delle geodetiche di Schwarzschild riusati dall’esperienza Sala Zero [Orizzonte](https://frengo1972.github.io/sala-zero/orizzonte/). Vista locale in raggi di Schwarzschild. Il cielo e l’emissione dell’accrescimento sono illustrativi. In Canvas vengono integrati raggi a risoluzione ridotta; la resa non è la stessa del renderer WebGL2.
- Stime delle masse, diametri e fonti specifiche sono accessibili nel catalogo e in Dimensioni. Catalogo compatto: [BlackCAT](https://www.sc.eso.org/~jcorral/BlackCAT/), [BHCAT](https://mkenne15.github.io/BHCAT/index.html), SIMBAD, pubblicazioni collegate. Per TON 618 la distanza di posizionamento è una proxy da tempo di viaggio della luce, non distanza comovente. Per i buchi neri ciò che si affianca è il diametro di Schwarzschild, non la dimensione osservata dell’ombra o del disco. Raggi di Betelgeuse e pulsar dipendono dal modello.


The MIT License

Copyright © 2010-2024 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

## Anteprima 0.1.5
Figure tradizionali: Stellarium Skycultures, Western, 92df9e4c48c7a3b21d4b0cfc6ce088dd8ce2f2df, https://github.com/Stellarium/stellarium-skycultures/blob/92df9e4c48c7a3b21d4b0cfc6ce088dd8ce2f2df/western/index.json . Dati sotto CC BY-SA come indicato in description.md adiacente. Adattamento del dataset: dalle polilinee a 674 intagli/coppie HIP e traduzione dei nomi; nessuna illustrazione copiata. I 691 nodi HIP sono già presenti in HYG.
Tempo siderale medio approssimato: USNO https://aa.usno.navy.mil/faq/GAST . L’orientamento J2000 non applica precessione o nutazione alla precisione del catalogo.
Colore da temperatura stimata B−V e Doppler relativistico; curva CIE analitica da Wyman, Sloan, Shirley, https://jcgt.org/published/0002/02/01/ . Scintillazione didattica solo nello strato atmosferico. Nessuna corrispondenza diretta fra colore del disco e combustibile nel nucleo.

## Schede degli oggetti: immagini ridimensionate e compresse in WebP

NASA: https://www.nasa.gov/nasa-brand-center/images-and-media/ (uso informativo; nessuna affiliazione o approvazione).
ESO: https://www.eso.org/public/outreach/copyright/ (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/, salvo diversa indicazione).

- Superficie lunare e levata della Terra · Apollo 8 / NASA: https://science.nasa.gov/moon/facts/ (file: https://assets.science.nasa.gov/dynamicimage/assets/science/psd/solar/internal_resources/5583/Earthrise-4.jpeg?w=720).
- Mercurio ripreso da MESSENGER: https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/ (file: https://science.nasa.gov/wp-content/uploads/2024/03/pia15162-mercury-basins-messenger-16x9-1.jpg?w=768).
- Venere ripreso da Mariner 10: https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/ (file: https://science.nasa.gov/wp-content/uploads/2024/03/venus-mariner-10-pia23791-fig2-16x9-1.jpg?w=768).
- La Terra vista dall’Apollo 17: https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/ (file: https://science.nasa.gov/wp-content/uploads/2024/03/blue-marble-apollo-17-16x9-1.jpg?w=768).
- Mosaico di Marte e delle Valles Marineris: https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/ (file: https://science.nasa.gov/wp-content/uploads/2024/03/mars-full-globe-16x9-1.jpg?w=768).
- Nubi e Grande Macchia Rossa riprese da Juno: https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/ (file: https://science.nasa.gov/wp-content/uploads/2024/03/jupiter-marble-pia22946-16x9-1.jpg?w=768).
- Saturno e gli anelli ripresi da Cassini: https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/ (file: https://science.nasa.gov/wp-content/uploads/2024/03/saturn-farewell-pia21345.jpg?w=768).
- Urano ripreso da Voyager 2: https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/ (file: https://science.nasa.gov/wp-content/uploads/2024/03/uranus-pia18182-16x9-1.jpg?w=768).
- Nettuno ripreso da Voyager 2 · colori elaborati: https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/ (file: https://science.nasa.gov/wp-content/uploads/2024/03/pia01492-neptune-full-disk-16x9-1.jpg?w=768).
- Disco solare a 304 Å · SDO/AIA, NASA/GSFC: https://science.nasa.gov/svs/sdoaia-full-disk-view-of-launching-filament-band-304/ (file: https://assets.science.nasa.gov/dynamicimage/assets/science/cds/svs/a000000/a003700/a003716/AIA304FullDisk100.jpg?w=720).
- Betelgeuse in ultravioletto e schema di orientamento · NASA/ESA/STScI: https://science.nasa.gov/asset/hubble/hubble-space-telescope-captures-first-direct-image-of-a-star/ (file: https://assets.science.nasa.gov/dynamicimage/assets/science/missions/hubble/releases/1996/12/STScI-01EVTASFNAT35WSB0DW9XR49ZX.jpg?w=720).
- Sagittarius A*: immagine radio ricostruita · EHT Collaboration: https://www.eso.org/public/images/eso2208-eht-mwa/ (file: https://cdn.eso.org/images/screen/eso2208-eht-mwa.jpg).
- M87*: immagine radio ricostruita · EHT Collaboration: https://www.eso.org/public/images/eso1907a/ (file: https://cdn.eso.org/images/screen/eso1907a.jpg).
- Mappe dei punti caldi ricostruite dai dati di NICER · non una fotografia: https://science.nasa.gov/svs/nasas-nicer-sizes-up-a-pulsar-reveals-first-ever-surface-map/ (file: https://assets.science.nasa.gov/dynamicimage/assets/science/cds/svs/a010000/a013200/a013240/Two_NS_Model_Still.jpg?w=720).

Sole e Luna: NASA/GSFC SDO/AIA e NASA/Apollo 8. Mercurio: NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington. Venere, Saturno, Urano e Nettuno: NASA/JPL-Caltech. Terra e Marte: NASA. Giove: Kevin M. Gill (CC BY), da immagini NASA/JPL-Caltech/SwRI/MSSS. Betelgeuse: NASA/ESA/STScI, vedi crediti integrali alla fonte. J0030: NASA Goddard/NICER, mappa elaborata. EHT Collaboration tramite ESO per M87* e Sagittarius A*.

## Inquadratura doppia

La vista segue il punto medio geometrico (non il baricentro fisico), senza alterare raggi o distanze. Orbite planetarie JPL approssimate e orbita lunare dimostrativa già descritte. I segnalini non indicano la dimensione fisica. Nel confronto la luce non ruota con la superficie, e il contorno dei buchi neri rappresenta un diametro di orizzonte, non il disco o l’ombra.

## Catalogo delle 6.000 stelle più luminose (0.1.8)

Selezione deterministica dei 6.000 record HYG con magnitudine V apparente dalla Terra più bassa, senza duplicare i dati esistenti. Nel campione la magnitudine limite è 6,16. Il numero non è un limite fisiologico universale e non rappresenta stelle tutte simultaneamente visibili. Il sottoinsieme, se esportato con gli stessi campi, occupa 475.103 byte JSON o 202.632 byte gzip. Non viene scaricato separatamente. La paginazione di 80 risultati rende consultabile tutto il catalogo. Fonte concettuale sulla variabilità della visibilità a occhio nudo: https://www.cambridge.org/core/books/abs/patrick-moores-data-book-of-astronomy/stars/198D9E236459BABA9BDFD6231613F7F0 . Dati HYG e licenza CC BY-SA 4.0 come sopra.

## Costellazioni complete e orizzonte (0.1.9)

La vista terrestre presenta tutti gli 88 schemi occidentali e relativi nomi italiani del file constellations-data.mjs (Stellarium, attribuzione e licenza sopra). I 674 collegamenti usano le direzioni equatoriali delle stelle HIP, senza inventare nuove stelle. I nomi sono ancorati al centro medio delle stelle della figura, non al centro dei confini IAU. I flag Linee e Nomi costellazioni sono indipendenti. Anche sotto l’orizzonte abilita una vista didattica dell’intera sfera celeste: il terreno diventa trasparente, l’orizzonte resta tratteggiato, i nomi con ancoraggio sotto l’orizzonte diventano ambra. Questa parte del cielo non è osservabile dal luogo impostato. Il flag disattivato ripristina la maschera del terreno. Centrare una figura non filtra via le altre. Nessun nuovo catalogo scaricato.

## Morfologia della Via Lattea — 0.1.10

Corretto il nucleo: il precedente campionamento r=U^1,7 e z gaussiana indipendente concentrava particelle in un fuso verticale. Ora il nucleo occupa un volume triaxiale continuo, con lieve ispessimento laterale box/peanut; la barra è nel piano, orientata a 27° rispetto all’asse centro–Sole del modello. Il disco comprende una componente diffusa esponenziale e addensamenti a spirale, con rigetto al bordo invece di accumulo su un anello. La texture del disco condivide l’orientamento della barra; il nucleo è prevalentemente volumetrico. Il numero di particelle resta 52.000.

Riferimenti morfologici: NASA/JPL, WISE (2016), https://www.jpl.nasa.gov/news/x-marks-the-spot-for-milky-way-formation/ ; ESO, VVV (2013), https://www.eso.org/public/news/eso1339/ . Una struttura centrale box/peanut con addensamenti a X è reale; non equivale a una croce sottile perpendicolare al disco. Le proporzioni, i pesi delle componenti, i bracci e i colori restano parametri illustrativi, non un fit ai cataloghi WISE/VVV, una fotometria calibrata, una simulazione dinamica o un prodotto NASA. Nessuna immagine esterna aggiunta. Coordinate J2000, orientamento del piano galattico, posizione del Sole e stelle HYG invariati.

## Comandi di viaggio e tempo — 0.1.10

Flag relativistico sempre accanto a Play: attivo limita v<c e applica il tempo proprio; disattivato abilita il modello FTL convenzionale con registro separato, non relatività oltre c. Due barre indipendenti sempre visibili regolano il tempo di viaggio e il tempo del cielo/orbite, da 0,1 secondi a 10 anni per secondo reale, con interpolazione logaritmica e frazioni. Il tempo del cielo ha anche Pausa; il mese convenzionale vale 1/12 di anno giuliano, 30,4375 giorni. Le unità visualizzate dichiarano sempre secondi simulati per secondo reale. Le orbite restano approssimate e non vengono rese valide su intervalli illimitati dal moltiplicatore.

## Retromarcia e nuovi oggetti — 0.1.11

La velocità ha zero al centro, segno negativo in retromarcia e positivo in avanti, anche in FTL. La dilatazione temporale usa il modulo della velocità; i tempi non scorrono all’indietro. Il pulsante 0 azzera il comando; con Play a velocità zero gli orologi avanzano senza spostamento. Allontanati mantiene il bersaglio in vista e aumenta la distanza. Il pannello si nasconde e riapre senza azzerare controlli o fermare una missione; nessuna persistenza locale.

Comete 1P/Halley e 67P: elementi osculanti JPL Horizons eliocentrici eclittici J2000 a JD 2461389.0 TDB (14 dicembre 2026 12:00), recuperati il 15 dicembre 2026; snapshot comet-data.mjs. API https://ssd-api.jpl.nasa.gov/doc/horizons.html ; interrogazioni COMMAND DES=1P;CAP; e DES=67P;CAP;, CENTER 500@10, EPHEM_TYPE ELEMENTS, TLIST 2461389.0, OUT_UNITS AU-D. Keplero a due corpi risolto numericamente, senza perturbazioni planetarie o accelerazioni non gravitazionali: non efemeridi di precisione, soprattutto lontano dall’epoca. UTC e TDB non distinti nella propagazione divulgativa. Attività e code sono illustrative: dipendenza dalla distanza solare, direzione ionica antisolare, curvatura della polvere approssimata; non una simulazione di plasma o una previsione di luminosità. Nuclei procedurali: Halley circa 15×8 km (https://science.nasa.gov/solar-system/comets/1p-halley/), 67P bilobata ispirata alle misure Rosetta (https://www.esa.int/Science_Exploration/Space_Science/Rosetta/Getting_to_know_Rosetta_s_comet), non il modello di forma ufficiale. Rotazione iniziale e asse illustrativi.

Orione M42: centro J2000 SIMBAD 05h35m16,8s −05°23′15″; distanza divulgativa NASA 1.500 a.l., volume visualizzato raggio 12 a.l. approssimato. Granchio M1: centro SIMBAD 05h34m31,8s +22°01′03″; distanza NASA 6.500 a.l., diametro indicativo 6 a.l. https://simbad.cds.unistra.fr/simbad/sim-basic?Ident=M42 e https://simbad.cds.unistra.fr/simbad/sim-id?Ident=M1 . Gas e profondità 3D illustrativi, nessuna stella inventata nei cataloghi. Pulsar del Granchio aggiunta separatamente: coordinate J2000 05h34m31,94s +22°00′52,1″ (NASA/Fermi 3PC: https://fermi.gsfc.nasa.gov/ssc/data/access/lat/3rd_PSR_catalog/3PC_HTML/J0534%2B2200.html); distanza comune con M1. Raggio nominale 12 km non misurato; circa 30 rotazioni/s dalla fonte NASA M1. Nessuna simulazione ad alta frequenza per la pulsazione.

Immagini osservative di riferimento e scheda, ottimizzate WebP 1024², con attenuazione grafica ai bordi e di lato: assets/m42.webp (53.084 byte), https://science.nasa.gov/wp-content/uploads/2023/04/orion-nebula-xlarge_web-jpg.webp — NASA, ESA, M. Robberto (STScI/ESA) e Hubble Space Telescope Orion Treasury Project Team; assets/m1.webp (181.836 byte), https://science.nasa.gov/wp-content/uploads/2023/04/crab-nebula-mosaic-jpg.webp — NASA, ESA, J. Hester e A. Loll (Arizona State University). Fonti e crediti: https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-42/ e https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-1/ . Immagini scientifiche elaborate, non colori garantiti a occhio nudo; proiezione su un piano di riferimento, non texture volumetriche. Orientazione dell’immagine approssimata, non registrazione astrometrica. Nessuna immagine generata con IA.

3C 273: aggiunti disco e getto illustrativi; estensione del getto ~300.000 a.l. come indicato da NASA nel 2024: https://science.nasa.gov/missions/hubble/nasas-hubble-takes-the-closest-ever-look-at-a-quasar/ . Orientamento tridimensionale, colore e luminosità non calibrati; disco e raggio del nucleo convenzionali, non stime astrometriche. Il salto mostra il getto; lo zoom permette di esplorare il centro. Conservate le approssimazioni cosmologiche già dichiarate.

## Calendario continuo e giro delle comete — 0.1.12

Rimosso l’arresto automatico al 1° gennaio 2050. Il tempo del cielo continua e la data è visibile nel dock. Oltre il 2050 i pianeti proseguono su ellissi kepleriane con elementi fissati al confine del modello precedente e fase continua: si evita di extrapolare indefinitamente i coefficienti secolari. L’avviso «Orbite dimostrative oltre il 2050» resta visibile; non sono efemeridi accurate per tali epoche. Le comete restano modelli a due corpi dagli elementi JPL al 2026, non previsioni precise dei successivi ritorni.

Il pulsante Un giro completo · 20 s imposta il moltiplicatore del cielo in base a 360/n giorni della cometa selezionata, mostra l’avanzamento e mette in pausa dopo un periodo esatto dalla fase corrente, anche attraversando il 2050. Non modifica il tempo di viaggio o gli orologi Terra/astronave. Cambiare manualmente il moltiplicatore o selezionare un altro oggetto interrompe la dimostrazione. Il limite di formato Date viene gestito mostrando gli anni trascorsi, senza interrompere l’animazione.
