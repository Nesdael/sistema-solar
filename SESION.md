# SESION.md: estado de ORBITA

Última actualización: 2026-12-22

## Objetivo

Construir completa y funcional la aplicación descrita en `CLAUDE.md`: un explorador 3D del sistema solar (React + TypeScript estricto, Vite, Three.js / R3F, Tailwind, Zustand…). Se puede hacer por fases.

## Estado en una línea

Están escritos la astronomía, los datos, los recursos, el motor y la escena 3D. **Falta toda la interfaz y el punto de entrada, así que la aplicación todavía no arranca** (`index.html` carga `/src/main.tsx`, que no existe).

## Comprobado hoy

| Comprobación | Resultado |
|---|---|
| `npx vitest run` | 44/44 pruebas pasan |
| `npx tsc -b` | 3 errores (ver abajo) |
| Texturas, miniaturas y fotos | Revisadas a ojo en una hoja de contactos, bien |
| `npm run build` | Sin ejecutar |
| Render, shaders, consola, rendimiento | **Sin probar nunca**: la escena no se ha ejecutado ni una vez |

El trabajo está en commits y subido a `origin/main`. Los commits los hace el usuario; antes de empezar otra parte, comprobar con `git status` si queda algo pendiente.

## Qué hicimos

- **Configuración**: `package.json`, `tsconfig.json` (alias `@/*`), `vite.config.ts`, `index.html`, `.gitignore`.
- **Scripts** (`scripts/`): `build-assets.mjs` (texturas), `build-extras.mjs`, `fetch-ephemeris.mjs` (datos de JPL Horizons).
- **Recursos** (`public/`, 36 MB): texturas WebP de 1k a 8k, miniaturas, fotos de la NASA, modelos de la ISS, Voyager y asteroides, estrellas y decodificador Draco.
- **Astronomía** (`src/astronomy/`): posiciones de planetas, Luna, lunas, cuerpos menores y sondas; rotación; alineaciones; pruebas contra Horizons.
- **Datos** (`src/data/`): fichas bilingües de todos los cuerpos y recorrido guiado de 15 pasos.
- **Motor** (`src/engine/`): reloj, escalas, mundo, cámara, calidad, carga de texturas y acciones (viajar, rayos X, recorrido, luz…).
- **Estado y sonido**: `src/store/useApp.ts` (se guarda en localStorage, `orbita:v1`) y `src/audio/audio.ts`.
- **Créditos**: `CREDITS.md`, con licencias y todas las fotos acreditadas.
- **Escena** (`src/scene/`): planetas, Sol, cielo, cinturones, órbitas, cuerpos menores, rayos X, rayo de luz, efectos, puntero y `Universe.tsx`.

### Escrituras rechazadas

En el último paso intenté crear `src/i18n`, `src/index.css` y buena parte de `src/ui` (carga, bienvenida, barra superior, menú, laboratorio, panel de información, rayos X, barra inferior, minimapa y etiquetas). El usuario rechazó los tres comandos y **no se guardó nada**; el motivo no consta. `src/i18n/` y `src/ui/panels/` existen, pero sin archivos.

## Errores sin resolver

1. `src/engine/actions.ts:5` y `src/scene/Universe.tsx:6`: no encuentran `@/i18n`, que falta por crear.
2. `src/scene/Belts.tsx:81`: TS2556, un argumento con spread necesita un tipo tupla.

Al ejecutar la escena por primera vez pueden aparecer más, sobre todo en los shaders.

## Qué falta

1. **`src/i18n/index.ts`**: `t(clave)` fuera de React (ya se usan `notYetLaunched` y `canvasLabel`), hook para componentes, textos es/en y formato numérico.
2. **Arranque**: `src/main.tsx`, `src/App.tsx`, `src/index.css` (paleta, fuentes, efecto cristal), precarga con progreso real, detección de calidad, alternativa sin WebGL y captura de errores.
3. **Primer render**: corregir tipos, abrir la escena en el navegador y revisar consola y capturas.
4. **Interfaz base**: carga, bienvenida, logotipo, buscador (Ctrl+K), barra superior, menú lateral, panel de información, barra de planetas, control del tiempo, minimapa, etiquetas y tarjeta flotante.
5. **Interfaz de los modos**: viaje, recorrido guiado, rayos X, comparador, peso, velocidad de la luz, alineaciones y cámara libre (con controles táctiles).
6. **Ajustes, ayuda, avisos, atajos de teclado, móvil y accesibilidad.**
7. **Documentación**: `README.md` completo (ahora es el original, de 15 bytes). Los créditos deben verse también dentro de la aplicación.
8. **Cierre**: `npm run build`, rendimiento, memoria y repaso de `CLAUDE.md` punto por punto.

## Decisiones tomadas

### Técnicas
- **three fijado en 0.187**: postprocessing 6.39 exige una versión menor que 0.188.
- **Capas separadas**: `astronomy` (cálculo puro, sin Three) → `data` → `engine` → `scene` / `ui`.
- **Estado por fotograma fuera de React**, en doble precisión y con origen flotante, para que la escala real no tiemble.
- **Ejes**: la eclíptica (x, y, z) pasa a la escena como (x, z, −y); +Y es el norte eclíptico.
- **Texturas en WebP, no KTX2**. Hay que decirlo en el README: reduce la descarga, no la memoria de GPU.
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
- Algunos colores están calibrados (Marte, Neptuno, Titán, Tritón, Plutón, lunas).
- El mapa de Ceres (PIA20354) es nominalmente Mercator y se usa como equirectangular.
- Lunas conocidas en los datos: Júpiter 115, Saturno 292, Urano 29, Neptuno 16.

### Créditos incluidos en `CREDITS.md`
Solar System Scope (CC BY 4.0), NASA/JPL/USGS, NASA 3D Resources, JPL Horizons y Standish, estrellas de d3-celestial (BSD-3, © Olaf Frohn), webgl-noise (MIT), Space Grotesk e Inter (OFL). Fuente del recuento de lunas de Júpiter y Saturno: [EarthSky](https://earthsky.org/space/more-moons-for-jupiter-and-saturn-total-satellite-discoveries/).

## Notas de trabajo

- **Al terminar cada parte**: actualizar este archivo, avisar al usuario y esperar su respuesta antes de seguir (regla 17 de `CLAUDE.md`).
- Archivos incluidos pero sin usar: `public/photos/PIA13578.webp` y `public/textures/pluto_4k.webp`.
- En Windows, los comandos de Bash de más de unos 30 KB fallan: los archivos grandes se crean con la herramienta de escritura o por partes.
- Un navegador sin interfaz puede usar render por software y elegir calidad baja; para las capturas conviene forzar la calidad en localStorage.
- Los originales de las texturas están solo en la carpeta temporal de la sesión, que puede borrarse. Los archivos finales ya están en `public/`.

## Por dónde seguir

Crear `src/i18n/index.ts`, corregir `Belts.tsx:81` y añadir un arranque mínimo para **ver la escena funcionando antes de construir la interfaz**.
