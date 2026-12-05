# Bitácora de Prompt Engineering, Modelos de Razonamiento y Skills (`prompt-logbook.md`)

Proyecto: **Siembra Futuro** — Entregable 1 (v0.1.0)

---

## 1. Registro de Iteraciones de Prompt Engineering

### Entrada 1: Extracción de Bounded Contexts y Agregados (DDD)
- **Técnica aplicada**: *Role Prompting con restricciones estrictas* + *Chain-of-Thought (CoT)*.
- **Por qué se eligió**: Sin restricciones explícitas sobre el alcance del MVP y la Ley 1581 de 2012, los LLMs tienden a proponer microservicios innecesarios (autenticación, pagos, notificaciones) y entidades con cédula/NUIP.
- **Prompt inicial (v1)**:
  > "Crea el diseño DDD (Bounded Contexts, Agregados y Entidades) para una app en Colombia llamada Siembra Futuro que ayuda a padres con trámites de hijos, colegios y becas."
- **Respuesta obtenida y qué falló**:
  - Propuso 6 Bounded Contexts incluyendo `AuthContext`, `NotificacionesContext` y `PagosContext` (todos **fuera del MVP**).
  - Incluyó `numeroDocumento` y `nombreCompleto` en la entidad `Hijo` (viola privacidad mínima de menores, Ley 1581).
- **Prompt refinado (v2)**:
  > "Actúa como arquitecto DDD senior en contexto colombiano. Analiza paso a paso (Chain-of-Thought) solo el alcance del MVP de Siembra Futuro: (1) trámites por edad/sexo, (2) colegios Saber 11 por municipio (3-17 años), (3) programas SNIES y Gratuidad v8 (15+ años). Restricciones duras: prohibido login, notificaciones, geolocalización, pagos y datos personales identificables (solo alias, fechaNacimiento, sexoRegistrado, codigoDane). Separa Bounded Contexts, Context Map con ACL para datasets públicos, Lenguaje Ubicuo, Agregados y Value Objects."
- **Resultado válido**: Se obtuvieron exactamente 3 Bounded Contexts (`PerfilFamiliar`, `NormativaYTramites`, `OfertaEducativaYBecas`), un ACL para datasets públicos y el agregado `Hijo` libre de PII prohibida (`docs/specs/ddd.md`).

---

### Entrada 2: Especificación SDD y NFRs Cuantitativos
- **Técnica aplicada**: *Structured Output (YAML/Markdown)* + *Few-Shot Prompting* (1 ejemplo de NFR cuantitativo).
- **Por qué se eligió**: Los LLMs suelen redactar NFRs cualitativos ("la app debe ser rápida y disponible"). Dar un ejemplo Few-Shot en YAML obliga a entregar percentiles P95/P99, RPS, disponibilidad y tolerancia a fallos verificables.
- **Prompt inicial (v1)**:
  > "Escribe los requisitos funcionales y no funcionales de Siembra Futuro en formato SDD."
- **Respuesta obtenida y qué falló**:
  - Generó NFRs vagos ("tiempo de respuesta rápido", "alta disponibilidad", "seguridad de datos").
  - No especificó estrategia de tolerancia a fallos ante caídas de `datos.gov.co` o `SNIES`.
- **Prompt refinado (v2)**:
  > "Redacta los RF y NFR de Siembra Futuro en formato SDD. Para los NFR usa estrictamente este formato YAML de ejemplo: `{id, categoria, metrica: {p95_ms, p99_ms}, contexto, verificacion}`. Incluye obligatoriamente: latencia P95/P99 en ms para motor determinista y catálogos, throughput sostenido/pico en RPS, disponibilidad (%), RTO/RPO, circuit breaker con snapshot local para fuentes gubernamentales y métrica de 0 PII (Ley 1581)."
- **Resultado válido**: Especificación formal y cuantitativa en `docs/specs/sdd.md` (`RF-01` a `RF-06`, `NFR-01` a `NFR-05`), incluyendo la integración híbrida determinista + capa explicativa RAG/MCP (`RF-06` y `ADR-002`).

---

### Entrada 3: Escenarios BDD (Gherkin) y Casos Borde Normativos
- **Técnica aplicada**: *Extended Thinking (razonamiento profundo)* + *Boundary Value Analysis*.
- **Por qué se eligió**: Las reglas colombianas tienen casos borde críticos (edad exacta 7 vs 14 años en Tarjeta de Identidad, 18 años masculino vs femenino en Ley 1861/2017, ausencia de datos ICFES 2024 en municipios pequeños).
- **Prompt inicial (v1)**:
  > "Genera archivos .feature en Gherkin para los trámites y colegios de Siembra Futuro."
