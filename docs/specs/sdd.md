# Especificación Formal de Requisitos (SDD) — Siembra Futuro

Versión de especificación: `0.1.0`  
Alcance: MVP (sin tarifas, sin geolocalización, sin notificaciones, sin login, sin predicciones).

---

## 1. Requisitos Funcionales (RF)

### `RF-01`: Registro mínimo de perfil del hijo (Privacidad por diseño y Local-First)
- **Bounded Context**: `PerfilFamiliar`
- **Descripción**: El sistema permite registrar un `Hijo` con los tres datos normativos no identificables (`fechaNacimiento`, `sexoRegistrado`, `municipio` con `codigoDane`) más una etiqueta anónima `alias` (y clave técnica interna `id` no PII), operando de forma *stateless* en servidor y conservando el perfil en el cliente (`localStorage` / URL compartible) sin requerir login.
- **Reglas de negocio**:
  - Rechazar `FechaNacimiento` futura o mayor a 30 años atrás respecto a la fecha de referencia.
  - Normalizar mediante ACL códigos DANE de 4 dígitos con cero inicial (ej. `"5001"` → `"05001"`) y rechazar si `codigoDane` no pertenece al catálogo oficial DIVIPOLA de 5 dígitos.
  - No solicitar ni almacenar documentos de identidad en servidor (Ley 1581 de 2012).
- **Trazabilidad BDD**: `docs/specs/features/tramites-normativos.feature` (`@RF-01`).

### `RF-02`: Cálculo determinista de trámites por edad y sexo
- **Bounded Context**: `NormativaYTramites`
- **Descripción**: Dada una `FechaNacimiento`, `SexoRegistrado` y fecha de referencia, el sistema genera la `LineaDeTiempo` con los **8 `TramiteNormativo` oficiales** del MVP clasificados en `VENCIDO`, `ACTUAL` o `FUTURO`:
  1. Registro civil de nacimiento (`0 a 30 DIAS` / primer mes — Ambos, Registraduría).
  2. Afiliación del recién nacido a la EPS (`0 ANIOS` — Ambos, Decreto 64 de 2020).
  3. Esquema de vacunación PAI (`0 a 5 ANIOS` — Ambos, MinSalud PAI 2026).
  4. Tarjeta de identidad: primera vez (`7 ANIOS` — Ambos, Registraduría).
  5. Tarjeta de identidad: renovación (`14 ANIOS` — Ambos, Registraduría).
  6. Inscripción a la prueba Saber 11 (`16 a 17 ANIOS` — Ambos, ICFES).
  7. Cédula por primera vez e inscripción para votar (`18 ANIOS` — Ambos, Registraduría).
  8. Definición de la situación militar (`18 ANIOS` — solo `MASCULINO`, Ley 1861 de 2017).
- **Reglas de negocio**:
  - Cada `ReglaTramite` evalúa la edad en la unidad de su `RangoEdad` (`DIAS` para Registro civil: `0..30` días = `ACTUAL`, `>= 31` días = `VENCIDO`; `ANIOS` para los demás trámites).
  - `edadEnUnidad > maxValor` → `VENCIDO`.
  - `minValor <= edadEnUnidad <= maxValor` → `ACTUAL`.
  - `edadEnUnidad < minValor` → `FUTURO`.
  - Si `sexoRegistrado == FEMENINO`, el `TramiteNormativo` de definición de la situación militar **no** aparece como obligatorio.
- **Trazabilidad BDD**: `docs/specs/features/tramites-normativos.feature` (`@RF-02`).

### `RF-03`: Consulta de colegios del municipio ordenados por Saber 11
- **Bounded Context**: `OfertaEducativaYBecas`
- **Descripción**: Para hijos entre **3 y 17 años**, el sistema muestra los `ColegioSaber11` del `Municipio` ordenados de mayor a menor por `puntajeGlobal` (dataset ICFES 2024-1 / 2024-2; respaldo `datos.gov.co kgxf-xxbe`).
- **Reglas de negocio**:
  - Si el hijo tiene `< 3` o `>= 18` años, el módulo de colegios no se activa por defecto (se muestra aviso de rango de edad).
  - Si el municipio no tiene registros en el periodo más reciente, se indica explícitamente la fecha de corte del dataset de respaldo.
- **Trazabilidad BDD**: `docs/specs/features/colegios-saber11.feature` (`@RF-03`).

### `RF-04`: Consulta de universidades y programas del municipio (SNIES/MEN)
- **Bounded Context**: `OfertaEducativaYBecas`
- **Descripción**: Para hijos de **15 años en adelante**, el sistema lista los `ProgramaSuperior` vigentes en el `Municipio` (dataset MEN `2p93-tnnf` / SNIES), permitiendo filtrar por sector (`OFICIAL` | `PRIVADO`), `nivelFormacion` (`TECNICO` | `TECNOLOGICO` | `UNIVERSITARIO`) y `modalidad` (`PRESENCIAL` | `VIRTUAL` | `DISTANCIA`).
- **Reglas de negocio**:
  - Si un `Municipio` no cuenta con programas de nivel `UNIVERSITARIO` en modalidad `PRESENCIAL`, el sistema destaca las opciones de nivel `TECNICO`/`TECNOLOGICO` locales y los programas en modalidad `VIRTUAL`/`DISTANCIA` disponibles.
- **Trazabilidad BDD**: `docs/specs/features/universidades-becas.feature` (`@RF-04`).

