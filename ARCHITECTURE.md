# Arquitectura de ORBITA

## Capas

```text
astronomy → data → engine → scene
                          ↘ ui
```

| Carpeta | Responsabilidad | Regla |
|---|---|---|
| `src/astronomy` | Posiciones, rotaciones y tiempo | Cálculo puro: sin Three ni React |
| `src/data` | Fichas bilingües y recorrido | Única fuente de datos de los cuerpos |
| `src/engine` | Reloj, escalas, mundo, cámara, calidad, texturas y acciones | Sin componentes de React |
| `src/scene` | Objetos 3D, shaders y efectos | Lee de `world` y `rig`; no calcula astronomía |
| `src/ui` | Interfaz, paneles, etiquetas y versión en texto | Cambia el estado mediante `engine/actions` |
| `src/store` | Estado global (Zustand) | Lo guardado va en localStorage, clave `orbita:v1` |
| `src/audio`, `src/i18n` | Sonido sintetizado y textos es/en | |

## Orden de cada fotograma

`scene/Engine.tsx` se ejecuta primero (prioridad −100): reloj → universo → cámara → objetos → efectos.

- **El estado por fotograma vive fuera de React**, en `clock`, `world` y `rig`.
- El estado global recibe una copia cada 0,12 s para que la interfaz muestre fecha y distancias.
- Las etiquetas se mueven directamente en el DOM. `engine/labelLayout.ts` elige el sitio. No pisan los elementos `.glass` ni `[data-cover]`: un panel nuevo sin fondo `.glass` debe llevar `data-cover`.
- `Labels` también pasa esos paneles a la cámara (`rig.setPanels`). `engine/framing.ts` calcula con ellos el encuadre de la vista general, que se mantiene hasta que el usuario mueve la cámara (`framed`).

## Coordenadas

- Cálculo en UA, eclíptica J2000 y doble precisión.
- Eclíptica (x, y, z) → escena (x, z, −y). +Y es el norte de la eclíptica.
- **Origen flotante:** cada objeto resta `world.origin` antes de pasar a la GPU.
- Escalas en `engine/scale.ts`: visual (60·r^0,55), real (1 UA = 10 000 unidades) y comparativa (Tierra = 1).

## Recursos

