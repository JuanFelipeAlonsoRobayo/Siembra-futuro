# Informe Técnico — Entregable 1: Siembra Futuro

---

## 1. Equipo

- **Grupo**: `Grupo 04`
- **Integrantes**:
  - `Juan Felipe Alonso Robayo` — `Alonsofelipe8888@gmail.com`
  - `Edgar Fernando Vega Morales` — `ferchogmv15@gmail.com`
  - `[Nombre Completo 3 — pendiente por confirmar]` — `[correo3]`

---

## 2. Sistema de Software / Problema de Negocio

- **Nombre de la solución**: **Siembra Futuro** (*Lo que tu hijo necesita, en el momento justo*).
- **Descripción breve del dominio**: Plataforma de software determinista para padres y acudientes en Colombia que integra en una sola **línea de tiempo por hijo** los trámites legales y de salud por edad y sexo registrado (Registraduría, MinSalud PAI, Decreto 64/2020, ICFES, Ley 1861/2017), los colegios del municipio ordenados por puntaje Saber 11 (3 a 17 años) y los programas universitarios (SNIES/MEN) junto con la elegibilidad determinista a la Política de Gratuidad v8 e información vigente de ICETEX (15+ años).
- **Arquitectura propuesta (ADR-001 y ADR-002)**: **Monolito Modular** en **Next.js (TypeScript full-stack) + PostgreSQL**, estructurado en 3 módulos desacoplados alineados a los Bounded Contexts (`PerfilFamiliar`, `NormativaYTramites`, `OfertaEducativaYBecas`), operando con persistencia **Local-First / Stateless** (cero PII en servidor, perfiles en `localStorage`/URL compartible sin login) y una **Anti-Corruption Layer (ACL)** que normaliza los códigos DANE al estándar DIVIPOLA de 5 dígitos (`LPAD(codigoDane, 5, '0')`) desde datasets públicos (`icfes.gov.co`, `datos.gov.co`, `SNIES`). Sobre este **núcleo 100% determinista**, se acopla el patrón **Capa Explicativa Asistida por GenAI (RAG + Server-Side Agent + MCP)** (`RF-06`): el motor determinista calcula de forma inmutable los estados (`VENCIDO`/`ACTUAL`/`FUTURO`, `ELEGIBLE`/`NO_ELEGIBLE`/`REQUIERE_VERIFICACION`), mientras que el motor **RAG** (indexando Reglamento de Gratuidad v8, Ley 1861/2017, Decreto 64/2020 y fichas SUIT) y los servidores **MCP** (`datos-abiertos-colombia-mcp`, `suit-normativa-mcp`) generan explicaciones en lenguaje claro con cita literal sin poder alterar jamás la decisión determinista.
- **URL del Repositorio Git (Tag/Release `v0.1.0`)**:
  `https://github.com/JuanFelipeAlonsoRobayo/Siembra-futuro/releases/tag/v0.1.0`

---

## 3. Delimitación del Problema y Análisis de Dominio (DDD)

### 3.1 Justificación contextual en Colombia e inexistencia de solución equivalente
En Colombia, la información oficial que un padre necesita sobre cada hijo está fragmentada entre entidades sin interoperabilidad orientada a la familia:

| Entidad / Fuente Oficial | Alcance actual | Brecha frente a Siembra Futuro |
|---|---|---|
| **Registraduría Nacional** | Registro civil, TI (7/14 años), cédula (18) | Trámites aislados; no proyecta línea de tiempo por hijo |
| **SUIT (Función Pública)** | Buscador general de fichas de trámites | No filtra automáticamente por edad ni sexo de un menor |
| **MinSalud / PAI** | Esquema de vacunación PAI (0-5) y afiliación EPS | Documentos estáticos desconectados de trámites civiles y escolares |
| **ICFES (`datos.gov.co`)** | Resultados Saber 11 en `.xlsx` / CSV crudos | Sin consulta amigable filtrada por municipio y edad escolar |
| **MEN / SNIES e ICETEX** | Catálogo de programas, Gratuidad v8 y créditos | Portales separados; exige cruce manual de requisitos de elegibilidad |

No existe una plataforma pública o comercial de libre acceso en Colombia que unifique estos cinco frentes en una línea de tiempo determinista usando únicamente **datos mínimos no identificables**.

