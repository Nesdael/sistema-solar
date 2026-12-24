# Rendimiento

Solo se anotan mediciones hechas de verdad, con su equipo y su método.

## Línea base antes de la versión 1.1 (2026-12-22)

**Equipo:** portátil del proyecto, GPU Intel integrada. Chromium sin ventana, 1366×768, servidor local.

### Carga (versión compilada, calidad media, caché vacía)

| Medida | Valor |
|---|---|
| Primer contenido visible | 0,08 s |
| Botón «Comenzar exploración» | 0,3 s |
| Descarga medida al aparecer el botón | ~3,6 MB sin comprimir (JS 1,95 MB, texturas 1,36 MB) |
| Tarea más larga del hilo principal | **1,97 s**, justo tras la carga |

Los tiempos son en local, sin red: en internet serán mayores. La tarea larga coincide con la creación de la escena; la causa exacta está por medir.

### Fluidez (versión compilada, calidad media)

| Vista | fps | Percentil 95 | Llamadas de dibujo | Triángulos | Texturas de GPU |
|---|---|---|---|---|---|
| General | 60 | 18,0 ms | 110 | 231 000 | 158 MB |
| Tierra | 60 | 18,8 ms | 123 | 415 000 | 160 MB |
| Júpiter | 60 | 18,8 ms | 84 | 234 000 | 168 MB |
| Saturno | 60 | 18,2 ms | 89 | 246 000 | 187 MB |

Los fps están limitados a 60 por el navegador. Montón de JavaScript: 14 MB. Las llamadas de dibujo incluyen los pases de efectos. La memoria de texturas es una estimación según tamaño y formato.

### Coste real por fotograma (servidor de desarrollo, densidad de píxeles 1)

| Vista | Media | Alta | CPU |
|---|---|---|---|
| General | 7,1 ms | 9,5 ms | 0,5–1,0 ms |
| Tierra | 4,9 ms | 10,4 ms | 0,5–0,6 ms |
| Júpiter | 4,1 ms | 8,9 ms | 0,4–0,6 ms |
| Saturno | 4,3 ms | 9,0 ms | 0,3–0,5 ms |

Para 60 fps el límite es 16,7 ms. En la Tierra, los efectos de pantalla son casi todo el coste (~4,3 de 4,9 ms). La medida varía: repetida, la Tierra dio 6,5 ms.

### Sol antes y después de la parte 2 de la 1.1

Mismo equipo y método, dos rondas alternadas. Milisegundos por fotograma.

| Vista | Media, antes | Media, ahora | Alta, antes | Alta, ahora |
|---|---|---|---|---|
| General | 7,6–8,6 | 5,7–7,8 | 11,8–12,2 | 11,1 |
| Sol enfocado | 6,1–7,2 | 5,4–6,3 | 11,5–11,9 | 10,8–11,8 |
| Sol muy cerca | 6,7–6,9 | 6,7–11,5 | 11,0–11,6 | 11,5–13,0 |

Sin diferencia clara salvo muy cerca del Sol, donde una de las dos rondas subió.

### Órbitas nuevas de la parte 3 de la 1.1

Calidad alta, vista general, cinco rondas alternadas en la misma sesión. Milisegundos por fotograma.

| Estado | Mediana | Rango |
|---|---|---|
| Sin órbitas | 10,2 | 8,8–11,4 |
| Órbitas con flechas (por defecto) | 9,7 | 9,3–10,9 |
| Todas las opciones activadas | 9,6 | 9,2–10,5 |

El coste queda por debajo de la variación de la medida. No se comparó con las líneas anteriores.

### Etiquetas de la parte 4 de la 1.1

Tiempo de JavaScript por fotograma, calidad media, 1280×720, vista general, 4 rondas alternadas: los nombres añaden entre 0 y 0,5 ms. No se comparó con las etiquetas anteriores.

### Cielo nuevo de la parte 5 de la 1.1

