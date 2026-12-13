# Siembra Futuro

> *Lo que tu hijo necesita, en el momento justo.*

Plataforma **determinista** para padres y acudientes en Colombia que integra, en una sola línea de tiempo por hijo:

- **Trámites normativos** por edad y sexo (`VENCIDO`, `ACTUAL`, `FUTURO`) con fuentes oficiales (Registraduría, MinSalud PAI, Decreto 64/2020, ICFES, Ley 1861/2017).
- **Colegios del municipio** ordenados por puntaje Saber 11 (hijos de 3 a 17 años).
- **Educación superior y becas** (SNIES/MEN, Política de Gratuidad v8, Distinción Andrés Bello e ICETEX informativo para 15+ años).
- **Explicación normativa asistida por IA** (`RF-06`) con cita literal, sin alterar jamás las decisiones del motor determinista.
- **Privacidad por diseño** (Ley 1581 de 2012): sin login ni PII en el servidor; el alias y el perfil viven en el navegador.

**Estado:** prototipo del Entregable 2 (`v0.2.0`). Arquitectura, contratos, eventos, diagramas y trazabilidad están documentados en [`requerimientos/`](requerimientos/) y [`docs/`](docs/).

---

## 1. Inicio rápido con Docker

### Requisitos previos

| Requisito | Versión / nota |
|---|---|
| Docker Engine o Docker Desktop | Con **Docker Compose v2** (`docker compose`, no `docker-compose`) |
| Node.js | **>= 24** (solo para pruebas y desarrollo local; la app en Docker ya trae Node 24) |
| npm | Incluido con Node |
| Puerto libre | `3000` para la app y `54329` para PostgreSQL, o cámbielos (ver §2) |

No necesita clonar datos ni descargar normas: la semilla de municipios, colegios, programas y el índice normativo están versionados en `data/`.

### Arranque completo

```bash
git clone <URL-del-repositorio>
cd Siembra-futuro
cp .env.example .env
docker compose up --build
```

La primera ejecución:

1. Construye la imagen de la app.
2. Levanta PostgreSQL 16 con `pgvector`.
3. Ejecuta `migrate`: migraciones, semilla y índice RAG.
4. Arranca Next.js en `http://localhost:3000`.

Abra **http://localhost:3000** en el navegador.

### Verificación

Con la app corriendo:

```bash
curl -sS http://localhost:3000/api/v1/health
# {"estado":"ok","servicio":"siembra-futuro"}

curl -sS http://localhost:3000/api/v1/ready
# {"estado":"listo","chequeos":{"baseDatos":"ok","pgvector":"ok"}}
```

`/health` solo comprueba que el proceso responde. `/ready` comprueba PostgreSQL y `pgvector`; devuelve `503` si la base de datos no está lista.

```bash
docker compose ps          # app y db deben estar "healthy"
docker compose logs -f app # logs de la aplicación
docker compose down        # detener (conserva la base de datos)
docker compose down -v     # detener y borrar la base de datos
```

### Puertos configurables

Edite `.env`:

```env
APP_HOST_PORT=3400
DB_HOST_PORT=54330
DATABASE_URL=postgres://siembra:siembra@localhost:54330/siembra
```

Luego recree los servicios:

```bash
docker compose up -d --build
```

- `APP_HOST_PORT` publica la UI/API en ese puerto del host.
- `DB_HOST_PORT` publica PostgreSQL en ese puerto del host.
- Si cambia `DB_HOST_PORT`, actualice también `DATABASE_URL` para las pruebas que corren en el host.

---

## 2. Configuración del explicador (`gemini` vs. `extractivo`)

El archivo `.env.example` ya trae los valores por defecto. Las variables relevantes:

| Variable | Valores | Efecto |
|---|---|---|
| `EXPLICADOR_MODO` | `gemini` \| `extractivo` \| `fake` | Modo de la capa explicativa `RF-06` |
| `GEMINI_API_KEY` | clave de Google AI Studio | Necesaria solo en modo `gemini` |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Modelo probado el 2026-12-05 |
| `RAG_TIMEOUT_MS` | `3000` | Si Gemini tarda más, se muestra solo la cita oficial |