#### 3.1.1 Evidencia de búsqueda de soluciones equivalentes (corte: 2026-11-29)

Se realizó una búsqueda exploratoria el **29 de noviembre de 2026** en motores de búsqueda web y portales oficiales, con consultas como: *"plataforma integral trámites hijos colegios universidades Colombia"*, *"aplicación trámites registro civil tarjeta de identidad Colombia"*, *"consultar colegios puntaje Saber 11 por municipio"*, *"simulador elegibilidad gratuidad educación superior Colombia"*, *"línea de tiempo trámites hijos Colombia"* y *"Carpeta Ciudadana Colombia"*.

**Criterios de equivalencia aplicados:**
1. Línea de tiempo unificada por hijo (0–18+ años).
2. Integración de trámites normativos + colegios Saber 11 + educación superior/Gratuidad.
3. Filtros por edad, sexo registrado y municipio (código DANE).
4. Acceso libre, sin PII ni login obligatorio, y reglas deterministas con cita oficial.

| Alternativa encontrada | Qué cubre | Brecha frente a Siembra Futuro |
|---|---|---|
| **GOV.CO** (Portal Único del Estado) y **Carpeta Ciudadana Digital** | GOV.CO busca entre más de 74.000 trámites; Carpeta Ciudadana reúne 114 documentos e historial del adulto autenticado | GOV.CO es un buscador genérico por trámite y Carpeta Ciudadana exige cédula y registro de mayor de edad; no crea perfil de hijo ni línea de tiempo por edad/sexo |
| **SUIT – Función Pública** | Fichas técnicas de trámites de todas las entidades | Buscador institucional sin perfil familiar ni proyección cronológica |
| **Registraduría Nacional** | Requisitos y estado de registro civil, tarjeta de identidad y cédula | Trámites aislados; no integra salud, colegios ni educación superior |
| **ICFES / datos.gov.co** | Resultados agregados Saber 11 y series históricas | Datos crudos o visores estadísticos; sin recomendación por hijo ni cruce con trámites |
| **Rankings y directorios escolares** (Milton Ochoa, Supertest, ICFES Analytics, Micole, ColegiosColombia) | Búsqueda y ranking de colegios por municipio o puntaje | Cubren solo el frente escolar; no incluyen trámites, gratuidad ni perfil de hijo |
| **SNIES/MEN e ICETEX** | Consulta de programas de educación superior y requisitos de Gratuidad | Portales separados; el padre debe cruzar manualmente oferta, municipio y elegibilidad |
| **Falalá** (asistente familiar con IA) | Guías de trámites, lugares, cursos y actividades para familias; app gratuita | Asistente conversacional y directorio, no un motor determinista con línea de tiempo, reglas versionadas ni evaluación de Gratuidad |

**Conclusión:** a la fecha de corte no se encontró una plataforma pública o comercial gratuita que cumpla simultáneamente los cuatro criterios. Las alternativas existentes son valiosas pero **parciales**: GOV.CO/Carpeta Ciudadana resuelven la ventanilla del adulto; SUIT/Registraduría cubren trámites puntuales; los rankings escolares cubren solo colegios; SNIES/ICETEX cubren solo educación superior; y Falalá ofrece guías y un asistente conversacional, pero no una proyección determinista por hijo. Persiste la brecha de una **línea de tiempo unificada, determinista y sin PII** que integre los tres frentes.

**Fuentes consultadas:** `gov.co`, `carpetaciudadana.and.gov.co`, `registraduria.gov.co`, `icfes.gov.co/estadisticas-oficiales`, `snies.mineducacion.gov.co/portal/CONSULTAS-PUBLICAS/`, `web.icetex.gov.co/ies/politica-de-gratuidad`, `falala.tech`, `miltonochoa.com.co/ranking-colegios`, `supertest.co/resultados/colegios`, `icfes-analytics.com`, `micole.net/co`, `colegioscolombia.org`.

### 3.2 Criticidad y análisis de riesgo
1. **Impacto legal y financiero familiar**: Incumplir ventanas de edad (registro civil en el primer mes, Saber 11, libreta militar a los 18 en hombres, postulación a Gratuidad) deriva en sanciones, retrasos escolares o pérdida de financiación.
2. **Protección de datos de menores (Ley 1581 de 2012, Art. 7)**: Se adopta *privacy-by-minimal-data*; el sistema prohíbe almacenar NUIP, TI, CC o nombres legales reales (solo `alias`, `fechaNacimiento`, `sexoRegistrado` y `codigoDane`).
3. **Riesgo de alucinaciones normativas**: Resuelto mediante un motor de reglas 100% determinista y versionado con cita obligatoria a la norma oficial.