- Texturas por niveles de 1k a 8k según el tamaño en pantalla (`engine/textures.ts`). Se liberan a los 25 s de no verse.
- Relieve medido: `scripts/build-relief.mjs` genera un mapa de pendientes (este arriba, norte abajo) y otro de alturas por mundo, ambos de un canal. `engine/relief.ts` da la escala. Con `RELIEF`, `BODY_VERT` deforma la malla y `reliefShadow` calcula las sombras del terreno (`reliefSteps` según la calidad). Para añadir otro mundo basta con incluirlo en el script, en `TIERS` y en `EXAGGERATION`. El mapa de color y el de altura deben tener la longitud 0 en el centro.
- Tierra: `shaders/earth.ts` reúne la luz solar, los huracanes, las auroras y el aire. `engine/seasons.ts` elige los dos mapas mensuales que se mezclan (`earth_m01`–`m12`, guardados como diferencia con el mapa base por `scripts/build-earth.mjs`: si cambia `earth_4k.webp`, hay que regenerarlos). `engine/cyclones.ts` calcula los huracanes de cada fecha, sin Three.
- Suelo de la Tierra: `engine/geo.ts` (lugares, coordenadas y qué se ve a cada altura), `engine/tiles.ts` (qué teselas pedir) y `engine/satellites.ts` (SGP4) son puros y tienen pruebas. `scene/EarthLayers.tsx` las dibuja y `engine/ground.ts` y `satLayer.ts` las enlazan con la interfaz.
- Suelo de otros mundos: `engine/surfaces.ts` reúne, por mundo, el origen de las imágenes, la altura mínima y las transiciones; añadir uno empieza ahí. `data/sites.ts` y `sites-outer.ts` tienen los lugares con ficha y `engine/worlds.ts`, la nomenclatura (`public/data/features.json`, de `scripts/build-worlds.mjs`). `scene/WorldLayers.tsx` los dibuja con `GroundTiles`, igual que la Tierra.
- Gigantes y sus lunas: `shaders/giants.ts` tiene lo propio de cada uno (`GIANT`, que se incluye en `PLANET_FRAG`), las auroras y los penachos. `data/plumes.ts` da la posición y la altura de cada penacho y `scene/Plumes.tsx` los dibuja. Un mundo sin `url` en `surfaces.ts` se recorre con su mapa general; `gaps` indica que el mosaico tiene huecos y `hue`, que es gris y toma el color del mapa. `rig.hold` impide bajar al suelo mientras se miran géiseres o anillos. Los mapas salen de `scripts/build-moons.mjs`, que se ejecuta después de `build-assets.mjs`.
- Mundos sin cartografiar (`noMap` en su ficha): `scene/IceWorlds.tsx` los dibuja con un único sombreador (`shaders/ice.ts`) que inventa la superficie; el tono y la rugosidad de cada uno están en `LOOKS`. `axesKm` da la forma alargada y `reachOf`, cuánto sobresale del radio medio: la cámara y el comparador lo usan. Para añadir otro: ficha en `data/dwarfs.ts`, elementos orbitales en `scripts/fetch-ephemeris.mjs` y su línea en `LOOKS`.
- Asteroides: `scene/Asteroids.tsx` dibuja los diez con un sombreador (`shaders/rock.ts`); el material de cada uno está en `ROCKS`. Las formas (`public/models/*.bin`, de `scripts/build-extras.mjs`) llevan cabecera de vértices, índices y escala, y están en radios medios. Los STL de la NASA de Eros e Itokawa vienen partidos para imprimir: no usarlos.
- Cometas e interestelares: `astronomy/comets.ts` calcula actividad, brillo y movimiento (sin Three) y `COMET_MODELS` guarda los valores de cada uno. `scene/Comets.tsx` dibuja coma, chorros y colas (`shaders/comet.ts`); el núcleo lo dibuja `Asteroids.tsx`. `data/comets.json` tiene unos elementos por paso: `ephemeris.ts` elige el de la fecha y mezcla los dos vecinos durante 150 días a cada lado para que no salte.
- Regiones: `astronomy/regions.ts` tiene la geometría (heliosfera de Parker, Lagrange, magnetopausa de Shue), `data/regions.ts` las fichas y vistas, y `scene/Regions.tsx` el dibujo (`shaders/regions.ts`). `regionView` del estado son las capas siempre encendidas; `region` y `regionStep`, la que se visita. Los rótulos están en `ui/RegionMarks.tsx` y sus posiciones en `engine/regionMarks.ts`. `node scripts/fetch-regions.mjs` renueva el catálogo. `squeeze` de `scale.ts` y del sombreador deben coincidir. Para añadir una región: ficha, grupo en `REGION_GROUPS` y su capa.
- Misiones: `astronomy/probes.ts` da la posición de cada sonda respecto al Sol y, cerca de un planeta, respecto a él (`near`, con peso `w`), para que los sobrevuelos sean exactos. Lee `data/probes.json` y, para los años en órbita de Galileo, Cassini y Juno, `public/data/missions.bin`, que se pide al empezar a explorar (`readyOrbits`). Los dos salen de `node scripts/fetch-missions.mjs <carpeta de caché>`.
- `data/missions.ts` tiene los momentos y `data/craft.ts`, las fichas. `engine/missionPlayer.ts` mueve reloj y cámara; `scene/Missions.tsx` dibuja las trayectorias (`ribbon.ts`) y `CRAFT_MODELS`, en `SmallBodies.tsx`, los modelos y su giro para que la antena mire al Sol. `clearMoons` aparta la sonda de las lunas ampliadas en la escala visual. Para añadir una: trayectoria, ficha, momentos y modelo.
- Misiones cercanas: `node scripts/fetch-near.mjs <carpeta de caché>` genera `data/near.json` y `public/data/near.bin`; `scripts/apollo.mjs` reconstruye los Apolo. `astronomy/loops.ts` calcula las órbitas bajas. `ProbeState` añade `near.moon` (junto a la Luna) y `ground` (posada): `World.land` pone la nave sobre el suelo exagerado, y `host` hace que la cámara mida sus ángulos desde ese suelo. Textos en `data/missionsNear.ts` y `craftNear.ts`; tipos y ritmos en `moments.ts`.
- Modelos propios: `scene/handmade.ts`, en metros y con la proa hacia +Z. Una nave puede tener varios modelos por fechas (`from`, `to` en `CRAFT_MODELS`), como Apolo 11.
- Órbitas abiertas (e ≥ 1): `kepler.ts` las resuelve con a negativo, `orbitalPeriod` da infinito y `apsides` no tiene afelio (`aph: null`).
- Una luna de asteroide se escala con su cuerpo principal (`asteroidMoon` en `scale.ts`).
- Órbitas que cambian: `astronomy/data/later.json` guarda los elementos posteriores a un suceso y `orbitChange(id)` da la fecha. `flyby.ts` interpola el paso de Apofis, `tumbling.ts` calcula su giro y `dart.ts`, el choque. En la escala visual, `nearEarthToScene` evita que Apofis atraviese la Tierra ampliada.
- Sucesos: `data/encounters.ts` (textos y momentos), `playEncounter` (reloj y cámara), `scene/Encounters.tsx` y `ui/EncounterCard.tsx`. Todo depende solo de la fecha, así que se puede ir atrás y adelante.
- Procedencia: `data/evidence.ts` deduce la fuente y la certeza según el tipo de cuerpo, con excepciones por id. Una prueba exige que todos la tengan y que lo no cartografiado nunca figure como observado.
- `fetch-ephemeris.mjs` solo añade lo que falta; `--all` lo rehace todo. Sedna usa elementos respecto al centro de masas del sistema solar: con los heliocéntricos, el afelio salía un 7 % mayor.
- El norte de una luna es el de su planeta aunque gire al revés (`World.orient`): así están hechos los mapas de Tritón y de las lunas de Urano.
- Cielo de Marte: modo de cámara `sky`. `scene/MarsSky.tsx` pinta un cuadro a pantalla completa que tapa la escena y deja ver las estrellas. `astronomy/sunlight.ts` y `phases.ts` calculan el Sol en cada mundo y las fases de la Luna.
- Por debajo de unos 5000 km la cámara pasa al modo `geo` (`engine/camera.ts`): va unida al suelo y gira con el planeta. `rig.canLand` lo impide en rayos X, recorrido y comparador.
- `satellite.js` se queda en la versión 6: la 7 incluye WebAssembly y rompe la compilación.
- El cielo es una sola textura (`milky_way`) en coordenadas galácticas, preparada por `scripts/build-sky.mjs`. Las estrellas van en `public/data/stars.bin`, 8 bytes cada una y con su distancia: la calidad decide cuántas se usan, y el sombreador calcula su brillo y su sitio desde donde está la cámara.
- **Más allá del sistema solar:** `astronomy/cosmos.ts` define los marcos (solar, estrellas, galaxia y universo), las unidades y los dieciséis niveles. `engine/deep.ts` guarda la cámara en pársecs y en doble precisión; el modo `deep` de `CameraRig` la mueve en escala logarítmica. `scene/Cosmos.tsx` dibuja todo respecto a la cámara y sin profundidad, detrás del sistema solar, que se oculta a partir de 9 pársecs (`deep.solar`).
- **Generación con semilla:** `engine/cosmosGen.ts` crea la forma de la galaxia y la red cósmica en un Web Worker, la primera vez que se sale del sistema solar. Nada de esto se descarga ni se calcula al arrancar. Los lugares y textos están en `data/cosmos.ts`.
- **Otros sistemas:** `astronomy/starPhysics.ts` calcula color, luminosidad, zona habitable y tipo de planeta. `engine/exo.ts` carga el catálogo la primera vez que hace falta, lo filtra y sitúa los planetas en sus órbitas. `scene/Systems.tsx` dibuja un solo sistema, el visitado, en unidades relativas a la cámara. El sombreador de planetas se compila en cuatro programas (`GROUP`), porque entero tardaba más de diez segundos.
- **Nebulosas:** `engine/nebulaGen.ts` describe cada una con fórmulas y ruido, y rellena en el Web Worker un cubo de densidades (gas, segundo gas, polvo y luz que llega, con sombras). `scene/Nebulae.tsx` dibuja una sola, la visitada o la más cercana, recorriendo ese cubo (*ray marching*) a media resolución, y la compone sobre el fondo. Los datos y textos están en `data/nebulae.ts`.
- **Galaxias:** `engine/galaxyGen.ts` hace lo mismo con cubos aplanados (estrellas viejas, jóvenes, polvo y nebulosas) y reparte estrellas y cúmulos según ellos. `scene/Galaxies.tsx` dibuja la visitada; `deep.galaxy` y `deep.galaxyFade` avisan a `Cosmos` para que no repita su punto. Los brazos giran como una onda y las estrellas viejas a su propio ritmo (`engine/galaxy.ts`). La Vía Láctea sigue en `Cosmos`.
- **Eventos cósmicos:** `data/events.ts` tiene textos, fases y perspectivas; `engine/stage.ts`, el reproductor; `scene/shaders/events.ts`, un programa por dibujo (`EV`) que depende del momento `uS`. `scene/backdrop.ts` reúne lo común con los agujeros negros: cielo en un cubo, cámara relativa y lienzo aparte. La segunda tanda está en `data/events2.ts` y `shaders/events2.ts`; `THRIFT`, en `CosmicEvents.tsx`, reduce los pasos de los eventos más caros. El choque de galaxias lo calcula `engine/galaxyCrash.ts` en un worker: 80 fotogramas entre los que la GPU interpola.
- **Calendario y observatorio:** `astronomy/almanac.ts` y `astronomy/skyview.ts` usan `astronomy-engine` y se descargan al abrirlos. El observatorio tiene su propio lienzo (`scene/observatory.ts`), su reloj y su mirada (`engine/observatory.ts`), fuera de React Three Fiber.
- **Nave:** `engine/pilot.ts` mueve la nave y a la persona; `rig.pilot` lo conecta con la cámara y `scene/ship.ts` dibuja la nave sobre la escena, en metros.
- **Comparador del universo:** `data/versus.ts` pasa todos los catálogos a una misma ficha (`Thing`); `engine/versus.ts` los coloca y mueve la cámara; `scene/versus.ts` dibuja cada cosa en un rectángulo con su sombreador de `scene/shaders/versus.ts`. La posición se calcula en JavaScript y al sombreador solo llegan radios del objeto, para no perder precisión entre 1 m y 100 000 años luz.
- **Academia:** cursos en `data/courses.ts`; retos, misiones y logros en `data/academy.ts`, definidos sobre claves de lo ya visto (`body:mars`, `walk:moon`). `engine/academy.ts` guarda el progreso (clave `orbita:academia`) y decide los premios con la función pura `record`; `engine/academyWatch.ts` observa el estado y apunta las claves. Para un logro nuevo basta con añadirlo a los datos. `ui/Academy.tsx` es la pantalla, `ui/academyArt.ts` los dibujos y `ui/AcademyHud.tsx` los avisos sobre las demás pantallas.
- **PWA (`src/pwa`):** `plugin.ts` escribe `sw.js` al final de cada compilación con la lista de archivos y la huella de cada uno. El programa se guarda entero por versión; texturas y datos, según se usan, y se descartan si cambia su huella. La versión nueva espera a que el usuario acepte. `install.ts` lleva el registro, la instalación y la descarga completa. Solo actúa en la compilación, no con `npm run dev`. Para retirarlo hay que publicar un `sw.js` que se dé de baja: borrar el archivo no basta.
- **Soltar un cuerpo:** `rig.loose` guarda el punto en el que se queda la cámara. `rig.target` no cambia, porque texturas y rótulos dependen de él; al asignar un objetivo nuevo, `loose` se borra solo.
- **Mandos:** `engine/padMap.ts` es cálculo puro (reparto, zona muerta, foco) y `engine/gamepad.ts` lee el mando y escribe en `PAD` y `gr.stick`. En los menús mueve el foco del documento, así que las pantallas nuevas funcionan sin tocar nada si sus controles son botones de verdad.
- **ORION:** `data/orion.ts` guarda las respuestas escritas con las palabras que las activan; `engine/orion.ts` entiende la pregunta (lugares, contexto, dato pedido) y responde; `ui/Orion.tsx` es el panel. Las respuestas pasan por un `Adapter`. Si se define `VITE_ORION_URL` al compilar, se usa además un servidor propio: recibe por POST `{ question, lang, level, object }` y devuelve `{ text }`. La clave de la IA vive solo en ese servidor. Si falla, responde la base local.
- **Herramientas personales:** cálculos en `astronomy/personal.ts`, fecha de nacimiento en `engine/me.ts` (clave `orbita:nacimiento`) y pestañas en `ui/labMe.tsx`.
- **Más allá de lo conocido:** `astronomy/frontier.ts` hace los cálculos; `data/beyond.ts` tiene temas, clases y mandos; `engine/beyond.ts`, los valores y las curvas; `scene/beyond.ts` dibuja en 2D o con los sombreadores de `scene/shaders/beyond.ts`. Un tema nuevo se añade en `data/beyond.ts` y en uno de esos dos.
- **Historia del universo:** `astronomy/expansion.ts` da tamaño y temperatura en cada momento, `data/history.ts` las etapas, `engine/history.ts` el reloj y `scene/history.ts` dibuja un sombreador por escena, con la siguiente preparada de antemano.
- **Vida de una estrella:** `astronomy/stellarLife.ts` calcula las etapas de cada masa (funciones puras), `data/stellarLife.ts` tiene los textos, `engine/life.ts` el reloj y `scene/life.ts` dibuja con un solo sombreador.
- **Superficies:** `engine/terrain.ts` da la altura de cualquier punto a partir de una receta de `data/grounds.ts`; `engine/walk.ts` mueve a la persona y `scene/walk.ts` dibuja. El cielo sale de `astronomy/ground.ts`.
- **Laboratorio:** `astronomy/gravity.ts` es un motor puro (UA, días, masas solares); `data/whatIf.ts` y `data/whatIfWorlds.ts`, los escenarios, con piezas comunes en `data/labBodies.ts`; `engine/lab.ts`, el estado y el avance; `scene/LabScene.tsx` y `ui/LabView.tsx`, su lienzo y su interfaz. El creador (`data/maker.ts`, `engine/maker.ts` y `ui/MakerPanel.tsx`) es un escenario más, cuyos cuerpos salen de un diseño editable. Con `whatIf` puesto, la escena principal no dibuja.
- **Agujeros negros:** `astronomy/blackHole.ts` tiene la física (Schwarzschild, Peters) y `data/blackHoles.ts` los objetos. `scene/BlackHoles.tsx` pinta el cielo en un cubo y traza los rayos en un lienzo aparte. `engine/hole.ts` avanza la caída, la sonda y la fusión. `deep.hole` dice cuánto cubren la vista.
- **Viajes:** `engine/trips.ts` calcula distancias, tiempos y transferencias de Hohmann; `data/speeds.ts` tiene las velocidades. `startTrip` en `actions.ts` mueve la cámara, y `ride` hace que `visitDeep` y `visitLevel` sirvan también para viajes y recorridos. `rig.travelProgress` une los dos tramos cuando se vuelve al sistema solar desde lejos.
- **Gran escala:** `engine/starClusterGen.ts` reparte las estrellas de un cúmulo con un perfil de Plummer y `scene/StarClusters.tsx` dibuja el visitado. Las láminas de `ui/Cosmology.tsx` calculan edades, distancias, horizontes y crecimiento con `astronomy/cosmos.ts`; la de evolución usa `engine/webSlice.ts` (Zeldóvich en 2D).
- `defer(malla, want)` aplaza la compilación de un sombreador; `want` lo pone delante de la cola cuando ya hace falta.
- La escena 3D se descarga aparte (`Universe`), igual que los créditos y la versión en texto.
- La resolución interna se adapta a los fps (`DynamicResolution`). Para recuperarla mira también el tiempo de GPU: una pantalla de 50 o 56 Hz nunca llega a 57 fps. En automático, `AutoQuality` cambia además el nivel; los vuelos y el recorrido no lo cambian.
- **Arranque:** `App` monta la escena, aún oculta, con los anillos y las estrellas (`stage`). `scene/Warmup.tsx` compila los sombreadores sin bloquear, espera a los mapas, los sube uno a uno y entonces pone en marcha el dibujo. Se repite al cambiar de calidad. El `Canvas` queda en `frameloop="never"`: solo `Warmup` lo cambia.
- Un material nuevo debe estar en la escena al montarse para que se precompile. Los que llegan después (la ISS, los rayos X) compilan al aparecer.
- Lo que no se ve al arrancar y tarda en compilar se marca con `defer` (`Warmup.tsx`): cielo de Marte y auroras de Júpiter y Saturno. Se compila después, de uno en uno, y no se dibuja hasta estar listo. Quien dependa de ello espera con `deferred.wait()`. Los modelos que se descargan después (naves) pasan por `deferred.warm()` antes de mostrarse.
- Móvil apaisado (`useShort`): la ficha va a la derecha y el resto de la interfaz se estrecha.
- En pantallas de menos de 900 px, la ficha y el menú no conviven: `Explore` cierra uno al abrir el otro.
- Direcciones: `engine/routes.ts` (puro, con pruebas) traduce entre vista y URL en los dos idiomas; `engine/link.ts` la aplica y escucha atrás y adelante. Con `--base=./` se desactivan (`LINKS`), porque los recursos se buscarían en la carpeta equivocada. Una vista nueva que deba compartirse necesita su `Route`.
- Buscador: `engine/search.ts` puntúa (puro, con pruebas), `data/synonyms.ts` tiene los sinónimos y `ui/commands.ts`, las herramientas y ajustes que se pueden abrir desde él.
- Menú: `ui/menu.ts` define las categorías. Un cajón nuevo va en `Drawer` (`useApp`), en `DrawerBody` y en su categoría.
- Foto y cine: `engine/optics.ts` guarda los ajustes de cámara fuera de React; `engine/capture.ts` pide la foto y `scene/Capture.tsx` la dibuja al tamaño elegido con los mismos efectos, reducida si la GPU no llega. `engine/shots.ts` es el álbum (IndexedDB). `engine/cine.ts` lleva los recorridos: vuela y después `rig.glide` mueve la cámara. Los modos `photo`, `cine` y `clean` ocultan la interfaz (`bare` en `Explore`).
- Tamaño del texto: cambia el `font-size` de `html`, así que las letras y los paneles van en `rem`. No usar `text-[12px]`.
- `engine/metrics.ts` mide cada fotograma. `gl.info` se reinicia a mano para sumar todos los pases.
- Un punto o malla aditiva que deba quedar detrás de los planetas no puede ser `transparent`: Three dibuja lo transparente después de lo opaco, sin mirar `renderOrder` entre ambas colas.
- Si se pierde el contexto WebGL, `ErrorBoundary` ofrece volver a cargar.

