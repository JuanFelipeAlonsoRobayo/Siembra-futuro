# Siembra Futuro — Informe técnico del Entregable 2

**Grupo 04** · Prototipo `v0.2.0` · 7 de diciembre de 2026

> *Lo que tu hijo necesita, en el momento justo.*

Este informe describe el sistema construido, las decisiones de arquitectura, el diseño detallado, el proceso de construcción con IA y una revisión crítica de sus límites. El repositorio de la rama `entregable-2` es la fuente de verdad: <https://github.com/JuanFelipeAlonsoRobayo/Siembra-futuro/tree/entregable-2>.

---

## 1. Equipo y Roles

El equipo decidió presentar el informe con **tres integrantes** y los correos registrados en la Entrega 1 (decisión B-02, confirmada el 2026-12-06). Cada integrante lideró una parte técnica y figura como revisor en `skills/revision-humana.md` y en `docs/entregable-2/bitacora-generacion.md`.

| Integrante | Correo | Rol técnico liderado | Artefactos principales |
|---|---|---|---|
| **Juan David Carranza Sánchez** | `jdcarranzas@unal.edu.co` | Arquitectura (ADR, diagramas C4), núcleo determinista de trámites y capa RAG/Gemini | `docs/adr/`, `docs/specs/diagrams/`, `src/modules/normativa-tramites/`, `src/modules/asistente-normativo/` |
| **Juan Felipe Alonso Robayo** | `Alonsofelipe8888@gmail.com` | Base de datos, contratos de API y eventos, frontend y datos semilla | `src/db/schema/`, `src/contratos/`, `src/app/_ui/`, `data/seed/`, `docs/api/` |
| **Edgar Fernando Vega Morales** | `ferchogmv15@gmail.com` | Skills de control IA (`/skills`) y su validación, pruebas (unitarias, integración y BDD), rediseño de la interfaz, Docker y revisión/documentación | `skills/`, `tests/`, `src/app/_ui/`, `docker-compose.yml`, `README.md`, `docs/entregable-2/` |

**Cómo se repartió el trabajo.** La arquitectura y el núcleo determinista quedaron bajo la responsabilidad de Juan David; la persistencia, los contratos y la primera interfaz bajo la de Juan Felipe; y la calidad, la operación y la documentación bajo la de Edgar. Edgar creó tres de las cinco skills (`gherkin-step-implementer`, `normativa-source-verifier` y `frontend-design-system`), validó las cinco con violaciones sembradas en copias aisladas, rediseñó la línea de tiempo y agregó la bienvenida, el aviso de almacenamiento local y el borrado de datos, y llevó la bitácora y el registro de revisión humana. La separación no fue rígida: las decisiones de arquitectura se discutieron en equipo y cada integrante revisó filas de la bitácora y del registro de errores de la IA. La revisión cruzada se ve en la columna `Revisor` de `docs/entregable-2/bitacora-generacion.md` y en la última columna de `skills/revision-humana.md`: ninguna revisión quedó sin nombre.

**Regla del curso.** El 100 % del código y de la configuración fue generado por IA bajo supervisión humana. Las herramientas fueron **Claude Code** (Claude Opus 5.5) y **OpenCode** (DeepSeek V4.1 Flash Free). La bitácora registra 19 entradas con el prompt, los archivos generados, la verificación ejecutada y el commit; el registro de revisión humana acumula 20 errores reales con su corrección y prevención, más 4 corridas de validación de skills.

**Artefactos de control del equipo.** Además del código, el repositorio conserva la bitácora de generación ([`docs/entregable-2/bitacora-generacion.md`](bitacora-generacion.md)), el registro de errores de la IA ([`skills/revision-humana.md`](../../skills/revision-humana.md)), la matriz de trazabilidad ([`docs/specs/rtm.csv`](../../docs/specs/rtm.csv)), las cinco skills del E2 ([`skills/`](../../skills/)) y la guía de uso ([`docs/entregable-2/guia-de-uso.md`](guia-de-uso.md)). Este informe se apoya en esos artefactos, no en la memoria del equipo.

---

## 2. Resumen del Sistema y Prototipo

### 2.1 El problema y la solución

En Colombia, la información oficial que un padre necesita sobre cada hijo está fragmentada entre Registraduría, MinSalud, ICFES, MEN/SNIES e ICETEX. No existe una vista única que diga **qué trámite corresponde ahora**, **qué colegios del municipio tienen mejor Saber 11**, **qué programas de educación superior hay cerca** y **si el hogar podría acceder a la Política de Gratuidad**. Siembra Futuro resuelve esa fragmentación con una **línea de tiempo determinista por hijo**, sin login y sin almacenar datos personales en el servidor.

El sistema pide solo tres datos del hijo —fecha de nacimiento, sexo registrado y municipio— más un alias que nunca sale del navegador. Con eso calcula:

- **8 trámites normativos** clasificados como `VENCIDO`, `ACTUAL` o `FUTURO` según edad (en días o años) y sexo, con la norma oficial que respalda cada uno.
- **Colegios del municipio** ordenados por puntaje Saber 11 para hijos de 3 a 17 años, con fuente y fecha de corte.
- **Programas de educación superior** (técnico, tecnológico y universitario; presencial, virtual o a distancia) desde los 15 años, con oferta destacada cuando el municipio no tiene universidad presencial.
- **Elegibilidad orientativa a Gratuidad v8** (`ELEGIBLE`, `NO_ELEGIBLE`, `REQUIERE_VERIFICACION`) según los 3 numerales del Art. 11, más información de ICETEX y la Distinción Andrés Bello.
- **Explicación normativa en lenguaje claro** con cita literal, generada por Gemini o en modo extractivo, sin poder alterar jamás el estado determinista.