### 3.3 Bounded Contexts y Context Map
*(Fuente Mermaid en `docs/specs/diagrams/bounded-contexts.mmd`)*:
1. **`PerfilFamiliar` (Soporte)**: Gestiona el perfil mínimo del hijo y el cálculo puro de edad.
2. **`NormativaYTramites` (Core)**: Evalúa los 8 `TramiteNormativo` del MVP y los clasifica en `VENCIDO`, `ACTUAL` o `FUTURO`.
3. **`OfertaEducativaYBecas` (Core)**: Consulta colegios Saber 11 (3-17 años), programas SNIES (15+ años), elegibilidad a Gratuidad v8 e ICETEX informativo.
- **Relaciones**: `PerfilFamiliar` publica el contrato inmutable `PerfilEvaluacionHijo` (*Published Language*) hacia los dos contextos Core; las fuentes externas ingresan vía **Anti-Corruption Layer (ACL)**.

### 3.4 Lenguaje Ubicuo (extracto)
- **`Hijo`**: Perfil anónimo de un menor/joven (`Alias`, `FechaNacimiento`, `SexoRegistrado`, `Municipio`).
- **`LineaDeTiempo`**: Proyección cronológica de trámites y oferta educativa a una fecha de referencia.
- **`TramiteNormativo`** y **`EstadoTramite`**: Obligación oficial clasificada en `VENCIDO`, `ACTUAL` o `FUTURO`.
- **`ColegioSaber11`**, **`ProgramaSuperior`**, **`EvaluacionGratuidad`**: Proyecciones educativas municipales (incluyendo `nivelFormacion` Técnico/Tecnológico/Universitario y `modalidad` Presencial/Virtual/Distancia) y resultado determinista (`ELEGIBLE`, `NO_ELEGIBLE`, `REQUIERE_VERIFICACION`).
- **`ExplicacionNormativa`**: Resumen en lenguaje claro generado por RAG/MCP con `citaLiteral` que explica una regla oficial sin mutar la decisión determinista.

### 3.5 Agregados, Entidades y Objetos de Valor
- **`PerfilFamiliar`**: Agregado Raíz `Hijo`; Value Objects `Alias`, `FechaNacimiento`, `SexoRegistrado` (`MASCULINO | FEMENINO`), `Municipio` (`codigoDane` DIVIPOLA de 5 dígitos).
- **`NormativaYTramites`**: Agregado Raíz `LineaDeTiempoTramites`; Entidad `ReglaTramite`; Value Objects `RangoEdad` (`DIAS | ANIOS`), `EstadoTramite`, `ReferenciaNormativa`, `ExplicacionNormativa`.
- **`OfertaEducativaYBecas`**: Agregado Raíz `CatalogoEducativoMunicipal`; Entidades `ColegioSaber11`, `ProgramaSuperior`; Value Objects `PuntajeSaber11` (`0.0–500.0`), `CriteriosGratuidad`, `EvaluacionGratuidad`.

*(Detalle completo en `docs/specs/ddd.md`)*

---

## 4. Especificación Formal de Requisitos (SDD y BDD)

