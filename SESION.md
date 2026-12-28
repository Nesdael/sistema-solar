# SESION.md: estado de ORBITA

Última actualización: 2026-12-28

## Objetivo

Convertir ORBITA en un simulador del universo, según `CLAUDE2.md`. La versión 1 (explorador del sistema solar, `CLAUDE.md`) está terminada y guardada en la rama `v1`. La versión 2 se hace en `main`.

## Estado de la versión 2

- **Versión 1.1, parte 1 de 6 (auditoría y documentos): terminada.**
- **Parte 2 de 6 (Sol, §3.1): terminada.** Corrige A1 y A6. Archivos: `Sun.tsx`, `Eruption.ts` (nuevo), `Effects.tsx`, `SunFlareEffect.ts` y `shaders/space.ts`. Coste por fotograma similar al anterior (`PERFORMANCE.md`).
  - El aspecto del Sol depende de su diámetro en pantalla (`uStar`, `uGran`, `uDetail`), limitado por el ancho para que el móvil vertical también muestre detalle.
  - La exposición es `gl.toneMappingExposure`, de 1 a 0,74, y se ajusta en `Effects.tsx`.
  - Las erupciones salen cada 31–61 s con el Sol cerca. Son aleatorias, no reales.
- **Parte 3 de 6 (órbitas, §3.3): terminada.** Corrige A4. Archivos: `Orbits.tsx`, `shaders/orbits.ts` (nuevo; los shaders salieron de `space.ts`), `astronomy/apsides.ts` (nuevo, con pruebas), `engine/orbitMarks.ts`, `ui/OrbitPanel.tsx` y `ui/OrbitMarks.tsx` (nuevos), y pequeños cambios en `Labels`, `InfoPanel`, `SideMenu`, `format`, `useApp`, `camera` e `i18n`.
  - Cada órbita es una cinta en píxeles; el borde, los trazos y las flechas se calculan en el shader, sin llamadas de dibujo extra.
  - Opciones en `orbitView` del estado (se guardan). Por defecto solo está activa la dirección.
  - Tramos: 30 días, 1 año, 10 años o una órbita. Con pasado y futuro a la vez, media órbita cada uno como máximo.
  - Las fechas solo se dan con el detalle que el modelo permite (`precisionOf`).
  - 66/66 pruebas. Revisado en 5 tamaños de pantalla y en calidad baja, media y alta. Sin probar en un móvil real.
- **Parte 4 de 6 (etiquetas, §3.4): terminada.** Corrige A5. Archivos: `ui/Labels.tsx` (reescrito), `engine/labelLayout.ts` (nuevo, con pruebas), `ui/LabelPanel.tsx` (nuevo) y pequeños cambios en `OrbitMarks`, `SideMenu`, `TopBar`, `Modes`, `Pointer`, `useApp`, `i18n` e `index.css`.
  - Cada nombre prueba cuatro lados. Para cambiar exige 8 px de holgura, y así no parpadea.
  - Los paneles se miden cada 150 ms (`.glass` y `[data-cover]`). Un panel nuevo sin `.glass` debe llevar `data-cover`.
  - Opciones en `labelView` del estado (se guardan): tamaño, fondo, categorías y cuerpos ocultos.
  - Con el tiempo a 1 día/s o más, los nombres saltan de lado sin deslizarse.
  - 75/75 pruebas. Revisado en 6 tamaños de pantalla y en baja, media, alta y ultra. Sin probar en un móvil real.
- **Parte 5 de 6 (fondo y vista general, §3.2 y §3.5): terminada.** Corrige A2, A3 y A7. Archivos: `engine/framing.ts` (nuevo, con pruebas), `scene/Beacons.tsx` (nuevo), `scripts/build-sky.mjs` (nuevo), `public/data/stars.bin` (sustituye a `stars.json`), texturas `milky_way`, y cambios en `camera`, `actions`, `quality`, `textures`, `Sky`, `Belts`, `BodyView`, `Pointer`, `Universe`, `Effects`, `SunFlareEffect`, `space.ts`, `Labels` y `Bottom`.
  - El cielo usa datos reales: Gaia (NASA SVS) y el mapa de hidrógeno de Finkbeiner. Color e intensidad de las nebulosas, artísticos.
  - Las estrellas están en el infinito (sin parallax) y no parpadean. Solo el polvo cercano tiene parallax.
  - `rig.framed` mantiene el encuadre automático hasta que el usuario gira, acerca o desplaza la cámara. «Restablecer» o «Vista general» lo recuperan.
  - El encuadre se calcula con la órbita completa de Neptuno, así que vale para cualquier fecha. Plutón puede quedar fuera.
  - 89/89 pruebas. Los ocho planetas, visibles en 7 resoluciones y durante unos 80 años de simulación acelerada. Sin probar en un móvil real.
- **Parte 6 de 6 (rendimiento y cierre, §35 y §37): terminada. Con ella se cierra la versión 1.1.** Corrige A8, A9 y A10. Archivos: `engine/metrics.ts`, `scene/Warmup.tsx`, `ui/Diagnostics.tsx` y `engine/__tests__/quality.test.ts` (nuevos), y cambios en `quality`, `textures`, `Engine`, `Universe`, `Effects`, `Sky`, `planet.ts`, `App`, `Explore`, `Bottom`, `InfoPanel`, `Dialogs`, `useKeys`, `audio`, `useApp` e `i18n`.
  - El bloqueo inicial era la compilación de sombreadores. Ahora se compilan en paralelo antes de mostrar la escena (`Warmup`).
  - La calidad automática sube si la GPU tarda menos de 6,5 ms durante unos 15 s, como mucho un nivel sobre el detectado. Nunca elige «Cinematográfica».
  - «Cinematográfica» no reduce la resolución: en este equipo va a unos 38 fps.
  - Se corrigió un fallo de la versión 1: las estrellas se veían a través de los planetas.
  - 98/98 pruebas. Revisado en 8 tamaños de pantalla. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 1.2, parte 1 de 6 (relieve real): terminada.** Archivos: `scripts/build-relief.mjs`, `engine/relief.ts`, `data/relief.json` y `data/__tests__/relief.test.ts` (nuevos), 16 mapas `*_slopes_*` y `*_height_*` en `public/textures`, y cambios en `BodyView`, `shaders/common`, `shaders/planet`, `textures`, `quality`, `Orbits`, `InfoPanel`, `i18n` y `build-assets.mjs`.
  - Altura aumentada: Luna 1,5, Mercurio 2, Marte 3 y Venus 4 veces. La ficha lo indica.
  - El mapa de superficie de Venus estaba girado 180° desde la versión 1. Corregido.
  - Sombras del terreno desde calidad media; en baja y muy baja solo hay pendientes.
  - 104/104 pruebas. Revisado en alta, media y baja, en las tres escalas, en rayos X y a 390×800. Sin probar en un móvil real.