### 2.2 Funcionalidades operativas y evidencia

| Funcionalidad | Estado | Evidencia ejecutada (2026-12-05/07) |
|---|---|---|
| RF-01 · Perfil mínimo, DIVIPOLA y edad | Operativa | Pruebas unitarias de validación y fechas; 3 escenarios BDD; `POST /linea-de-tiempo` y `GET /municipios` cubiertos por integración |
| RF-02 · Línea de tiempo de 8 trámites | Operativa | 4 escenarios BDD; recién nacido de 27 días en `ACTUAL` y a los 32 en `VENCIDO`; situación militar solo para sexo masculino; 1 000 casos fast-check por propiedad |
| RF-03 · Colegios Saber 11 | Operativa | 1 511 colegios semilla; orden descendente por puntaje; aviso del periodo 2022-4; 3 escenarios BDD |
| RF-04 · Programas SNIES | Operativa | 2 901 programas semilla; filtros por sector, nivel y modalidad; oferta destacada en San José del Guaviare; 3 escenarios BDD |
| RF-05 · Gratuidad v8 | Operativa | 5 escenarios BDD; 9 grupos del Art. 11; 1 000 casos fast-check; caso Sisbén D + estrato 2 → `ELEGIBLE` |
| RF-06 · Explicación con cita | Operativa | 22/22 casos E2E en modo Gemini y 22/22 en extractivo (2026-12-05); 26/26 en extractivo sobre la interfaz rediseñada (2026-12-07); 18/18 citas literales verificadas; degradación por 429/503/timeout |
| Interfaz web y móvil · línea de tiempo | Operativa | Sistema visual único (tokens `--sf-…`, Plus Jakarta Sans + Fraunces); marcador "Usted está aquí", vencidos resaltados y "Ya lo hicimos" solo en `localStorage`; bienvenida, aviso de almacenamiento local y "Borrar todos mis datos"; `npm run ui:audit` PASS; 39 pruebas de la UI; 0 px de desborde a 375 px; contraste ≥ 4,5:1 |
| Privacidad (Ley 1581) | Verificada | 0 columnas de PII en `information_schema`; 37 peticiones E2E y 0 con alias ni con marcas de "hecho"; logs sin fechas de nacimiento |
| Operación con Docker | Verificada | `docker compose up --build --wait` desde volumen vacío; `/health` y `/ready` en 200; app y BD `healthy` |

Los datos educativos cubren tres municipios: Medellín (`05001`), Bogotá (`11001`) y San José del Guaviare (`95001`). En los demás, los trámites y la Gratuidad siguen funcionando y los bloques educativos muestran un aviso. Los resultados Saber 11 son del periodo 2022-4 (`kgxf-xxbe`) porque los de 2024 no están publicados; los programas son de matrícula MEN 2021 (`5wck-szir`), el dataset nacional más reciente con nivel y modalidad. La interfaz muestra siempre la fuente y la fecha de corte.

La pantalla principal es la **línea de tiempo** del hijo: un riel vertical con el marcador "Usted está aquí" y la edad que calcula el motor; antes del marcador, lo hecho (chulo verde) y lo vencido (borde rojo); después, "Hágalo ahora" (azul) y "Más adelante". La interfaz solo traduce el estado del motor: no calcula edades ni fechas, y "Ya lo hicimos" es una marca del padre guardada en su navegador, no un estado oficial.

![Línea de tiempo de un hijo de 18 años (corrida E2E del 2026-12-07): un trámite marcado como hecho, seis vencidos, el marcador "Usted está aquí" y la situación militar en "Hágalo ahora".](capturas/11-linea-de-tiempo.png)

![Explicación de la situación militar en modo extractivo: el estado `ACTUAL` lo calcula el motor y la cita literal de la Ley 1861 de 2017 se verifica contra el texto oficial; en modo Gemini se agrega un resumen en lenguaje claro.](capturas/05-explicacion-militar.png)

### 2.3 Cómo se pone en marcha

```bash
git clone https://github.com/JuanFelipeAlonsoRobayo/Siembra-futuro.git
cd Siembra-futuro
git checkout entregable-2
cp .env.example .env
docker compose up --build
```

La primera ejecución crea las tablas, carga la semilla de municipios, colegios, programas y reglas, indexa las normas y arranca Next.js en `http://localhost:3000` (o en `APP_HOST_PORT`). Para verificar: `GET /api/v1/health` responde `200` con el proceso vivo y `GET /api/v1/ready` responde `200` cuando PostgreSQL y `pgvector` están listos. La guía completa, con los 26 casos probados en navegador real, está en [`guia-de-uso.md`](guia-de-uso.md).

---

## 3. Arquitectura del Sistema

### 3.1 De los 3 contextos del E1 a los 5 módulos del E2

