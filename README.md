# Siembra Futuro

> *Lo que tu hijo necesita, en el momento justo.*

Plataforma **determinista** para padres y acudientes en Colombia que integra, en una sola línea de tiempo por hijo:

- **Trámites normativos** por edad y sexo (`VENCIDO`, `ACTUAL`, `FUTURO`) con fuentes oficiales (Registraduría, MinSalud PAI, Decreto 64/2020, ICFES, Ley 1861/2017).
- **Colegios del municipio** ordenados por puntaje Saber 11 (hijos de 3 a 17 años).
- **Educación superior y becas** (SNIES/MEN, Política de Gratuidad v8, Distinción Andrés Bello e ICETEX informativo para 15+ años).
- **Explicación normativa asistida por IA** (`RF-06`) con cita literal, sin alterar jamás las decisiones del motor determinista.
- **Privacidad por diseño** (Ley 1581 de 2012): sin login ni PII en el servidor; el alias y el perfil viven en el navegador.

**Estado:** Entregable 3 (`v1.0.0`): pruebas, seguridad y evaluación del código generado por IA. Informe: [`grupo-4-e3.pdf`](docs/entregable-3/grupo-4-e3.pdf). La arquitectura, los contratos y la trazabilidad están en [`requerimientos/`](requerimientos/) y [`docs/`](docs/).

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
git clone https://github.com/JuanFelipeAlonsoRobayo/Siembra-futuro.git
cd Siembra-futuro
git checkout entregable-3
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
- `DB_HOST_PORT` publica PostgreSQL en ese puerto, solo para el propio equipo (`127.0.0.1`).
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

## 4. Pruebas, rendimiento, seguridad y evals

| Sección | Qué ejecuta | Necesita |
|---|---|---|
| 4.1 | Análisis estático, unitarias y cobertura | Solo `npm ci` |
| 4.2 | Integración y BDD | PostgreSQL |
| 4.3 | Rendimiento P95/P99 | App levantada |
| 4.4 | Seguridad | App en un proyecto de Compose aislado |
| 4.5 | Pipeline de `/evals` | `GEMINI_API_KEY` solo para el juez |
| 4.6 | Informe en PDF | Docker |

Los comandos están escritos para Bash (en Windows, Git Bash). Después de clonar, ejecute una vez:

```bash
npm ci
npm run skills:sync
```

### 4.1 Análisis estático y pruebas unitarias

```bash
npm run typecheck
npm run lint
npm run lint:arch
npm run openapi:check
npm run skills:check
npm run ui:audit
npm run test:coverage
```

| Comando | Qué verifica | Referencia (2026-12-14) |
|---|---|---|
| `npm run typecheck` | TypeScript estricto | Sin errores |
| `npm run lint` | ESLint | Sin errores |
| `npm run lint:arch` | Capas y fronteras entre módulos | 0 violaciones en 101 módulos |
| `npm run openapi:check` | `docs/api/openapi.yaml` sincronizado con los contratos `zod` | Sincronizado |
| `npm run skills:check` | Copias de las skills iguales a su fuente | 7 de `/skills` y 2 del E1 |
| `npm run ui:audit` | Sistema visual, sin reglas de negocio ni PII en la UI | 0 hallazgos |
| `npm test` | Pruebas unitarias | 29 archivos, **243 pruebas** |
| `npm run test:coverage` | Lo anterior, con un mínimo de 80 % **por archivo** en dominio, aplicación y kernel | 99,66 % de líneas y 97,85 % de ramas |

### 4.2 Integración y BDD

```bash
docker compose up -d db --wait
npm run test:integration   # 35 pruebas en 6 archivos
npm run test:bdd           # 21 escenarios, 96 pasos
```

Ambas aplican migraciones y cargan la semilla en la base de `DATABASE_URL` antes de correr.

### 4.3 Rendimiento (P95, P99 y RPS)

```bash
docker compose up -d --build --wait
npm run -s test:load > rendimiento.json
```

Tarda unos 2 minutos. Mide la línea de tiempo y los catálogos a 50 RPS, una mezcla sostenida a 100 RPS y un pico de 250 RPS. Si la app no está en el puerto 3000, agregue `BASE_URL=http://localhost:3400`. La ventana completa de 10 minutos que exige el SDD se ejecuta con `LOAD_NFR03_SECONDS=600`.

| Meta | Exigido | 12 de diciembre (Ryzen 5, Linux) | 14 de diciembre (Ryzen 9, Windows) |
|---|---|---|---|
| NFR-01 · Línea de tiempo, 50 RPS | P95 ≤ 150 ms; P99 ≤ 300 ms | 12,31 / 16,93 ms | **4,04 / 4,63 ms** |
| NFR-02 · Colegios, 50 RPS | P95 ≤ 250 ms; P99 ≤ 500 ms | 18,26 / 53,14 ms | **5,05 / 5,99 ms** |
| NFR-02 · Programas, 50 RPS | P95 ≤ 250 ms; P99 ≤ 500 ms | 20,43 / 26,40 ms | **5,90 / 7,16 ms** |
| NFR-03 · Sostenido | 100 RPS por 10 min | 100 RPS, solo 60 s | **100 RPS por 10 min** (60.000 peticiones) |
| NFR-03 · Pico, 15 s | 250 RPS | 188 RPS: **no cumple** | **250 RPS** |
| Errores 5xx | ≤ 0,5 % | 0 % | **0 %** |

