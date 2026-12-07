---
name: layer-boundary-guard
description: Audita la arquitectura hexagonal y las fronteras entre módulos de Siembra Futuro (domain/application/infrastructure, index.ts, guardia determinista de RF-06 y PII) y entrega un reporte PASS/FAIL sin corregir automáticamente.
---

# Skill: Guardián de Fronteras de Capas (`layer-boundary-guard`)

## Propósito
Impedir que el código generado por IA rompa la arquitectura definida en `requerimientos/arquitectura.md`: capas hexagonales por Bounded Context, fronteras entre módulos, la guardia determinista de `RF-06` y la privacidad de menores (Ley 1581 de 2012).

Esta skill es de **arquitectura**: audita y reporta, no reescribe código sin confirmación humana.

## Entradas requeridas
1. `requerimientos/arquitectura.md` (vista de módulos, capas y reglas de dependencia).
2. `.dependency-cruiser.cjs` (reglas ejecutables `dominio-puro`, `aplicacion-sin-infraestructura`, `modulos-solo-por-index`, etc.).
3. `src/**` (código bajo auditoría).
4. `package.json` (dependencias reales: `next`, `drizzle-orm`, `pg`, `@google/genai`, `pino`, `opossum`, `zod`).
5. `docs/specs/rtm.csv` para ubicar el requerimiento (`RF-XX` / `NFR-XX`) afectado por el cambio.

## Procedimiento paso a paso
1. **Delimitar el cambio**: identificar módulos, capas y archivos tocados (`git diff --name-only` o la tarea asignada).
2. **Ejecutar la verificación automática**:
   ```bash
   npm run lint:arch
   npx depcruise src --config .dependency-cruiser.cjs --output-type err
   npm run typecheck
   ```
   Adjuntar la salida completa. Un `lint:arch` en verde **no** sustituye el checklist manual: puede haber reglas no cubiertas por la configuración.
3. **Aplicar el checklist obligatorio** (ver abajo) sobre cada archivo modificado.
4. **Clasificar hallazgos** y proponer la corrección mínima. No editar archivos sin confirmación explícita.
5. **Entregar el reporte** con el formato definido.

## Checklist de auditoría obligatoria
1. **`domain/` puro**
   - No importa `next`, `drizzle-orm`, `pg`, `@google/genai`, `pino`, `opossum`, `fetch`, `process.env` ni archivos de `infrastructure/`.
   - Solo depende de su propio `domain/` y de `src/shared/kernel/`.
   - `shared/kernel/` es TypeScript puro: no importa paquetes npm ni módulos `node:*`.
2. **`application/` sin infraestructura**
   - No importa `infrastructure/` (propio ni de `src/shared/`), ni `src/app/`.
   - No usa frameworks/BD/IA concretos (`drizzle-orm`, `pg`, `next`, `@google/genai`, `pino`, `opossum`); los recibe por puertos. Solo `zod` está permitido para contratos.
3. **Fronteras entre módulos**
   - Un módulo solo importa a otro mediante su `index.ts`.
   - `src/app/**` (UI y Route Handlers) solo usa módulos por su `index.ts`.
   - `src/contratos/` solo depende de `zod` (regla `contratos-puros`).
   - No hay ciclos de dependencia.
4. **`src/app/**` sin reglas de negocio**
   - Sin cálculos de edad, estados (`VENCIDO|ACTUAL|FUTURO`, `ELEGIBLE|NO_ELEGIBLE|REQUIERE_VERIFICACION`), elegibilidad, normalización DANE ni reglas normativas.
   - Los Route Handlers solo validan entrada, invocan casos de uso y traducen errores a HTTP.
5. **IA confinada**
   - `@google/genai` solo aparece en `src/modules/asistente-normativo/infrastructure/` (ADR-005).
   - Ningún otro módulo, capa o archivo importa el SDK ni llama directamente a Gemini.
6. **Guardia determinista de `RF-06`**
   - Ningún código fuera de los motores deterministas (`normativa-tramites`, `oferta-educativa`) asigna el `estado` de `TramiteNormativo` o `EvaluacionGratuidad`.
   - `asistente-normativo` recibe el resultado determinista congelado (`Readonly` / `Object.freeze`) y solo agrega `explicacion`; nunca lo recalcula ni lo sobrescribe.
   - La `citaLiteral` se verifica contra el fragmento normativo recuperado; si no coincide, se descarta y se degrada a modo extractivo (`degradado: true`).
   - Los estados expuestos coinciden con los definidos en `docs/specs/ddd.md` y `docs/specs/sdd.md`.
7. **Privacidad (Ley 1581 de 2012)**
   - Sin tablas, columnas, logs ni payloads con `NUIP`, `TI`, `CC`, nombres completos reales o datos sensibles de salud.
   - `fechaNacimiento` no se registra sin redactar; `alias` nunca se envía al servidor ni a Gemini.
   - Hacia Gemini solo viajan código de trámite/evaluación, estado determinista y fragmentos normativos públicos.
8. **Contratos HTTP**
   - Toda ruta de API maneja errores con `application/problem+json` (RFC 9457), incluye `requestId` y un `codigo` de dominio conocido.
   - El Route Handler no expone campos de perfil no requeridos (`alias`, datos de identidad).
9. **Configuración de arquitectura**
   - Si se agregó una regla nueva a `.dependency-cruiser.cjs`, debe estar validada sembrando violaciones reales (no basta con que el proyecto actual pase).

## Formato del reporte de auditoría
1. **Resumen**: alcance auditado, comandos ejecutados, estado global `PASS` / `FAIL`.
2. **Hallazgos**: tabla con columnas `regla | archivo:línea | evidencia | corrección sugerida`.
   - Severidad: `CRITICO` (rompe capas, guardia determinista o PII), `MEDIO` (frontera entre módulos, contrato HTTP), `BAJO` (estilo arquitectónico).
3. **Resultado de `npm run lint:arch`**: salida literal o resumen con código de salida.
4. **Violaciones no cubiertas por dependency-cruiser**: explicar por qué el chequeo fue manual.
5. **Siguiente paso**: indicar si se requiere confirmación humana antes de corregir.

## Prueba de validación de la skill
Sembrar en una rama de prueba **tres violaciones** y confirmar que la skill detecta las tres:
1. Import de `drizzle-orm` en un archivo de `src/modules/<modulo>/domain/`.
2. Cálculo/asignación de `estado` de `TramiteNormativo` dentro de un Route Handler en `src/app/api/v1/**`.
3. Import cruzado entre módulos sin pasar por `index.ts` (por ejemplo, `modules/a` importa `modules/b/domain/...`).

Registrar el resultado (skill, violaciones sembradas, detección, revisor) en `skills/revision-humana.md`.

## Reglas anti-alucinación
- No inventar capas, puertos ni módulos que no existan en `requerimientos/arquitectura.md`.
- No afirmar que una regla está cubierta si solo se ejecutó `lint:arch`; indicar siempre qué se verificó manualmente.
- Si falta evidencia (por ejemplo, no se puede ejecutar el comando), reportar `NO_VERIFICADO` en lugar de asumir `PASS`.
- No corregir automáticamente ni reestructurar archivos sin confirmación humana.
