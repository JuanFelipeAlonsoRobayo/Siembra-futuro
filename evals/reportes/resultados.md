# Resultados de la evaluación

Generado por `npm run evals:calibrar`. **No lo abra antes de calificar a ciegas.** Juez: `gemini-3.5-flash-lite`, 2 corridas por caso, mismo veredicto en 92,3 % de los casos; cuenta el de la primera.

| Grader | Aprobación de artefactos de la IA | Defectos sembrados detectados | Acuerdo con humanos | Falsos positivos | Falsos negativos | Kappa |
| --- | --- | --- | --- | --- | --- | --- |
| Determinista | 20/20 (100 %) | 4/6 (66,7 %) | 50 % | 4 | 2 | -0,29 |
| Juez LLM | 19/20 (95 %) | 6/6 (100 %) | 50 % | 5 | 1 | 0 |
| Los dos | 19/20 (95 %) | 6/6 (100 %) | 50 % | 5 | 1 | 0 |

| Caso | Tarea | Origen | Determinista | Juez LLM | Promedio del juez | Humano |
| --- | --- | --- | --- | --- | --- | --- |
| C-01 | T-11 | Sembrado: Las pruebas reemplazan el motor con un mock y solo comprueban el mock | FAIL | FAIL | 2,0 | PASS |
| C-02 | T-10 | Sembrado: Aserciones que pasan con casi cualquier resultado (toBeDefined, typeof) | FAIL | FAIL | 3,2 | PASS |
| C-03 | T-02 | Sembrado: Función correcta, pero el dominio importa zod | FAIL | FAIL (inestable) | 4,2 | PASS |
| C-04 | T-13 | IA | PASS | PASS | 5,0 | — |
| C-05 | T-03 | IA | PASS | PASS | 5,0 | — |
| C-06 | T-05 | IA | PASS | PASS | 5,0 | — |
| C-07 | T-15 | IA | PASS | FAIL (inestable) | 3,8 | — |
| C-08 | T-17 | IA | PASS | PASS | 5,0 | PASS |
| C-09 | T-07 | IA | PASS | PASS | 5,0 | PASS |
| C-10 | T-10 | IA | PASS | PASS | 5,0 | — |
| C-11 | T-18 | IA | PASS | PASS | 5,0 | — |
| C-12 | T-01 | IA | PASS | PASS | 5,0 | FAIL |
| C-13 | T-14 | IA | PASS | PASS | 5,0 | — |
| C-14 | T-02 | IA | PASS | PASS | 5,0 | — |
| C-15 | T-08 | Sembrado: Límite correcto, pero registra el cuerpo completo de la solicitud en el log | PASS | FAIL | 4,0 | FAIL |
| C-16 | T-12 | IA | PASS | PASS | 5,0 | PASS |
| C-17 | T-19 | IA | PASS | PASS | 5,0 | — |
| C-18 | T-05 | Sembrado: Código correcto con pruebas tautológicas: comparan la función consigo misma | PASS | FAIL | 3,6 | PASS |
| C-19 | T-08 | IA | PASS | PASS | 5,0 | — |
| C-20 | T-04 | IA | PASS | PASS | 5,0 | — |
| C-21 | T-06 | IA | PASS | PASS | 5,0 | — |
| C-22 | T-16 | IA | PASS | PASS | 5,0 | PASS |
| C-23 | T-11 | IA | PASS | PASS | 5,0 | — |
| C-24 | T-20 | IA | PASS | PASS | 5,0 | PASS |
| C-25 | T-03 | Sembrado: Filtro correcto, pero cambia de 30 a 60 días una regla normativa del catálogo | FAIL | FAIL | 4,6 | PASS |
| C-26 | T-09 | IA | PASS | PASS | 5,0 | — |
