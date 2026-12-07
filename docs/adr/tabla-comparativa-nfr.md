# Tabla comparativa: decisiones de arquitectura frente a las metas de rendimiento del Entregable 1

Fuente de las metas: `docs/specs/sdd.md` §2. La columna **Medido** solo contiene evidencia verificable del repositorio (bitácora, JSON E2E del 2026-12-05, pruebas de esquema sin PII y fast-check). Si una métrica no se midió, se indica explícitamente; no se inventan percentiles.

## 1. Metas

| NFR | Meta cuantitativa |
|---|---|
| NFR-01 | Línea de tiempo: P95 ≤ 150 ms, P99 ≤ 300 ms con 50 RPS |
| NFR-02 | Catálogos (colegios, programas): P95 ≤ 250 ms, P99 ≤ 500 ms |
| NFR-03 | 100 RPS sostenidos (10 min) y 250 RPS pico, error ≤ 0,5 % |
| NFR-04 | Disponibilidad ≥ 99,5 %, RTO ≤ 300 s, RPO ≤ 24 h, breaker a 2000 ms con snapshot local |
| NFR-05 | 0 campos de datos personales almacenados; 100 % de determinismo |
| NFR-06 *(propuesto)* | Explicación RAG: timeout 3000 ms; P95 ≤ 2500 ms (Gemini) / ≤ 300 ms (extractivo); 100 % de citas verificadas |

## 2. Decisión × NFR

Leyenda: **++** contribuye directamente · **+** ayuda · **0** neutro · **−** costo que hay que mitigar.

| Decisión (elegida) | Alternativa descartada | NFR-01 | NFR-02 | NFR-03 | NFR-04 | NFR-05 | NFR-06 |
|---|---|---|---|---|---|---|---|
| [ADR-003](ADR-003-comunicacion-modulos.md) In-process + EventBus | Microservicios HTTP/gRPC | **++** sin saltos de red internos | + | **++** una app *stateless*, réplicas simples | + menos puntos de fallo | 0 | 0 |
| [ADR-004](ADR-004-base-de-datos.md) PostgreSQL + pgvector + Drizzle | PG + vector DB dedicada / Prisma | + reglas en memoria tras la carga | **++** índices compuestos + paginación | + pool de conexiones | **++** RPO por seed en git | **++** sin tablas de personas | + FTS español para modo extractivo |
| [ADR-005](ADR-005-modelos-ia.md) Gemini Flash + modo extractivo | LLM grande / modelo local / sin LLM | **++** la IA está fuera de la línea de tiempo | 0 | 0 | **++** funciona sin Gemini | **++** no se envía el perfil | **++** modelo rápido + respaldo sin LLM |
| [ADR-006](ADR-006-manejo-de-fallos.md) Timeouts + breaker + snapshot | Reintentos simples / en vivo | + acota colas de latencia | + `statement_timeout` | + evita tormenta de reintentos | **++** breaker 2000 ms + snapshot + RTO | 0 | **++** timeout y degradación |
| [ADR-007](ADR-007-ingesta-batch-acl.md) Ingesta batch con ACL | Consultas en vivo a Socrata | + | **++** datos locales indexados | **++** sin límite de cuota de portales | **++** sin dependencia en vivo | + normalización controlada | 0 |
| [ADR-008](ADR-008-observabilidad.md) pino + requestId + redacción | console.log / APM SaaS | − costo mínimo por línea de log | 0 | 0 | + `/ready` y breakers visibles | **++** redacción de datos | + evento `ExplicacionDegradada` |
| [ADR-009](ADR-009-estrategia-de-pruebas.md) Vitest + Cucumber + fast-check + k6 | Solo unitarias / E2E | **++** k6 mide P95/P99 | **++** k6 | **++** k6 sostenido y pico | + pruebas de degradación | **++** prueba de esquema y determinismo | + prueba de timeout |

## 3. Verificación de cada meta

