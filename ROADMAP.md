# Hoja de ruta de ORBITA 2

Requisitos completos: `CLAUDE2.md`. Los números entre paréntesis (§) son sus secciones.

**Estados:** ✅ hecho y comprobado · 🟡 existe, pero incompleto o por mejorar · ⬜ pendiente

La versión 1 está en la rama `v1`. La versión 2 se desarrolla en `main`.

| Versión | Contenido | Estado |
|---|---|---|
| 1.1 | Estabilización visual | ✅ |
| 1.2 | Realismo planetario | ✅ |
| 1.3 | Expansión del sistema solar | ✅ |
| 1.4 | Experiencia de usuario | ✅ |
| 1.5 | Motor del universo | ✅ |
| 2.0 | Exploración interestelar | ✅ |
| 2.1 | Fenómenos extremos | ✅ |
| 2.2 | Laboratorio | ✅ |
| 2.3 | Exploración inmersiva | ✅ |
| 2.4 | Educación | ✅ |
| 2.5 | Asistente ORION | ✅ Sin IA |
| 3.0 | Multijugador, VR, AR, mandos y PWA | 🟡 Parte 1 hecha |

## 1.1 Estabilización

### Parte 1. Auditoría ✅
- ✅ Revisión del código, 7 resoluciones, rendimiento, memoria y consola.
- ✅ Documentos de seguimiento.

### Parte 2. Sol (§3.1) ✅
- ✅ Resplandor y exposición que se adaptan al tamaño del Sol en pantalla. Los planetas interiores se ven (A1).
- ✅ Superficie nueva: gránulos, filamentos, manchas con penumbra y fáculas. Corona con chorros.
- ✅ Erupciones ocasionales y distorsión térmica. Se apagan con «Movimiento reducido»; la distorsión tampoco está en calidad baja.
- ✅ Destello corto, sin cruzar la pantalla (A6) y sin reflejos sobre el Sol centrado.

### Parte 3. Órbitas (§3.3) ✅
- ✅ Cintas de grosor constante con borde suavizado en todas las calidades (A4).
- ✅ Intensidad según importancia, distancia y tamaño en pantalla. La seleccionada o señalada se resalta.
- ✅ Flechas de dirección, inclinación sobre la eclíptica, perihelio y afelio con distancia y fecha.
- ✅ Recorrido anterior (línea continua) y trayectoria futura (discontinua), con tramo elegible.
- La inclinación se dibuja para los cuerpos que giran en torno al Sol y para la Luna, no para las demás lunas.

### Parte 4. Etiquetas (§3.4) ✅
- ✅ Los nombres no se pisan, no quedan bajo los paneles y no se salen de la pantalla (A5). Buscan sitio a los cuatro lados del cuerpo.
- ✅ Se oculta el nombre de lo que queda detrás de cualquier cuerpo, no solo del enfocado.
- ✅ Fondo discreto opcional, más contraste y tamaño según la distancia, con cuatro tamaños a elegir.
- ✅ Prioridad para el cuerpo seleccionado (en cian) y el señalado.
- ✅ Menú «Nombres»: ocultar por categorías o uno a uno.
- ✅ Aparecen y desaparecen con opacidad y escala; al cambiar de lado se deslizan.

### Parte 5. Fondo y vista general (§3.2 y §3.5) ✅
- ✅ Vía Láctea nueva con datos de Gaia: nubes de polvo oscuras, cúmulos y Nubes de Magallanes en su sitio.
- ✅ Nebulosas reales a partir del mapa de hidrógeno, en lugar de las inventadas.
- ✅ 41 411 estrellas de catálogo (antes 5044 y el resto inventadas), sin parallax. El parallax queda solo en el polvo cercano, más fino y en dos capas (A7).
- ✅ Encuadre que hace caber la órbita de Neptuno entre los paneles en cualquier pantalla, y se rehace al abrir un cajón o cambiar de tamaño (A2, A3).
- ✅ Giro inicial que separa los planetas y prefiere sus caras iluminadas.
- ✅ Punto de color para los planetas diminutos. Señalar uno en la barra inferior lo resalta en la escena.
- En la escala real, Mercurio, Venus, la Tierra y Marte quedan muy juntos al Sol: es la proporción verdadera.

