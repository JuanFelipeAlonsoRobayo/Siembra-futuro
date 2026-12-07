# Requerimientos de implementación — Entregable 2

Backlog para construir **Siembra Futuro** a partir de las especificaciones del Entregable 1 (`docs/specs/`, `docs/adr/`) y del enunciado `docs/entregable-2/[ISIA_2026II] Entregable 2 Proyecto.pdf`.

- **Fecha límite**: lunes 2026-12-07, 23:59 COT.
- Los `RF-XX` / `NFR-XX` de `docs/specs/sdd.md` siguen siendo la fuente de verdad funcional; aquí se definen los requerimientos de arquitectura, diseño, construcción, pruebas y entrega que los implementan.
- No confundir esta carpeta con `/skills` (exigida por el enunciado para las skills de IA).

## Alcance MVP (decidido 2026-12-05)

Objetivo: prototipo funcional de punta a punta con `docker compose up` y probado. Se recorta:

| Recorte | En el MVP |
|---|---|
| Ingesta en vivo desde portales (IMP-05) | Solo datos semilla reales de 3 municipios; ingesta en vivo pasa a COULD |
| Servidor MCP (IMP-06) | COULD; se documenta como trabajo futuro y limitación |
| k6 (CAL-07) | Corrida corta para tener números reales en la tabla comparativa |
| CI (CAL-09) | Mínima o fuera si no hay tiempo |

No negociable: núcleo determinista, cero PII, capas verificadas, ≥ 2 skills + revisión humana, README reproducible.

## Documentos de referencia

| Documento | Contenido |
|---|---|
| [mvp.md](mvp.md) | **Alcance del MVP**: funcionalidades, requerimientos que lo bloquean, definición de terminado y guion de demo |
| [arquitectura.md](arquitectura.md) | Decisiones tomadas, módulos, capas, frontera determinista ↔ IA, despliegue y variables de entorno |
| [skills.md](skills.md) | Skills del E1 y las nuevas del E2, su especificación y el formato del registro de revisión humana |
| [_plantilla.md](_plantilla.md) | Plantilla para nuevos requerimientos |

## Cómo marcar el avance

1. En el archivo del requerimiento: cambiar `Estado`, asignar `Responsable` y marcar las casillas `- [x]`.
2. Actualizar la misma fila en la tabla de abajo.
3. Completar la sección **Evidencia** (prompt de Claude Code, revisor, commits).

Estados: ⬜ Pendiente · 🟡 En progreso · ✅ Hecho · ⛔ Bloqueado

**Resumen**: 47 requerimientos — MUST 40 · SHOULD 7 · COULD 0.

## Tablero de progreso


### 00-brechas — Brechas y riesgos

| ID | Título | Prioridad | Estado | Responsable | Depende de |
|---|---|---|---|---|---|
| [B-01](00-brechas/B-01-rama-entregable-2.md) | Rama `entregable-2` en repositorio público | MUST | 🟡 | — | — |
| [B-02](00-brechas/B-02-cuatro-integrantes.md) | Equipo de 4 integrantes con correos institucionales y roles | MUST | ✅ | Equipo | — |
| [B-03](00-brechas/B-03-carpeta-skills.md) | Carpeta `/skills` en la raíz | MUST | ✅ | — | — |
| [B-04](00-brechas/B-04-evidencia-100-ia.md) | Evidencia de que el 100 % del código lo generó la IA | MUST | ⬜ | — | — |
| [B-05](00-brechas/B-05-presupuesto-latencia-rag.md) | Presupuesto de latencia de la capa RAG no definido | SHOULD | ⬜ | — | — |
| [B-06](00-brechas/B-06-secciones-informe.md) | Estructura del informe: 7 secciones y máximo 20 páginas | MUST | ✅ | — | — |
| [B-07](00-brechas/B-07-plazo-alcance.md) | Congelar alcance según el plazo (MoSCoW) | MUST | ⬜ | — | — |

### 01-arquitectura — Arquitectura

| ID | Título | Prioridad | Estado | Responsable | Depende de |
|---|---|---|---|---|---|
| [ARQ-01](01-arquitectura/ARQ-01-modulos-bounded-contexts.md) | Módulos alineados a los Bounded Contexts | MUST | 🟡 | — | B-01 |
| [ARQ-02](01-arquitectura/ARQ-02-capas-hexagonales.md) | Capas `domain` / `application` / `infrastructure` por módulo | MUST | 🟡 | — | ARQ-01 |
| [ARQ-03](01-arquitectura/ARQ-03-frontera-determinista-ia.md) | Frontera determinista vs. IA y guardia de RF-06 | MUST | ⬜ | — | ARQ-02 |
| [ARQ-04](01-arquitectura/ARQ-04-comunicacion-modulos.md) | Comunicación in-process y eventos de dominio | MUST | ⬜ | — | ARQ-01 |
| [ARQ-05](01-arquitectura/ARQ-05-diagramas-arquitectura.md) | Diagramas de arquitectura (C4 y despliegue) | MUST | ✅ | — | ARQ-01 |
| [ARQ-06](01-arquitectura/ARQ-06-decisiones-adr.md) | Decisiones de arquitectura (ADR-003 a ADR-009) y tabla comparativa | MUST | 🟡 | — | ARQ-01 |

