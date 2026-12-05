# Delimitación del Problema y Análisis de Dominio (DDD) — Siembra Futuro

## 1. Delimitación del Problema en Colombia

En Colombia, la información oficial que un padre o acudiente necesita para acompañar el desarrollo legal y educativo de cada hijo entre los 0 y los 18+ años está fragmentada en al menos cinco entidades públicas independientes:

| Entidad / Plataforma | Información que ofrece | Limitación frente al problema |
|---|---|---|
| **Registraduría Nacional** | Registro civil, tarjeta de identidad (7 y 14 años), cédula (18) | Consultas aisladas por trámite; no construye línea de tiempo por hijo |
| **SUIT (Función Pública)** | Fichas técnicas de trámites estatales | Buscador genérico para todo ciudadano; no filtra por edad/sexo de un menor |
| **MinSalud / PAI** | Esquema de vacunación PAI (0 a 5 años) y afiliación EPS (Decreto 64/2020) | PDFs estáticos desvinculados de trámites civiles o escolares |
| **ICFES (`datos.gov.co`)** | Resultados Saber 11 agregados por establecimiento | Archivos `.xlsx` y datasets crudos sin interfaz filtrable para padres por municipio |
| **MEN / SNIES e ICETEX** | Programas de educación superior, Reglamento de Gratuidad v8 y líneas de crédito | Portales separados; el padre debe cruzar manualmente requisitos de gratuidad y oferta local |

### Demostración de inexistencia de solución equivalente
No existe en Colombia una solución pública ni comercial de libre acceso que, a partir de **tres datos normativos no identificables** (`FechaNacimiento`, `SexoRegistrado` y `Municipio` con `codigoDane`) más una etiqueta anónima (`Alias`), consolide de manera **determinista** una línea de tiempo unificada de trámites normativos, colegios ordenados por desempeño Saber 11 y elegibilidad a gratuidad en educación superior.

#### Evidencia de búsqueda de soluciones equivalentes (corte: 2026-11-29)

Se consultaron portales oficiales y motores de búsqueda con consultas sobre trámites por edad, colegios Saber 11, gratuidad y asistentes familiares. Se aplicaron cuatro criterios de equivalencia: (1) línea de tiempo unificada por hijo; (2) integración de trámites + colegios + educación superior; (3) filtros por edad, sexo y municipio DANE; (4) acceso libre sin PII ni login obligatorio y reglas deterministas citadas.

| Alternativa | Cobertura | Brecha |
|---|---|---|
| GOV.CO / Carpeta Ciudadana Digital | Ventanilla única de trámites del adulto autenticado | Sin perfil de hijo ni proyección cronológica |
| SUIT / Registraduría | Fichas y trámites de identificación puntuales | Sin integración con salud, colegios o educación superior |
| ICFES / rankings escolares (Milton Ochoa, Supertest, ICFES Analytics, Micole, ColegiosColombia) | Consulta y ranking de colegios por municipio/puntaje | Solo cubren el frente escolar |
| SNIES/MEN e ICETEX | Oferta de educación superior y requisitos de Gratuidad | Portales separados; cruce manual de elegibilidad |
| Falalá | Guías y asistente conversacional para familias | No es un motor determinista ni evalúa Gratuidad |

**Conclusión:** a la fecha de corte no se encontró una solución gratuita que cumpla los cuatro criterios; las alternativas son parciales y persiste la brecha de una línea de tiempo determinista, unificada y sin PII. El detalle y las fuentes se documentan en `docs/entregable-1/grupo-4-e1.md` §3.1.1.

### Justificación de criticidad y riesgo
1. **Riesgo de pérdida de derechos y oportunidades**: Omitir ventanas críticas (registro civil en el primer mes, renovación de TI a los 14 años, inscripción Saber 11 a los 16-17, definición de situación militar a los 18 en hombres o postulación a Gratuidad) genera multas, bloqueos administrativos o pérdida de financiación universitaria.
2. **Criticidad legal de protección de datos (Ley 1581 de 2012)**: Tratar datos de niños, niñas y adolescentes es especialmente sensible en Colombia (Art. 7, Ley 1581). **Mitigación**: diseño *privacy-by-minimal-data*; no se solicita ni almacena NUIP, documento de identidad, nombre completo real ni historia clínica (solo `alias`, fecha de nacimiento, sexo registrado y municipio).
3. **Riesgo de desinformación (alucinaciones)**: Usar un LLM sin restricciones para responder trámites legales conlleva riesgo alto de inventar requisitos. **Mitigación**: núcleo 100% determinista basado en reglas versionadas de fuentes oficiales; la capa GenAI/RAG/MCP del curso se restringe a asistencia explicativa trazable y validación de especificaciones.

