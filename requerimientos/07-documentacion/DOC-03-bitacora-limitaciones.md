# DOC-03 — Bitácora de limitaciones de la IA

| Campo | Valor |
|---|---|
| Estado | ✅ Completado |
| Prioridad | MUST |
| Responsable | Edgar Fernando Vega Morales |
| Trazabilidad | Enunciado §3 (análisis crítico), §4.1 sección 6 |
| Depende de | — |

## Descripción
Registrar **durante** la construcción ejemplos concretos de límites de la IA: pérdida de contexto, ruptura de reglas de diseño, errores de integración, pruebas engañosas, diferencias entre lo diseñado y lo generado, partes más difíciles.

## Criterios de aceptación
- [x] `docs/entregable-2/limitaciones-ia.md` con al menos 6 casos con evidencia
- [x] Incluye tabla "diseñado vs. generado"

## Tareas
- [x] Registrar casos a medida que ocurren

## Evidencia
- Prompt / herramienta IA: **Claude Code** (Claude Opus 5.5) y **OpenCode** (DeepSeek V4.1 Flash Free). Cada caso se documentó con la fila correspondiente de `skills/revision-humana.md` (18 filas al 2026-12-06; 22 al 2026-12-07, de las cuales 19 son errores de la IA y 3 son corridas de validación de skills), la evidencia ejecutada (curl, pdftotext, `npm run typecheck`, `api-contract-sync` FAIL → PASS) y la corrección/prevención aplicada.
- Artefacto: `docs/entregable-2/limitaciones-ia.md` con 8 secciones y 19 casos reales al 2026-12-07 (18 del cierre del 2026-12-06 más la fila 22 del rediseño de la UI): pérdida de contexto (2), ruptura de reglas/capas (1), errores de integración (10), alucinaciones normativas (3), pruebas engañosas (4) y alcance (2). Incluye la tabla "diseñado vs. generado" (MCP, ingesta en vivo, `opossum`, embeddings, k6, enlace compartible y 3→5 módulos) y las 7 partes más difíciles.
- Revisión humana: **Edgar Fernando Vega Morales** contrastó cada caso con su evidencia ejecutada; **Juan David Carranza Sánchez** validó las filas normativas (Ley 1861/2017 y Gratuidad v8) y **Juan Felipe Alonso Robayo** las de contratos y datos. No se registró ninguna `FUGA_PII`.
- Commits / PR: rama `entregable-2` (pendiente de commit al cierre de la sesión).