### 02-diseno — Diseño detallado

| ID | Título | Prioridad | Estado | Responsable | Depende de |
|---|---|---|---|---|---|
| [DIS-01](02-diseno/DIS-01-modelo-datos.md) | Modelo de datos PostgreSQL sin PII (Drizzle) | MUST | ✅ | — | ARQ-02 |
| [DIS-02](02-diseno/DIS-02-contratos-api.md) | Contratos de API (OpenAPI 3.1 generado desde zod) | MUST | ✅ | — | DIS-01 |
| [DIS-03](02-diseno/DIS-03-eventos-dominio.md) | Contratos de eventos de dominio | MUST | ✅ | — | ARQ-04 |
| [DIS-04](02-diseno/DIS-04-diagramas-secuencia.md) | Diagramas de secuencia de 3 flujos principales | MUST | ✅ | — | DIS-02 |

### 03-construccion — Construcción

| ID | Título | Prioridad | Estado | Responsable | Depende de |
|---|---|---|---|---|---|
| [IMP-01](03-construccion/IMP-01-kernel-compartido.md) | Scaffolding y kernel compartido | MUST | ✅ | — | ARQ-01 |
| [IMP-02](03-construccion/IMP-02-modulo-perfil-familiar.md) | Módulo `perfil-familiar` (RF-01) | MUST | ✅ | — | IMP-01, DIS-01 |
| [IMP-03](03-construccion/IMP-03-modulo-normativa-tramites.md) | Módulo `normativa-tramites` (RF-02) | MUST | ✅ | — | IMP-02 |
| [IMP-04](03-construccion/IMP-04-modulo-oferta-educativa.md) | Módulo `oferta-educativa` (RF-03, RF-04, RF-05) | MUST | ✅ | — | IMP-02, IMP-05 |
| [IMP-05](03-construccion/IMP-05-modulo-fuentes-publicas.md) | Módulo `fuentes-publicas`: ACL, ingesta y datos semilla | MUST | 🟡 | — | DIS-01 |
| [IMP-06](03-construccion/IMP-06-modulo-asistente-normativo.md) | Módulo `asistente-normativo`: RAG con Gemini y modo extractivo (RF-06) | MUST | 🟡 | — | IMP-03, IMP-04, DIS-01 |
| [IMP-07](03-construccion/IMP-07-interfaz-usuario.md) | Interfaz de usuario | MUST | ✅ | — | IMP-03, IMP-04 |
| [IMP-08](03-construccion/IMP-08-errores-y-logs.md) | Manejo de errores y logs por petición | MUST | ✅ | — | IMP-01 |

### 04-calidad — Calidad y pruebas

| ID | Título | Prioridad | Estado | Responsable | Depende de |
|---|---|---|---|---|---|
| [CAL-01](04-calidad/CAL-01-pruebas-unitarias.md) | Pruebas unitarias de dominio | MUST | 🟡 | — | IMP-02, IMP-03, IMP-04 |
| [CAL-02](04-calidad/CAL-02-bdd-cucumber.md) | Ejecutar los 25 escenarios Gherkin existentes | MUST | ✅ | — | IMP-03, IMP-04, IMP-06 |
| [CAL-03](04-calidad/CAL-03-contrato-guardia-determinista.md) | Prueba de contrato de la guardia determinista | MUST | ⬜ | — | IMP-06 |
| [CAL-04](04-calidad/CAL-04-integracion-api.md) | Pruebas de integración de la API con PostgreSQL real | MUST | 🟡 | — | IMP-02..IMP-06 |
| [CAL-05](04-calidad/CAL-05-esquema-sin-pii.md) | Prueba de esquema sin PII | MUST | ✅ | — | DIS-01 |
| [CAL-06](04-calidad/CAL-06-determinismo.md) | Prueba de determinismo (property-based) | MUST | 🟡 | — | IMP-03, IMP-04 |
| [CAL-07](04-calidad/CAL-07-pruebas-carga.md) | Pruebas de carga con k6 | SHOULD | ⬜ | — | IMP-03, IMP-04 |
| [CAL-08](04-calidad/CAL-08-degradacion.md) | Pruebas de degradación y tolerancia a fallos | SHOULD | ⬜ | — | IMP-05, IMP-06 |
| [CAL-09](04-calidad/CAL-09-ci.md) | Integración continua en GitHub Actions | SHOULD | ⬜ | — | B-01, IMP-01 |