---

## 2. Bounded Contexts (Contextos Delimitados)

El dominio se divide en **3 Bounded Contexts** con responsabilidades claras (ver diagrama en `docs/specs/diagrams/bounded-contexts.mmd`):

1. **`PerfilFamiliar` (Contexto Genérico / Soporte)**: Gestiona el perfil mínimo del hijo (`alias`, fecha de nacimiento, sexo registrado, municipio DANE) y calcula la edad exacta en años/meses a una fecha de referencia.
2. **`NormativaYTramites` (Core Domain)**: Evalúa de forma determinista el catálogo versionado de trámites colombianos según edad y sexo registrado, clasificándolos como `VENCIDO`, `ACTUAL` o `FUTURO` con su fuente oficial.
3. **`OfertaEducativaYBecas` (Core Domain)**: Filtra colegios del municipio ordenados por puntaje global Saber 11 (hijos de 3 a 17 años), consulta programas universitarios del municipio (SNIES/MEN, 15+ años) y evalúa elegibilidad determinista a Gratuidad en matrícula e inscripción (Reglamento Operativo v8, Art. 11) más información referencial de ICETEX.

### Mapa de Contextos (Context Map)
- `PerfilFamiliar` → **Published Language / Customer-Supplier** → `NormativaYTramites` (entrega el snapshot inmutable `PerfilEvaluacionHijo`, evaluado de forma *stateless* sin almacenar PII en servidor).
- `PerfilFamiliar` → **Published Language / Customer-Supplier** → `OfertaEducativaYBecas` (entrega edad y `CodigoDane` normalizado a 5 dígitos).
- `FuentesPublicasColombia` (ICFES, MEN/SNIES, SUIT) → **Anti-Corruption Layer (ACL)** → `NormativaYTramites` y `OfertaEducativaYBecas` (homologa `codigoDane` a 5 dígitos con cero inicial, ej. `"05001"`, y normaliza `nivelFormacion` y `modalidad`).
- `AgenteExplicativoRAG` (Server-Side Agent + RAG + MCP) → **Conformist / Read-Only Explanatory Port** → `NormativaYTramites` y `OfertaEducativaYBecas` (recibe el resultado determinista ya calculado y adjunta una `ExplicacionNormativa` fundamentada en fragmentos oficiales sin poder mutar `EstadoTramite` ni `EvaluacionGratuidad`).

---

## 3. Lenguaje Ubicuo (Ubiquitous Language)

| Término | Definición exacta en el dominio |
|---|---|
| **Hijo** | Perfil anónimo de un menor o joven registrado por un padre usando únicamente un `Alias`, `FechaNacimiento`, `SexoRegistrado` y `Municipio`. |
| **SexoRegistrado** | Valor enumerado (`MASCULINO`, `FEMENINO`) usado exclusivamente para reglas normativas diferenciadas (ej. Ley 1861 de 2017). |
| **Municipio** | División político-administrativa colombiana identificada por su `CodigoDane` DIVIPOLA normalizado a 5 dígitos exactos y nombre oficial. |
| **LineaDeTiempo** | Proyección ordenada cronológicamente de trámites y recomendaciones educativas aplicables a un `Hijo` en una fecha de referencia. |
| **TramiteNormativo** | Obligación o derecho ante una entidad colombiana con rango de edad aplicable, filtro de sexo, estado calculado y fuente normativa oficial. |
| **EstadoTramite** | Clasificación determinista de un trámite respecto a la edad actual del hijo: `VENCIDO`, `ACTUAL` o `FUTURO`. |
| **ColegioSaber11** | Establecimiento educativo de un municipio con puntaje global promedio agregado en la prueba Saber 11 (ICFES 2024-1 / 2024-2). |
| **ProgramaSuperior** | Programa académico registrado en SNIES/MEN asociado a una institución, `nivelFormacion` (`TECNICO \| TECNOLOGICO \| UNIVERSITARIO`), `modalidad` (`PRESENCIAL \| VIRTUAL \| DISTANCIA`), sector (`OFICIAL \| PRIVADO`) y municipio. |
| **EvaluacionGratuidad** | Resultado determinista (`ELEGIBLE`, `NO_ELEGIBLE`, `REQUIERE_VERIFICACION`) según criterios del Art. 11 del Reglamento Operativo de Gratuidad v8. |
| **ExplicacionNormativa** | Resumen en lenguaje claro generado por la capa RAG/MCP que cita literalmente la norma oficial aplicable sin alterar el resultado determinista. |

