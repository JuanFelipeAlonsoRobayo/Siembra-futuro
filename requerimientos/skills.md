# Skills del proyecto — Siembra Futuro

El enunciado del Entregable 2 exige **al menos dos Skills nuevas enfocadas en arquitectura o programación, distintas a las del Entregable 1**, en una carpeta `/skills` en la raíz, junto con un **registro de revisión humana**.

## 0. Inventario

| Skill | Entregable | Enfoque | Ubicación | Requerimiento | Prioridad |
|---|---|---|---|---|---|
| `ddd-to-bdd-impact` | E1 | Especificación | `.opencode/skills/` | — (existente) | — |
| `spec-rtm-auditor` | E1 | Especificación / trazabilidad | `.opencode/skills/` | — (existente) | — |
| `layer-boundary-guard` | **E2** | **Arquitectura** | `/skills/layer-boundary-guard/` | [IA-01](06-control-ia/IA-01-skill-layer-boundary-guard.md) | MUST |
| `api-contract-sync` | **E2** | **Programación** | `/skills/api-contract-sync/` | [IA-02](06-control-ia/IA-02-skill-api-contract-sync.md) | MUST |
| `gherkin-step-implementer` | **E2** | **Programación / pruebas** | `/skills/gherkin-step-implementer/` | [IA-03](06-control-ia/IA-03-skill-gherkin-step-implementer.md) | SHOULD |
| `normativa-source-verifier` | **E2** | **Dominio normativo / programación** | `/skills/normativa-source-verifier/` | [IA-07](06-control-ia/IA-07-skill-normativa-source-verifier.md) | SHOULD |
| `frontend-design-system` | **E2** | **Programación / interfaz web y móvil** | `/skills/frontend-design-system/` | [IA-08](06-control-ia/IA-08-skill-frontend-design-system.md) | COULD |

### Cómo las usa Claude Code
- Claude Code descubre skills en `.claude/skills/<nombre>/SKILL.md`; el enunciado exige `/skills/`.
- **Fuente única: `/skills/`.** Un script `npm run skills:sync` copia cada skill a `.opencode/skills/` y `.claude/skills/` (esas copias se ignoran en git; `npm run skills:check` verifica que estén al día). Detalle en [IA-06](06-control-ia/IA-06-agentes-md-y-claude-code.md).
- Las skills del E1 se mantienen en `.opencode/skills/` sin cambios y también se sincronizan a `.claude/skills/` para poder invocarlas desde Claude Code.

---

## 1. `layer-boundary-guard` (arquitectura)

**Propósito**: impedir que el código generado por IA rompa la arquitectura definida en [arquitectura.md](arquitectura.md): capas hexagonales, fronteras entre módulos y la guardia determinista de `RF-06`.

**Cuándo se invoca**: después de cada tarea de generación de código y antes de cada commit que toque `src/`.

**Entradas**: `requerimientos/arquitectura.md`, `src/**`, configuración de `dependency-cruiser`.

**Checklist obligatorio**
1. `domain/` no importa `next`, `drizzle-orm`, `pg`, `@google/genai`, `fetch`, `process.env` ni archivos de `infrastructure/`.
2. `application/` no importa `infrastructure/` (solo puertos).
3. Los módulos se importan entre sí solo por `index.ts`.
4. `src/app/**` no contiene reglas de negocio (sin cálculos de edad, estados ni elegibilidad).
5. `@google/genai` solo aparece en `modules/asistente-normativo/infrastructure/`.
6. Ningún código fuera de los motores deterministas asigna `estado` de `TramiteNormativo` o `EvaluacionGratuidad`.
7. No hay tablas, columnas ni logs con datos prohibidos (NUIP, TI, CC, nombre completo, salud) ni con `fechaNacimiento` sin redactar.
8. Toda ruta de API tiene manejo de errores con `problem+json` y `requestId`.

**Salida**: reporte `PASS | FAIL` con tabla `regla | archivo:línea | evidencia | corrección sugerida`; ejecuta `npm run lint:arch` (dependency-cruiser) y adjunta su resultado. No corrige automáticamente sin confirmación.

