# AGENTS.md — Siembra Futuro

Proyecto: **Siembra Futuro** — plataforma determinista para padres en Colombia que integra trámites oficiales, colegios (Saber 11) y oferta de educación superior/becas por perfil de hijo.

## Reglas obligatorias del proyecto
1. **Motor determinista**: Todas las reglas de trámites y elegibilidad a gratuidad provienen de normas oficiales colombianas verificadas (Registraduría, MinSalud PAI, Decreto 64/2020, ICFES, Ley 1861/2017, Reglamento Operativo de Gratuidad v8). No inventar requisitos ni usar predicciones probabilísticas en el MVP.
2. **Privacidad de menores (Ley 1581 de 2012)**: Prohibido almacenar documentos de identidad (NUIP, TI, CC), nombres completos reales o datos sensibles de salud. Solo se usa `alias`, `fechaNacimiento`, `sexoRegistrado` y `municipioCodigoDane`.
3. **Fuente de verdad de especificaciones**:
   - Modelo de dominio (DDD): `docs/specs/ddd.md`
   - Especificación formal (SDD + NFRs): `docs/specs/sdd.md`
   - Escenarios BDD (Gherkin): `docs/specs/features/*.feature`
   - Matriz de trazabilidad (RTM): `docs/specs/rtm.csv`
   - Diagramas Mermaid: `docs/specs/diagrams/*.mmd`
   - Bitácora de prompts y validaciones: `docs/specs/prompt-logbook.md`
4. **Arquitectura obligatoria del Entregable 2** — detalle en `requerimientos/arquitectura.md` y reglas ejecutables en `.dependency-cruiser.cjs`:
   - Monolito modular hexagonal por Bounded Context: `domain/` (reglas puras) → `application/` (casos de uso + puertos) → `infrastructure/` (adaptadores).
   - `domain/` solo importa su propio `domain/` y `src/shared/kernel/`; prohibido `next`, `drizzle-orm`, `pg`, `@google/genai`, `pino`, `opossum`, `fetch` y `process.env`.
   - `application/` no importa `infrastructure/` ni `src/app/`; recibe sus dependencias por puertos. Solo `zod` está permitido para contratos.
   - Un módulo solo se usa a través de su `index.ts`. `src/app/**` (UI y Route Handlers) no contiene reglas de negocio: solo valida, invoca casos de uso y traduce errores HTTP.
   - `@google/genai` solo se importa en `src/modules/asistente-normativo/infrastructure/` (ADR-005).
   - **Guardia determinista `RF-06`**: el `estado` (`VENCIDO|ACTUAL|FUTURO`, `ELEGIBLE|NO_ELEGIBLE|REQUIERE_VERIFICACION`) lo asigna únicamente el motor determinista. La IA solo agrega `explicacion`, verifica la cita literal contra el fragmento recuperado y degrada a modo extractivo si no coincide. Nunca se envían datos del perfil (`alias`, `fechaNacimiento`, `codigoDane`) a Gemini.
   - Toda API usa contratos `zod` → OpenAPI generado (`npm run openapi:check`), errores `application/problem+json` (RFC 9457) con `requestId` y `codigo` de dominio.
   - Antes de cada commit que toque `src/`, ejecutar `npm run lint:arch` y `npm run typecheck`. Toda regla nueva de arquitectura se valida sembrando violaciones reales.
   - Privacidad (Ley 1581 de 2012): sin `NUIP`, `TI`, `CC`, nombres completos reales ni datos de salud en tablas, columnas, logs o payloads; `fechaNacimiento` se redacta en logs.
5. **Skills disponibles**:
   - **Entregable 1** (`.opencode/skills/`):
     - `ddd-to-bdd-impact`: Propaga cambios de reglas de dominio/DDD hacia `sdd.md` y `docs/specs/features/*.feature`.
     - `spec-rtm-auditor`: Audita consistencia entre DDD, SDD y BDD, detecta alucinaciones/ambigüedades y actualiza `docs/specs/rtm.csv`.
   - **Entregable 2** (fuente única en `/skills/`):
     - `layer-boundary-guard` (`/skills/layer-boundary-guard/SKILL.md`, enfoque arquitectura): audita capas, fronteras entre módulos, guardia determinista `RF-06` y PII; reporta `PASS|FAIL` sin corregir sin confirmación.
     - `api-contract-sync` (`/skills/api-contract-sync/SKILL.md`, enfoque programación): sincroniza esquemas `zod`, OpenAPI generado, Route Handlers, pruebas de integración, eventos y `rtm.csv`; detecta endpoints o campos inventados.
     - `gherkin-step-implementer` (`/skills/gherkin-step-implementer/SKILL.md`, enfoque pruebas): implementa y audita las step definitions de Cucumber sin editar `.feature`, sin mocks del motor ni pruebas engañosas; valida con mutación.
     - `normativa-source-verifier` (`/skills/normativa-source-verifier/SKILL.md`, enfoque dominio normativo): traza cada regla del motor a su cita literal en `data/normativa/` (hash del manifiesto) y marca `[PENDIENTE_VERIFICACION_OFICIAL]` sin corregir reglas.
     - `frontend-design-system` (`/skills/frontend-design-system/SKILL.md`, enfoque interfaz web/móvil): sistema visual único (tokens `--sf-…`, `Plus Jakarta Sans` + `Fraunces`) y línea de tiempo con "Usted está aquí", vencidos y hechos (✓, solo en `localStorage`); la UI nunca decide estados. Se verifica con `npm run ui:audit` y `tests/unit/ui/`.
   - **Entregable 3** (fuente única en `/skills/`):
     - `security-audit-guard` (`/skills/security-audit-guard/SKILL.md`, enfoque seguridad): contrasta `docs/entregable-3/modelado-amenazas.md` con el código y con una prueba que falle si se quita el control; búsqueda estática, `npm run test:security` en un proyecto de Compose aislado y `npm audit`.
     - `test-quality-eval` (`/skills/test-quality-eval/SKILL.md`, enfoque calidad de pruebas): busca pruebas engañosas con mutación (`npm run evals:mutacion`), aserciones vacías y ejecución contra un entorno equivocado.
   - **Sincronización**: `npm run skills:sync` copia `/skills/*/SKILL.md` a `.opencode/skills/` y `.claude/skills/`, y las skills del E1 a `.claude/skills/` (copias ignoradas en git). OpenCode descubre `.opencode/skills/` y `.claude/skills/` automáticamente; tras clonar el repositorio, ejecutar `npm run skills:sync`. `npm run skills:check` verifica que estén sincronizadas.
6. **Prohibiciones de proceso**:
   - No editar `docs/specs/features/*.feature` ni reglas normativas sin pasar por `ddd-to-bdd-impact` y `spec-rtm-auditor`.
   - No inventar endpoints, campos, códigos de error, requisitos ni fuentes normativas; si falta una fuente oficial, marcar `[PENDIENTE_VERIFICACION_OFICIAL]`.
   - Los errores e inventos reales de la IA se registran en `skills/revision-humana.md` con su categoría, evidencia y prevención.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
