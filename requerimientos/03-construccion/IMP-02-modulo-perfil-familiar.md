# IMP-02 — Módulo `perfil-familiar` (RF-01)

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | RF-01, NFR-05, `tramites-normativos.feature` @RF-01 |
| Depende de | IMP-01, DIS-01 |

## Descripción
Objetos de valor `FechaNacimiento`, `SexoRegistrado`, `CodigoDane` (normalización `LPAD(…,5,'0')` y validación contra catálogo) y validación estricta de entrada que rechaza campos desconocidos o con forma de documento.

## Criterios de aceptación
- [x] Rechaza `fechaNacimiento` futura y mayor a 30 años
- [x] `"5001"` → `"05001"`; código inexistente → `MUNICIPIO_INEXISTENTE`
- [x] Entrada con campos extra (p. ej. `nuip`) → `PII_PROHIBIDA`
- [x] Escenarios @RF-01 en verde

## Tareas
- [x] Implementar VOs y casos de uso
- [x] Pruebas unitarias

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:

## Evidencia (2026-12-05)
- Los 3 escenarios @RF-01 pasan como pruebas Vitest (unitarias y de integración contra PostgreSQL) con las fechas exactas del `.feature`; su ejecución con Cucumber queda en CAL-02.
- `tests/unit/perfil-familiar/*.test.ts`, `tests/integration/linea-de-tiempo.test.ts`, `tests/integration/municipios.test.ts`.
- `validarAlias` vive en el dominio y se usa solo en el cliente: el servidor rechaza `alias` con `PII_PROHIBIDA`.
