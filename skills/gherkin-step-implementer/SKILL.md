---
name: gherkin-step-implementer
description: Implementa y audita las step definitions de Cucumber-js para los escenarios de docs/specs/features/*.feature de Siembra Futuro sin modificar los .feature, sin mocks del motor determinista y sin pruebas engañosas; reporta escenarios passed/failed/undefined y valida con mutación.
---

# Skill: Implementador de pasos Gherkin (`gherkin-step-implementer`)

## Propósito
Convertir los escenarios BDD del Entregable 1 (`docs/specs/features/*.feature`) en pruebas ejecutables con Cucumber-js que **realmente** verifiquen las reglas del motor determinista, sin tocar los escenarios y sin pruebas que pasen aunque la regla esté rota.

Esta skill es de **programación / pruebas** (IA-03, CAL-02). Los `.feature` son la especificación: la skill se adapta a ellos, nunca al revés.

## Entradas requeridas
1. `docs/specs/features/*.feature` (solo lectura).
2. `cucumber.mjs` (rutas, `import`, etiquetas excluidas, `strict: true`).
3. `tests/bdd/soporte/mundo.ts` (World compartido, `FECHA_REFERENCIA` fija, helpers que llaman a los Route Handlers).
4. `tests/bdd/pasos/*.steps.ts` (pasos existentes).
5. API pública de los módulos (`src/modules/<modulo>/index.ts`) y contratos `src/contratos/api-v1.ts`.
6. `docs/specs/rtm.csv` para ubicar el `RF-XX` / `NFR-XX` de cada escenario.

## Procedimiento paso a paso
1. **Inventario**: ejecutar `npm run test:bdd -- --dry-run` (o leer la salida de `npm run test:bdd`) y listar por escenario: `passed`, `failed`, `undefined`, `pending`, `skipped` (etiquetas excluidas en `cucumber.mjs`).
2. **Mapear cada paso** a su step definition (archivo:línea). Reportar pasos sin definición y definiciones que no usa ningún escenario.
3. **Auditar los pasos existentes** con el checklist de abajo, aunque estén en verde.
4. **Proponer o escribir** solo las definiciones que faltan o que fallaron el checklist, reutilizando los helpers de `Mundo` (`solicitarLineaDeTiempo`, `evaluarGratuidad`, `consultarColegios`, `consultarProgramas`, `codigosDeError`, `tramitePorNombre`). No crear helpers paralelos.
5. **Ejecutar** `npm run test:bdd` (requiere `docker compose up -d db`) y adjuntar el resumen literal.
6. **Prueba de mutación** sobre cada regla tocada (ver abajo) antes de dar un escenario por cubierto.
7. **Entregar el reporte** con el formato definido.

## Checklist obligatorio
1. **`.feature` intactos**
   - `git diff --name-only -- docs/specs/features` debe estar vacío.
   - Si un escenario parece incorrecto o ambiguo, **detenerse** y proponer pasar por `ddd-to-bdd-impact` y `spec-rtm-auditor`. Nunca reescribir el texto del paso para que encaje con el código.
2. **Entrada por la frontera pública**
   - Los pasos llaman a los Route Handlers (`src/app/api/v1/**/route.ts`) o a los casos de uso exportados por `index.ts`. Prohibido importar `domain/`, `application/` o `infrastructure/` internos de un módulo.
   - Prohibido mockear o reemplazar el motor determinista (`normativa-tramites`, `oferta-educativa`). Solo se permiten dobles en puertos externos ya previstos (por ejemplo `GeneradorFake` del asistente o un `CatalogoEducativo` de prueba).
3. **Aserciones con contenido**
   - Prohibido `assert.ok(true)`, `expect(true)`, aserciones que solo comprueban existencia (`toBeDefined`, `!= null`) como única verificación, y `try/catch` que trague el fallo.
   - Cada `Then` compara contra el valor que dicta el escenario o contra un cálculo **independiente** del motor (como `edadEnAnios` de `mundo.ts`), nunca contra la salida del mismo motor.
   - Los estados (`VENCIDO|ACTUAL|FUTURO`, `ELEGIBLE|NO_ELEGIBLE|REQUIERE_VERIFICACION`) se comparan con el literal del escenario.
4. **Determinismo**
   - `fechaReferencia` siempre explícita (`FECHA_REFERENCIA` o la del escenario). Prohibido `new Date()` / `Date.now()` sin argumento en pasos o soporte.
   - Sin dependencia del orden de ejecución entre escenarios; el estado vive en el `World`.
5. **Privacidad (Ley 1581 de 2012)**
   - Los datos de prueba no usan documentos reales ni nombres completos; el `alias` se queda en el `World` y se comprueba que no viaja (`mundo.enviados`).
6. **Etiquetas excluidas**
   - Toda etiqueta excluida en `cucumber.mjs` (hoy `@NFR-01..04`) debe tener justificación escrita y un requerimiento que la cubra por otro medio (CAL-07, CAL-08). Si no existe ese medio, reportarlo como brecha; no ocultarlo.
7. **Trazabilidad**
   - Cada archivo de pasos nuevo o modificado queda en la columna `prueba` de `docs/specs/rtm.csv` del requerimiento correspondiente (proponer el cambio, no inventar `req_id`).

## Prueba de mutación (obligatoria por regla cubierta)
Un escenario solo cuenta como cubierto si **falla** cuando se rompe la regla. En una copia o rama de prueba, nunca en la rama de entrega:
1. Cambiar `aplicaASexo` de `SITUACION_MILITAR` a `'AMBOS'` en `catalogo-tramites.ts` → debe fallar *"Hija de 18 años de sexo FEMENINO no ve obligación de situación militar"*.
2. Reemplazar la aserción principal de un `Then` por `assert.ok(true)` → la skill debe marcarlo como `PRUEBA_ENGANOSA` en la auditoría (aunque Cucumber quede en verde).
3. Borrar una step definition → el escenario debe aparecer `undefined` y la skill debe proponer reponerla sin tocar el `.feature`.

Registrar el resultado (mutación, escenario esperado, resultado, revisor) en `skills/revision-humana.md`.

## Formato del reporte
1. **Resumen**: comando ejecutado, totales `passed/failed/undefined/skipped`, estado global `PASS` / `FAIL` / `NO_VERIFICADO`.
2. **Tabla por escenario**: `feature | escenario | req_id | step definition (archivo:línea) | estado | observación`.
3. **Hallazgos del checklist**: `regla | archivo:línea | evidencia | corrección sugerida`, con categoría de `revision-humana.md` (`PRUEBA_ENGANOSA`, `RUPTURA_CAPAS`, `FUGA_PII`, `PERDIDA_CONTEXTO`).
4. **Mutaciones ejecutadas**: mutación, escenario que debía fallar, resultado observado.
5. **Siguiente paso**: cambios propuestos que requieren confirmación humana.

## Reglas anti-alucinación
- No inventar escenarios, pasos, endpoints ni campos que no estén en los `.feature`, en `src/contratos/api-v1.ts` o en los `index.ts`.
- No declarar un escenario `passed` sin la salida real de `npm run test:bdd`; si no se pudo ejecutar (por ejemplo, sin base de datos), reportar `NO_VERIFICADO`.
- No ajustar valores esperados para que la prueba pase: si el motor y el escenario discrepan, es un hallazgo para `ddd-to-bdd-impact`, no un arreglo de la prueba.
- No editar `.feature` ni reglas normativas; no corregir código de producción sin confirmación humana.
