# Registro de cambios

## 1.1.0: en desarrollo

### Parte 5. Fondo y vista general (2026-12-22)
- La vista general muestra los ocho planetas en cualquier pantalla, sin que los paneles los tapen, y se reajusta sola hasta que se mueve la cámara.
- Vía Láctea y nebulosas reales, con datos de Gaia y del mapa de hidrógeno. Antes las nebulosas eran inventadas.
- 41 411 estrellas de catálogo, más nítidas y ordenadas por brillo. Ya no se desplazan al moverse por el sistema solar ni parpadean.
- Polvo cercano más fino, sin saltos al alejarse y sin motas delante del planeta enfocado.
- Un punto de color señala los planetas diminutos. Señalar un planeta en la barra inferior lo resalta en la escena.
- Vistos de lejos, los planetas situados entre la cámara y el Sol ya no son discos negros.
- En la escala real, la vista general llega hasta Neptuno, y el destello del Sol y el cinturón de asteroides ya no tapan las órbitas interiores.

### Parte 4. Etiquetas (2026-12-22)
- Los nombres ya no quedan bajo los paneles, cortados por el borde ni unos sobre otros.
- Fondo discreto, más contraste y tamaño según la distancia.
- El cuerpo seleccionado muestra su nombre, destacado, cuando se ve pequeño.
- Menú «Nombres»: cuatro tamaños, fondo opcional y ocultar por categorías o uno a uno.
- Corregido: al señalar un nombre con el ratón no aparecía la tarjeta informativa.
- En pantallas bajas, los botones del menú lateral se encogen para no tapar la barra de tiempo.

### Parte 3. Órbitas (2026-12-22)
- Líneas suaves, sin escalones, en todas las calidades.
- Las órbitas secundarias son más tenues, y la seleccionada o señalada, más gruesa y brillante.
- Flechas que indican el sentido del movimiento.
- Menú «Órbitas»: perihelio y afelio, inclinación sobre la eclíptica, recorrido anterior y trayectoria futura discontinua, de 30 días a una órbita.
- Perihelio, afelio e inclinación orbital en la ficha de cada cuerpo.

### Parte 2. Sol (2026-12-22)
- El resplandor ya no tapa Mercurio, Venus, la Tierra ni Marte en la vista general.
- La exposición baja cuando el Sol ocupa la imagen y se recupera al apartarse.
- Superficie nueva con gránulos, filamentos, manchas y fáculas; de lejos, una estrella blanca y cálida.
- Erupciones ocasionales con arcos y material expulsado. Distorsión térmica junto al borde.
- Destello de lente más corto.

### Parte 1. Auditoría (2026-12-22)
- Revisión en 7 resoluciones y mediciones de partida.
- Nuevos documentos: `ROADMAP`, `ARCHITECTURE`, `PERFORMANCE`, `SCIENTIFIC_SOURCES`, `DEVELOPMENT_CONTEXT` y este registro.
- Sin cambios en la aplicación.

## 1.0.0: 2026-12-22

Primera versión completa, conservada en la rama `v1`.

- Sistema solar en 3D con posiciones calculadas para cada fecha y tres escalas.
- Fichas bilingües, buscador, favoritos, control del tiempo y minimapa.
- Viaje espacial, recorrido guiado, rayos X, comparador, cámara libre, peso, velocidad de la luz y alineaciones.
- Sonido sintetizado y narración opcionales.
- Cinco opciones de calidad, movimiento reducido y versión en texto sin WebGL.
