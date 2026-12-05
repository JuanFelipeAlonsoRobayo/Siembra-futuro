# NFR-06 — NFR-06 (propuesto): latencia y degradación de la capa explicativa

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | SHOULD |
| Responsable | — |
| Trazabilidad | RF-06, NFR-01, NFR-04, B-05 |
| Depende de | B-05 |

## Descripción
Propuesta del equipo (no proviene de una norma):

```yaml
- id: NFR-06
  categoria: Latencia y degradación de la capa explicativa (RF-06)
  metrica:
    timeout_ms: 3000
    p95_ms_modo_gemini: 2500
    p95_ms_modo_extractivo: 300
    tasa_respuestas_con_cita_literal_verificada_porcentaje: 100
  contexto: "La explicación se solicita aparte y nunca bloquea la LineaDeTiempo (NFR-01)."
```

## Criterios de aceptación
- [ ] El equipo aprueba los valores
- [ ] Incorporado a `docs/specs/sdd.md` mediante `ddd-to-bdd-impact`
- [ ] Escenario `@NFR-06` en `nfrs-calidad.feature`
- [ ] `spec-rtm-auditor` → PASS con 12 requisitos

## Tareas
- [ ] Aprobar
- [ ] Aplicar las skills del E1
- [ ] Medir en CAL-07/CAL-08

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
