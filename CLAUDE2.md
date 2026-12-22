# ORBITA 2.0 — Simulador interactivo del universo

## CONTEXTO DEL PROYECTO

Actualmente estamos desarrollando ORBITA, una aplicación web interactiva en 3D que permite explorar el sistema solar.

La versión actual está desplegada en:

https://sistema-solar-snowy.vercel.app/

Quiero evolucionar este proyecto hasta convertirlo en un simulador interactivo del universo completo, con una experiencia visual cinematográfica, educativa, inmersiva y científicamente fundamentada.

Quiero que la experiencia esté inspirada en:

- SpaceEngine.
- NASA Eyes.
- Universe Sandbox.
- Solar System Scope.
- Stellarium.
- Google Earth.
- Interstellar.
- Interfaces futuristas de exploración espacial.

La aplicación debe conservar su identidad visual, mejorar considerablemente su calidad gráfica y permitir explorar desde pequeños cuerpos celestes hasta las estructuras más grandes del universo observable.

El nuevo concepto de la aplicación será:

ORBITA
Un universo por descubrir.

Desde nuestro planeta hasta los límites del universo observable.

---

# 1. INSTRUCCIONES INICIALES OBLIGATORIAS

Antes de comenzar cualquier implementación:

1. Analiza completamente el proyecto existente.
2. Revisa la arquitectura y estructura de carpetas.
3. Identifica las tecnologías utilizadas.
4. Revisa componentes, modelos, shaders, texturas y materiales.
5. Analiza el funcionamiento de la cámara.
6. Revisa el estado global y la gestión de recursos.
7. Identifica funcionalidades existentes.
8. Detecta problemas visuales, errores y cuellos de botella.
9. Identifica código duplicado y oportunidades de reutilización.
10. Realiza una auditoría inicial de rendimiento.
11. Revisa la aplicación visualmente desde el navegador.
12. Comprueba el funcionamiento en diferentes resoluciones.

Crea los siguientes archivos de seguimiento:

- ROADMAP.md
- ARCHITECTURE.md
- CHANGELOG.md
- PERFORMANCE.md
- SCIENTIFIC_SOURCES.md

Documenta en ellos el estado actual, funcionalidades pendientes,
decisiones técnicas, fuentes científicas y progreso del desarrollo.

IMPORTANTE:

- Trabaja directamente sobre el proyecto existente.
- Conserva las funcionalidades que funcionan correctamente.
- Evita reconstruir innecesariamente toda la aplicación.
- No dupliques funcionalidades existentes.
- No elimines componentes importantes sin analizar su uso.
- Mantén una versión funcional después de cada fase.
- Implementa las funcionalidades reales.
- Evita botones decorativos sin funcionamiento.
- Evita datos inventados.
- No declares terminada una funcionalidad que siga incompleta.
- No te limites a generar documentación o recomendaciones.
- Ejecuta las implementaciones y verifica sus resultados.

Si alguna funcionalidad solicitada ya existe, analiza cómo mejorarla.

---

# 2. DIRECCIÓN ARTÍSTICA

Quiero una experiencia visual de nivel profesional que transmita:

- Inmensidad.
- Profundidad.
- Misterio.
- Exploración.
- Tranquilidad.
- Curiosidad científica.
- Sensación de descubrimiento.

Mantén una estética futurista, elegante, minimalista y cinematográfica.

Utiliza:

- Fondos espaciales profundos.
- Glassmorphism.
- Paneles semitransparentes.
- Bordes de iluminación sutil.
- Colores oscuros.
- Tipografías modernas.
- Microinteracciones.
- Animaciones suaves.
- Iconografía consistente.
- Transiciones cinematográficas.
- Interfaces inspiradas en instrumentos científicos.

Paleta de colores recomendada:

- Negro espacial: #02040A
- Azul profundo: #080F20
- Azul eléctrico: #3B82F6
- Cian: #22D3EE
- Violeta: #8B5CF6
- Blanco: #F8FAFC
- Gris secundario: #94A3B8

Evita:

- Saturación excesiva.
- Interfaces demasiado grandes.
- Exceso de elementos flotantes.
- Colores neón exagerados.
- Animaciones bruscas.
- Partículas innecesarias.
- Apariencia infantil.
- Texturas genéricas de baja calidad.
- Que todos los cuerpos celestes parezcan simples esferas.

El universo debe ser el protagonista de la aplicación.

---

# 3. CORRECCIONES VISUALES DEL PROYECTO ACTUAL

## 3.1 Sol

Actualmente el resplandor solar puede dificultar la visualización
de los planetas cercanos.

Implementa:

- Reducción adaptativa del bloom.
- Ajuste dinámico de exposición.
- Superficie solar mediante shaders GLSL.
- Ruido procedural animado.
- Granulación solar.
- Filamentos de plasma.
- Manchas solares.
- Protuberancias solares.
- Erupciones solares ocasionales.
- Corona solar animada.
- Turbulencias.
- Distorsión térmica.
- Partículas de energía.
- Lens flare con detección de oclusión.

La apariencia debe cambiar según la distancia de la cámara.

Desde lejos debe apreciarse como una estrella brillante.

Desde cerca deben visualizarse los detalles de su superficie,
actividad y corona.

Evita que su iluminación queme toda la escena.

## 3.2 Fondo espacial

Mejora considerablemente el fondo actual.

Incluye:

- Vía Láctea panorámica de alta resolución.
- Miles de estrellas con diferentes magnitudes.
- Colores estelares según temperatura.
- Nebulosas sutiles.
- Polvo interestelar.
- Regiones de oscuridad profunda.
- Partículas cercanas con parallax.
- Estrellas lejanas mediante catálogos astronómicos.
- Diferentes niveles de profundidad.

Evita aplicar parallax exagerado a estrellas extremadamente lejanas.

El espacio debe percibirse tridimensional.

## 3.3 Órbitas

- Mejora el antialiasing.
- Reduce la intensidad de las órbitas secundarias.
- Añade transparencia adaptativa.
- Resalta la órbita seleccionada.
- Implementa indicadores de dirección.
- Permite visualizar inclinaciones orbitales.
- Permite visualizar perihelio y afelio.
- Permite activar trayectorias futuras.
- Permite visualizar recorridos anteriores.
- Implementa líneas discontinuas para predicciones.

## 3.4 Etiquetas

- Evita superposición de nombres.
- Implementa detección de colisiones entre etiquetas.
- Oculta etiquetas de objetos bloqueados visualmente.
- Añade fondos semitransparentes discretos.
- Mejora el contraste.
- Ajusta el tamaño según distancia.
- Prioriza objetos seleccionados.
- Añade transiciones de aparición y desaparición.
- Permite configurar su tamaño.
- Permite ocultarlas individualmente o por categorías.

## 3.5 Vista general

- Mejora el encuadre inicial.
- Facilita la identificación de los planetas pequeños.
- Mejora la visibilidad de objetos cercanos al Sol.
- Mantén una distribución visual equilibrada.
- Ajusta automáticamente la cámara según la resolución.
- Evita que los elementos de interfaz oculten objetos importantes.

---

# 4. REALISMO PLANETARIO

Quiero que cada cuerpo celeste tenga personalidad propia.

Implementa materiales físicamente coherentes, mapas normales,
mapas de desplazamiento, iluminación y características únicas.

