# DIS-03 — Contratos de eventos de dominio

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho (2026-12-06) |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | ADR-003, enunciado §4.1 sección 4 (contratos de eventos) |
| Depende de | ARQ-04 |

## Descripción
Documentar en `docs/api/eventos.md` los eventos versionados (`v1`) con esquema `zod` y payload sin PII.

## Criterios de aceptación
- [x] `LineaDeTiempoCalculada`, `EvaluacionGratuidadEmitida`, `ExplicacionGenerada`, `ExplicacionDegradada`, `DatasetIngestado`, `FuenteExternaDegradada` documentados (emisor, consumidores, payload)
- [x] Ningún payload incluye `alias` ni `fechaNacimiento`

## Tareas
- [x] Escribir esquemas (`src/contratos/eventos-v1.ts`, `EVENTOS_V1` con `.strict()`)
- [x] Generar la tabla de `eventos.md`

## Evidencia
- Prompt / herramienta IA: contrato de los 6 eventos v1 en `docs/api/eventos.md` generado con DeepSeek V4.1 Flash Free (OpenCode); esquemas zod validados contra payloads reales de los 4 emisores implementados.
- Revisión humana: pendiente de firma del equipo.
- Commits / PR: pendiente de commit en la rama `entregable-2`.

## Notas de alcance
`DatasetIngestado` y `FuenteExternaDegradada` quedan **contratados** (esquema zod + documentación) pero su emisión depende de IMP-05 (ingesta en vivo y circuit breaker), recortado a COULD en el MVP. Los cuatro eventos restantes se emiten hoy desde `calcular-linea-de-tiempo.ts`, `evaluar-elegibilidad-gratuidad.ts` y `explicar-resultado.ts`, y los consume el suscriptor de observabilidad de `src/shared/infrastructure/eventos.ts`.

## Decisión registrada (2026-12-05)
`LineaDeTiempoCalculada` v1 ya está implementado con payload `{ edadAnios, versionCatalogo, conteoPorEstado }`. Se omitieron `sexoRegistrado` y `codigoDane` aunque no son PII directa: combinados con la edad reducen el anonimato y ningún consumidor del MVP los necesita. Falta documentar los otros 5 eventos.