- **Versión 1.2, parte 2 de 6 (aspecto de la Tierra): terminada.** Archivos nuevos: `shaders/earth.ts`, `engine/seasons.ts`, `engine/cyclones.ts`, `engine/__tests__/earth.test.ts`, `scripts/build-earth.mjs`, 24 mapas `earth_m*`, `earth_slopes_*` y `earth_height_1k`. Se eliminan `earth_normal_*`. Cambios en `BodyView`, `shaders/planet`, `textures`, `relief`, `InfoPanel`, `i18n`, `build-relief.mjs` y `build-assets.mjs`.
  - Los mapas mensuales son diferencias con `earth_4k.webp`: si ese mapa cambia, hay que regenerarlos.
  - Los huracanes dependen solo de la fecha. A más de 1 día/s se desvanecen.
  - Altura del relieve aumentada 3 veces; altura del aire, unas 5.
  - En calidad alta, la aurora de cerca llega a unos 17 ms (`PERFORMANCE.md`).
  - 116/116 pruebas. Revisado en 7 tamaños de pantalla y en muy baja, media, alta y cinematográfica. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 1.2, parte 3 de 6 (geografía de la Tierra): terminada.** Archivos nuevos: `engine/geo.ts`, `tiles.ts`, `satellites.ts`, `satLayer.ts`, `ground.ts` y `__tests__/geo.test.ts`; `scene/EarthLayers.tsx`, `EarthTiles.ts` y `shaders/ground.ts`; `ui/EarthPanel.tsx` y `Ground.tsx`; `scripts/build-geo.mjs`; `public/data/places.json` y `borders.bin`. Cambios en `camera`, `actions`, `BodyView`, `Engine`, `Pointer`, `Labels`, `TopBar`, `Explore`, `InfoPanel`, `SideMenu`, `useKeys`, `useApp`, `i18n` y sombreadores.
  - Imágenes: Sentinel-2 cloudless **2016** (CC BY 4.0). La atribución debe verse siempre que haya imágenes en pantalla.
  - EOX y CelesTrak son servicios ajenos y sin garantía. Si fallan, queda el mapa general y un aviso.
  - Fronteras, retícula y satélites vienen apagados (`geoView` del estado, se guarda). `satellite.js` fijado en la versión 6: la 7 rompe la compilación.
  - En Bogotá quedan nubes en las imágenes. La ficha lo avisa.
  - 135/135 pruebas. Revisado en 8 tamaños de pantalla, en baja y alta, en las tres escalas y en inglés. Sin probar en un móvil real, con pellizco táctil sobre el suelo, Firefox ni Safari.