## Mercurio

- Cráteres detallados.
- Relieve irregular.
- Grandes cuencas de impacto.
- Sombras pronunciadas.
- Superficie rocosa de alta resolución.
- Exosfera extremadamente tenue.

## Venus

- Atmósfera extremadamente densa.
- Capas independientes de nubes.
- Movimiento atmosférico diferencial.
- Tonalidades amarillentas.
- Rotación retrógrada.
- Descargas eléctricas como representación hipotética.
- Posibilidad de ocultar la atmósfera.
- Visualización de su superficie volcánica.

## Tierra

Quiero que sea uno de los cuerpos más impresionantes visualmente.

- Texturas 4K u 8K según hardware.
- Continentes de alta resolución.
- Océanos con reflejos especulares.
- Relieve topográfico.
- Nubes animadas independientes.
- Sombras de las nubes.
- Atmósfera mediante Rayleigh y Mie scattering.
- Luces nocturnas de ciudades.
- Auroras boreales y australes.
- Tormentas eléctricas.
- Huracanes representados visualmente.
- Casquetes polares.
- Transición realista entre día y noche.
- Reflejo solar sobre los océanos.
- Estaciones del año.
- Inclinación axial correcta.
- Visualización de fronteras políticas opcionales.
- Visualización de ciudades.
- Coordenadas geográficas.
- Buscador de países y ciudades.
- Movimiento de la Estación Espacial Internacional.
- Visualización opcional de satélites artificiales.

Permite buscar ubicaciones como Barranquilla, Colombia,
y acercar la cámara desde el espacio hasta dicha ubicación.

Para niveles urbanos, integra una solución geoespacial apropiada
con datos y licencias verificadas.

## Luna

- Cráteres con relieve.
- Rotación síncrona.
- Fases lunares.
- Iluminación terrestre tenue.
- Cara oculta.
- Lugares de alunizaje.
- Marcadores de las misiones Apolo.
- Exploración de regiones lunares.

## Marte

- Monte Olimpo.
- Valles Marineris.
- Relieve topográfico.
- Tormentas de polvo.
- Polos congelados.
- Atmósfera tenue.
- Amaneceres y atardeceres marcianos.
- Fobos y Deimos.
- Ubicación de rovers.
- Lugares de aterrizaje de misiones espaciales.

## Júpiter

- Bandas atmosféricas dinámicas.
- Turbulencias mediante shaders.
- Gran Mancha Roja animada.
- Tormentas independientes.
- Auroras polares.
- Sombras proyectadas por sus lunas.
- Anillos tenues.
- Satélites galileanos detallados.

Incluye características únicas de sus lunas:

- Ío con actividad volcánica.
- Europa con superficie congelada y fracturas.
- Ganimedes con relieve característico.
- Calisto con numerosos cráteres.

## Saturno

- Anillos con geometría y transparencia detallada.
- División de Cassini.
- Diferentes densidades de materiales.
- Sombras de los anillos sobre el planeta.
- Sombras del planeta sobre los anillos.
- Hexágono polar.
- Movimiento atmosférico.
- Fragmentos tridimensionales de hielo.
- Transición entre anillos lejanos y partículas cercanas.
- Posibilidad de atravesar los anillos.
- Exploración de sus principales lunas.

Incluye:

- Titán con atmósfera densa y lagos de hidrocarburos.
- Encélado con géiseres de hielo.
- Mimas.
- Rea.
- Tetis.
- Dione.
- Jápeto.

## Urano

- Inclinación axial característica.
- Atmósfera azul verdosa.
- Anillos oscuros.
- Bandas atmosféricas sutiles.
- Tormentas.
- Principales satélites naturales.

## Neptuno

- Colores científicamente fundamentados.
- Nubes dinámicas.
- Sistemas de tormentas.
- Anillos tenues.
- Vientos atmosféricos representados visualmente.
- Tritón con órbita retrógrada y actividad criovolcánica.

## Planetas enanos

Añade y detalla:

- Plutón.
- Ceres.
- Eris.
- Haumea.
- Makemake.

Incluye sus satélites naturales conocidos cuando existan
datos suficientes.

Representa correctamente las formas no esféricas,
especialmente en cuerpos como Haumea.

---

# 5. EXPANSIÓN DEL SISTEMA SOLAR

Añade objetos adicionales y regiones que actualmente
no estén representadas.

## Asteroides

- Bennu.
- Apofis.
- Vesta.
- Pallas.
- Eros.
- Itokawa.
- Ryugu.
- Psyche.
- Didymos.
- Dimorphos.

Utiliza geometrías irregulares, diferentes materiales,
rotaciones propias y órbitas individuales.

## Cometas

- Halley.
- Hale-Bopp.
- 67P/Churyumov-Gerasimenko.
- Encke.
- NEOWISE.

Implementa:

- Núcleo irregular.
- Coma.
- Cola de polvo.
- Cola de iones.
- Sublimación según distancia al Sol.
- Variaciones de brillo.
- Trayectoria orbital.

## Objetos interestelares

- 1I/ʻOumuamua.
- 2I/Borisov.
- Otros objetos interestelares confirmados mediante
  fuentes científicas actualizadas.

## Regiones espaciales

- Cinturón principal de asteroides.
- Asteroides troyanos.
- Cinturón de Kuiper.
- Disco disperso.
- Nube de Oort.
- Heliosfera.
- Heliopausa.
- Medio interestelar.
- Puntos de Lagrange.
- Magnetosferas.
- Cinturones de radiación de Van Allen.

Incluye también objetos transneptunianos como Sedna.

Representa el hipotético Planeta Nueve únicamente dentro
de una categoría de hipótesis científicas.

---

# 6. SISTEMA DE ESCALAS DEL UNIVERSO

Esta será una de las funcionalidades principales de ORBITA.

Quiero que el usuario pueda alejar progresivamente la cámara
desde la superficie terrestre hasta el universo observable.

Implementa los siguientes niveles:

1. Superficie terrestre.
2. Órbita terrestre baja.
3. Sistema Tierra-Luna.
4. Sistema solar interior.
5. Sistema solar exterior.
6. Cinturón de Kuiper.
7. Heliosfera.
8. Nube de Oort.
9. Vecindario estelar.
10. Brazo local de la Vía Láctea.
11. Vía Láctea completa.
12. Grupo Local.
13. Supercúmulo de Virgo.
14. Laniakea.
15. Red cósmica.
16. Universo observable.

Las transiciones deben ser continuas y cinematográficas,
evitando pantallas de carga invasivas.

Implementa:

- Floating origin.
- Coordenadas locales jerárquicas.
- Sistemas de referencia independientes.
- Escalado dinámico.
- Niveles de detalle.
- Carga progresiva.
- Generación procedural determinista.
- Gestión de precisión numérica.
- Representaciones mediante impostores cuando corresponda.
- Transiciones entre modelos detallados y simplificados.

Incluye un indicador de escala dinámico:

- Metros.
- Kilómetros.
- Unidades astronómicas.
- Años luz.
- Pársecs.
- Kilopársecs.
- Megapársecs.
- Gigapársecs.

El usuario siempre debe poder identificar su posición
y comprender la escala que está observando.

---

# 7. ESTRELLAS Y SISTEMAS ESTELARES

Añade una sección completa de exploración estelar.

