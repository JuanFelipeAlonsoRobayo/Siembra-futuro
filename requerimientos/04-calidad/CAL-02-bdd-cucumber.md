# CAL-02 — Ejecutar los 25 escenarios Gherkin existentes

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | `docs/specs/features/*.feature`, RTM |
| Depende de | IMP-03, IMP-04, IMP-06 |

## Descripción
Los `.feature` del E1 se ejecutan como pruebas con Cucumber-js. No se modifican sin pasar por `ddd-to-bdd-impact`.

## Criterios de aceptación
- [x] `npm run test:bdd` ejecuta los escenarios `@RF-*` con 100 % en verde
- [x] Escenarios `@NFR-*` enlazados a CAL-05..CAL-08 o marcados como verificados por esas pruebas
- [x] Ningún `.feature` alterado sin entrada en la bitácora

## Tareas
- [x] Configurar Cucumber-js con español
- [x] Step definitions (ver [IA-03](../06-control-ia/IA-03-skill-gherkin-step-implementer.md))

## Evidencia (2026-12-05)
- Prompt / herramienta IA: Claude Code, "continuemos con lo que está pendiente" (bitácora de generación #6). Reglas de [skills.md](../skills.md) §3 aplicadas a mano (la skill IA-03 aún no está escrita como archivo).
- `npm run test:bdd` (Cucumber-js 13, `cucumber.mjs`, pasos en `tests/bdd/`): **21 escenarios, 96 pasos, 100 % en verde** = los 20 `@RF-*` + `@NFR-05`. Requiere `docker compose up -d db`; prepara la BD con el mismo `global-setup` de la integración.
- Los pasos llaman a los route handlers (`src/app/api/v1/**/route.ts`) y a los servicios públicos de cada módulo contra PostgreSQL con la semilla real; fecha de referencia fija `2026-11-28`.
- Excepciones explícitas:
  - `@RF-03` escenario 1 pide registros ICFES 2024-2, que no están en datos.gov.co: usa un catálogo en memoria detrás del puerto `CatalogoEducativo` (el ordenamiento es el del caso de uso real). El escenario 3 sí usa la semilla real `kgxf-xxbe`.
  - `@RF-06` escenario 1: sin clave de Gemini se usa `GeneradorFake` sobre el índice normativo real; la cita pasa por la guardia de cita literal. La parte "MCP" no se verifica (servidor MCP pendiente, SHOULD de IMP-06).
- `@NFR-01`..`@NFR-04` se excluyen por etiqueta en `cucumber.mjs`: los verifican CAL-07 (carga) y CAL-08 (degradación). `@NFR-05` se ejecuta aquí (100 respuestas idénticas byte a byte y 0 columnas de identidad).
- Mutación manual (regla de validación de IA-03): situación militar para ambos sexos → falla "Hija de 18 años…"; Sisbén D válido → falla "NO_ELEGIBLE cuando ningún grupo…"; estrato 2 inválido → falla "ELEGIBLE por estrato…". Restaurado → 21/21.
- `.feature`: solo se agregaron los 2 escenarios `@RF-05` vía `ddd-to-bdd-impact` (registrado en `docs/specs/prompt-logbook.md`); `git diff --numstat` → 16 líneas agregadas, 0 borradas.
- Revisión humana: *pendiente*.
