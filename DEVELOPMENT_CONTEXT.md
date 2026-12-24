# Contexto para continuar

Punto de entrada para una conversación nueva.

## Qué leer, por orden

1. `CLAUDE.md` (reglas de trabajo: secciones 17 y 18) y `CLAUDE2.md` (requisitos de la versión 2, que mandan).
2. `SESION.md`: estado actual, decisiones, notas de trabajo y **siguiente paso exacto**.
3. `ROADMAP.md`: qué está hecho, a medias y pendiente, y los problemas A1–A10.
4. Según la tarea: `ARCHITECTURE.md`, `PERFORMANCE.md` y `SCIENTIFIC_SOURCES.md`.

## Reglas que no se pueden olvidar

- `git add`, `commit` y `push` los hace Claude al terminar cada parte: el usuario como autor y Claude como coautor (ver `CLAUDE.md`, sección 18).
- Al terminar cada parte: actualizar `SESION.md` y `ROADMAP.md`, avisar y seguir con la siguiente (orden del usuario del 24-12-2026).
- **Vercel publica `main`:** cada `push` llega a la web pública. Cada parte debe quedar funcional.
- Servicios externos, compras y publicaciones: siempre con permiso del usuario.

## Comprobaciones antes de dar una parte por terminada

```bash
npx tsc -b
npx vitest run
npx vite build
```

Además, revisar en el navegador las 7 resoluciones de `CLAUDE2.md` §39, la consola y el rendimiento frente a `PERFORMANCE.md`.

El estado detallado se guarda solo en `SESION.md`, para no tener dos versiones distintas.
