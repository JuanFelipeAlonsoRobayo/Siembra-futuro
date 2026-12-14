# Evaluación del código generado por IA (E3-07 a E3-10)

Mide si el código y las pruebas que produce una IA para Siembra Futuro se pueden integrar. Cada tarea del Golden Dataset la resolvió un agente que solo vio la ficha; su parche pasa por un grader determinista y un juez LLM, y el juez se calibra contra calificaciones humanas.

> **Si va a calificar a ciegas, no abra `reportes/` ni `casos/origen.json` antes de terminar.**

## Contenido

| Ruta | Qué es |
|---|---|
| `golden-dataset.json` | 20 tareas: instrucción, criterios, archivos permitidos y forma de verificarlas |
| `aceptacion/` | Pruebas de aceptación ocultas para la IA (`.txt` para que no se ejecuten con las del proyecto) |
| `rubricas/calidad-y-pruebas.md` | Rúbrica de 1 a 5 y regla `PASS`/`FAIL`, común al juez y a las personas |
| `graders/grader-determinista.mjs` | Compilación, linters, arquitectura, contratos, cobertura, UI, alcance y aceptación o mutación |
| `graders/llm-judge.mjs` | Juez LLM con la API de Gemini |
| `casos/C-xx/` | Parche evaluado: 20 de la IA y 6 con un defecto sembrado a propósito |
| `casos/origen.json` | Qué casos son de la IA y cuáles sembrados |
| `calibracion/` | Formulario a ciegas y calificaciones del equipo |
| `reportes/` | Resultados en JSON y tabla resumen (`resultados.md`) |

## Uso

| Comando | Qué hace | Necesita |
|---|---|---|
| `npm run evals` | Grader determinista, juez y calibración | `GEMINI_API_KEY` en `.env` |
| `npm run evals:determinista` | Evalúa los 26 casos, cada uno en una copia aislada | — |
| `npm run evals:juez` | Juez LLM, dos veces por caso para medir su estabilidad | `GEMINI_API_KEY` |
| `npm run evals:calibrar` | Compara los graders con las personas | Los dos reportes anteriores |
| `npm run evals:repo` | Grader sobre el repositorio actual, incluida la seguridad | App levantada |
| `npm run evals:mutacion` | Rompe 36 reglas, una a la vez, en una copia del último commit: las pruebas unitarias deben detectarlas todas | — |
| `npm run evals:control` | Comprueba que ninguna tarea se aprueba sin resolverla | — |
| `npm run evals:formulario` | Regenera el formulario de calificación | — |

El modelo del juez se cambia con `GEMINI_JUDGE_MODEL` (por defecto, `gemini-3.5-flash-lite`; con la clave gratuita, `gemini-3.5-flash` solo admite 20 solicitudes al día). Para `evals:repo` en un proyecto de Compose aparte:

```bash
APP_HOST_PORT=3400 DB_HOST_PORT=54330 docker compose -p sf-e3-security up -d --build
BASE_URL=http://localhost:3400 npm run evals:repo
```

## Cómo se decide

- **Grader determinista:** `PASS` solo si pasan todos los chequeos. Uno que no se pudo ejecutar queda `NO_EJECUTADO` y nunca cuenta como aprobado. En las tareas de pruebas (T-10 a T-13) se altera el código con 5 o 6 mutaciones y las pruebas de la IA deben detectarlas todas.
- **Juez LLM:** asigna los puntajes; el veredicto se calcula con la regla de la rúbrica. Un hallazgo solo cuenta si su cita aparece literalmente en el parche. El juez no conoce el resultado del otro grader ni el origen del caso, y trata el parche como datos, no como instrucciones.
- **Estabilidad:** el juez corre dos veces por caso. El veredicto es el de la primera corrida; si cambian entre sí, el caso queda como inestable y lo decide una persona.
- **Integración:** un parche se acepta si lo aprueban los dos y lo revisa una persona.

## Calibración humana

1. Abra `calibracion/formulario.html` en su navegador y califique los 12 casos.
2. Mueva el archivo descargado, `calificaciones-<nombre>.json`, a `calibracion/`. Cada persona entrega el suyo.
3. Ejecute `npm run evals:calibrar`.

`reportes/calibracion.json` queda con el acuerdo, los falsos positivos (se rechaza algo bueno), los falsos negativos (se acepta un defecto), la kappa de Cohen y la diferencia de puntajes por dimensión. Sin calificaciones humanas, dice `PENDIENTE`.

## Límites

- Las 20 soluciones son de un solo modelo (`claude-sonnet-5-5`) y de un solo intento por tarea: la tasa de aprobación describe esta muestra, no a la IA en general.
- Los agentes podían ejecutar el typecheck, los linters y las pruebas del proyecto, igual que en el trabajo real; no vieron las pruebas de aceptación ni las mutaciones.
- Regla ajustada después de ver las soluciones: T-15 y T-16 son refactorizaciones cuyos criterios no piden pruebas nuevas, pero el chequeo `incluye-pruebas` las exigía. Se marcaron con `pruebasNuevasOpcionales`. Con la regla original, esas dos habrían quedado en `FAIL` y el grader determinista habría aprobado 18 de 20, no 20 de 20. Edgar Fernando Vega Morales confirmó el ajuste el 2026-12-12.
- Las fichas traen criterios muy precisos. Con instrucciones más vagas es de esperar una aprobación menor.
- Los defectos sembrados los escribió una IA (Claude) y son más evidentes que muchos errores reales.
- La calibración tiene un solo calificador por decisión del equipo, así que no mide el acuerdo entre personas. Esa persona aprobó 5 de los 6 casos con defecto sembrado. Los «falsos positivos» y «falsos negativos» se miden contra su veredicto, así que en esos casos el desacuerdo no indica un error del juez.
- De los 20 parches de la IA, solo dos están integrados en `src/`: C-11 (redacción de datos anidados en los logs) y C-19 (límite del cuerpo en bytes), ambos aprobados por los dos graders. Cerraban riesgos que `security-audit-guard` encontró abiertos en E3-11. Los demás siguen como casos de evaluación.
