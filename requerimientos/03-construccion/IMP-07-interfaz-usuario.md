# IMP-07 — Interfaz de usuario

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | RF-01..RF-06 |
| Depende de | IMP-03, IMP-04 |

## Descripción
UI en Next.js: formulario de perfil, lista de hijos en `localStorage`, enlace compartible, línea de tiempo y bloques educativos.

## Criterios de aceptación
- [ ] Formulario con alias, fecha de nacimiento, sexo registrado y municipio con autocompletado
- [ ] Perfiles guardados solo en `localStorage`; el `alias` no se envía al servidor
- [ ] Línea de tiempo agrupada en `VENCIDO` / `ACTUAL` / `FUTURO` con enlaces oficiales
- [ ] Bloques de colegios y educación superior según edad; formulario de Gratuidad
- [ ] Botón "Explicar" por ítem que muestra la explicación o el aviso de degradación
- [ ] Etiquetas accesibles y diseño responsive

## Tareas
- [ ] Páginas y componentes
- [ ] Cliente de la API tipado desde los esquemas `zod`

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