- **Respuesta obtenida y qué falló**:
  - Mezcló términos fuera del Lenguaje Ubicuo (`Estudiante`, `Usuario`, `Ciudad` en vez de `Hijo`, `Municipio`, `SexoRegistrado`).
  - Alucinó un trámite de "Pasaporte obligatorio a los 7 años" y asumió que la libreta militar aplica a ambos sexos.
  - No etiquetó los escenarios con `@RF-XX` para trazabilidad RTM.
- **Prompt refinado (v2)**:
  > "Usa razonamiento profundo para identificar casos borde normativos en Colombia antes de escribir Gherkin. Reglas: (1) usa exclusivamente los términos del glosario en `docs/specs/ddd.md`; (2) etiqueta cada escenario con `@RF-XX` o `@NFR-XX`; (3) solo incluye los 8 trámites validados en `docs/specs/sdd.md`; (4) incluye escenarios negativos/borde: sexo FEMENINO a los 18 años, hijo menor de 3 años en colegios, institución privada en Gratuidad v8 y caída de portales externos."
- **Resultado válido**: 4 archivos `.feature` trazables y consistentes en `docs/specs/features/`.

---

## 2. Configuración de Skills / Tools (OpenCode) y Validación Anti-Alucinaciones

### Configuración en repositorio
- `AGENTS.md`: Reglas globales del proyecto (determinismo, Ley 1581, fuentes de verdad).
- `.opencode/skills/ddd-to-bdd-impact/SKILL.md`: Evolución incremental ante cambios normativos o de dominio.
- `.opencode/skills/spec-rtm-auditor/SKILL.md`: Auditoría de consistencia DDD ↔ SDD ↔ BDD y actualización automática de `docs/specs/rtm.csv`.

