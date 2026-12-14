# Tabla comparativa: decisiones de arquitectura frente a las metas de rendimiento del Entregable 1

Fuente de las metas: `docs/specs/sdd.md` §2. La columna **Medido** contiene evidencia verificable del repositorio, incluida la corrida local de carga [`rendimiento.json`](../entregable-3/evidencia/rendimiento.json) del 2026-12-12. Las métricas sin medir o que no alcanzan la meta se identifican explícitamente; no se extrapola la corrida local a producción.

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
| NFR-01 | Motor puro en memoria (8 reglas), sin llamadas de red ni IA en el camino; comunicación in-process | `tests/load/rendimiento.mjs` (Node `fetch`, 50 RPS; perfil local 20 s) | **Corrida local 2026-12-12, 20 s / 1.000 respuestas HTTP 200:** P50 **7,64 ms**, P95 **12,31 ms**, P99 **16,93 ms**; **50,03 RPS** completados; **0 % 5xx**. Alcanza P95 ≤ 150 ms y P99 ≤ 300 ms en este entorno. |
| NFR-02 | Índices `(municipio, puntaje DESC)` y `(municipio, sector, nivel, modalidad)`; páginas ≤ 50 filas | `tests/load/rendimiento.mjs` (50 RPS por endpoint; perfil local 20 s cada uno) | **Colegios, 20 s / 1.000 respuestas 200:** P50 **13,56 ms**, P95 **18,26 ms**, P99 **53,14 ms**, **50,03 RPS**, **0 % 5xx**. **Programas, 20 s / 1.000 respuestas 200:** P50 **12,59 ms**, P95 **20,43 ms**, P99 **26,40 ms**, **50,02 RPS**, **0 % 5xx**. Ambas consultas cumplen sus metas de latencia en este entorno. |
| NFR-03 | App *stateless*, pool de conexiones, sin dependencias externas en lectura | `tests/load/rendimiento.mjs`; perfil local 60 s a 100 RPS y 15 s a 250 RPS; `LOAD_NFR03_SECONDS=600` ejecuta la ventana sostenida completa del SDD | **Sostenido local, 60 s:** **100,00 RPS** completados, P50 **9,65 ms**, P95 **18,90 ms**, P99 **43,10 ms**, **0 % 5xx**. La tasa se sostuvo solo 60 s, no los 10 min exigidos por el SDD. **Pico local, 15 s:** meta 250 RPS **no alcanzada**: **188,01 RPS** completados (**192,53 RPS** lanzados), P50 **547,15 ms**, P95 **810,02 ms**, P99 **961,72 ms**, **0 % 5xx**. Se omitieron 853 llegadas al alcanzar el límite configurado de 100 peticiones en vuelo (más 10 huecos del planificador); el 0 % de 5xx sí cumple el límite de error, pero el throughput pico no. |
| NFR-04 | Breakers, snapshot local, degradación RAG, healthchecks y reinicio automático | CAL-08 (fallos simulados) + tiempo de `docker compose up` hasta `/ready` = 200 | La bitácora registra `/ready` = `200` en ~15 s (filas 3–5, 2026-12-05). Reverificado el **2026-12-06** desde volumen vacío: `docker compose up --build --wait` → app `healthy` y `GET /api/v1/ready` = `200` (`baseDatos: ok`, `pgvector: ok`), ~24 s desde la creación de contenedores (sin contar el build). **No** se ejecutó CAL-08 de fallos simulados ni se midieron disponibilidad mensual, RTO o RPO. |
| NFR-05 | Sin tablas de personas, `alias` solo en el cliente, redacción de logs, motor puro con `Clock` inyectado | CAL-05 (`information_schema` + logs) y CAL-06 (fast-check, 1 000 ejecuciones) | **0 columnas de PII**: `tests/integration/esquema-sin-pii.test.ts` sobre `information_schema` (35 pruebas de integración en verde). **100 % determinismo**: fast-check con `numRuns: 1000` en dos propiedades de `tests/unit/normativa-tramites/determinismo.test.ts` y una de `tests/unit/oferta-educativa/gratuidad.test.ts` (mínimo 1 000 casos por propiedad). E2E 2026-12-05: 22/22 casos en ambos modos, 37 peticiones y **0 con alias**, 0 fechas de nacimiento en logs. |
| NFR-06 | Endpoint aparte, timeout 3000 ms, verificación textual de la cita | CAL-08 + k6 sobre `/explicaciones` | **Muestras E2E 2026-12-05 (no P95)**: Gemini 1 351 ms y 1 861 ms en explicaciones nuevas, 23 ms desde caché; extractivo 105 ms y 50 ms, 14 ms desde caché; 22/22 casos y estado determinista intacto en ambos modos. **18/18 citas verificadas** en corrida real con Gemini (bitácora, 2026-12-05). Sin k6 sobre `/explicaciones`: no hay P95 ni se valida el umbral de 2 500/300 ms. |

### Repetición sobre `v1.0.0` — 2026-12-14

Corrida completa con la ventana sostenida de 10 minutos del SDD: [`rendimiento-v1.0.0.json`](../entregable-3/evidencia/rendimiento-v1.0.0.json). Equipo: AMD Ryzen 9 9950X, 61,7 GiB de RAM, Windows 11 y Docker Desktop.

| Meta | Exigido | 12 de diciembre (Ryzen 5, Linux) | 14 de diciembre (Ryzen 9, Windows) |
|---|---|---|---|
| NFR-01 · Línea de tiempo, 50 RPS | P95 ≤ 150 ms; P99 ≤ 300 ms | 12,31 / 16,93 ms | **4,04 / 4,63 ms** |
| NFR-02 · Colegios, 50 RPS | P95 ≤ 250 ms; P99 ≤ 500 ms | 18,26 / 53,14 ms | **5,05 / 5,99 ms** |
| NFR-02 · Programas, 50 RPS | P95 ≤ 250 ms; P99 ≤ 500 ms | 20,43 / 26,40 ms | **5,90 / 7,16 ms** |
| NFR-03 · Sostenido | 100 RPS por 10 min | 100 RPS, solo 60 s | **100 RPS por 10 min** (60.000 peticiones) |
| NFR-03 · Pico, 15 s | 250 RPS | 188 RPS: **no cumple** | **250 RPS** |
| Errores 5xx | ≤ 0,5 % | 0 % | **0 %** |

NFR-03 se cumple en este equipo; en el portátil de la primera corrida, el pico no. La primera corrida en Windows se descartó porque el generador de carga omitía turnos (fila 35 de [`revision-humana.md`](../../skills/revision-humana.md)).

> **Entorno de medición**: E2E del 2026-12-05 en Windows 11 + Docker Desktop + Microsoft Edge automatizado con Playwright ([guía de uso](../entregable-2/guia-de-uso.md)). La carga del 2026-12-12 se ejecutó desde el host Linux Arch (kernel 7.3.7-arch1-1), AMD Ryzen 5 3500U, 8 CPU lógicas, 17,5 GiB RAM, Node 26.15.0 y Docker Engine 29.10.1 / Compose 5.8.1; app y PostgreSQL 16 corrieron en Compose local. Se reutilizó el volumen `siembra-futuro_pgdata` que ya existía antes de la corrida. Esto es una medición local, con límite cliente `maxInFlight=100` y timeout 5 s; no representa producción. La ventana NFR-03 de 10 min no se ejecutó en esta corrida práctica.
