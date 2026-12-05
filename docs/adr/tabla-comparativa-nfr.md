# Tabla comparativa: decisiones de arquitectura frente a las metas de rendimiento del Entregable 1

Fuente de las metas: `docs/specs/sdd.md` §2. La columna **Medido** se llena con los resultados reales de CAL-05..CAL-08 (k6, pruebas de degradación y privacidad); mientras no exista medición dice `pendiente`. Si una meta no se alcanza se reporta tal cual en el informe.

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
| NFR-01 | Motor puro en memoria (8 reglas), sin llamadas de red ni IA en el camino; comunicación in-process | `tests/load/linea-de-tiempo.js` (k6, 50 RPS, thresholds `p(95)<150`, `p(99)<300`) | pendiente |
| NFR-02 | Índices `(municipio, puntaje DESC)` y `(municipio, sector, nivel, modalidad)`; páginas ≤ 50 filas | `tests/load/catalogos.js` | pendiente |
| NFR-03 | App *stateless*, pool de conexiones, sin dependencias externas en lectura | k6 10 min a 100 RPS + rampa a 250 RPS, `http_req_failed < 0.005` | pendiente |
| NFR-04 | Breakers, snapshot local, degradación RAG, healthchecks y reinicio automático | CAL-08 (fallos simulados) + tiempo de `docker compose up` hasta `/ready` = 200 | pendiente |
| NFR-05 | Sin tablas de personas, `alias` solo en el cliente, redacción de logs, motor puro con `Clock` inyectado | CAL-05 (`information_schema` + logs) y CAL-06 (fast-check, 1 000 ejecuciones) | pendiente |
| NFR-06 | Endpoint aparte, timeout 3000 ms, verificación textual de la cita | CAL-08 + k6 sobre `/explicaciones` | pendiente |

> **Entorno de medición**: portátil con Docker Desktop (Windows 11). Los valores no representan un entorno de producción; se documenta CPU, RAM y versión de Docker junto a cada medición.