**Validación de la skill**: rama de prueba con 3 violaciones sembradas (import de Drizzle en `domain/`, cálculo de estado en un Route Handler, import cruzado entre módulos); la skill debe detectar las 3. El resultado va al [registro de revisión humana](#4-registro-de-revisión-humana).

---

## 2. `api-contract-sync` (programación)

**Propósito**: mantener sincronizados los contratos de la API con su implementación y sus pruebas, evitando endpoints inventados por la IA o contratos desactualizados.

**Cuándo se invoca**: al crear o modificar un endpoint, un esquema `zod` o un evento.

**Entradas**: esquemas `zod` (`src/modules/*/application/contracts`), `docs/api/openapi.yaml` (generado), `docs/api/eventos.md`, `src/app/api/v1/**`, `tests/**`, `docs/specs/rtm.csv`.

**Checklist obligatorio**
1. Todo Route Handler tiene esquema `zod` de entrada y salida; todo esquema está en el OpenAPI generado (`npm run openapi:gen` sin diferencias).
2. Ningún endpoint existe en código sin estar en [DIS-02](02-diseno/DIS-02-contratos-api.md), ni al revés.
3. Todo endpoint tiene al menos una prueba de integración (camino feliz + un error `problem+json`).
4. Todo evento emitido tiene esquema versionado y aparece en `docs/api/eventos.md`.
5. Las respuestas no contienen `alias` ni otros campos de perfil no requeridos.
6. Cada endpoint queda trazado en `rtm.csv` (`RF/NFR → endpoint → prueba`).

**Salida**: reporte de diferencias y, si se aprueba, esqueletos de pruebas faltantes en `tests/integration/`.

**Validación de la skill**: introducir un campo en un esquema `zod` sin regenerar el OpenAPI y un endpoint sin prueba; la skill debe reportar ambos.

---

## 3. `gherkin-step-implementer` (programación / pruebas — SHOULD)

**Propósito**: generar las *step definitions* de Cucumber-js para los 25 escenarios de `docs/specs/features/*.feature` **sin modificar los escenarios** y sin pruebas engañosas.

**Reglas**
1. Prohibido editar `.feature`; si un escenario parece incorrecto, se detiene y propone pasar por `ddd-to-bdd-impact`.
2. Los pasos llaman a los casos de uso públicos (`index.ts`) o a la API, nunca a funciones internas ni a mocks del motor determinista.
3. Prohibidas las aserciones vacías o tautológicas (`expect(true)`, `expect(x).toBeDefined()` como única verificación).
4. `fechaReferencia` siempre fija mediante `Clock` inyectado.
5. Ejecuta `npm run test:bdd` y reporta escenarios `passed/failed/undefined`.

**Validación**: comprobar que al alterar una regla (p. ej. situación militar para `FEMENINO`) el escenario correspondiente falla (prueba de mutación manual).

**Implementación**: [`/skills/gherkin-step-implementer/SKILL.md`](../skills/gherkin-step-implementer/SKILL.md). Como los pasos de `tests/bdd/pasos/` ya existen, la skill también **audita** los pasos en verde (pruebas engañosas, mocks del motor, reloj del sistema, etiquetas excluidas) y no solo genera los faltantes.

---

## 3b. `normativa-source-verifier` (dominio normativo — SHOULD)

**Propósito**: trazar cada regla del motor determinista (8 trámites de `catalogo-tramites.ts` y criterios de `gratuidad.ts`) hasta su fuente oficial y detectar edades, plazos, criterios o normas sin respaldo.

**Reglas**
1. Verifica el SHA-256 de `data/normativa/*.txt` contra `manifiesto.json`.
2. Exige `referenciaNormativa` completa y busca la cita literal (`archivo:línea`) en el corpus.
3. Clasifica cada regla: `VERIFICADO`, `SOLO_URL`, `SOLO_URL_DEBIL` (`INDICE_BUSCADOR`) o `[PENDIENTE_VERIFICACION_OFICIAL]`.
4. Compara los valores entre código, `ddd.md`, `sdd.md` y `.feature`.
5. No corrige reglas ni el corpus: toda corrección pasa por `ddd-to-bdd-impact` y `spec-rtm-auditor`.

**Validación**: cambiar la edad de renovación de la tarjeta de identidad a 15, agregar una regla sin `urlOficial` y editar una línea de `gratuidad-v8.txt`; la skill debe reportar las tres.

**Implementación**: [`/skills/normativa-source-verifier/SKILL.md`](../skills/normativa-source-verifier/SKILL.md).

---

## 3c. `frontend-design-system` (interfaz web y móvil — COULD)

**Propósito**: una sola identidad visual para toda la plataforma (paleta "Siembra", tipografía `Plus Jakarta Sans` + `Fraunces`, espaciado de 4 px, componentes base) y la línea de tiempo de trámites como funcionalidad principal: marcador **"Usted está aquí"**, **vencidos** resaltados y **hechos** con chulo.

**Reglas**
1. La UI solo traduce `VENCIDO | ACTUAL | FUTURO` a presentación; no calcula edades, fechas ni rangos (`RF-02`, guardia de `RF-06`).
2. Solo se muestran estados que entrega el motor. "Próximo (< 1 año)" se retiró del diseño (2026-12-07): el contrato no lo trae y la UI no puede calcularlo. Si se quiere en el futuro, nace en el motor por `ddd-to-bdd-impact` → `spec-rtm-auditor` → `api-contract-sync`.
3. "Hecho" es una marca del padre guardada solo en `localStorage` (validada con `zod`), nunca enviada a la API (Ley 1581 de 2012).
4. Ningún color, fuente, radio o sombra literal fuera de los tokens `--sf-…` de `globals.css`; estado siempre con ícono + texto; WCAG 2.2 AA; mobile-first (375 px) con áreas táctiles ≥ 44 px.

**Verificación automática**: `npm run ui:audit` (`scripts/auditar-ui.ts`, reglas `UI-01`…`UI-05`: regla de negocio en la UI, color fuera de tokens, estilo en línea, datos locales en la red, contraste AA).

**Validación (automatizada)**: `tests/unit/ui/auditar-ui.test.ts` siembra en una copia temporal de `src/app` el cálculo de "próximo" en `LineaDeTiempo.tsx`, un estado asignado a mano, un color literal en línea, las marcas de "hecho" y el `alias` hacia la API, y contrastes insuficientes; el auditor debe reportar cada una con su regla y severidad, y pasar en limpio sobre el código real. `estado-visual.test.ts` y `hechos.test.ts` cubren la traducción de estados y el almacenamiento local. Las pruebas se validaron con mutación.

**Implementación**: [`/skills/frontend-design-system/SKILL.md`](../skills/frontend-design-system/SKILL.md).

---

## 4. Registro de revisión humana

Archivo: `/skills/revision-humana.md` ([IA-05](06-control-ia/IA-05-registro-revision-humana.md)). Formato:

| # | Fecha | Tarea / requerimiento | Error o invento de la IA | Categoría | Evidencia (archivo:línea, commit) | Corrección del equipo | Prevención (skill / regla) | Revisor |
|---|---|---|---|---|---|---|---|---|

Categorías: `PERDIDA_CONTEXTO`, `RUPTURA_CAPAS`, `ERROR_INTEGRACION`, `PRUEBA_ENGANOSA`, `ALUCINACION_NORMATIVA`, `FUGA_PII`, `ALCANCE`.