El Entregable 1 definió tres Bounded Contexts: `PerfilFamiliar`, `NormativaYTramites` y `OfertaEducativaYBecas`. El E2 conserva esos contextos y agrega dos módulos de soporte para aislar responsabilidades que antes estaban mezcladas: `fuentes-publicas` (Anti-Corruption Layer para los datasets) y `asistente-normativo` (conformista de solo lectura para la IA). El resultado es un **monolito modular hexagonal** con cinco módulos y tres capas por módulo.

| Módulo | Bounded Context | Responsabilidad | ¿Usa IA? |
|---|---|---|---|
| `perfil-familiar` | PerfilFamiliar | Validar el perfil, calcular edad y normalizar DIVIPOLA | No |
| `normativa-tramites` | NormativaYTramites | Motor de los 8 trámites y de la línea de tiempo | No |
| `oferta-educativa` | OfertaEducativaYBecas | Colegios, programas y evaluación de Gratuidad | No |
| `fuentes-publicas` | ACL | Normalización de datasets, snapshots y datos semilla | No |
| `asistente-normativo` | Conformista de solo lectura | Explicación con RAG (Gemini o extractivo) y cita literal | **Sí** |

Las capas son `domain/` (reglas puras, sin I/O ni frameworks), `application/` (casos de uso y puertos) e `infrastructure/` (Drizzle, Gemini, HTTP). Un módulo solo se importa a través de su `index.ts`; `src/app/**` solo valida, orquesta y traduce errores HTTP. Las reglas se verifican con `dependency-cruiser` (`npm run lint:arch`: **101 módulos, 257 dependencias, 0 violaciones**) y con la skill `layer-boundary-guard`.

### 3.2 La frontera determinista ↔ IA

La decisión central del sistema es que **la IA nunca decide**. El motor determinista produce un `ResultadoDeterminista` congelado (`Readonly` + `Object.freeze`); el módulo `asistente-normativo` recibe ese resultado y solo agrega una `explicacion`. La respuesta final se arma con el `estado` del motor, no con el del modelo.

```text
Motor determinista ──► ResultadoDeterminista (congelado)
                               │
                               ▼
                 asistente-normativo.explicar(resultado)
                               │  timeout RAG_TIMEOUT_MS = 3000 ms
                  ┌────────────┼─────────────────┐
            modo gemini   modo extractivo    fallo / timeout
                  │            │                 │
                  ▼            ▼                 ▼
        cita literal      fragmento         degradado: true
        verificada        literal           + referencia oficial
                  └────────────┴─────────────────┘
                               ▼
          respuesta = { ...resultado (estado intacto), explicacion }
```

Tres guardias protegen la frontera:

1. **Cita literal:** si la `citaLiteral` que devuelve Gemini no aparece textualmente en un fragmento recuperado, se descarta y se responde en modo extractivo.
2. **Privacidad:** a Gemini solo viajan el código del tema, el estado ya calculado y fragmentos normativos públicos. Nunca el alias, la fecha de nacimiento, el municipio ni el sexo.
3. **Degradación:** cualquier fallo (sin texto indexado, timeout, error HTTP, cita no verificada) devuelve la cita oficial con `degradado: true`, emite `ExplicacionDegradada` y deja el estado intacto.

### 3.3 Decisiones de arquitectura (ADR-003 a ADR-009)

| ADR | Decisión | Alternativa descartada | Consecuencia principal |
|---|---|---|---|
| [ADR-003](../adr/ADR-003-comunicacion-modulos.md) | Comunicación in-process por puertos y `EventBus` en memoria | Microservicios HTTP/gRPC o broker | Sin saltos de red internos; una sola app *stateless*; los eventos son de observabilidad |
| [ADR-004](../adr/ADR-004-base-de-datos.md) | PostgreSQL 16 + `pgvector` + Drizzle ORM | Base vectorial dedicada o Prisma | Un solo motor para catálogos, RAG léxico y vectorial; índices compuestos y RPO por semilla en git |
| [ADR-005](../adr/ADR-005-modelos-ia.md) | Gemini Flash + modo extractivo sin LLM | LLM grande, modelo local o sin LLM | La IA está fuera de la línea de tiempo; el sistema funciona sin clave y sin red |
| [ADR-006](../adr/ADR-006-manejo-de-fallos.md) | Timeouts + breaker + snapshot + degradación | Reintentos simples o consultas en vivo | La caída de un portal o de Gemini no tumba el núcleo determinista; se reporta `degradado` |
| [ADR-007](../adr/ADR-007-ingesta-batch-acl.md) | Ingesta batch con ACL y semilla versionada | Consultas en vivo a Socrata | Catálogos rápidos y disponibles; datos auditables con hash y fecha de corte |
| [ADR-008](../adr/ADR-008-observabilidad.md) | `pino` JSON, `x-request-id` y redacción de datos | `console.log` o APM SaaS | Cada petición es rastreable; los datos del perfil no terminan en logs |
| [ADR-009](../adr/ADR-009-estrategia-de-pruebas.md) | Vitest + Cucumber + fast-check + k6 | Solo unitarias o E2E | Trazabilidad RTM → `.feature` → prueba; determinismo y privacidad verificables |

### 3.4 Metas de calidad y evidencia

La tabla comparativa completa está en [`docs/adr/tabla-comparativa-nfr.md`](../adr/tabla-comparativa-nfr.md). El resumen honesto es este:

