# Guía de uso de Siembra Futuro (prototipo del Entregable 2)

Siembra Futuro le dice a un padre o acudiente en Colombia qué trámites oficiales le corresponden a cada hijo según su edad y sexo registrado, qué colegios de su municipio tienen mejor puntaje Saber 11, qué programas de educación superior hay cerca y si podría acceder a la Política de Gratuidad en la Matrícula. Cada resultado cita la norma oficial que lo respalda.

Todos los casos de la [sección 4](#4-casos-probados) se ejecutaron en un navegador real el **2026-12-05** y pasaron en los dos modos del explicador: **22/22 con Gemini** y **22/22 en modo extractivo**.

---

## 1. Cómo ponerlo en marcha

**Requisitos:** Docker con Docker Compose. Nada más: la base de datos, los datos públicos y el índice de normas vienen en el repositorio.

```bash
cp .env.example .env        # una sola vez
docker compose up --build   # base de datos + carga de datos + aplicación
```

Abra **http://localhost:3000** (o el puerto de `APP_HOST_PORT` en `.env`). La primera vez el servicio `migrate` crea las tablas, carga la semilla (municipios, colegios, programas, catálogo de trámites) e indexa las normas; tarda menos de un minuto.

### Modos del botón "Explicar"

| `EXPLICADOR_MODO` en `.env` | Qué muestra | Requiere |
|---|---|---|
| `gemini` (el de `.env.example`) | La cita literal del artículo y un **resumen en lenguaje claro** generado por Gemini a partir de ese artículo | `GEMINI_API_KEY` (y `GEMINI_MODEL`, que ya trae `gemini-3.5-flash-lite`). Sin clave, la app usa `extractivo` y lo avisa en el log |
| `extractivo` | Solo la cita literal del artículo oficial que fundamenta la regla | Nada |
| `fake` | Un resumen de plantilla (solo para pruebas) | Nada |

Después de cambiar el modo: `docker compose up -d app`. Con cualquier modo, el **estado** (VENCIDO, ACTUAL, ELEGIBLE…) lo calcula siempre el motor de reglas; la IA nunca lo cambia. Si Gemini falla o tarda más de `RAG_TIMEOUT_MS` (3 000 ms por defecto), se muestra la cita oficial sin resumen.

---

## 2. Privacidad: qué datos se piden y dónde quedan

- Se piden **solo tres datos**: fecha de nacimiento, sexo registrado en el documento y municipio. Más un **alias** (por ejemplo, "Hijo mayor") para que usted distinga a sus hijos.
- **No** se piden nombres, documentos de identidad ni datos de salud (Ley 1581 de 2012).
- Los perfiles se guardan **solo en su navegador** (`localStorage`). El alias **nunca** se envía al servidor; el servidor calcula y no guarda nada.
- Las respuestas sobre Sisbén, estrato o población priorizada se usan para evaluar la Gratuidad y **no se guardan** en ningún lado.

En la prueba del 2026-12-05: 37 peticiones al servidor, **0 con el alias**; en los registros del servidor, 0 fechas de nacimiento, 0 alias y 0 respuestas de Sisbén o estrato.

---

## 3. Recorrido de uso

### 3.1 Agregar un hijo

![Pantalla inicial con el formulario para agregar un hijo](capturas/01-inicio.png)

1. Escriba un **alias**.
2. Elija la **fecha de nacimiento** y el **sexo registrado**.
3. En **Municipio de residencia** escriba el nombre (sin tildes también sirve: `medellin`) o el código DANE (`05001`) y elija una opción de la lista.
4. Pulse **Agregar**.

Si un dato no es válido (fecha futura, más de 30 años, municipio inexistente), el servidor responde con un mensaje y el perfil **no** se guarda.

![Fecha de nacimiento futura rechazada](capturas/09-validacion-fecha-futura.png)

### 3.2 Leer la línea de tiempo de trámites

Los 8 trámites oficiales del prototipo se agrupan en:

- **Para hacer ahora (ACTUAL):** la edad está dentro de la ventana que fija la norma.
- **Plazo vencido (VENCIDO):** la edad ya pasó esa ventana. No significa que no se haya hecho: solo compara la edad con la norma.
- **Más adelante (FUTURO):** todavía no se alcanza la edad.

Cada trámite muestra la entidad responsable y un enlace a la norma oficial. La situación militar solo aparece para sexo registrado masculino (Ley 1861 de 2017).

![Hijo de 18 años en Medellín: trámites, colegios fuera de rango, programas y Gratuidad](capturas/02-hijo-18-medellin.png)

Para un recién nacido la ventana del registro civil se cuenta en **días** (0 a 30): a los 27 días está en ACTUAL y a los 32 pasa a VENCIDO.

![Bebé de 27 días: registro civil, afiliación a la EPS y vacunación en ACTUAL](capturas/06-bebe-27-dias.png)

### 3.3 Colegios del municipio (hijos de 3 a 17 años)

Lista los colegios (sedes) ordenados de mayor a menor por el puntaje global promedio de Saber 11, con su sector y número de evaluados. Debajo del título se indica siempre la **fuente** y la **fecha de corte** del dataset. Fuera de ese rango de edad el bloque aparece como "Fuera de rango" o "Etapa futura".

![Hijo de 10 años en Bogotá: colegios ordenados por puntaje con aviso del dataset histórico](capturas/07-hijo-10-bogota.png)

### 3.4 Educación superior (desde los 15 años)

Programas de pregrado del municipio con filtros por **sector**, **nivel** y **modalidad**. Si el municipio no tiene programas universitarios presenciales, se destacan los técnicos y tecnológicos locales y los programas virtuales o a distancia.

![San José del Guaviare: oferta destacada técnica, tecnológica, virtual y a distancia](capturas/08-guaviare-destacados.png)

### 3.5 ¿Podría estudiar gratis? (Política de Gratuidad)

Responda las preguntas que quiera (puede dejar cualquiera en "prefiero no responder") y pulse **Evaluar**. Las reglas son las del **Art. 11 del Reglamento Operativo de Gratuidad v8** (MinEducación, agosto de 2026):

1. Programa de pregrado en una institución **pública**.
2. **No** tener título profesional universitario.
3. Pertenecer a **alguno** de estos grupos: estrato 1, 2, 3 o sin estrato; Sisbén IV A, B o C; o población indígena, Rrom, NARP, víctima del conflicto, con discapacidad, campesina o privada de la libertad. No se pregunta a cuál pertenece: basta con saber si pertenece a alguno.

| Resultado | Cuándo |
|---|---|
| **Elegible** | Se cumplen los tres requisitos |
| **No elegible** | Al menos uno no se cumple (por ejemplo, institución privada) |
| **Requiere verificación** | Ninguno se incumple, pero falta información |

El resultado es orientativo: la validación final la hacen la institución y el Ministerio. Debajo aparecen ICETEX, la Distinción Andrés Bello y el portal oficial de Gratuidad.

![Evaluación ELEGIBLE con Sisbén D y estrato 2](capturas/03-gratuidad-estrato.png)

### 3.6 Botón "Explicar"

Disponible en cada trámite y en el resultado de Gratuidad. Muestra el estado calculado por el motor (que la explicación no modifica), la **cita literal** del artículo con enlace a la norma y, en modo Gemini, un **resumen en lenguaje claro**.

![Explicación de situación militar con resumen de Gemini y cita literal de la Ley 1861 de 2017](capturas/05-explicacion-militar.png)

![Explicación de Gratuidad con resumen y cita literal del Art. 11](capturas/04-explicacion-gratuidad.png)

Para vacunación (PAI), inscripción a Saber 11 y cédula, el prototipo no tiene el texto de la norma indexado: "Explicar" muestra el aviso y el enlace oficial.

### 3.7 Editar, cambiar de hijo y eliminar

En **Sus hijos** seleccione un perfil para verlo; **Editar** cambia sus datos (el servidor los vuelve a validar antes de guardar) y **Eliminar** lo borra del navegador. Los perfiles siguen allí al recargar la página. La interfaz se adapta a pantallas de celular.

![Vista en celular (390 px)](capturas/10-movil.png)

---

## 4. Casos probados

**Entorno:** `docker compose up --build` en Windows 11, Microsoft Edge automatizado con Playwright, caché de explicaciones vacía al iniciar. **Fecha de la prueba: 2026-12-05** (la aplicación calcula las edades con la fecha de hoy en Colombia). Script: [`evidencia/e2e-guia.mjs`](evidencia/e2e-guia.mjs).

| Corrida | `EXPLICADOR_MODO` | Resultado | Resultados crudos |
|---|---|---|---|
| 1 | `gemini` (`gemini-3.5-flash-lite`) | 22/22 | [`resultados-e2e-gemini-2026-12-05.json`](evidencia/resultados-e2e-gemini-2026-12-05.json) |
| 2 | `extractivo`, tras reiniciar Docker | 22/22 | [`resultados-e2e-extractivo-2026-12-05.json`](evidencia/resultados-e2e-extractivo-2026-12-05.json) |

La tabla muestra la corrida con Gemini; en modo extractivo C09 y C10 verifican lo contrario: la cita literal **sin** resumen y sin aviso de falla (C09: 105 ms, C10: 50 ms).

| # | Caso | Datos de entrada | Resultado esperado | Resultado obtenido | ✔ |
|---|---|---|---|---|---|
| C01 | Hijo de 18 años | 2008-06-01, masculino, Medellín (05001) | Situación militar y cédula en ACTUAL | ACTUAL y ACTUAL | ✅ |
| C02 | Colegios fuera de rango | El mismo hijo | Aviso "aplica de 3 a 17 años" | "Fuera de rango. La consulta escolar aplica de 3 a 17 años." | ✅ |
| C03 | Educación superior activa | El mismo hijo | Bloques de programas y Gratuidad visibles | Ambos visibles | ✅ |
| C04 | Gratuidad | Oficial, sin título, Sisbén B | Elegible | Elegible | ✅ |
| C05 | Gratuidad | Institución privada | No elegible | No elegible | ✅ |
| C06 | Gratuidad | Oficial, sin responder lo demás | Requiere verificación | Requiere verificación | ✅ |
| C07 | Gratuidad por estrato | Oficial, sin título, Sisbén D, estrato 2 | Elegible (Art. 11, numeral 3) | Elegible | ✅ |
| C08 | Gratuidad sin grupo | Oficial, sin título, Sisbén D, estrato 4, no priorizado | No elegible | No elegible | ✅ |
| C09 | Explicar Gratuidad | Resultado "Requiere verificación" | Resumen + cita literal del Art. 11 (desde "Artículo 11. Requisitos…", sin ruido del PDF), estado intacto | Con resumen, 1,35 s | ✅ |
| C10 | Explicar situación militar | Trámite en ACTUAL | Resumen que **no** afirma que ya se cumplió + cita de la Ley 1861 | Con resumen, 1,86 s, sin afirmar cumplimiento | ✅ |
| C11 | Repetir una explicación | Cerrar y volver a abrir C10 | Mismo texto, desde la caché | Mismo texto en 23 ms | ✅ |
| C12 | Explicar vacunación PAI | Trámite sin texto indexado | Aviso + enlace oficial, sin resumen | Aviso + enlace oficial | ✅ |
| C13 | Hija de 18 años | 2008-06-01, femenino, Medellín | Sin situación militar | No aparece | ✅ |
| C14 | Bebé: registro civil | Nacida el 2026-11-08 (27 días), luego editada a 2026-11-03 (32 días), Bogotá | ACTUAL → VENCIDO | ACTUAL → VENCIDO | ✅ |
| C15 | Colegios en Bogotá | Hijo de 10 años (2016-03-15) | Ordenados por puntaje + aviso del dataset histórico | Ordenados; aviso con `kgxf-xxbe` | ✅ |
| C16 | Educación superior a los 10 años | El mismo hijo | Etapa futura (desde los 15 años) | Etapa futura | ✅ |
| C17 | Municipio sin universidad presencial | Hija de 16 años (2010-02-01), San José del Guaviare (95001) | Técnicos/tecnológicos y virtuales/a distancia destacados | 30 técnicos/tecnológicos y 45 virtuales/a distancia | ✅ |
| C18 | Filtro por sector | Sector = Oficial | Solo programas oficiales | Solo "Oficial" | ✅ |
| C19 | Fecha futura | 2030-01-01 | Error de validación, no se guarda | "La fecha de nacimiento no puede ser posterior a la fecha de referencia." | ✅ |
| C20 | Recargar la página | 5 perfiles creados | Los 5 siguen en el navegador | 5 perfiles | ✅ |
| C21 | Privacidad | Todas las peticiones de la sesión | 0 peticiones con el alias | 37 peticiones, 0 con alias | ✅ |
| C22 | Errores | Toda la sesión | Solo el 400 esperado de C19 | Ninguno inesperado | ✅ |

> Los casos C14 dependen de la fecha: para repetirlos otro día, use una fecha de nacimiento de hace 27 y 32 días.

### Comportamiento ante fallas, observado en las pruebas con Gemini

| Situación | Qué ve el padre | Evidencia |
|---|---|---|
| Gemini saturado (HTTP 503) | La cita oficial sin resumen y el aviso "El resumen automático no está disponible" | Evento `ExplicacionDegradada` con `causa: HTTP_503`; el siguiente intento sí generó el resumen |
| Cuota por minuto agotada (HTTP 429) | Lo mismo | Con la clave de prueba pasan unas 9–10 llamadas por minuto |
| Gemini tarda más de 3 s | La cita oficial y el aviso "El resumen automático tardó demasiado" | Evento con `motivo: TIEMPO_AGOTADO` |
| Repetir la misma explicación | El resumen al instante | Caché por tema y estado: 18 combinaciones en 22 ms |

En todos los casos el estado del trámite o de la Gratuidad se mantuvo igual. Las fallas no se guardan en la caché: el siguiente intento vuelve a consultar a Gemini.

### Otras pruebas automáticas del proyecto

| Comando | Qué verifica | Resultado (2026-12-05) |
|---|---|---|
| `npm test` | Reglas de dominio y casos de uso | 160 pruebas ✅ |
| `npm run test:integration` | Endpoints contra PostgreSQL real (requiere `docker compose up -d db`) | 35 pruebas ✅ |
| `npm run test:bdd` | Los escenarios Gherkin de `docs/specs/features` | 21 escenarios ✅ |

---

## 5. Limitaciones conocidas del prototipo

- **Municipios con colegios y programas:** solo Medellín (05001), Bogotá (11001) y San José del Guaviare (95001). En los demás, los trámites funcionan y los bloques educativos muestran "El prototipo no tiene datos … para este municipio".
- **Datos de colegios:** los resultados Saber 11 de 2024 no están publicados en datos.gov.co; se usa el periodo 2022-4 del dataset `kgxf-xxbe` y la pantalla lo avisa.
- **Datos de programas:** matrícula del MEN de 2021 (`5wck-szir`), el dataset nacional más reciente con nivel y modalidad.
- **"Explicar" sin cita** para vacunación PAI, inscripción a Saber 11 y cédula (no hay texto normativo descargable indexado).
- **Gemini:** la cuota de la clave de prueba limita las explicaciones nuevas a unas 10 por minuto; las repetidas salen de la caché. El servidor MCP de RF-06 no está implementado.
- **Sin enlace compartible:** pondría la fecha de nacimiento en la URL.

Origen de cada dataset y de cada norma: [`data/seed/FUENTES.md`](../../data/seed/FUENTES.md).

---

## 6. Repetir la prueba en navegador

Con la aplicación corriendo en `http://localhost:3400` (cambie `URL` en el script si usa otro puerto) y Microsoft Edge instalado:

```bash
npm install --no-save playwright-core
MODO=extractivo node docs/entregable-2/evidencia/e2e-guia.mjs docs/entregable-2/capturas   # o MODO=gemini
```

El script borra los perfiles del navegador de prueba, recorre los 22 casos, guarda las capturas y escribe `docs/entregable-2/resultados-e2e.json`. `MODO` debe coincidir con el `EXPLICADOR_MODO` de la app (por defecto, `gemini`): cambia lo que se espera de C09 y C10. Si la app no corre en el puerto 3400, indique `URL=http://localhost:<puerto>/`.