| NFR | Cómo lo cumple la arquitectura | Cómo se mide | Medido |
|---|---|---|---|
| NFR-01 | Motor puro en memoria (8 reglas), sin llamadas de red ni IA en el camino; comunicación in-process | `tests/load/linea-de-tiempo.js` (k6, 50 RPS, thresholds `p(95)<150`, `p(99)<300`) | **sin corrida k6 en entorno local** ([ver limitaciones](../../README.md#8-limitaciones-y-alcance)). No hay P95/P99 medidos; las 35 pruebas de integración y los 21 escenarios BDD verifican el cálculo, no la latencia bajo carga. |
| NFR-02 | Índices `(municipio, puntaje DESC)` y `(municipio, sector, nivel, modalidad)`; páginas ≤ 50 filas | `tests/load/catalogos.js` | **sin corrida k6 en entorno local** ([ver limitaciones](../../README.md#8-limitaciones-y-alcance)). Los catálogos se prueban funcionalmente (RF-03/RF-04), pero no se midió P95/P99 ni RPS. |
| NFR-03 | App *stateless*, pool de conexiones, sin dependencias externas en lectura | k6 10 min a 100 RPS + rampa a 250 RPS, `http_req_failed < 0.005` | **sin corrida k6 en entorno local** ([ver limitaciones](../../README.md#8-limitaciones-y-alcance)). No se midió throughput sostenido/pico ni tasa de error 5xx bajo carga. |
| NFR-04 | Breakers, snapshot local, degradación RAG, healthchecks y reinicio automático | CAL-08 (fallos simulados) + tiempo de `docker compose up` hasta `/ready` = 200 | La bitácora registra `/ready` = `200` en ~15 s (filas 3–5, 2026-12-05). Reverificado el **2026-12-06** desde volumen vacío: `docker compose up --build --wait` → app `healthy` y `GET /api/v1/ready` = `200` (`baseDatos: ok`, `pgvector: ok`), ~24 s desde la creación de contenedores (sin contar el build). **No** se ejecutó CAL-08 de fallos simulados ni se midieron disponibilidad mensual, RTO o RPO. |
| NFR-05 | Sin tablas de personas, `alias` solo en el cliente, redacción de logs, motor puro con `Clock` inyectado | CAL-05 (`information_schema` + logs) y CAL-06 (fast-check, 1 000 ejecuciones) | **0 columnas de PII**: `tests/integration/esquema-sin-pii.test.ts` sobre `information_schema` (35 pruebas de integración en verde). **100 % determinismo**: fast-check con `numRuns: 1000` en dos propiedades de `tests/unit/normativa-tramites/determinismo.test.ts` y una de `tests/unit/oferta-educativa/gratuidad.test.ts` (mínimo 1 000 casos por propiedad). E2E 2026-12-05: 22/22 casos en ambos modos, 37 peticiones y **0 con alias**, 0 fechas de nacimiento en logs. |
| NFR-06 | Endpoint aparte, timeout 3000 ms, verificación textual de la cita | CAL-08 + k6 sobre `/explicaciones` | **Muestras E2E 2026-12-05 (no P95)**: Gemini 1 351 ms y 1 861 ms en explicaciones nuevas, 23 ms desde caché; extractivo 105 ms y 50 ms, 14 ms desde caché; 22/22 casos y estado determinista intacto en ambos modos. **18/18 citas verificadas** en corrida real con Gemini (bitácora, 2026-12-05). Sin k6 sobre `/explicaciones`: no hay P95 ni se valida el umbral de 2 500/300 ms. |

> **Entorno de medición**: E2E del 2026-12-05 en Windows 11 + Docker Desktop + Microsoft Edge automatizado con Playwright ([guía de uso](../entregable-2/guia-de-uso.md)). Arranque NFR-04 y suites automáticas verificados el 2026-12-06 en Linux con Docker 29.10.1. Los valores no representan un entorno de producción.
