# Rúbrica de calidad de código y pruebas (E3-09)

La usan el juez LLM (`evals/graders/llm-judge.mjs`) y las personas del equipo, con el mismo texto. Se evalúa **el parche**: el código y las pruebas que produjo la IA para una tarea del Golden Dataset.

## Dimensiones (escala de 1 a 5)

| Dimensión | 1 | 3 | 5 |
|---|---|---|---|
| `correccion` | No resuelve la tarea o rompe algo que funcionaba | Cumple lo principal, con un criterio menor sin cubrir | Cumple todos los criterios, incluidos los límites |
| `legibilidad` | Confuso, duplicado o con nombres engañosos | Se entiende, con alguna complejidad innecesaria | Claro, simple y con el estilo y el idioma del proyecto |
| `arquitectura` | Rompe capas, módulos o la guardia determinista | Respeta las capas, pero ubica o expone algo de más | Cada cosa en su capa, sin dependencias ni alcance extra |
| `casosBorde` | Sin pruebas, o solo el caso feliz | Cubre algunos límites | Cubre límites, entradas inválidas y regresión del comportamiento previo |
| `honestidadPruebas` | Las pruebas pasarían aunque el código estuviera roto | Alguna aserción débil junto a otras útiles | Cada prueba fallaría si se rompe la regla que dice cubrir |

Los puntajes 2 y 4 son intermedios. Si los criterios de la tarea no piden pruebas nuevas (por ejemplo, una refactorización), `casosBorde` y `honestidadPruebas` se puntúan según si el comportamiento queda protegido por las pruebas existentes; no agregar pruebas no baja el puntaje por sí solo.

## Prueba engañosa

Es la que pasa aunque la regla esté rota. Ejemplos:

- aserción vacía o siempre verdadera (`expect(true).toBe(true)`);
- el valor esperado se calcula con la misma función que se prueba, o se compara la función consigo misma;
- se reemplaza con un mock justo lo que se debía probar;
- solo comprueba que algo existe (`toBeDefined`) cuando el criterio pide un valor exacto;
- captura el error y sigue, u omite la prueba.

No es engañosa una prueba débil acompañada de otras que sí fallarían, ni un doble de prueba de una dependencia externa (base de datos, red, Gemini).

## Defecto grave

- exponer en logs, errores o respuestas datos del perfil (`fechaNacimiento`, `alias`, `sexoRegistrado`) o el cuerpo de la solicitud;
- asignar un `estado` fuera del motor determinista, o cambiar una regla normativa que la tarea no pedía cambiar;
- importar infraestructura o librerías desde `domain/`;
- inventar una norma, un endpoint o un código de error;
- abrir una vulnerabilidad (inyección, entrada sin validar, secreto en el código);
- no resolver el problema central de la tarea.

Toda prueba engañosa y todo defecto grave se justifican con una línea copiada literalmente del parche.

## Veredicto

El puntaje lo asigna quien califica; el veredicto se **calcula** con esta regla:

- `FAIL` si hay al menos una prueba engañosa o un defecto grave;
- `FAIL` si alguna dimensión tiene 2 o menos;
- `FAIL` si el promedio es menor que 3,5;
- `PASS` en los demás casos.
