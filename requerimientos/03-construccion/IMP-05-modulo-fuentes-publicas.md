# IMP-05 — Módulo `fuentes-publicas`: ACL, ingesta y datos semilla

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | ADR-002, ADR-007, NFR-04 |
| Depende de | DIS-01 |

## Descripción
ETL que normaliza ICFES (`kgxf-xxbe`/xlsx) y SNIES (`2p93-tnnf`) a DIVIPOLA de 5 dígitos, más **datos semilla versionados** (`data/seed/*.csv`) para que el prototipo funcione sin red.

## Criterios de aceptación
- [ ] `npm run db:seed` carga municipios, colegios y programas de al menos `05001`, `11001` y un municipio sin universidad presencial
- [ ] *(COULD — recorte MVP)* `npm run ingest` descarga de los portales con breaker de 2000 ms y registra `dataset_snapshot` (fuente, fecha de corte, hash)
- [ ] *(COULD — recorte MVP)* Si el portal falla, se conserva el último snapshot y se emite `FuenteExternaDegradada`
- [ ] El origen de los datos semilla queda documentado (dataset, fecha de corte)

## Tareas
- [ ] Seleccionar y preparar los CSV semilla
- [ ] Normalizadores ACL + pruebas
- [ ] Comando de ingesta con `opossum`

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