## Decisiones para la versión 2

| Decisión | Motivo |
|---|---|
| **No migrar en bloque** a la estructura `core/features` de `CLAUDE2.md` | Las capas actuales funcionan y casi no hay código duplicado. `CLAUDE2.md` pide evitar migraciones masivas |
| Cada función nueva grande va en `src/features/<nombre>` y se carga bajo demanda | No aumenta la carga inicial ni toca el núcleo |
| Las fuentes, la fecha y la certeza van en `data/evidence.ts`, no en cada ficha | Lo exige §34. Casi todo se deduce del tipo de cuerpo: repetirlo en 61 fichas invitaría a errores |
| Las rutas usan `base` absoluta y reescrituras en Vercel | Con `--base=./` se desactivan y la aplicación sigue funcionando en cualquier carpeta |
| La cámara lejana y sus marcos van aparte de `world` | El sistema solar conserva su motor actual |

## Límites conocidos

- `world` recorre todos los cuerpos en cada fotograma y `Labels` crea un botón por cuerpo. Con 61 cuerpos, la simulación cuesta 0,05 ms por fotograma. No vale para catálogos.
- Un `BodyKind` nuevo obliga a revisar `PRIORITY`, `GROUP_OF`, `KIND_ICON` y `FOCUS_K`; TypeScript avisa si falta alguno.
- Las lunas menores de Plutón giran en torno a Plutón, no al punto común con Caronte: unos 2100 km de error, indicado en su ficha.
- WebP reduce la descarga, no la memoria de GPU. KTX2 (§35) queda pendiente de medir.
- `THREE.Clock` avisa en consola de que está obsoleto. Lo usa React Three Fiber, no ORBITA.
