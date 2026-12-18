# Guion de Juan — diapositivas 1 a 6

Total: entre 6 y 7 minutos a ritmo normal. Sigue `index.html`, en esta misma carpeta.

| Diapositiva | Tema | Tiempo | Acumulado |
|---|---|---|---|
| 1 | Portada y cifras clave | 0:40 | 0:40 |
| 2 | Problema y qué hace Siembra Futuro | 0:55 | 1:35 |
| 3 | El producto en imágenes | 0:35 | 2:10 |
| 4 | Evolución y pruebas | 2:25 | 4:35 |
| 5 | Arquitectura y frontera determinista | 1:20 | 5:55 |
| 6 | RAG verificable y MCP | 1:05 | 7:00 |

## 1. Guion

Cada bloque indica en **negrita** qué señalar en la pantalla mientras lo dices.

### Diapositiva 1 · Portada (0:40)

**Título y lema**
> "Buenas tardes. Somos el Grupo 4 y este es Siembra Futuro: lo que tu hijo necesita, en el momento justo. Es una plataforma para padres en Colombia, sin cuenta y sin guardar datos personales en el servidor."

**Las cuatro cifras, de izquierda a derecha**
> "Todo el código lo generó la IA, así que teníamos que demostrar que es confiable. Estas cifras lo resumen: 243 pruebas unitarias, 38 de 38 pruebas de seguridad, 36 de 36 mutantes detectados y cero datos personales. En un momento les explico qué significan."

### Diapositiva 2 · 5 entidades desconectadas (0:55)

**Tarjeta izquierda, "La fragmentación actual"**
> "Este es el problema. La Registraduría maneja el registro civil, la tarjeta y la cédula; MinSalud, la EPS y las vacunas; el ICFES, los resultados Saber 11; el Ministerio de Educación, los programas y la Gratuidad; y el Ejército, la situación militar. Cada uno por su lado."

**Tarjeta derecha, "Nuestra solución determinista"**
> "Nosotros lo unificamos con solo tres datos: fecha de nacimiento, sexo y municipio. Con eso calculamos ocho trámites y decimos si cada uno está vencido, actual o futuro. También mostramos colegios por puntaje, programas de educación superior y si el joven podría acceder a la Gratuidad."

**Tarjeta inferior**
> "Revisamos GOV.CO, Carpeta Ciudadana, SUIT y Falalá, y ninguna resuelve todo esto. Y en nuestra base de datos no hay ninguna tabla de personas."

### Diapositiva 3 · El producto en imágenes (0:35)

**Imagen izquierda**
> "Así se ve. Esta es la línea de tiempo de un joven de 18 años: lo hecho con su chulo, lo vencido resaltado y el marcador 'Usted está aquí'."

**Imagen derecha**
> "Y esta es la explicación de su situación militar. Tiene tres partes: el estado, que lo calculan reglas; el resumen, que lo escribe Gemini; y la cita textual de la ley. Esa separación es la idea central del proyecto."

### Diapositiva 4 · Evolución Entrega 1 → 2 → 3 (2:25)

**Columna 1, "Especificación"**
> "En la primera entrega definimos qué construir: tres contextos del dominio, seis requisitos funcionales y 23 escenarios de comportamiento."

**Columna 2, "Prototipo"**
> "En la segunda lo construimos: cinco módulos, ocho endpoints y el asistente con Gemini."

**Columna 3, "Calidad": línea de cobertura**
> "Y en la tercera lo pusimos a prueba. Empiezo por la cobertura, 99,66 %. Viene de las 243 pruebas unitarias, que revisan cada regla por separado, sin base de datos ni internet. Probamos edades, trámites, Gratuidad, citas legales y privacidad, sobre todo en los bordes: el registro civil está al día en el día 30 y vencido en el 31. También generamos mil casos al azar para comprobar que la misma entrada siempre da la misma respuesta."

**Columna 3: línea de seguridad, `32/38 → 38/38`**
> "Sigue la seguridad: 38 pruebas contra la aplicación real, encendida en Docker. Le enviamos inyección SQL, datos personales, instrucciones para engañar a la IA y mensajes inválidos. En cada caso revisamos que responda como debe y que no devuelva el dato peligroso. Antes de corregir pasaban 32; hoy, las 38. Edgar les contará qué fallaba."

**Columna 3: línea de mutación, `36/36`**
> "Y los mutantes. Un mutante es una copia del código con un daño hecho a propósito: cambiar 30 días por 60, quitar el estrato 3 o aceptar una cita falsa. Dañamos una regla a la vez y corremos las pruebas unitarias. Si alguna falla, lo detectamos; si todas pasan, hay un hueco. La primera vez sobrevivieron cuatro de 36, aun con esa cobertura. El más serio habría negado la Gratuidad a una familia sin conocer su estrato. Reforzamos las pruebas y hoy detectan los 36."

**Tarjeta inferior**
> "Todo quedó registrado, incluidos 37 hallazgos de revisión humana."

### Diapositiva 5 · Arquitectura del software (1:20)

**Diagrama, de izquierda a derecha: navegador y aplicación**
> "Esta es la arquitectura: un monolito modular hexagonal. A la izquierda, el navegador, donde se quedan el apodo y los perfiles. En el centro, una sola aplicación: la API valida lo que entra y rechaza cualquier dato que no pedimos."

**Zona verde y zona naranja**
> "Adentro hay cinco módulos. Los cuatro verdes son reglas deterministas: ahí se decide el estado. El naranja es el asistente, el único que habla con Gemini, y recibe el estado ya congelado. Esta flecha es nuestra frontera: la IA explica, nunca decide."

