Quiero que desarrolles una aplicación web interactiva en 3D para explorar el sistema solar, con una calidad visual impresionante, una experiencia inmersiva y una interfaz moderna, intuitiva, elegante y futurista.

El objetivo es que el usuario sienta que está viajando por el espacio, explorando cada planeta y descubriendo información sobre el universo de una manera entretenida, educativa y visualmente espectacular.

Quiero que tenga una calidad digna de un producto profesional, inspirado en NASA Eyes, SpaceEngine, Apple Vision Pro y las interfaces holográficas de películas de ciencia ficción como Interstellar.

# 1. TECNOLOGÍAS

Utiliza las siguientes tecnologías:

- React con TypeScript.
- Vite.
- Three.js.
- React Three Fiber.
- React Three Drei.
- Tailwind CSS.
- Framer Motion.
- GSAP para las transiciones cinematográficas.
- Zustand para el manejo de estados.
- React Three Postprocessing para efectos visuales.
- Lucide React para los iconos.

Organiza el proyecto con una arquitectura modular, escalable, mantenible y reutilizable.

# 2. EXPERIENCIA VISUAL

Quiero un universo tridimensional completamente interactivo.

El escenario debe incluir:

- Fondo espacial profundo con miles de estrellas.
- Estrellas con diferentes tamaños, intensidades y colores.
- Nebulosas sutiles y realistas.
- La Vía Láctea visible en el fondo.
- Efecto de profundidad mediante parallax.
- Polvo cósmico flotando.
- Iluminación dinámica proveniente del Sol.
- Sombras realistas.
- Efectos de iluminación volumétrica.
- Bloom cinematográfico controlado.
- Lens flare sutil al mirar hacia el Sol.
- Atmósferas planetarias mediante shaders.
- Transiciones suaves entre cuerpos celestes.
- Sensación real de profundidad y escala.

Evita que el espacio se vea excesivamente colorido, saturado o artificial.

Debe transmitir inmensidad, tranquilidad, misterio y exploración.

# 3. CUERPOS CELESTES

Implementa los siguientes cuerpos celestes con modelos esféricos de alta calidad, texturas realistas y características propias.

## SOL

- Superficie animada mediante shaders de ruido procedural.
- Plasma en movimiento.
- Corona solar brillante.
- Protuberancias solares animadas.
- Partículas de energía.
- Iluminación dinámica sobre los planetas.
- Efecto de calor y turbulencia.

## MERCURIO

- Superficie rocosa.
- Cráteres detallados.
- Tonalidades grises.
- Contraste entre las zonas iluminadas y oscuras.

## VENUS

- Atmósfera densa.
- Nubes amarillentas en movimiento.
- Capas atmosféricas independientes.
- Rotación retrógrada.

## TIERRA

- Texturas de alta resolución.
- Océanos con reflejos especulares.
- Continentes detallados.
- Nubes animadas independientes de la superficie.
- Atmósfera azul con dispersión de luz.
- Luces de ciudades visibles en el lado nocturno.
- Transición realista entre el día y la noche.
- Aurora boreal sutil.
- Luna orbitando alrededor de la Tierra.

## MARTE

- Superficie rojiza detallada.
- Montañas y cañones.
- Casquetes polares.
- Tormentas de polvo sutiles.
- Fobos y Deimos orbitando.

## JÚPITER

- Bandas atmosféricas animadas.
- Gran Mancha Roja.
- Tormentas atmosféricas.
- Nubes con diferentes velocidades.
- Sus cuatro principales lunas galileanas.

## SATURNO

- Anillos detallados con diferentes niveles de transparencia.
- División de Cassini.
- Sombras de los anillos sobre el planeta.
- Partículas que representen fragmentos de hielo y roca al acercarse.
- Lunas principales, incluyendo Titán.

## URANO

- Tonalidades azul verdoso.
- Atmósfera suave.
- Inclinación axial característica.
- Sistema de anillos tenues.

## NEPTUNO

- Tonalidades azules realistas.
- Nubes atmosféricas.
- Tormentas dinámicas.
- Tritón orbitando.

## ELEMENTOS ADICIONALES