Evidencia: [`rendimiento.json`](docs/entregable-3/evidencia/rendimiento.json) y [`rendimiento-v1.0.0.json`](docs/entregable-3/evidencia/rendimiento-v1.0.0.json).

### 4.4 Seguridad

La suite envía ataques reales, incluido `DROP TABLE`. Use un proyecto de Compose aparte, con su propio volumen:

```bash
APP_HOST_PORT=3410 DB_HOST_PORT=54331 docker compose -p sf-e3-security up -d --build --wait
BASE_URL=http://localhost:3410 npm run test:security   # 38 pruebas negativas
npm audit                                              # 0 altas y 0 críticas
docker compose -p sf-e3-security down -v               # borra solo el proyecto aislado
```

Si usa otro nombre de proyecto, indíquelo en `SECURITY_COMPOSE_PROJECT`: la suite lee los logs de ese proyecto y falla si no encuentra en ellos su propia petición. El comando actualiza [`seguridad-despues.json`](docs/entregable-3/evidencia/seguridad-despues.json). Amenazas y controles: [`modelado-amenazas.md`](docs/entregable-3/modelado-amenazas.md).

### 4.5 Pipeline de `/evals`

Evalúa si el código que produce la IA se puede integrar. Detalle: [`evals/README.md`](evals/README.md).

```bash
# Pipeline completo: grader determinista, juez LLM y calibración
npm run evals

# Por partes
npm run evals:determinista   # 26 casos, cada uno en una copia aislada; sin clave
npm run evals:juez           # juez Gemini, 2 corridas por caso; necesita GEMINI_API_KEY en .env
npm run evals:calibrar       # compara los graders con la calificación humana

# Sobre el repositorio
npm run evals:mutacion       # 36 mutaciones sobre el último commit; sin clave
BASE_URL=http://localhost:3410 npm run evals:repo   # con la app de 4.4 levantada
```

| Resultado | Determinista | Juez LLM |
|---|---|---|
| Parches de la IA aprobados | 20/20 | 19/20 |
| Defectos sembrados detectados | 4/6 | 6/6 |
| Acuerdo con el calificador humano | 50 % | 50 % (kappa 0) |

Los reportes quedan en [`evals/reportes/`](evals/reportes/). Cada corrida los reescribe; para recuperar los versionados: `git checkout -- evals/reportes`.

### 4.6 Informe en PDF

```bash
docker run --rm -v "$PWD:/w" -w /w python:3.12-slim sh -c "apt-get update -qq && apt-get install -y -qq libpango-1.0-0 libpangoft2-1.0-0 libharfbuzz-subset0 fonts-inter fonts-noto-core fonts-noto-mono && pip install -q markdown weasyprint && python scripts/build_e3_pdf.py"
```

En Git Bash de Windows, anteponga `MSYS_NO_PATHCONV=1` y use `$(cygpath -m "$PWD")` en lugar de `$PWD`.

### 4.7 Prueba de navegador (opcional)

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
├── skills/                          # Fuente única de las skills de los Entregables 2 y 3
│   ├── layer-boundary-guard/        # Arquitectura: capas, fronteras, RF-06 y PII
│   ├── api-contract-sync/           # Programación: zod, OpenAPI, handlers, pruebas y RTM
│   ├── gherkin-step-implementer/    # Pruebas: pasos de Cucumber sin pruebas engañosas
│   ├── normativa-source-verifier/   # Dominio: cada regla contra su cita en data/normativa
│   ├── frontend-design-system/      # Interfaz web y móvil (npm run ui:audit)
│   ├── security-audit-guard/        # Seguridad: controles del modelado contra el código (E3)
│   ├── test-quality-eval/           # Calidad de pruebas: mutación y pruebas engañosas (E3)
│   └── revision-humana.md           # Registro de errores de la IA y validaciones
├── docs/
│   ├── adr/                         # ADR-001..009 y tabla comparativa de NFR
│   ├── api/                         # openapi.yaml generado y eventos.md
│   ├── specs/                       # DDD, SDD, features BDD, RTM y diagramas Mermaid
│   ├── entregable-2/                # Guía de uso, bitácora, capturas y evidencias E2E
│   └── entregable-3/                # Informe, modelado de amenazas, bitácora y evidencias
├── tests/
│   ├── unit/                        # Vitest: dominio, kernel, contratos y adaptadores
│   ├── integration/                 # Vitest contra PostgreSQL real
│   ├── bdd/                         # Cucumber + Gherkin
│   ├── security/                    # Pruebas negativas contra la app levantada
│   └── load/                        # Rendimiento P95/P99 y RPS
├── evals/                           # Evaluación del código de la IA (npm run evals, ver evals/README.md)
├── scripts/                         # Seed, OpenAPI, índice RAG, skills e informes en PDF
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
- **Skills del E2 y del E3:** [`skills/`](skills/) (sincronizar con `npm run skills:sync`)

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
- Los logs redactan `fechaNacimiento`, `sexoRegistrado`, `alias` y `body` hasta tres niveles de anidamiento, y no registran respuestas de Sisbén, estrato ni población priorizada.
- Gemini recibe solo tema, estado ya calculado y fragmentos públicos de la norma.

