# CAL-02 — Ejecutar los 23 escenarios Gherkin existentes

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | `docs/specs/features/*.feature`, RTM |
| Depende de | IMP-03, IMP-04, IMP-06 |

## Descripción
Los `.feature` del E1 se ejecutan como pruebas con Cucumber-js. No se modifican sin pasar por `ddd-to-bdd-impact`.

## Criterios de aceptación
- [ ] `npm run test:bdd` ejecuta los escenarios `@RF-*` con 100 % en verde
- [ ] Escenarios `@NFR-*` enlazados a CAL-05..CAL-08 o marcados como verificados por esas pruebas
- [ ] Ningún `.feature` alterado sin entrada en la bitácora

## Tareas
- [ ] Configurar Cucumber-js con español
- [ ] Step definitions (ver [IA-03](../06-control-ia/IA-03-skill-gherkin-step-implementer.md))

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