### Modo `gemini`

1. Copie `.env.example` a `.env`.
2. Obtenga una clave en <https://aistudio.google.com/apikey>.
3. Complete:

```env
EXPLICADOR_MODO=gemini
GEMINI_API_KEY=su_clave
GEMINI_MODEL=gemini-3.5-flash-lite
```

4. Reinicie la app:

```bash
docker compose up -d app
```

Muestra la **cita literal** del artículo y un **resumen en lenguaje claro** generado por Gemini. Nunca se envían datos del perfil: solo el tema, el estado ya calculado y el texto público de la norma.

> La cuota gratuita permite unas 10 explicaciones nuevas por minuto. Las repetidas salen de la caché del servidor y no consumen cuota. Si Gemini responde `429`/`503` o supera el timeout, la app muestra la cita oficial sin resumen y registra `ExplicacionDegradada`; el estado determinista no cambia.

### Modo `extractivo` (sin API key)

```env
EXPLICADOR_MODO=extractivo
GEMINI_API_KEY=
```

No requiere red ni clave. Muestra únicamente la cita literal del artículo oficial. Si deja `EXPLICADOR_MODO=gemini` pero no hay `GEMINI_API_KEY` válida, la app arranca en modo extractivo y lo advierte en el log.

### Modo `fake`

Solo para pruebas automatizadas: genera un resumen de plantilla. No usar en la demostración.

---

## 3. Desarrollo y pruebas locales (sin Docker para la app)

La app puede ejecutarse con Node local y la base de datos en Docker.

```bash
# 1) Dependencias
npm ci

# 2) Configuración
cp .env.example .env

# 3) Base de datos (PostgreSQL + pgvector en localhost:54329)
docker compose up -d db --wait

# 4) Migraciones + semilla + índice normativo
npm run db:setup

# 5) Servidor de desarrollo
npm run dev
```

Abra `http://localhost:3000`. `DATABASE_URL` de `.env.example` ya apunta a `localhost:54329`, que es el puerto que publica el servicio `db`.

Para producción local:

```bash
npm run build
npm start
```

---

## 4. Pruebas automáticas

### Comandos exactos de `package.json`

| Comando | Qué verifica | ¿Necesita PostgreSQL? | Resultado de referencia (2026-12-07) |
|---|---|---|---|
| `npm run typecheck` | TypeScript estricto (`tsc --noEmit`) | No | ✅ Sin errores |
| `npm run lint` | ESLint (Next.js + reglas del proyecto) | No | ✅ Sin errores |
| `npm run lint:arch` | Reglas de arquitectura con dependency-cruiser | No | ✅ 101 módulos, 257 dependencias, 0 violaciones |
| `npm run openapi:check` | `docs/api/openapi.yaml` sincronizado con los contratos `zod` | No | ✅ Sincronizado |
| `npm run skills:check` | Copias de skills sincronizadas con `/skills` | No | ✅ 5 skills E2 + 2 skills E1 |
| `npm run ui:audit` | Sistema visual y reglas de la UI (skill `frontend-design-system`): sin reglas de negocio ni PII en la UI, colores solo como tokens, contraste AA | No | ✅ PASS, 0 hallazgos |
| `npm test` | Pruebas unitarias (Vitest), incluidas las de la UI y del auditor (`tests/unit/ui/`) | No | ✅ 26 archivos, **213 pruebas** (39 de la UI) |
| `npm run test:integration` | Endpoints contra PostgreSQL real | **Sí** | ✅ 6 archivos, **35 pruebas** |
| `npm run test:bdd` | Escenarios Gherkin de `docs/specs/features` | **Sí** | ✅ **21 escenarios**, 96 pasos |
| `npm run test:coverage` | Cobertura de dominio/kernel (umbral 90 %) | No | Opcional |

### Orden recomendado desde cero

```bash
# Estático y unitario (no necesita base de datos)
npm run typecheck
npm run lint
npm run lint:arch
npm run openapi:check
npm run skills:check
npm run ui:audit
npm test

# Integración y BDD (levantan y siembran la base de datos)
docker compose up -d db --wait
npm run test:integration
npm run test:bdd

# Al terminar
docker compose down
```