**Derecha: PostgreSQL y Gemini**
> "A la derecha, PostgreSQL, con siete tablas y ninguna de personas, y Gemini, que es externo y opcional."

**Tarjeta "Capas hexagonales" y etiqueta "101 archivos · 0 violaciones"**
> "Por dentro, todo apunta hacia las reglas, que no conocen la web, la base de datos ni la IA. Una herramienta lo revisa en 101 archivos: cero violaciones."

**Tarjeta "3 guardias sobre Gemini"**
> "Y a Gemini le pusimos tres guardias: su cita debe ser literal, nunca recibe datos personales y, si falla, mostramos la norma oficial."

### Diapositiva 6 · RAG verificable y MCP (1:05)

**Diagrama derecho, de arriba hacia abajo**
> "Veamos ese asistente por dentro. Cuando un papá pide una explicación, el servidor primero recalcula el estado; no le cree al navegador. Después busca el artículo en nuestro corpus: cuatro normas oficiales, divididas en 284 fragmentos. Si ya respondió algo igual, lo saca de la caché en 22 milisegundos."

**Las dos ramas inferiores**
> "Luego hay dos caminos. En el verde, Gemini resume y el servidor comprueba que su cita exista textualmente en la norma. Por eso lo llamamos verificable. En el otro, si Gemini tarda más de tres segundos, falla o inventa la cita, mostramos directamente el texto oficial."

**Recuadro "Estado honesto de MCP"**
> "Sobre MCP somos transparentes: diseñamos los servidores para consultar fuentes en vivo, pero no los construimos. Preferimos blindar las reglas, la seguridad y las evaluaciones. La aplicación funciona sin ellos.
>
> Ahora veamos las skills con las que controlamos a la IA mientras programaba."

## 2. Si vas tarde

- **Al terminar la 3 deberías ir en 2:10, y al terminar la 4, en 4:35.**
- Para recortar unos 30 segundos, omite en la 4 la frase de los mil casos al azar y en la 2 la tarjeta inferior.
- No recortes qué es un mutante ni la frase "la IA explica, nunca decide".
- Si te preguntan por el detalle de las pruebas, está en la diapositiva 8 (unitarias y mutación) y en la 11 (seguridad).

## 3. Detalle de apoyo (no leer)

**Los 36 mutantes** (`npm run evals:mutacion`, unos 2 minutos)

| Qué se dañó | Cantidad | Ejemplo |
|---|---|---|
| Fechas y edades | 10 | Cumplir años un día tarde, aceptar fechas inexistentes |
| Motor y catálogo de trámites | 7 | Registro civil hasta 60 días, confundir días con años |
| Colegios y educación superior por edad | 5 | Mostrar colegios desde los 4 años |
| Gratuidad | 4 | Quitar el estrato 3 o el Sisbén C |
| Asistente con IA | 3 | Aceptar citas que no son literales |
| Entrada, logs y errores | 7 | No ocultar la fecha de nacimiento en los logs |

**Los cuatro que sobrevivieron:** decidir Gratuidad sin conocer el estrato, aceptar un campo no permitido, no exigir JSON y un límite de tamaño 16 veces mayor. El código estaba bien; faltaban pruebas unitarias que lo protegieran.

**Las 38 pruebas de seguridad** (`npm run test:security`)

| Tipo | Cantidad | Cómo se comprueba |
|---|---|---|
| Inyección SQL y HTML | 11 | Búsqueda vacía o error 4xx, y el ataque no aparece en la respuesta |
| Datos personales | 9 | Error 400 `PII_PROHIBIDA`; el valor no vuelve en la respuesta, y una prueba revisa los logs |
| Engañar a la IA | 4 | Rechaza instrucciones, temas y estados enviados por el cliente |
| Abuso de la API | 12 | Códigos 400, 405, 413 o 415, y las cuatro cabeceras de seguridad |
| Fuga de detalles internos | 2 | Sin trazas, variables de entorno ni `X-Powered-By` |

**Las 243 unitarias** (`npm test`, con Vitest, en 29 archivos): reglas de trámites, Gratuidad, edades, citas, contratos, entrada HTTP, logs, interfaz y evaluadores.

## 4. Preguntas probables

- **¿La cobertura es de todo el código?** No: es de dominio, aplicación y kernel (35 archivos). La base de datos y la API se prueban con 35 pruebas de integración, y la interfaz, con recorridos en el navegador.
- **¿36 de 36 significa que no hay errores?** No. Significa que las pruebas detectan esos 36 daños, que elegimos por ser críticos.
- **¿Por qué 23 escenarios en la Entrega 1 y 21 ejecutados?** Después se agregaron dos de Gratuidad, así que hoy hay 25. Se ejecutan 21; los otros cuatro son de rendimiento y disponibilidad (NFR-01 a NFR-04). El rendimiento se mide con la prueba de carga; la disponibilidad mensual y la recuperación no se midieron.
- **¿Usan embeddings?** Todavía no. La columna de `pgvector` existe, pero está vacía; buscamos por texto completo en PostgreSQL. Con cuatro normas y el artículo de cada trámite ya identificado, es suficiente.
- **¿La cita verificada garantiza que el resumen sea correcto?** No del todo: se verifica la cita, no la redacción del resumen. Por eso siempre se muestran juntas.
- **¿Todos los trámites tienen explicación con cita?** No. Cédula, vacunación y Saber 11 no tienen una norma indexada; ahí se muestra solo la referencia oficial.
- **¿Por qué un monolito y no microservicios?** Somos tres personas y el alcance es pequeño. Los módulos ya están separados y se comunican por interfaces públicas.
- **¿Qué faltaría para MCP?** Construir los dos servidores diseñados, uno para datos abiertos y otro para normativa, y conectarlos a los puertos que ya existen.
