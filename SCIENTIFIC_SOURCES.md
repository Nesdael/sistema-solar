# Fuentes científicas

Qué fuente respalda cada dato y con qué certeza. Las licencias y los créditos legales están en `CREDITS.md`.

## Categorías

`CLAUDE2.md` (§36) pide etiquetar el contenido así. Cada ficha lo muestra en «Fuentes y certeza» (`src/data/evidence.ts`).

| Categoría | Ejemplo actual |
|---|---|
| Datos observacionales | Fotografías, mapas de superficie, estrellas, Vía Láctea y nebulosas del fondo |
| Datos calculados | Posiciones de los planetas en cada fecha |
| Estimación científica | Capas internas, temperaturas de los núcleos |
| Reconstrucción artística | Auroras, huracanes y relámpagos de la Tierra; auroras, ciclones y penachos de los gigantes y sus lunas; terreno del cielo de Marte; grosor de las atmósferas, sonido, color y brillo de las nebulosas del fondo |
| Reconstrucción artística (superficies) | Coma, colas y chorros de los cometas, y todos sus núcleos salvo la forma de 67P; Eris, Haumea, Makemake, Sedna y sus lunas; forma y color de las lunas menores de Plutón; rocas, cráteres pequeños y tonos de los asteroides; cráter, giro y escombros de Dimorphos |
| Generación procedural | Superficie del Sol, asteroides de los cinturones, polvo cercano |
| Hipótesis | Relámpagos de Venus |
| Ciencia ficción | Efecto visual del viaje espacial |

## Fuentes en uso

