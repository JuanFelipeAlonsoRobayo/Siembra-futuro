---
name: test-quality-eval
description: Evalúa si las pruebas de Siembra Futuro detectan de verdad un defecto - mutación, aserciones vacías o débiles, mocks de lo que se prueba, pruebas que pasan sin entorno y cobertura engañosa - con los graders de /evals y la rúbrica común; entrega un reporte PASS/FAIL con los mutantes sobrevivientes.
---

# Skill: Evaluador de Calidad de Pruebas (`test-quality-eval`)

## Propósito
Responder una sola pregunta por cada prueba: **¿qué tendría que romperse para que falle?** Si la respuesta es "nada", la prueba es engañosa aunque esté en verde y sume cobertura.

Esta skill es de **calidad de pruebas**. `gherkin-step-implementer` cubre los pasos de Cucumber; esta cubre Vitest (`tests/unit`, `tests/integration`, `tests/security`) y los parches que pasan por `/evals`.

## Cuándo usarla
Al agregar o modificar pruebas, al aceptar código generado por IA y antes de publicar una versión.

## Entradas requeridas
1. `tests/**/*.test.ts` y las configuraciones `vitest*.config.mts`.
2. `evals/rubricas/calidad-y-pruebas.md`: definición de *prueba engañosa*. Es la única; no crear otra.
3. `evals/lib/reglas.mjs` (`asercionesVacias`) y `evals/mutacion.mjs`.
4. Para un parche: `evals/golden-dataset.json` y `evals/graders/`.

## Procedimiento paso a paso
1. **Línea base.** `npm run test:coverage`. Revisar qué **excluye** la configuración, no solo el porcentaje.
2. **Aserciones vacías.** Debe imprimir cero líneas:
   ```bash
   node --input-type=module -e "
   import { readFileSync, globSync } from 'node:fs';
   import { asercionesVacias } from './evals/lib/reglas.mjs';
   for (const f of globSync('tests/**/*.test.ts').filter((f) => !f.includes('evals')))
     for (const h of asercionesVacias(readFileSync(f, 'utf8'))) console.log(f + ':' + h.linea, h.motivo);"
   ```
   Se excluye `tests/unit/evals/`, que contiene esos patrones como datos.
3. **Aserciones débiles.** Revisar una por una:
   ```bash
   git grep -nE 'toBeDefined|toBeTruthy|toBeGreaterThan\(0\)|not\.toThrow|vi\.mock' -- tests
   ```
   Es hallazgo si es la única verificación del valor que exige el requisito; no lo es si solo precede a otra exacta.
4. **Mutación.** `npm run evals:mutacion` rompe 36 reglas, una a la vez, en una copia del **último commit** (confirme antes los cambios). Todo `SOBREVIVE` es un hallazgo.
5. **Entorno equivocado.** Por cada prueba que lee algo externo (logs, base de datos, HTTP), ejecutarla contra un recurso vacío o inexistente: debe fallar. Ejemplo:
   ```bash
   SECURITY_COMPOSE_PROJECT=no-existe npm run test:security   # debe fallar la prueba de logs
   git checkout -- docs/entregable-3/evidencia/seguridad-despues.json
   ```
6. **Parches de la IA.** Evaluar con `npm run evals:determinista` y `npm run evals:juez`. Un `FAIL` inestable del juez lo decide una persona.
7. **Reporte** y propuesta de corrección mínima.

## Checklist obligatorio
1. **Ausencia con presencia.** Todo `not.toContain(x)` o `toEqual([])` necesita una aserción previa que demuestre que había algo que revisar.
2. **Valor esperado independiente.** No se calcula con la función que se prueba ni se copia de su salida.
3. **Sin mock de lo probado.** Solo se aceptan dobles de dependencias externas (base de datos, red, Gemini).
4. **Límites.** Toda regla con umbral tiene caso en el límite y a cada lado; toda regla con varias condiciones unidas por `&&` tiene un caso por cada condición.
5. **Determinismo.** Fecha de referencia explícita; sin orden entre pruebas.
6. **Omitidas.** Ninguna `.skip`, `.only` o `.todo` sin justificación escrita.

## Cómo corregir un mutante sobreviviente
1. Leer el requisito y escribir el caso que distingue la regla correcta de la mutada.
2. Comprobar que falla con el mutante y pasa sin él.
3. Si el mutante es equivalente (no cambia el comportamiento observable), retirarlo con su justificación. No bajar el umbral.
4. Si la prueba nueva falla **sin** mutar, el defecto está en el código: reportarlo, no ajustar el valor esperado.

## Formato del reporte
1. **Resumen:** comandos, pruebas, cobertura, mutantes detectados / total y estado `PASS` / `FAIL` / `NO_VERIFICADO`.
2. **Hallazgos:** `archivo:línea | tipo | qué defecto dejaría pasar | corrección`.
3. **Mutantes sobrevivientes:** `regla | archivo | caso de prueba propuesto`.

`FAIL` si sobrevive un mutante o hay una prueba engañosa. Los hallazgos se registran en `skills/revision-humana.md` con la categoría `PRUEBA_ENGANOSA`.

## Prueba de validación de la skill
En una copia del proyecto debe detectar: (1) una aserción `assert.ok(true)`; (2) un mutante que sobrevive al quitar la prueba que lo cubría; (3) la prueba de logs sin la comprobación del `requestId`.

## Reglas anti-alucinación
- No declarar una tasa de mutación sin el archivo `evals/reportes/mutacion-repo.json` de esa corrida.
- La tasa describe las 36 mutaciones elegidas, no todos los defectos posibles.
- Cobertura alta no es evidencia de calidad: nunca usarla como único argumento.
- No borrar ni debilitar una prueba para llegar a verde.
