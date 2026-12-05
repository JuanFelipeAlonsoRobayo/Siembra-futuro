# DIS-01 — Modelo de datos PostgreSQL sin PII (Drizzle)

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | ADR-004, NFR-02, NFR-05, `docs/specs/ddd.md` §4 |
| Depende de | ARQ-02 |

## Descripción
Esquemas Drizzle y migraciones para: `municipio`, `colegio_saber11`, `programa_superior`, `regla_tramite`, `dataset_snapshot`, `documento_normativo`, `fragmento_normativo` (`vector(768)` + `tsvector` en español). Ninguna tabla de usuarios ni de hijos.

## Criterios de aceptación
- [ ] Migraciones `drizzle-kit` aplican desde cero sobre `pgvector/pgvector:pg16`
- [ ] Índices: `(codigo_dane_municipio, puntaje_global DESC)`, `(codigo_dane_municipio, sector, nivel_formacion, modalidad)`, HNSW en `embedding`, GIN en `tsv`
- [ ] CHECK `puntaje_global` entre 0 y 500; `codigo_dane` CHAR(5)
- [ ] Diagrama ER en `docs/specs/diagrams/modelo-datos.mmd`
- [ ] 0 columnas prohibidas ([CAL-05](../04-calidad/CAL-05-esquema-sin-pii.md))

## Tareas
- [ ] Escribir esquemas Drizzle por módulo
- [ ] Generar migraciones
- [ ] Generar diagrama ER

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