Vista general, calidad media, densidad de píxeles 1,25, cinco rondas alternadas en la misma sesión. Solo cambia el sombreador del cielo. Milisegundos por fotograma.

| Cielo | Mediana | Rango |
|---|---|---|
| Anterior, con nebulosas calculadas | 9,2 | 8,5–10,0 |
| Nuevo, con mapa ya preparado | 7,2 | 6,2–7,7 |

- **Descarga inicial:** unos 0,25 MB más sin comprimir (textura de 2K de 28 a 165 kB; estrellas de 136 a 248 kB), un 7 %.
- **Descarga posterior:** 1,9 MB en calidad media y alta (4K) y 8,7 MB en ultra (8K), a los 2,5 s de entrar. Antes, menos de 0,3 MB.
- **Memoria de GPU en media:** el cielo pasa de 2K a 4K, unos 33 MB más (calculado, no medido).

### Cierre de la 1.1 frente a la versión 1

Mismo equipo, versiones compiladas, 1366×768, densidad 1. Se alternaron la versión 1 y la actual tres veces en la misma sesión, con el temporizador de GPU del navegador en ambas. Mediana de GPU, en milisegundos:

| Vista | Media, v1 | Media, 1.1 | Alta, v1 | Alta, 1.1 |
|---|---|---|---|---|
| General | 8,7 | 4,7 | 17,4 | 13,1 |
| Tierra | 9,9 | 6,9 | 19,2 | 15,0 |
| Saturno | 8,9 | 4,5 | 17,4 | 12,5 |

JavaScript por fotograma: de 2,4 a 4,3 ms en las dos; en la Tierra, entre 0,2 y 0,8 ms más ahora. Estas cifras no se comparan con las de «Coste real por fotograma», medidas con otro método.

**Arranque en frío** (perfil de navegador nuevo, sin red):

| Medida | Antes | Ahora |
|---|---|---|
| Tarea más larga | 2,17 s | 0,17–0,23 s |
| Botón «Comenzar exploración» | 0,3 s, pero la página quedaba bloqueada hasta los 3,0 s | 2,7–2,8 s, sin bloqueo |
| Botón en la segunda visita | — | 1,2–1,3 s |

**Niveles**, con el panel F3 en la vista general, densidad 1:

| Nivel | GPU | fps | Triángulos | Memoria de GPU (estimada) |
|---|---|---|---|---|
| Muy baja | 0,8 ms | 60 | 71 000 | 133 MB |
| Baja | 1,3 ms | 60 | 114 000 | 126 MB |
| Media | 3,8 ms | 60 | 245 000 | 164 MB |
| Alta | 11,9 ms | 60 | 952 000 | 229 MB |
| Ultra | 12,9 ms | 48 | 1 676 000 | 406 MB |
| Cinematográfica | 24,0 ms | 38 | 2 576 000 | 579 MB |

«Muy baja» y «Baja» comparten mapas; la diferencia de memoria depende de lo que ya estuviera cargado. «Cinematográfica» supera el presupuesto de 500 MB a propósito.

### Relieve medido de la parte 1 de la 1.2

Servidor de desarrollo, 1366×768, densidad 1, planeta enfocado con el terminador a la vista. Tres rondas alternadas con la versión anterior. GPU en milisegundos: mediana (rango).

| Vista | Media, antes | Media, ahora | Alta, antes | Alta, ahora |
|---|---|---|---|---|
| Luna | 6,0 (5,8–6,3) | 5,8 (4,4–6,2) | 9,7 (8,9–9,9) | 9,8 (9,3–10,8) |
| Marte | 7,5 (7,0–7,6) | 7,9 (5,8–8,5) | 10,6 (9,9–10,6) | 11,8 (11,8–12,7) |

Memoria de texturas estimada: entre 7 y 13 MB más en media y entre 14 y 30 MB más en alta. Los mapas nuevos ocupan 9,8 MB en el servidor y solo se descargan al acercarse a cada mundo.

### Memoria con uso prolongado (medida al cerrar la versión 1)