- **Versión 1.2, parte 4 de 6 (Luna, Marte, Venus y Mercurio): terminada.** Archivos nuevos: `astronomy/phases.ts` y `sunlight.ts`, `data/sites.ts`, `engine/surfaces.ts` y `worlds.ts`, `scene/WorldLayers.tsx`, `MarsSky.tsx` y `shaders/mars-sky.ts`, `ui/WorldPanel.tsx`, `MoonPhase.tsx` y `SkyHud.tsx`, `scripts/build-worlds.mjs`, `public/data/features.json` y `tracks.json`, y dos archivos de pruebas. `EarthTiles.ts` pasa a ser `GroundTiles.ts`.
  - El modo de cámara `geo` ya no es solo de la Tierra (`rig.geoBody`). Modo nuevo `sky`: de pie en Marte.
  - `groundOf(id).lamp` ilumina y pone las fotos a cualquier altura cuando hay un lugar elegido, para verlo de noche.
  - Las imágenes vienen de los servidores de la NASA (Solar System Treks). Si fallan, queda el mapa general y un aviso.
  - Las cifras de los rovers (`ROVER_STATUS` en `sites.ts`) son de diciembre de 2026. Para renovarlas: `node scripts/build-worlds.mjs` y copiar los kilómetros y las fechas.
  - En los comentarios de los sombreadores no se pueden usar comillas invertidas: cortan la cadena.
  - 151/151 pruebas. Revisado en 1366×768, 1920×1080, 390×844 y 844×390, en baja, media y alta, en escala visual y real, y en inglés. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 1.2, parte 5 de 6 (gigantes y sus lunas): terminada.** Archivos nuevos: `scripts/build-moons.mjs` y `thumb.mjs` (miniaturas, separado de `build-assets.mjs`), `data/plumes.ts` y `sites-outer.ts`, `scene/Plumes.tsx`, `shaders/giants.ts` y `engine/__tests__/orient.test.ts`; mapas nuevos de diez lunas, `titan_surface`, `titan_lakes` y Neptuno. Cambios en `surfaces`, `worlds`, `ground`, `camera`, `actions`, `world`, `textures`, `BodyView`, `WorldLayers`, `planet.ts`, `ground.ts`, `Labels`, `WorldPanel`, `InfoPanel`, `Ground`, `useApp` e `i18n`.
  - `node scripts/build-moons.mjs` acepta nombres (`io neptune`) y se ejecuta **después** de `build-assets.mjs`, que pisaría sus mapas. Los originales están en `.assets-raw/moons/`, incluidos los mapas anteriores (`*_antes.webp`), que necesita para Dione, Jápeto y Neptuno.
  - El mosaico de Titán en Treks empieza en el meridiano 0, y los demás, en el 180.
  - Tritón y las lunas de Urano estaban boca abajo; al corregirlo, las de Urano muestran hoy iluminada la mitad que nadie ha fotografiado, casi lisa. La ficha lo explica.
  - Tritón: los penachos se ven mejor desde arriba (`above` en `PLUME_VIEW`). Si allí es de noche, no se distinguen.
  - 154/154 pruebas. Revisado en 1366×768, 1920×1080, 390×844 y 844×390, en baja, media y alta, en escala visual y real, en inglés y con las imágenes bloqueadas. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 1.2, parte 6 de 6 (cierre): terminada. Con ella se cierra la versión 1.2.** Archivo nuevo: `engine/deferred.ts`. Cambios en `Warmup`, `MarsSky`, `BodyView`, `Engine`, `quality`, `actions`, `Explore`, `SideMenu`, `InfoPanel`, `Dialogs`, `common`, `Bottom`, `TopBar`, `Lab` y `LabelPanel`.
  - Un sombreador lento que no se vea al arrancar debe marcarse con `defer`: el del cielo de Marte tardaba 6 s y retrasaba la carga.
  - La resolución dinámica usa también el tiempo de GPU para recuperarse.
  - 155/155 pruebas. Revisado en 8 tamaños de pantalla (los de escritorio, antes de los últimos retoques de móvil) y en los seis niveles. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 1.3, parte 1 de 7 (base de datos y planetas enanos): terminada.** Archivos nuevos: `data/dwarfs.ts` y `evidence.ts`, `data/__tests__/dwarfs.test.ts`, `scene/IceWorlds.tsx`, `shaders/ice.ts`, `ui/Evidence.tsx` y cinco fotos. Cambios en `fetch-ephemeris.mjs`, los JSON de órbitas, `rotation`, `types`, `data/index`, `minor`, `camera`, `world`, `scale`, `Engine`, `Labels`, `Beacons`, `Orbits`, `InfoPanel`, `SideMenu`, `Modes`, `common` e `i18n`.
  - Tipo nuevo `tno` (Sedna). `noMap`: superficie inventada. `axesKm`: cuerpo alargado.
  - Las lunas de Haumea y MK2 no están en Horizons: sus órbitas salen de artículos. Los elementos de 2009 de las lunas de Haumea no coincidían con el anillo; los de 2024, sí.
  - El comparador no reajustaba la vista al cambiar de mundos. Corregido (`rig.refitCompare`).
  - Fluidez medida también en ultra y cinematográfica, lo que faltaba de la 1.2 (`PERFORMANCE.md`).
  - 171/171 pruebas. Revisado en 1366×768 y 390×844, en calidad alta, en las tres escalas, en inglés y en la versión de lectura. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 1.3, parte 2 de 7 (asteroides): terminada.** Archivos nuevos: `data/asteroids.ts` y `encounters.ts`, `astronomy/flyby.ts`, `tumbling.ts` y `dart.ts`, `scene/Asteroids.tsx` y `Encounters.tsx`, `shaders/rock.ts`, `ui/EncounterCard.tsx`, `scripts/dsk-to-obj.py`, seis formas y dos fotos.
  - Corregido un fallo que venía de la versión 1: Eros e Itokawa se veían en dos mitades sueltas.
  - Los `.bin` de `public/models` tienen formato nuevo, con la escala en la cabecera.
  - El cráter y el tambaleo de Dimorphos son una recreación: Hera llegó en noviembre de 2026 y aún no hay medidas publicadas.
  - Las fotos de la ESA se enlazan, no se copian: su licencia es más estricta.
  - 181/181 pruebas. Revisado en 1366×768 y 390×844, en alta y media, en las escalas visual y real y en inglés. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 1.3, parte 3 de 7 (cometas y objetos interestelares): terminada.** Archivos nuevos: `astronomy/comets.ts` y `data/comets.json` (con pruebas), `data/comets.ts`, `scene/Comets.tsx`, `shaders/comet.ts`, `ui/CometNow.tsx`, la forma de 67P y ocho fotos. Cambios en `kepler`, `ephemeris`, `apsides`, `tumbling`, `world`, `Orbits`, `Asteroids`, `encounters`, `actions`, `InfoPanel`, `SideMenu` e `i18n`.
  - Corregido un fallo que venía de la versión 1: los cometas usaban solo la órbita de 2026. 67P salía a 1,3 UA de su sitio en 2015.
  - Tipo nuevo `interstellar`. No hay un cuarto objeto interestelar confirmado (buscado en diciembre de 2026).
  - El brillo es una estimación: Halley y Hale-Bopp salen algo más débiles de lo que se observó (2,8 frente a 2,1 y −0,7 frente a −1,8).
  - La forma medida de Halley está en una web que bloquea descargas automáticas: se recrea con sus dimensiones.
  - 210/210 pruebas. Revisado en 1366×768 (alta, en español) y 390×844 (en inglés), y la fluidez en baja y alta. Revisado también en escala real. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 1.3, parte 4 de 7 (regiones): terminada.** Archivos nuevos: `astronomy/regions.ts` (con pruebas), `data/regions.ts` y `regions.json`, `public/data/regions.bin`, `scripts/fetch-regions.mjs`, `scene/Regions.tsx`, `shaders/regions.ts`, `engine/regionMarks.ts`, `ui/RegionPanel.tsx`, `RegionCard.tsx` y `RegionMarks.tsx`. Cambios en `actions`, `camera`, `scale`, `Belts`, `Labels`, `Explore`, `SideMenu`, `TopBar`, `InfoPanel`, `useApp`, `evidence` e `i18n`.
  - Encendidos por defecto: cinturón principal, troyanos y Kuiper. El Planeta Nueve viene apagado y no se dibuja ningún planeta.
  - La cámara llega ahora hasta la nube de Oort (`maxDist` y `far` en `camera.ts`).
  - Las fichas de las regiones aún no están en la versión en texto (`?info`).
  - 225/225 pruebas. Revisado en 1366×768 (alta, en español) y 390×844 (baja, en inglés), en escala visual y real. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 1.3, parte 5 de 7 (misiones de espacio profundo): terminada.** Archivos nuevos: `scripts/fetch-missions.mjs` y `glb.mjs`, `public/data/missions.bin`, seis modelos y quince fotos, `data/missions.ts` y `craft.ts`, `engine/missionPlayer.ts`, `scene/Missions.tsx` y `ribbon.ts`, `ui/MissionCard.tsx` y `MissionPanel.tsx`, y pruebas de sondas y misiones. `astronomy/probes.ts`, reescrito.
  - Voyager 1 dejó de enviar datos el 14-11-2026 y los recuperó: ciencia recibida el 19-12. La prórroga de Juno hasta 2028 está sin confirmar. Revisar los estados de `missions.ts` de vez en cuando.
  - 282/282 pruebas. Revisado en 1366×768 (alta, en español e inglés) y 390×844 (baja), en escala visual y real; no todos los momentos en la real. Pioneer 11, reproducida entera. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 1.3, parte 6 de 7 (misiones a la Tierra, la Luna y Marte): terminada.** Archivos nuevos: `scripts/horizons.mjs`, `apollo.mjs` y `fetch-near.mjs`, `public/data/near.bin` y `data/near.json`, `astronomy/loops.ts`, `data/moments.ts`, `missionsNear.ts` y `craftNear.ts`, `scene/handmade.ts`, seis modelos y diecisiete fotos. Cambios en `probes`, `rotation`, `ephemeris`, `scale`, `world`, `camera`, `missionPlayer`, `Missions`, `SmallBodies`, `Orbits`, `BodyView`, `Labels`, `evidence` y la interfaz de misiones.
  - Apolo 11 y 13 son una reconstrucción; la latitud de salida de Apolo 13 en la tabla de la NASA no cuadra con el resto y se corrigió (anotado en `apollo.mjs`).
  - Con una nave posada, la cámara mide sus ángulos desde el suelo (`frameOf`), no desde la eclíptica.
  - Estados consultados el 23-12-2026: el Hubble cae y la NASA busca cómo subirlo; Artemis III, en 2027. Conviene revisarlos.
  - 341/341 pruebas. Revisado en 1366×768 (alta, español e inglés) y 390×844, en escala visual y real; no todos los momentos en la real. Rendimiento medido con el navegador limitado a 30 fps: repetir en la parte 7. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 1.3, parte 7 de 7 (cierre): terminada.** Rendimiento y memoria repetidos en `PERFORMANCE.md`; corregidos el cristal de Perseverance y las naves que tapaban el suelo (`SmallBodies.tsx`). El solape del menú con la barra de tiempo a 1280×720 lo resuelve el menú nuevo de la 1.4.
