# ORBITA

Explorador interactivo del sistema solar en 3D para el navegador. Los planetas ocupan la posición que les corresponde en cada fecha, se puede viajar de uno a otro y cada cuerpo tiene su ficha científica. En español e inglés.

## Instalación y ejecución

Necesitas [Node.js](https://nodejs.org/) 24 (también valen la rama 22 desde la 22.12, y la 26 o posterior).

```bash
git clone https://github.com/Nesdael/sistema-solar.git
cd sistema-solar
npm install
npm run dev
```

Abre `http://localhost:5173`. No hacen falta claves ni variables de entorno, y las texturas ya están incluidas. Solo las imágenes de cerca de la Tierra (EOX) y de otros mundos (NASA) y las órbitas de satélites (CelesTrak) se piden a otros servidores, y únicamente al usarlas.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Comprueba los tipos y genera la versión final en `dist/` |
| `npm run preview` | Sirve `dist/` en local |
| `npm test` | Pruebas de los cálculos, los datos y el motor |
| `npm run typecheck` | Solo comprueba los tipos |

`dist/` es un sitio estático: sirve cualquier alojamiento de archivos. Si no va a estar en la raíz del dominio, compila con `npx vite build --base=./`: funciona en cualquier carpeta, pero sin direcciones propias para cada mundo. Con ellas (`--base=/` o `/carpeta/`), el servidor debe devolver `index.html` en las rutas que no son archivos; `vercel.json` ya lo hace en Vercel.

**Requisitos del navegador:** una versión reciente con WebGL 2. Sin él, ORBITA abre sola la versión en texto.

## Qué incluye

- **Cuerpos:** el Sol, los ocho planetas, Plutón, Ceres, Eris, Haumea, Makemake y Sedna, lunas principales, diez asteroides, cinco cometas, los tres objetos interestelares conocidos, los cinturones de asteroides y de Kuiper, la Estación Espacial Internacional y nueve sondas.
- **Misiones:** 21, de Sputnik 1 a Artemis II, con sus momentos históricos, que se pueden reproducir desde el menú «Misiones espaciales». Cerca de casa: Vostok 1, Hubble, la ISS, James Webb, Apolo 11 y 13, Artemis I y los exploradores de Marte. En el espacio profundo: Voyager 1 y 2, Pioneer 10 y 11, Galileo, Cassini-Huygens, New Horizons, Juno y Parker.
- **Estrellas y exoplanetas:** estrellas vistas de cerca, sus clases y 6460 planetas de otras estrellas en su sistema, con buscador y filtros, en el menú «Exploración».
- **Nebulosas:** quince, en volumen, que se pueden atravesar, con colores de foto o parecidos a los naturales.
- **Galaxias:** doce, once de ellas en volumen, en las que se puede entrar y a las que se puede ver girar.
- **Eventos cósmicos:** supernovas, choques de estrellas de neutrones, ondas gravitacionales, púlsares y más, fase a fase.
- **Agujeros negros:** ocho, con la luz trazada rayo a rayo. Puedes orbitarlos, caer en ellos o ver una fusión.
- **Laboratorio:** trece «¿qué pasaría si…?» con gravedad calculada entre todos los cuerpos, y un creador de sistemas solares con semillas, archivos y enlaces.
- **Viajes espaciales:** de cualquier lugar a otro, con trece velocidades, tiempos relativistas y la ruta real entre planetas.
- **Gran escala:** cúmulos de estrellas, Gran Atractor, vacío de Boötes y láminas de cosmología (expansión, corrimiento al rojo, horizontes y materia oscura).
- **Regiones:** troyanos, disco disperso, puntos de Lagrange, magnetosferas, cinturones de Van Allen, heliosfera y nube de Oort, entre otras, en el menú «Regiones». El Planeta Nueve, solo como hipótesis.
- **Escalas:** visual (comprimida), real y comparativa.
- **Tiempo:** pausa, retroceso, de tiempo real a 10 años por segundo, fecha a elegir y momentos destacados.
- **Órbitas:** sentido del movimiento, perihelio y afelio, inclinación, recorrido anterior y trayectoria futura, en el menú «Órbitas».
- **Nombres:** tamaño, fondo y visibilidad por categorías o uno a uno, en el menú «Nombres».
- **Tierra de cerca:** buscador de países, ciudades y coordenadas, con imágenes de satélite de unos 10 m por píxel. Fronteras, retícula y satélites artificiales, opcionales, en «Capas».
- **Luna, Marte, Venus y Mercurio de cerca:** imágenes de sus sondas, aterrizajes, regiones y nombres oficiales, en «Lugares» y en el buscador. Fases de la Luna y cielo de Marte.
- **Gigantes y sus lunas:** Gran Mancha Roja, ciclones, hexágono de Saturno, auroras y paso a través de los anillos. Volcanes de Ío, géiseres de Encélado y Tritón, y mares de Titán.
- **Sucesos:** el paso de Apofis junto a la Tierra en 2029, el impacto de DART contra Dimorphos en 2022 y los pasos de los cometas y objetos interestelares, con su brillo.
- **Modos:** viaje espacial, recorrido guiado, rayos X, comparador, cámara libre, peso en otros mundos, velocidad de la luz y alineaciones.
- **Calendario del cielo:** eclipses, lluvias de meteoros, conjunciones y más, de 1600 a 2400, y si se ven desde tu ciudad.
- **Instalable y sin conexión:** se instala como aplicación y funciona sin red con lo que se ha guardado.
- **Mandos:** navegación, nave, superficie y menús, con botones configurables y vibración.
- **ORION:** un asistente que responde sobre lo que ves con respuestas escritas y los datos de la aplicación, sin enviar nada fuera. No es una IA.
- **Academia ORBITA:** nueve cursos con dibujos interactivos y preguntas, retos, misiones, logros y tu progreso, guardado solo en tu dispositivo.
- **Comparador del universo:** de una persona a una galaxia, a la misma escala y con diez medidas.
- **Tú en el universo:** tu peso, tu edad y tus saltos en otros mundos, y el cielo del día en que naciste.
- **Más allá de lo conocido:** 18 misterios, con lo que se sabe, lo que no y un dibujo que se maneja.
- **Historia del universo:** 21 etapas animadas, del Big Bang al futuro, con narración y línea temporal.
- **Vida de una estrella:** elige su masa y sigue su vida, de la nube al resto final, o mira el futuro del Sol.
- **Nave y paseo espacial:** pilota desde la cabina, deja el viaje al piloto automático o sal a flotar.
- **Pisar otros mundos:** paseo en primera persona por diez mundos, con su gravedad, su horizonte y su cielo, y descenso por las nubes de los cuatro gigantes.
- **Observatorio:** el cielo de cualquier lugar y hora, con binoculares, telescopio, fotos reales y otros espectros.
- **Enlaces:** cada mundo, misión, región y comparación tiene su dirección. «Compartir esta vista» añade la fecha y la cámara.
- **Fotos y vídeo:** modo foto con exposición, campo de visión y desenfoque, imágenes de hasta 4K y grabación. El vídeo depende del navegador.
- **Modo cinematográfico:** recorridos preparados y propios, posiciones guardadas y protector de pantalla.
- **Versión en texto:** todas las fichas sin 3D. Se abre con `?info` en la dirección o desde Configuración.
- **Ajustes:** seis calidades gráficas y una automática, panel de diagnóstico, sonido opcional, movimiento reducido, tamaño del texto e idioma.

## Controles

| Entrada | Acción |
|---|---|
| Arrastrar | Girar la cámara |
| Rueda o pellizco | Acercar y alejar |
| Botón derecho o dos dedos | Desplazarse |
| Clic / doble clic | Viajar a un cuerpo / enfocarlo de cerca |
| `Ctrl K` | Buscar astros, misiones, ciudades, herramientas, ajustes o coordenadas (`10,97 -74,78`) |
| `Ctrl Intro` en el buscador | Viajar al resultado |
| `Espacio` | Pausar el tiempo |
| `,` y `.` | Tiempo más lento o más rápido |
| `1`–`8` / `0` | Planetas / vista general |
| Flechas, `+`, `−`, `R` | Girar, acercar, alejar, restablecer |
| `O` / `N` | Órbitas / nombres |
| `F` | Cámara libre: `W A S D`, `Espacio`, `C`, `Mayús`, `Ctrl` |
| `P` / `H` | Modo foto / ocultar la interfaz |
| `F3` | Panel de diagnóstico |
| `?` / `Esc` | Ayuda / cerrar o salir |

En cámara libre, `Ctrl` + `W` es el atajo del navegador para cerrar la pestaña. No se puede bloquear, así que en ese caso se pide confirmación.

## Precisión

| Cuerpos | Modelo | Alcance |
|---|---|---|
| Planetas | Elementos keplerianos de Standish (JPL) | De 1800 a 2050, error de pocos minutos de arco (hasta unos 10′ en Saturno). Rango total: 3000 a. C.–3000 d. C., con menos precisión |
| Luna | Serie abreviada de Meeus | Menos de 0,2° en las fechas de prueba |
| Otras lunas | Elementos de JPL Horizons de 2026 | Menos de 5° en las fechas de prueba; orientativo lejos de 2026 |
| Asteroides | Datos de JPL Horizons | Orientativo lejos de las fechas de los datos |
| Sondas | Trayectorias de JPL Horizons, resumidas en puntos | De su lanzamiento al final de los datos; fuera de esas fechas no se muestran |
| Apolo 11 y 13 | Integración de la gravedad de la Tierra, la Luna y el Sol entre los datos de la NASA | Reconstrucción: hace falta corregir la velocidad entre 50 y 80 m/s para que encaje |
| Hubble, ISS, Sputnik 1 y Vostok 1 | Órbita y altura publicadas | El punto exacto de la vuelta es ilustrativo, salvo en Vostok 1, que es aproximado |
| Cometas y objetos interestelares | Datos de JPL Horizons, uno por paso | Menos de 0,02 UA en las fechas comprobadas. Halley, 1607–2209; Encke, 1951–2056; 67P, 1956–2054 |
| Troyanos y disco disperso | Catálogo de JPL (SBDB), diciembre de 2026 | Orientativo lejos de 2026: los troyanos se mueven a la par de Júpiter, sin su vaivén |

Las pruebas comparan los resultados con JPL Horizons. ORBITA es una herramienta educativa: no sirve para navegación ni para planificar observaciones precisas.

### Qué está simplificado

- En escala visual, los tamaños y las distancias están comprimidos.
- A velocidades altas, los giros y las lunas se muestran más lentos que el tiempo simulado. La interfaz lo avisa.
- El relieve de Mercurio, Venus, la Tierra, la Luna y Marte es real, con la altura aumentada entre 1,5 y 4 veces. En los demás mundos se deduce del brillo de los mapas.
- La nieve, la vegetación y el hielo marino de la Tierra son los típicos de cada mes. Los huracanes, los relámpagos y las nubes no muestran el tiempo real.
- Las imágenes del suelo de la Tierra son de 2016, siempre de día y a veces con nubes. No son en directo.
- Los satélites artificiales son una selección y solo se muestran a menos de 15 días de la fecha de sus datos.
- El grosor de las atmósferas, la densidad de los cinturones, las auroras y las nubes son aproximaciones.
- La trayectoria futura es una predicción sin los tirones de otros planetas. Las fechas aproximadas llevan «≈».
- Las zonas nunca fotografiadas (partes de Tritón y Plutón) se rellenan con el color medio de su entorno. En las lunas de Urano, su relieve es inventado y la ficha lo dice.
- Eris, Haumea, Makemake, Sedna y sus lunas nunca se han visto de cerca: su superficie es inventada. Cada ficha indica, en «Fuentes y certeza», qué es real y qué no.
- Se han calibrado los colores de Marte, Neptuno, Titán, Tritón, Plutón y otras lunas.
- El mapa de Ceres se usa como equirectangular, aunque su proyección original es Mercator.
- Los interiores son esquemas basados en modelos científicos.
- Las manchas y erupciones del Sol son generadas, no las reales de cada fecha. Su color naranja es artístico: el Sol es blanco.
- En el espacio no se oye nada: el sonido es una representación artística.

## Rendimiento

La calidad automática se elige según el equipo y después sube o baja según lo que mide. La resolución también se adapta, salvo en «Cinematográfica», que prima la imagen sobre la fluidez. `F3` muestra las medidas. Los asteroides usan instancias y las texturas se cargan por niveles, de 1k a 8k.

Las texturas están en WebP, no en KTX2. WebP reduce la descarga, pero no la memoria de la tarjeta gráfica. Si el equipo va justo, usa la calidad muy baja o baja.

## Estructura

```text
src/
  astronomy/  Cálculo de posiciones, sin dependencias gráficas, y sus pruebas
  data/       Fichas de los cuerpos y textos del recorrido
  engine/     Reloj, escalas, cámara, calidad y carga de texturas
  scene/      Escena 3D y shaders
  ui/         Interfaz y versión en texto
  audio/      Sonido sintetizado
  store/      Estado global
  i18n/       Textos de la interfaz
public/       Texturas, modelos, fotografías y catálogos de estrellas y galaxias
scripts/      Regeneración de los recursos
```

Los scripts solo hacen falta para volver a generar los recursos, y necesitan conexión:

```bash
node scripts/build-assets.mjs      # texturas, miniaturas y fotografías
node scripts/build-extras.mjs      # asteroides y decodificador Draco
node scripts/build-sky.mjs         # Vía Láctea y nebulosas (descarga unos 140 MB)
node scripts/build-cosmos.mjs      # estrellas, galaxias, cuásares y fondo de microondas
node scripts/build-relief.mjs      # relieve (descarga unos 3,2 GB)
node scripts/build-earth.mjs       # estaciones de la Tierra; necesita las texturas ya generadas
node scripts/build-geo.mjs         # países, ciudades y fronteras (descarga unos 220 MB)
node scripts/build-worlds.mjs      # nombres, recorridos de los rovers y lugares de otros mundos
node scripts/build-exoplanets.mjs  # planetas de otras estrellas (NASA Exoplanet Archive)
node scripts/build-moons.mjs       # mapas de lunas y de Neptuno; después de build-assets.mjs
node scripts/fetch-ephemeris.mjs   # datos orbitales de JPL Horizons
node scripts/fetch-missions.mjs    # trayectorias de las sondas del espacio profundo
node scripts/fetch-near.mjs        # Apolo, Artemis, Webb, róveres y órbitas bajas
```

## Créditos

Las fuentes, licencias y cambios realizados están en [CREDITS.md](CREDITS.md) ([en inglés](CREDITS.en.md)) y dentro de la aplicación, en Configuración. Al compilar se genera también `dist/licenses.md`, con las licencias de las bibliotecas incluidas.

ORBITA no está afiliada a la NASA, la ESA ni ninguna otra entidad citada.
