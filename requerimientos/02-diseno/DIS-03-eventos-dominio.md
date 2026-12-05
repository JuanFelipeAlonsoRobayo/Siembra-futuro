# DIS-03 — Contratos de eventos de dominio

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | ADR-003, enunciado §4.1 sección 4 (contratos de eventos) |
| Depende de | ARQ-04 |

## Descripción
Documentar en `docs/api/eventos.md` los eventos versionados (`v1`) con esquema `zod` y payload sin PII.

## Criterios de aceptación
- [ ] `LineaDeTiempoCalculada`, `EvaluacionGratuidadEmitida`, `ExplicacionGenerada`, `ExplicacionDegradada`, `DatasetIngestado`, `FuenteExternaDegradada` documentados (emisor, consumidores, payload)
- [ ] Ningún payload incluye `alias` ni `fechaNacimiento`

## Tareas
- [ ] Escribir esquemas
- [ ] Generar la tabla de `eventos.md`

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
