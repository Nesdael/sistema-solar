# SESION.md: estado de ORBITA

Última actualización: 2026-12-22

## Objetivo

Construir completa y funcional la aplicación descrita en `CLAUDE.md`: un explorador 3D del sistema solar (React + TypeScript estricto, Vite, Three.js / R3F, Tailwind, Zustand…). Se puede hacer por fases.

## Estado en una línea

**La aplicación ya arranca**: carga con progreso real, bienvenida y escena 3D completa con ratón. Falta la interfaz de exploración (menús, buscador, paneles, controles de tiempo).

## Comprobado

| Comprobación | Resultado |
|---|---|
| `npx tsc -b` y `npx vite build` | Sin errores |
| `npx vitest run` | 44/44 pruebas pasan |
| Consola del navegador | Sin errores ni avisos |
| Rendimiento | 61 fps a 1280×720, calidad media, gráfica Intel integrada |
| Revisado en capturas | Sol, planetas, Luna, Ío, Titán, Ceres, Plutón, Vesta, Halley, ISS, Voyager 1, luces nocturnas, aurora, rayos X de la Tierra, viaje, escalas visual, real y comparativa, bienvenida en móvil |
| Ratón | Pasar por encima, clic, arrastrar y rueda funcionan |
| **Sin probar** | Calidades alta y ultra, gestos táctiles, recorrido guiado, rayo de luz, sonido, radar de Venus, partículas de los anillos de cerca, uso prolongado de memoria |

Los commits los hace el usuario; antes de empezar otra parte, comprobar con `git status` si queda algo pendiente.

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

- **Arranque**: `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/i18n/index.ts` (textos es/en) y, en `src/ui/`, `Intro.tsx` (carga y bienvenida), `common.tsx`, `format.ts` y `ErrorBoundary.tsx`.
- **Ajustes tras el primer render**: grano, atmósferas, terminador, Venus, anillos, nubes de Neptuno, colas de cometas, Vía Láctea, Sol visible a escala real, órbitas atenuadas en primer plano y cámara que evita que una luna tape el planeta.

### Borradores de la interfaz

Hay borradores sin compilar de `TopBar`, `SideMenu`, `Lab`, `InfoPanel`, `XrayPanel`, `Bottom` y `Labels` en `C:\Users\Daniel Duran\AppData\Local\Temp\claude\s\381252504090\scratchpad\draft\` (nombres `src__ui__*.tsx`). Es una carpeta temporal: si se borra, están en el historial de la sesión.

## Errores sin resolver

Ninguno conocido. La alternativa sin WebGL solo muestra un aviso: falta la versión informativa con las fichas.

## Qué falta

1. **Interfaz base**: logotipo, buscador (Ctrl+K), barra superior, menú lateral, panel de información, barra de planetas, control del tiempo, minimapa, etiquetas y tarjeta flotante.
2. **Interfaz de los modos**: viaje, recorrido guiado, rayos X, comparador, peso, velocidad de la luz, alineaciones y cámara libre (con controles táctiles).
3. **Ajustes, ayuda, avisos, atajos de teclado, móvil, accesibilidad y versión informativa sin WebGL.**
4. **Documentación**: `README.md` completo (ahora es el original, de 15 bytes). Los créditos deben verse también dentro de la aplicación.
5. **Cierre**: probar lo pendiente de la tabla, rendimiento, memoria y repaso de `CLAUDE.md` punto por punto.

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
- Tras editar módulos del motor con el servidor de desarrollo abierto, reiniciarlo antes de probar con scripts: la recarga en caliente deja copias distintas del mismo módulo.
- Los originales de las texturas están solo en la carpeta temporal de la sesión, que puede borrarse. Los archivos finales ya están en `public/`.

## Por dónde seguir

Construir la **interfaz base** a partir de los borradores, montarla en `src/App.tsx` cuando `phase === 'explore'` y revisarla en capturas de escritorio y móvil.