Evidencia: `tests/integration/esquema-sin-pii.test.ts` (0 columnas de PII) y los 22 casos E2E de la [guía de uso](docs/entregable-2/guia-de-uso.md).

---

## 8. Limitaciones y alcance

- **Rendimiento:** medido en equipos locales, no en producción. El pico de 250 RPS se cumplió en un equipo de escritorio y no en un portátil (188 RPS). No hay P95 de `/explicaciones` (NFR-06).
- **Seguridad:** la aplicación no limita la tasa de peticiones; un despliegue público lo necesita en el proxy. La CSP permite `'unsafe-inline'`. Quedan 4 avisos moderados de `npm audit`, solo en la cadena de desarrollo de `drizzle-kit`.
- **Evals:** 20 tareas, un modelo y un intento por tarea. La calibración tiene un solo calificador, que aprobó 5 de los 6 casos con defecto sembrado: no basta para validar al juez.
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

Verificación del **2026-12-14** sobre el código de `v1.0.0`:

| Evidencia | Resultado |
|---|---|
| `docker compose up --build --wait` desde volumen vacío | app y db `healthy`; `/api/v1/ready` → `200` |
| `typecheck`, `lint`, `lint:arch`, `openapi:check`, `skills:check`, `ui:audit` | En verde |
| `npm run test:coverage` | 243 pruebas; todos los archivos ≥ 80 % |
| `npm run test:integration` | 35/35 |
| `npm run test:bdd` | 21 escenarios, 96 pasos |
| `npm run test:security` | 38/38 (antes del hardening, 32/38) |
| `npm run evals:mutacion` | 36/36 mutantes detectados (antes, 32/36) |
| `npm run evals:repo` | 8/8 chequeos en `PASS` |
| `npm run test:load` con `LOAD_NFR03_SECONDS=600` | NFR-01, NFR-02 y NFR-03 cumplidos; 0 errores |
| Navegador real, modo extractivo | [26/26](docs/entregable-3/evidencia/resultados-e2e-extractivo-v1.0.0.json) |

Bitácoras: [Entregable 2](docs/entregable-2/bitacora-generacion.md) y [Entregable 3](docs/entregable-3/bitacora-e3.md). Errores de la IA: [`skills/revision-humana.md`](skills/revision-humana.md).

---

## 10. Créditos y contexto académico

Proyecto del curso **Ingeniería de Software con IA** (Grupo 04). El 100 % del código y la configuración fue generado por IA bajo supervisión humana; los errores y hallazgos reales están registrados en [`skills/revision-humana.md`](skills/revision-humana.md).

| Integrante | Entregable 2 | Entregable 3 |
|---|---|---|
| Juan David Carranza Sánchez | Arquitectura (ADR, C4), núcleo determinista de trámites y capa RAG/Gemini | Skills `security-audit-guard` y `test-quality-eval`, prueba de mutación, README e informe |
| Juan Felipe Alonso Robayo | Base de datos, contratos de API y eventos, primera interfaz y datos semilla | Cobertura, rendimiento, modelado de amenazas, pruebas negativas y hardening |
| Edgar Fernando Vega Morales | Skills `gherkin-step-implementer`, `normativa-source-verifier` y `frontend-design-system`; validación de las 5 skills con violaciones sembradas; rediseño de la línea de tiempo, bienvenida, aviso de almacenamiento local y borrado de datos; pruebas, Docker, bitácora, revisión humana e informe | Golden Dataset, graders, juez LLM y calibración |

Detalle de roles: [`docs/entregable-2/grupo-4-e2.md`](docs/entregable-2/grupo-4-e2.md) §1. Conclusiones del trabajo con IA: §6.5 del mismo informe.

- Informe del Entregable 3: [`docs/entregable-3/grupo-4-e3.pdf`](docs/entregable-3/grupo-4-e3.pdf)
- Informe del Entregable 1: [`docs/entregable-1/grupo-4-e1.md`](docs/entregable-1/grupo-4-e1.md)
- Guía de uso del prototipo: [`docs/entregable-2/guia-de-uso.md`](docs/entregable-2/guia-de-uso.md)
- Backlog y criterios de aceptación: [`requerimientos/`](requerimientos/)