### `RF-05`: Evaluación determinista de elegibilidad a Gratuidad, Distinción Andrés Bello e ICETEX
- **Bounded Context**: `OfertaEducativaYBecas`
- **Descripción**: Para hijos de **15 años en adelante**, el sistema evalúa la elegibilidad a la política de Gratuidad en matrícula e inscripción (Reglamento Operativo v8, Art. 11) con base en criterios declarativos (institución oficial, sin título profesional previo, grupo Sisbén IV o población priorizada) y muestra líneas informativas vigentes de ICETEX junto con información de mérito de la Distinción Andrés Bello (Saber 11).
- **Reglas de negocio**:
  - Requisitos del Art. 11 (Reglamento Operativo v8, MinEducación, agosto de 2026): (1) programa de pregrado en una IES **pública**; (2) **no** tener título profesional universitario; (3) pertenecer a **alguno** de estos grupos: estrato 1, 2, 3 o sin estrato; grupos A, B o C del Sisbén IV; población indígena, Rrom, NARP, víctima del conflicto, con discapacidad, campesina o privada de la libertad.
  - Un requisito incumplido ⇒ `NO_ELEGIBLE` (p. ej. institución privada). Sin incumplidos pero con información faltante ⇒ `REQUIERE_VERIFICACION` con `criteriosFaltantes`. Todos cumplidos ⇒ `ELEGIBLE`. El numeral 3 solo se marca incumplido si se respondieron Sisbén, estrato y población priorizada y ninguno califica.
  - La evaluación siempre cita el artículo aplicable del Reglamento v8 y aclara que el resultado es orientativo y sujeto a validación de la IES.
- **Trazabilidad BDD**: `docs/specs/features/universidades-becas.feature` (`@RF-05`).

### `RF-06`: Explicación normativa trazable asistida por RAG y MCP con guardia determinista
- **Bounded Context**: `NormativaYTramites` y `OfertaEducativaYBecas`
- **Descripción**: Para cualquier `TramiteNormativo` o `EvaluacionGratuidad` calculado por el motor determinista, el sistema provee una `ExplicacionNormativa` en lenguaje claro para padres generada mediante RAG sobre los documentos oficiales indexados y verificada vía servidores MCP (`suit-normativa-mcp` / `datos-abiertos-colombia-mcp`).
- **Reglas de negocio**:
  - Toda `ExplicacionNormativa` incluye obligatoriamente `citaLiteral` y `ReferenciaNormativa` verificada.
  - **Guardia determinista inmutable**: La capa RAG/Agent jamás puede alterar el `EstadoTramite` (`VENCIDO` | `ACTUAL` | `FUTURO`) ni el estado de `EvaluacionGratuidad` (`ELEGIBLE` | `NO_ELEGIBLE` | `REQUIERE_VERIFICACION`) producido por el motor determinista.
  - Si el componente RAG no encuentra fragmento literal o excede el tiempo límite, retorna únicamente el resultado determinista y el enlace oficial en `ReferenciaNormativa`.
- **Trazabilidad BDD**: `docs/specs/features/tramites-normativos.feature` (`@RF-06`).

---

## 2. Requisitos No Funcionales (NFRs Cuantitativos)

```yaml
nfrs:
  - id: NFR-01
    categoria: Latencia (Motor de Reglas y Línea de Tiempo)
    metrica:
      p95_ms: 150
      p99_ms: 300
    contexto: "Cálculo completo de LineaDeTiempo (RF-02) bajo carga nominal de 50 RPS."
    verificacion: "@NFR-01 en docs/specs/features/nfrs-calidad.feature"

  - id: NFR-02
    categoria: Latencia (Consultas de Catálogos Públicos)
    metrica:
      p95_ms: 250
      p99_ms: 500
    contexto: "Consulta paginada de colegios Saber 11 (RF-03) y programas SNIES (RF-04) indexados en PostgreSQL."
    verificacion: "@NFR-02 en docs/specs/features/nfrs-calidad.feature"

  - id: NFR-03
    categoria: Throughput y Concurrencia
    metrica:
      throughput_sostenido_rps: 100
      throughput_pico_rps: 250
      tasa_error_maxima_porcentaje: 0.5
    contexto: "Pruebas de carga sostenida durante 10 minutos sobre endpoints de lectura de línea de tiempo y catálogos."
    verificacion: "@NFR-03 en docs/specs/features/nfrs-calidad.feature"

  - id: NFR-04
    categoria: Disponibilidad y Tolerancia a Fallos
    metrica:
      disponibilidad_mensual_porcentaje: 99.5
      rto_segundos: 300
      rpo_horas: 24
      fallback_fuentes_externas: "Degradación elegante usando snapshot local en PostgreSQL cuando datos.gov.co o SNIES no respondan en <= 2000 ms (circuit breaker)."
    contexto: "El núcleo determinista nunca depende en tiempo real de portales gubernamentales caídos."
    verificacion: "@NFR-04 en docs/specs/features/nfrs-calidad.feature"

  - id: NFR-05
    categoria: Privacidad y Cumplimiento Normativo (Ley 1581 de 2012)
    metrica:
      campos_pii_prohibidos_almacenados: 0
      determinismo_reglas_porcentaje: 100.0
    contexto: "Cero almacenamiento de NUIP/TI/CC o nombres legales; ante la misma entrada (fecha, sexo, municipio, fechaReferencia), el 100% de ejecuciones produce salida idéntica."
    verificacion: "@NFR-05 en docs/specs/features/nfrs-calidad.feature"
```