- Plutón como planeta enano.
- Caronte.
- Ceres.
- Cinturón de asteroides entre Marte y Júpiter.
- Cinturón de Kuiper.
- Cometas con colas orientadas según la posición del Sol.
- Asteroides con geometrías irregulares y rotaciones propias.
- Estación Espacial Internacional orbitando la Tierra.
- Sondas espaciales Voyager 1 y Voyager 2.

Utiliza texturas reales de fuentes como NASA, ESA o Solar System Scope cuando sea posible, verificando sus licencias y proporcionando los créditos correspondientes.

# 4. MOVIMIENTO Y FÍSICA

Cada planeta debe tener:

- Rotación sobre su propio eje.
- Movimiento de traslación alrededor del Sol.
- Inclinación axial correspondiente.
- Órbita elíptica.
- Velocidad orbital proporcional a sus características reales.
- Satélites naturales con sus propias órbitas.

Implementa un sistema de simulación basado en tiempo para garantizar movimientos consistentes independientemente de los FPS.

Incluye tres modos de escala:

1. Modo visual
   Tamaños y distancias adaptados para apreciar todo el sistema solar de manera cómoda.

2. Modo realista
   Proporciones y distancias astronómicas reales, con herramientas de navegación que permitan localizar los planetas fácilmente.

3. Modo comparativo
   Permite colocar los planetas uno al lado del otro para comparar sus tamaños reales.

Indica claramente cuándo se utilizan escalas o movimientos simplificados.

# 5. INTERACCIÓN Y NAVEGACIÓN

El usuario debe poder:

- Girar la cámara libremente en 360 grados.
- Acercarse y alejarse con la rueda del mouse.
- Desplazarse por el espacio.
- Seleccionar cualquier planeta mediante un clic.
- Explorar mediante gestos táctiles.
- Hacer doble clic para enfocar un cuerpo celeste.
- Regresar fácilmente a la vista general.
- Buscar planetas, lunas y otros objetos.
- Activar y desactivar las líneas orbitales.
- Mostrar y ocultar los nombres de los planetas.
- Activar una cámara libre.
- Seguir automáticamente un planeta mientras orbita.
- Restablecer la posición de la cámara.

Al pasar el cursor sobre un planeta:

- Mostrar un halo luminoso sutil.
- Mostrar su nombre.
- Mostrar su distancia al Sol.
- Mostrar una pequeña tarjeta informativa flotante.
- Cambiar el cursor para indicar que es interactivo.

Al seleccionar un planeta:

- Realizar una transición cinematográfica de cámara.
- Viajar suavemente hacia el planeta.
- Ajustar automáticamente la distancia según su tamaño.
- Mantener el planeta enfocado mientras se mueve.
- Desenfocar sutilmente los elementos lejanos cuando sea apropiado.
- Desplegar un panel informativo animado.
- Permitir explorar el planeta desde cualquier ángulo.

Las transiciones deben sentirse naturales y evitar movimientos bruscos o atravesar otros cuerpos celestes.

# 6. DISEÑO DE INTERFAZ UI/UX

Diseña una interfaz premium, minimalista y futurista.

Utiliza:

- Glassmorphism.
- Paneles semitransparentes.
- Fondos oscuros.
- Bordes finos con iluminación sutil.
- Desenfoque de fondo.
- Tipografía moderna como Space Grotesk e Inter.
- Iconos minimalistas.
- Microinteracciones.
- Animaciones fluidas.
- Indicadores visuales de estilo científico.

Paleta de colores:

- Negro espacial: #030712
- Azul profundo: #080F20
- Azul eléctrico: #3B82F6
- Cian: #22D3EE
- Violeta: #8B5CF6
- Blanco: #F8FAFC
- Gris secundario: #94A3B8

La interfaz debe permitir que el universo sea el protagonista.

Evita llenar la pantalla de tarjetas, botones grandes o elementos innecesarios.

# 7. DISTRIBUCIÓN DE LA INTERFAZ

## ESQUINA SUPERIOR IZQUIERDA

- Logotipo minimalista relacionado con el espacio.
- Nombre de la aplicación: ORBITA.
- Subtítulo: Explora nuestro universo.

## PARTE SUPERIOR CENTRAL

- Buscador de cuerpos celestes.
- Autocompletado con resultados.
- Icono del objeto correspondiente.
- Atajo de teclado Ctrl + K.

