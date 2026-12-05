# Arquitectura objetivo — Siembra Futuro (Entregable 2)

> Documento de referencia para implementar los requerimientos `ARQ-*`, `DIS-*` e `IMP-*`.
> Las decisiones formales se registran como ADR en `docs/adr/` (ver [ARQ-06](01-arquitectura/ARQ-06-decisiones-adr.md)); este documento es el resumen operativo que se usa al generar código.

---

## 1. Decisiones tomadas por el equipo (2026-12-05)

| Tema | Decisión | ADR |
|---|---|---|
| Estilo | Monolito modular, hexagonal por Bounded Context | ADR-001, ADR-003 |
| Lenguaje / framework | TypeScript + Next.js (App Router), Route Handlers como adaptadores HTTP | ADR-001 |
| Base de datos | PostgreSQL 16 + extensión **pgvector** (catálogos e índice RAG en un solo motor) | ADR-004 |
| ORM / migraciones | **Drizzle ORM** + `drizzle-kit` | ADR-004 |
| LLM (capa explicativa `RF-06`) | **Google Gemini** (familia *Flash*, el modelo exacto se fija en `GEMINI_MODEL`) vía SDK oficial `@google/genai`, temperatura 0, salida JSON validada con `zod` | ADR-005 |
| Embeddings | Gemini embeddings (`GEMINI_EMBEDDING_MODEL`), dimensión fija **768** en `vector(768)` | ADR-005 |
| Modo sin LLM | **Extractivo**: búsqueda de texto completo de PostgreSQL (`tsvector`, diccionario `spanish`) que devuelve el fragmento oficial y su cita literal; no necesita API key | ADR-005 |
| Manejo de fallos | Timeouts, circuit breaker (`opossum`), snapshot local, degradación de RAG | ADR-006 |
| Datos públicos | Ingesta batch con ACL (DIVIPOLA 5 dígitos) + datos semilla versionados | ADR-007 |
| Observabilidad | `pino` (JSON), `x-request-id`, redacción de datos del perfil, `/health` y `/ready` | ADR-008 |
| Pruebas | Vitest, Cucumber-js sobre los `.feature` existentes, `fast-check`, k6 | ADR-009 |
| Generación de código | **Claude Code** (100 % del código y la configuración) con revisión humana | IA-04 |

> Los nombres exactos de modelo de Gemini se configuran por variable de entorno y se verifican en Google AI Studio al implementar: no se fijan en el código.

---

## 2. Vista de módulos

```mermaid
flowchart LR
    UI["UI Next.js (React)\nperfiles en localStorage"] -->|HTTP /api/v1| API["Route Handlers\n(adaptadores HTTP)"]

    subgraph Monolito["Monolito modular (un proceso Node.js)"]
        API --> PF["perfil-familiar\n(RF-01)"]
        API --> NT["normativa-tramites\n(RF-02)"]
        API --> OE["oferta-educativa\n(RF-03, RF-04, RF-05)"]
        API --> AN["asistente-normativo\n(RF-06) — ÚNICO módulo con IA"]
        PF -. "PerfilEvaluacionHijo" .-> NT
        PF -. "edad + codigoDane" .-> OE
        AN -. "lee resultado congelado" .-> NT
        AN -. "lee resultado congelado" .-> OE
        FP["fuentes-publicas\n(ACL + ingesta)"]
        BUS(("EventBus\nen memoria"))
    end

    FP --> DB[("PostgreSQL + pgvector")]
    OE --> DB
    NT --> DB
    AN --> DB
    AN -->|"solo fragmentos normativos\n+ resultado determinista"| GEM["Gemini API"]
    FP -->|"batch, breaker 2000 ms"| EXT["datos.gov.co / ICFES / SNIES"]
    AN -. "SHOULD" .-> MCP["Servidores MCP\n(solo lectura)"]
```

| Módulo | Bounded Context | Responsabilidad | ¿Usa IA? |
|---|---|---|---|
| `perfil-familiar` | PerfilFamiliar | Validar perfil, calcular edad, normalizar DANE | No |
| `normativa-tramites` | NormativaYTramites | Motor de los 8 `TramiteNormativo`, `LineaDeTiempo` | No |
| `oferta-educativa` | OfertaEducativaYBecas | Colegios Saber 11, programas SNIES, `EvaluacionGratuidad` | No |
| `fuentes-publicas` | ACL | Ingesta, normalización DIVIPOLA, snapshots, breaker | No |
| `asistente-normativo` | Conformista de solo lectura | `ExplicacionNormativa` con RAG (Gemini o extractivo) y MCP | **Sí** |

---

## 3. Capas dentro de cada módulo

