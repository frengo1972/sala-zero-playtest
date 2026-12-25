# Bolide 0.1.0

Simulazione, scena 3D e suoni di Sala Zero. Nessuna libreria esterna: la grafica usa il motore di Sala Zero.

## Terra, rilievo e colori (cartella `dati/`)

- **Quote** (`arizona.gz`, `tunguska.gz`): [Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/), ricampionate. © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- **Colori entro 8 km** (`arizona0.webp`, `tunguska0.webp`): immagini Sentinel-2 L2A raccolte tra il 2020 e il 2023, composte, schiarite e ridotte. Contains modified Copernicus Sentinel data 2020-2023. [Condizioni d'uso](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice), copia letta dall'[archivio aperto Sentinel-2 COG](https://registry.opendata.aws/sentinel-2-l2a-cogs/).
- **Colori tra 8 e 49 km** (`arizona1–2.webp`, `tunguska1–2.webp`): provvisori, da NASA Blue Marble con il rilievo Copernicus indicato sopra.
- **Terra dallo spazio** (`globo.webp`, `globo-p.webp`, `arizonar.webp`, `tunguskar.webp`): [NASA Blue Marble Next Generation](https://visibleearth.nasa.gov/collection/1484/blue-marble), NASA Earth Observatory, ridotta e corretta nei colori.
- **Nuvole** (`nuvole.webp`): ricavate da un'immagine VIIRS Suomi NPP Corrected Reflectance del 21 settembre 2022. We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS).

Le istituzioni citate non hanno approvato il gioco e non rispondono dell'uso dei dati.

## Formule

- G. S. Collins, H. J. Melosh, R. A. Marcus, *Earth Impact Effects Program*, Meteoritics & Planetary Science 40, 2005: crateri, detriti, onda d'urto, calore, terremoto.
- K. R. Housen, K. A. Holsapple, *Ejecta from impact craters*, Icarus 211, 2011: velocità dei detriti.
- C. F. Chyba, P. J. Thomas, K. J. Zahnle, *The 1908 Tunguska explosion*, Nature 361, 1993: limite al calore durante l'ingresso.
- S. N. Ward, E. Asphaug, *Asteroid impact tsunami*, Icarus 145, 2000: onde del mare.

Le formule sono riscritte da noi. Le tarature sono controllate su eventi reali con `verifiche/bolide-fisica.mjs` nel laboratorio.