`test:integration` y `test:bdd` ejecutan su propio `globalSetup`: aplican migraciones, cargan la semilla y reconstruyen el índice normativo antes de correr. Solo requieren que PostgreSQL esté disponible en `DATABASE_URL`.

> **Carga (k6):** `npm run test:load` **no existe todavía**. CAL-07 está pendiente, por eso no se reportan percentiles P95/P99 ni RPS sostenidos. Ver §8.

### Prueba de navegador (opcional)

La guía de uso incluye 26 casos ejecutados en un navegador real: [`docs/entregable-2/guia-de-uso.md`](docs/entregable-2/guia-de-uso.md). Para repetirlos:

```bash
npm install --no-save playwright-core
MODO=extractivo node docs/entregable-2/evidencia/e2e-guia.mjs docs/entregable-2/capturas
```

---

## 5. Mapa del repositorio

```text
.
├── src/
│   ├── app/                         # Next.js: UI y Route Handlers /api/v1
│   │   ├── _ui/                     # Componentes, formulario y perfiles en localStorage
│   │   └── api/v1/                  # 8 endpoints HTTP
│   ├── modules/                     # Monolito modular hexagonal
│   │   ├── perfil-familiar/         # RF-01: validación, DIVIPOLA, edad
│   │   ├── normativa-tramites/      # RF-02: motor determinista de 8 trámites
│   │   ├── oferta-educativa/        # RF-03..RF-05: colegios, programas, Gratuidad
│   │   ├── fuentes-publicas/        # ACL: normalización de datasets públicos
│   │   └── asistente-normativo/     # RF-06: RAG, Gemini, guardia determinista
│   ├── contratos/                   # Esquemas zod de API y eventos (fuente de OpenAPI)
│   ├── shared/                      # kernel (dominio puro) e infraestructura común
│   ├── db/                          # Esquema Drizzle (migraciones en /drizzle)
│   └── config/                      # Variables de entorno validadas con zod
├── skills/                          # Fuente única de las skills del Entregable 2
│   ├── layer-boundary-guard/        # Arquitectura: capas, fronteras, RF-06 y PII
│   ├── api-contract-sync/           # Programación: zod, OpenAPI, handlers, pruebas y RTM
│   ├── gherkin-step-implementer/    # Pruebas: pasos de Cucumber sin pruebas engañosas
│   ├── normativa-source-verifier/   # Dominio: cada regla contra su cita en data/normativa
│   ├── frontend-design-system/      # Interfaz web y móvil (npm run ui:audit)
│   └── revision-humana.md           # Registro de errores de la IA y validaciones
├── docs/
│   ├── adr/                         # ADR-001..009 y tabla comparativa de NFR
│   ├── api/                         # openapi.yaml generado y eventos.md
│   ├── specs/                       # DDD, SDD, features BDD, RTM y diagramas Mermaid
│   └── entregable-2/                # Guía de uso, bitácora, capturas y evidencias E2E
├── tests/
│   ├── unit/                        # Vitest: dominio, kernel, contratos y adaptadores
│   ├── integration/                 # Vitest contra PostgreSQL real
│   └── bdd/                         # Cucumber + Gherkin
├── evals/                           # Evaluación del código de la IA (npm run evals, ver evals/README.md)
├── scripts/                         # Seed, OpenAPI, índice RAG y sincronización de skills
├── data/                            # Semilla CSV y texto normativo versionado
├── drizzle/                         # Migraciones SQL
├── requerimientos/                  # Backlog del Entregable 2 y su tablero
├── docker-compose.yml               # db + migrate + app
├── Dockerfile                       # Imagen multi-etapa (Node 24 Alpine)
└── package.json                     # Scripts y dependencias
```

### Enlaces clave

