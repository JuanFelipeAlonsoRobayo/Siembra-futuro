# CAL-07 — Pruebas de carga con k6

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | SHOULD |
| Responsable | — |
| Trazabilidad | NFR-01, NFR-02, NFR-03 |
| Depende de | IMP-03, IMP-04 |

## Descripción
Scripts k6 que miden P95/P99 y RPS de línea de tiempo y catálogos.

## Criterios de aceptación
- [ ] Reporte con P95/P99 de `POST /linea-de-tiempo` y de catálogos; RPS sostenido (recorte MVP: corrida corta de 1–2 min; 10 min solo si sobra tiempo)
- [ ] Entorno documentado (CPU, RAM, docker)
- [ ] Si no se cumplen las metas, se documenta honestamente en el informe

## Tareas
- [ ] Scripts `tests/load/*.js`
- [ ] `npm run test:load`
- [ ] Llevar resultados a la tabla comparativa de ARQ-06

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
