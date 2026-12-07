# IA-07 — Skill `normativa-source-verifier` (dominio normativo)

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho |
| Prioridad | SHOULD |
| Responsable | Edgar Vega |
| Trazabilidad | Enunciado §3 (skills nuevas), AGENTS.md regla 1 (motor determinista con normas verificadas), RF-02, RF-05 |
| Depende de | B-03 |

## Descripción
Skill que verifica que cada regla del motor determinista tenga fuente oficial completa, cita literal en el corpus `data/normativa/` con hash íntegro y valores consistentes con DDD, SDD y los `.feature`. Especificación en [skills.md](../skills.md) §3b.

## Criterios de aceptación
- [x] `/skills/normativa-source-verifier/SKILL.md`
- [x] Detecta las tres violaciones de la prueba de validación (edad alterada, referencia incompleta, corpus editado)
- [x] Al menos 1 ejecución real sobre el código de la rama registrada (línea base de la fila 20)

## Tareas
- [x] Redactar SKILL.md
- [x] Sincronizar (`npm run skills:sync`)
- [x] Prueba de validación
- [x] Registrar resultado en `skills/revision-humana.md`

## Evidencia
- Prompt / herramienta IA: Claude Code (Opus 5.5)
- Revisión humana: `skills/revision-humana.md` fila 20
- Commits / PR:
