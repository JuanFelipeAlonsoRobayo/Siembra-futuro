# B-03 — Carpeta `/skills` en la raíz

| Campo | Valor |
|---|---|
| Estado | 🟡 En progreso |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §4.2 |
| Depende de | — |

## Descripción
El enunciado exige `/skills` con las ≥2 skills nuevas y el registro de revisión humana. Las skills del E1 están en `.opencode/skills/` y Claude Code las busca en `.claude/skills/`. Ver [skills.md](../skills.md).

## Criterios de aceptación
- [ ] Existe `/skills/` con al menos `layer-boundary-guard/`, `api-contract-sync/` y `revision-humana.md`
- [ ] Claude Code puede invocar las skills (sincronización a `.claude/skills/`, ver IA-06)

## Tareas
- [ ] Crear la carpeta y la estructura
- [ ] Ejecutar [IA-01](../06-control-ia/IA-01-skill-layer-boundary-guard.md), [IA-02](../06-control-ia/IA-02-skill-api-contract-sync.md) e [IA-06](../06-control-ia/IA-06-agentes-md-y-claude-code.md)

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