## Clasificación

- Protoestrellas.
- Enanas marrones.
- Enanas rojas.
- Estrellas de secuencia principal.
- Gigantes rojas.
- Gigantes azules.
- Supergigantes.
- Hipergigantes.
- Estrellas Wolf-Rayet.
- Enanas blancas.
- Estrellas de neutrones.
- Púlsares.
- Magnetares.
- Estrellas variables.
- Sistemas binarios.
- Sistemas múltiples.

Clasifica correctamente las enanas marrones como objetos
subestelares y los remanentes estelares según su naturaleza.

## Estrellas destacadas

- Próxima Centauri.
- Alfa Centauri A.
- Alfa Centauri B.
- Sirio A y B.
- Betelgeuse.
- Rigel.
- Vega.
- Antares.
- Polaris.
- Aldebarán.
- Arturo.
- Estrella de Barnard.
- TRAPPIST-1.
- UY Scuti.
- Stephenson 2-18.
- R136a1.
- Eta Carinae.

Cada estrella debe tener información sobre:

- Temperatura.
- Masa.
- Radio.
- Luminosidad.
- Distancia.
- Edad estimada.
- Clasificación espectral.
- Composición.
- Estado evolutivo.
- Sistemas planetarios conocidos.
- Comparación con el Sol.

Respeta los intervalos de incertidumbre científica.

Implementa catálogos estelares reales como Gaia o Hipparcos
mediante conjuntos de datos optimizados.

---

# 8. EVOLUCIÓN ESTELAR

Crea una experiencia interactiva donde el usuario pueda
observar el ciclo de vida de una estrella.

Permite elegir la masa inicial y observar diferentes
trayectorias evolutivas.

Incluye:

- Colapso de una nube molecular.
- Formación de una protoestrella.
- Inicio de la fusión nuclear.
- Secuencia principal.
- Expansión estelar.
- Gigante roja.
- Supergigante.
- Nebulosa planetaria.
- Enana blanca.
- Supernova.
- Estrella de neutrones.
- Agujero negro.

La evolución debe depender de las características iniciales.

Incluye una línea temporal acelerada que permita observar
millones o miles de millones de años.

Añade una experiencia específica:

"El futuro de nuestro Sol".

Permite visualizar su evolución futura y sus posibles efectos
sobre los planetas del sistema solar.

---

# 9. EXOPLANETAS

Crea una sección dedicada a planetas fuera del sistema solar.

Incluye inicialmente:

- Próxima Centauri b.
- TRAPPIST-1 b, c, d, e, f, g y h.
- Kepler-186f.
- Kepler-452b.
- Kepler-22b.
- Kepler-16b.
- Kepler-10b.
- 55 Cancri e.
- HD 189733 b.
- HD 209458 b.
- WASP-12b.
- WASP-76b.
- WASP-121b.
- K2-18b.
- TOI-700 d.

Implementa diferentes tipos de mundos:

- Supertierras.
- Gigantes gaseosos.
- Júpiteres calientes.
- Planetas oceánicos hipotéticos.
- Planetas de lava.
- Planetas congelados.
- Planetas circumbinarios.
- Planetas errantes.
- Mundos con rotación síncrona.

Cada planeta debe incluir:

- Estrella anfitriona.
- Distancia a la Tierra.
- Método de descubrimiento.
- Fecha de descubrimiento.
- Masa o límites conocidos.
- Radio.
- Temperatura estimada.
- Periodo orbital.
- Información atmosférica disponible.
- Zona habitable.
- Evidencia científica.
- Comparación con la Tierra.

Distingue claramente entre observaciones, estimaciones
y reconstrucciones artísticas.

Añade un buscador de exoplanetas con filtros por:

- Distancia.
- Tamaño.
- Tipo.
- Temperatura.
- Estrella anfitriona.
- Año de descubrimiento.
- Zona habitable.

Utiliza NASA Exoplanet Archive como fuente cuando sea viable.

---

# 10. NEBULOSAS

Quiero nebulosas tridimensionales explorables.

Incluye:

- Nebulosa de Orión.
- Nebulosa del Águila.
- Pilares de la Creación.
- Nebulosa del Cangrejo.
- Nebulosa de la Hélice.
- Nebulosa Cabeza de Caballo.
- Nebulosa de Carina.
- Nebulosa de la Tarántula.
- Nebulosa del Anillo.
- Nebulosa de la Laguna.
- Nebulosa Trífida.
- Nebulosa de la Burbuja.
- Nebulosa del Velo.
- Nebulosa de la Roseta.
- Nebulosa Ojo de Gato.

Implementa:

- Volumetric rendering.
- Ray marching adaptativo.
- Ruido procedural tridimensional.
- Nubes de gas.
- Regiones de polvo.
- Estrellas en formación.
- Diferencias de densidad.
- Emisión de luz.
- Absorción y dispersión.
- Sombras volumétricas cuando sea viable.

El usuario debe poder acercarse y atravesar estas regiones.

Evita utilizar únicamente una imagen plana orientada
hacia la cámara.

Ofrece dos representaciones:

- Modo visual cinematográfico.
- Modo científicamente aproximado.

Explica que las fotografías astronómicas pueden utilizar
largas exposiciones y colores asignados a distintas longitudes
de onda.

---

# 11. GALAXIAS

Implementa galaxias tridimensionales explorables.

Incluye inicialmente:

- Vía Láctea.
- Andrómeda.
- Galaxia del Triángulo.
- Galaxia del Sombrero.
- Galaxia del Remolino.
- Gran Nube de Magallanes.
- Pequeña Nube de Magallanes.
- M87.
- Centaurus A.
- Galaxia del Cigarro.
- Galaxias de las Antenas.
- Galaxia Rueda de Carro.

Representa diferentes tipos:

- Espirales.
- Espirales barradas.
- Elípticas.
- Irregulares.
- Lenticulares.
- Galaxias activas.
- Galaxias en interacción.

Implementa:

- Núcleos galácticos.
- Brazos espirales.
- Distribución estelar procedural.
- Regiones de formación estelar.
- Cúmulos globulares.
- Nubes de polvo.
- Halos galácticos.
- Rotación diferencial.
- Agujeros negros centrales.
- Transición entre vista galáctica y sistemas estelares.

Permite entrar dentro de las galaxias y explorarlas.

Usa catálogos reales donde existan observaciones suficientes
y generación procedural identificada para las regiones
sin información individual.

Nunca presentes estrellas generadas proceduralmente como
descubrimientos astronómicos reales.

---

# 12. AGUJEROS NEGROS

Quiero una de las experiencias visuales más impresionantes
de la aplicación.

Implementa:

- Agujeros negros de masa estelar.
- Agujeros negros de masa intermedia.
- Agujeros negros supermasivos.
- Sistemas binarios de agujeros negros.

Incluye:

- Sagitario A\*.
- M87\*.
- Cygnus X-1.
- TON 618.

Características visuales:

- Horizonte de sucesos.
- Disco de acreción.
- Lente gravitacional.
- Distorsión del fondo estelar.
- Anillo de fotones.
- Efecto Doppler relativista.
- Beaming relativista.
- Chorros relativistas cuando corresponda.
- Desplazamiento gravitacional al rojo.
- Representación de la dilatación temporal.

