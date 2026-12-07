# Limitaciones de la IA en la construcción de Siembra Futuro

**Entregable 2 · Grupo 04 · 2026-12-06 (actualizado el 2026-12-07)**

Este documento registra **casos reales** en los que la IA se equivocó, inventó o dio una falsa sensación de seguridad mientras construía el prototipo. No es una lista de riesgos teóricos: cada caso tiene su fila en [`skills/revision-humana.md`](../../skills/revision-humana.md), con evidencia, corrección y prevención. La bitácora de generación ([`bitacora-generacion.md`](bitacora-generacion.md)) conserva los prompts, los archivos generados y las verificaciones por sesión.

Herramientas usadas: **Claude Code** (Claude Opus 5.5) y **OpenCode** (DeepSeek V4.1 Flash Free). Todo el código y la configuración del Entregable 2 fue generado por IA; el equipo revisó, ejecutó y corrigió.

**Cobertura del registro:** 24 filas al 2026-12-07. **20 son errores reales de la IA** (filas 1–18, 22 y 24); las filas 19–21 y 23 son corridas de validación de las skills `layer-boundary-guard`, `normativa-source-verifier`, `gherkin-step-implementer` y `api-contract-sync` con violaciones sembradas a propósito, que se citan como evidencia de las skills y no se cuentan como errores. Categorías de los 20 errores (una fila puede tener dos): `ERROR_INTEGRACION` (11), `PRUEBA_ENGANOSA` (4), `ALUCINACION_NORMATIVA` (3), `PERDIDA_CONTEXTO` (2), `ALCANCE` (2) y `RUPTURA_CAPAS` (1). **No hubo `FUGA_PII`**: las pruebas de esquema y las inspecciones de payload encontraron 0 campos personales en el servidor, los logs y los eventos.

---

## 1. Pérdida de contexto

La IA tiende a resolver el problema inmediato sin releer las decisiones anteriores. Cuando una regla ya existía en otra capa, la volvió a escribir; cuando un contrato ya estaba definido, lo omitió.

### 1.1 Regla DANE duplicada en la capa de aplicación (fila 7)

En `IMP-02`, el adaptador `buscarMunicipios` necesitaba normalizar el código DANE. La IA copió en `application/` la misma regla que ya vivía en el value object `normalizarCodigoDane` (`/^\d{4,5}$/` + `padStart(5, '0')`). El resultado fueron **dos fuentes de verdad** para una regla de dominio: un cambio futuro en una de ellas habría dejado la otra desactualizada sin que ninguna prueba fallara.

- **Evidencia:** revisión del diff antes de ejecutar las pruebas.
- **Corrección:** la capa de aplicación reutiliza el VO de dominio.
- **Prevención:** antes de escribir una validación, buscar con `grep` si el dominio ya la implementa.

### 1.2 Contratos de eventos y trazabilidad omitidos (fila 17)

Al ejecutar por primera vez la skill `api-contract-sync` sobre el código ya construido, la auditoría encontró dos omisiones que las sesiones anteriores no habían visto:

1. Los cuatro eventos que el código ya emitía (`LineaDeTiempoCalculada`, `EvaluacionGratuidadEmitida`, `ExplicacionGenerada`, `ExplicacionDegradada`) **no tenían esquema zod ni documento `docs/api/eventos.md`**, aunque `ADR-003` y `DIS-03` los exigían.
2. La RTM trazaba cada requisito a su `.feature`, pero **no al endpoint ni a la prueba de integración** que lo verifica.

- **Evidencia:** corrida real de `api-contract-sync` → **FAIL** con 2 hallazgos MEDIO, con `lint:arch`, `openapi:check` y 35 pruebas de integración en verde.
- **Corrección:** se crearon `src/contratos/eventos-v1.ts`, `docs/api/eventos.md`, la prueba `tests/unit/contratos/eventos-v1.test.ts` y las columnas `modulo,endpoint,prueba` de `docs/specs/rtm.csv`.
- **Prevención:** ejecutar las dos skills del E2 antes de cerrar cualquier hito de API o de eventos, no solo al final.