- **Requerimientos y tablero:** [`requerimientos/README.md`](requerimientos/README.md)
- **Arquitectura:** [`requerimientos/arquitectura.md`](requerimientos/arquitectura.md)
- **Decisiones (ADR):** [`docs/adr/`](docs/adr/)
- **Contratos HTTP:** [`docs/api/openapi.yaml`](docs/api/openapi.yaml)
- **Eventos de dominio:** [`docs/api/eventos.md`](docs/api/eventos.md)
- **Especificaciones y RTM:** [`docs/specs/`](docs/specs/)
- **Diagramas Mermaid:** [`docs/specs/diagrams/`](docs/specs/diagrams/)
- **Skills del E2:** [`skills/`](skills/) (sincronizar con `npm run skills:sync`)

---

## 6. Arquitectura resumida

Monolito modular hexagonal con cinco módulos y tres capas por módulo:

```text
Route Handler / UI  →  application (casos de uso + puertos)  →  domain (reglas puras)
                              ↓
                       infrastructure (Drizzle, Gemini, HTTP)
```

- **`domain/`** no importa Next.js, Drizzle, `pg`, Gemini, `pino` ni `fetch`; las reglas son funciones puras y deterministas.
- **`application/`** orquesta casos de uso y recibe dependencias por puertos.
- **`infrastructure/`** implementa PostgreSQL, Gemini y el reloj del sistema.
- Los módulos se comunican solo por su `index.ts` y por eventos en memoria (`EventBus`).
- La IA vive únicamente en `asistente-normativo/infrastructure` y nunca decide el estado.

Reglas ejecutables: [`AGENTS.md`](AGENTS.md), [`.dependency-cruiser.cjs`](.dependency-cruiser.cjs) y `npm run lint:arch`.
Diagramas C4 y de despliegue: [`docs/specs/diagrams/`](docs/specs/diagrams/).

### API `/api/v1`

| Método | Ruta | Requerimiento |
|---|---|---|
| `POST` | `/linea-de-tiempo` | RF-01, RF-02 |
| `GET` | `/municipios?q=` | RF-01 |
| `GET` | `/municipios/{codigoDane}/colegios` | RF-03 |
| `GET` | `/municipios/{codigoDane}/programas` | RF-04 |
| `POST` | `/gratuidad/evaluaciones` | RF-05 |
| `POST` | `/explicaciones` | RF-06 |
| `GET` | `/health` | NFR-04 |
| `GET` | `/ready` | NFR-04 |

Contrato generado desde zod: [`docs/api/openapi.yaml`](docs/api/openapi.yaml). Errores en `application/problem+json` (RFC 9457) con `requestId` y `codigo`.

---

## 7. Privacidad

- Se piden **solo** fecha de nacimiento, sexo registrado y municipio; el **alias** es local.
- **No** se piden nombres reales, documentos de identidad ni datos de salud (Ley 1581 de 2012).
- El alias y los perfiles se guardan solo en `localStorage`; el servidor calcula y no persiste perfiles.
- Los logs redactan `fechaNacimiento` y no registran respuestas de Sisbén, estrato ni población priorizada.
- Gemini recibe solo tema, estado ya calculado y fragmentos públicos de la norma.

Evidencia: `tests/integration/esquema-sin-pii.test.ts` (0 columnas de PII) y los 22 casos E2E de la [guía de uso](docs/entregable-2/guia-de-uso.md).

---

## 8. Limitaciones y alcance

- **Sin corrida k6 en entorno local.** No hay percentiles P95/P99 ni RPS medidos para NFR-01, NFR-02 y NFR-03; CAL-07 está pendiente. La suite funcional verifica reglas y contratos, no latencia bajo carga.
- **NFR-04:** el arranque y `/ready` se verificaron; el circuit breaker con fallback a snapshot (IMP-05) y la simulación de fallos CAL-08 quedan como trabajo futuro. No hay medición de disponibilidad mensual, RTO ni RPO.
- **Municipios con datos educativos:** solo Medellín (`05001`), Bogotá (`11001`) y San José del Guaviare (`95001`). En los demás, trámites y Gratuidad funcionan y los bloques educativos muestran un aviso.
- **Colegios:** se usa el periodo 2022-4 del dataset `kgxf-xxbe` porque los resultados Saber 11 de 2024 no están publicados; la UI lo advierte.
- **Programas:** matrícula MEN 2021 (`5wck-szir`), el dataset nacional más reciente con nivel y modalidad.
- **Explicación sin cita:** vacunación PAI, inscripción a Saber 11 y cédula no tienen texto normativo descargable indexado; se muestra el enlace oficial.
- **Gemini:** la cuota gratuita limita las explicaciones nuevas a unas 10 por minuto; las repetidas usan caché. El servidor MCP de `RF-06` no está implementado.
- **Sin enlace compartible:** un enlace pondría la fecha de nacimiento en la URL.