### 4.1 Requisitos Funcionales (SDD)
- **`RF-01`** (*PerfilFamiliar*): Registro mínimo Local-First/Stateless de `Hijo` (3 datos normativos: `fechaNacimiento`, `sexoRegistrado`, `codigoDane` normalizado a 5 dígitos + etiqueta anónima `alias`), rechazando fechas futuras o mayores a 30 años atrás, código DIVIPOLA inválido y garantizando 0 campos PII en servidor.
- **`RF-02`** (*NormativaYTramites*): Evaluación determinista de los **8 `TramiteNormativo`** del MVP (Registro civil `0–30 días`, EPS Decreto 64/2020, PAI `0–5 años`, Tarjeta de Identidad primera vez `7 años`, Tarjeta de Identidad renovación `14 años`, Saber 11 `16–17 años`, Cédula `18 años`, Situación militar `18 años` solo `MASCULINO`) clasificados en `VENCIDO`, `ACTUAL` o `FUTURO`.
- **`RF-03`** (*OfertaEducativaYBecas*): Colegios del municipio ordenados descendentemente por puntaje Saber 11 (ICFES 2024; respaldo `datos.gov.co kgxf-xxbe`) para hijos de 3 a 17 años.
- **`RF-04`** (*OfertaEducativaYBecas*): Programas de educación superior del municipio (SNIES/MEN `2p93-tnnf`) filtrables por sector (`OFICIAL` / `PRIVADO`), `nivelFormacion` (`TECNICO` / `TECNOLOGICO` / `UNIVERSITARIO`) y `modalidad` (`PRESENCIAL` / `VIRTUAL` / `DISTANCIA`), destacando oferta técnica/tecnológica y virtual en municipios sin universidad presencial (15+ años).
- **`RF-05`** (*OfertaEducativaYBecas*): Evaluación determinista de elegibilidad a Gratuidad (`ELEGIBLE`, `NO_ELEGIBLE`, `REQUIERE_VERIFICACION` según Reglamento Operativo v8, Art. 11) + criterios de mérito de la Distinción Andrés Bello (Saber 11) y líneas informativas vigentes de ICETEX (15+ años).
- **`RF-06`** (*NormativaYTramites* / *OfertaEducativaYBecas*): Generación de `ExplicacionNormativa` en lenguaje claro mediante RAG y servidores MCP con `citaLiteral` obligatoria, guardia de inmutabilidad sobre el resultado determinista y degradación elegante a `ReferenciaNormativa`.

### 4.2 Requisitos No Funcionales Cuantitativos (NFRs)

| ID | Categoría | Métricas Cuantitativas Obligatorias | Contexto / Tolerancia a Fallos |
|---|---|---|---|
| **`NFR-01`** | Latencia (Motor de Reglas) | **P95 ≤ 150 ms**, **P99 ≤ 300 ms** | Cálculo completo de `LineaDeTiempo` a 50 RPS |
| **`NFR-02`** | Latencia (Catálogos Públicos) | **P95 ≤ 250 ms**, **P99 ≤ 500 ms** | Consultas paginadas de colegios Saber 11 y SNIES en PostgreSQL |
| **`NFR-03`** | Throughput y Concurrencia | **100 RPS sostenidos**, **250 RPS pico**, error 5xx **≤ 0.5%** | Prueba de carga de 10 min en endpoints de lectura |
| **`NFR-04`** | Disponibilidad y Tolerancia a Fallos | **Disponibilidad ≥ 99.5%**, **RTO ≤ 300 s**, **RPO ≤ 24 h** | Circuit breaker (timeout 2000 ms) con fallback a snapshot local en PostgreSQL si caen `datos.gov.co` o SNIES |
| **`NFR-05`** | Privacidad y Determinismo | **0 campos PII prohibidos** (Ley 1581), **100% determinismo** | Sin NUIP/TI/CC ni nombres legales; salida idéntica ante misma entrada |

### 4.3 Escenarios Gherkin / BDD (ejemplos representativos)
*(Suite completa de 23 escenarios en `docs/specs/features/*.feature` y matriz de trazabilidad completa de 11 requisitos en `docs/specs/rtm.csv`)*

```gherkin
@RF-02
Escenario: Hijo de 18 años de sexo MASCULINO ve definición de situación militar y cédula
  Dado un Hijo con FechaNacimiento "2008-06-01" y SexoRegistrado "MASCULINO" en la fecha de referencia "2026-11-28"
  Cuando consulta la LineaDeTiempo en el contexto NormativaYTramites
  Entonces el TramiteNormativo "Definición de la situación militar" aparece con EstadoTramite "ACTUAL" y fuente "Ley 1861 de 2017"
  Y el TramiteNormativo "Cédula por primera vez e inscripción para votar" aparece con EstadoTramite "ACTUAL"
  Y el TramiteNormativo "Tarjeta de identidad: primera vez (7 años)" aparece con EstadoTramite "VENCIDO"

@NFR-04
Escenario: Tolerancia a fallos ante indisponibilidad de portales gubernamentales
  Dado que las fuentes externas "datos.gov.co" y "SNIES" no responden en 2000 ms o retornan error 503
  Cuando un padre consulta colegios y programas de su Municipio
  Entonces el circuit breaker sirve los datos desde el snapshot local en PostgreSQL sin interrumpir el servicio
  Y el sistema mantiene una disponibilidad mensual objetivo >= 99.5% con RTO <= 300 segundos
```

