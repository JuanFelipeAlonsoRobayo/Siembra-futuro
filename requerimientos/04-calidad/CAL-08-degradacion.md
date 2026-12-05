# CAL-08 — Pruebas de degradación y tolerancia a fallos

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | SHOULD |
| Responsable | — |
| Trazabilidad | NFR-04, RF-06 |
| Depende de | IMP-05, IMP-06 |

## Descripción
Verificar el comportamiento cuando fallan el LLM, el portal externo o RAG.

## Criterios de aceptación
- [ ] LLM caído o lento → respuesta determinista + `degradado: true`
- [ ] Portal caído → breaker abierto, se usa el snapshot, evento `FuenteExternaDegradada`
- [ ] `/ready` refleja el estado del breaker

## Tareas
- [ ] Escribir pruebas con dobles de red

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