Utiliza shaders personalizados y técnicas de trazado
de rayos cuando el hardware lo permita.

Implementa diferentes experiencias:

- Orbitar un agujero negro.
- Observarlo desde una distancia segura.
- Simular una aproximación.
- Comparar su tamaño con el Sol.
- Comparar diferentes masas.
- Observar la deformación visual del espacio.
- Presenciar una fusión de agujeros negros.
- Simular una caída desde distintas perspectivas.

Añade un modo educativo que explique cada fenómeno.

No representes el interior desconocido de un agujero negro
como un hecho científico comprobado.

---

# 13. FENÓMENOS EXTREMOS DEL UNIVERSO

Crea una sección llamada "Eventos cósmicos".

Incluye simulaciones de:

- Supernovas.
- Hipernovas.
- Kilonovas.
- Colisiones de estrellas de neutrones.
- Fusiones de agujeros negros.
- Ondas gravitacionales.
- Estallidos de rayos gamma.
- Púlsares.
- Magnetares.
- Cuásares.
- Blázares.
- Chorros relativistas.
- Disrupciones de marea.
- Colisiones de galaxias.
- Formación de sistemas planetarios.
- Nacimiento de estrellas.
- Tormentas solares.
- Eyecciones de masa coronal.

Cada evento debe tener:

- Animación tridimensional.
- Explicación científica.
- Línea temporal.
- Diferentes perspectivas.
- Controles de reproducción.
- Cámara lenta.
- Posibilidad de repetir.
- Datos físicos.
- Escala temporal real.
- Información sobre observaciones reales, si existen.

---

# 14. ESTRUCTURAS A GRAN ESCALA

Permite explorar las estructuras más grandes del universo.

Incluye:

- Cúmulos estelares abiertos.
- Cúmulos globulares.
- Grupo Local.
- Cúmulo de Virgo.
- Supercúmulo de Virgo.
- Laniakea.
- Gran Atractor.
- Vacío de Boötes.
- Filamentos galácticos.
- Vacíos cósmicos.
- Red cósmica.
- Universo observable.
- Radiación cósmica de fondo.

Implementa visualizaciones educativas de:

- Distribución de materia oscura.
- Expansión del universo.
- Corrimiento al rojo cosmológico.
- Evolución de las estructuras cósmicas.
- Distancia comóvil.
- Tiempo de viaje de la luz.
- Horizonte cosmológico.

Diferencia las observaciones reales de los modelos cosmológicos.

Evita representar el universo observable como si fuera
el límite físico confirmado de todo el universo.

---

# 15. HISTORIA DEL UNIVERSO

Crea una experiencia cinematográfica llamada:

"Desde el Big Bang hasta la actualidad".

Incluye una línea temporal interactiva con las etapas:

- Universo temprano.
- Inflación cósmica como modelo teórico.
- Formación de partículas.
- Nucleosíntesis primordial.
- Formación de átomos.
- Liberación de la radiación cósmica de fondo.
- Edades oscuras.
- Primeras estrellas.
- Primeras galaxias.
- Formación de estructuras a gran escala.
- Formación de la Vía Láctea.
- Formación del sistema solar.
- Formación de la Tierra.
- Formación de la Luna.
- Aparición de la vida.
- Evolución terrestre.
- Extinción de los dinosaurios no avianos.
- Aparición de los seres humanos.
- Actualidad.
- Evolución futura del Sol.
- Futuro del universo.

Incluye narración opcional, subtítulos, animaciones,
datos relevantes y transiciones cinematográficas.

Utiliza una escala temporal logarítmica cuando resulte apropiado.

---

# 16. MISTERIOS DEL UNIVERSO

Crea una sección independiente llamada:

"Más allá de lo conocido".

Incluye:

- Materia oscura.
- Energía oscura.
- Antimateria.
- Agujeros blancos.
- Agujeros de gusano.
- Multiverso.
- Universos paralelos.
- Dimensiones adicionales.
- Paradoja de Fermi.
- Ecuación de Drake.
- Civilizaciones de la escala de Kardashev.
- Esferas de Dyson.
- Viajes interestelares.
- Motores de curvatura.
- Big Crunch.
- Big Rip.
- Muerte térmica del universo.
- Rebote cosmológico.

Cada tema debe incluir una clasificación visible:

- Observación confirmada.
- Modelo científico respaldado.
- Hipótesis científica.
- Concepto especulativo.
- Representación de ciencia ficción.

Implementa visualizaciones interactivas para explicar
estos conceptos de forma comprensible.

---

# 17. LABORATORIO DE SIMULACIONES

Crea una sección llamada:

"¿Qué pasaría si...?"

Permite experimentar con el universo.

## Escenarios predefinidos

- ¿Qué pasaría si desapareciera el Sol?
- ¿Qué pasaría si la Tierra perdiera la Luna?
- ¿Qué pasaría si la Tierra tuviera anillos?
- ¿Qué pasaría si existieran dos soles?
- ¿Qué pasaría si la Tierra dejara de rotar?
- ¿Qué pasaría si aumentara la gravedad terrestre?
- ¿Qué pasaría si Júpiter desapareciera?
- ¿Qué pasaría si Marte tuviera océanos?
- ¿Qué pasaría si el Sol se convirtiera en un agujero negro
  conservando su masa?
- ¿Qué pasaría si cambiara la inclinación de la Tierra?
- ¿Qué pasaría si una estrella pasara cerca del sistema solar?
- ¿Qué pasaría si la Luna estuviera más cerca?
- ¿Qué pasaría si cambiara la masa del Sol?

## Parámetros modificables

- Masa.
- Radio.
- Densidad.
- Posición.
- Velocidad.
- Dirección.
- Rotación.
- Inclinación axial.
- Temperatura.
- Luminosidad.
- Excentricidad orbital.

Implementa un motor gravitacional educativo con:

- Gravedad newtoniana.
- Simulación de múltiples cuerpos.
- Integración numérica estable.
- Detección de colisiones.
- Predicción de trayectorias.
- Control del paso temporal.
- Pausa.
- Reinicio.
- Guardado de escenarios.
- Visualización de vectores.
- Visualización de fuerzas.
- Monitorización de energía y momento.

Mantén el laboratorio separado de la simulación
astronómica principal.

Explica las simplificaciones y limitaciones físicas.

---

# 18. CREADOR DE SISTEMAS SOLARES

Permite al usuario crear su propio sistema planetario.

Incluye:

- Crear estrellas.
- Crear planetas rocosos.
- Crear gigantes gaseosos.
- Crear lunas.
- Crear asteroides.
- Crear cometas.
- Crear sistemas binarios.
- Añadir anillos.
- Añadir atmósferas.
- Añadir océanos.
- Añadir continentes procedurales.
- Personalizar colores.
- Personalizar nombres.
- Configurar órbitas.

Permite visualizar:

- Zona habitable aproximada.
- Temperatura de equilibrio estimada.
- Estabilidad orbital aproximada.
- Riesgo de colisiones.
- Interacciones gravitacionales.
- Duración de años y días.
- Influencia de múltiples estrellas.

Permite guardar, exportar e importar sistemas mediante JSON.

Añade generación aleatoria mediante semillas reproducibles.

---

# 19. EXPLORACIÓN DESDE SUPERFICIES

Implementa una experiencia de aterrizaje y exploración.

