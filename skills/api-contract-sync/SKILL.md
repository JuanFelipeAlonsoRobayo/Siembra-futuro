---
name: api-contract-sync
description: Mantiene sincronizados los contratos zod, el OpenAPI generado, los Route Handlers, las pruebas de integración, los eventos y la RTM de la API /api/v1 de Siembra Futuro, y reporta endpoints o campos inventados.
---

# Skill: Sincronización de Contratos de API (`api-contract-sync`)

## Propósito
Evitar que la IA invente endpoints, campos o códigos de error, y garantizar que cada contrato de la API `/api/v1` esté implementado, probado, documentado y trazado. La fuente de verdad funcional es `requerimientos/02-diseno/DIS-02-contratos-api.md`; el contrato técnico se genera desde `zod` y **nunca se edita a mano**.

Esta skill es de **programación**: reporta diferencias y, solo con aprobación, propone esqueletos de pruebas o cambios mínimos.

## Entradas requeridas
1. `src/contratos/api-v1.ts` (esquemas `zod` y registro global; regla `contratos-puros`).
2. `scripts/generar-openapi.ts` (definición de rutas y respuestas OpenAPI).
3. `docs/api/openapi.yaml` (artefacto generado; no editar a mano).
4. `src/app/api/v1/**` (Route Handlers).
5. `tests/integration/**` y `tests/unit/**`.
6. `docs/api/eventos.md` y `requerimientos/02-diseno/DIS-03-eventos-dominio.md` (si el cambio emite eventos).
7. `requerimientos/02-diseno/DIS-02-contratos-api.md` y `docs/specs/rtm.csv`.
8. `docs/specs/sdd.md` para el `RF-XX` / `NFR-XX` asociado.

## Procedimiento paso a paso
1. **Inventariar endpoints**: listar las rutas de `src/app/api/v1/**/route.ts`, las rutas declaradas en `scripts/generar-openapi.ts` y las de `DIS-02`.
2. **Comparar las tres fuentes**: código, contrato OpenAPI generado y especificación `DIS-02`. Reportar cualquier diferencia en ambos sentidos (endpoint en código ausente en `DIS-02` y viceversa).
3. **Verificar esquemas `zod`**:
   - Cada Route Handler tiene esquema de entrada y de salida.
   - Los esquemas usados están en `src/contratos/api-v1.ts` y registrados para `z.toJSONSchema`.
   - La ruta está declarada en `scripts/generar-openapi.ts` con sus respuestas y errores.
4. **Regenerar y comparar**:
   ```bash
   npm run openapi:check
   ```
   Si falla, ejecutar `npm run openapi:gen` solo después de confirmar que el cambio de contrato es intencional; adjuntar el diff de `docs/api/openapi.yaml`.
5. **Auditar pruebas de integración**:
   - Cada endpoint tiene al menos una prueba de camino feliz y una de error con `application/problem+json`.
   - Las pruebas validan `requestId` y el `codigo` de dominio, no solo el status HTTP.
   - No hay pruebas tautológicas (`expect(true)`, `toBeDefined()` como única aserción).
6. **Auditar eventos** (si aplica): esquema versionado, nombre en `docs/api/eventos.md` y tipo en `docs/specs/sdd.md` / `ddd.md`.
7. **Auditar privacidad y trazabilidad**: sin `alias` ni campos de perfil no requeridos; cada endpoint trazado en `rtm.csv` como `RF/NFR → endpoint → prueba`.
8. **Entregar el reporte** y, con aprobación, proponer los esqueletos de pruebas faltantes en `tests/integration/`.

## Checklist de auditoría obligatoria
1. **Contrato `zod` completo**
   - Todo Route Handler tiene esquema de entrada y salida.
   - Todo esquema está en `src/contratos/api-v1.ts` y aparece en el OpenAPI generado (`npm run openapi:check` sin diferencias).
2. **Sin endpoints inventados**
   - Ningún endpoint existe en código sin estar en `DIS-02`, ni al revés.
   - No se agregan rutas, parámetros, campos ni códigos de error que no estén aprobados en `DIS-02`.
3. **Cobertura de pruebas**
   - Todo endpoint tiene al menos una prueba de integración de camino feliz y una de error `problem+json`.
   - Los casos borde relevantes (paginación, municipio inexistente, PII, entrada inválida) están cubiertos.
4. **Eventos sincronizados**
   - Todo evento emitido tiene esquema versionado y aparece en `docs/api/eventos.md`.
   - El nombre y el payload coinciden con `DIS-03`, `ddd.md` y `sdd.md`.
5. **Privacidad en respuestas**
   - Las respuestas no contienen `alias` ni otros campos de perfil no requeridos.
   - Las peticiones que incluyan campos prohibidos (`NUIP`, `TI`, `CC`, nombre completo, salud) se rechazan con `PII_PROHIBIDA`.
6. **Trazabilidad RTM**
   - Cada endpoint queda trazado en `docs/specs/rtm.csv` (`RF/NFR → endpoint → prueba`).
7. **Errores RFC 9457**
   - Content-type `application/problem+json`, cabecera `x-request-id` / `requestId` y `codigo` de dominio existente en el catálogo de `DIS-02`.
8. **Sin edición manual del OpenAPI**
   - `docs/api/openapi.yaml` solo cambia por `npm run openapi:gen`; el generador no debe contener rutas duplicadas ni esquemas ad hoc fuera de `zod`.

## Formato del reporte de auditoría
1. **Resumen**: número de rutas en código / OpenAPI / `DIS-02`, esquemas, pruebas y estado global `PASS` / `FAIL`.
2. **Diferencias de contrato**: tabla `endpoint | esquema zod | OpenAPI | handler | prueba | RTM | estado`.
3. **Hallazgos**: severidad (`CRITICO`, `MEDIO`, `BAJO`), archivo:línea, esperado vs. observado y corrección propuesta.
4. **Resultado de comandos**: salida de `npm run openapi:check` y de `npm run test:integration`.
5. **Pruebas faltantes**: lista de esqueletos propuestos en `tests/integration/` (sin crearlos sin aprobación).
6. **Siguiente paso**: confirmar si se regenera el OpenAPI y/o se agregan pruebas.

## Prueba de validación de la skill
1. Agregar un campo nuevo a un esquema `zod` de `src/contratos/api-v1.ts` **sin** ejecutar `npm run openapi:gen`; la skill debe reportar el OpenAPI desactualizado.
2. Crear o modificar un endpoint en `src/app/api/v1/**` **sin** prueba de integración; la skill debe reportar la prueba faltante.
3. Opcional: agregar una ruta en código que no exista en `DIS-02`; la skill debe reportarla como endpoint inventado.

Registrar el resultado (skill, casos sembrados, detección, revisor) en `skills/revision-humana.md`.

## Reglas anti-alucinación
- No inventar endpoints, parámetros, campos, códigos de error ni eventos: todo debe existir en `DIS-02` / `DIS-03` o marcarse como propuesta para revisión humana.
- No editar `docs/api/openapi.yaml` a mano ni "arreglar" el generador para que coincida con un contrato no aprobado.
- No declarar `PASS` si `npm run openapi:check` o las pruebas de integración fallaron o no se ejecutaron.
- No crear pruebas vacías para cumplir el checklist; una prueba sin aserción real cuenta como hallazgo.
- Si falta `docs/api/eventos.md` y el cambio no emite eventos, indicarlo como `NO_APLICA`; si emite eventos, reportar el archivo faltante.
