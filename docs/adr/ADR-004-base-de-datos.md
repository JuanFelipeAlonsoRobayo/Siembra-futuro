# ADR-004: PostgreSQL 16 + pgvector como único almacén, con Drizzle ORM

- **Estado**: Aceptado
- **Fecha**: 2026-12-05
- **Autores**: Equipo Siembra Futuro (Grupo 04)
- **Requerimientos**: DIS-01, IMP-05, IMP-06, CAL-05 · **NFR**: NFR-02, NFR-04, NFR-05

## Contexto
El sistema guarda tres tipos de datos, todos **públicos** (ninguno es dato personal, por ADR-002):
1. **Catálogos tabulares**: municipios DIVIPOLA, colegios con puntaje Saber 11, programas SNIES, reglas de los 8 trámites, snapshots de ingesta.
2. **Corpus normativo para RAG**: fragmentos de normas oficiales con su texto, para búsqueda por similitud (embeddings) y por palabras clave.
3. **Metadatos de ingesta**: fecha de corte, hash y origen de cada dataset.

Metas: **NFR-02: P95 ≤ 250 ms y P99 ≤ 500 ms** en consultas paginadas de catálogos; **NFR-04: RPO ≤ 24 h, RTO ≤ 300 s**; **NFR-05: 0 campos de datos personales**.

## Alternativas consideradas

### Motor de datos
| Criterio | A. PostgreSQL 16 + pgvector | B. PostgreSQL + base vectorial dedicada (Qdrant/Pinecone) | C. SQLite + índice vectorial en memoria |
|---|---|---|---|
| Consultas por municipio ordenadas por puntaje (NFR-02) | Índice compuesto B-tree | Igual que A | Adecuado para volumen bajo |
| Búsqueda vectorial para RAG | HNSW en la misma BD | Especializada | Manual |
| Búsqueda de texto en español (modo extractivo) | `tsvector` nativo, diccionario `spanish` | Requiere PostgreSQL además | FTS5 sin diccionario español |
| Contenedores | 1 | 2 (o servicio externo con datos enviados afuera) | 0 |
| Respaldo y recuperación (NFR-04) | `pg_dump` + seed reproducible | Dos respaldos sincronizados | Copia de archivo |
| Concurrencia para NFR-03 | Pool de conexiones | Igual | Escritura bloqueante |

### ORM
| Criterio | Drizzle ORM | Prisma |
|---|---|---|
| Tipo `vector` y distancia coseno | Soportado en `drizzle-orm/pg-core` | Requiere `Unsupported(...)` y SQL crudo |
| `tsvector` / SQL específico de PostgreSQL | SQL tipado con plantilla `sql` | SQL crudo |
| Peso en runtime | Librería ligera, sin motor aparte | Motor de consultas adicional |
| Migraciones | `drizzle-kit` (SQL versionado y revisable) | `prisma migrate` |

## Decisión
1. **PostgreSQL 16 con la extensión pgvector** (imagen `pgvector/pgvector:pg16`) como único almacén.
2. **Drizzle ORM + drizzle-kit** para esquemas, consultas y migraciones; un archivo de esquema por módulo en `src/db/schema/`.
3. Índices obligatorios:
   - `colegio_saber11 (codigo_dane_municipio, puntaje_global DESC)`
   - `programa_superior (codigo_dane_municipio, sector, nivel_formacion, modalidad)`
   - `fragmento_normativo`: HNSW sobre `embedding vector(768)` y GIN sobre `tsv`.
4. Paginación obligatoria (máx. 50 filas) en catálogos; `statement_timeout` de 1000 ms en el pool.
5. **No existe ninguna tabla de usuarios ni de hijos.** Una prueba automática (CAL-05) revisa `information_schema`.
6. Los datos son reproducibles: migraciones + `data/seed/*.csv` versionados en git + ingesta.

## Consecuencias
- **Positivas**: una sola tecnología para catálogos, RAG vectorial y RAG por texto; consultas indexadas para NFR-02; recuperación total reconstruyendo desde git (cumple RPO ≤ 24 h porque los datos fuente están versionados y la ingesta es diaria como máximo).
- **Negativas**: pgvector es menos especializado que una base vectorial dedicada; el corpus normativo es pequeño (cientos de fragmentos), así que no es un problema.
- **Riesgo**: dimensión del embedding fija en 768; cambiar de modelo exige reindexar (`npm run rag:index`).