Cuerpos iniciales:

- Tierra.
- Luna.
- Marte.
- Mercurio.
- Venus.
- Plutón.
- Titán.
- Europa.
- Encélado.
- Ío.

Características:

- Terreno tridimensional.
- Rocas procedurales.
- Montañas.
- Cráteres.
- Diferentes materiales.
- Horizonte realista.
- Gravedad correspondiente.
- Iluminación solar.
- Cielo según la atmósfera.
- Amaneceres.
- Atardeceres.
- Ciclos de día y noche.
- Indicador de coordenadas.
- Indicador de gravedad.
- Temperatura estimada.
- Presión atmosférica estimada.
- Exploración en primera persona.

Permite observar otros cuerpos celestes desde la superficie.

Ejemplos:

- Observar la Tierra desde la Luna.
- Observar Júpiter desde Europa.
- Observar Saturno desde Titán cuando las condiciones
  atmosféricas simuladas lo permitan.
- Observar Fobos y Deimos desde Marte.

En gigantes gaseosos implementa exploración atmosférica.

Identifica claramente los terrenos generados proceduralmente
y las reconstrucciones artísticas.

---

# 20. MODO ASTRONAUTA Y NAVE ESPACIAL

Implementa dos nuevos modos de exploración.

## Modo astronauta

- Movimiento en microgravedad.
- Inercia.
- Propulsores.
- Rotación libre.
- Indicadores de velocidad.
- Indicadores de distancia.
- Interfaz de casco opcional.
- Sonido ambiental simulado.
- Posibilidad de regresar automáticamente a la nave.

## Modo nave espacial

- Cámara en primera persona.
- Cámara en tercera persona.
- Cabina futurista.
- Panel de instrumentos.
- Radar.
- Velocímetro.
- Indicador de orientación.
- Selección de destino.
- Piloto automático.
- Control de aceleración.
- Frenado.
- Viaje orbital.
- Modo de vuelo asistido.
- Modo de vuelo con inercia.

Controles:

- W/A/S/D para movimiento.
- Mouse para orientación.
- Shift para acelerar.
- Ctrl para desacelerar.
- Espacio para ascender.
- C para descender.
- Q/E para rotación.
- F para enfocar.
- Escape para salir.

Evita conflictos entre controles de navegación y formularios.

---

# 21. SISTEMA DE VIAJES ESPACIALES

Permite viajar entre cualquier objeto disponible.

Antes de comenzar, mostrar:

- Origen.
- Destino.
- Distancia.
- Velocidad seleccionada.
- Tiempo estimado.
- Trayectoria.
- Tiempo de viaje de la luz.

Velocidades disponibles:

- Caminando.
- Automóvil.
- Avión comercial.
- Estación Espacial Internacional.
- Voyager 1.
- Parker Solar Probe.
- 1 % de la velocidad de la luz.
- 10 % de la velocidad de la luz.
- 50 % de la velocidad de la luz.
- 90 % de la velocidad de la luz.
- Velocidad de la luz como referencia educativa.
- Velocidades superlumínicas ficticias.

Implementa:

- Aceleración progresiva.
- Desaceleración.
- Efectos visuales de velocidad.
- Distorsión visual.
- Indicador de progreso.
- Distancia restante.
- Tiempo transcurrido.
- Cancelación del viaje.
- Salto instantáneo.
- Llegada cinematográfica.

Diferencia entre trayectorias físicas calculadas,
comparaciones de tiempo y viajes cinematográficos ficticios.

---

# 22. MISIONES ESPACIALES

Crea una sección dedicada a la exploración humana y robótica.

Incluye:

- Sputnik 1.
- Vostok 1.
- Apolo 11.
- Apolo 13.
- Voyager 1.
- Voyager 2.
- Pioneer 10.
- Pioneer 11.
- Cassini-Huygens.
- Galileo.
- New Horizons.
- Juno.
- Curiosity.
- Perseverance.
- Ingenuity.
- Hubble.
- James Webb.
- Parker Solar Probe.
- Estación Espacial Internacional.
- Misiones Artemis con información actualizada.

Cada misión debe incluir:

- Modelo tridimensional cuando esté disponible.
- Objetivo.
- Fecha de lanzamiento.
- Agencia espacial.
- Trayectoria.
- Línea temporal.
- Fotografías.
- Descubrimientos.
- Estado actualizado.
- Distancia a la Tierra.
- Animación del recorrido.

Permite seguir la trayectoria de una misión y reproducir
sus principales acontecimientos históricos.

---

# 23. EVENTOS ASTRONÓMICOS

Implementa un calendario astronómico interactivo.

Incluye:

- Eclipses solares.
- Eclipses lunares.
- Tránsitos planetarios.
- Conjunciones.
- Oposiciones.
- Alineaciones.
- Lluvias de meteoros.
- Paso de cometas.
- Equinoccios.
- Solsticios.
- Fases lunares.
- Acercamientos de asteroides.

Permite:

- Seleccionar una fecha.
- Buscar acontecimientos históricos.
- Consultar eventos futuros.
- Reproducir eventos.
- Observarlos desde el espacio.
- Observarlos desde una ubicación terrestre.
- Acelerar y ralentizar el tiempo.

Utiliza efemérides y fuentes verificadas.

Muestra la fecha de actualización de los datos.

---

# 24. OBSERVATORIO VIRTUAL

Crea una experiencia similar a un planetario digital.

Permite seleccionar una ubicación terrestre y observar
el cielo correspondiente.

Incluye:

- Constelaciones.
- Líneas de constelaciones.
- Nombres de estrellas.
- Planetas visibles.
- Fases lunares.
- Horizonte.
- Puntos cardinales.
- Coordenadas celestes.
- Magnitud aparente.
- Hora de salida y puesta de objetos.
- Indicador de contaminación lumínica aproximada.
- Vía Láctea.
- Simulación de telescopio.
- Campo de visión configurable.

Incluye las 88 constelaciones reconocidas oficialmente.

Añade diferentes modos de visualización:

- A simple vista.
- Binoculares.
- Telescopio.
- Infrarrojo.
- Ultravioleta.
- Rayos X.
- Radio.

Utiliza imágenes y datos correspondientes a cada espectro
cuando estén disponibles, indicando las representaciones simuladas.

Solicita permiso antes de utilizar la ubicación del dispositivo.

---

# 25. COMPARADOR AVANZADO

Amplía el comparador existente.

Permite comparar:

- Planetas.
- Lunas.
- Estrellas.
- Asteroides.
- Exoplanetas.
- Agujeros negros.
- Galaxias.

Características:

- Comparación tridimensional.
- Escala proporcional.
- Animaciones de tamaño.
- Comparación de masa.
- Comparación de volumen.
- Comparación de gravedad.
- Comparación de temperatura.
- Comparación de densidad.
- Comparación de luminosidad.
- Comparación de velocidades.
- Comparación de distancias.

Incluye experiencias como:

- ¿Cuántas Tierras equivalen al volumen del Sol?
- ¿Qué tan grande es Júpiter comparado con la Tierra?
- ¿Qué tamaño tiene nuestro Sol frente a una supergigante?
- ¿Qué tan pequeños somos frente a un agujero negro supermasivo?
- ¿Cuánto tardaríamos en recorrer una galaxia?

Permite seleccionar múltiples objetos simultáneamente.

