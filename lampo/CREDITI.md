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

## Formule

- H. L. Brode, *[Analytic Approximations to Dynamic Pressure and Impulse and Other Fits for Nuclear Blasts](https://contrails.library.iit.edu/item/164250)*, 1983: pressione a terra secondo distanza e quota, per gli anelli della mappa.

- S. Glasstone, P. J. Dolan, *[The Effects of Nuclear Weapons](https://www.abomb1.org/nukeffct/enw77b1.html)*, 1977: onda d'urto, potenza luminosa, raggio della palla di fuoco, altezza della nube, esplosioni sott'acqua e sottoterra.
- S. N. Ward, E. Asphaug, *Asteroid impact tsunami*, Icarus 145, 2000: onde del mare.
- K. R. Housen, K. A. Holsapple, *Ejecta from impact craters*, Icarus 211, 2011: velocità dei detriti.

Le formule sono riscritte da noi; l'aspetto della nube è tarato sulle altezze e sui tempi documentati delle prove reali.
