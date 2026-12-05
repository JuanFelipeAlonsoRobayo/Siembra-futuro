# ARQ-01 — Módulos alineados a los Bounded Contexts

| Campo | Valor |
|---|---|
| Estado | 🟡 En progreso |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | ADR-001, ADR-002, RF-01..RF-06, `docs/specs/diagrams/bounded-contexts.mmd` |
| Depende de | B-01 |

## Descripción
Crear un módulo por Bounded Context (`perfil-familiar`, `normativa-tramites`, `oferta-educativa`) y dos de soporte (`fuentes-publicas`, `asistente-normativo`). Cada módulo expone solo su `index.ts`. Ver [arquitectura.md](../arquitectura.md) §2.

## Criterios de aceptación
- [x] Existen los 5 módulos en `src/modules/`
- [x] Cada módulo tiene `index.ts` como única API pública
- [x] `dependency-cruiser` falla ante importaciones cruzadas no permitidas (`npm run lint:arch`)

## Tareas
- [x] Generar el esqueleto de carpetas
- [x] Configurar `dependency-cruiser` con las reglas de [arquitectura.md](../arquitectura.md) §3
- [ ] Ejecutar `layer-boundary-guard`

## Evidencia
- Prompt / herramienta IA: Claude Code (2026-12-05) — ver bitácora #3 en `docs/entregable-2/bitacora-generacion.md`
- Revisión humana:
- Commits / PR:
