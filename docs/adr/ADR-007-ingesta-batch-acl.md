# ADR-007: Ingesta batch con Anti-Corruption Layer y datos semilla versionados

- **Estado**: Aceptado
- **Fecha**: 2026-12-05
- **Autores**: Equipo Siembra Futuro (Grupo 04)
- **Requerimientos**: IMP-05, DIS-01, OPS-01 · **NFR**: NFR-02, NFR-04

## Contexto
Los catálogos vienen de portales públicos (ICFES Saber 11 `kgxf-xxbe` / `.xlsx`, MEN/SNIES `2p93-tnnf`, catálogo DIVIPOLA) con problemas conocidos (ADR-002): códigos DANE sin cero inicial (`5001` en vez de `05001`), nombres de municipio en texto libre y categorías no homogéneas de nivel de formación y modalidad. Los portales tienen latencia variable y caídas, y la API de Socrata limita las peticiones.

NFR-02 exige P95 ≤ 250 ms en catálogos y NFR-04 que el núcleo no dependa en vivo de portales gubernamentales.

## Alternativas consideradas
| Criterio | A. ETL batch a PostgreSQL + seed versionado | B. Consultas en vivo a Socrata por petición | C. Consultas en vivo + caché HTTP |
|---|---|---|---|
| Latencia de catálogos (NFR-02) | Consulta indexada local | Depende del portal (cientos de ms a segundos) | Buena con caché caliente, mala en caché fría |
| Disponibilidad si el portal cae (NFR-04) | Total | Ninguna | Hasta que expire la caché |
| Normalización DIVIPOLA | Una vez, al ingerir | En cada petición | En cada fallo de caché |
| Reproducibilidad para evaluación y CI | Total (seed en git) | Ninguna | Parcial |
| Frescura de datos | Según la frecuencia de ingesta (los datasets cambian por periodo académico) | Inmediata | Casi inmediata |

## Decisión
1. **ETL batch** (`npm run ingest`, servicio `ingesta` de docker-compose con perfil opcional): descarga, normaliza y hace *upsert* en PostgreSQL.
2. **ACL** en `modules/fuentes-publicas`: normaliza `codigoDane` con `padStart(5, '0')` y valida contra DIVIPOLA; mapea nivel de formación a `TECNICO | TECNOLOGICO | UNIVERSITARIO` y modalidad a `PRESENCIAL | VIRTUAL | DISTANCIA`; descarta y registra en el log las filas que no se pueden normalizar.
3. **`dataset_snapshot`**: cada ingesta registra fuente, id del dataset, fecha de corte, filas y hash SHA-256. Solo se publica si termina completa (transacción).
4. **Datos semilla versionados** (`data/seed/*.csv`): subconjunto real de los datasets para `05001` (Medellín), `11001` (Bogotá) y al menos un municipio sin programas universitarios presenciales, con origen y fecha de corte documentados. `docker compose up` los carga sin red.
5. Las descargas usan circuit breaker de 2000 ms (ADR-006).

## Consecuencias
- **Positivas**: catálogos rápidos y siempre disponibles; datos auditables (hash, fecha de corte); evaluación reproducible sin internet.
- **Negativas**: los datos no están en tiempo real; el seed solo cubre algunos municipios en el prototipo.
- **Mitigación**: la UI muestra siempre `fechaCorteDatos`; la ingesta completa queda disponible para ampliar cobertura.
