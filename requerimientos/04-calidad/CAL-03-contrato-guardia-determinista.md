# CAL-03 — Prueba de contrato de la guardia determinista

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | RF-06, ARQ-03 |
| Depende de | IMP-06 |

## Descripción
Con un explicador malicioso que intenta devolver otro estado, la API conserva el estado del motor.

## Criterios de aceptación
- [ ] Prueba con `FakeExplicador` que devuelve `estado: ELEGIBLE` para un `NO_ELEGIBLE` → la respuesta sigue `NO_ELEGIBLE`
- [ ] Prueba que intenta mutar el objeto congelado → falla de forma controlada

## Tareas
- [ ] Escribir pruebas

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