## ESQUINA SUPERIOR DERECHA

- Configuración.
- Control de sonido.
- Pantalla completa.
- Ayuda.
- Selector de idioma español e inglés.
- Configuración de calidad gráfica.

## LATERAL IZQUIERDO

- Menú vertical flotante y plegable.
- Vista general.
- Planetas.
- Satélites naturales.
- Asteroides.
- Misiones espaciales.
- Comparador.
- Recorrido guiado.
- Favoritos.

## LATERAL DERECHO

Panel informativo que aparece al seleccionar un cuerpo celeste.

Debe ocupar aproximadamente un 25% de la pantalla en escritorio y convertirse en un panel inferior deslizable en dispositivos móviles.

## PARTE INFERIOR CENTRAL

Implementa una barra flotante con miniaturas tridimensionales o imágenes circulares de los planetas.

Cada miniatura debe tener:

- Imagen correspondiente.
- Nombre del planeta.
- Efecto hover.
- Indicador de selección.
- Animación al seleccionarla.

## PARTE INFERIOR IZQUIERDA

- Fecha y hora de la simulación.
- Velocidad temporal.
- Botón de pausa.
- Botón de reproducción.
- Retroceder y avanzar en el tiempo.

## PARTE INFERIOR DERECHA

- Minimapa del sistema solar.
- Indicador de orientación.
- Distancia de la cámara al objeto seleccionado.
- Botón para regresar a la vista general.

# 8. PANEL DE INFORMACIÓN PLANETARIA

Cuando el usuario seleccione un planeta, debe aparecer un panel elegante con información científica organizada.

Incluye las siguientes secciones:

## INFORMACIÓN GENERAL

- Nombre.
- Tipo de cuerpo celeste.
- Descripción.
- Origen de su nombre.
- Características principales.

## DATOS FÍSICOS

- Diámetro.
- Radio.
- Masa.
- Gravedad.
- Densidad.
- Temperatura mínima y máxima, cuando corresponda.
- Velocidad de escape.
- Composición química.

## DATOS ORBITALES

- Distancia media al Sol.
- Distancia actual a la Tierra según la simulación.
- Duración del día.
- Duración del año.
- Velocidad orbital.
- Inclinación axial.
- Número de lunas conocidas.
- Excentricidad orbital.

## EXPLORACIÓN

- Misiones espaciales.
- Año de descubrimiento, cuando se conozca.
- Fotografías reales.
- Cronología de exploración.
- Descubrimientos importantes.

## CURIOSIDADES

Incluye entre 5 y 10 curiosidades interesantes sobre cada planeta.

Agrega gráficos comparativos, barras animadas, contadores numéricos y representaciones visuales de sus características.

Toda la información debe estar en español por defecto y respaldada por fuentes científicas confiables.

# 9. CONTROL DEL TIEMPO

Implementa controles para modificar la velocidad de la simulación:

- Pausar.
- Tiempo real.
- 1 minuto por segundo.
- 1 hora por segundo.
- 1 día por segundo.
- 1 semana por segundo.
- 1 mes por segundo.
- 1 año por segundo.
- 10 años por segundo.

También debe permitir:

- Retroceder en el tiempo.
- Seleccionar una fecha específica.
- Volver a la fecha actual.
- Observar el movimiento de los planetas.
- Visualizar alineaciones planetarias.

Utiliza un modelo astronómico adecuado para calcular las posiciones y especifica su precisión y rango de fechas válido.

# 10. FUNCIONALIDADES ESPECIALES

## MODO VIAJE ESPACIAL

Permite viajar de un planeta a otro mediante una animación cinematográfica.

Incluye:

- Aceleración progresiva.
- Estrellas que se alargan durante el viaje.
- Sensación de velocidad.
- Desaceleración al llegar.
- Nombre del destino.
- Distancia recorrida.
- Indicador de progreso.
- Posibilidad de cancelar el viaje.

## MODO COMPARACIÓN

Permite seleccionar dos o más planetas y comparar:

- Tamaño.
- Masa.
- Gravedad.
- Temperatura.
- Velocidad orbital.
- Duración del día.
- Duración del año.
- Composición.

Muestra los planetas en 3D utilizando una escala proporcional común.

## MODO EXPLORACIÓN LIBRE