**Lección:** que todas las pruebas estén en verde no significa que el contrato esté completo. La IA valida lo que se le pidió; lo que nadie le pidió queda invisible.

---

## 2. Ruptura de reglas de diseño y capas

### 2.1 Una regla de arquitectura que no atrapaba la violación real (fila 1)

La regla `aplicacion-sin-infraestructura` de `dependency-cruiser` solo prohibía imports a `src/modules/*/infrastructure/`. Una capa `application/` podía importar `src/shared/infrastructure/db.ts` (Drizzle) o `drizzle-orm` directamente y **`npm run lint:arch` seguía en verde**. La regla daba una falsa sensación de seguridad: cubría el caso obvio y dejaba abierta la puerta lateral.

- **Evidencia:** prueba con violaciones sembradas. Se detectaron 2 de 3; `__infra_ok.ts` → `shared/infrastructure/db.ts` **no se reportó**.
- **Corrección:** la regla se amplió a `src/shared/infrastructure/` y `src/app/`, y se agregó `aplicacion-sin-frameworks` (prohibido `pg`, `drizzle-orm`, `next`, `@google/genai`, `pino`, `opossum`). Re-prueba: **5 de 5** violaciones sembradas detectadas.
- **Prevención:** toda regla de arquitectura nueva se valida sembrando violaciones reales; es parte del checklist de `layer-boundary-guard`.

### 2.2 La frontera determinista ↔ IA

La IA acertó la intención (la IA solo agrega `explicacion`), pero los errores aparecieron en los bordes: el motivo de degradación, la caché y el significado de los estados. Los casos 4.2, 4.3 y 5.2 muestran que la frontera no se garantiza solo con que el `estado` se copie: hay que probar qué ocurre cuando el generador falla, cuándo se guarda una respuesta y cómo se interpreta un estado en el prompt.

**Lección:** una regla de arquitectura sin una prueba de violación es una intención, no un control.

### 2.3 Un control en pantalla para un dato que el contrato no entrega (fila 22)

Al rediseñar la línea de tiempo (IA-08), la IA respetó la regla de no calcular estados en la UI, pero dejó visible un contador **"Próximos (< 1 año)"** "preparado" para un campo `proximidad` que no existe en el contrato. El contador valía **siempre 0**: un control que el padre nunca podría ver encendido. Lo detectó el usuario al leer el reporte. En el mismo rediseño, los contadores en cero usaban `opacity: 0.65` y bajaban el contraste por debajo de AA.

- **Corrección:** "Próximo" se retiró del diseño, del código y de la skill (si se quiere, nace en el motor por `ddd-to-bdd-impact` → `api-contract-sync`); el contador en cero usa el gris neutro (6,98:1).
- **Prevención:** no dejar en la UI controles para datos que el contrato no entrega; `npm run ui:audit` revisa el contraste de los 9 pares de tokens.

---

## 3. Errores de integración

La IA escribió código que compila en su cabeza pero no en el entorno real. Los errores de integración fueron la categoría más frecuente.