- **Versión 1.4 (experiencia de usuario): terminada.** Archivos nuevos: `engine/search.ts`, `routes.ts`, `link.ts`, `optics.ts`, `capture.ts`, `shots.ts` y `cine.ts`; `data/synonyms.ts` y `cine.ts`; `scene/Capture.tsx`; `ui/SearchBox`, `Share`, `Tutorial`, `Cinema`, `menu` y `commands`; `vercel.json`. Cómo encajan: `ARCHITECTURE.md`.
  - 374/374 pruebas. Revisado a 1366×768 en alta, y paneles y solapes en 8 tamaños, con texto normal y grande, y en inglés en tres. El vídeo se grabó sin errores, pero no se ha reproducido el archivo. Sin probar en un móvil real, Firefox ni Safari.
  - Para probar direcciones en local hay que compilar con `--base=/carpeta/` y servir `index.html` en las rutas sin punto.
- **Orden del usuario (2026-12-24):** seguir de una parte a la siguiente sin esperar visto bueno, publicando cada una. Lo que necesite pagos, claves o servidores se deja para el final y se consulta.
- **Starlink:** el usuario quiere pensarlo. Opciones anotadas en `ROADMAP.md`.
- **Decidido por el usuario (2026-12-23):** orden de las seis partes de la 1.2 (`ROADMAP.md`) y zoom urbano con imágenes abiertas de Sentinel-2, sin servicios de pago.
- Plan aprobado por el usuario: orden de `ROADMAP.md`.
- **Vercel publica `main`** (confirmado por el usuario): cada `push` llega a la web pública.
- Revisado en 7 resoluciones: 10 problemas (A1–A10) en `ROADMAP.md`. Sin errores de consola.
- Mediciones de partida en `PERFORMANCE.md`.
- **Versión 1.5 (motor del universo): terminada.** Archivos nuevos: `astronomy/cosmos.ts`, `engine/deep.ts`, `cosmosGen.ts`, `cosmosData.ts` y `cosmos.worker.ts`, `scene/Cosmos.tsx` y `shaders/cosmos.ts`, `ui/Scales.tsx`, `data/cosmos.ts` y `deepsky.json`, `scripts/build-cosmos.mjs`, `public/data/galaxies.bin`, `public/textures/cmb.webp` y dos archivos de pruebas. `stars.bin` cambia de formato (8 bytes, con distancia).
  - Modo de cámara `deep`: distancia en pársecs y en logaritmo. `deep.target` es el lugar visitado; sin él, el centro pasa del Sol a la galaxia, al Grupo Local, a Virgo y a Laniakea.
  - Cualquier vuelo a un cuerpo desde `deep` vuelve primero junto al Sol (`flyTo`).
  - Los servidores del CDS no respondían: el script usa el espejo de VizieR de Harvard.
  - 389/389 pruebas.