### Parte 6. Rendimiento y cierre (§35, §37) ✅
- ✅ Panel de diagnóstico F3 con medidas reales. La memoria de GPU es una estimación: WebGL no permite medirla.
- ✅ Seis niveles, de muy baja a cinematográfica, más el automático.
- ✅ El automático baja y sube según la GPU medida. Donde el navegador no la mide (Firefox y Safari, por confirmar), solo baja.
- ✅ Con la pestaña oculta no se dibuja ni se sintetiza música.
- ✅ A8, A9 y A10 corregidos.
- ✅ Comparado con la versión 1: menos tiempo de GPU en todas las vistas medidas (`PERFORMANCE.md`).
- ⬜ De §35 quedan KTX2, Web Workers, octrees y cancelación de cargas: se verán en la 1.5, cuando haya catálogos grandes. El tamaño de letra (§37) está desde la 1.4.

## Problemas encontrados en la auditoría

| Id | Problema | Dónde | Se corrige en |
|---|---|---|---|
| A1 | El resplandor cubre las órbitas de Mercurio a Marte y sus planetas casi no se ven | Vista general, todas las resoluciones | ✅ Corregido (parte 2) |
| A2 | Urano y Neptuno quedan fuera de la pantalla | Vista general, las 7 resoluciones | ✅ Corregido (parte 5) |
| A3 | Saturno queda tras el menú (1366×768 y 1280×720) o fuera de pantalla (1024 px o menos) | Vista general | ✅ Corregido (parte 5) |
| A4 | Órbitas con escalones | Calidad media | ✅ Corregido (parte 3) |
| A5 | Nombres bajo los paneles o cortados por el borde (Neptuno, Titán, ISS, Júpiter) | Escritorio y móvil | ✅ Corregido (parte 4) |
| A6 | La franja del destello cruza toda la pantalla | Vista general | ✅ Corregido (parte 2) |
| A7 | Las motas de polvo cercanas parecen manchas borrosas (eran sobre todo estrellas brillantes mal dibujadas) | General | ✅ Corregido (parte 5) |
| A8 | Una tarea de ~2 s bloquea la página al arrancar | Carga | ✅ Corregido (parte 6) |
| A9 | La barra de planetas se corta en Urano (se puede desplazar) y la pestaña «Curiosidades» roza el borde | 1024×768 | ✅ Corregido (parte 6) |
| A10 | El reflejo solar del océano es un disco blanco enorme | Tierra de día | ✅ Corregido (parte 6); dispersión atmosférica en 1.2 |

No hubo errores de consola, peticiones fallidas ni desbordes horizontales en ninguna resolución.

## 1.2 Realismo planetario (§4)

Plan y orden aprobados por el usuario el 2026-12-23.

De la versión 1 ya existen: mapas de hasta 8K, atmósferas, nubes con sombra sobre el suelo, luces nocturnas, sombras de anillos y eclipses, auroras terrestres, bandas y tormentas, y los anillos de Júpiter, Urano y Neptuno.

### Parte 1. Relieve real ✅
- ✅ Elevación medida por sondas en Mercurio, Venus, la Luna y Marte.
- ✅ Sombras del terreno junto al límite entre el día y la noche, con cumbres iluminadas (de calidad media en adelante).
- ✅ Malla deformada según la altura. En el borde del disco se aprecia poco.
- ✅ Corregido: el mapa de superficie de Venus estaba girado 180° desde la versión 1.
- Los demás mundos siguen con relieve deducido del brillo, salvo la Tierra, que usa un mapa propio.

### Parte 2. Tierra: aspecto ✅
- ✅ Dispersión de Rayleigh y Mie con absorción del ozono.
- ✅ Relieve medido (ETOPO 2022) y estaciones con datos de la NASA y la NOAA.
- ✅ Huracanes, relámpagos y auroras en ambos polos, como representación.

### Parte 3. Tierra: geografía ✅
- ✅ Fronteras, ciudades, coordenadas, buscador de lugares y satélites artificiales opcionales.
- ✅ Zoom urbano con Sentinel-2 cloudless 2016 de EOX (CC BY 4.0). Las ediciones de 2018 en adelante no permiten uso comercial y se descartaron.
- Starlink queda fuera por ahora (opciones más abajo, en «Ideas por decidir»).

