# DIS-01 — Modelo de datos PostgreSQL sin PII (Drizzle)

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | ADR-004, NFR-02, NFR-05, `docs/specs/ddd.md` §4 |
| Depende de | ARQ-02 |

## Descripción
Esquemas Drizzle y migraciones para: `municipio`, `colegio_saber11`, `programa_superior`, `regla_tramite`, `dataset_snapshot`, `documento_normativo`, `fragmento_normativo` (`vector(768)` + `tsvector` en español). Ninguna tabla de usuarios ni de hijos.

## Criterios de aceptación
- [x] Migraciones `drizzle-kit` aplican desde cero sobre `pgvector/pgvector:pg16`
- [x] Índices: `(codigo_dane_municipio, puntaje_global DESC)`, `(codigo_dane_municipio, sector, nivel_formacion, modalidad)`, HNSW en `embedding`, GIN en `tsv`
- [x] CHECK `puntaje_global` entre 0 y 500; `codigo_dane` CHAR(5)
- [x] Diagrama ER en `docs/specs/diagrams/modelo-datos.mmd`
- [x] 0 columnas prohibidas ([CAL-05](../04-calidad/CAL-05-esquema-sin-pii.md))

## Tareas
- [x] Escribir esquemas Drizzle por módulo
- [x] Generar migraciones
- [x] Generar diagrama ER

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:

## Evidencia (2026-12-05)
- Esquemas: `src/db/schema/*.ts`; migración `drizzle/0001_modelo_datos.sql`; ER: `docs/specs/diagrams/modelo-datos.mmd` (+ PNG).
- `docker compose down -v && docker compose up` aplica 0000 y 0001 y carga la semilla (1 122 municipios, 8 reglas).
- CAL-05: `tests/integration/esquema-sin-pii.test.ts` (2 excepciones revisadas y justificadas: `regla_tramite.aplica_a_sexo` y `fragmento_normativo.documento_id`). Mutación: agregar `municipio.nuip` hace fallar la prueba.