---

## 5. Uso de Prompt Engineering y Modelos de Razonamiento

*(Bitácora completa en `docs/specs/prompt-logbook.md`)*

| Etapa | Técnica Aplicada | Qué falló en el prompt inicial | Refinamiento y resultado validado |
|---|---|---|---|
| **DDD** | Role Prompting con restricciones + Chain-of-Thought | Propuso 6 contextos (incluyendo login, pagos y notificaciones fuera del MVP) y agregó cédula/NUIP al menor. | Se impusieron restricciones explícitas de alcance MVP y Ley 1581; resultó en 3 Bounded Contexts limpios y ACL para datos públicos. |
| **SDD / NFRs** | Structured Output (YAML) + Few-Shot | Generó NFRs subjetivos ("rápido", "seguro") sin percentiles ni estrategia ante caída de portales. | Se dio un ejemplo Few-Shot YAML exigiendo P95/P99, RPS, disponibilidad, RTO/RPO y circuit breaker; resultó en 5 NFRs verificables. |
| **BDD (Gherkin)** | Extended Thinking + Análisis de valores frontera | Usó términos fuera del glosario (`Ciudad`, `Estudiante`), alucinó "pasaporte obligatorio a los 7 años" y aplicó libreta militar a mujeres. | Se exigió razonamiento de casos borde, glosario estricto de `ddd.md` y etiquetas `@RF-XX`/`@NFR-XX`; 100% de cobertura en `rtm.csv`. |

---

## 6. Configuración de Skills/Tools

El repositorio está configurado para **OpenCode** mediante `AGENTS.md` (reglas globales de determinismo y Ley 1581) y **dos (2) Skills reutilizables** en `.opencode/skills/`:

1. **`ddd-to-bdd-impact`** (`.opencode/skills/ddd-to-bdd-impact/SKILL.md`): Ante cualquier cambio normativo o de dominio, identifica el Bounded Context afectado, valida cumplimiento de Ley 1581 y propone únicamente el diff incremental en `ddd.md`, `sdd.md` y `*.feature` (con regla `[PENDIENTE_VERIFICACION_OFICIAL]` si falta dato legal).
2. **`spec-rtm-auditor`** (`.opencode/skills/spec-rtm-auditor/SKILL.md`): Audita trazabilidad bidireccional (`sdd.md` ↔ `*.feature`), cumplimiento del Lenguaje Ubicuo, rigor cuantitativo de NFRs, ausencia de PII prohibida y actualiza automáticamente `docs/specs/rtm.csv`.

### Informe de correcciones de alucinaciones y defectos (evidencia real en OpenCode)
Al ejecutar `spec-rtm-auditor` en **OpenCode**, la skill emitió un estado inicial `FAIL` y detectó **5 defectos reales** que fueron corregidos antes de etiquetar `v0.1.0`, además de **2 validaciones adicionales** de las skills:
1. **CRÍTICO (`rtm.csv`)**: Comas sin entrecomillar en el campo `resumen` de `NFR-04` desplazaban las columnas (9 en vez de 7). Corregido con entrecomillado CSV y validado con `csv.DictReader`.
2. **MEDIO (`RF-02`, granularidad temporal)**: `RangoEdad` solo manejaba años enteros, impidiendo evaluar `VENCIDO` tras el primer mes (30 días) en *Registro civil de nacimiento*. Se agregó unidad `DIAS | ANIOS` y escenario borde (27 vs 32 días).
3. **MEDIO (`RF-02`, cardinalidad)**: Se desambigüó la Tarjeta de Identidad en 2 `TramiteNormativo` separados (primera vez 7 años y renovación 14 años, total 8 trámites) con escenario `@RF-02` a los 14 años.
4. **MEDIO (`RF-01` y `NFR-04`)**: Se sincronizó la invariante de `FechaNacimiento <= 30 años` entre DDD, SDD y BDD, y se añadió la aserción explícita de `RPO <= 24 horas` en `@NFR-04`.
5. **BAJO (`RF-05` y Lenguaje Ubicuo)**: Se agregó el escenario `@RF-05` para `REQUIERE_VERIFICACION` y se aclaró en `ddd.md` que `Alias` es etiqueta anónima complementaria a los 3 datos normativos.
6. **Validación real de `ddd-to-bdd-impact` en OpenCode (prueba de evolución incremental sin editar archivos)**: Al evaluar la incorporación hipotética de *"Inscripción al Examen Saber Pro (> 18 años en educación superior)"*, la skill demostró control anti-alucinación efectivo:
   - Marcó `[PENDIENTE_VERIFICACION_OFICIAL]` en `norma` y `versionNorma` al verificar la página del ICFES y detectar que la fuente oficial también permite inscripción independiente de graduados.
   - Advirtió contra truncar `edad > 18` como `edadMinima = 19` (excluiría 18 años + 1 día) y señaló el conflicto con la invariante `<= 30 años` de `PerfilFamiliar`.
   - Bloqueó la inclusión de tarifas/pago mencionadas por ICFES por estar fuera del MVP, limitó el impacto a `NormativaYTramites` y emitió la alerta obligatoria de ejecutar `spec-rtm-auditor` si se aplicara el cambio.
