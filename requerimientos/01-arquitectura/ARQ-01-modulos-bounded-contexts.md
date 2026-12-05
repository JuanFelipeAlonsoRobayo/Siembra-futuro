# ARQ-01 — Módulos alineados a los Bounded Contexts

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | ADR-001, ADR-002, RF-01..RF-06, `docs/specs/diagrams/bounded-contexts.mmd` |
| Depende de | B-01 |

## Descripción
Crear un módulo por Bounded Context (`perfil-familiar`, `normativa-tramites`, `oferta-educativa`) y dos de soporte (`fuentes-publicas`, `asistente-normativo`). Cada módulo expone solo su `index.ts`. Ver [arquitectura.md](../arquitectura.md) §2.

## Criterios de aceptación
- [ ] Existen los 5 módulos en `src/modules/`
- [ ] Cada módulo tiene `index.ts` como única API pública
- [ ] `dependency-cruiser` falla ante importaciones cruzadas no permitidas (`npm run lint:arch`)

## Tareas
- [ ] Generar el esqueleto de carpetas
- [ ] Configurar `dependency-cruiser` con las reglas de [arquitectura.md](../arquitectura.md) §3
- [ ] Ejecutar `layer-boundary-guard`

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