Permite navegar por el espacio en primera persona utilizando:

- W, A, S, D para desplazarse.
- Mouse para mirar alrededor.
- Shift para acelerar.
- Ctrl para reducir la velocidad.
- Espacio para ascender.
- C para descender.
- Escape para salir.

## MODO RECORRIDO GUIADO

Crea una experiencia educativa automática que recorra todo el sistema solar.

Comienza en el Sol y termina en los límites del sistema solar.

Incluye:

- Movimientos cinematográficos.
- Explicaciones educativas.
- Narración opcional en español.
- Subtítulos.
- Curiosidades.
- Botones para avanzar, retroceder y pausar.

## MODO RAYOS X

Permite visualizar el interior de los planetas mediante un corte tridimensional interactivo.

Mostrar las capas internas según los modelos científicos disponibles:

- Núcleo.
- Manto.
- Corteza.
- Capas gaseosas.
- Atmósfera.

Cada capa debe poder seleccionarse para consultar su composición, temperatura y características.

## MODO ¿CUÁNTO PESARÍAS?

Permite al usuario introducir su masa en kilogramos y visualizar cómo cambiaría su peso bajo la gravedad de cada planeta.

Muestra una comparación visual animada y explica la diferencia entre masa y peso.

## MODO VELOCIDAD DE LA LUZ

Permite simular el recorrido de un rayo de luz desde el Sol hasta cualquier planeta.

Mostrar una representación animada de la distancia y el tiempo que tarda la luz en llegar al destino.

# 11. EXPERIENCIA DE SONIDO

Implementa sonido ambiental opcional.

- Música espacial relajante.
- Sonidos suaves al interactuar.
- Efectos de viaje espacial.
- Sonidos futuristas al abrir paneles.
- Ambientación diferente para cada planeta.
- Control de volumen independiente.
- Botón para silenciar todo.

El sonido debe permanecer desactivado hasta que el usuario decida activarlo.

Aclara que los efectos sonoros son una representación artística.

# 12. PANTALLA DE INICIO

Antes de entrar al sistema solar, crea una pantalla de bienvenida cinematográfica.

Debe incluir:

- Fondo espacial animado.
- La Tierra parcialmente iluminada ocupando una parte de la pantalla.
- El Sol apareciendo detrás del horizonte terrestre.
- Estrellas en movimiento sutil.
- Logotipo animado.

Texto principal:

"ORBITA"

Subtítulo:

"El universo está más cerca de lo que imaginas."

Botón principal:

"Comenzar exploración"

Botón secundario:

"Recorrido guiado"

Al comenzar la exploración, la cámara debe alejarse suavemente de la Tierra hasta revelar el sistema solar completo.

Incluye una pantalla de carga elegante con progreso real de los recursos y curiosidades astronómicas.

# 13. RENDIMIENTO Y OPTIMIZACIÓN

La aplicación debe estar optimizada para funcionar fluidamente.

Implementa:

- Carga progresiva de texturas.
- Lazy loading.
- Level of Detail (LOD).
- InstancedMesh para los asteroides y partículas.
- Frustum culling.
- Texturas comprimidas cuando sea posible.
- Gestión eficiente de memoria GPU.
- Liberación de geometrías y materiales.
- Resolución dinámica.
- Detección de capacidades del dispositivo.
- Reducción de efectos en equipos de bajos recursos.

Incluye configuraciones gráficas:

- Baja.
- Media.
- Alta.
- Ultra.
- Automática.

El objetivo es alcanzar 60 FPS en computadores compatibles y mantener una experiencia fluida en dispositivos móviles.

# 14. DISEÑO RESPONSIVE Y ACCESIBILIDAD

La aplicación debe funcionar correctamente en:

- Computadores de escritorio.
- Portátiles.
- Tablets.
- Celulares.

Incluye:

- Controles táctiles.
- Gestos de zoom.
- Paneles adaptativos.
- Navegación mediante teclado.
- Modo de movimiento reducido.
- Contraste adecuado.
- Etiquetas accesibles.
- Alternativa informativa para dispositivos sin WebGL.

# 15. REQUISITOS DE DESARROLLO