| NFR | Meta | Medido en el repositorio |
|---|---|---|
| NFR-01 | Línea de tiempo P95 ≤ 150 ms, P99 ≤ 300 ms con 50 RPS | **Sin corrida k6 en entorno local.** No hay P95/P99; las pruebas de integración y los 21 escenarios BDD verifican el cálculo, no la latencia bajo carga |
| NFR-02 | Catálogos P95 ≤ 250 ms, P99 ≤ 500 ms | **Sin corrida k6.** Los catálogos se prueban funcionalmente, no bajo carga |
| NFR-03 | 100 RPS sostenidos, 250 RPS pico, error ≤ 0,5 % | **Sin corrida k6.** No se midió throughput ni tasa de error 5xx |
| NFR-04 | Disponibilidad ≥ 99,5 %, RTO ≤ 300 s, RPO ≤ 24 h, breaker 2000 ms | Arranque verificado desde volumen vacío: `/ready` = 200 en ~15 s (bitácora) y ~24 s (2026-12-06). **No** se ejecutó CAL-08 ni se midieron disponibilidad mensual, RTO o RPO |
| NFR-05 | 0 campos PII y 100 % de determinismo | **0 columnas PII** en `information_schema`; fast-check con `numRuns: 1000` en 3 propiedades; E2E 26/26 con 0 alias y 0 fechas en logs |
| NFR-06 | Timeout 3000 ms; P95 ≤ 2500 ms (Gemini) / ≤ 300 ms (extractivo); 100 % citas verificadas | Muestras E2E (no P95): Gemini 1 351 y 1 861 ms, caché 23 ms; extractivo 105 y 50 ms, caché 14 ms; **18/18 citas verificadas** |

**Lo que no se midió se declara como no medido.** No se inventan percentiles ni disponibilidad. La ausencia de k6 es una limitación de alcance (CAL-07 pendiente), no un resultado.

### 3.5 Diagramas C4 y despliegue

![C4 · Contexto: padre/acudiente, Siembra Futuro y sistemas externos (Gemini, portales públicos).](../specs/diagrams/img/c4-contexto.png)

![C4 · Contenedores: UI/API Next.js, PostgreSQL con pgvector, servicio de migración y dependencias externas.](../specs/diagrams/img/c4-contenedores.png)

![C4 · Componentes: Route Handlers, casos de uso, dominio, adaptadores Drizzle y generador Gemini.](../specs/diagrams/img/c4-componentes.png)

![Despliegue con Docker Compose: `db`, `migrate` y `app`, con healthchecks y puertos configurables.](../specs/diagrams/img/despliegue.png)

Los diagramas fuente están en [`docs/specs/diagrams/`](../specs/diagrams/) y se renderizaron con `minlag/mermaid-cli`; los PNG versionados son los que se muestran aquí.

---

## 4. Diseño Detallado

### 4.1 Base de datos sin PII

El modelo tiene **siete tablas y ninguna tabla de personas**. No existen tablas de usuarios, hijos, perfiles ni sesiones: el perfil vive en `localStorage` y el servidor solo recibe los datos mínimos para calcular. El esquema Drizzle está en `src/db/schema/` y las migraciones en `drizzle/`.

| Tabla | Propósito | Datos clave |
|---|---|---|
| `dataset_snapshot` | Procedencia y fecha de corte de cada carga | `fuente`, `dataset_id`, `fecha_corte`, `hash_sha256`, `filas` |
| `municipio` | Catálogo DIVIPOLA | `codigo_dane` (5 dígitos), `nombre`, `departamento` |
| `colegio_saber11` | Oferta escolar | `codigo_dane_sede`, `nombre`, `sector`, `puntaje_global`, `periodo_icfes` |
| `programa_superior` | Oferta de educación superior | `codigo_snies`, `institucion`, `nivel_formacion`, `modalidad`, `sector` |
| `regla_tramite` | Catálogo versionado de los 8 trámites | `codigo`, `rango_edad`, `aplica_a_sexo`, `referencia_normativa` |
| `documento_normativo` | Norma oficial y su URL verificada | `titulo`, `norma`, `url_oficial`, `metodo_verificacion` |
| `fragmento_normativo` | Corpus para RAG | `documento_id`, `orden`, `texto`, `tsv`, `embedding vector(768)` |

Los índices sostienen las metas de latencia: `colegio_saber11 (codigo_dane_municipio, puntaje_global DESC)`, `programa_superior (codigo_dane_municipio, sector, nivel_formacion, modalidad)`, HNSW sobre `embedding` y GIN sobre `tsv`. La prueba `tests/integration/esquema-sin-pii.test.ts` recorre `information_schema` y exige **0 columnas prohibidas**; las excepciones (columnas de reglas y de leyes) están justificadas y una mutación que agrega `municipio.nuip` hace fallar la prueba.

![Modelo de datos: catálogos públicos, snapshots de ingesta y corpus normativo. No hay tablas de usuarios ni de hijos.](../specs/diagrams/img/modelo-datos.png)

### 4.2 Contratos REST

La API es `stateless`, sin autenticación, y se genera desde los esquemas zod de `src/contratos/api-v1.ts` hacia `docs/api/openapi.yaml` (`npm run openapi:check` verifica que estén sincronizados). Hay **8 endpoints** y **16 esquemas** en OpenAPI 3.1. Los errores usan `application/problem+json` (RFC 9457) con `codigo`, `requestId` y, cuando aplica, `errores[]` por campo.

