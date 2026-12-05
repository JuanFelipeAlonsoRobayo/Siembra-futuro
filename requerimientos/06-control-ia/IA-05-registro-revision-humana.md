# IA-05 — Registro de revisión humana de errores de la IA

| Campo | Valor |
|---|---|
| Estado | 🟡 En progreso |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §3 y §4.1 sección 5 |
| Depende de | B-03 |

## Descripción
`/skills/revision-humana.md` con el formato de [skills.md](../skills.md) §4.

## Criterios de aceptación
- [ ] Al menos 8 hallazgos reales, con evidencia (archivo:línea o commit)
- [ ] Cubre al menos 4 categorías (`PERDIDA_CONTEXTO`, `RUPTURA_CAPAS`, `ERROR_INTEGRACION`, `PRUEBA_ENGANOSA`, `ALUCINACION_NORMATIVA`, `FUGA_PII`, `ALCANCE`)
- [ ] Cada hallazgo indica la corrección y la prevención (skill o regla)

## Tareas
- [ ] Registrar hallazgos durante la construcción (no al final)

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