- **Versión 2.0, parte 1 de 5 (estrellas y exoplanetas): terminada.** Archivos nuevos: `astronomy/starPhysics.ts`, `data/stars.ts` y `exoplanets.ts`, `engine/exo.ts`, `scene/Systems.tsx`, `scene/shaders/stars.ts`, `ui/Stars.tsx`, `scripts/build-exoplanets.mjs`, `public/data/exoplanets.json` y dos archivos de pruebas.
  - Solo se dibuja el sistema visitado. `deep.near` avisa a la cámara de que hay algo muy cerca.
  - Al visitar un lugar lejano, el panel de escalas se reduce a la distancia y dos botones, para dejar sitio a la ficha.
  - Los púlsares, magnetares y agujeros negros, con su aspecto propio, van en la 2.1.
  - 60 FPS en baja, media y alta. Revisado a 1366×768, 1024×768, 390×844, 360×800 y 844×390, y en inglés con texto grande. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 2.0, parte 2 de 5 (nebulosas): terminada.** Archivos nuevos: `data/nebulae.ts`, `engine/nebulaGen.ts` y `nebula.ts`, `scene/Nebulae.tsx`, `scene/shaders/nebula.ts`, `ui/Nebulae.tsx` y `engine/__tests__/nebula.test.ts`.
  - Las formas se cambian en `SHAPES` (`nebulaGen.ts`); la exposición se ajusta sola.
  - `deep.veil` atenúa el fondo cuando una nebulosa llena la vista. `fit` en `DeepTarget` es la distancia de encuadre.
  - 60 FPS en baja, media y alta. 407/407 pruebas. Revisado en 5 tamaños de pantalla y en inglés con texto grande. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 2.0, parte 3 de 5 (galaxias): terminada.** Archivos nuevos: `data/galaxies.ts`, `engine/galaxyGen.ts` y `galaxy.ts`, `scene/Galaxies.tsx` y `volume.ts`, `scene/shaders/galaxy.ts`, `ui/Galaxies.tsx` y `engine/__tests__/galaxy.test.ts`.
  - Pendiente: contrastar las cifras marcadas «sin contrastar» en `SCIENTIFIC_SOURCES.md`.
  - Las formas están en `GALAXY_SHAPES`; X es el eje mayor visto desde aquí y Z apunta hacia nosotros.
  - 60 FPS en baja, media y alta, también dentro. 415/415 pruebas. Cinco tamaños de pantalla e inglés con texto grande. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 2.0, parte 4 de 5 (gran escala): terminada.** Archivos nuevos: `data/starClusters.ts`, `engine/starClusterGen.ts` y `webSlice.ts`, `scene/StarClusters.tsx`, `scene/shaders/starCluster.ts`, `ui/StarClusters.tsx` y `Cosmology.tsx`, y `engine/__tests__/largeScale.test.ts`.
  - 60 FPS en baja, media y alta. 424/424 pruebas. Cinco tamaños de pantalla e inglés con texto grande. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 2.0, parte 5 de 5 (viajes): terminada. Con ella se cierra la versión 2.0.** Archivos nuevos: `data/speeds.ts`, `engine/trips.ts` (con pruebas) y `ui/Trips.tsx`. El viaje antiguo de `Modes.tsx` se ha sustituido.
  - 60 FPS en alta en reposo. 433/433 pruebas. Cinco tamaños de pantalla e inglés con texto grande. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 2.1, parte 1 de 3 (agujeros negros): terminada.** Archivos nuevos: `astronomy/blackHole.ts`, `data/blackHoles.ts`, `engine/hole.ts`, `scene/BlackHoles.tsx`, `scene/shaders/blackHole.ts`, `ui/BlackHoles.tsx` y `engine/__tests__/blackHoles.test.ts`.
  - Unidades del sombreador: radios de Schwarzschild. `hole` guarda la experiencia en marcha y `holeShow` la que enseña la ficha; las termina la escena al irse, no la ficha.
  - Si dos lugares comparten nombre (M87), el segundo usa su identificador en la dirección web.
  - 60 FPS en baja, media y alta en reposo. 447/447 pruebas. Cinco tamaños de pantalla e inglés con texto grande. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 2.1, parte 2 de 3 (eventos cósmicos de estrellas): terminada.** Archivos nuevos: `data/events.ts`, `engine/stage.ts`, `scene/CosmicEvents.tsx`, `scene/backdrop.ts`, `scene/shaders/events.ts`, `ui/CosmicEvents.tsx` y `engine/__tests__/events.test.ts`.
  - Para añadir un evento: una entrada en `EVENTS` con su `look` y un cuerpo `scene()` en `EVENT_FRAG`. El escenario mide 1,5 de radio.
  - 60 FPS en baja, media y alta, también con batería en alta (tras abaratar los chorros de los agujeros negros).
  - 451/451 pruebas. Cinco tamaños de pantalla e inglés con texto grande. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 2.1, parte 3 de 3 (eventos cósmicos II): terminada. Con ella se cierra la versión 2.1.** Archivos nuevos: `data/events2.ts`, `scene/shaders/events2.ts`, `engine/galaxyCrash.ts`, `engine/galaxyCrash.worker.ts` y su prueba; cambios en `events.ts`, `cosmos.ts` (`here`), `backdrop.ts` (`extra`), `CosmicEvents.tsx`, `SearchBox` y `Scales`.
  - En el escenario, `yaw 0` pone la cámara en +x y `yaw -1.5`, de lado. El Sol está hacia -x en la tormenta y la eyección.
  - El choque de galaxias se calcula en un worker: en el hilo principal bloqueaba varios segundos. La línea temporal espera a que termine.
  - 454/454 pruebas. 60 FPS con batería en media y alta; en baja se midieron cinco de los nueve, también a 60. Barridos en 5 tamaños. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 2.2, parte 1 de 3 (motor de gravedad y escenarios con órbitas): terminada.** Archivos nuevos: `astronomy/gravity.ts`, `data/whatIf.ts`, `engine/lab.ts`, `scene/LabScene.tsx`, `ui/LabView.tsx` y dos pruebas; cambios en `App`, `useApp` (`whatIf`), `Warmup` (detiene la escena principal), `routes`, `link`, `menu` y `commands`.
  - El laboratorio tiene su `Canvas` y su estado (`useLab`; lo que cambia en cada fotograma, en `lab`). La cámara está siempre a una unidad de lo que mira: cambia la escala.
  - Un escenario nuevo es una entrada en `SCENARIOS`. `event` aplica el cambio a los tantos días.
  - 470/470 pruebas. 60 FPS. Revisado en seis tamaños e inglés con texto grande. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 2.2, parte 2 de 3 (mundos cambiados): terminada.** Archivos nuevos: `data/whatIfWorlds.ts`, `data/labBodies.ts` (piezas comunes, antes en `whatIf.ts`), `data/marsSea.json` (lo escribe `scripts/build-mars-sea.mjs`), `scene/shaders/lab.ts` y una prueba.
  - Un cuerpo con `world` se dibuja con `GLOBE_FRAG` y puede llevar anillo, mar, mapa de luz o más aire.
  - El fondo oceánico seco de la Tierra es generado: no hay batimetría en el proyecto. El giro se dibuja como mucho a 0,22 vueltas por segundo.
  - 60 FPS en calidad por defecto.
- **Versión 2.2, parte 3 de 3 (creador de sistemas): terminada. Con ella se cierra la 2.2.** Archivos nuevos: `data/maker.ts` (diseño, semilla, análisis y formato), `engine/maker.ts` (estado, archivos y ensayo), `ui/MakerPanel.tsx`, `ui/labParts.tsx` y dos pruebas.
  - Es el escenario `creator`: sus cuerpos salen de `design.def`. Cada cambio vuelve a empezar la simulación.
  - Enlace: `/que-pasaria-si/creator?sistema=…`. Si el sistema viene de una semilla, solo viaja la semilla: **cambiar `randomSystem` cambia los sistemas ya compartidos**.
  - `Gravity.advance` mueve aparte los cuerpos sin masa.
  - Todo lo que llega de fuera pasa por `readSystem`. Se guarda en `orbita:creador` y `orbita:sistemas`.
  - 489/489 pruebas, 60 FPS. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 2.3, parte 1 de 4 (calendario del cielo): terminada.** Archivos nuevos: `astronomy/almanac.ts` (con pruebas), `data/showers.ts`, `data/skyText.ts`, `data/approaches.json` (lo escribe `scripts/build-approaches.mjs`), `engine/spot.ts` y `ui/Almanac.tsx`.
  - Usa la biblioteca `astronomy-engine` (MIT), que se descarga solo al abrir el panel. La simulación sigue con sus propias posiciones: su Luna se desvía 0,015° de media y 0,056° como mucho.
  - `useSpot` guarda el lugar elegido en `orbita:lugar`; la ubicación del dispositivo se redondea a 0,1° y no sale de él. `SpotPicker` es reutilizable.
  - `watchSky` coloca reloj y cámara. Los asteroides sin modelo no tienen botón: solo Apofis.
- **Versión 2.3, parte 2 de 4 (observatorio): terminada.** Archivos nuevos: `astronomy/skyview.ts`, `engine/observatory.ts`, `scene/observatory.ts`, `scene/shaders/observatory.ts`, `ui/Observatory.tsx`, `ui/SpotPicker.tsx`, `scripts/build-observatory.mjs`, `public/data/sky.json`, cuatro mapas `sky_*.webp` y dos pruebas.
  - Tiene su propio lienzo WebGL y detiene la escena principal (`observatory` en el estado). Las texturas de `shared` ya no conservan sus píxeles: hay que cargarlas otra vez.
  - Proyección estereográfica compartida entre sombreadores y `project`. Las líneas y los nombres van en un lienzo 2D.
  - Las fotos del telescopio se piden a hips2fits (CDS). Solo se envía la dirección del cielo, nunca el lugar. Si falla, queda el mapa general.
  - Sin lugar elegido se usa la ciudad de la zona horaria, y se dice.
  - 509/509 pruebas y 60 FPS. Sin probar en un móvil real, Firefox ni Safari.
