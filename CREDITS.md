# Créditos y licencias

ORBITA usa mapas, modelos, fotografías, datos y software de terceros. Aquí se indican su origen, su licencia y los cambios realizados. ORBITA no está afiliada a la NASA, la ESA ni ninguna otra entidad citada, ni cuenta con su respaldo.

## 1. Texturas

### Solar System Scope (CC BY 4.0)

Texturas de [Solar System Scope](https://www.solarsystemscope.com/textures/) (INOVE), distribuidas con licencia [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

- **Sol, Mercurio, Venus** (superficie y atmósfera), **Marte, Júpiter, Saturno** (planeta y anillos), **Urano y Neptuno**.
- **Tierra**: superficie, nubes, luces nocturnas y reflejos.
- **Luna**.

**Cambios realizados:** se redimensionaron a varios niveles; los mapas se convirtieron a WebP y los anillos se redujeron a un perfil radial en PNG. Se ajustó el color de Marte. El de Neptuno se llevó a su tono real, más pálido, según Irwin y otros (2024). Las miniaturas se generaron a partir de estos mapas.

### NASA (sin copyright, según el repositorio)

De [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources):

- **Marte:** Fobos y Deimos.
- **Saturno:** Titán (con su bruma).
- **Urano:** Miranda, Ariel, Umbriel, Titania y Oberón.
- **Plutón:** Caronte.

Mapas de NASA/JPL:

| Cuerpo | Imagen | Crédito |
|---|---|---|
| Plutón | [PIA11707](https://photojournal.jpl.nasa.gov/catalog/PIA11707) | NASA/Johns Hopkins University Applied Physics Laboratory/Southwest Research Institute |
| Ceres | [PIA20354](https://photojournal.jpl.nasa.gov/catalog/PIA20354) | NASA/JPL-Caltech/UCLA/MPS/DLR/IDA |
| Encélado | [PIA18435](https://photojournal.jpl.nasa.gov/catalog/PIA18435), en la [versión modificada de Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Color_map_of_Enceladus_PIA18435_(modified).jpg) (dominio público) | NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute |

**Cambios realizados:** se redimensionaron, se convirtieron a WebP y se ajustó el color de varios. En Plutón y las lunas de Urano, las zonas sin imagen se rellenaron con el color medio del terreno vecino: **ese relleno no representa terreno observado**.

### Mapas de lunas del USGS (dominio público)

De [USGS Astrogeology Science Center](https://astrogeology.usgs.gov/search):

- **Ío, Europa, Ganimedes y Calisto:** mosaicos de Voyager y Galileo. NASA/JPL/USGS. El color de Europa, de NASA Solar System Treks.
- **Mimas:** mosaico de Cassini. NASA/JPL-Caltech/Space Science Institute/DLR.
- **Tetis, Dione, Rea y Jápeto:** mosaicos de Cassini y Voyager. NASA/JPL-Caltech/Space Science Institute/USGS.
- **Tritón:** mosaico en color de Voyager 2. NASA/JPL/USGS.
- **Titán:** suelo y mares, a partir de mosaicos de Cassini. NASA/JPL-Caltech/Space Science Institute/ASI/USGS.

Sustituyen a los mapas anteriores de esas lunas. **Cambios realizados:** se redujeron, se ajustaron el brillo y el color, y las zonas sin imagen se rellenaron con el color medio de alrededor: **ese relleno no representa terreno observado**. El color de Titán es artificial.

### Relieve

| Cuerpo | Datos | Crédito | Condiciones |
|---|---|---|---|
| Mercurio | [MESSENGER Global DEM 665 m](https://astrogeology.usgs.gov/search/map/mercury_messenger_global_dem_665m) (2016) | K. Becker, USGS Astrogeology Science Center; NASA/Arizona State University/Johns Hopkins APL/Carnegie Institution for Science | Sin restricciones; pide citar a los autores |
| Venus | [Magellan Global Topography 4641 m](https://astrogeology.usgs.gov/search/map/venus_magellan_global_topography_4641m) (1997) | P. Ford, G. Pettengill, F. Liu y J. Quigley (Magellan Team); USGS Astrogeology Science Center | Dominio público; pide citar a los autores |
| Marte | [MGS MOLA DEM 463 m](https://astrogeology.usgs.gov/search/map/mars_mgs_mola_dem_463m) | MOLA Team, NASA Goddard Space Flight Center; USGS Astrogeology Science Center | CC0 |
| Luna | [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720), con datos de LOLA | NASA's Scientific Visualization Studio | Material de la NASA |
| Tierra | [ETOPO 2022, 60″](https://doi.org/10.25921/fd45-gt74) | NOAA National Centers for Environmental Information (2022) | CC0 |

**Cambios realizados:** se redujeron, se convirtieron en mapas de pendiente y altura y se aumentó la altura. En Venus, las zonas sin datos se rellenaron con una superficie lisa: **ese relleno no representa terreno observado**. El mapa de color de Venus se giró 180° para que coincida. En la Tierra, el fondo del mar se aplanó.

### Estaciones de la Tierra

- **Nieve y vegetación:** [Blue Marble: Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/) (2004), producido por Reto Stöckli. Crédito: NASA Earth Observatory. La NASA pide ese crédito a quien lo use o lo vuelva a publicar.
- **Hielo marino:** media mensual 1991–2020 de [NOAA OISST v2](https://psl.noaa.gov/data/gridded/data.noaa.oisst.v2.highres.html). Datos proporcionados por NOAA PSL, Boulder, Colorado, EE. UU., desde https://psl.noaa.gov. La página pide ese reconocimiento y no indica una licencia concreta.

**Cambios realizados:** los doce mapas se redujeron, se les añadió el hielo marino y el color del mar, y se guardaron como diferencia con el mapa de Solar System Scope, en WebP.

### Imágenes de satélite de la Tierra (CC BY 4.0)

[Sentinel-2 cloudless – https://cloudless.eox.at](https://cloudless.eox.at) by [EOX IT Services GmbH](https://eox.at) (Contains modified Copernicus Sentinel data 2016). Licencia [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

- Se ven al acercarse al suelo. El navegador las pide directamente al servidor de EOX, que recibe la dirección IP del visitante, como cualquier web.
- **Cambios realizados:** se proyectan sobre el globo, con un ligero ajuste de luz. No se guardan copias en ORBITA.

### Imágenes de cerca de otros mundos (dominio público)

De [NASA Solar System Treks](https://trek.nasa.gov/):

- **Luna:** mosaico LRO WAC. NASA/GSFC/Arizona State University.
- **Marte:** Viking MDIM 2.1 en color. NASA/JPL/USGS.
- **Mercurio:** MESSENGER MDIS. NASA/Johns Hopkins APL/Carnegie Institution of Washington.
- **Venus:** radar de Magallanes. NASA/JPL/USGS.
- **Ío, Europa y Calisto:** Galileo y Voyager. NASA/JPL/USGS.
- **Ganimedes:** Juno, Galileo y Voyager. NASA/JPL/USGS.
- **Titán:** radar de Cassini. NASA/JPL-Caltech/ASI/USGS.
- **Encélado:** Cassini. NASA/JPL-Caltech/Space Science Institute.

El navegador las pide directamente al servidor de la NASA al acercarse, que recibe la dirección IP del visitante. **Cambios realizados:** se proyectan sobre el globo, se aclaran las zonas oscuras, se tiñen Venus y Titán, y Europa, Ganimedes y Calisto toman el color de su mapa general. No se guardan copias en ORBITA.

### Lugares de otros mundos

- **Nombres:** [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/), Unión Astronómica Internacional y USGS.
- **Recorridos de Curiosity y Perseverance:** NASA/JPL-Caltech, simplificados.

### Cielo de fondo

- **Vía Láctea:** [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/), de NASA/Goddard Space Flight Center Scientific Visualization Studio (Ernie Wright). Datos de Gaia DR2: ESA/Gaia/DPAC.
- **Nebulosas:** mapa de hidrógeno (Hα) de D. P. Finkbeiner (2003, *ApJS* 146, 407), distribuido por [NASA LAMBDA](https://lambda.gsfc.nasa.gov/). Reúne los sondeos WHAM, VTSS y SHASSA, financiados por la National Science Foundation. El archivo no indica una licencia concreta.

**Cambios realizados:** los dos mapas se combinaron en uno, con más contraste y brillo, y se convirtieron a WebP. Las posiciones y las formas son las observadas; **el color rojo y la intensidad de las nebulosas son artísticos**: a simple vista casi no se verían.

## 2. Modelos 3D

De [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources):

- **Estación Espacial Internacional**: sin modificar.
- **Voyager, Pioneer 10, Galileo, Cassini-Huygens, Juno y Parker Solar Probe**: texturas reducidas y convertidas a WebP. El modelo de Pioneer 10 se usa también para Pioneer 11, su gemela. El cuerpo de Galileo, violeta en el original, se ha pintado de negro.
- **New Horizons**: de [NASA Science](https://science.nasa.gov/mission/new-horizons/), con las texturas también reducidas.
- **Hubble (A), James Webb (B), Apollo Lunar Module, Perseverance e Ingenuity**: texturas reducidas; al módulo lunar, al Webb y a Perseverance se les ha quitado detalle.
- **Curiosity**: de [NASA Science](https://science.nasa.gov/mission/msl-curiosity/), con las texturas reducidas.
- **Bennu y Vesta**: formas de OSIRIS-REx y Dawn.

De otras fuentes:

- **Eros**: modelo de R. Gaskell (2008) a partir de NEAR Shoemaker, [NASA Planetary Data System](https://sbn.psi.edu/pds/resource/erosshape.html).
- **Itokawa**: modelo de R. Gaskell y otros a partir de Hayabusa. [ISAS/JAXA](https://data.darts.isas.jaxa.jp/pub/hayabusa/shape/).
- **Ryugu**: modelo de S. Watanabe y otros (2019) a partir de Hayabusa2. [ISAS/JAXA](https://data.darts.isas.jaxa.jp/pub/hayabusa2/).
- **Didymos y Dimorphos**: modelos de la misión DART, [NASA NAIF](https://naif.jpl.nasa.gov/pub/naif/pds/pds4/dart/dart_spice/).
- **Pallas, Psyche y Apofis**: [DAMIT](https://damit.cuni.cz/projects/damit/), licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Marsset y otros (2020), Viikinkoski y otros (2018) y Ďurech y otros (2026), respectivamente.
- **67P/Churiúmov-Guerasimenko**: Gaskell, Jorda, Capanna, Hviid y Gutiérrez, *SPC SHAP5 cartesian plate model for comet 67P*, RO-C-MULTI-5-67P-SHAPE-V2.0, [NASA Planetary Data System](https://pdssbn.astro.umd.edu/holdings/ro-c-multi-5-67p-shape-v2.0/dataset.shtml) y ESA Planetary Science Archive, 2017.

**Modelos propios:** Sputnik 1, Vostok 1, Orion y los módulos de mando y servicio del Apolo se han hecho para ORBITA con formas sencillas, a partir de sus medidas publicadas.

**Cambios realizados en los asteroides:** se centraron, normalizaron, simplificaron y convirtieron a un formato binario propio. Las rocas, los cráteres pequeños y los tonos se añaden al dibujarlos y son inventados. El cráter de Dimorphos es una recreación.

## 3. Fotografías

Obtenidas de la [NASA Image and Video Library](https://images.nasa.gov/). Se recortaron los bordes uniformes, se redujeron a un máximo de 1280 px y se convirtieron a WebP.

| Tema | Identificador | Crédito |
|---|---|---|
| Sol | GSFC_20171208_Archive_e001953 | NASA/GSFC/SDO |
| Sol | PIA22661 | NASA/GSFC/Solar Dynamics Observatory |
| Mercurio | PIA11411 | NASA/JHUAPL/Carnegie Institution |
| Mercurio | PIA10359 | NASA/JHUAPL/ASU/Carnegie Institution |
| Venus | PIA23791 | NASA/JPL-Caltech |
| Venus | S91-50688 | NASA/JPL |
| Tierra | GSFC_20171208_Archive_e000676 | NASA |
| Tierra (recreación) | GSFC_20171208_Archive_e001282 | NASA/GSFC |
| Luna | 6900937, 6901250 | NASA |
| Marte | PIA24542, PIA24543 | NASA/JPL-Caltech/MSSS |
| Marte | PIA00003 | NASA/JPL/USGS |
| Fobos | PIA10368 | NASA/JPL-Caltech/University of Arizona |
| Deimos | PIA11826 | NASA/JPL-Caltech/University of Arizona |
| Ceres | PIA21906, PIA21078 | NASA/JPL-Caltech/UCLA/MPS/DLR/IDA |
| Vesta | PIA14894 | NASA/JPL-Caltech/UCLA/MPS/DLR/IDA |
| Apofis | PIA24168 | NASA/JPL-Caltech, NSF/AUI/GBO |
| Encke | PIA07222 | NASA/JPL-Caltech/Univ. of Minnesota |
| Hale-Bopp | KSC-97pc472, STS083-507-023 | NASA/KSC, NASA/JSC |
| NEOWISE | iss063e040094, AFRC2020-0073-1 | NASA/JSC, NASA/Lauren Hughes |
| ʻOumuamua (ilustración) | PIA22357 | NASA/ESA/STScI |
| Borisov | [Hubble](https://science.nasa.gov/mission/hubble/) | NASA, ESA, D. Jewitt (UCLA) |
| 3I/ATLAS | [Hubble](https://science.nasa.gov/mission/hubble/) | NASA, ESA, STScI, D. Jewitt (UCLA), M.-T. Hui (Shanghai Astronomical Observatory) |
| Didymos y Dimorphos (ilustración) | PIA25329 | NASA/Johns Hopkins APL/Steve Gribben |
| Júpiter | PIA21775, PIA21641, PIA21985 | NASA/JPL-Caltech/SwRI/MSSS |
| Ío | PIA02308 | NASA/JPL/University of Arizona |
| Europa | PIA19048 | NASA/JPL-Caltech/SETI Institute |
| Ganimedes | PIA00716 | NASA/JPL |
| Calisto | PIA03456 | NASA/JPL/DLR |
| Saturno | PIA17172, PIA14934 | NASA/JPL-Caltech/SSI |
| Saturno | PIA11682 | NASA/JPL/SSI |
| Encélado | PIA17198 | NASA/JPL-Caltech/SSI |
| Titán | PIA06230 | NASA/JPL/SSI |
| Titán | PIA07232 | ESA/NASA/JPL/University of Arizona |
| Titán | PIA20016 | NASA/JPL/University of Arizona/University of Idaho |
| Urano | PIA18182 | NASA/JPL-Caltech |
| Urano | PIA02963 | NASA/JPL/STScI |
| Urano | PIA00346 | NASA/JPL |
| Neptuno | PIA01492, PIA00063 | NASA/JPL |
| Tritón | PIA02246 | NASA/JPL |
| Plutón | PIA20213, PIA19856 | NASA/JHUAPL/SwRI |
| Caronte | PIA19968 | NASA/JHUAPL/SwRI |
| Nix | PIA20287 | NASA/JHUAPL/SwRI |
| Kerberos | PIA20034 | NASA/JHUAPL/SwRI |
| Las cinco lunas de Plutón | PIA20033 | NASA/JHUAPL/SwRI |
| Eris | PIA03034 | NASA/JPL/Caltech |
| Sedna | PIA05568 | NASA/Caltech |
| ISS | s132e013215, iss066e080651 | NASA |
| Sputnik 1 | sputnik_replica | NSSDC, NASA; dominio público, vía [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Sputnik_asm.jpg) |
| Vostok 1 | vostok_capsule | SiefkinDR, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), vía [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gagarin_Capsule.jpg). Convertida a WebP; se distribuye con la misma licencia |
| Hubble | s125e011768 | NASA |
| Hubble | PIA12110 | NASA/STScI |
| James Webb | GSFC_20171208_Archive_e000357 | NASA/Chris Gunn |
| James Webb | webb_deep_field | NASA, ESA, CSA, STScI; dominio público, vía [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Webb%27s_First_Deep_Field.jpg) |
| Apolo 11 | as11-44-6642, 6900937 | NASA |
| Apolo 13 | 7010516, as13-62-8929 | NASA |
| Artemis I | art001e000672, art001e002092 | NASA |
| Artemis II | art002e009288, art002e012279 | NASA |
| Curiosity | PIA24543 | NASA/JPL-Caltech/MSSS |
| Curiosity | PIA15980 | NASA/JPL-Caltech/Univ. of Arizona |
| Perseverance | PIA26344, PIA24542 | NASA/JPL-Caltech/MSSS |
| Ingenuity | PIA24547 | NASA/JPL-Caltech/ASU/MSSS |
| Ingenuity | PIA26243 | NASA/JPL-Caltech |
| Voyager 1 y 2 | PIA21741 | NASA/JPL-Caltech |
| Voyager 1 | PIA23645 | NASA/JPL-Caltech |
| Voyager 1 | PIA21746 | NASA/JPL-Caltech/KSC |
| Pioneer 10 | ARC-1972-AC72-2135, ARC-1972-AC72-1338 | NASA Ames |
| Pioneer 11 (ilustración) | ARC-2000-80-HC-251 | NASA Ames |
| Galileo | s34-72-070 | NASA/JSC |
| Galileo | PIA00342 | NASA/JPL/USGS |
| Galileo | PIA00139 | NASA/JPL |
| Cassini-Huygens | PIA04603 | NASA/JPL |
| New Horizons | KSC-05pd2460 | NASA/KSC |
| Juno | PIA21390 | NASA/JPL-Caltech/SwRI/MSSS |
| Juno | PIA26234 | NASA/JPL-Caltech/SwRI/MSSS; Ted Stryk |
| Juno | PIA13905 | NASA/JPL-Caltech/LMSS |
| Parker Solar Probe | KSC-20180419-PH_KLS01_0054 | NASA/Kim Shiflett |
| Parker Solar Probe | KSC-20180812-PH_GEB01_0033 | NASA/Glenn Benson |

El uso de este material sigue las [normas de imágenes y medios de la NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/). Para usos comerciales conviene revisarlas, sobre todo si aparecen personas identificables o material de otras entidades, como la ESA.

## 4. Datos científicos

- **Posiciones de los planetas:** elementos keplerianos aproximados de E. M. Standish, [JPL Solar System Dynamics](https://ssd.jpl.nasa.gov/planets/approx_pos.html).
- **Lunas, asteroides, cometas y sondas:** [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/). También aporta los valores de referencia de las pruebas.
- **Apolo 11 y 13:** R. W. Orloff, *Apollo by the Numbers*, [NASA SP-2000-4029](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4029.pdf).
- **Recorridos de Curiosity, Perseverance e Ingenuity:** mapas de situación de NASA/JPL-Caltech.
- **Troyanos y disco disperso:** [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html). Las fuentes de cada región están en su ficha.
- **Posición de la Luna:** serie abreviada de Jean Meeus, *Astronomical Algorithms*.
- **Fichas de los cuerpos:** [NASA NSSDCA](https://nssdc.gsfc.nasa.gov/planetary/factsheet/), JPL SSD, [NASA Science](https://science.nasa.gov/solar-system/) y ESA. Los planetas enanos, Sedna, las lunas de Plutón y los asteroides, además, artículos científicos enlazados en «Fuentes y certeza», dentro de cada ficha.
- **Recuento de lunas de Júpiter y Saturno (2026):** [EarthSky](https://earthsky.org/space/more-moons-for-jupiter-and-saturn-total-satellite-discoveries/), a partir del Minor Planet Center.

### Geografía y satélites artificiales

- **Fronteras y países:** [Natural Earth](https://www.naturalearthdata.com/), dominio público. Las fronteras siguen su criterio, el control de hecho: **no expresan una posición política de ORBITA**. Se simplificaron y se convirtieron a un formato binario propio, y se actualizaron algunos nombres.
- **Ciudades y regiones:** [GeoNames](https://www.geonames.org/), licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Se seleccionaron las ciudades, se tradujeron los nombres con los datos de GeoNames y se redondearon las cifras de población.
- **Órbitas de satélites artificiales:** [CelesTrak](https://celestrak.org/). Se descargan al activar esa capa y se guardan 12 horas en el navegador.

### Estrellas, galaxias y fondo cósmico

Los prepara `scripts/build-cosmos.mjs`, que selecciona, combina y redondea los datos de estos catálogos, obtenidos de [VizieR](https://vizier.cds.unistra.fr/) (CDS, Estrasburgo; DOI [10.26093/cds/vizier](https://doi.org/10.26093/cds/vizier)):

- **Estrellas brillantes:** XHIP, Anderson y Francis 2012 (V/137D), a partir de Hipparcos (ESA).
- **Estrellas cercanas:** Gaia Catalogue of Nearby Stars, Gaia Collaboration, Smart et al. 2021 (J/A+A/649/A6). Datos de la misión [Gaia](https://www.cosmos.esa.int/gaia) de la ESA, procesados por el consorcio [DPAC](https://www.cosmos.esa.int/web/gaia/dpac/consortium).
- **Constelaciones, nombres y objetos de Messier del observatorio:** [d3-celestial](https://github.com/ofrohn/d3-celestial), © 2015 Olaf Frohn, licencia BSD de tres cláusulas (`licenses/d3-celestial.txt`). Se redujeron y se tradujeron nombres.
- **Cielo en otros espectros y fotos del telescopio:** servicio [hips2fits](https://alasky.cds.unistra.fr/hips-image-services/hips2fits) del CDS, Estrasburgo. Infrarrojo: IRAS/IRIS y AllWISE (IPAC/NASA). Ultravioleta: GALEX (STScI/NASA). Rayos X: ROSAT (MPE). Radio: Haslam 408 MHz (LAMBDA/NASA) y NVSS (NRAO/AUI/NSF). Visible: Digitized Sky Survey (STScI/NASA), coloreado por el CDS. Colores asignados.
- **Lluvias de meteoros:** [Organización Internacional de Meteoros](https://www.imo.net/). **Acercamientos de asteroides:** NASA/JPL CNEOS.
- **Nombres de estrellas:** Grupo de Trabajo sobre Nombres de Estrellas de la [Unión Astronómica Internacional](https://www.iau.org/), licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Algunos se han traducido.
- **Grupo Local:** McConnachie 2012 (J/AJ/144/4).
- **Galaxias:** Kourkchi y Tully 2017 (J/ApJ/843/16) y Tully 2015 (J/AJ/149/171).
- **Cuásares:** Milliquas 8, Flesch 2023 (VII/294).
- **Fondo cósmico de microondas:** mapa ILC de nueve años de WMAP, NASA/WMAP Science Team, en [LAMBDA](https://lambda.gsfc.nasa.gov/).

### Exoplanetas

This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program. Tabla «Planetary Systems Composite Parameters», DOI [10.26133/NEA13](https://doi.org/10.26133/NEA13), agrupada por estrella y redondeada con `scripts/build-exoplanets.mjs`.

## 5. Sonido

La música y los efectos se sintetizan en el navegador con código propio (Web Audio), sin grabaciones ni muestras de terceros. La narración usa las voces del navegador o del sistema. En el espacio no hay sonido audible: es una **representación artística**.

## 6. Código y tipografías

### Ruido simplex, webgl-noise (MIT)

Adaptado de [webgl-noise](https://github.com/stegu/webgl-noise) en `src/scene/shaders/common.ts`.

```text
Copyright (C) 2011 by Ashima Arts (Simplex noise)
Copyright (C) 2011-2016 by Stefan Gustavson (Classic noise and others)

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
```

### Tipografías

Space Grotesk e Inter, distribuidas por [Fontsource](https://fontsource.org/) con licencia [SIL Open Font License 1.1](https://openfontlicense.org/).

### Bibliotecas principales

| Biblioteca | Licencia |
|---|---|
| React, Three.js, React Three Fiber, Drei, React Three Postprocessing, Framer Motion, Zustand, Tailwind CSS, satellite.js | MIT |
| postprocessing | Zlib |
| Lucide | ISC |
| GSAP | [Licencia estándar «sin cargo»](https://gsap.com/standard-license) |
| Decodificador [Draco](https://github.com/google/draco) (Google), en `public/draco/` | Apache 2.0 |

Los textos completos están en los paquetes o repositorios correspondientes.