---

## 4. Agregados, Entidades y Objetos de Valor

### Bounded Context: `PerfilFamiliar`
- **Agregado Raíz**: `Hijo` (`id`, `alias`, `fechaNacimiento`, `sexoRegistrado`, `municipio`)
  - *Invariante*: `fechaNacimiento` no puede ser futura ni mayor a 30 años atrás; prohibido almacenar identificadores legales (NUIP/TI/CC).
- **Objetos de Valor (Value Objects)**:
  - `Alias` (etiqueta anónima adicional de 2 a 40 caracteres, sin formato de documento numérico; `id` es solo clave técnica interna no PII).
  - `FechaNacimiento` (ISO-8601 `YYYY-MM-DD`, con operaciones puras `calcularEdadEnAnios(fechaReferencia)` y `calcularEdadEnDias(fechaReferencia)`).
  - `SexoRegistrado` (`MASCULINO | FEMENINO`).
  - `Municipio` (`codigoDane: string[5]`, `nombre: string`, `departamento: string`).

### Bounded Context: `NormativaYTramites`
- **Agregado Raíz**: `LineaDeTiempoTramites` (`hijoId`, `fechaReferencia`, `items: ItemTramite[]`)
- **Entidades**:
  - `ReglaTramite` (`codigo`, `nombre`, `entidad`, `rangoEdad`, `aplicaASexo`, `fuenteOficial`, `versionNorma`).
- **Objetos de Valor**:
  - `RangoEdad` (`minValor`, `maxValor`, `unidad: DIAS | ANIOS`, invariante `minValor <= maxValor`; permite precisión de `0..30 DIAS` para Registro civil de nacimiento y precisión en `ANIOS` para los demás trámites).
  - `EstadoTramite` (`VENCIDO | ACTUAL | FUTURO`).
  - `ReferenciaNormativa` (`entidad`, `norma`, `urlOficial`, `fechaVerificacion`).
  - `ExplicacionNormativa` (`resumenClaro`, `citaLiteral`, `referenciaNormativa`, `decisionDeterministaInmutable`; invariante: el texto generado por RAG jamás modifica `EstadoTramite` ni `EvaluacionGratuidad`).

### Bounded Context: `OfertaEducativaYBecas`
- **Agregado Raíz**: `CatalogoEducativoMunicipal` (`codigoDane`, `colegios`, `programas`, `fechaCorteDatos`)
- **Entidades**:
  - `ColegioSaber11` (`codigoDaneSede`, `nombre`, `sector`, `puntajeGlobal`, `periodoIcfes`).
  - `ProgramaSuperior` (`codigoSnies`, `institucion`, `nombrePrograma`, `nivelFormacion: TECNICO | TECNOLOGICO | UNIVERSITARIO`, `modalidad: PRESENCIAL | VIRTUAL | DISTANCIA`, `sector: OFICIAL | PRIVADO`, `codigoDaneMunicipio`).
- **Objetos de Valor**:
  - `PuntajeSaber11` (número decimal entre `0.0` y `500.0`).
  - `CriteriosGratuidad` (`sectorInstitucion`, `tieneTituloProfesional`, `grupoSisben: A | B | C | D | NO_REGISTRADO`, `estrato: 1..6 | SIN_ESTRATO`, `perteneceGrupoPriorizado`; todos declarativos y opcionales salvo `sectorInstitucion`). Corresponden a los numerales 1, 2 y 3 del Art. 11 del Reglamento Operativo de Gratuidad v8 (MinEducación, agosto de 2026). La edad no es criterio del Art. 11: solo activa el bloque desde los 15 años. Los grupos poblacionales 3.2 a 3.8 (indígena, Rrom, NARP, víctima, discapacidad, campesina, privada de la libertad) se declaran con una sola respuesta agregada, sin indicar cuál (Ley 1581 de 2012).
  - `EvaluacionGratuidad` (`estado`, `criteriosCumplidos`, `criteriosNoCumplidos`, `criteriosFaltantes`, `articulosAplicables`; invariante: algún criterio no cumplido ⇒ `NO_ELEGIBLE`; si no, alguno faltante ⇒ `REQUIERE_VERIFICACION`; si no ⇒ `ELEGIBLE`).