- **Versión 2.3, parte 3 de 4 (superficies): terminada.** Archivos nuevos: `astronomy/ground.ts` (cielo desde el suelo), `data/grounds.ts` (lugares, materiales, gigantes), `engine/terrain.ts` (alturas), `engine/walk.ts` (movimiento y reloj), `scene/walk.ts`, `scene/shaders/walk.ts`, `ui/Walk.tsx` y dos pruebas. Ojo: `engine/ground.ts` y `scene/shaders/ground.ts` son otra cosa (las capas de los mundos vistos desde arriba).
  - Estado `walk` (mundo abierto). Lienzo propio y escena principal detenida, como el observatorio. El cielo va en una escena aparte, que se dibuja antes que el suelo.
  - Terreno en trozos por distancia (12 m a 12 km), con sombras del relieve sobre dos mapas de alturas y un mapa de sombras solo para las piedras.
  - 523/523 pruebas y 60 FPS en este equipo. El mando táctil no se ha probado con el dedo.
- **Versión 2.3, parte 4 de 4 (astronauta y nave): terminada. La 2.3 está completa.** Archivos nuevos: `astronomy/flight.ts` (órbitas y rodeos), `engine/pilot.ts` (vuelo y paseo), `scene/shipParts.ts` (modelos), `scene/ship.ts` (lienzo propio y esferas), `ui/Pilot.tsx` y dos pruebas.
  - Estado `pilot` junto a `free`: es una cámara libre cuya posición decide `rig.pilot`. La escena principal sigue en marcha; la nave se dibuja en metros en un lienzo transparente encima.
  - No hay gravedad en el vuelo. La nave acompaña al cuerpo más cercano en su órbita.
  - 542/542 pruebas y 60 FPS. El mando táctil no se ha probado con el dedo; los sonidos no se han escuchado.

- **Versión 2.4, parte 1 de 5 (vida de una estrella): terminada.** Archivos nuevos: `astronomy/stellarLife.ts` (con pruebas), `data/stellarLife.ts`, `engine/life.ts`, `scene/life.ts`, `scene/shaders/life.ts` y `ui/StarLife.tsx`. Ruta `/vida-de-una-estrella`, estado `life`.
  - Los tamaños en pantalla se comprimen, salvo con «Ver sus órbitas», donde Sol y planetas van a la misma escala.
  - El límite para que el Sol se trague un planeta es 1,15 UA de hoy (`TIDE`).
  - 571/571 pruebas. Revisado en 6 tamaños y en inglés. Sin probar en móvil real, Firefox ni Safari.

- **Versión 2.4, parte 2 de 5 (historia del universo): terminada.** Archivos nuevos: `astronomy/expansion.ts` (con pruebas), `data/history.ts`, `engine/history.ts`, `scene/history.ts`, `scene/shaders/history.ts` y `ui/UniverseHistory.tsx`. Ruta `/historia-del-universo`, estado `history`.
  - Una escena por etapa; solo se guardan en la GPU las vecinas. `years` y `anyTime` están en `ui/format.ts`.
  - Revisado en 6 tamaños y en inglés. Narración sin escuchar. Sin probar en móvil real, Firefox ni Safari.

- **Versión 2.4, parte 3 de 5 (más allá de lo conocido): terminada.** Archivos nuevos: `astronomy/frontier.ts` (con pruebas), `data/beyond.ts`, `engine/beyond.ts`, `scene/beyond.ts`, `scene/shaders/beyond.ts` y `ui/Beyond.tsx`. Rutas `/mas-alla/<tema>`, estado `beyond` (id del tema o nulo).
  - Revisado en 6 tamaños y en inglés. Sin probar en móvil real, Firefox ni Safari.

- **Versión 2.4, parte 4 de 5 (comparador y experiencias personales): terminada.** Archivos nuevos: `astronomy/personal.ts`, `data/versus.ts`, `engine/versus.ts`, `engine/me.ts`, `scene/versus.ts`, `scene/shaders/versus.ts`, `ui/Versus.tsx` y `ui/labMe.tsx`. Estado `versus`.
  - El comparador de planetas de la versión 1 (`/comparar`) se mantiene; el nuevo es una pantalla aparte.
  - Revisado en móvil, tableta e inglés. Sin probar en móvil real, Firefox ni Safari.

- **Versión 2.4, parte 5 de 5 (Academia ORBITA): terminada. La 2.4 está completa.** Archivos nuevos: `data/courses.ts`, `data/academy.ts`, `engine/academy.ts` (con pruebas), `engine/academyWatch.ts`, `ui/Academy.tsx`, `ui/AcademyHud.tsx` y `ui/academyArt.ts`. Ruta `/academia/<curso>`, estado `academy` (nulo cerrada, vacío la portada).
  - Algo cuenta como visto tras 0,9 s; los recorridos automáticos no cuentan.
  - 604/604 pruebas, 61 FPS. Revisado en móvil, tableta, apaisado e inglés con letra grande. Sin probar en móvil real, Firefox ni Safari.

- **Retoques 3.0.2:** cielo de Marte en negro, noches y atardeceres del paseo. Los sombreadores a pantalla completa deben sacar la dirección del plano próximo (`z = -1`), nunca del lejano. 
- **Arreglo 3.0.4:** entrar en las nubes de un gigante como primer mundo de la sesión hacía caer la vista (`airNow` antes de `land`). `useGround.body` dice a qué mundo se ha llegado, y el panel espera. Las pantallas completas hay que probarlas con la aplicación recién abierta, no una tras otra: así se escapó este fallo.
- **Retoques 3.0.3:** revisión visual terminada (82 cuerpos, unos 490 lugares lejanos, 16 eventos, agujeros negros, regiones, misiones, encuentros, viaje, recorrido, rayos X, comparador, laboratorio, academia e inicio).
  - Vuelos: la vista parte de su desviación inicial respecto al destino y la reduce con el tiempo del vuelo (`updateFlight`), con tope de 2,6 rad/s. No mezclar dos orientaciones que cambian: puede invertir el giro.
  - `clusterMembers` (`cosmosGen.ts`) genera las galaxias de un cúmulo. `leaveEpoch()` (`actions.ts`) devuelve el reloj a hoy.
  - `deferred.warm(modelo)` prepara un modelo descargado antes de mostrarlo.
  - Pendiente menor: 'Oumuamua tiene manchas algo sintéticas; en móvil se corta un texto en «Vida de una estrella». Sin probar en móvil real, Firefox ni Safari.
