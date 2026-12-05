# IMP-07 — Interfaz de usuario

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho (sin enlace compartible) |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | RF-01..RF-06 |
| Depende de | IMP-03, IMP-04 |

## Descripción
UI en Next.js: formulario de perfil, lista de hijos en `localStorage`, enlace compartible, línea de tiempo y bloques educativos.

## Criterios de aceptación
- [x] Formulario con alias, fecha de nacimiento, sexo registrado y municipio con autocompletado
- [x] Perfiles guardados solo en `localStorage`; el `alias` no se envía al servidor
- [x] Línea de tiempo agrupada en `VENCIDO` / `ACTUAL` / `FUTURO` con enlaces oficiales
- [x] Bloques de colegios y educación superior según edad; formulario de Gratuidad
- [x] Botón "Explicar" por ítem que muestra la explicación o el aviso de degradación
- [x] Etiquetas accesibles y diseño responsive

## Tareas
- [x] Páginas y componentes
- [x] Cliente de la API tipado desde los esquemas `zod`

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:

## Evidencia (2026-12-05)
- `src/app/_ui/`: perfiles en `localStorage` (`useSyncExternalStore`), formulario con autocompletado de municipio, línea de tiempo por estado, colegios paginados con fuente y fecha de corte, programas con filtros y destacados, formulario de Gratuidad y botón "Explicar".
- Cliente tipado (`cliente-api.ts`) que valida cada respuesta con los esquemas zod de `src/contratos`.
- Recorrido del guion de demostración (mvp.md §6, pasos 2–7) automatizado con Playwright sobre Microsoft Edge contra `docker compose`: todos los resultados esperados; 34 peticiones a la API y **0 con el alias**; sin errores de consola salvo el 400 esperado de la fecha futura; vista móvil de 390 px revisada.
- Fuera de alcance por privacidad: el "enlace compartible" de la descripción pondría la fecha de nacimiento en la URL; no se construyó (no está en mvp.md F1–F6).
