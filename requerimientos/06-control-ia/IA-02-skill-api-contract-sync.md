# IA-02 — Skill `api-contract-sync` (programación)

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho |
| Prioridad | MUST |
| Responsable | Juan Felipe Alonso Robayo |
| Trazabilidad | Enunciado §3 (≥2 skills nuevas) |
| Depende de | B-03, DIS-02 |

## Descripción
Skill que sincroniza esquemas `zod`, OpenAPI, Route Handlers, pruebas y RTM. Especificación en [skills.md](../skills.md) §2.

## Criterios de aceptación
- [x] `/skills/api-contract-sync/SKILL.md`
- [x] Detecta el esquema sin regenerar y el endpoint sin prueba de la validación (`revision-humana.md` fila 23)
- [x] Al menos 2 ejecuciones reales registradas (filas 17 y 18: FAIL → PASS)

## Tareas
- [x] Redactar SKILL.md
- [x] Sincronizar
- [x] Prueba de validación

## Evidencia
- Prompt / herramienta IA: OpenCode (DeepSeek V4.1 Flash Free), bitácora fila 12; validación con violaciones sembradas en Claude Code (Opus 5.5), bitácora fila 17
- Revisión humana: `skills/revision-humana.md` filas 17, 18 y 23
- Commits / PR: `5688070`, `f85cdd9`