---

# 26. EXPERIENCIAS EDUCATIVAS PERSONALIZADAS

Añade herramientas interactivas:

## Tu peso en otros planetas

- Introducir masa en kilogramos.
- Calcular el peso según la gravedad.
- Comparar resultados visualmente.
- Explicar la diferencia entre masa y peso.

## Tu edad en otros planetas

- Introducir fecha de nacimiento.
- Calcular años orbitales transcurridos.
- Mostrar próximos cumpleaños planetarios.

## El universo cuando naciste

- Introducir fecha, hora y lugar de nacimiento.
- Visualizar posiciones planetarias.
- Mostrar fase lunar.
- Mostrar cielo correspondiente.
- Mostrar posiciones de misiones espaciales disponibles.

## Velocidad de la luz

- Enviar un pulso luminoso.
- Seleccionar origen y destino.
- Visualizar su recorrido.
- Mostrar tiempo real y acelerado.
- Comparar diferentes distancias.

## Calculadora de saltos

- Configurar velocidad inicial de salto.
- Comparar altura y duración en diferentes mundos.
- Utilizar la gravedad correspondiente.
- Explicar las simplificaciones del cálculo.

---

# 27. ACADEMIA ORBITA Y GAMIFICACIÓN

Crea una sección educativa independiente.

Incluye:

- Cursos interactivos.
- Preguntas de selección múltiple.
- Retos de exploración.
- Misiones.
- Sistema de experiencia.
- Niveles.
- Insignias.
- Logros.
- Progreso.
- Estadísticas.
- Favoritos.
- Historial de descubrimientos.

Ejemplos de logros:

- Primer viaje espacial.
- Explorador lunar.
- Visitante de los ocho planetas.
- Explorador del sistema solar.
- Viajero interestelar.
- Explorador galáctico.
- Observador de eclipses.
- Maestro de la gravedad.
- Cazador de cometas.
- Testigo de una supernova.
- Explorador de agujeros negros.
- Arquitecto de sistemas planetarios.
- Explorador del universo.

Implementa tres niveles educativos:

- Principiante.
- Intermedio.
- Avanzado.

Guarda inicialmente el progreso mediante IndexedDB
o almacenamiento local.

---

# 28. ASISTENTE INTELIGENTE

Añade un asistente opcional llamado ORION.

Debe conocer el contexto del objeto seleccionado.

Ejemplos de preguntas:

- ¿Por qué Saturno tiene anillos?
- ¿Podríamos vivir en Marte?
- ¿Qué pasaría si desapareciera la Luna?
- ¿Cuánto tardaría en llegar a Andrómeda?
- ¿Cómo se forma un agujero negro?
- ¿Qué estoy observando actualmente?

Debe permitir:

- Respuestas contextuales.
- Explicaciones sencillas.
- Explicaciones avanzadas.
- Recomendaciones de objetos.
- Navegación hacia objetos mencionados.
- Narración opcional.

Integra el asistente mediante un adaptador desacoplado.

Mantén las claves de API exclusivamente en el servidor.

No dependas de servicios de pago para que la aplicación
principal pueda funcionar.

Si no existen credenciales configuradas, utiliza una base
de conocimiento local y preguntas frecuentes identificadas
como contenido predefinido.

No simules respuestas de una IA inexistente.

---

# 29. MODO CINEMATOGRÁFICO Y FOTOGRAFÍA

Implementa:

- Ocultar interfaz mediante H.
- Pantalla completa.
- Cámara libre.
- Recorridos automáticos.
- Órbitas cinematográficas.
- Guardado de posiciones de cámara.
- Transiciones entre posiciones.
- Control de exposición.
- Control de campo de visión.
- Control de profundidad de campo.
- Control de bloom.
- Capturas sin interfaz.
- Exportación de imágenes en alta resolución.
- Grabación de recorridos cuando sea compatible.
- Modo protector de pantalla.

Permite crear recorridos personalizados seleccionando
distintos objetos y tiempos de permanencia.

Incluye recorridos predefinidos:

- Los ocho planetas.
- Las lunas más interesantes.
- Viaje al centro de la galaxia.
- Los mundos más extremos.
- El nacimiento de las estrellas.
- Un viaje hasta Andrómeda.
- Desde la Tierra hasta el universo observable.

---

# 30. EXPERIENCIA SONORA

Implementa:

- Música ambiental espacial.
- Ambientes sonoros por categoría.
- Sonidos de interacción.
- Sonidos de viaje.
- Sonificación de datos científicos.
- Narración educativa opcional.
- Transiciones de audio suaves.
- Control independiente de volumen.
- Preferencias persistentes.

El sonido estará desactivado inicialmente.

Utiliza recursos propios o con licencias compatibles.

Identifica los efectos artísticos y las sonificaciones
de datos reales.

---

# 31. NUEVA ORGANIZACIÓN DE LA INTERFAZ

Reorganiza el menú lateral para soportar todas las nuevas
funcionalidades sin saturar la pantalla.

## Exploración

- Inicio.
- Sistema solar.
- Planetas.
- Satélites naturales.
- Asteroides.
- Cometas.
- Estrellas.
- Exoplanetas.
- Nebulosas.
- Galaxias.
- Agujeros negros.
- Universo observable.

## Experiencias

- Viajes espaciales.
- Modo astronauta.
- Nave espacial.
- Exploración de superficies.
- Eventos cósmicos.
- Historia del universo.
- Observatorio.
- Modo cinematográfico.

## Ciencia

- Laboratorio.
- Creador de sistemas.
- Comparador.
- Misiones espaciales.
- Calendario astronómico.
- Misterios del universo.

## Aprendizaje

- Academia ORBITA.
- Retos.
- Logros.
- Asistente ORION.

## Personal

- Favoritos.
- Historial.
- Sistemas guardados.
- Capturas.
- Configuración.

Implementa:

- Menús desplegables.
- Categorías plegables.
- Buscador global.
- Acceso rápido.
- Breadcrumbs de navegación.
- Tooltips.
- Historial de objetos visitados.
- Botón para regresar.
- Tutorial interactivo inicial.
- Estados de carga.
- Gestión de errores.
- Notificaciones discretas.

El menú debe adaptarse a escritorio y dispositivos móviles.

---

# 32. BUSCADOR GLOBAL

Implementa un buscador tipo Command Palette.

Atajo:

Ctrl + K o Cmd + K.

Permite buscar:

- Planetas.
- Lunas.
- Estrellas.
- Galaxias.
- Nebulosas.
- Exoplanetas.
- Misiones.
- Fenómenos.
- Herramientas.
- Configuraciones.

Características:

- Autocompletado.
- Búsqueda aproximada.
- Tolerancia a errores ortográficos.
- Sinónimos.
- Resultados agrupados.
- Miniaturas.
- Navegación por teclado.
- Búsquedas recientes.
- Distancia al objeto.
- Acciones rápidas.

---

# 33. ENLACES COMPARTIBLES

Implementa rutas para acceder directamente a objetos
y experiencias.

Ejemplos:

/explorar/tierra
/explorar/saturno
/explorar/europa
/estrellas/betelgeuse
/exoplanetas/trappist-1e
/galaxias/andromeda
/nebulosas/orion
/agujeros-negros/sagitario-a
/eventos/supernova
/laboratorio
/academia
/observatorio
/historia-del-universo