En ultra, 446 MB de texturas de pico y 306 MB en reposo. No creció tras visitar dos veces todos los planetas. Prueba de minutos, no de horas.

### Tamaño

| Parte | Tamaño | Comprimido |
|---|---|---|
| three | 743 kB | 187 kB |
| index | 427 kB | 148 kB |
| Universe | 373 kB | 149 kB |
| react | 221 kB | 69 kB |
| motion | 221 kB | 79 kB |

Recursos publicados: texturas 40 MB (20 MB son de 8K), fotografías 3,5 MB y modelos 3 MB. Se cargan bajo demanda.

### Tierra nueva de la parte 2 de la 1.2

Servidor de desarrollo, 1366×768, versiones alternadas en la misma sesión. Mediana de GPU en milisegundos (media: 3 rondas; alta: 3 rondas de la anterior y 2 de la nueva).

| Vista | Media, antes | Media, ahora | Alta, antes | Alta, ahora |
|---|---|---|---|---|
| De día | 7,0 | 6,8 | 11,8 | 12,7 |
| Aurora de cerca | 7,7 | 8,9 | 13,6 | 17,0 |
| De noche | 8,2 | 8,0 | 16,0 | 16,7 |

- En alta, mirando de cerca la aurora se superan los 16,7 ms: la resolución dinámica lo compensa.
- **Memoria de texturas:** unos 40 MB más de día y 60 MB más de noche en media (208 MB, dentro del presupuesto).
- **Tiempo rápido** (1 mes/s y 1 año/s, alta): 14–15 ms y 60 fps.
- **Recursos publicados:** las texturas ocupan ahora 50 MB. Cada visita solo descarga los meses que ve.

### Geografía de la parte 3 de la 1.2

Servidor de desarrollo, con fronteras, retícula y 877 satélites activos. Fluidez en 4 s (60 fps es el máximo de la pantalla):

| Tamaño | Calidad | Suelo: mediana / p95 | Órbita: mediana / p95 |
|---|---|---|---|
| 360×740 y 844×390 | Baja | 60 fps / 17 ms | 60 fps / 17 ms |
| 768×1024 y 1024×768 | Alta | 60 fps / 17 ms | 60 fps / 17 ms |
| 1920×1080 y 2560×1080 | Alta | 60 fps / 33 ms | 60 fps / 33 ms |

- En las dos pantallas grandes se pierde algún fotograma suelto. No se ha comparado con la parte 2 en esos tamaños.
- La carga inicial no cambia: lugares (627 KB comprimidos), fronteras (478 KB) y el cálculo de satélites (11 KB) se descargan al usarlos.

## Versión 1.2, parte 4: Luna, Marte, Venus y Mercurio

GPU por fotograma en este equipo, calidad alta, 1920×1080, con la resolución dinámica activa (85–90 %):

| Vista | GPU |
|---|---|
| Luna entera / Marte entero | 18,1 / 15,6 ms |
| Suelo de la Luna (Tycho) / de Marte (Curiosity) | 12,3 / 15,0 ms |
| Cielo de Marte al atardecer | 16,5 ms |
| Mercurio con exosfera / sin ella | 14,2 / 14,9 ms |

- Son medidas sueltas: la diferencia de Mercurio es ruido. No se han comparado con la parte 3.
- Al usarlos se descargan los nombres (206 KB) y los recorridos (7,6 KB), tamaños sin comprimir.

## Versión 1.2, parte 5: gigantes y sus lunas

| Vista | 1366×768, alta | 1920×1080, alta |
|---|---|---|
| Júpiter | 60 fps / 17 ms | 56 fps / 18 ms |
| Gran Mancha Roja de cerca | sin medir | 56 fps / 35 ms |
| Ío, erupciones | sin medir | 56 fps / 18 ms |
| Encélado, géiseres | 60 fps / 17 ms | sin medir |
| Saturno / cruce de los anillos | sin medir / 60 fps, 17 ms | 56 fps / 18 ms, los dos |