- **Retoques 3.0.1:** soltar lo elegido (`release` en `actions.ts`, `rig.loose` en `camera.ts`), buscador y modelo de la estación. Revisadas unas 45 pantallas en escritorio, 25 en móvil. El usuario ha dejado para otro momento la IA, el multijugador y la realidad virtual.
- **Versión 3.0, parte 1 (PWA y mandos): terminada.** Carpeta `src/pwa`, `engine/padMap.ts` (con pruebas), `engine/gamepad.ts`, `ui/DeviceSettings.tsx`, `ui/PwaNotes.tsx`. Iconos con `scripts/build-icons.mjs`.
  - Comprobado con el servidor apagado: recarga, Marte y Saturno. También la descarga completa y el paso a una versión nueva.
  - Los mandos se han probado con uno simulado. Falta uno real, y la instalación en un móvil real y en iPhone.
  - En Observatorio, ¿Qué pasaría si…?, Vida de una estrella y otras pantallas propias, el mando mueve los menús pero no gira la vista.
- **Versión 2.5, asistente ORION: terminada, sin IA.** Archivos nuevos: `data/orion.ts`, `engine/orion.ts` (con pruebas) y `ui/Orion.tsx`. Cajón `orion` del menú. `span()` en `ui/format.ts` escribe cualquier distancia.
  - La prueba comprueba que cada pregunta propuesta lleva a su propio texto: al añadir una, revisar que no choque con otra.
  - Adaptador para una IA con `VITE_ORION_URL`, apagado y probado solo con un servidor simulado. Falta preguntar al usuario si quiere clave y servidor.
  - Revisado en móvil, tableta, apaisado e inglés. La voz no se ha oído.

## Estado de la versión 1

Completa. Solo quedaron sin probar el sonido al oído, un móvil real y horas seguidas de uso.

## Comprobado en la versión 1

| Comprobación | Resultado |
|---|---|
| `npx tsc -b`, `npx vite build`, `npx vitest run` | Sin errores; 48/48 pruebas |
| Consola | Sin errores. Un aviso ajeno: `THREE.Clock` obsoleto, que usa React Three Fiber por dentro |
| Rendimiento (GPU integrada Intel, 1366×768) | Un fotograma cuesta unos 7–8,5 ms en calidad media y 9–17 ms en alta (60 fps = 16,7 ms); la CPU, 1–3 ms. Tras un rato de uso intenso, el equipo recorta la frecuencia de la GPU y cae a ~20 fps en cualquier escena hasta recuperarse |
| Memoria | Montón JS estable en 51 MB. Texturas de GPU: 446 MB de pico en ultra, ~350 tras visitar todos los planetas dos veces, 306 en reposo; no crece |
| Accesibilidad | Auditoría axe sin fallos en bienvenida, vista general, panel y pestañas, ajustes, laboratorio, recorrido, comparador, rayos X y versión en texto |
| Sonido y narración | Señal real sin saturar, silencio total al apagar; narración en español frase a frase con avance automático |
| Botones táctiles de cámara libre | Los seis mueven en la dirección correcta y se detienen al soltar (toque simulado) |
| Pérdida de la GPU | Aparece el aviso con «Volver a cargar» y versión en texto |
| Escritorio, 1366×680/768 y 960×720 | Buscador, menús, panel y pestañas, favoritos, tiempo, fecha y eventos, minimapa, ajustes, ayuda, español e inglés |
| Modos | Viaje (y cancelarlo), radar de Venus, recorrido (avance automático y manual), rayos X, comparador con tabla, peso, luz, alineaciones y cámara libre |
| Móvil, 390×800 | Minimapa, panel inferior, laboratorio, comparador, cámara libre, recorrido, arrastre y pellizco táctiles |
| Calidades | Baja, media, alta y ultra, y cambio entre ellas |
| Versión en texto (1366×768 y 390×800) | Con WebGL desactivado: portada, historial y las fichas de todos los cuerpos en español e inglés, sin errores ni desbordes |
| Versión compilada en una subcarpeta (`--base=./`) | Carga la vista 3D, Saturno y sus fotos sin peticiones fallidas |
| **Sin probar** | Cómo suena al oído, un móvil real y horas seguidas de uso |

Los commits y los push los hace Claude, con el usuario como autor y Claude como coautor; antes de empezar otra parte, comprobar con `git status` si queda algo pendiente.

## Qué hicimos en la versión 1

- **Configuración**: `package.json`, `tsconfig.json` (alias `@/*`), `vite.config.ts`, `index.html`, `.gitignore`.
- **Scripts** (`scripts/`): `build-assets.mjs` (texturas), `build-extras.mjs`, `fetch-ephemeris.mjs` (datos de JPL Horizons).
- **Recursos** (`public/`, 36 MB): texturas WebP de 1k a 8k, miniaturas, fotos de la NASA, modelos de la ISS, Voyager y asteroides, estrellas y decodificador Draco.
- **Astronomía** (`src/astronomy/`): posiciones de planetas, Luna, lunas, cuerpos menores y sondas; rotación; alineaciones; pruebas contra Horizons.
- **Datos** (`src/data/`): fichas bilingües de todos los cuerpos y recorrido guiado de 15 pasos.
- **Motor** (`src/engine/`): reloj, escalas, mundo, cámara, calidad, carga de texturas y acciones (viajar, rayos X, recorrido, luz…).
- **Estado y sonido**: `src/store/useApp.ts` (se guarda en localStorage, `orbita:v1`) y `src/audio/audio.ts`.
- **Créditos**: `CREDITS.md`, con licencias y todas las fotos acreditadas.
- **Escena** (`src/scene/`): planetas, Sol, cielo, cinturones, órbitas, cuerpos menores, rayos X, rayo de luz, efectos, puntero y `Universe.tsx`.

- **Arranque**: `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/i18n/index.ts` (textos es/en) y, en `src/ui/`, `Intro.tsx` (carga y bienvenida), `common.tsx`, `format.ts` y `ErrorBoundary.tsx`.
- **Ajustes tras el primer render**: grano, atmósferas, terminador, Venus, anillos, nubes de Neptuno, colas de cometas, Vía Láctea, Sol visible a escala real, órbitas atenuadas en primer plano y cámara que evita que una luna tape el planeta.

- **Interfaz** (`src/ui/`): `Explore.tsx` decide qué se ve en cada modo; `TopBar`, `SideMenu`, `Bottom` (barra de planetas, tiempo, minimapa), `InfoPanel`, `XrayPanel`, `Lab`, `Labels`, `Dialogs` (ajustes, ayuda, fecha), `Modes` (viaje, recorrido, cámara libre, comparador, avisos) y `useKeys.ts` (atajos).
- **Fallos corregidos en esta parte**: Tierra lavada, imagen congelada en calidad alta al quitar el desenfoque, planeta enfocado borroso en alta, y cierre inesperado al salir de los resultados del laboratorio.

- **Versión en texto** (`src/ui/InfoView.tsx`): se abre sola sin WebGL, con `?info` o desde Configuración. Reutiliza las secciones de `InfoPanel.tsx` y navega con enlaces `#cuerpo`.
- **Créditos en la aplicación** (`src/ui/Credits.tsx`): muestra `CREDITS.md` o `CREDITS.en.md` tal cual. **Si cambia uno, hay que cambiar el otro.**
- **`README.md`** completo. La compilación genera además `dist/licenses.md` con las licencias de las bibliotecas.