### Prueba de validación real en OpenCode y corrección de defectos/alucinaciones
| Ejecución / Skill | Defecto o alucinación detectada (Observado vs. Esperado) | Corrección aplicada |
|---|---|---|
| **OpenCode — `spec-rtm-auditor` (Auditoría real)** | **CRÍTICO**: `docs/specs/rtm.csv` (fila `NFR-04`) contenía comas sin entrecomillar en `resumen`, produciendo 9 columnas en lugar de 7. | Se entrecomilló el campo `resumen` en `docs/specs/rtm.csv` y se validó con `csv.DictReader` (11 filas exactas × 7 columnas). |
| **OpenCode — `spec-rtm-auditor` (Auditoría real)** | **MEDIO**: `RF-02` declaraba 7 trámites pero agrupaba Tarjeta de Identidad (7 y 14 años) en un solo bloque y no tenía escenario para renovación a los 14 años; además, `RangoEdad` solo usaba años enteros y no distinguía los 30 días del Registro civil. | Se separó `RF-02` en **8 `TramiteNormativo`** explícitos, se amplió `RangoEdad` en `ddd.md` con unidad `DIAS \| ANIOS`, y se añadieron escenarios `@RF-02` para 27 vs 32 días y renovación a los 14 años. |
| **OpenCode — `spec-rtm-auditor` (Auditoría real)** | **MEDIO**: Invariante de `FechaNacimiento` (> 30 años) existía en `ddd.md` pero faltaba en `sdd.md` y `@RF-01`; `NFR-04` declaraba `rpo_horas: 24` pero el `.feature` no lo verificaba. | Se alineó `sdd.md` (`RF-01`) con `ddd.md`, se agregó escenario `@RF-01` para > 30 años y se añadió la aserción de `RPO <= 24 horas` en `@NFR-04`. |
| **OpenCode — `spec-rtm-auditor` (Auditoría real)** | **BAJO**: `EvaluacionGratuidad` admitía `REQUIERE_VERIFICACION` sin escenario `@RF-05`, y la redacción "tres datos mínimos" omitía aclarar el rol no PII de `Alias` e `id`. | Se añadió escenario `@RF-05` para `REQUIERE_VERIFICACION` en `universidades-becas.feature` y se precisó en `ddd.md` y `sdd.md` la distinción entre los 3 datos normativos y la etiqueta anónima `Alias`. |
| **OpenCode — `ddd-to-bdd-impact` (Ejecución real en modo propuesta)** | Se probó agregar "Inscripción al Examen Saber Pro (> 18 años en educación superior)". La skill detectó: (1) falta de acto normativo exacto para esa condición (marcó `[PENDIENTE_VERIFICACION_OFICIAL]` en `norma` y `versionNorma`); (2) conflicto con la fuente real del ICFES que también permite inscripción de graduados; (3) riesgo de truncar `edad > 18` a `19` excluyendo 18 años + 1 día; (4) conflicto con el límite `<= 30 años` de `PerfilFamiliar`; y (5) rechazó incorporar tarifas/pago de ICFES por estar fuera del MVP. | Se confirmó que la skill bloquea alucinaciones normativas y fugas de alcance (tarifas/PII), produce diffs incrementales acotados a `NormativaYTramites` y exige ejecutar `spec-rtm-auditor` antes de cerrar cambios. La propuesta se dejó sin aplicar por estar fuera del MVP. |
| **OpenCode — `spec-rtm-auditor` (Re-auditoría final post-ajustes y `ADR-002` / `RF-06`)** | **0 hallazgos (`Resultado: PASS`)**: Verificados los **11 requisitos** (`RF-01`..`RF-06` y `NFR-01`..`NFR-05`) y los **23 escenarios Gherkin** (`100%` de cobertura BDD, `0` tags huérfanos, Lenguaje Ubicuo exacto, rigor cuantitativo en NFRs, `0` PII prohibida y guardia determinista inmutable frente a RAG/MCP en `RF-06`). | La skill sincronizó automáticamente en `docs/specs/rtm.csv` los valores exactos `TECNICO\|TECNOLOGICO\|UNIVERSITARIO` en `RF-04` y `NormativaYTramites y OfertaEducativaYBecas` en `RF-06`, cerrando la auditoría en estado **`PASS`**. |
| **Claude Code — `ddd-to-bdd-impact` (E2, 2026-12-05, aplicada)** | Al implementar IMP-04 se leyó el Art. 11 en el PDF oficial del Reglamento Operativo v8 (mineducacion.gov.co/1780/articles-419531_recurso_8.pdf): el numeral 3 acepta **9 grupos**, entre ellos estrato 1, 2, 3 o sin estrato. `ddd.md`/`sdd.md` solo mencionaban Sisbén IV o población priorizada, e incluían `edad` como criterio (el Art. 11 no la exige). Bounded Context: `OfertaEducativaYBecas`; impacto: solo `RF-05`. | Diff incremental: VO `CriteriosGratuidad` (sin `edad`; con `estrato` y `perteneceGrupoPriorizado` agregado para no recibir datos sensibles), invariante de `EvaluacionGratuidad`, reglas de `RF-05` en `sdd.md`, y 2 escenarios `@RF-05` nuevos (caso feliz por estrato con Sisbén D; caso borde sin ningún grupo). Los 3 escenarios `@RF-05` del E1 no se modificaron. |
| **Claude Code — `spec-rtm-auditor` (E2, 2026-12-05, re-auditoría)** | **0 hallazgos (`PASS`)**: 11 requisitos, **25 escenarios** (20 `@RF`, 5 `@NFR`), 100 % de cobertura, 0 tags huérfanos (los `NFR` se declaran como `id:` YAML en `sdd.md`), 0 términos prohibidos en los escenarios nuevos. | Fila `RF-05` de `docs/specs/rtm.csv` sincronizada (resumen con los 3 numerales del Art. 11 y los 5 escenarios); validada con `csv.DictReader` (11 filas × 7 columnas). |

---

## 3. Prompts listos para ejecutar en OpenCode (Verificación y Evolución)

Puedes ejecutar estos prompts directamente en **OpenCode** dentro de la raíz del repositorio para validar las skills y generar evidencia real adicional en consola:

1. **Auditar consistencia y regenerar RTM (`spec-rtm-auditor`)**:
   ```text
   Usa la skill spec-rtm-auditor sobre docs/specs/ddd.md, docs/specs/sdd.md, docs/specs/features/*.feature y docs/specs/rtm.csv. Reporta cualquier inconsistencia de Lenguaje Ubicuo, NFR no cuantitativo, dato PII prohibido o requisito sin escenario BDD, y actualiza docs/specs/rtm.csv si hace falta.
   ```

2. **Probar evolución incremental ante cambio normativo (`ddd-to-bdd-impact`)**:
   ```text
   Usa la skill ddd-to-bdd-impact para analizar el siguiente cambio sin reescribir archivos completos: "Separar explícitamente en NormativaYTramites el hito de Tarjeta de Identidad en dos reglas diferenciadas: primera vez (7 años) y renovación (14 años), citando Registraduría Nacional". Propón solo el diff incremental en ddd.md, sdd.md y tramites-normativos.feature.
   ```