- Mediana de fps y percentil 95 del fotograma en un navegador sin ventana. No se ha medido el tiempo de GPU ni se ha comparado con la parte 4.
- En 390×844, calidad baja, los géiseres de Encélado van a 60 fps.
- Los mapas de lunas ocupan 16 MB en total, pero cada uno se descarga solo al acercarse. Los nombres de los mundos pasan de 206 a 258 KB sin comprimir.

## Cierre de la 1.2 frente a la 1.1

Versiones compiladas, 1366×768, dos rondas alternadas en la misma sesión, resolución al 100 % salvo una ronda de la 1.2 en media, que bajó al 90 % (por el fallo corregido en esta parte). GPU en milisegundos, medida con F3:

| Vista | Media, 1.1 | Media, 1.2 | Alta, 1.1 | Alta, 1.2 |
|---|---|---|---|---|
| General | sin medir | sin medir | 11,7–12,0 | 11,5–11,9 |
| Luna | 6,5–7,2 | 6,8–7,2 | 12,8–13,3 | 12,8–13,1 |
| Tierra | 6,2–7,9 | 7,2–8,1 | 13,2–13,6 | 13,0–13,6 |
| Marte | 5,4–7,9 | 7,0–7,9 | 13,2 | 12,9–13,5 |
| Júpiter | 6,3–6,5 | 6,2–6,9 | 12,8–13,1 | 12,3–13,0 |
| Saturno | 5,9–6,6 | 5,6–6,2 | 12,8–13,0 | 11,7–12,9 |
| Neptuno | 6,8–7,4 | 6,7–7,6 | 13,3–13,9 | 12,5–12,8 |

- Sin diferencia clara. La fluidez fue de 56 fps en ambas, el tope de la pantalla en esa sesión.
- Memoria de GPU estimada: entre 0 y 30 MB más en media, y hasta 78 MB más en alta (Júpiter).

**Primer arranque, sin sombreadores guardados** (calidad media, 1.1 → 1.2 antes de esta parte → 1.2 final):

| Medida | 1.1 | Antes | Final |
|---|---|---|---|
| Botón «Comenzar exploración» | 3,0–4,3 s | 8,9–10,0 s | 4,6–5,8 s |
| Descarga inicial | 6,31 MB | 6,88 MB | 6,88 MB (+9 %) |

- El cielo de Marte tardaba 6,1 s en compilar y las auroras de Júpiter y Saturno, unos 2 s cada una. Ahora se compilan tras el arranque.
- La fluidez de la bienvenida mientras tanto es parecida en las dos versiones (de unos 17 a 36 fps, con el equipo cargado).
- Tarea más larga: 0,25–0,63 s. Con el equipo cargado se supera el objetivo de 0,5 s; en la 1.1 pasó lo mismo.

**Muchos viajes** (media, tres vueltas por 21 destinos, con aterrizajes): JavaScript 43 MB al final de cada vuelta; texturas y geometrías, iguales desde la primera. GPU estimada: 187–195 MB en reposo y 287 MB de pico.

**Niveles:** los seis funcionan sin errores. Las cifras de ultra y cinematográfica se tomaron después, con la parte 1 de la 1.3.

## Versión 1.3, parte 1 (2026-12-23)

GPU integrada Intel, 1366×768, enchufado y sin otros programas usando la GPU. Tiempo de GPU por fotograma y fps (la pantalla limita a unos 57):

| Escena | Alta | Ultra | Cinematográfica |
|---|---|---|---|
| General | 10,8 ms · 57 | 12,1 ms · 56 | 22,5 ms · 41 |
| Tierra | 13,7 ms · 57 | 18,9 ms · 48 | 35,0 ms · 27 |
| Saturno | 10,5 ms · 56 | 12,2 ms · 56 | 23,2 ms · 40 |
| Haumea | 10,2 ms · 56 | 12,0 ms · 56 | 22,9 ms · 40 |