### 05-operacion — Operación

| ID | Título | Prioridad | Estado | Responsable | Depende de |
|---|---|---|---|---|---|
| [OPS-01](05-operacion/OPS-01-docker-compose.md) | `docker-compose.yml` para levantar todo | MUST | 🟡 | — | IMP-01, DIS-01 |
| [OPS-02](05-operacion/OPS-02-env-example.md) | `.env.example` completo y sin secretos | MUST | 🟡 | — | IMP-06 |
| [OPS-03](05-operacion/OPS-03-readme.md) | README para instalar, ejecutar y probar desde cero | MUST | ✅ | — | OPS-01, OPS-02 |

### 06-control-ia — Control sobre la IA

| ID | Título | Prioridad | Estado | Responsable | Depende de |
|---|---|---|---|---|---|
| [IA-01](06-control-ia/IA-01-skill-layer-boundary-guard.md) | Skill `layer-boundary-guard` (arquitectura) | MUST | ✅ | Juan Felipe Alonso Robayo | B-03, ARQ-02 |
| [IA-02](06-control-ia/IA-02-skill-api-contract-sync.md) | Skill `api-contract-sync` (programación) | MUST | ✅ | Juan Felipe Alonso Robayo | B-03, DIS-02 |
| [IA-03](06-control-ia/IA-03-skill-gherkin-step-implementer.md) | Skill `gherkin-step-implementer` (pruebas) | SHOULD | ✅ | Edgar Vega | B-03 |
| [IA-04](06-control-ia/IA-04-bitacora-generacion.md) | Bitácora de generación 100 % IA con Claude Code | MUST | ✅ | Edgar Vega | — |
| [IA-05](06-control-ia/IA-05-registro-revision-humana.md) | Registro de revisión humana de errores de la IA | MUST | ✅ | Edgar Vega | B-03 |
| [IA-06](06-control-ia/IA-06-agentes-md-y-claude-code.md) | `AGENTS.md`, `CLAUDE.md` y sincronización de skills | MUST | ✅ | — | B-03 |
| [IA-07](06-control-ia/IA-07-skill-normativa-source-verifier.md) | Skill `normativa-source-verifier` (dominio normativo) | SHOULD | ✅ | Edgar Vega | B-03 |
| [IA-08](06-control-ia/IA-08-skill-frontend-design-system.md) | Skill `frontend-design-system` (interfaz web y móvil) | COULD | 🟡 | Edgar Vega | B-03, IA-01 |

### 07-documentacion — Documentación

| ID | Título | Prioridad | Estado | Responsable | Depende de |
|---|---|---|---|---|---|
| [DOC-01](07-documentacion/DOC-01-trazabilidad-rtm.md) | Trazabilidad requisito → código → prueba en la RTM | SHOULD | ✅ | — | CAL-02, CAL-04 |
| [DOC-02](07-documentacion/DOC-02-informe-grupo-4-e2.md) | Informe `grupo-4-e2.pdf` (≤ 20 páginas) | MUST | ✅ | Edgar Vega | B-02, B-06, ARQ-06, DIS-04, IA-05 |
| [DOC-03](07-documentacion/DOC-03-bitacora-limitaciones.md) | Bitácora de limitaciones de la IA | MUST | ✅ | Edgar Vega | — |

### 08-nfr-propuestos — NFR propuestos

| ID | Título | Prioridad | Estado | Responsable | Depende de |
|---|---|---|---|---|---|
| [NFR-06](08-nfr-propuestos/NFR-06-latencia-rag.md) | NFR-06 (propuesto): latencia y degradación de la capa explicativa | SHOULD | ⬜ | — | B-05 |

## Orden sugerido

1. **Sáb 12-05**: B-01, B-02, B-03, IA-04, IA-06 → ARQ-01..06 (ADRs y diagramas) → DIS-01..04 → IA-01, IA-02.
2. **Sáb 12-05 tarde / Dom 12-06**: IMP-01 → IMP-02, IMP-03, IMP-05 → IMP-04 → IMP-08 → CAL-01..06.
3. **Dom 12-06**: IMP-06 (extractivo primero, luego Gemini) → IMP-07 → OPS-01..03.
4. **Lun 12-07**: CAL-07..09, NFR-06, DOC-01..03, revisión final y PDF.

**No incluido en el MVP**: login, notificaciones, geolocalización, tarifas, predicciones, almacenamiento de PII.