Al acceder mediante una URL:

- Cargar los recursos necesarios.
- Enfocar el objeto correspondiente.
- Abrir su panel informativo.
- Restaurar la cámara cuando existan parámetros válidos.

Permite compartir:

- Objeto seleccionado.
- Fecha simulada.
- Posición de cámara.
- Configuración de visualización.
- Escenario del laboratorio.

Configura correctamente las rutas para el despliegue en Vercel.

---

# 34. ARQUITECTURA Y MOTOR DE SIMULACIÓN

Mantén las tecnologías existentes cuando sean adecuadas.

Considera las siguientes herramientas según las necesidades:

- React.
- TypeScript.
- Three.js.
- React Three Fiber.
- Drei.
- Zustand.
- GLSL.
- Web Workers.
- WebAssembly cuando aporte beneficios medibles.
- IndexedDB.
- TanStack Query.
- Zod.
- GSAP.
- Framer Motion.
- Vitest.
- Playwright.

No instales dependencias innecesarias.

Organiza el proyecto mediante módulos independientes.

Estructura orientativa:

src/
core/
astronomy/
physics/
simulation/
coordinates/
camera/
renderer/
resources/
audio/
time/
performance/

features/
solar-system/
stars/
exoplanets/
galaxies/
nebulae/
black-holes/
cosmic-events/
universe/
laboratory/
planet-creator/
surface-explorer/
spacecraft/
observatory/
missions/
timeline/
academy/
assistant/

components/
ui/
navigation/
panels/
controls/
charts/
overlays/

shaders/
sun/
planets/
atmosphere/
stars/
galaxies/
nebulae/
black-holes/
postprocessing/

data/
catalogs/
planets/
moons/
stars/
missions/
scientific-sources/

workers/
services/
stores/
hooks/
types/
utils/
tests/

Adapta esta estructura a la arquitectura actual.

Evita una migración masiva si existe una organización
que pueda evolucionar correctamente.

Implementa un modelo de datos común para cuerpos celestes.

Cada objeto debe tener:

- Identificador único.
- Nombre.
- Tipo.
- Categoría.
- Cuerpo padre.
- Coordenadas.
- Propiedades físicas.
- Propiedades orbitales.
- Propiedades visuales.
- Recursos gráficos.
- Información científica.
- Fuentes.
- Fecha de actualización.
- Nivel de certeza científica.

Separa el motor físico de la representación gráfica.

Evita utilizar actualizaciones de estado de React
para cada fotograma de la simulación.

---

# 35. RENDIMIENTO Y OPTIMIZACIÓN

El rendimiento es un requisito fundamental.

No cargues todos los objetos del universo al iniciar.

Implementa:

- Lazy loading.
- Code splitting.
- Dynamic imports.
- InstancedMesh.
- BufferGeometry.
- Object pooling.
- Frustum culling.
- Occlusion culling cuando sea viable.
- Level of Detail.
- Adaptive DPR.
- Floating origin.
- Spatial partitioning.
- Octrees cuando correspondan.
- Texturas KTX2.
- Compresión Draco o Meshopt.
- Mipmaps.
- Caché de recursos.
- Web Workers.
- Generación procedural determinista.
- Presupuestos de memoria.
- Liberación de recursos GPU.
- Gestión de pérdida del contexto WebGL.
- Carga por proximidad.
- Cancelación de cargas innecesarias.
- Reducción de trabajo en pestañas inactivas.

Define niveles gráficos:

- Automático.
- Muy bajo.
- Bajo.
- Medio.
- Alto.
- Ultra.
- Cinematográfico.

El modo automático debe medir el rendimiento real
y ajustar los efectos progresivamente.

Objetivos orientativos:

- 60 FPS o más en equipos compatibles.
- 30 FPS estables en móviles compatibles.
- Tiempo de carga inicial reducido.
- Evitar bloqueos prolongados del hilo principal.
- Evitar crecimiento continuo de memoria.
- Evitar descargas innecesarias de recursos de alta resolución.

Implementa un panel de diagnóstico activable mediante F3
o desde configuración.

Mostrar:

- FPS.
- Frametime.
- Draw calls.
- Triángulos.
- Geometrías.
- Texturas.
- Memoria estimada.
- Resolución interna.
- DPR.
- Objetos activos.
- Nivel de detalle actual.
- Tiempo de simulación.
- Tiempo de renderizado.

Las cifras deben ser mediciones reales cuando estén disponibles.

---

# 36. FUENTES CIENTÍFICAS Y RECURSOS

Prioriza fuentes oficiales y científicas.

Considera:

- NASA.
- ESA.
- JPL Horizons.
- NASA Exoplanet Archive.
- NASA Open APIs.
- NASA Scientific Visualization Studio.
- Gaia Archive.
- SIMBAD.
- ESA Hubble.
- James Webb Space Telescope.
- Minor Planet Center.
- USGS Astrogeology.
- CelesTrak.
- Solar System Scope.
- Wikimedia Commons.

Verifica disponibilidad, licencias, atribuciones y restricciones
antes de integrar cualquier recurso.

No dependas exclusivamente de URLs externas para texturas
esenciales.

Implementa almacenamiento local o caché cuando esté permitido.

Utiliza datos científicos reales en las simulaciones
que se presenten como precisas.

Etiqueta los contenidos mediante las siguientes categorías:

- Datos observacionales.
- Datos calculados.
- Estimación científica.
- Reconstrucción artística.
- Generación procedural.
- Hipótesis.
- Ciencia ficción.

---

# 37. DISEÑO RESPONSIVE Y ACCESIBILIDAD

La aplicación debe funcionar correctamente en:

- Computadores de escritorio.
- Portátiles.
- Tablets.
- Celulares.

Implementa:

- Controles táctiles.
- Zoom mediante gestos.
- Rotación mediante arrastre.
- Paneles inferiores adaptativos.
- Menús móviles.
- Navegación por teclado.
- Contraste adecuado.
- Compatibilidad con lectores de pantalla.
- Movimiento reducido.
- Tamaño de fuente configurable.
- Alternativa informativa para dispositivos sin WebGL.
- Traducción completa al español e inglés.

Evita que las funcionalidades fundamentales dependan
exclusivamente del hover.

---

# 38. FUNCIONALIDADES AVANZADAS ADICIONALES

Una vez estabilizadas las funcionalidades principales,
implementa progresivamente las siguientes extensiones.

## Multijugador

- Crear salas privadas.
- Unirse mediante código.
- Explorar con amigos.
- Visualizar posiciones compartidas.
- Seguir la cámara de otro usuario.
- Compartir objetos seleccionados.
- Sincronizar una simulación.
- Modo profesor y estudiantes.

Utiliza WebSockets y una arquitectura de servidor compatible
con conexiones persistentes.

## Realidad virtual

- Compatibilidad WebXR donde esté disponible.
- Exploración inmersiva.
- Controles de movimiento.
- Escala configurable.
- Interacciones adaptadas.

## Realidad aumentada

- Colocar el sistema solar sobre una superficie.
- Ajustar tamaños.
- Observar planetas desde diferentes ángulos.
- Comparar cuerpos celestes en el entorno físico.

## Mandos

- Compatibilidad con Gamepad API.
- Controles configurables.
- Navegación mediante joystick.
- Control de aceleración.
- Vibración cuando sea compatible.