```text
src/
├── app/                      # Next.js: UI y Route Handlers (/api/v1/...)
├── modules/
│   └── <modulo>/
│       ├── index.ts          # ÚNICO punto público del módulo
│       ├── domain/           # entidades, VOs, reglas puras — sin I/O, sin Next.js, sin IA, sin Drizzle
│       ├── application/      # casos de uso + puertos (interfaces)
│       └── infrastructure/   # adaptadores: Drizzle, HTTP, Gemini, MCP
├── shared/
│   ├── kernel/               # Result, errores, Clock, EventBus, Logger (puertos)
│   └── infrastructure/       # db (Drizzle), logger pino, breaker
└── db/schema/                # esquemas Drizzle (un archivo por módulo)
```

**Reglas de dependencia** (las verifica la skill [`layer-boundary-guard`](skills.md#1-layer-boundary-guard-arquitectura)):
1. `domain/` → solo `domain/` del mismo módulo y `shared/kernel`.
2. `application/` → `domain/` y puertos; nunca `infrastructure/`.
3. `infrastructure/` implementa puertos; puede usar Drizzle, `@google/genai`, `fetch`.
4. Un módulo solo importa a otro a través de su `index.ts`.
5. `src/app/**` solo llama casos de uso vía `index.ts`; no contiene reglas de negocio.
6. Ningún archivo fuera de `asistente-normativo/infrastructure` importa `@google/genai`.

---

## 4. Frontera determinista ↔ IA (guardia de `RF-06`)

```text
Motor determinista ──► ResultadoDeterminista (Readonly + Object.freeze)
                                   │
                                   ▼
                 asistente-normativo.explicar(resultado)
                                   │  (timeout RAG_TIMEOUT_MS)
                    ┌──────────────┼──────────────────┐
              modo gemini      modo extractivo      fallo / timeout
                    │              │                  │
                    ▼              ▼                  ▼
        cita literal verificada  fragmento literal   degradado: true
        contra el fragmento                          + referenciaNormativa
                    └──────────────┴──────────────────┘
                                   ▼
            respuesta = { ...resultado (estado intacto), explicacion }
```

- El estado (`VENCIDO|ACTUAL|FUTURO`, `ELEGIBLE|NO_ELEGIBLE|REQUIERE_VERIFICACION`) **siempre** sale del motor; la IA solo agrega `explicacion`.
- Si la `citaLiteral` devuelta por Gemini no aparece textualmente en un fragmento recuperado → se descarta y se usa el modo extractivo.

### Privacidad en el flujo hacia Gemini (Ley 1581)
- **Nunca** se envía a Gemini: `alias`, `fechaNacimiento`, `codigoDane` ni ningún dato del perfil.
- Solo viaja: código del trámite o de la evaluación, su estado determinista y los fragmentos normativos públicos recuperados.
- Motivo adicional: en el nivel gratuito de la API de Gemini, Google puede usar los datos enviados para mejorar sus productos.

---

## 5. Comunicación y eventos
- Consultas entre módulos: llamadas síncronas en el mismo proceso a través de puertos (sin HTTP interno → favorece `NFR-01`).
- Efectos secundarios: `EventBus` tipado en memoria (`LineaDeTiempoCalculada`, `EvaluacionGratuidadEmitida`, `ExplicacionGenerada`, `ExplicacionDegradada`, `DatasetIngestado`, `FuenteExternaDegradada`). Detalle en [DIS-03](02-diseno/DIS-03-eventos-dominio.md).

## 6. Despliegue (docker-compose)
| Servicio | Imagen | Rol |
|---|---|---|
| `db` | `pgvector/pgvector:pg16` | Catálogos, reglas, índice RAG |
| `migrate` | app | `drizzle-kit migrate` + carga de datos semilla (una vez) |
| `app` | build de Next.js | UI + API |
| `ingesta` | app (perfil `ingesta`) | ETL opcional desde portales reales |
| `mcp` | app (perfil `mcp`, SHOULD) | Servidor MCP de solo lectura |

## 7. Variables de entorno (`.env.example`)
```dotenv
DATABASE_URL=postgres://siembra:siembra@db:5432/siembra
EXPLICADOR_MODO=gemini            # gemini | extractivo | fake
GEMINI_API_KEY=                   # vacío => se fuerza modo extractivo
GEMINI_MODEL=gemini-3.5-flash-lite  # probado el 2026-12-05; verificar vigencia en AI Studio
GEMINI_EMBEDDING_MODEL=           # sin uso en el MVP (recuperación léxica)
RAG_TIMEOUT_MS=3000
BREAKER_TIMEOUT_MS=2000
LOG_LEVEL=info
```