La simulación pasa de 0,040 a 0,048 ms por fotograma con doce cuerpos más. Memoria de GPU estimada: 291 MB de pico en alta, 469 en ultra y 646 en cinematográfica.

## Asteroides (1.3, parte 2)

Tiempo de GPU por fotograma y fps, a 1366×768, en una sola pasada:

| Vista | Media | Alta |
|---|---|---|
| General | 5,1 ms · 59 | 9,5 ms · 57 |
| Marte | 6,4 ms · 56 | 10,5 ms · 56 |
| Psyche | 8,8 ms · 56 | 10,9 ms · 56 |
| Dimorphos | 9,6 ms · 56 | 13,5 ms · 57 |
| Ryugu | 10,4 ms · 56 | 12,1 ms · 56 |

## Regiones (1.3, parte 4)

Tiempo de GPU en 1366×768, unos 56 fps en todas las vistas (el límite de la pantalla en esta sesión).

| Vista | Baja | Alta |
|---|---|---|
| Vista general | 1,5 ms | 11,8 ms |
| Troyanos | 1,5 ms | 12,9 ms |
| Heliosfera | 2,2 ms | 13,2 ms |
| Medio interestelar | 2,0 ms | 13,0 ms |
| Nube de Oort | 1,2 ms | 12,8 ms |
| Puntos de Lagrange | 5,6 ms | 14,3 ms |
| Magnetosfera de la Tierra | 6,3 ms | 15,2 ms |
| Cinturones de Van Allen | 3,1 ms | 13,9 ms |

- La vista general y la Tierra cuestan lo mismo que en la parte 3, medidas en la misma sesión: 11,8 y 11,7 ms, y 14,2 y 13,6 ms, en alta.
- El catálogo pesa 94 KB y se descarga al entrar. Los sombreadores de las regiones se compilan después de arrancar.

## Cometas (1.3, parte 3)

Tiempo de GPU por fotograma, a 1366×768, en una sola pasada. Todas las vistas, a 60 fps:

| Vista | Baja | Alta |
|---|---|---|
| General | 1,1 ms | 9,0 ms |
| Halley sin cola (2026) | 1,1 ms | 9,4 ms |
| Halley con colas (1986) | 4,0 ms | 11,4 ms |
| Hale-Bopp con colas (1997) | 2,1 ms | 11,3 ms |

La cola de polvo tiene 5200 granos en alta o más, 3380 en media y 1820 en baja.

## Versión 1.3, parte 5: misiones

Tiempo de GPU por fotograma, a 1366×768, en una sola pasada. En baja, todas a 60 fps; en alta, entre 57 y 60:

| Vista | Baja | Alta |
|---|---|---|
| General | 1,4 ms | 10,9–12,7 ms |
| Voyager 1 | 0,9 ms | 10,4 ms |
| Cassini | 3,4 ms | 15,0 ms |
| Tierra | 2,7 ms | 15,3 ms |

Las cifras de Cassini y la Tierra en alta son de una segunda tanda, en la que la vista general también costó más (12,7 ms).

Calcular las trayectorias no bloquea: la tarea más larga al abrir el menú o reproducir Cassini fue de unos 50 ms. Las piezas sin textura de cada modelo se unen en una sola malla (Cassini trae 306). Los siete modelos suman 2,1 MB y se descargan al acercarse.

## Versión 1.3, parte 6: misiones cercanas

Tiempo de GPU por fotograma, a 1366×768, en una sola pasada. **No es comparable con las tablas anteriores:** durante la medición el navegador no pasó de 30 fps en ninguna vista, ni en la general con 1 ms de GPU, y la resolución dinámica había bajado al 50 %.

| Vista | Baja | Alta |
|---|---|---|
| General | 0,8–1 ms | 9,3–9,8 ms |
| Tierra | 2,4 ms | 13 ms |
| Marte | 1,2 ms | 8,8 ms |
| Curiosity | 1,7 ms | 9,8 ms |
| ISS | 11,1 ms | 16,6 ms |