| Método | Ruta | Requerimiento | Respuesta principal |
|---|---|---|---|
| `POST` | `/api/v1/linea-de-tiempo` | RF-01, RF-02 | `RespuestaLineaDeTiempo` (perfil, trámites, bloques) |
| `GET` | `/api/v1/municipios?q=` | RF-01 | `RespuestaMunicipios` (máx. 20) |
| `GET` | `/api/v1/municipios/{codigoDane}/colegios` | RF-03 | `RespuestaColegios` paginada con fuente y fecha de corte |
| `GET` | `/api/v1/municipios/{codigoDane}/programas` | RF-04 | `RespuestaProgramas` con filtros y destacados |
| `POST` | `/api/v1/gratuidad/evaluaciones` | RF-05 | `RespuestaEvaluacionGratuidad` con criterios y artículos |
| `POST` | `/api/v1/explicaciones` | RF-06 | `RespuestaExplicacion` con cita, resumen y `degradado` |
| `GET` | `/api/v1/health` | NFR-04 | `{ estado, servicio }` |
| `GET` | `/api/v1/ready` | NFR-04 | `{ estado, chequeos: { baseDatos, pgvector } }` |

Cada endpoint tiene su Route Handler en `src/app/api/v1/`, su esquema zod, su prueba de integración y su fila en la RTM. La verificación de contrato se hace con `api-contract-sync` y con `openapi:check`; no se documentan endpoints ni campos que no existan en el código.

### 4.3 Eventos de dominio

El `EventBus` en memoria publica seis eventos versionados (`v1`) con sobre común `{ nombre, version, ocurridoEn, requestId?, payload }`. Los esquemas están en `src/contratos/eventos-v1.ts`, usan `.strict()` y están documentados en [`docs/api/eventos.md`](../api/eventos.md). Ningún payload contiene `alias`, `fechaNacimiento`, `codigoDane`, `sexoRegistrado`, documentos ni datos de salud.

| Evento | Emisor | Estado de emisión | Payload (sin PII) |
|---|---|---|---|
| `LineaDeTiempoCalculada` | `normativa-tramites` | Implementado | `edadAnios`, `versionCatalogo`, conteo por estado |
| `EvaluacionGratuidadEmitida` | `oferta-educativa` | Implementado | `estado`, `criteriosFaltantes` |
| `ExplicacionGenerada` | `asistente-normativo` | Implementado | `tema`, `modo` |
| `ExplicacionDegradada` | `asistente-normativo` | Implementado | `tema`, `modo`, `motivo`, `causa?` |
| `DatasetIngestado` | `fuentes-publicas` (ETL) | Contrato definido; emisión pendiente | `fuente`, `datasetId`, `fechaCorte`, `hashSha256`, `filas`, `estado` |
| `FuenteExternaDegradada` | `fuentes-publicas` (ETL) | Contrato definido; emisión pendiente | `fuente`, `motivo`, `usaSnapshot`, `causa?` |

Los dos últimos quedan contratados y probados, pero su emisión depende de IMP-05 (ingesta en vivo), recortado a `COULD`. Es una diferencia entre lo diseñado y lo generado que se declara en la sección 6. Los otros cuatro se emiten en el flujo real y el bus registra un suscriptor de observabilidad que escribe nombre, versión, `requestId` y payload en el log estructurado.

### 4.4 Diagramas de secuencia

Los tres flujos con más riesgo del sistema están documentados como diagramas de secuencia reales (fuente `.mmd` y PNG):

**Línea de tiempo (RF-01/RF-02).** El Route Handler valida con zod, `perfil-familiar` normaliza el municipio y calcula la edad, `normativa-tramites` clasifica los 8 trámites con el motor puro y publica `LineaDeTiempoCalculada`; `oferta-educativa` decide qué bloques están activos. El handler no calcula estados: solo orquesta y serializa.

![Secuencia de la línea de tiempo: validación, perfil, motor determinista, bloques educativos y evento de observabilidad.](../specs/diagrams/img/secuencia-linea-de-tiempo.png)

**Oferta educativa y Gratuidad (RF-03/RF-04/RF-05).** Los catálogos se consultan paginados desde PostgreSQL y se ordenan/filtran en dominio; la Gratuidad evalúa los tres numerales del Art. 11 y publica un evento que solo lleva el estado y el número de criterios faltantes. Las respuestas del padre (Sisbén, estrato, población priorizada) no se guardan ni se publican.

![Secuencia de colegios, programas y evaluación de Gratuidad: catálogos indexados y evaluación determinista.](../specs/diagrams/img/secuencia-oferta-gratuidad.png)

**Explicación RAG con degradación (RF-06).** El caso de uso recupera fragmentos, elige el modo (Gemini o extractivo), valida la cita literal y, ante cualquier fallo, responde con la cita oficial y `degradado: true`. El estado se copia del motor congelado y ni Gemini ni el índice pueden modificarlo.

![Secuencia de la explicación RAG: recuperación, generación, verificación de cita y degradación elegante.](../specs/diagrams/img/secuencia-explicacion-rag.png)

---

## 5. Construcción con IA y Revisión Humana

### 5.1 Evidencia del 100 % generado por IA

Todo el código y la configuración del E2 fue generado con IA. La bitácora [`docs/entregable-2/bitacora-generacion.md`](bitacora-generacion.md) tiene **19 entradas**: las 18 primeras referencian el hash de su commit y la 19 (esta revisión del informe) se consolida con esta versión. Cada entrada registra el prompt resumido, los archivos generados, la verificación ejecutada, el revisor y el veredicto.

