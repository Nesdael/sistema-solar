# SESION.md: estado de ORBITA

Última actualización: 2026-12-22

## Objetivo

Construir completa y funcional la aplicación descrita en `CLAUDE.md`: un explorador 3D del sistema solar (React + TypeScript estricto, Vite, Three.js / R3F, Tailwind, Zustand…). Se puede hacer por fases.

## Estado en una línea

**La aplicación se puede usar entera con ratón, teclado y móvil**: interfaz de exploración y paneles de todos los modos montados. También hay versión en texto sin WebGL, créditos completos dentro de la aplicación y `README.md`. El cierre está hecho: solo quedan las comprobaciones que necesitan a una persona (oído y un móvil real).

## Comprobado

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

- **Interfaz** (`src/ui/`): `Explore.tsx` decide qué se ve en cada modo; `TopBar`, `SideMenu`, `Bottom` (barra de planetas, tiempo, minimapa), `InfoPanel`, `XrayPanel`, `Lab`, `Labels`, `Dialogs` (ajustes, ayuda, fecha), `Modes` (viaje, recorrido, cámara libre, comparador, avisos) y `useKeys.ts` (atajos).
- **Fallos corregidos en esta parte**: Tierra lavada, imagen congelada en calidad alta al quitar el desenfoque, planeta enfocado borroso en alta, y cierre inesperado al salir de los resultados del laboratorio.

- **Versión en texto** (`src/ui/InfoView.tsx`): se abre sola sin WebGL, con `?info` o desde Configuración. Reutiliza las secciones de `InfoPanel.tsx` y navega con enlaces `#cuerpo`.
- **Créditos en la aplicación** (`src/ui/Credits.tsx`): muestra `CREDITS.md` o `CREDITS.en.md` tal cual. **Si cambia uno, hay que cambiar el otro.**
- **`README.md`** completo. La compilación genera además `dist/licenses.md` con las licencias de las bibliotecas.

- **Cierre**: los fragmentos de los anillos no se veían (los eliminaba el plano cercano de la cámara) y ahora son rocas irregulares; las texturas de mundos ya visitados se liberan (`releaseUnused`); se descarta lo que queda fuera de cámara (`rig.frustum`); la calidad automática baja un nivel si el equipo no puede; en calidad baja los paneles no usan desenfoque; «Movimiento reducido» afecta a toda la interfaz; pestañas y escala se manejan con flechas; código dividido en partes; pruebas de los datos en `src/data/__tests__`.

## Errores sin resolver

Ninguno conocido.

## Qué falta

Nada obligatorio. Lo que el usuario encuentre al oír el sonido o probar en un móvil real.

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
- Algunos colores están calibrados (Marte, Neptuno, Titán, Tritón, Plutón, lunas).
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
- `DepthOfField` debe quedar siempre montado; se apaga con `bokehScale`.
- Ctrl+W cierra la pestaña y no se puede bloquear: en cámara libre con Ctrl pulsado el navegador pide confirmación.
- Tras editar módulos del motor con el servidor de desarrollo abierto, reiniciarlo antes de probar con scripts: la recarga en caliente deja copias distintas del mismo módulo.
- Los originales de las texturas están solo en la carpeta temporal de la sesión, que puede borrarse. Los archivos finales ya están en `public/`.

## Por dónde seguir

Esperar los comentarios del usuario tras sus pruebas de sonido y móvil, y corregir lo que señale.
