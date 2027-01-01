# Lampo 2.1.0

Simulazione, scena 3D, aerei, navi, missile, sottomarino, monumenti e suoni di Sala Zero. Nessuna libreria esterna: la grafica usa il motore di Sala Zero, il motore della Terra nasce in Bolide. Le fotografie storiche linkate nella guida sono servite solo come confronto e non sono nel gioco.

## Terra, rilievo e colori (cartella `dati/`)

- **Quote** (`hiroshima`, `nagasaki`, `novaja`, `nevada`, `bravo`, `baker`, file `.gz`) e linea di costa di `giappone.webp` e `newyorkr.webp`: [Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/), ricampionate. © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- **Quote di New York** (`newyork.gz`): [USGS 3D Elevation Program](https://www.usgs.gov/3d-elevation-program), dominio pubblico, ricampionate. Map services and data available from U.S. Geological Survey, National Geospatial Program.
- **Edifici di New York** (`newyork-citta.gz`): [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), estratto [BBBike](https://download.bbbike.org/osm/bbbike/NewYork/) del 19 dicembre 2026. Sagome semplificate in scatole; dove manca l'altezza è stimata. Questo file è una banca dati derivata e si può riusare con la licenza [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- **Colori dei luoghi** (`*0.webp`, `*1.webp`, `*2.webp`) e **regioni** (`giappone.webp`, `novajar.webp`, `nevadar.webp`, `newyorkr.webp`): immagini Sentinel-2 L2A raccolte tra il 2019 e il 2023, composte, schiarite e ridotte. Contains modified Copernicus Sentinel data 2019-2023. [Condizioni d'uso](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice), copia letta dall'[archivio aperto Sentinel-2 COG](https://registry.opendata.aws/sentinel-2-l2a-cogs/).
- **Terra dallo spazio** (`globo.webp`, `globo-p.webp`): [NASA Blue Marble Next Generation](https://visibleearth.nasa.gov/collection/1484/blue-marble), NASA Earth Observatory, ridotta e corretta nei colori.
- **Nuvole** (`nuvole.webp`): ricavate da un'immagine VIIRS Suomi NPP Corrected Reflectance del 21 settembre 2022. We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS).

Le istituzioni citate non hanno approvato il gioco e non rispondono dell'uso dei dati.

## Formule

- S. Glasstone, P. J. Dolan, *[The Effects of Nuclear Weapons](https://www.abomb1.org/nukeffct/enw77b1.html)*, 1977: onda d'urto, potenza luminosa, raggio della palla di fuoco, altezza della nube, esplosioni sott'acqua e sottoterra.
- S. N. Ward, E. Asphaug, *Asteroid impact tsunami*, Icarus 145, 2000: onde del mare.
- K. R. Housen, K. A. Holsapple, *Ejecta from impact craters*, Icarus 211, 2011: velocità dei detriti.

Le formule sono riscritte da noi; l'aspetto della nube è tarato sulle altezze e sui tempi documentati delle prove reali.