| Momento | Requerimientos | Verificación representativa |
|---|---|---|
| Base del proyecto | IMP-01, IMP-08, OPS-01/02, ARQ-01/02 | `typecheck`, `lint`, `lint:arch` con 5 violaciones sembradas; 33 unitarias; 4 de integración; `/ready` 200 en 15 s |
| Modelo, perfil y trámites | DIS-01/02, IMP-02/03, CAL-05/06 | 108 unitarias; 17 de integración; 1 000 casos property-based; 3 mutaciones detectadas |
| Oferta, Gratuidad y UI | IMP-04/05/06/07, CAL-03/04 | 149 unitarias; 35 de integración; 1 000 casos de Gratuidad; 0 peticiones con alias |
| BDD y trazabilidad | CAL-02, DOC-01 | 21 escenarios, 96 pasos; auditoría RTM con 0 huérfanos |
| Gemini y caché | IMP-06 | 18/18 citas literales; 18/18 desde caché en 22 ms; 0 estados alterados |
| Skills y cierre | IA-01/02, DIS-03/04, DOC-01, OPS-03 | `layer-boundary-guard` PASS; `api-contract-sync` FAIL → PASS; 174 unitarias y 35 de integración |
| Interfaz y skill de diseño | IA-08, IMP-07 | `ui:audit` PASS; 32 pruebas de la UI con 4 mutaciones detectadas; E2E 26/26; 206 unitarias |
| Bienvenida y privacidad local | IA-08, IMP-07 | 39 pruebas de la UI; revisión a 375 px; `localStorage` vacío tras "Borrar todos mis datos"; 0 cookies |

La verificación de cierre del 2026-12-07 quedó en verde: `typecheck`, `lint`, `lint:arch` (101 módulos, 257 dependencias), `openapi:check`, `skills:check` y `ui:audit`; `npm test` con **26 archivos y 213 pruebas**; `test:integration` 35/35; `test:bdd` con **21 escenarios y 96 pasos**; E2E 26/26 sobre el build de producción; y arranque desde volumen vacío con `/health` y `/ready` en 200.

### 5.2 Las skills nuevas y el ciclo FAIL → PASS

El enunciado pide al menos dos skills nuevas; el E2 agregó cinco en `/skills/`, con fuente única y copias sincronizadas a `.opencode/skills/` y `.claude/skills/` mediante `npm run skills:sync`:

| Skill | Enfoque | Qué audita | Salida |
|---|---|---|---|
| `layer-boundary-guard` | Arquitectura | Capas, fronteras entre módulos, guardia determinista de RF-06 y PII | `PASS`/`FAIL` con hallazgos y observaciones; validada 3/3 (fila 19) |
| `api-contract-sync` | Programación | Esquemas zod, OpenAPI, Route Handlers, pruebas de integración, eventos y RTM | `PASS`/`FAIL` con tabla endpoint → contrato → handler → prueba → RTM; validada 3/3 (fila 23) |
| `gherkin-step-implementer` | Pruebas | Step definitions de Cucumber sin editar `.feature`, sin mocks del motor ni pruebas engañosas | Escenarios passed/failed/undefined; validada con 3 mutaciones (fila 21) |
| `normativa-source-verifier` | Dominio normativo | Cada regla del motor contra su cita literal en `data/normativa/` y el hash del manifiesto | `VERIFICADO`/`SOLO_URL`/`[PENDIENTE_VERIFICACION_OFICIAL]`; validada 3/3 (fila 20) |
| `frontend-design-system` | Interfaz web y móvil | Sistema visual único, línea de tiempo, reglas de negocio fuera de la UI, PII en la red y contraste | `npm run ui:audit` (`UI-01`…`UI-05`); validación automatizada en `tests/unit/ui/` (fila 22) |

La primera corrida real de `layer-boundary-guard` dio **PASS** con 0 hallazgos bloqueantes y 2 observaciones menores (`/ready` 503 sin `problem+json` y un *pass-through* en `/explicaciones`). La primera corrida de `api-contract-sync` dio **FAIL** con 2 hallazgos MEDIO: los eventos emitidos no tenían esquema zod ni `docs/api/eventos.md`, y la RTM no trazaba endpoint ni prueba. Tras crear `src/contratos/eventos-v1.ts`, `docs/api/eventos.md`, `tests/unit/contratos/eventos-v1.test.ts` y las columnas `modulo,endpoint,prueba`, la re-auditoría dio **PASS con 0 hallazgos bloqueantes**. Las skills no son decorativas: con violaciones sembradas, el checklist detectó un `estado` asignado en un Route Handler que `lint:arch` no veía (fila 19) y un `assert.ok(true)` que dejaba Cucumber 21/21 en verde (fila 21); `frontend-design-system` automatiza su validación con la regla y severidad exactas por violación.

### 5.3 Errores reales más críticos

El registro completo tiene 24 filas: 20 errores de la IA y 4 corridas de validación de skills (filas 19–21 y 23). Esta tabla resume los errores que más riesgo generaron. Ninguno quedó sin corrección.