7. **Cierre en `PASS` tras re-auditoría de `spec-rtm-auditor` en OpenCode**: Tras aplicar todas las correcciones e incorporar `ADR-002` y `RF-06` (capa explicativa RAG/MCP con guardia determinista inmutable), la segunda ejecución de `spec-rtm-auditor` arrojó **`Resultado: PASS`** con **0 hallazgos**, **11/11 requisitos validados (`RF-01`..`RF-06` y `NFR-01`..`NFR-05`)**, **23 escenarios Gherkin (100% cobertura)** y `docs/specs/rtm.csv` sincronizado automáticamente.

---

## 7. Hallazgos y Lecciones Aprendidas (Findings)

| Categoría | Esperado | Observado | Acción / Justificación |
|---|---|---|---|
| **Defecto estructural en RTM** | CSV válido de 7 columnas en `docs/specs/rtm.csv` | `spec-rtm-auditor` detectó 9 columnas en `NFR-04` por comas sin comillas en `resumen` | Entrecomillado estricto y validación automatizada con `csv.DictReader`. |
| **Precisión temporal en reglas** | Evaluar el primer mes del Registro civil como `ACTUAL` / `VENCIDO` y bordes estrictos (`> 18`) | `RangoEdad` en años enteros dejaba el primer mes ambiguo (`0 años`) y `ddd-to-bdd-impact` alertó que truncar `> 18` a `19` excluye 18 años + 1 día | Extender `RangoEdad` a `DIAS \| ANIOS`, probar valores frontera (27 vs 32 días) y evitar truncamiento entero en reglas estrictas. |
| **Desalineación DDD ↔ SDD ↔ BDD** | 100% de invariantes y estados reflejados en escenarios Gherkin | Faltaban pruebas para `> 30 años` (`RF-01`), `RPO <= 24h` (`NFR-04`), renovación a los 14 (`RF-02`) y `REQUIERE_VERIFICACION` (`RF-05`) | La cobertura de tags (100%) no garantiza cobertura semántica; se añadieron los 4 escenarios faltantes. |
| **Alucinación normativa y Scope Creep** | Solo trámites oficiales del MVP sin PII, tarifas ni normas inventadas | Prompts abiertos inventaron pasaporte a los 7 años y libreta militar para ambos sexos; en la prueba de Saber Pro, la fuente ICFES contradijo la premisa del usuario (incluye graduados) y mencionó pagos | Restricciones negativas explícitas en `AGENTS.md`, catálogo cerrado y regla `[PENDIENTE_VERIFICACION_OFICIAL]` validada en `ddd-to-bdd-impact`. |
| **Componente difícil de definir: Gratuidad v8 y Datasets Públicos** | Esquema único y estable para colegios y becas | Datasets de ICFES/MEN (`2p93-tnnf`) tienen columnas heterogéneas y Gratuidad v8 contempla excepciones por población priorizada | Se introdujo **Anti-Corruption Layer (ACL)** para normalizar DIVIPOLA y el estado `REQUIERE_VERIFICACION` con cita al Art. 11. |
