# B-05 — Presupuesto de latencia de la capa RAG no definido

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | SHOULD |
| Responsable | — |
| Trazabilidad | NFR-04, RF-06 |
| Depende de | — |

## Descripción
El E1 define timeout de 2000 ms para fuentes externas, pero no fija la latencia ni el timeout de la explicación con RAG. Sin ese valor no se puede diseñar ni probar la degradación.

## Criterios de aceptación
- [ ] El equipo aprueba o ajusta [NFR-06](../08-nfr-propuestos/NFR-06-latencia-rag.md)

## Tareas
- [ ] Revisar la propuesta de NFR-06
- [ ] Decidir valores definitivos

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