## Aplicación instalable

- PWA.
- Pantalla de inicio.
- Iconos personalizados.
- Caché controlada.
- Funcionamiento parcial sin conexión.
- Gestión de actualizaciones.

Estas extensiones deben permanecer desacopladas del núcleo
para evitar afectar la experiencia principal.

---

# 39. PRUEBAS Y CONTROL DE CALIDAD

Implementa pruebas para:

- Cálculos orbitales.
- Conversión de unidades.
- Posiciones astronómicas.
- Escalas.
- Gravedad.
- Simulación temporal.
- Transiciones de cámara.
- Selección de objetos.
- Buscador.
- Favoritos.
- Guardado de preferencias.
- Importación y exportación.
- Navegación.
- Carga de recursos.
- Comportamiento responsive.

Utiliza pruebas unitarias, de integración y end-to-end.

Realiza pruebas visuales en resoluciones:

- 1920 × 1080.
- 1366 × 768.
- 1280 × 720.
- 1024 × 768.
- 768 × 1024.
- 390 × 844.
- 360 × 800.

Comprueba:

- Ausencia de errores de consola.
- Ausencia de errores de TypeScript.
- Ausencia de recursos esenciales rotos.
- Ausencia de superposición de paneles.
- Comportamiento correcto de la cámara.
- Rendimiento después de múltiples viajes.
- Liberación de memoria al cambiar de escena.
- Compatibilidad entre navegadores disponibles.

No inventes resultados de pruebas que no hayas ejecutado.

---

# 40. PLAN DE IMPLEMENTACIÓN

Organiza el desarrollo mediante las siguientes versiones.

## VERSIÓN 1.1 — Estabilización

- Auditoría del proyecto existente.
- Correcciones visuales.
- Mejoras del Sol.
- Etiquetas.
- Órbitas.
- Cámara.
- Fondos.
- Rendimiento.
- Correcciones responsive.

## VERSIÓN 1.2 — Realismo planetario

- Nuevas texturas.
- Shaders.
- Atmósferas.
- Relieves.
- Anillos.
- Nubes.
- Iluminación.
- Satélites naturales.

## VERSIÓN 1.3 — Expansión del sistema solar

- Planetas enanos.
- Asteroides.
- Cometas.
- Objetos interestelares.
- Cinturón de Kuiper.
- Nube de Oort.
- Magnetosferas.
- Misiones espaciales.

## VERSIÓN 1.4 — Experiencia de usuario

- Nueva navegación.
- Buscador global.
- Historial.
- Favoritos.
- Tutorial.
- Enlaces compartibles.
- Modo fotografía.
- Modo cinematográfico.

## VERSIÓN 1.5 — Motor del universo

- Escalas astronómicas.
- Floating origin.
- Coordenadas jerárquicas.
- Streaming de recursos.
- Generación procedural.
- Catálogos de estrellas.

## VERSIÓN 2.0 — Exploración interestelar

- Estrellas.
- Sistemas estelares.
- Exoplanetas.
- Nebulosas.
- Galaxias.
- Viajes interestelares.
- Universo observable.

## VERSIÓN 2.1 — Fenómenos extremos

- Agujeros negros.
- Supernovas.
- Púlsares.
- Magnetares.
- Cuásares.
- Ondas gravitacionales.
- Colisiones galácticas.

## VERSIÓN 2.2 — Laboratorio

- Simulación gravitacional.
- Escenarios hipotéticos.
- Creador de sistemas.
- Simulación de colisiones.
- Exportación e importación.

## VERSIÓN 2.3 — Exploración inmersiva

- Superficies planetarias.
- Modo astronauta.
- Nave espacial.
- Viajes avanzados.
- Observatorio virtual.

## VERSIÓN 2.4 — Educación

- Academia.
- Gamificación.
- Historia del universo.
- Misterios del universo.
- Evolución estelar.
- Comparador avanzado.
- Experiencias personalizadas.

## VERSIÓN 2.5 — Inteligencia artificial

- Asistente ORION.
- Preguntas contextuales.
- Narración.
- Recomendaciones.
- Navegación inteligente.

## VERSIÓN 3.0 — Experiencias avanzadas

- Multijugador.
- Realidad virtual.
- Realidad aumentada.
- Compatibilidad con mandos.
- PWA.
- Experiencias colaborativas.

---

# 41. METODOLOGÍA DE TRABAJO

Para cada versión:

1. Analiza las funcionalidades relacionadas.
2. Identifica los archivos afectados.
3. Define una estrategia técnica.
4. Implementa los cambios.
5. Ejecuta las pruebas.
6. Ejecuta el build de producción.
7. Comprueba visualmente la aplicación.
8. Corrige los errores encontrados.
9. Compara el rendimiento antes y después.
10. Actualiza la documentación.
11. Registra el progreso en ROADMAP.md.
12. Continúa con la siguiente funcionalidad.

No intentes implementar todas las funcionalidades en
un único componente o en una única modificación masiva.

Trabaja por módulos y entregas funcionales.

Si alcanzas el límite de contexto, deja documentado:

- Qué funcionalidades están terminadas.
- Qué funcionalidades están parcialmente implementadas.
- Qué funcionalidades siguen pendientes.
- Qué archivos fueron modificados.
- Qué errores existen.
- Qué pruebas fueron ejecutadas.
- Cuál es el siguiente paso exacto.

Crea un archivo DEVELOPMENT_CONTEXT.md que permita continuar
el desarrollo en una nueva conversación sin perder el contexto.

No solicites confirmación para cada modificación rutinaria.

No publiques cambios en producción, no realices compras
ni contrates servicios externos sin autorización.

---

# 42. RESULTADO FINAL ESPERADO

Quiero que ORBITA sea una experiencia que despierte
la curiosidad y el deseo de explorar.

Quiero poder comenzar observando la Tierra desde el espacio,
acercarme a sus ciudades, viajar hasta la Luna, atravesar los
anillos de Saturno, observar las tormentas de Júpiter y
presenciar una erupción solar.

Después quiero poder abandonar el sistema solar,
viajar hasta Próxima Centauri, explorar exoplanetas,
atravesar nebulosas, observar el nacimiento de estrellas,
orbitar agujeros negros y contemplar una supernova.

Quiero alejar la cámara hasta apreciar nuestra galaxia,
viajar hacia Andrómeda y continuar alejándome hasta visualizar
la estructura del universo observable.

También quiero experimentar con las leyes de la física,
crear sistemas solares, modificar órbitas, aprender astronomía
y descubrir fenómenos que normalmente serían imposibles
de observar durante una vida humana.

Cada transición debe transmitir escala.

Cada objeto debe tener detalles únicos.

Cada interacción debe sentirse natural.

Cada experiencia debe tener valor educativo.

La aplicación debe combinar la belleza visual de una producción
cinematográfica, la profundidad de un simulador científico
y la facilidad de uso de una aplicación moderna.

La prioridad es la calidad, estabilidad, inmersión,
rendimiento y precisión científica.

Comienza ahora analizando el proyecto actual, documentando
su estado e implementando la versión 1.1.

Continúa progresivamente con las siguientes versiones,
manteniendo el seguimiento de todas las funcionalidades
solicitadas hasta completar el proyecto.
