# CAL-05 — Prueba de esquema sin PII

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | NFR-05, Ley 1581 de 2012 |
| Depende de | DIS-01 |

## Descripción
Consulta automática a `information_schema` que verifica la ausencia de columnas prohibidas.

## Criterios de aceptación
- [ ] 0 columnas con nombres como `nuip`, `tarjeta_identidad`, `cedula`, `documento`, `nombre_completo`, `alias`, `fecha_nacimiento`
- [ ] Prueba incluida en `npm run test:integration`

## Tareas
- [ ] Escribir prueba

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
