# IA-06 — `AGENTS.md`, `CLAUDE.md` y sincronización de skills

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | AGENTS.md, B-03 |
| Depende de | B-03 |

## Descripción
Actualizar las reglas del proyecto para la fase de construcción y hacer que Claude Code cargue las skills de `/skills`.

## Criterios de aceptación
- [ ] `AGENTS.md` incluye reglas de capas, rutas de `requerimientos/`, `/skills` y la prohibición de editar `.feature`/reglas normativas sin las skills del E1
- [ ] `CLAUDE.md` en la raíz importa `@AGENTS.md`
- [ ] `npm run skills:sync` copia `/skills/*` y `.opencode/skills/*` a `.claude/skills/` (ignorado en git)
- [ ] Claude Code lista las skills nuevas

## Tareas
- [ ] Editar AGENTS.md
- [ ] Crear CLAUDE.md
- [ ] Script de sincronización

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
