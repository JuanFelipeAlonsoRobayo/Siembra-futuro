# DOC-01 — Trazabilidad requisito → código → prueba en la RTM

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho (2026-12-06) |
| Prioridad | SHOULD |
| Responsable | — |
| Trazabilidad | `docs/specs/rtm.csv`, skill `spec-rtm-auditor` |
| Depende de | CAL-02, CAL-04 |

## Descripción
Extender la RTM con columnas `modulo`, `endpoint` y `prueba`.

## Criterios de aceptación
- [x] Cada RF/NFR tiene módulo, endpoint y prueba
- [x] `spec-rtm-auditor` → PASS (columnas E1 intactas: `req_id,tipo,bounded_context,resumen,archivo_feature,escenarios,estado_validacion`)

## Tareas
- [x] Actualizar RTM vía la skill (columnas `modulo`, `endpoint`, `prueba` agregadas al final)

## Evidencia
- Prompt / herramienta IA: `docs/specs/rtm.csv` extendida con `modulo,endpoint,prueba`; CSV validado (11 filas × 10 columnas) y sin cambios en las columnas que consume `spec-rtm-auditor`.
- Revisión humana: pendiente de firma del equipo.
- Commits / PR: pendiente de commit en la rama `entregable-2`.

## Notas de alcance
- RF-01..RF-06 trazan a endpoints y pruebas de integración/unidad existentes.
- NFR-01, NFR-02 y NFR-03 trazan a su endpoint y quedan marcados `PENDIENTE CAL-07` porque los scripts k6 aún no existen (el escenario BDD está definido, sin step definitions de carga).
- NFR-04 traza a `tests/integration/preparacion.test.ts`; el circuit breaker con fallback de IMP-05 está recortado a COULD.
- NFR-05 traza a `tests/integration/esquema-sin-pii.test.ts`, `tests/unit/normativa-tramites/determinismo.test.ts` y `tests/bdd/pasos/nfrs.steps.ts`.