- Genera el proyecto completo y funcional.
- No te limites a explicar cómo desarrollarlo.
- Implementa todas las funcionalidades solicitadas.
- No entregues únicamente una maqueta visual.
- Todos los botones deben funcionar.
- Evita datos inventados.
- Evita imágenes genéricas o marcadores de posición en la versión final.
- Utiliza TypeScript con tipado estricto.
- Separa la lógica astronómica de la lógica de presentación.
- Centraliza los datos de los cuerpos celestes.
- Implementa manejo de errores en la carga de recursos.
- Agrega pruebas para los cálculos astronómicos.
- Comprueba que no existan errores en la consola.
- Incluye un README con instrucciones de instalación y ejecución.
- Incluye los créditos de las texturas, sonidos y datos científicos.

Si el proyecto es demasiado grande para una sola respuesta, divide el desarrollo en fases y continúa implementándolas de forma progresiva, manteniendo una versión funcional en cada etapa.

Prioriza primero la calidad visual del universo, los planetas, la iluminación, la navegación y las transiciones de cámara.

Después implementa las funcionalidades educativas y avanzadas.

# 16. RESULTADO ESPERADO

Quiero que abrir esta aplicación produzca una sensación de asombro.

Debe sentirse como una experiencia interactiva de exploración espacial de nivel profesional, con una dirección artística coherente, una interfaz intuitiva y una calidad gráfica cinematográfica.

Quiero poder perderme explorando el universo, acercarme a los anillos de Saturno, observar las luces nocturnas de la Tierra, contemplar las tormentas de Júpiter y viajar hasta los confines del sistema solar.

Cada detalle debe transmitir escala, profundidad, realismo y atención al diseño.

Sorpréndeme con el resultado.

# 17. FORMA DE TRABAJO

Cuando termines una parte del trabajo:

1. Actualiza `SESION.md`.
2. Avísame de que has terminado esa parte.
3. Espera mi respuesta antes de seguir, para que yo revise `/context` y decida si hago `/compact`.


# 18. VERSIÓN 2 Y REGLAS DE GIT

- `CLAUDE2.md` contiene los requisitos de la versión 2. Si algo choca con este archivo, manda `CLAUDE2.md`.
- Los `git add`, `git commit` y `git push` los haces tú al terminar cada parte, después de pasar las comprobaciones. El autor principal soy yo (la identidad de Git ya configurada, sin cambiarla) y tú vas de coautor, con esta última línea en el mensaje: `Co-Authored-By: Claude Code <noreply@anthropic.com>`. Nunca hagas `push --force` ni reescribas el historial sin preguntarme.
- Sí puedes crear ramas. Si hay cambios sin commit, guárdalos antes de crear la rama.
- La rama `v1` conserva la versión 1. Se crea sin cambiarse a ella; la versión 2 se hace en `main`.
- Muéstrame el plan de la versión 2 y espera mi aprobación antes de cambiar código.


# 19. NAVEGADOR PARA LAS PRUEBAS

Con un perfil nuevo, Chromium comprueba si la cuenta de Windows tiene la contraseña vacía intentando iniciar sesión sin ella. Cada perfil nuevo suma un intento fallido, y con 10 en 10 minutos Windows bloquea la cuenta.

- Abre el navegador siempre con `node ~/.claude/skills/browser-automation/run.mjs` (mismas opciones que `browser.mjs`). Reutiliza el perfil `~/.codegpt/browser-profile` y borra antes de cada prueba las cookies, la caché y los datos del sitio que se abre.
- Nunca llames directamente a `browser.mjs`, ni uses `chromium.launch()`, `npx playwright` o un MCP de navegador con perfil temporal. `headless` sin `channel` no basta: lo que importa es no estrenar perfil.
- Los navegadores van de uno en uno. Con sesiones, usa solo `--session unica`.
- No borres ese perfil. Si hay que recrearlo o cambias la contraseña de Windows, el primer arranque puede sumar 1.
- Si se añaden pruebas end-to-end con Playwright, deben usar `launchPersistentContext` con un perfil fijo y un solo worker.
- Para comprobarlo, lee el contador antes y después de abrir un solo navegador, desde el segundo arranque: `([ADSI]"WinNT://$env:COMPUTERNAME/$env:USERNAME,user").BadPasswordAttempts`. Si sube, detente y avísame; no lo repitas más de 3 veces.