| # | Categoría | Error de la IA | Evidencia | Corrección y prevención |
|---|---|---|---|---|
| 1 | `RUPTURA_CAPAS` / `PRUEBA_ENGANOSA` | La regla de capas solo prohibía `modules/*/infrastructure`; `application/` podía importar Drizzle desde `shared/infrastructure` y `lint:arch` seguía en verde | 2 de 3 violaciones sembradas detectadas | Regla ampliada a `shared/infrastructure` y `app`, más `aplicacion-sin-frameworks`; re-prueba 5/5 |
| 3 | `PRUEBA_ENGANOSA` | `RelojFijo` usaba `Date.parse`, que acepta `2026-02-30` | Primera versión, detectada al diseñar pruebas | Validación de ida y vuelta; casos 2026-02-30, 2026-02-29 y 2024-02-29 |
| 5 | `ALUCINACION_NORMATIVA` | Inventó la URL de la Ley 1861/2017 (`norma.php?i=82539`) | `curl` → `norma_error.php` | URLs verificadas por HTTP y título; `metodoVerificacion` obligatorio |
| 7 | `PERDIDA_CONTEXTO` | Duplicó en aplicación la normalización DANE que ya existía en el VO | Revisión del diff | Reutilizar el VO de dominio; buscar antes de escribir |
| 9 | `ALUCINACION_NORMATIVA` | Marcaba Sisbén D como `NO_ELEGIBLE`; el Art. 11 v8 acepta estrato 1-3 o sin estrato | PDF oficial, Art. 11 | Motor con los 9 grupos; propagación a DDD/SDD/`.feature` |
| 12 | `ERROR_INTEGRACION` | El timeout reportaba `GENERADOR_NO_DISPONIBLE` en vez de `TIEMPO_AGOTADO` | Prueba "generador que tarda" en rojo | Decidir por `signal.aborted`; dobles que respetan `AbortSignal` |
| 14 | `ALUCINACION_NORMATIVA` | Gemini afirmó que la situación militar "se cumple" estando en `ACTUAL` | Lectura de 9 respuestas reales | Prompt con el significado de cada estado; prohibición de afirmar cumplimiento |
| 16 | `ERROR_INTEGRACION` | La cita del Art. 11 mostraba ruido del PDF (`__P_o_b_l_a_c_ió_n...`) | Revisión visual de capturas | `pdftotext -raw`, filtro de encabezado y descarte de tabla de contenido |
| 17 | `PERDIDA_CONTEXTO` / `ALCANCE` | Eventos sin esquema ni documento; RTM sin endpoint ni prueba | `api-contract-sync` → FAIL | Esquemas, documento, prueba y columnas de RTM; re-auditoría PASS |
| 22 | `ALCANCE` / `PRUEBA_ENGANOSA` | Contador "Próximos" que siempre valía 0 (dato que el contrato no entrega); pruebas del auditor que no vigilaban el umbral de contraste | Revisión del usuario; mutación del umbral → 31/31 en verde | Control retirado del diseño; caso de contraste en la frontera (3,86:1) |

**Revisión humana.** Cada fila lleva el nombre del integrante que la validó. El equipo no se limitó a leer el diff: sembró violaciones de arquitectura, rompió reglas a propósito para ver si las pruebas fallaban, consultó los datasets por SoQL, ejecutó la API real de Gemini y leyó los PDFs oficiales. Las pruebas que no fallaban con el sistema mal se corrigieron o se descartaron.

---

## 6. Limitaciones de la IA, Hallazgos y Lecciones Aprendidas

### 6.1 Balance crítico

El registro [`limitaciones-ia.md`](limitaciones-ia.md) documenta 20 casos reales. La distribución importa (una fila puede tener dos categorías): **11 errores de integración**, 4 pruebas engañosas, 3 alucinaciones normativas, 2 pérdidas de contexto, 2 problemas de alcance y 1 ruptura de capas. **No hubo fugas de PII**, lo que confirma que la privacidad por diseño funcionó incluso cuando la IA se equivocó en otras cosas.

Los tres casos más peligrosos no fueron los más visibles:

1. **Una URL inventada** de la Ley 1861 que redirigía a "No disponible". Si hubiera llegado a producción, el enlace oficial del trámite habría estado roto.
2. **Una regla de Gratuidad mal interpretada**: un hogar con Sisbén D y estrato 2 habría recibido `NO_ELEGIBLE` siendo elegible. Es el error con mayor impacto legal y económico del proyecto.
3. **Un resumen de Gemini que afirmaba que el trámite ya se cumplía** estando en `ACTUAL`. La cita era correcta; la interpretación no. La guardia automática no lo detecta.

### 6.2 Diseñado vs. generado

| Elemento | Diseño E1/ADR | Generado en el MVP | Estado |
|---|---|---|---|
| Servidores MCP para datos y normativa | `datos-abiertos-colombia-mcp`, `suit-normativa-mcp` | Sin código MCP; RF-06 usa índice local + Gemini/extractivo | Postergado |
| Ingesta en vivo con breaker y snapshot | Consulta a portales con breaker de 2000 ms | Carga batch y semilla versionada; sin servicio `ingesta` ni `npm run ingest` | Recortado a `COULD` (IMP-05) |
| Circuit breaker con `opossum` | Portales y Gemini | Sin `opossum`; degradación de Gemini por timeout y fallback extractivo | Parcial |
| RAG con embeddings de 768 dimensiones | Embeddings Gemini + HNSW | Columna e índice existen, pero vacíos; recuperación léxica con `tsvector` | Parcial |
| Pruebas de carga k6 (NFR-01..03) | `tests/load/*.js` con umbrales P95/P99 | No existen `tests/load` ni `test:load`; no hay percentiles | Pendiente (CAL-07) |
| Enlace compartible del perfil | URL con el perfil | Descartado: pondría la fecha de nacimiento en la URL | Descartado por privacidad |

