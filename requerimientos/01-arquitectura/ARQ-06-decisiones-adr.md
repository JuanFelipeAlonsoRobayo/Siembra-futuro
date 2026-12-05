# ARQ-06 — Decisiones de arquitectura (ADR-003 a ADR-009) y tabla comparativa

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §2 (≥5 decisiones + tabla comparativa), NFR-01..NFR-05 |
| Depende de | ARQ-01 |

## Descripción
Documentar al menos 5 decisiones clave (modelos de IA, bases de datos, comunicación, manejo de fallos) con alternativas y una tabla comparativa contra las metas de rendimiento del E1. Resumen de decisiones en [arquitectura.md](../arquitectura.md) §1.

## Criterios de aceptación
- [ ] ADR-003 Comunicación in-process + eventos (vs. microservicios HTTP/gRPC, broker)
- [ ] ADR-004 PostgreSQL 16 + pgvector + Drizzle (vs. vector DB dedicada, Prisma)
- [ ] ADR-005 Gemini Flash + embeddings Gemini + modo extractivo (vs. LLM grande, Ollama local, sin LLM)
- [ ] ADR-006 Manejo de fallos: timeouts, circuit breaker, snapshot, degradación RAG
- [ ] ADR-007 Ingesta batch con ACL (vs. consultas en vivo a Socrata)
- [ ] ADR-008 Observabilidad: pino, `requestId`, redacción de datos
- [ ] ADR-009 Estrategia de pruebas: Vitest + Cucumber-js + fast-check + k6
- [ ] `docs/adr/tabla-comparativa-nfr.md`: decisión × NFR-01..05 con valor objetivo y evidencia medida

## Tareas
- [ ] Redactar cada ADR con la plantilla de ADR-001
- [ ] Completar la tabla comparativa con resultados de [CAL-07](../04-calidad/CAL-07-pruebas-carga.md)

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
