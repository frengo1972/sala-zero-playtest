# Lampo 2.3.0

Simulazione, scena 3D, aerei, navi, missile, sottomarino, monumenti e suoni di Sala Zero. La grafica usa il motore di Sala Zero, il motore della Terra nasce in Bolide. L'unica libreria esterna è Leaflet, per la mappa. Le fotografie storiche linkate nella guida sono servite solo come confronto e non sono nel gioco.

## Terra, rilievo e colori (cartella `dati/`)

- **Quote** (`hiroshima`, `nagasaki`, `novaja`, `nevada`, `bravo`, `baker`, file `.gz`) e linea di costa di `giappone.webp` e `newyorkr.webp`: [Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/), ricampionate. © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- **Quote di New York** (`newyork.gz`): [USGS 3D Elevation Program](https://www.usgs.gov/3d-elevation-program), dominio pubblico, ricampionate. Map services and data available from U.S. Geological Survey, National Geospatial Program.
- **Edifici di New York** (`newyork-citta.gz`): [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), estratto [BBBike](https://download.bbbike.org/osm/bbbike/NewYork/) del 19 dicembre 2026. Sagome semplificate in scatole; dove manca l'altezza è stimata. Questo file è una banca dati derivata e si può riusare con la licenza [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- **Colori dei luoghi** (`*0.webp`, `*1.webp`, `*2.webp`) e **regioni** (`giappone.webp`, `novajar.webp`, `nevadar.webp`, `newyorkr.webp`): immagini Sentinel-2 L2A raccolte tra il 2019 e il 2023, composte, schiarite e ridotte. Contains modified Copernicus Sentinel data 2019-2023. [Condizioni d'uso](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice), copia letta dall'[archivio aperto Sentinel-2 COG](https://registry.opendata.aws/sentinel-2-l2a-cogs/).
- **Terra dallo spazio** (`globo.webp`, `globo-p.webp`): [NASA Blue Marble Next Generation](https://visibleearth.nasa.gov/collection/1484/blue-marble), NASA Earth Observatory, ridotta e corretta nei colori.
- **Nuvole** (`nuvole.webp`): ricavate da un'immagine VIIRS Suomi NPP Corrected Reflectance del 21 settembre 2022. We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS).

Le istituzioni citate non hanno approvato il gioco e non rispondono dell'uso dei dati.

## Materiali fotografici (cartella `dati/`)

- **`materia.webp` e `rilievi.webp`**: colore, rilievo e ruvidità di quattordici superfici fotografate, da [Poly Haven](https://polyhaven.com/textures), licenza [CC0 1.0](https://polyhaven.com/license), ridotte a 512 pixel e normalizzate: [metal_plate_02](https://polyhaven.com/a/metal_plate_02), [rusty_metal_02](https://polyhaven.com/a/rusty_metal_02), [rubber_tiles](https://polyhaven.com/a/rubber_tiles), [denim_fabric_06](https://polyhaven.com/a/denim_fabric_06), [concrete_wall_008](https://polyhaven.com/a/concrete_wall_008), [rubble](https://polyhaven.com/a/rubble), [concrete_debris](https://polyhaven.com/a/concrete_debris), [roof_tiles_14](https://polyhaven.com/a/roof_tiles_14), [dark_planks](https://polyhaven.com/a/dark_planks), [burned_ground_01](https://polyhaven.com/a/burned_ground_01), [dry_ground_rocks](https://polyhaven.com/a/dry_ground_rocks), [forrest_ground_01](https://polyhaven.com/a/forrest_ground_01), [asphalt_02](https://polyhaven.com/a/asphalt_02), [coral_ground_02](https://polyhaven.com/a/coral_ground_02).

## Hiroshima e Nagasaki nel 1945

- **Edifici** (`hiroshima-citta.gz`, `nagasaki-citta.gz`), suolo (`hiroshima0.webp`, `nagasaki0.webp`) e quote vicine: generati da Sala Zero sul rilievo Copernicus e sulle immagini Sentinel-2 citati sopra, dopo aver tolto la città di oggi. Posizione e misure di alcuni edifici noti sono arrotondate da dati pubblici; case e strade sono verosimili, non una pianta storica. I fiumi sono quelli di oggi.

## Mappa degli anelli

- **Mappa stradale**: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licenza ODbL, dai server della fondazione secondo le loro [condizioni d'uso](https://operations.osmfoundation.org/policies/tiles/). Non è copiata nel gioco: si scarica solo quando si apre la mappa.
- **Città della ricerca** (`dati/luoghi.json`): [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/), dominio pubblico, ridotte a nome, paese e posizione.
- **Leaflet 1.9.4** (`js/vendor/leaflet.js`, `leaflet.css`): [leafletjs.com](https://leafletjs.com), licenza BSD a 2 clausole in `js/vendor/leaflet-LICENSE.txt`.

## Foto reali da confrontare (cartella `foto/`)

Copie ridotte a 1000 pixel, in WebP, senza ritocchi. Le pagine di Wikimedia Commons sono state controllate il 1 gennaio 2027. Nessuno degli autori o delle istituzioni ha approvato il gioco.

- `casa-lampo.webp`, `casa-vernice.webp`, `casa-tetto.webp`, `casa-crollo.webp`: fotogrammi del filmato ufficiale della Casa n. 1, prova Annie, governo degli Stati Uniti, 17 marzo 1953, ritagliati da una riproduzione della sequenza. Pubblico dominio come opera del governo federale. [Pagina di riferimento della stessa casa](https://commons.wikimedia.org/wiki/File:House_1953_Nevada_Nuclear_Test_5_psi.jpg).
- `portelli.webp`: [Portelli dei missili aperti](https://commons.wikimedia.org/wiki/File:USS_Ohio_%28SSBN-726%29_hatches.jpg), PH1 Anderson, U.S. Navy, 1981. Pubblico dominio.
- `uscita.webp`: [Il missile esce dal mare](https://commons.wikimedia.org/wiki/File:A_Trident_Missile_Breaks_the_Surface_After_Being_Fired_from_HMS_Vanguard_MOD_45151581.jpg), Lt Stuart Antrobus RN, © Crown copyright, 11 ottobre 2005. Open Government Licence v1.0.
- `accensione.webp`: [Accensione sopra l’acqua](https://commons.wikimedia.org/wiki/File:UGM-133A_Trident_II_launch_in_June_2014.JPG), U.S. Navy, 2 giugno 2014. Pubblico dominio.
- `volo.webp`: [Il missile sale](https://commons.wikimedia.org/wiki/File:180326-N-UK333-189_%2841145118741%29.jpg), National Museum of the U.S. Navy, 26 marzo 2018. Pubblico dominio.
- `manhattan.webp`: [Lower Manhattan dall’alto](https://commons.wikimedia.org/wiki/File:Lower_Manhattan_Aerial.JPG), Ibagli, 19 luglio 2009. Pubblico dominio.
- `spazio.webp`: [New York dalla Stazione spaziale](https://commons.wikimedia.org/wiki/File:ISS-47_New_York_City.jpg), NASA, Jeffrey Williams, 18 maggio 2016. Pubblico dominio.
- `b29.webp`: [B-29 in volo](https://commons.wikimedia.org/wiki/File:Boeing_B-29_Superfortress_USAF.JPG), Autore non indicato, anni Quaranta. Pubblico dominio.
- `hiroshima.webp`: [La nube vista dall’Enola Gay](https://commons.wikimedia.org/wiki/File:Atomic_cloud_over_Hiroshima_-_NARA_542192_-_Edit.jpg), George R. Caron, 6 agosto 1945. Pubblico dominio.
- `kure.webp`: [La nube vista da Kure](https://commons.wikimedia.org/wiki/File:Atomic_cloud_over_Hiroshima_from_the_Kure_Naval_Arsenal.jpg), Masami Oki, 6 agosto 1945. Pubblico dominio.
- `rovine.webp`: [La città dopo](https://commons.wikimedia.org/wiki/File:Hiroshima_aftermath.jpg), U.S. Navy, 1945. Pubblico dominio.
- `palla.webp`: [La palla di fuoco](https://commons.wikimedia.org/wiki/File:Nagasaki_mushroom_cloud.jpg), Autore ignoto, 9 agosto 1945. Pubblico dominio.
- `nagasaki.webp`: [La nube vista dal B-29](https://commons.wikimedia.org/wiki/File:Nagasakibomb.jpg), Charles Levy, 9 agosto 1945. Pubblico dominio.
- `koyagi.webp`: [La nube vista da Koyagi-jima](https://commons.wikimedia.org/wiki/File:Atomic_cloud_over_Nagasaki_from_Koyagi-jima.jpeg), Hiromichi Matsuda, 9 agosto 1945. Pubblico dominio.
- `bravo.webp`: [Castle Bravo](https://commons.wikimedia.org/wiki/File:Castle_Bravo_Blast.jpg), U.S. Department of Energy, 1 marzo 1954. Pubblico dominio.
- `romeo.webp`: [Castle Romeo](https://commons.wikimedia.org/wiki/File:Castle_Romeo.jpg), U.S. Department of Energy, 27 marzo 1954. Pubblico dominio.
- `baker.webp`: [Baker, sott’acqua](https://commons.wikimedia.org/wiki/File:Crossroads_baker_explosion.jpg), U.S. Army Signal Corps, 25 luglio 1946. Pubblico dominio.
- `sedan.webp`: [Sedan, sottoterra](https://commons.wikimedia.org/wiki/File:Storax_Sedan_nuke.jpg), Governo degli Stati Uniti, 6 luglio 1962. Pubblico dominio.
- `cratere.webp`: [Il cratere di Sedan](https://commons.wikimedia.org/wiki/File:Sedan_Plowshare_Crater.jpg), Governo degli Stati Uniti, 1962 o dopo. Pubblico dominio.
- `tu95.webp`: [Tu-95 in volo](https://commons.wikimedia.org/wiki/File:Tupolev_Tu-95_Bear_side_view_1984.jpg), U.S. Navy, 1984. Pubblico dominio.
- `tu95alto.webp`: [Tu-95 dall’alto](https://commons.wikimedia.org/wiki/File:Tu-95_wingspan.jpg), Autore non indicato, non indicata. Pubblico dominio.
- **Solo collegamento, foto non copiata**: [La palla di fuoco della Zar](https://commons.wikimedia.org/wiki/File:Tsar_Bomba_fireball_1961.jpg), Ministero sovietico della costruzione di macchine medie, 30 ottobre 1961. Diritti non chiari: la foto si apre solo dalla fonte.

La foto del Vanguard contiene informazioni del settore pubblico britannico concesse con la [Open Government Licence v1.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/1/).

## Formule

- H. L. Brode, *[Analytic Approximations to Dynamic Pressure and Impulse and Other Fits for Nuclear Blasts](https://contrails.library.iit.edu/item/164250)*, 1983: pressione a terra secondo distanza e quota, per gli anelli della mappa.

- S. Glasstone, P. J. Dolan, *[The Effects of Nuclear Weapons](https://www.abomb1.org/nukeffct/enw77b1.html)*, 1977: onda d'urto, potenza luminosa, raggio della palla di fuoco, altezza della nube, esplosioni sott'acqua e sottoterra.
- S. N. Ward, E. Asphaug, *Asteroid impact tsunami*, Icarus 145, 2000: onde del mare.
- K. R. Housen, K. A. Holsapple, *Ejecta from impact craters*, Icarus 211, 2011: velocità dei detriti.

Le formule sono riscritte da noi; l'aspetto della nube è tarato sulle altezze e sui tempi documentati delle prove reali.
