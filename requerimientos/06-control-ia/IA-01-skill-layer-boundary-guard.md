# IA-01 — Skill `layer-boundary-guard` (arquitectura)

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho |
| Prioridad | MUST |
| Responsable | Juan Felipe Alonso Robayo |
| Trazabilidad | Enunciado §3 (≥2 skills nuevas) |
| Depende de | B-03, ARQ-02 |

## Descripción
Skill que audita capas, fronteras entre módulos, guardia determinista y PII. Especificación completa en [skills.md](../skills.md) §1.

## Criterios de aceptación
- [x] `/skills/layer-boundary-guard/SKILL.md` con frontmatter `name` y `description`
- [x] Detecta las 3 violaciones sembradas de la prueba de validación (`revision-humana.md` fila 19)
- [x] Al menos 2 ejecuciones reales registradas en `revision-humana.md` (filas 17 y 18)

## Tareas
- [x] Redactar SKILL.md
- [x] Sincronizar a `.claude/skills/`
- [x] Prueba de validación

## Evidencia
- Prompt / herramienta IA: OpenCode (DeepSeek V4.1 Flash Free), bitácora fila 12; validación con violaciones sembradas en Claude Code (Opus 5.5)
- Revisión humana: `skills/revision-humana.md` filas 17, 18 y 19
- Commits / PR: `5688070`