### Parte 4. Luna, Marte, Venus y Mercurio ✅
- ✅ Se puede bajar a los cuatro mundos con imágenes de sus sondas (NASA Solar System Treks).
- ✅ 45 aterrizajes e impactos y 51 regiones con ficha, más unos 6400 nombres oficiales (UAI). Todo se encuentra con el buscador.
- ✅ Luna: fase, próximas fases, luz cenicienta y vistas de la cara visible y la oculta.
- ✅ Marte: recorridos de Curiosity y Perseverance, y vista de pie con atardeceres azules. El terreno de esa vista es inventado.
- ✅ Venus: se quita la atmósfera entera; relámpagos opcionales, marcados como hipótesis.
- ✅ Mercurio: exosfera de sodio opcional, con el brillo realzado.

### Parte 5. Gigantes y sus lunas ✅
- ✅ Júpiter: turbulencia, Gran Mancha Roja que gira, ciclones polares, auroras y relámpagos.
- ✅ Saturno: hexágono y vórtices polares, auroras y «Cruzar los anillos».
- ✅ Urano: bandas, casquete polar y nubes tenues. Neptuno: color real, nubes con viento y dos manchas.
- ✅ Mapas nuevos de diez lunas (USGS, hasta 4096 px) e imágenes de cerca en Ío, Europa, Ganimedes, Calisto, Titán y Encélado.
- ✅ Volcanes de Ío, géiseres de Encélado y Tritón, y suelo y mares de Titán sin la bruma.
- ✅ 65 regiones y el aterrizaje de Huygens con ficha, más unos 1600 nombres oficiales, en los cuatro planetas y 17 lunas.
- Queda para la 1.3: relieve medido de estas lunas. Hoy sale del brillo del mapa.

### Parte 6. Cierre ✅
- ✅ Comparada con la 1.1 en la misma sesión: el mismo tiempo de GPU en siete vistas, en media y en alta (`PERFORMANCE.md`).
- ✅ Primer arranque: de 9–10 s a 4,6–5,8 s en este equipo.
- ✅ Tres vueltas por 21 destinos sin que crezca la memoria.
- ✅ Revisados ocho tamaños de pantalla y los seis niveles; corregidos cinco fallos, cuatro de ellos en móvil.
- ✅ En un móvil apaisado, la ficha tapaba media escena: desde la 1.4 se abre al lado.
- En los sobrevuelos cercanos, la calidad media pasa de 250 MB de GPU (pico de 287). Se revisará en la 1.5, con KTX2.
- Los planetas enanos de §4 (Eris, Haumea y Makemake) van en la 1.3.

### Ideas por decidir: Starlink
El usuario quiere pensarlo antes. Lo recomendado, si se hace:
- Un grupo aparte, apagado por defecto. Son unos 10 000 satélites: a la vista taparían los demás.
- Una copia propia de los datos en `public/`, para no pedir a CelesTrak un archivo tan grande en cada visita.
- Una muestra de 1 de cada 10, con el aviso de que es una muestra.
- Las órbitas caducan: habría que renovar la copia cada pocos días, a mano o con una tarea programada.

## 1.3 Expansión del sistema solar (§5, §22)
- ✅ Existen: Plutón, Ceres, Eris, Haumea, Makemake, Sedna, Vesta, Pallas, Psyche, Eros, Bennu, Itokawa, Ryugu, Apofis, Didymos, Dimorphos, Halley, Encke, 67P, Hale-Bopp, los dos cinturones, la ISS y las Voyager.
- ✅ Asteroides: Apofis, Pallas, Ryugu, Psyche, Didymos y Dimorphos. Cuando Hera publique las medidas del cráter y del giro de Dimorphos, sustituir la recreación.
- ✅ NEOWISE y objetos interestelares confirmados.
- ✅ Regiones: troyanos, disco disperso, nube de Oort, heliosfera, puntos de Lagrange, magnetosferas y Van Allen. Planeta Nueve, solo como hipótesis.
- ✅ Misiones de §22, con trayectoria, cronología y reproducción: 9 de espacio profundo y 12 cercanas.