Lo que sí está completo y probado: los 8 endpoints, los 8 trámites, los catálogos de 3 municipios, la Gratuidad v8, la explicación con cita literal, la degradación, la privacidad y el arranque con Docker. Las brechas son de **alcance declarado**, no de funcionalidad rota.

### 6.3 Partes más difíciles y por qué

- **Fidelidad normativa.** Leer el PDF oficial, limpiar el texto y traducir 9 grupos del Art. 11 a reglas deterministas fue más difícil que escribir el motor. El resumen del E1 no bastaba.
- **La degradación de la IA.** El camino feliz es fácil; lo difícil es que un timeout, un 429 o una cita recortada no cambien el estado ni dejen al usuario sin explicación.
- **Sincronizar contratos en cinco lugares.** Un endpoint vive en zod, OpenAPI, el handler, la prueba y la RTM; un evento, en el esquema, el emisor, el documento, la prueba y el catálogo. La IA puede olvidar uno sin que nada se ponga rojo.
- **Reglas de arquitectura que atrapen de verdad.** Una regla que solo cubre el caso obvio da falsa seguridad; hay que sembrar la violación real.
- **Texto normativo en español.** `tsvector`, PDFs con subrayados, tablas de contenido y citas que deben coincidir literalmente.
- **Privacidad verificable.** Demostrar "0 PII" exige `information_schema`, logs, payloads y un E2E que cuente las peticiones con alias.
- **Portabilidad del entorno.** Versiones, puertos, barras invertidas del shell, cuota de Gemini y diferencias Windows/Linux: nada de esto está en el diseño y todo aparece al ejecutar.

### 6.4 Lecciones aprendidas

1. **Verificar la fuente, no el recuerdo.** Ninguna norma, URL o dataset se usa sin leerlo y comprobarlo por HTTP o por PDF oficial.
2. **Probar lo que falla, no lo que pasa.** Las mutaciones, las violaciones sembradas y los casos de calendario inválido encuentran lo que una prueba feliz esconde.
3. **Automatizar la auditoría de lo que se olvida.** `layer-boundary-guard`, `api-contract-sync`, `spec-rtm-auditor` y el auditor de la UI (`npm run ui:audit`) convierten la revisión humana en un paso repetible; el ciclo FAIL → PASS de `api-contract-sync` es la mejor prueba de su valor.
4. **Declarar lo que no se midió.** NFR-01..03 no tienen k6 y NFR-04 no tiene CAL-08; decirlo es más honesto y más útil que inventar percentiles.
5. **La IA acelera, pero no sustituye la evidencia.** Fue muy productiva para generar volumen y proponer estructuras; no fue confiable como fuente de verdad.

### 6.5 Conclusiones del trabajo con IA

Construir el sistema sin escribir una línea a mano nos dejó conclusiones que no esperábamos al empezar:

1. **La IA cambia el oficio, no lo elimina.** En unos tres días pasamos de 47 requerimientos a 5 módulos, 8 endpoints y 213 pruebas unitarias. Pero nuestro trabajo dejó de ser escribir código y pasó a ser fijar restricciones (capas, guardia `RF-06`, reglas de `lint:arch`, skills) y decidir qué evidencia aceptar.
2. **La IA es buena redactando y mala como fuente de verdad.** Los tres errores más graves fueron normativos: una URL inventada, una regla de Gratuidad mal leída y un resumen que daba un trámite por cumplido. Ninguno lo habría atrapado una prueba escrita desde el mismo recuerdo; solo la lectura de la fuente oficial.
3. **Una prueba en verde no demuestra nada si no se ha visto fallar.** `assert.ok(true)` dejó Cucumber 21/21 en verde y un umbral de contraste mutado dejó 31/31. Desde entonces, toda prueba nueva se valida con una mutación o una violación sembrada.
4. **Lo que más falla es el entorno, no la lógica.** 11 de los 20 errores fueron de integración: versiones, puertos, barras invertidas del shell, cuotas de Gemini, ruido de PDF y capas fijas que tapaban el formulario a 375 px. La IA no conoce la máquina; hay que mostrarle lo que pasó al ejecutar.
5. **Las skills convierten la revisión en un hábito, pero no reemplazan el criterio.** El ciclo FAIL → PASS de `api-contract-sync` encontró lo que nadie pidió; aun así, la asignación de un `estado` en un Route Handler solo apareció con el checklist humano, no con `lint:arch`.
6. **Diseñar la privacidad desde el principio funcionó.** Con 20 errores en otros frentes, no hubo ninguna fuga de PII: si el dato nunca llega al servidor, la IA no puede filtrarlo por error.
7. **Qué haríamos distinto.** Sembrar violaciones desde el primer día, ejecutar las skills al cerrar cada hito y no al final, y revisar por muestreo los resúmenes del modelo cada vez que cambie el prompt.

Siembra Futuro entrega un prototipo funcional, determinista y verificable, sin PII en el servidor. Las brechas —k6, MCP e ingesta en vivo— están declaradas, no ocultas.