- **Cierre**: los fragmentos de los anillos no se veían (los eliminaba el plano cercano de la cámara) y ahora son rocas irregulares; las texturas de mundos ya visitados se liberan (`releaseUnused`); se descarta lo que queda fuera de cámara (`rig.frustum`); la calidad automática baja un nivel si el equipo no puede; en calidad baja los paneles no usan desenfoque; «Movimiento reducido» afecta a toda la interfaz; pestañas y escala se manejan con flechas; código dividido en partes; pruebas de los datos en `src/data/__tests__`.

## Errores sin resolver

Ninguno conocido. Los problemas A1–A10 de la auditoría están corregidos.

## Decisiones tomadas

### Técnicas
- **three fijado en 0.187**: postprocessing 6.39 exige una versión menor que 0.188.
- **Capas separadas**: `astronomy` (cálculo puro, sin Three) → `data` → `engine` → `scene` / `ui`.
- **Estado por fotograma fuera de React**, en doble precisión y con origen flotante, para que la escala real no tiemble.
- **Ejes**: la eclíptica (x, y, z) pasa a la escena como (x, z, −y); +Y es el norte eclíptico.
- **Texturas en WebP, no KTX2**. Reduce la descarga, no la memoria de GPU.
- **Sonido sintetizado** con Web Audio, apagado por defecto.

### Escalas
- **Visual**: distancia 60·r^0,55, radio (R/Tierra)^0,6 y Sol de 11.
- **Real**: 1 UA = 10 000 unidades. **Comparativa**: Tierra = 1, en fila.
- A velocidades altas se limitan visualmente los giros y las órbitas de lunas (`world.limited`); la interfaz debe avisarlo.
- Los eclipses solo aparecen si la geometría real los produce.

### Modelo astronómico
- Planetas: elementos de Standish (JPL), una tabla para 1800–2050 y otra para 3000 a. C.–3000 d. C.
- Luna: Meeus truncado. Lunas, cuerpos menores y sondas: JPL Horizons.
- Tolerancia de las pruebas: planetas < 0,3°, Luna < 0,2°, lunas < 5° (se subió de 3° porque Fobos daba 3,94°).

### Honestidad de los datos (indicar en la aplicación o el README)
- Las zonas nunca fotografiadas (lunas de Urano, Tritón, sur de Plutón) se rellenan con el color medio.
- El relieve es aproximado: sale del brillo del mapa.
- Algunos colores están calibrados (Marte, Titán, Tritón, Plutón, lunas); el de Neptuno sigue a Irwin y otros (2024).
- El mapa de Ceres (PIA20354) es nominalmente Mercator y se usa como equirectangular.
- Lunas conocidas en los datos: Júpiter 115, Saturno 292, Urano 29, Neptuno 16.

### Créditos incluidos en `CREDITS.md`
Solar System Scope (CC BY 4.0), NASA/JPL/USGS, NASA 3D Resources, JPL Horizons y Standish, estrellas de d3-celestial (BSD-3, © Olaf Frohn), webgl-noise (MIT), Space Grotesk e Inter (OFL). Fuente del recuento de lunas de Júpiter y Saturno: [EarthSky](https://earthsky.org/space/more-moons-for-jupiter-and-saturn-total-satellite-discoveries/).

## Notas de trabajo

- **Al terminar cada parte**: actualizar este archivo, avisar al usuario y esperar su respuesta antes de seguir (regla 17 de `CLAUDE.md`).
- En Windows, los comandos de Bash de más de unos 30 KB fallan: los archivos grandes se crean con la herramienta de escritura o por partes.
- Un navegador sin interfaz puede usar render por software y elegir calidad baja; para las capturas conviene forzar la calidad en localStorage.
- Para leer la consola en las pruebas hay que usar CDP (`Runtime.consoleAPICalled` y `Runtime.exceptionThrown`): `page.on('console')` no recibe nada con este navegador.
- En esas pruebas `page.evaluate` corre en un mundo aislado, con otras copias de los módulos: para tocar el estado de la aplicación hay que usar CDP `Runtime.evaluate`.
- Para comparar rendimiento entre versiones: extraer la antigua con `git archive`, compilarla con `--base=./` en una subcarpeta y alternarlas en la misma sesión. Medir en días distintos engaña.
- Antes de medir, comprobar que ningún otro programa usa la GPU y que el portátil está enchufado: un juego abierto multiplicó los tiempos por 40.
- Las pruebas largas del navegador, en tandas cortas: con poca memoria libre, el sistema las detiene.
- `DepthOfField` debe quedar siempre montado; se apaga con `bokehScale`.
- Ctrl+W cierra la pestaña y no se puede bloquear: en cámara libre con Ctrl pulsado el navegador pide confirmación.
- Si no se puede reiniciar el servidor, el script debe importar la URL que cargó la página (con `?t=`), sacada de `performance.getEntriesByType('resource')`.
- Tras editar módulos del motor con el servidor de desarrollo abierto, reiniciarlo antes de probar con scripts: la recarga en caliente deja copias distintas del mismo módulo.
- Los originales del cielo (140 MB) se descargan solos con `node scripts/build-sky.mjs`, en `.assets-raw/`.
- Los modelos de elevación (3,2 GB) están en `.assets-raw/dem/`, fuera de Git. Se pueden borrar: `node scripts/build-relief.mjs` los vuelve a descargar.
- `sharp` recorta a cero las alturas negativas de los TIFF: por eso el script de relieve los lee por su cuenta.
- Los demás originales de las texturas están solo en la carpeta temporal de la sesión, que puede borrarse. Los archivos finales ya están en `public/`.

- El usuario puede tener su propio `npm run dev` en el puerto 5173. Vite no deja abrir otro del mismo proyecto: usar el suyo y no detenerlo.

## Por dónde seguir

Lo que queda necesita una decisión del usuario: la IA de ORION (clave y servidor), el multijugador (servidor con WebSockets) y la realidad virtual y aumentada (equipos para probarlas). El reparto está en `ROADMAP.md`. Antes, la 2.2: Laboratorio (§17 y §18 de `CLAUDE2.md`): motor de gravedad, escenarios «¿Qué pasaría si…?», creador de sistemas, importar y exportar JSON, y escenarios en los enlaces. Repartida en tres partes en `ROADMAP.md`. Decidido: pantalla a pantalla completa con su propio `Canvas` y reloj, y el simulador principal parado; motor puro en `astronomy/gravity.ts` (UA, días, masas solares).

El usuario pidió seguir de corrido, sin preguntar entre versiones (24-12-2026). Lo que necesite pagos, claves o servidores se deja para el final.