### Reparto aprobado (2026-12-23)
1. ✅ **Base de datos y planetas enanos.** Fuente, fecha y certeza en cada ficha. Eris, Haumea, Makemake y Sedna, con sus lunas; las cuatro lunas menores de Plutón. Etiquetas y simulación preparadas para más cuerpos.
2. ✅ **Asteroides.** Apofis, Pallas, Ryugu, Psyche, Didymos y Dimorphos. Paso de Apofis el 13 de abril de 2029 e impacto de DART.
3. ✅ **Cometas y objetos interestelares.** NEOWISE, 1I, 2I y 3I/ATLAS, con órbitas hiperbólicas. Colas y brillo según la distancia al Sol.
4. ✅ **Regiones.** Troyanos, disco disperso, nube de Oort, heliosfera y heliopausa, medio interestelar, puntos de Lagrange, magnetosferas y Van Allen. Planeta Nueve, apagado y como hipótesis.
5. ✅ **Misiones, espacio profundo (9).** Sección de misiones, trayectoria, cronología y reproducción: Voyager 1 y 2, Pioneer 10 y 11, Galileo, Cassini-Huygens, New Horizons, Juno y Parker.
6. ✅ **Misiones, Tierra, Luna y Marte (12).** Sputnik 1, Vostok 1, Apolo 11 y 13, Hubble, ISS, Webb, Curiosity, Perseverance, Ingenuity y Artemis I y II.
7. ✅ **Cierre.** Rendimiento, calidades, pantallas y documentos.

Comprobado en JPL Horizons el 2026-12-23:
- Hay datos de todos los cuerpos nuevos salvo Hiʻiaka, Namaka y la luna de Makemake: sus órbitas saldrán de artículos científicos.
- Hay trayectoria de las nueve sondas de la parte 5, Hubble, Webb, Curiosity, Perseverance, Apolo 11 y Artemis I y II. Falta ver qué tramos cubre cada una.
- Apolo 11 y 13 se reconstruyeron con los datos de la NASA; Sputnik 1 y Vostok 1, con su órbita publicada. Todo ello, etiquetado así.
- No aparece ningún 4I. Comprobado otra vez en la parte 3.

## 1.4 Experiencia de usuario (§29, §31–33)
- ✅ Buscador con búsqueda aproximada, sinónimos, grupos, recientes, distancia y acciones.
- ✅ Menú por categorías, migas, historial, guía inicial y avisos. Las categorías de lo que aún no existe (galaxias, exoplanetas…) se añadirán con su versión.
- ✅ Rutas compartibles (`/explorar/saturno`) y su configuración en Vercel (`vercel.json`). Los escenarios del laboratorio, cuando existan (2.2).
- ✅ Modo foto y cinematográfico, recorridos propios, protector de pantalla, posiciones guardadas, capturas y grabación.
- ⬜ Recorridos que necesitan estrellas o galaxias (centro galáctico, Andrómeda, nacimiento de una estrella, universo observable): con la 2.0.
- ✅ Tamaño de letra configurable (§37).

## 1.5 Motor del universo (§6, §34)
- ✅ Origen flotante y doble precisión en todas las escalas; coordenadas jerárquicas en cuatro marcos.
- ✅ Dieciséis niveles, indicador de escala, carga al salir del sistema solar, Web Worker, generación por semilla y catálogos de estrellas y galaxias con distancias.
- ⬜ KTX2 y octrees: con las cantidades actuales no hacen falta. Se verán si la 2.0 los necesita.

## 2.0 Exploración interestelar (§7, §9–11, §14, §21)
- ✅ **Parte 1. Estrellas y exoplanetas** (§7 y §9): acercarse a una estrella hasta ver su disco, sistemas planetarios a escala real, clases de estrellas, estrellas destacadas con sus márgenes de error y buscador con el catálogo de NASA Exoplanet Archive.
- ✅ **Parte 2. Nebulosas** (§10): quince, en volumen, con modo cinematográfico y modo científico.
- ✅ **Parte 3. Galaxias** (§11): doce, con sus tipos, y entrada en la Vía Láctea hasta las estrellas.
- ✅ **Parte 4. Gran escala** (§14): cúmulos, vacíos y láminas sobre expansión, corrimiento al rojo y materia oscura.
- ✅ **Parte 5. Viajes** (§21): cualquier origen y destino, trece velocidades, y los recorridos guiados que faltaban.