Al principio, los tres exploradores de Marte se dibujaban siempre y Marte costaba 8,6 y 17 ms. Ahora solo se dibujan de cerca y por encima del horizonte. La medida se repitió sin ese límite en la parte 7.

Los modelos nuevos suman 2,5 MB y se descargan al acercarse.

## Versión 1.3, parte 7: cierre

Tiempo de GPU por fotograma, a 1366×768, con el navegador a 60 fps y la resolución al 100 %. Sustituye a la tabla de la parte 6.

| Vista | Baja | Media | Alta | Ultra |
|---|---|---|---|---|
| General | 1,3 ms | 5,3 ms | 11,1 ms | 11,3 ms |
| Marte | 2,5 ms | 6,3 ms | 12,4 ms | 15 ms |
| Perseverance | 5,2 ms | 7,8 ms | 14 ms | 19,2 ms (47 fps) |
| Curiosity | 4,2 ms | 7,1 ms | 11,9 ms | 18,6 ms (43 fps) |
| Apolo 11 | 4,7 ms | 6,6 ms | 14,7 ms | 16,2 ms (55 fps) |
| Hubble | 4,7 ms | 6,6 ms | 13 ms | 16,9 ms (53 fps) |
| James Webb | 2,6 ms | 6,9 ms | 11,3 ms | 13 ms |
| Heliosfera | 2,1 ms | 5,8 ms | 9,8 ms | 12,8 ms |

Hasta «Alta», todas a 60 fps. En «Ultra», las vistas con una nave de cerca bajan a 43–55 fps en este equipo.

- **Corregido:** Marte costaba 18–21 ms en alta. El modelo de Perseverance trae un cristal con transmisión y Three dibujaba la escena dos veces por él.
- **La ISS no necesita recortes:** 2,3 ms en baja y 9,9 ms en alta. Los 11,1 ms de la parte 6 se debían al límite de 30 fps.
- **Memoria:** tras dos vueltas por los mismos mundos y misiones, 283 MB de GPU y 102 MB de JavaScript en las dos. No crece.

## Versión 1.5: más allá del sistema solar (2026-12-24)

Tiempo de GPU por fotograma, en ms, a 1366 × 768. **Orientativo:** el portátil iba con batería y otro programa usaba la GPU, así que solo sirve para comparar vistas de la misma tanda.

| Vista | Baja | Media | Alta |
|---|---|---|---|
| Vista general | 1,2 | 12,2 | 17,6 |
| Vía Láctea | 8,0 | 3,0 | 15,0 |
| Red cósmica | 1,0 | 10,4 | 20,9 |
| Universo observable | 0,3 | 7,5 | 16,1 |

- La red cósmica dibujaba 1,6 millones de puntos en alta; ahora son unos 750 000.
- **Descarga:** al arrancar, 0,24 MB más de estrellas. Las galaxias (0,6 MB) y el fondo de microondas (0,05 MB) se piden al salir del sistema solar.
- La forma de la galaxia y la red se calculan en un Web Worker, sin parar la imagen.
- Falta repetir la medida con el equipo enchufado y en reposo.

## Presupuestos para la versión 2

Son objetivos, no resultados:

- Media: menos de 12 ms por fotograma en este equipo.
- Texturas de GPU: menos de 250 MB en media y de 500 MB en ultra.
- Carga inicial: sin aumentar más de un 10 %. Lo nuevo se descarga al usarlo.
- Ninguna tarea de más de 0,5 s al arrancar.

## Cómo medir

- **Fluidez:** 4 s de `requestAnimationFrame`, tras 8 s de estabilización en cada vista.
- **Coste por fotograma:** bucle parado, 12 fotogramas seguidos y lectura de un píxel para esperar a la GPU. Mediana de 5 tandas.
- **Precaución:** tras un rato de uso intenso, este equipo baja a ~20 fps en cualquier escena. Hay que dejarlo reposar antes de medir.

## Sin medir

Móvil real, otras GPU, Firefox, Safari y sesiones de horas.