| # | Caso | Qué pasó | Evidencia | Corrección / prevención |
|---|---|---|---|---|
| 2 | Versiones incompatibles | Propuso TypeScript 7.0 y ESLint 10; `eslint-config-next@16.5` exige `typescript >=4.8.4 <6.1.0` | `npm view eslint-config-next@16.5.0 peerDependencies` | Fijar TypeScript 6.0.3 y ESLint 9; revisar `peerDependencies` antes de subir versiones mayores |
| 4 | Puerto 3000 ocupado | Asumió que el puerto estaba libre; en el equipo lo usaba Grafana y el 3100, Loki | `Bind for 127.0.0.1:3000 failed` | `APP_HOST_PORT` configurable; revisar `docker ps` y `netstat` antes de reintentar |
| 6 y 11 | Barras invertidas por *heredoc*/Python | El shell redujo `\\` a `\`; el archivo quedó con `TS1161`. Peor: un `%` de usuario habría devuelto todo el catálogo. La fila 11 de `revision-humana.md` se partió con el mismo método | `npm run typecheck` → `TS1161`; diff del editor | Escribir archivos con la herramienta de edición, nunca con `heredoc`, `sed` o Python embebido; prueba de comodines `"%%"` → 0 resultados |
| 10 | Dataset SNIES sin cobertura | El E1 citaba `2p93-tnnf`; la IA iba a usarlo sin revisar que solo contiene IES del Caribe (0 programas en Medellín y Bogotá) | Consulta SoQL agrupada por `codigomunicipioprograma` | Usar `5wck-szir` (matrícula MEN 2021, nacional); consultar cobertura y fecha de corte antes de adoptar un dataset |
| 12 | Motivo de timeout equivocado | Al vencer `RAG_TIMEOUT_MS`, el motivo salía `GENERADOR_NO_DISPONIBLE` porque el generador rechazaba antes que el temporizador | Prueba unitaria "generador que tarda" en rojo | Decidir el motivo por `signal.aborted`; los dobles de prueba deben reaccionar a `AbortSignal` como el SDK real |
| 15 | Caché guardaba citas no literales | Gemini recortó la lista del Art. 11 con "..."; la guardia la rechazó bien, pero la caché la guardó y la combinación quedaba sin resumen hasta reiniciar. Además, la API también responde HTTP 503, no solo 429 | Prueba de 3 rondas contra la API real | La caché no guarda citas no literales ni errores; prompt de 1 a 3 oraciones sin puntos suspensivos |
| 16 | Ruido del PDF en la cita | La cita del Art. 11 mostraba `___3_. __P_o_b_l_a_c_ió_n_R__ro_m_.____` y el encabezado "Ministerio de Educación Nacional". Las pruebas no lo detectaban porque verificaban fragmentos limpios | Revisión visual de las capturas | `pdftotext -raw`, filtro de encabezado y descarte de la tabla de contenido; prueba de integración que exige que la cita empiece en el artículo real |
| 18 | `lint` no cubierto en el cierre | Dos `console.log` en `scripts/skills-sync.mjs` hacían fallar `npm run lint`, algo que las verificaciones previas no incluían | `npm run lint` → 2 errores `no-console` en líneas 83 y 94 | Excepción local justificada (script CLI) y corrida de cierre con `typecheck`, `lint`, `lint:arch`, `openapi:check`, `npm test` y `test:integration` |
| 24 | Bienvenida y aviso local | `Bienvenida.tsx` no compilaba (`PASOS[indice]` posiblemente `undefined`); a 375 px el botón partía el lema en 6 líneas y la barra del aviso tapaba media pantalla y el campo "Alias" que recibe el foco | `typecheck` → `TS18048`; capturas a 375 px | Retorno temprano, encabezado en *grid* y aviso más corto; revisar a 375 px toda capa fija: ni `ui:audit` ni las pruebas ven el navegador |

**Lección:** el entorno real (shell, puertos, versiones, cuotas, PDF) es parte del problema. La IA no lo conoce si no se le da evidencia ejecutada.

---

## 4. Alucinaciones normativas

Es la categoría más peligrosa: una URL o una regla inventada puede producir una decisión legal incorrecta para una familia. Ocurrió tres veces.

### 4.1 URL inventada de la Ley 1861 de 2017 (fila 5)

La IA "recordó" la URL del Gestor Normativo como `norma.php?i=82539`. La URL **no existe**: redirige a `norma_error.php`, "No disponible". También propuso rutas de Registraduría y MinSalud que devolvían 403/404.

- **Evidencia:** `curl` → `200 … norma_error.php | No disponible - Gestor Normativo`.
- **Corrección:** ninguna URL se escribe de memoria. Se verificó cada fuente por HTTP y título de página: `i=82973` (Ley 1861/2017), `i=105112` (Decreto 64/2020), ICFES y MinSalud. Las fuentes que bloquean bots se marcan `INDICE_BUSCADOR`.
- **Prevención:** `metodoVerificacion` y `fechaVerificacion` obligatorios en el catálogo; prueba unitaria que exige URL `https` de dominio `.gov.co`/`.mil.co`.

### 4.2 Gratuidad: Sisbén D con estrato 2 mal clasificado (fila 9)

El plan inicial modelaba el numeral 3 del Art. 11 como "Sisbén IV A, B o C o población priorizada" —lo que decían `sdd.md` y el `.feature` del E1— y marcaba Sisbén D como `NO_ELEGIBLE`. El Reglamento Operativo v8 (agosto de 2026) acepta **9 grupos**, entre ellos **estrato 1, 2, 3 o sin estrato**: un hogar con Sisbén D y estrato 2 habría recibido `NO_ELEGIBLE` siendo elegible.

- **Evidencia:** `pdftotext` del PDF oficial (`mineducacion.gov.co/1780/articles-419531_recurso_8.pdf`), Art. 11, leído antes de escribir el motor.
- **Corrección:** el motor implementa los 3 numerales con los 9 grupos (estrato, Sisbén y una respuesta agregada para los grupos 3.2–3.8); el texto literal queda en `data/normativa/gratuidad-v8.txt`. Los 3 escenarios `@RF-05` siguen pasando sin modificarse.
- **Prevención:** ninguna regla normativa se implementa desde el resumen del E1; se lee el artículo oficial. El cambio se propagó a `ddd.md`, `sdd.md` y el `.feature` con `ddd-to-bdd-impact`.

### 4.3 Gemini afirmó que un trámite "se cumple" estando en ACTUAL (fila 14)

Con la API real, para situación militar en `ACTUAL` Gemini escribió: "cumple con las disposiciones de inscripción y definición vigentes". Un padre entendería que el trámite **ya está resuelto**. El prompt solo enviaba la palabra `ACTUAL`, sin su significado (en el motor significa "la edad está en la ventana del trámite"). La guardia de cita literal no lo detecta: la cita era correcta; el error estaba en el resumen.

- **Evidencia:** lectura humana de las 9 respuestas de la primera prueba con la clave real.
- **Corrección:** el prompt incluye el significado fijo de cada estado (RF-02 y RF-05) y prohíbe afirmar que el trámite se hizo o se cumple; prueba unitaria nueva. Segunda corrida: ningún resumen afirma cumplimiento.
- **Prevención:** el `resumenClaro` no tiene guardia automática; revisar muestras de resúmenes reales cada vez que cambie el modelo o el prompt.

**Lección:** la verificación de la cita literal protege el **texto citado**, no la **interpretación**. La revisión humana de muestras reales es obligatoria.

---

## 5. Pruebas engañosas

### 5.1 `Date.parse` aceptaba fechas inexistentes (fila 3)

La primera versión de `RelojFijo` validaba con `Date.parse`, que no garantiza rechazar `2026-02-30`. Para un motor que calcula edades en días, eso produce resultados silenciosamente erróneos. La prueba pasaba porque solo cubría fechas válidas.

- **Corrección:** `esFechaIsoValida` con verificación de ida y vuelta (`toISOString`) y pruebas para `2026-02-30`, `2026-02-29` y `2024-02-29`.
- **Prevención:** las pruebas de fechas incluyen siempre casos de calendario inválidos y bisiestos.

### 5.2 Falsos positivos en la prueba de PII (fila 8)

La primera versión de `esquema-sin-pii.test.ts` marcaba como PII `regla_tramite.aplica_a_sexo` y `fragmento_normativo.documento_id`: son columnas de reglas y de leyes, no de personas. Relajar el patrón para "arreglarlo" habría dejado pasar columnas reales.

- **Corrección:** lista explícita de excepciones revisadas con su justificación. Mutación: agregar `municipio.nuip` hace fallar la prueba.
- **Prevención:** toda excepción a CAL-05 se justifica en el código y la revisa una persona.

### 5.3 La prueba que no vio el ruido del PDF (fila 16)

Las pruebas verificaban fragmentos que sí estaban limpios ("No tener título profesional universitario."), pero la cita mostrada al padre empezaba con el ruido de extracción del PDF. Una prueba puede estar en verde y el usuario seguir viendo basura.

- **Corrección:** prueba de integración que exige que la cita del Art. 11 empiece en el artículo real, sin `__` ni encabezados; falla con el texto anterior.
- **Prevención:** revisar a ojo el texto indexado de cada artículo citado, no solo que las pruebas encuentren una frase.

### 5.4 La regla de arquitectura que "pasaba" (fila 1)

Ya descrita en §2.1. Es el mismo patrón: una prueba verde sobre el caso fácil puede ocultar la violación difícil.

### 5.5 Las pruebas del auditor de la UI que no vigilaban el umbral (fila 22)

La primera versión de `tests/unit/ui/auditar-ui.test.ts` sembraba un contraste muy bajo. Al mutar el auditor para que solo exigiera 3:1 en lugar de 4,5:1, **las 31 pruebas seguían en verde**: el caso sembrado era tan malo que cualquier umbral lo detectaba.

- **Corrección:** caso en la frontera (3,86:1, que pasa AA para texto grande pero no para texto normal); con la mutación falla exactamente esa prueba. Las otras 3 mutaciones (sin la regla `UI-04`, `FUTURO` marcado como hecho, `eliminarPerfil` sin borrar las marcas) ya hacían fallar al menos una prueba.
- **Prevención:** toda prueba de un umbral incluye un caso justo al otro lado del límite.

**Lección:** una prueba vale por lo que **falla** cuando el sistema está mal, no por lo que pasa cuando está bien. Las mutaciones manuales y las violaciones sembradas son parte del método.

---

## 6. Diferencias entre lo diseñado (E1/ADR) y lo generado en el MVP

El MVP no es una implementación incompleta por descuido: algunos elementos se recortaron de forma explícita para proteger el alcance. La tabla los separa de los que sí quedaron pendientes por tiempo.

| Elemento diseñado (E1/ADR) | Lo generado en el MVP | Estado | Impacto / decisión |
|---|---|---|---|
| **Servidores MCP** (`datos-abiertos-colombia-mcp`, `suit-normativa-mcp`) para consultar datos y normativa en vivo (E1, RF-06) | No existe código MCP. `RF-06` se resuelve con `POST /api/v1/explicaciones`, índice normativo local y Gemini o modo extractivo | **Postergado** | El prototipo no depende de servidores MCP para explicar; se documenta como trabajo futuro. No afecta las decisiones deterministas |
| **Ingesta en vivo** a portales con circuit breaker de 2000 ms y *fallback* a snapshot (ADR-006/007) | Carga batch manual (`seed:divipola`, `seed:oferta`, `rag:descargar`) y datos semilla versionados. No hay servicio `ingesta` en `docker-compose.yml` ni script `npm run ingest` | **Recortado a COULD (IMP-05)** | Los catálogos se sirven desde PostgreSQL; la app nunca consulta portales en vivo. `DatasetIngestado` y `FuenteExternaDegradada` están contratados, pero **no se emiten** |
| **Circuit breaker con `opossum`** para portales y Gemini (ADR-006) | No se importa `opossum`. La degradación de Gemini se implementa con timeout (`RAG_TIMEOUT_MS = 3000`), validación de cita y respaldo extractivo | **Parcial** | La funcionalidad degrada correctamente, pero no hay breaker observable ni prueba CAL-08 de fallos simulados |
| **RAG con embeddings Gemini de 768 dimensiones + índice HNSW** (ADR-004/005) | La columna `embedding vector(768)` y el índice HNSW existen, pero quedan **vacíos**: la recuperación del MVP es léxica con `tsvector` y diccionario `spanish` | **Parcial** | Menos dependencia de red y de cuota; el modo extractivo es el camino principal. Reindexar con embeddings queda como evolución |
| **Pruebas de carga k6** para NFR-01, NFR-02 y NFR-03 (ADR-009) | No existen `tests/load/*.js` ni script `test:load`; no se midieron P95/P99 ni RPS | **Pendiente (CAL-07)** | La RTM y la tabla NFR lo declaran como pendiente. No se inventan percentiles |
| **Enlace compartible** del perfil (mencionado en el E1) | No se implementó: pondría `fechaNacimiento` en la URL | **Descartado por privacidad** | Decisión correcta bajo la Ley 1581; los perfiles viven solo en `localStorage` |
| **3 Bounded Contexts del E1** | **5 módulos**: los 3 contextos + `fuentes-publicas` (ACL) y `asistente-normativo` (conformista de solo lectura) | **Evolución planificada** | No es una brecha: el E2 separa la ingesta y la IA para aislarlas del núcleo determinista |

**Lo que sí está operativo y probado:** los 8 endpoints, los 6 eventos (4 emitidos y 2 contratados), los 8 trámites, los catálogos de 3 municipios, la Gratuidad v8, la explicación con cita literal, la degradación, la privacidad y el arranque completo con Docker.

---

## 7. Partes más difíciles de construir y por qué

1. **Fidelidad normativa del Art. 11 de Gratuidad.** No basta con leer el resumen del E1 ni con que los escenarios pasen: hay que leer el PDF oficial, extraer el texto sin ruido y traducir 9 grupos poblacionales a reglas deterministas. Fue el cambio de mayor impacto legal del proyecto (fila 9).
2. **La frontera determinista ↔ IA.** El estado se copia fácil; lo difícil es el comportamiento cuando el generador falla, tarda o devuelve una cita recortada. Los errores 12, 14 y 15 muestran que el camino feliz no es el problema: lo es la degradación.
3. **Sincronizar contratos en cinco lugares.** Un endpoint vive en zod, OpenAPI, el Route Handler, la prueba de integración y la RTM; un evento vive en el esquema, el emisor, el documento, la prueba y el catálogo. La IA puede mantener cuatro y olvidar el quinto sin que nada se ponga rojo (fila 17). Las skills `api-contract-sync` y `layer-boundary-guard` existen justamente para eso.
4. **Reglas de arquitectura que de verdad atrapen.** Escribir una regla de `dependency-cruiser` es fácil; demostrar que detecta la violación que importa exige sembrar violaciones reales (fila 1).
5. **Recuperación de texto normativo en español.** `tsvector` con diccionario `spanish`, PDFs con subrayados y tablas de contenido, y citas que deben coincidir literalmente. El ruido del PDF (fila 16) fue un problema de calidad visible para el usuario, no solo de pruebas.
6. **Privacidad verificable.** "No guardamos PII" es una intención; demostrarlo exige `information_schema`, inspección de logs, payloads de eventos y una prueba E2E que cuente las peticiones que llevan el alias. La IA acertó el diseño, pero la prueba de PII también necesitó revisión humana (fila 8).
7. **Portabilidad del entorno.** Versiones de TypeScript/ESLint, puertos ocupados, barras invertidas del shell, cuota de Gemini y diferencias entre Windows y Linux. Nada de esto aparece en el diseño; todo aparece al ejecutar (filas 2, 4, 6, 11, 13, 18 y 24).

---

## 8. Conclusión

Las conclusiones del equipo sobre el trabajo con IA están en el §6.5 del informe ([`grupo-4-e2.md`](grupo-4-e2.md)); aquí se resumen.

La IA fue muy productiva para generar volumen y para proponer estructuras, pero **no fue confiable como fuente de verdad**: inventó una URL, malinterpretó una regla de Gratuidad, afirmó que un trámite estaba cumplido y escribió pruebas que no probaban lo que decían. El equipo no reemplazó la IA: la rodeó de **evidencia ejecutada** (pruebas, mutaciones, violaciones sembradas, consultas HTTP, lectura de PDFs oficiales) y de **skills que auditan lo que la IA olvida**.

Las tres lecciones que se llevan al cierre son:

1. **Verificar la fuente, no el recuerdo.** Ninguna norma, URL o dataset se usa sin leerlo y comprobarlo.
2. **Probar lo que falla, no lo que pasa.** Mutaciones, violaciones sembradas y casos de calendario inválido encuentran lo que una prueba feliz esconde.
3. **Automatizar la auditoría de lo que se olvida.** `layer-boundary-guard`, `api-contract-sync`, `spec-rtm-auditor` y el auditor de la UI (`npm run ui:audit`, skill `frontend-design-system`) convierten la revisión humana en un paso repetible; el ciclo FAIL → PASS de `api-contract-sync` es la mejor prueba de su valor.