## 2.1 Fenómenos extremos (§12, §13)
- ✅ **Parte 1. Agujeros negros** (§12): ocho, trazados rayo a rayo, con caída, sonda, fusión y explicación de cada fenómeno.
- ✅ **Parte 2. Eventos cósmicos I** (§13): supernova, hipernova, estallido de rayos gamma, choque de estrellas de neutrones y kilonova, ondas gravitacionales, púlsar y magnetar.
- ✅ **Parte 3. Eventos cósmicos II** (§13): cuásar, blázar, chorros relativistas, disrupción de marea, choque de galaxias, nacimiento de una estrella y de un sistema planetario, eyección de masa coronal y tormenta solar.

## 2.2 Laboratorio (§17, §18)
- ✅ **Parte 1. Motor de gravedad y escenarios con órbitas** (§17): pantalla propia, sin Sol, sin Luna, dos soles, sin Júpiter, Sol agujero negro, estrella que pasa, Luna más cerca y Sol con otra masa. Vectores, fuerzas, predicción, energía, edición de cuerpos y guardado.
- ✅ **Parte 2. Escenarios sobre mundos** (§17): anillos, Tierra sin rotación, más gravedad, otra inclinación y océanos en Marte.
- ✅ **Parte 3. Creador de sistemas** (§18): estrellas, planetas, lunas, cometas, zona habitable, estabilidad, semillas, JSON y enlaces.

## 2.3 Exploración inmersiva (§19, §20, §23, §24)
- 🟡 Cámara libre: existe.
- ✅ **Parte 1. Calendario astronómico** (§23): eclipses, tránsitos, conjunciones, oposiciones, fases, estaciones, lluvias de meteoros, cometas y asteroides, para ver desde el espacio o desde un lugar.
- ✅ **Parte 2. Observatorio virtual** (§24): cielo de un lugar con las 88 constelaciones, salidas y puestas, contaminación lumínica, telescopio y otros espectros.
- ✅ **Parte 3. Superficies** (§19): caminar por diez mundos, con su cielo, y bajar a las atmósferas de los gigantes.
- ✅ **Parte 4. Astronauta y nave** (§20).

## 2.4 Educación (§8, §15, §16, §25–27)
- 🟡 Peso, velocidad de la luz y comparador de planetas: existen.
- ✅ **Parte 1. Vida de una estrella** (§8): 17 etapas según la masa, línea temporal, diagrama de temperatura y brillo, y el futuro del Sol y sus planetas.
- ✅ **Parte 2. Historia del universo** (§15): 21 etapas animadas, del Big Bang al futuro, con narración, subtítulos y tres escalas de tiempo.
- ✅ **Parte 3. Más allá de lo conocido** (§16): 18 temas con su grado de certeza y un dibujo que se maneja.
- ✅ **Parte 4. Comparador y experiencias personales** (§25, §26): comparador del universo, edad, nacimiento, saltos y luz entre dos mundos.
- ✅ **Parte 5. Academia ORBITA** (§27): 9 cursos en tres niveles, 12 retos, 6 misiones, 18 logros, niveles, estadísticas e historial.

## 2.5 Asistente ORION (§28)
- ✅ Base local: respuestas escritas, datos de la aplicación, contexto, dos niveles, enlaces y narración.
- ✅ Adaptador para una IA (`VITE_ORION_URL`), apagado.
- ⬜ La IA en sí: necesita clave y servidor. **Consultar al usuario.**

## 3.0 Experiencias avanzadas (§38)
- ✅ Parte 1. Mandos y PWA.
- ⬜ VR y AR: hacen falta equipos para probarlas.
- ⬜ Multijugador: necesita un servidor. **Consultar al usuario.**

## Transversal
- 🟡 Pruebas (§39): 624 unitarias. Faltan interfaz, integración y extremo a extremo.
- ✅ Etiquetas de certeza (§36): «Fuentes y certeza» en cada ficha. Los lugares y efectos nuevos deben seguirlas.
- 🟡 Sonido (§30): existe; faltan ambientes por categoría nueva y sonificación de datos.
