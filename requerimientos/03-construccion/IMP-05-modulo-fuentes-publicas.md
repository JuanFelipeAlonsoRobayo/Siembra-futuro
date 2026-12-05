# IMP-05 — Módulo `fuentes-publicas`: ACL, ingesta y datos semilla

| Campo | Valor |
|---|---|
| Estado | 🟡 MVP completo (ingesta en vivo: COULD pendiente) |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | ADR-002, ADR-007, NFR-04 |
| Depende de | DIS-01 |

## Descripción
ETL que normaliza ICFES (`kgxf-xxbe`/xlsx) y SNIES (`2p93-tnnf`) a DIVIPOLA de 5 dígitos, más **datos semilla versionados** (`data/seed/*.csv`) para que el prototipo funcione sin red.

## Criterios de aceptación
- [x] `npm run db:seed` carga municipios, colegios y programas de al menos `05001`, `11001` y un municipio sin universidad presencial
- [ ] *(COULD — recorte MVP)* `npm run ingest` descarga de los portales con breaker de 2000 ms y registra `dataset_snapshot` (fuente, fecha de corte, hash)
- [ ] *(COULD — recorte MVP)* Si el portal falla, se conserva el último snapshot y se emite `FuenteExternaDegradada`
- [x] El origen de los datos semilla queda documentado (dataset, fecha de corte)

## Tareas
- [x] Seleccionar y preparar los CSV semilla
- [x] Normalizadores ACL + pruebas
- [ ] Comando de ingesta con `opossum`

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:

## Evidencia (2026-12-05)
- ACL pura en `src/modules/fuentes-publicas/domain/normalizadores.ts` (DIVIPOLA 5 dígitos, naturaleza ICFES, códigos SNIES de sector/nivel/metodología, puntaje 0–500); 5 pruebas en `tests/unit/fuentes-publicas/`.
- `npm run seed:oferta` (`scripts/seed/descargar-oferta.ts`) generó `data/seed/colegios_saber11.csv` (1 511 sedes, ICFES `kgxf-xxbe` periodo 20224) y `programas_superior.csv` (2 901 programas, MEN `5wck-szir` 2021) para 05001, 11001 y 95001. Origen, fecha de corte y descartes en `data/seed/FUENTES.md`.
- `npm run db:seed` idempotente: reutiliza el `dataset_snapshot` si el hash del archivo no cambió (ejecutado dos veces: mismas filas y snapshots).
- Pendiente (COULD, fuera del MVP): `npm run ingest` con `opossum` y evento `FuenteExternaDegradada`.