| Dato | Fuente | Alcance |
|---|---|---|
| Órbitas de los planetas | [Elementos de Standish, JPL](https://ssd.jpl.nasa.gov/planets/approx_pos.html) | 1800–2050 con más precisión; 3000 a. C.–3000 d. C. en total |
| Luna | Meeus, *Astronomical Algorithms*, serie abreviada | Menos de 0,2° en las fechas de prueba |
| Sondas | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | Trayectorias resumidas en puntos; distancias y velocidades comprobadas con los valores publicados |
| Otras lunas, asteroides y cometas | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | Orientativo lejos de las fechas de los datos |
| Datos físicos | [NASA NSSDCA](https://nssdc.gsfc.nasa.gov/planetary/factsheet/), JPL, [NASA Science](https://science.nasa.gov/solar-system/), ESA | |
| Lunas conocidas de Júpiter y Saturno | [EarthSky](https://earthsky.org/space/more-moons-for-jupiter-and-saturn-total-satellite-discoveries/), a partir del Minor Planet Center | 2026 |
| Estrellas brillantes | XHIP (Anderson y Francis 2012), VizieR V/137D | 52 780 estrellas con distancia. Más allá de unos cientos de años luz el margen de error crece; las poco seguras se avisan |
| Estrellas cercanas | Gaia Catalogue of Nearby Stars (2021), VizieR J/A+A/649/A6 | 7890 a menos de 30 pársecs. Desde fuera se realzan: casi todas son invisibles a simple vista |
| Nombres de estrellas | Unión Astronómica Internacional | 301 estrellas |
| Forma de la Vía Láctea | Brazos a partir de Reid et al. (2019); distancia al centro de GRAVITY (2019) | **Recreación** con semilla fija. Solo está medida la parte cercana; el resto se prolonga por simetría. Sus estrellas son representativas |
| Grupo Local | McConnachie (2012), VizieR J/AJ/144/4 | 101 galaxias en su posición. Andrómeda y el Triángulo usan el dibujo de la Vía Láctea con su tamaño e inclinación |
| Galaxias hasta unos 250 Mpc | Kourkchi y Tully (2017) y Tully (2015) | 51 818 galaxias. La orientación de cada una es inventada |
| Laniakea | Tully et al. (2014) | El límite dibujado es un elipsoide aproximado, no el publicado |
| Red cósmica lejana | Aproximación de Zeldóvich (1970) con el espectro de Bardeen et al. (1986) | **Simulación**: misma estadística, no un mapa. Rodea al catálogo real |
| Exoplanetas y sus estrellas | [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/), tabla PSCompPars, DOI 10.26133/NEA13 | 6460 planetas de 4849 estrellas. Combina medidas de varios estudios, no siempre coherentes entre sí |
| Zona habitable | Kopparapu et al. 2013 | Límites conservadores |
| Radio de un planeta según su masa | Chen y Kipping 2017 | Solo si falta el dato; muy aproximado |
| Temperatura según el tipo espectral | Pecaut y Mamajek 2013; Cox 2000 | Solo si falta el dato |
| Medidas de estrellas destacadas | Estudios de cada una, resumidos en `data/stars.ts` (entre otros: Akeson et al. 2021, Alfa Centauri; Joyce et al. 2020, Betelgeuse; Kalari et al. 2022, R136a1) | Con su intervalo |
| Nebulosas: distancia, tamaño y edad | Páginas de NASA/Hubble y ESA; Fesen et al. (2018 y 2021) para el Velo; Gaia para la Hélice y el Anillo | Valores redondeados. Trífida, Burbuja y Ojo de Gato, distancias poco seguras: la de la Trífida va de 5000 a 9000 años luz según la fuente. **Sin contrastar:** tamaño de Orión, distancia del Ojo de Gato, expansión del Cangrejo y edades del Águila, Carina, Laguna, Trífida y Roseta |
| Galaxias: distancia, tamaño y agujero negro | McQuinn et al. (2016) para el Sombrero y el Remolino, Schweizer et al. (2008) para las Antenas, Jardel et al. (2011) y Bender et al. (2005) para los agujeros negros del Sombrero y Andrómeda, Event Horizon Telescope para M87, y NASA/Hubble y Wikipedia para el resto | Hay medidas discrepantes: Antenas, 13 o 22 Mpc; Remolino, de 7 a 8,6; Rueda de Carro, 124 o 150. **Sin contrastar:** ángulo en el cielo e inclinación de casi todas (sí la de Andrómeda), velocidad de giro del Triángulo, del Sombrero y del Remolino, y número de estrellas de la Gran Nube, el Cigarro, el Remolino y las elípticas |
| Cúmulos de estrellas: distancia y edad | Gaia para las Pléyades y las Híades (Perryman et al., 1998, la edad), NASA/Hubble para Omega Centauri, 47 Tucanae y M4, y Wikipedia para el resto | M13, de 6,8 a 7,7 kpc según la fuente; M4, de 1,7 a 1,85 |
| Agujeros negros: masa y distancia | Cygnus X-1: [Miller-Jones y otros (2021)](https://arxiv.org/abs/2102.09091). Gaia BH1: [El-Badry y otros (2022)](https://arxiv.org/pdf/2209.06833) y [Nagarajan y otros (2023)](https://arxiv.org/pdf/2312.05313). HLX-1: [NASA/Hubble](https://science.nasa.gov/asset/hubble/black-hole-eso-243-49-hlx-1/). Sagitario A*: [GRAVITY (2019)](https://arxiv.org/pdf/1904.05721) y [EHT](https://arxiv.org/pdf/2311.08680). OJ 287: [Dey y otros](https://arxiv.org/pdf/1905.02689) y, en contra, [un trabajo de 2023](https://arxiv.org/pdf/2308.03017). TON 618: [Wikipedia](https://en.wikipedia.org/wiki/TON_618) | El radio y la temperatura de la compañera de Cygnus X-1 varían según el estudio (28 000–31 000 K). Su distancia al agujero sale de la tercera ley de Kepler. Sin contrastar: coordenadas de Gaia BH1 |
| Eventos cósmicos | SN 1987A: [NASA/Webb](https://www.jpl.nasa.gov/news/webb-finds-evidence-for-neutron-star-at-heart-of-young-supernova-remnant/) y [Physics Today](https://physicstoday.aip.org/news/a-supernova-for-the-ages-30-years-later). SN 1998bw: [Iwamoto y otros](https://arxiv.org/pdf/astro-ph/9806382v1). GRB 221009A: [NASA](https://svs.gsfc.nasa.gov/14317/). GW170817: [Abbott y otros (2017)](https://arxiv.org/pdf/1710.05833) y [NASA](https://www.nasa.gov/press-release/nasa-missions-catch-first-light-from-a-gravitational-wave-event/). Púlsar del Cangrejo: [Lyne y otros](https://arxiv.org/abs/1410.0886). SGR 1806-20: [Palmer y otros (2005)](https://arxiv.org/pdf/astro-ph/0503030) y [distancia](https://arxiv.org/pdf/2012.01346) | La energía de la llamarada supone 15 kpc. Sin contrastar: coordenadas de SN 1998bw y GRB 221009A, y la distancia actual del segundo |
| Eventos cósmicos: galaxias, nacimientos y el Sol | 3C 273: [Caltech](https://www.caltech.edu/news/fifty-years-quasars-38937) y [Wikipedia](https://www.wikipedia.com/wiki/3C273). TXS 0506+056: [arXiv 1807.04300](https://arxiv.org/pdf/1807.04300) y [arXiv 2011.04957](https://arxiv.org/pdf/2011.04957). Cygnus A: [Chandra](https://chandra.si.edu/photo/2000/0216/more.html). AT2019qiz: [ESO](https://eso.org/public/news/eso2018/) y [Nicholl y otros](https://arxiv.org/pdf/2006.02454). Vía Láctea y Andrómeda: [Sawala y otros](https://arxiv.org/abs/2408.00064). Estrellas jóvenes: [arXiv 1005.4147](https://arxiv.org/pdf/1005.4147) y [arXiv astro-ph/0001125](https://arxiv.org/pdf/astro-ph/0001125). PDS 70: [arXiv 1906.01486](https://arxiv.org/abs/1906.01486v1). Tormentas: [NASA](https://svs.gsfc.nasa.gov/14835/) y [Wikipedia, evento Carrington](https://en.wikipedia.org/wiki/Carrington_Event) | Las distancias de 3C 273 y TXS 0506+056 se pasaron de luminosidad a comóvil dividiendo por 1+z. La masa del agujero negro de 3C 273 varía según la fuente. **Sin contrastar:** coordenadas de los objetos, distancia y edad de Cygnus A, reparto de la mitad del gas en la disrupción de marea, duración de las llamaradas de los blázares y plazos del choque de galaxias, del disco de planetas y de la erupción solar (son valores generales). El choque usa el método de Toomre y Toomre (1972), con una fricción añadida, y no reproduce un caso real |
| Laboratorio «¿Qué pasaría si…?» | Integrador de Yoshida (1990) y constante de Gauss. Zona habitable: [Kopparapu y otros (2013)](https://ar5iv.labs.arxiv.org/html/1301.6674), 0,99–1,67 UA para el Sol según el [seminario de NASA](https://astrobiology.nasa.gov/nai/seminars/other-seminar-series/space-telescope-science-institute-webcast-series/2013/5/3/habitable-zones-and-the-frequency-of-potential-habitable-planets-in-extrasolar-planetary-systems/index.html). Gliese 710: [de la Fuente Marcos (2022)](https://arxiv.org/abs/2206.14443v2). Eje de la Tierra sin Luna: [Laskar y otros (1993)](https://dx.doi.org/10.1038%2F361615a0) y [Li y Batygin (2014)](https://ar5iv.arxiv.org/html/1404.7505). Kepler-16 b: [NASA](https://science.nasa.gov/exoplanet-catalog/kepler-16b/) | Las posiciones de partida son las reales del 1-1-2026. Las relaciones de masa con luminosidad y radio de las estrellas son fórmulas generales. **Sin contrastar en línea:** límite de estabilidad de Holman y Wiegert (1999) y límite de Roche de un cuerpo fluido (2,44) |
| Laboratorio: mundos cambiados | Tierra sin rotación: [Esri](https://www.esri.com/about/newsroom/arcuser/what-would-happen-if-earth-stopped-spinning) (diferencia de 21,4 km entre ecuador y polos). Anillo antiguo: [Tomkins y otros (2024)](https://research.monash.edu/en/publications/evidence-suggesting-that-earth-had-a-ring-in-the-ordovician/). Nivel del mar de Marte: Di Achille y Hynek (2010), [Nature Geoscience](https://www.nature.com/ngeo/journal/v3/n7/full/ngeo891.html) (unos −2550 m). Relieve: MOLA, el mismo mapa del simulador | El anillo de la Tierra es una hipótesis. El mar sin rotación usa dos alturas medias (−3,7 y 0,84 km) y conserva el agua. **Sin contrastar en línea:** esas dos alturas, los 5,5 km de la mitad del aire y el volumen de los océanos (1,335 × 10⁹ km³) |
| Calendario del cielo | [Astronomy Engine](https://github.com/cosinekitty/astronomy) 2.1.19 (posiciones); [IMO, calendario de 2027](https://imo.net/files/meteor-shower/cal2027.pdf) (lluvias); [CNEOS de la NASA](https://ssd-api.jpl.nasa.gov/doc/cad.html) (asteroides, 25-12-2026) | El eclipse del 12-8-2026 coincide con la NASA en menos de un minuto y un grado. Las lluvias de otros años usan el mismo punto de la órbita: sin estallidos previstos |
| Observatorio | Posiciones: Astronomy Engine. Estrellas: XHIP (Hipparcos). Figuras, nombres y Messier: [d3-celestial](https://github.com/ofrohn/d3-celestial). Espectros y fotos: [CDS, hips2fits](https://alasky.cds.unistra.fr/hips-image-services/hips2fits) (IRAS, GALEX, ROSAT, Haslam 408 MHz, DSS2, AllWISE, NVSS) | Las figuras no son oficiales; los límites (UAI, 1930), sí. Magnitud límite según Bortle (2001) y brillo del crepúsculo, orientativos. Aire y suelo, simulados |
| Comparador del universo y herramientas personales | Las medidas salen de los catálogos ya citados. Gravedad, densidad y velocidad de escape que falten se calculan con la masa y el radio | Masa de las galaxias: calculada con su velocidad de giro hasta el borde visible. Temperatura de los agujeros negros: la predicha por Hawking. Hueco entre bolas sueltas: 36 %. Saltos: sin aire ni traje, con la misma velocidad de despegue. Hora del nacimiento: la zona se deduce del dispositivo o de la longitud y se puede corregir |
| Más allá de lo conocido | Energía oscura: [DESI (2025)](https://newscenter.lbl.gov/2025/03/19/new-desi-results-strengthen-hints-that-dark-energy-may-evolve/). Antimateria: [ALPHA-g (2023)](https://www.nsf.gov/science-matters/down-goes-antimatter-gravitys-effect-matters-elusive-twin). Dyson: [Suazo y otros (2024)](https://arxiv.org/abs/2405.02927) y [Ren y otros (2024)](https://arxiv.org/abs/2405.14921). Curvatura: Alcubierre (1994) y [Fuchs y otros (2024)](https://www.uah.edu/news/items/uah-researcher-leads-groundbreaking-paper-that-demonstrates-for-the-first-time-a-subluminal-warp-drive-is-possible-through-known-physics). Fermi: [Sandberg y otros (2018)](https://arxiv.org/abs/1806.02404). Big Rip: Caldwell y otros (2003). Agujero de gusano: métrica de Ellis | Dibujos recreados. Curva de giro con valores típicos de la Vía Láctea; Big Crunch y rebote, universos de ejemplo. En los viajes, ángulos y tiempos son exactos, y brillo y color, aproximados. **Sin contrastar en esta revisión:** resto de fechas y autores históricos |
| Historia del universo | Parámetros: Planck (2018). Etapas: [NASA](https://science.nasa.gov/universe/overview/) y [ESA](https://www.esa.int/Science_Exploration/Space_Science/So_how_did_everything_start). MoM-z14: [NASA](https://science.nasa.gov/missions/webb/nasa-webb-pushes-boundaries-of-observable-universe-closer-to-big-bang) (enero de 2026). Futuro: [Adams y Laughlin (1997)](https://arxiv.org/abs/astro-ph/9701131). Fondo cósmico: mapa de Planck | Las escenas son recreaciones, salvo el mapa del fondo cósmico y la Tierra de hoy. Temperatura antes de 1 s, solo orden de magnitud. **Sin contrastar en esta revisión:** fechas de la vida, la extinción y *Homo sapiens*, y la probabilidad de choque con Andrómeda |
| Vida de una estrella | Nacimiento: Tout y otros (1996). Duraciones: Hurley y otros (2000). Futuro del Sol: [Schröder y Smith (2008)](https://arxiv.org/abs/0801.4031). Masa de las enanas blancas: Kalirai y otros (2008) | Estrella sola, sin giro y con la composición del Sol. Valores intermedios típicos; límites entre estrella de neutrones y agujero negro, aproximados. Dibujos y tamaños en pantalla, recreados |
| Nave y paseo | Órbitas circulares: ley de la gravitación con las masas de cada ficha. Referencia del traje: mochila MMU de la NASA (1984) | Nave, traje y motores inventados; sin gravedad. En la escala visual, distancias y velocidad aproximadas |
| Superficies | Gravedad, presión y temperatura: [hojas de datos de la NASA](https://nssdc.gsfc.nasa.gov/planetary/planetfact.html), Huygens (Titán), New Horizons (Plutón), Galileo (Europa y Júpiter) y Venera (Venus). Polos y giros: IAU (Archinal 2018). Coordenadas: USGS/IAU | El terreno es inventado. Temperaturas estimadas con modelos sencillos. Gigantes: gas adiabático; por debajo de lo medido, solo modelos. Las lunas se tratan como sincrónicas, sin libración |
| Creador de sistemas | Separación entre planetas: 3,46 radios de Hill mutuos para dos y unos 10 para varios, según Gladman (1993) y Chambers y otros (1996), citados en [este estudio de estabilidad](https://arxiv.org/pdf/1309.6861). Masa y radio: [Chen y Kipping (2017)](https://arxiv.org/pdf/1603.08614v1.pdf) sitúa el cambio de rocoso a gaseoso cerca de 2 Tierras | Los radios siguen dos curvas sencillas ajustadas a los planetas del sistema solar. **Sin contrastar en línea:** el límite de 0,49 radios de Hill para las lunas y las fórmulas de Holman y Wiegert (1999) para estrellas dobles. Los mundos son inventados |
| Fusión GW150914 | [Propiedades de GW150914 (2016)](https://pubmed.ncbi.nlm.nih.gov/27367378/) | Dirección orientativa. La onda es una aproximación (Peters y vibración final), no la señal medida |
| Velocidades de los viajes | NASA: Voyager 1, 17,0 km/s respecto al Sol (2024); Parker, 430 000 millas por hora (2024) | La ISS sale de su altura; caminar, coche y avión son valores habituales |
| Rutas entre planetas | Transferencia de Hohmann, comprobada con el ejemplo del JPL a Marte: 259 días y 44° | Órbitas circulares en un mismo plano |
| Vacío de Boötes y Gran Atractor | Kirshner et al. (1981 y 1987); revisiones de la zona de Norma | Boötes: de 60 a 100 Mpc de diámetro según el estudio. Gran Atractor: de 46 a 77 Mpc |
| Edades, distancias y horizontes | Planck 2018 (H0 67,4; Ωm 0,315) | Calculados aquí: 13,79 mil millones de años; horizonte de partículas, 46,5; de sucesos, 16,7 |
| Cuásares | Milliquas 8 (Flesch 2023), VizieR VII/294 | 32 792. Solo hay donde se ha rastreado el cielo |
| Fondo cósmico de microondas | Mapa ILC de nueve años de [WMAP](https://lambda.gsfc.nasa.gov/) | Colores artificiales |
| Distancias cosmológicas | Universo plano, Planck 2018 (H0 = 67,4) | Comóviles: las de hoy |
| Fusión con Andrómeda | Sawala et al. (2025) | Cerca del 50 % en 10 000 millones de años |
| Vía Láctea | [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/), NASA SVS, con datos de Gaia DR2 | Coordenadas galácticas J2000. Sin las estrellas más brillantes, que dibuja el catálogo |
| Nebulosas del fondo | Mapa Hα de Finkbeiner (2003), [NASA LAMBDA](https://lambda.gsfc.nasa.gov/) | Resolución de 6 minutos de arco |
| Color de las estrellas | Fórmula de Ballesteros (2012) | Aproximado |
| Relieve de Mercurio | [MESSENGER, 665 m](https://astrogeology.usgs.gov/search/map/mercury_messenger_global_dem_665m), USGS | De −5,4 a +4,4 km |
| Relieve de Venus | [Magallanes, 4641 m](https://astrogeology.usgs.gov/search/map/venus_magellan_global_topography_4641m), USGS | De −2,9 a +11,5 km. Un 8 % del mapa no tiene datos |
| Relieve de la Luna | [LOLA, CGI Moon Kit](https://svs.gsfc.nasa.gov/4720), NASA SVS | De −9,0 a +10,6 km |
| Relieve de Marte | [MOLA, 463 m](https://astrogeology.usgs.gov/search/map/mars_mgs_mola_dem_463m), USGS | De −8,2 a +21,2 km |
| Relieve de la Tierra | [ETOPO 2022, 60″](https://doi.org/10.25921/fd45-gt74), NOAA | Desde el nivel del mar; el fondo oceánico no se representa |
| Nieve y vegetación de cada mes | [Blue Marble: Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/), NASA | Año 2004, repetido todos los años |
| Hielo marino de cada mes | [OISST v2](https://psl.noaa.gov/data/gridded/data.noaa.oisst.v2.highres.html), NOAA PSL | Media de 1991–2020 |
| Imágenes del suelo de la Tierra | [Sentinel-2 cloudless](https://cloudless.eox.at), EOX, con datos de Copernicus | Año 2016, unos 10 m por píxel, luz de día. Quedan nubes en zonas como Bogotá |
| Suelo de la Luna | [LRO WAC](https://trek.nasa.gov/moon/), NASA/GSFC/Arizona State University | Unos 100 m por píxel, con las sombras de las fotos originales |
| Suelo de Marte | [Viking MDIM 2.1](https://trek.nasa.gov/mars/), NASA/JPL/USGS | Unos 230 m por píxel |
| Suelo de Mercurio | [MESSENGER MDIS](https://trek.nasa.gov/mercury/), NASA/JHUAPL/Carnegie | Unos 230 m por píxel |
| Suelo de Venus | [Magallanes](https://trek.nasa.gov/venus/), radar, NASA/JPL/USGS | Unos 150 m por píxel. Mide rugosidad, no luz; tiene huecos |
| Suelo de Ío, Europa y Calisto | [Galileo y Voyager](https://trek.nasa.gov/), NASA/JPL/USGS | De 500 m a 1 km por píxel, con zonas mucho más borrosas |
| Suelo de Ganimedes | Juno, Galileo y Voyager, NASA/JPL/USGS | Unos 360 m por píxel en gris; el color, de otro mosaico |
| Suelo de Titán | Radar de Cassini, NASA/JPL-Caltech/ASI/USGS | Unos 350 m por píxel, en franjas. Mide rugosidad, no luz |
| Suelo de Encélado | Cassini, NASA/JPL-Caltech/SSI | Unos 100 m por píxel, con el color realzado |
| Color de Neptuno | Irwin y otros (2024), *MNRAS* 527, 11521 | Ajuste a ojo de un mapa de Voyager 2 |
| Volcanes de Ío y géiseres | Nomenclatura de la UAI; sobrevuelos de Voyager, Galileo, Cassini y New Horizons | Alturas aproximadas; ni la fecha ni la actividad de cada uno son reales |
| Nombres del terreno | [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/), UAI y USGS | Unos 8000: de mayor a menor tamaño |
| Lugares de aterrizaje | [NSSDCA](https://nssdc.gsfc.nasa.gov/planetary/), LROC, HiRISE | Venus, con unos 150 km de error. Luna 2 y Mars 3, aproximados |
| Recorridos de Curiosity y Perseverance | [NASA/JPL](https://science.nasa.gov/mission/msl-curiosity/location-map/) | Hasta el 20 y el 18 de diciembre de 2026. Simplificados |
| Fases de la Luna | Posiciones de Meeus y Standish | Error menor de 20 minutos en las fechas comprobadas |
| Fronteras y países | [Natural Earth](https://www.naturalearthdata.com/), 1:10 M | Control de hecho; las disputadas, a trazos |
| Ciudades, regiones y población | [GeoNames](https://www.geonames.org/) | 31 764 ciudades. Población aproximada y de fechas distintas |
| Satélites artificiales | [CelesTrak](https://celestrak.org/), modelo SGP4 | Unos 880, sin Starlink. Solo a menos de 15 días de la fecha de sus datos |
| Eris y Dysnomia | [Sicardy y otros (2011)](https://doi.org/10.1038/nature10550), [Szakáts y otros (2022)](https://arxiv.org/abs/2211.07987), [Bernstein y otros (2023)](https://arxiv.org/abs/2303.13445), [Brown y Butler (2023)](https://arxiv.org/abs/2307.04848) | Tamaño, giro síncrono y tamaño de la luna. Órbitas de Horizons |
| Haumea, anillo y lunas | [Ortiz y otros (2017)](https://doi.org/10.1038/nature24051), [Proudfoot y otros (2024)](https://arxiv.org/abs/2403.12782) | Las lunas pueden llevar varios días de error en su posición |
| Makemake y MK2 | [Ortiz y otros (2012)](https://doi.org/10.1038/nature11597), [Protopapa y otros (2025)](https://arxiv.org/abs/2509.06772), [Bamberger (2025)](https://arxiv.org/abs/2509.05880) | De la luna solo se conocen distancia, período e inclinación respecto a la visual |
| Sedna | [Pál y otros (2012)](https://arxiv.org/abs/1204.0899), JPL Horizons | Tamaño incierto y masa desconocida |
| Lunas menores de Plutón | [Weaver y otros (2016)](https://doi.org/10.1126/science.aae0030), [Porter y Canup (2023)](https://arxiv.org/abs/2306.08602), JPL Horizons | Órbitas simplificadas a un círculo |
| Paso de Apofis en 2029 | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | Tabla de marzo a mayo de 2029, a menos de 150 km de los valores de Horizons. El reloj va en UTC y la tabla en tiempo dinámico: hasta unos 500 km más |
| Tamaño y giro de Apofis | [Brozović y otros (2018)](https://doi.org/10.1016/j.icarus.2017.08.032), [Ďurech y otros (2026)](https://arxiv.org/abs/2604.24566) | 340 m según el radar y 417 m según su luz: se usa el primero. El cambio de giro de 2029 no se representa |
| Órbita de Dimorphos | JPL Horizons, [Thomas y otros (2023)](https://arxiv.org/abs/2303.02077) | Círculo, con unos 6° de error después del choque |
| Dimorphos tras el choque | [ESA, Hera (2026)](https://www.esa.int/articles/about-us/directorates/operations/space-safety/hera/hera-reveals-stadium-sized-asteroid-crater-left-after-spacecraft-impact) | Solo una descripción: las medidas aún no se han publicado |
| Forma de los asteroides | NASA, JAXA, PDS, NAIF y DAMIT | De sondas, salvo Pallas, Psyche y Apofis, vistos con telescopios |
| Órbitas de cometas y objetos interestelares | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | Unos elementos por paso junto al Sol. Halley: 1607–2209; Encke: 1951–2056; 67P: 1956–2054. Menos de 0,02 UA de error en las fechas comprobadas; fuera de esos años, orientativo |
| Brillo de los cometas | [Seiichi Yoshida](http://www.aerith.net/comet/weekly/current.html), ajuste propio para Halley | Estimación: puede fallar en más de una magnitud |
| Actividad según la distancia al Sol | Marsden, Sekanina y Yeomans (1973) | Curva de sublimación del hielo de agua; para hielos más volátiles se alarga la distancia, sin medida directa |
| Forma de la cola de polvo | Finson y Probstein (1968) | Simplificada: conserva la curvatura, no el brillo exacto |
| Forma de 67P | [Gaskell y otros (2017), PDS](https://pdssbn.astro.umd.edu/holdings/ro-c-multi-5-67p-shape-v2.0/dataset.shtml) | Medida por Rosetta |
| ʻOumuamua | [Mashchenko (2019)](https://arxiv.org/abs/1906.03696) | Disco de 115 × 111 × 19 m: la forma más probable de las propuestas, no una medida |
| Borisov | [Jewitt y otros (2020)](https://arxiv.org/abs/1912.05422) | El radio, menos de 0,5 km, es un límite máximo |
| 3I/ATLAS | [Hui y otros (2026)](https://arxiv.org/abs/2601.21569), [Gillan y otros (2026)](https://arxiv.org/abs/2603.01383) | Radio de 1,3 ± 0,2 km y giro de unas 16 h |
| Troyanos y disco disperso | [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html) | 7000 troyanos más brillantes de 17 008, y 807 objetos del disco con órbita fiable de 1658. Consultado el 2026-12-23 |
| Dirección, velocidad y temperatura del viento interestelar | [McComas y otros (2015)](https://doi.org/10.1088/0067-0049/220/2/22) | Medido por IBEX |
| Apolo 11 y 13 | [NASA SP-2000-4029, *Apollo by the Numbers*](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4029.pdf) | Reconstrucción propia. Altura máxima de Apolo 13: 400 033 km calculados y 400 171 publicados |
| Artemis I y II, Webb y viajes a Marte | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | Artemis II pasa a 8282 km del centro de la Luna y llega a 413 146 km del de la Tierra |
| Sputnik 1 y Vostok 1 | [NASA NSSDCA](https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1957-001B) y [ESA](https://www.esa.int/About_Us/ESA_history/50_years_of_humans_in_space/The_flight_of_Vostok_1) | Forma e inclinación publicadas. Las fuentes difieren en el perigeo de Vostok 1 (169–181 km) |
| Altura del Hubble y de la ISS | JPL Horizons | Una medida al año. Reentrada prevista del Hubble: [NASASpaceflight](https://www.nasaspaceflight.com/2026/11/uncontrolled-reentry-boost-hubble-science-isaacman/) |
| Estado de las misiones cercanas | NASA: [Perseverance](https://science.nasa.gov/blogs/mars/2026/12/11/nasas-perseverance-returns-to-normal-radio-operations/), [Artemis III](https://www.nasa.gov/mission/artemis-iii/), [ISS](https://www.nasa.gov/blogs/spacestation/2026/12/23/expedition-75-crew-prepares-for-christmas-eve-spacewalk/) y [Webb](https://science.nasa.gov/missions/webb/nasa-webb-pushes-boundaries-of-observable-universe-closer-to-big-bang) | Consultado el 2026-12-23. Kilómetros de Curiosity, de [Orbital Radar](https://orbitalradar.com/mars-rovers) |
| Fechas, hallazgos y estado de las misiones | NASA: [Voyager](https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/) y [su blog](https://science.nasa.gov/blogs/voyager/), [Pioneer 10](https://science.nasa.gov/mission/pioneer-10/), [Pioneer 11](https://science.nasa.gov/mission/pioneer-11/), [Galileo](https://science.nasa.gov/mission/galileo/), [Cassini](https://science.nasa.gov/mission/cassini/), [New Horizons](https://science.nasa.gov/mission/new-horizons/), [Juno](https://science.nasa.gov/mission/juno/), [Parker](https://science.nasa.gov/mission/parker-solar-probe/) | Estado consultado el 2026-12-23. El de Juno, además, en Wikipedia |
| Forma de la heliopausa | [Parker (1961)](https://doi.org/10.1086/147153) | Modelo sencillo, ajustado a los cruces de las Voyager con menos del 6 % de error |
| Cruces de las Voyager | [NASA](https://science.nasa.gov/mission/voyager/interstellar-mission/), JPL Horizons | Fechas de la NASA y distancias calculadas con Horizons |
| Magnetopausa | [Shue y otros (1997)](https://doi.org/10.1029/97JA00196) | Forma pensada para la Tierra y aplicada a los demás planetas |
| Tamaño e inclinación de las magnetosferas | [LASP](https://lasp.colorado.edu/mop/), Wikipedia (resúmenes de Voyager, Cassini, Juno y MESSENGER) | Valores medios; cambian con el viento solar |
| Cinturones de Van Allen | [NASA](https://science.nasa.gov/biological-physical/stories/van-allen-belts/), Wikipedia | Extensión media |
| Nube de Oort y disco disperso, límites | [NASA, Oort](https://science.nasa.gov/solar-system/oort-cloud/facts/), [NASA, Kuiper](https://science.nasa.gov/solar-system/kuiper-belt/facts/) | Los de la nube de Oort son una hipótesis |
| Planeta Nueve | [Brown y Batygin (2021)](https://arxiv.org/abs/2108.09868), [Siraj y otros (2025)](https://arxiv.org/abs/2410.18170), [Brown y otros (2024)](https://arxiv.org/abs/2401.17977) | Hipótesis. El nodo de la órbita de 2025 no está publicado: se usa el de 2021 |
| Texturas | [Solar System Scope](https://www.solarsystemscope.com/textures/), NASA, USGS | Detalle en `CREDITS.md` |

## Aproximaciones que deben seguir avisándose

- **La forma de las nebulosas es una recreación** que imita las fotos, orientada como en ellas y no con el norte arriba. La profundidad es una interpretación. Posición, distancia y tamaño son reales, redondeados.
- Las nebulosas se ven muchísimo más brillantes de lo que serían a simple vista. En el modo cinematográfico los colores son asignados.
- Las estrellas jóvenes repartidas dentro de las nebulosas son representativas; solo las principales están en su sitio aproximado.
- **Las galaxias son recreaciones** que imitan las fotos. La posición, la distancia, el tamaño y el tipo son reales; la inclinación y el ángulo en el cielo, aproximados. **Las estrellas, nebulosas y cúmulos globulares de dentro están generados** y no corresponden a objetos descubiertos; los globulares se dibujan en menor número.
- Al girar, se usa una velocidad igual a todas las distancias salvo cerca del centro, y los brazos giran como una onda rígida. Es un modelo simplificado.
- Los chorros de Centaurus A brillan en radio y rayos X; se dibujan en violeta para que se vean.
- **Las estrellas de los cúmulos están generadas** con un perfil típico (Plummer) y colores acordes con su edad. El tamaño de cada cúmulo es aproximado y no se ha contrastado.
- El vacío de Boötes se dibuja como una esfera; al visitarlo se atenúa lo que queda delante y detrás. La red generada le deja su hueco.
- Los eventos cósmicos son recreaciones: el gas es generado, el tiempo y los tamaños cambian de escala entre fases y los rayos gamma y los campos magnéticos reciben un color.
- Los agujeros negros se dibujan sin rotación; los reales giran. El gas, sus colores y los chorros son una recreación, y la luz entre dos agujeros se aproxima sumando sus efectos. El interior no se representa.
- Los viajes suponen velocidad constante y línea recta. Fuera del Grupo Local se cuenta la expansión, con Planck 2018. La animación no respeta esas velocidades.
- Las láminas de expansión y evolución son esquemas; la curva de rotación es la de una galaxia tipo, no una medida.
- **La superficie de las estrellas y el aspecto de los exoplanetas son recreaciones.** De los planetas solo se conocen, y no siempre, el tamaño, la masa, la órbita y la luz que reciben.
- La orientación de las órbitas en el cielo y la posición de cada exoplaneta en la suya son inventadas (con semilla fija): casi nunca se han medido. El periodo y la excentricidad, si constan, son reales.
- «Zona habitable» solo indica que podría haber agua líquida con una atmósfera adecuada.
- La temperatura de los exoplanetas es la de equilibrio: no cuenta el efecto invernadero.
- Cuando falta el radio o la masa, se estima uno a partir del otro y la ficha lo dice.
- El brillo de las estrellas de cerca está reducido, y su color, algo más saturado que a simple vista.

- El relieve de Mercurio, Venus, la Tierra, la Luna y Marte es real, con la altura aumentada 2, 4, 3, 1,5 y 3 veces. En los demás mundos sale del brillo del mapa.
- Las estaciones de la Tierra son las de un año típico: no reflejan la nieve ni el hielo de una fecha concreta.
- Los huracanes son inventados. Su número, su temporada y su zona son aproximados a partir de medias climáticas. Una misma fecha da siempre los mismos.
- El aire de la Tierra usa opacidades reales, pero una altura unas cinco veces mayor.
- Las zonas de Venus sin altimetría se rellenan con una superficie lisa.
- Las zonas nunca fotografiadas se rellenan con el color medio, salvo en las lunas de Urano.
- La superficie de Eris, Haumea, Makemake, Sedna y sus lunas es inventada. La inclinación del eje de Makemake y de Sedna, también.
- Pallas y Ryugu usan una órbita fija tomada en fechas actuales: en el año 2000 se desvían unos 6° y 12°.
- Didymos y Dimorphos se amplían juntos, sin alterar la proporción entre sus tamaños y su distancia.
- La nave DART se dibuja diez veces mayor y mucho más cerca de lo que estaba.
- El giro de las lunas menores de Plutón es caótico: su orientación es ilustrativa.
- Los colores de Marte, Neptuno, Titán, Tritón, Plutón y varias lunas están calibrados.
- El mapa de Ceres se usa como equirectangular, aunque es Mercator.
- La actividad del Sol (manchas, filamentos, protuberancias y erupciones) es generada: no corresponde a la fecha simulada. Su color naranja es artístico; el Sol real es blanco.
- Las nebulosas del fondo están en su sitio y con su forma, pero más brillantes que a simple vista.
- En la vista general, los planetas diminutos se marcan con un punto de tamaño fijo y se aclara su cara nocturna.
- Los fragmentos de los anillos de Saturno están ampliados.
- Las imágenes del suelo son de 2016 y siempre de día. No son en directo.
- Las imágenes de cerca de otros mundos se ven siempre iluminadas. En ellas no se distinguen las naves.
- La luz cenicienta de la Luna es cientos de veces más intensa que la real respecto a la cara iluminada.
- El cielo de Marte es una aproximación de cómo dispersa la luz el polvo, con una cantidad fija. La posición del Sol, la Tierra, Fobos y Deimos sale de la simulación. **El paisaje es inventado.**
- Los relámpagos de Venus son una hipótesis: no están confirmados.
- La exosfera de Mercurio existe, pero no se ve a simple vista. El brillo está aumentado y la cola, acortada.
- Sin atmósfera, los colores de Venus y de Titán son artificiales.
- El giro de las nubes de los gigantes, los ciclones polares de Júpiter, el hexágono de Saturno y las nubes de Urano y Neptuno son una recreación, situada donde se han observado.
- Las auroras de Júpiter y Saturno brillan sobre todo en ultravioleta e infrarrojo: su color y su altura son artificiales.
- La Gran Mancha Oscura de Neptuno es la de 1989 y ya no existe.
- Los penachos de Ío y Encélado son mucho más visibles que los reales. Los de Tritón, además, unas diez veces más altos.
- Voyager 2 fotografió solo el sur de las lunas de Urano. El Sol ilumina ahora sobre todo el norte, cuyo relieve es inventado, con el tono y el contraste de la parte real (`scripts/invent.mjs`).
- Los satélites artificiales se dibujan como puntos mucho mayores que su tamaño real. En escala visual, la Luna queda más cerca de lo debido respecto a ellos.
- La hora de cada lugar es solar, no la oficial.
- La trayectoria futura es una predicción con la órbita del momento, sin perturbaciones de otros planetas.
- Fechas de perihelio y afelio: día en los planetas interiores y la Luna; «≈ mes» en Júpiter y los cuerpos menores; «≈ año» en Saturno y en fechas lejanas. Urano, Neptuno y las demás lunas no llevan fecha porque el modelo no la da con fiabilidad.
- Las líneas de campo magnético siguen un dipolo encerrado en la magnetopausa. Son una ilustración: el campo es invisible. La orientación en longitud de los campos de Urano y Neptuno no es la real.
- El centro del campo de Neptuno y de Urano está desplazado según los modelos de la Voyager 2.
- La cola de la heliosfera se corta donde el dibujo se desvanece: su longitud real se desconoce. El viento solar se muestra acelerado.
- La nube de Oort es inventada a partir de los modelos: nadie ha visto un cuerpo allí.
- En la escala visual, L1 y L2 de la Tierra se alejan con la misma compresión que la Luna.
- Los troyanos avanzan a la par de Júpiter, sin su vaivén de unos 150 años.
- Los puntos tenues del disco disperso repiten órbitas reales en posiciones al azar.
- Las sondas solo se muestran entre su lanzamiento y el final de los datos de JPL Horizons. Las trayectorias futuras son predicciones.
- Las sondas se dibujan muy ampliadas y con la antena, o el escudo de Parker, hacia el Sol: su orientación real en cada momento no se reproduce.
- Las naves de la Tierra, la Luna y Marte se dibujan también muy ampliadas. Ingenuity se aparta de Perseverance para que no se superpongan, y los róveres aparecen ya desplegados durante el viaje, aunque iban en una cápsula.
- La ISS se ve terminada en todas las fechas.
- En la escala visual, las trayectorias se deforman junto a los planetas y al Sol, que están ampliados, para no atravesarlos.

## Fuentes candidatas para la versión 2

Pendientes de comprobar: licencia, formato y tamaño, antes de usar cada una.

| Para | Candidata | Versión |
|---|---|---|
| Planetas enanos, asteroides, objetos interestelares y sondas | JPL Horizons, Minor Planet Center | 1.3 |
| Estrellas con distancias | Hipparcos, Gaia | 1.5 |
| Datos de estrellas y galaxias | SIMBAD | 2.0 |
| Imágenes de galaxias | ESA/Hubble, James Webb | 2.0 |

## Academia

Los cursos no usan cifras propias: son las de los apartados anteriores, redondeadas. El cañón de Newton integra la gravedad de una masa puntual con una montaña exagerada; la curva de tránsito usa la proporción de áreas, sin oscurecimiento del borde.

## ORION

Las respuestas con datos salen de los mismos catálogos que las fichas. Los textos escritos de `data/orion.ts` usan las cifras de los apartados anteriores. Los que hablan de temas abiertos (edad de los anillos, choque con Andrómeda, energía oscura) dicen que no están resueltos. No se han contrastado de nuevo una a una sus cifras secundarias.

## Reglas

1. Ningún dato sin fuente. Si no hay valor fiable, se indica «desconocido».
2. Las incertidumbres se muestran como intervalos.
3. Lo generado por procedimientos nunca se presenta como un objeto real.
4. Toda fuente nueva se añade aquí, y su licencia en `CREDITS.md` y `CREDITS.en.md`.