Origen de datasets y normas: [`data/seed/FUENTES.md`](data/seed/FUENTES.md).

---

## 9. Estado verificado

Verificación ejecutada el **2026-12-06** y repetida el **2026-12-07** tras el rediseño de la interfaz:

| Evidencia | Resultado |
|---|---|
| `docker compose up --build --wait` desde volumen vacío | ✅ app y db `healthy`; `/api/v1/ready` → `200` (`baseDatos: ok`, `pgvector: ok`) |
| `npm test` | ✅ 213 pruebas unitarias en 26 archivos, 39 de ellas de la UI (174 el 2026-12-06) |
| `npm run test:integration` | ✅ 35 pruebas contra PostgreSQL 16 |
| `npm run test:bdd` | ✅ 21 escenarios, 96 pasos |
| `npm run typecheck`, `lint`, `lint:arch`, `openapi:check`, `skills:check`, `ui:audit` | ✅ En verde |
| E2E navegador real (2026-12-05) | ✅ 22/22 en modo Gemini y 22/22 en extractivo |
| E2E navegador real (2026-12-07, interfaz rediseñada, build de producción) | ✅ 26/26 en extractivo |
| Validación de las 5 skills con violaciones sembradas (2026-12-07, en copias aisladas) | ✅ `layer-boundary-guard` 3/3, `api-contract-sync` 3/3, `normativa-source-verifier` 3/3, `gherkin-step-implementer` 3/3 mutaciones, `frontend-design-system` 4 mutaciones ([`revision-humana.md`](skills/revision-humana.md) filas 19–23; todas las filas con revisor) |

Resultados crudos del E2E: [`resultados-e2e-gemini-2026-12-05.json`](docs/entregable-2/evidencia/resultados-e2e-gemini-2026-12-05.json) [`resultados-e2e-extractivo-2026-12-05.json`](docs/entregable-2/evidencia/resultados-e2e-extractivo-2026-12-05.json) y [`resultados-e2e-extractivo-2026-12-07.json`](docs/entregable-2/evidencia/resultados-e2e-extractivo-2026-12-07.json). Bitácora completa: [`docs/entregable-2/bitacora-generacion.md`](docs/entregable-2/bitacora-generacion.md).

---

## 10. Créditos y contexto académico

Proyecto del curso **Ingeniería de Software con IA** (Grupo 04). El 100 % del código y la configuración fue generado por IA bajo supervisión humana; los errores y hallazgos reales están registrados en [`skills/revision-humana.md`](skills/revision-humana.md).

| Integrante | Trabajo liderado |
|---|---|
| Juan David Carranza Sánchez | Arquitectura (ADR, C4), núcleo determinista de trámites y capa RAG/Gemini |
| Juan Felipe Alonso Robayo | Base de datos, contratos de API y eventos, primera interfaz y datos semilla |
| Edgar Fernando Vega Morales | Skills `gherkin-step-implementer`, `normativa-source-verifier` y `frontend-design-system`; validación de las 5 skills con violaciones sembradas; rediseño de la línea de tiempo, bienvenida, aviso de almacenamiento local y borrado de datos; pruebas, Docker, bitácora, revisión humana e informe |

Detalle de roles: [`docs/entregable-2/grupo-4-e2.md`](docs/entregable-2/grupo-4-e2.md) §1. Conclusiones del trabajo con IA: §6.5 del mismo informe.

- Informe del Entregable 1: [`docs/entregable-1/grupo-4-e1.md`](docs/entregable-1/grupo-4-e1.md)
- Guía de uso del prototipo: [`docs/entregable-2/guia-de-uso.md`](docs/entregable-2/guia-de-uso.md)
- Backlog y criterios de aceptación: [`requerimientos/`](requerimientos/)
