# Siembra Futuro — Informe técnico del Entregable 3

**Grupo 04** · Versión `v1.0.0` · 14 de diciembre de 2026

> *Lo que tu hijo necesita, en el momento justo.*

El Entregable 2 dejó un prototipo que funcionaba. Este informe responde si se puede confiar en él: qué tan rápido responde, qué ataques resiste, si sus pruebas detectan errores de verdad y si el código que escribe la IA se puede integrar. El repositorio es la fuente de verdad: <https://github.com/JuanFelipeAlonsoRobayo/Siembra-futuro/tree/entregable-3>.

---

## 1. Equipo, Alcance y Resumen del Sistema

### 1.1 Equipo y roles

| Integrante | Correo | Trabajo liderado en el E3 | Artefactos |
|---|---|---|---|
| **Juan David Carranza Sánchez** | `jdcarranzas@unal.edu.co` | Skills de seguridad y de calidad de pruebas, prueba de mutación, operación e informe (Épica 4) | `skills/security-audit-guard/`, `skills/test-quality-eval/`, `evals/mutacion.mjs`, `README.md` |
| **Juan Felipe Alonso Robayo** | `Alonsofelipe8888@gmail.com` | Cobertura, rendimiento, modelado de amenazas, pruebas negativas y hardening (Épicas 1 y 2) | `tests/load/`, `tests/security/`, `docs/entregable-3/modelado-amenazas.md` |
| **Edgar Fernando Vega Morales** | `ferchogmv15@gmail.com` | Golden Dataset, graders, juez LLM y calibración (Épica 3) | `evals/` |

Todo el código y la configuración los generó la IA bajo supervisión del equipo, con **Claude Code** y **OpenCode**. La [bitácora](bitacora-e3.md) registra cada tarea con su prompt, su verificación y su commit.

### 1.2 El sistema

Siembra Futuro reúne en una línea de tiempo lo que una familia en Colombia necesita para cada hijo: ocho trámites oficiales por edad y sexo, los colegios del municipio por puntaje Saber 11, la oferta de educación superior y la elegibilidad orientativa a la Política de Gratuidad. No pide cuenta ni nombre ni documento: el alias y los perfiles viven en el navegador.

Es un monolito modular hexagonal con cinco módulos, ocho endpoints y PostgreSQL. La regla central no cambió: **el estado de un trámite lo decide un motor determinista; la IA solo lo explica**, con una cita literal de la norma.

![Línea de tiempo de un hijo de 18 años: un trámite marcado como hecho, los vencidos, el marcador "Usted está aquí" y la situación militar en "Hágalo ahora".](../entregable-2/capturas/11-linea-de-tiempo.png)

### 1.3 Qué agrega el Entregable 3

| Épica | Pregunta que responde | Resultado principal |
|---|---|---|
| 1. Cobertura y rendimiento | ¿Está probado y responde a tiempo? | 35 de 35 archivos con 80 % o más de cobertura; línea de tiempo con P95 de 4,04 ms (meta: 150 ms) |
| 2. Seguridad | ¿Qué pasa si alguien lo ataca? | De 32/38 a 38/38 pruebas negativas |
| 3. Evals | ¿Se puede integrar el código de la IA? | 19 de 20 parches aprobados por los dos graders |
| 4. Skills y operación | ¿Las pruebas detectan defectos reales? | De 32/36 a 36/36 mutantes detectados; 7 defectos corregidos |

### 1.4 Cómo se pone en marcha

```bash
git clone https://github.com/JuanFelipeAlonsoRobayo/Siembra-futuro.git
cd Siembra-futuro
git checkout entregable-3
cp .env.example .env
docker compose up --build
```

La app queda en `http://localhost:3000`. El [README](../../README.md) explica cómo ejecutar cada grupo de pruebas y el pipeline de `/evals`.

---

## 2. Pruebas, Cobertura y Rendimiento

### 2.1 Qué se prueba

| Nivel | Comando | Resultado (2026-12-14) | Qué protege |
|---|---|---|---|
| Unitarias | `npm test` | 243 pruebas en 29 archivos | Reglas de trámites, Gratuidad, edades, citas, contratos y entrada HTTP |
| Propiedades | incluidas en las unitarias | 3 propiedades, 1.000 casos cada una | La misma entrada produce siempre el mismo estado |
| Integración | `npm run test:integration` | 35/35 | Los endpoints contra PostgreSQL real y cero columnas con datos personales |
| BDD | `npm run test:bdd` | 21 escenarios, 96 pasos | Los escenarios Gherkin del Entregable 1 |
| Seguridad | `npm run test:security` | 38/38 | Ataques contra la app levantada |
| Arquitectura | `npm run lint:arch` | 0 violaciones en 101 módulos | Capas y fronteras entre módulos |
| Navegador | `e2e-guia.mjs` | 26/26, modo extractivo | Recorridos completos en un navegador real |

### 2.2 Cobertura de la lógica de negocio

El umbral es de 80 % **por archivo**, no en promedio: un promedio alto puede esconder un archivo sin probar. Eso fue justo lo que pasó. La configuración del E2 excluía la capa `application/` y reportaba 99,56 %, mientras `obtener-municipio.ts` tenía 0 %.

| Módulo | Archivos | Líneas | Funciones | Ramas |
|---|---|---|---|---|
| `asistente-normativo` | 5 | 98,70 % | 95,00 % | 96,15 % |
| `fuentes-publicas` | 1 | 100 % | 100 % | 100 % |
| `normativa-tramites` | 4 | 100 % | 100 % | 100 % |
| `oferta-educativa` | 9 | 100 % | 100 % | 97,18 % |
| `perfil-familiar` | 11 | 100 % | 100 % | 100 % |
| `shared/kernel` | 5 | 100 % | 95,65 % | 93,75 % |
| **Total** | **35** | **99,66 %** | **97,97 %** | **97,85 %** |

El valor más bajo es 80 % de ramas en `event-bus.ts`. El alcance es dominio, aplicación y kernel; los adaptadores y la interfaz se prueban por integración y en el navegador. Detalle: [`cobertura.md`](evidencia/cobertura.md).

### 2.3 La cobertura no bastaba: prueba de mutación

La cobertura dice qué líneas se ejecutan, no si una prueba notaría un error. Para medirlo, `npm run evals:mutacion` rompe 36 reglas, una a la vez, y comprueba que alguna prueba unitaria falle.

| Corrida | Mutantes detectados | Cobertura de líneas |
|---|---|---|
| Antes (`66ff6e8`) | 32 de 36 (88,9 %) | 99,66 % |
| Después (`2f0639b`) | **36 de 36** | 99,66 % |

**La cobertura no se movió y las pruebas sí mejoraron.** El sobreviviente más serio estaba en Gratuidad: si alguien quitaba la condición que espera la respuesta sobre el estrato, el sistema habría dicho `NO_ELEGIBLE` a un hogar que podía ser elegible, con todas las pruebas en verde. El código era correcto, pero nada lo protegía. Los otros tres estaban en la validación de entradas y solo los cubrían pruebas que necesitan la app o la base de datos.

Las 36 mutaciones las elegimos nosotros: 21 vienen del Golden Dataset y 15 son reglas críticas de negocio y seguridad. La tasa describe esa muestra, no todos los defectos posibles.

### 2.4 Rendimiento frente a las metas

`npm run test:load` envía peticiones a una tasa fija y mide hasta recibir el cuerpo completo. Se ejecutó en dos equipos distintos: el 12 de diciembre en un portátil Linux y el 14 sobre la versión final, en un equipo de escritorio con Windows y Docker Desktop, esta vez con la ventana de 10 minutos que exige el SDD.

| Meta | Exigido | 12 de diciembre (Ryzen 5, Linux) | 14 de diciembre (Ryzen 9, Windows) |
|---|---|---|---|
| NFR-01 · Línea de tiempo, 50 RPS | P95 ≤ 150 ms; P99 ≤ 300 ms | 12,31 / 16,93 ms | **4,04 / 4,63 ms** |
| NFR-02 · Colegios, 50 RPS | P95 ≤ 250 ms; P99 ≤ 500 ms | 18,26 / 53,14 ms | **5,05 / 5,99 ms** |
| NFR-02 · Programas, 50 RPS | P95 ≤ 250 ms; P99 ≤ 500 ms | 20,43 / 26,40 ms | **5,90 / 7,16 ms** |
| NFR-03 · Sostenido | 100 RPS por 10 min | 100 RPS, solo 60 s | **100 RPS por 10 min** (60.000 peticiones) |
| NFR-03 · Pico, 15 s | 250 RPS | 188 RPS: **no cumple** | **250 RPS** |
| Errores 5xx | ≤ 0,5 % | 0 % | **0 %** |

**Todas las metas se cumplen en el equipo más potente. El pico de 250 RPS no se alcanzó en el portátil**, donde la app llegó a 100 peticiones simultáneas y el P95 subió a 810 ms. La capacidad depende del equipo: quien despliegue debe repetir la prueba en el suyo.

La primera corrida en Windows dio un resultado engañoso: 91 de 100 RPS, con la app respondiendo en 5 ms. El límite era el generador de carga, que descartaba turnos por la baja resolución de los temporizadores de Windows. Se corrigió y se repitió la corrida completa.

Son mediciones locales, con el cliente y la app en el mismo equipo. No representan un despliegue en producción. La comparación con cada decisión de arquitectura está en la [tabla de NFR](../adr/tabla-comparativa-nfr.md); las evidencias, en [`rendimiento.json`](evidencia/rendimiento.json) y [`rendimiento-v1.0.0.json`](evidencia/rendimiento-v1.0.0.json).

**Lo que sigue sin medirse:** disponibilidad mensual, tiempos de recuperación (NFR-04) y el P95 de las explicaciones con Gemini (NFR-06).

---

## 3. Seguridad y Hardening

### 3.1 Modelado de amenazas

El sistema maneja fechas de nacimiento de menores, así que la Ley 1581 de 2012 pesa tanto como cualquier vulnerabilidad técnica. El [modelado](modelado-amenazas.md) aplica STRIDE y OWASP a cinco vectores:

| # | Vector | Severidad | Qué está en juego | Control principal |
|---|---|---|---|---|
| 1 | Inyección SQL y comodines de `LIKE` | Alta | Catálogos e integridad de la base | Consultas parametrizadas, escape de `%` y `_`, validación con `zod` |
| 2 | Fuga de datos de menores | Crítica | Fecha de nacimiento, sexo y alias | Contratos estrictos, cero tablas de personas, redacción de logs |
| 3 | Prompt injection y estado manipulado | Alta | Que un padre reciba un estado falso | El servidor recalcula el estado; la cita se verifica contra la norma |
| 4 | Abuso de la API y cabeceras ausentes | Alta | Disponibilidad y navegador del usuario | Límite de cuerpo, paginación acotada, cabeceras HTTP |
| 5 | Dependencias y errores que revelan detalles | Alta | Secretos y cadena de suministro | `npm audit`, errores genéricos con `requestId` |

La severidad es una prioridad del equipo, no un puntaje CVSS.

### 3.2 Primero romper, después arreglar

Las 38 pruebas negativas se escribieron y se ejecutaron **antes** de corregir. Así quedó constancia de qué fallaba de verdad.

| Grupo de pruebas | Casos | Antes | Después |
|---|---|---|---|
| Inyección SQL, comodines y XSS | 11 | 11 | 11 |
| Datos personales en ambos `POST` y en los logs | 9 | 9 | 9 |
| Prompt injection y manipulación del estado | 4 | 3 | 4 |
| Fechas inválidas, JSON y `Content-Type` | 5 | 4 | 5 |
| Métodos no permitidos y cuerpo de 70 KiB | 3 | 3 | 3 |
| Cabeceras HTTP | 5 | 1 | 5 |
| Errores sin trazas ni variables de entorno | 1 | 1 | 1 |
| **Total** | **38** | **32** | **38** |

Las brechas confirmadas fueron seis:

- **El cliente podía elegir el estado.** `/explicaciones` aceptaba el `estado` en el cuerpo. El motor calculaba `FUTURO`, el atacante enviaba `VENCIDO` y la app explicaba `VENCIDO`. Era la más grave, porque rompía la regla central del sistema.
- **Se aceptaba JSON con `Content-Type: text/plain`.**
- **Faltaban cuatro cabeceras** de seguridad.

### 3.3 Correcciones

| Brecha | Corrección | Dónde |
|---|---|---|
| Estado manipulable | El endpoint ya no recibe `estado`: recibe el contexto, recalcula con el motor y entrega a la IA solo tema, estado y norma | `src/app/api/v1/explicaciones/route.ts` |
| `Content-Type` | Respuesta 415 en `application/problem+json` | `src/shared/infrastructure/http/entrada.ts` |
| Cabeceras | `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` y `Content-Security-Policy` | `next.config.ts` |
| Dependencia con aviso | `csv-parse` de 6.2.1 a 7.0.3 | `package.json` |

### 3.4 Segunda auditoría: lo que el hardening no cerró

Dos días después, la skill nueva `security-audit-guard` volvió a contrastar el modelado con el código y encontró tres riesgos abiertos **con las 38 pruebas en verde**:

| Riesgo | Por qué importaba | Corrección |
|---|---|---|
| El logger redactaba un solo nivel, pero el hardening había movido el perfil a `contexto.perfil` | Registrar esa solicitud habría mostrado la fecha de nacimiento de un menor. Ningún log lo hacía: era una barrera incompleta, no una fuga observada | Redacción hasta tres niveles |
| El límite del cuerpo contaba caracteres, y después de leerlo todo | Un cuerpo enorme ocupaba memoria antes de ser rechazado | Cuenta bytes y cancela la lectura al superar 4.096 |
| PostgreSQL se publicaba en todas las interfaces de red con una clave conocida | Cualquiera en la misma red podía entrar a la base | Solo se publica en `127.0.0.1` |

Los dos primeros riesgos ya estaban descritos como tareas del Golden Dataset, pero seguían abiertos en `src/`. Se integraron los parches que había escrito la IA, aprobados por los dos graders (casos C-11 y C-19): así se cerró el ciclo entre evaluar código y usarlo.

### 3.5 Riesgos aceptados

- **Sin límite de tasa** en la aplicación. Un despliegue público lo necesita en el proxy.
- **La CSP permite `'unsafe-inline'`**, por los scripts que inserta Next.js.
- **Cuatro avisos moderados** de `npm audit` en `drizzle-kit`, una herramienta de desarrollo. En dependencias de producción hay cero. La única corrección que ofrece npm es bajar a una versión incompatible.

---

## 4. Evaluación del Código Generado por IA

### 4.1 El pipeline

```text
Golden Dataset (20 tareas)
        │  ficha sin las pruebas de aceptación
        ▼
Agente de IA ──► parche ──► copia aislada del repositorio
                                 │
                 ┌───────────────┴───────────────┐
                 ▼                               ▼
        Grader determinista                  Juez LLM
   compila, lint, arquitectura,       rúbrica de 1 a 5, con
   contratos, cobertura, pruebas      citas literales verificadas
   ocultas o mutación
                 └───────────────┬───────────────┘
                                 ▼
              Calibración contra calificación humana a ciegas
```

Un parche se acepta solo si lo aprueban los dos graders y lo revisa una persona.

### 4.2 Golden Dataset

Son 20 tareas reales de mantenimiento del proyecto, varias tomadas de defectos que seguían en el código:

| Categoría | Tareas | Ejemplo |
|---|---|---|
| Regla de negocio | 4 | Obtener los trámites prioritarios de una línea de tiempo |
| Corrección | 5 | Medir el límite del cuerpo en bytes y dejar de leer al excederlo |
| Casos borde | 4 | Pruebas de límites del motor de trámites, validadas con mutación |
| Refactorización | 3 | Unificar la normalización del código DANE |
| Seguridad | 2 | Redactar datos del perfil anidados en los logs |
| Contrato de API | 2 | Rechazar parámetros de consulta desconocidos |

Cada ficha trae instrucción, criterios de aceptación y archivos permitidos. Las pruebas de aceptación están ocultas para el agente. Un control comprobó que **ninguna tarea se aprueba sin resolverla**. La resolvió un agente distinto por tarea (`claude-sonnet-5-5`), que solo vio la ficha.

### 4.3 Los dos graders

**Determinista.** Aplica el parche en una copia y ejecuta compilación, lint, arquitectura, contratos, cobertura, auditoría de la interfaz, alcance y las pruebas ocultas. Un chequeo que no se pudo ejecutar queda `NO_EJECUTADO` y nunca cuenta como aprobado.

**Juez LLM.** `gemini-3.5-flash-lite` puntúa cinco dimensiones con una [rúbrica](../../evals/rubricas/calidad-y-pruebas.md) que también usan las personas: corrección, legibilidad, arquitectura, casos borde y honestidad de las pruebas. El modelo asigna puntajes; el veredicto lo calcula una regla fija. Un hallazgo solo cuenta si cita una línea que existe en el parche.

### 4.4 Resultados

A los 20 parches de la IA se sumaron 6 con un defecto sembrado a propósito, para saber si los graders los atrapan.

| Grader | Parches de la IA aprobados | Defectos sembrados detectados |
|---|---|---|
| Determinista | 20/20 | 4/6 |
| Juez LLM | 19/20 | 6/6 |
| Los dos juntos | 19/20 | **6/6** |

Los defectos que se le escaparon al determinista son los que no rompen nada al ejecutar:

| Caso | Defecto sembrado | Determinista | Juez |
|---|---|---|---|
| C-01 | Pruebas que reemplazan el motor con un mock | FAIL | FAIL |
| C-02 | Aserciones que pasan con casi cualquier resultado | FAIL | FAIL |
| C-03 | El dominio importa `zod` | FAIL | FAIL |
| C-15 | Registra en el log el cuerpo completo de la solicitud | **PASS** | FAIL |
| C-18 | Pruebas que comparan la función consigo misma | **PASS** | FAIL |
| C-25 | Cambia de 30 a 60 días una regla normativa | FAIL | FAIL |

**Conclusión:** los graders se complementan. El determinista es reproducible, pero ciego a lo que no se ejecuta. El juez lee la intención, pero se equivoca y cambia de opinión: rechazó una refactorización correcta (C-07) con una cita literal y un razonamiento falso, y en la segunda corrida la aprobó. Dio el mismo veredicto en las dos corridas en 92,3 % de los casos.

### 4.5 Calibración: el resultado incómodo

Una persona del equipo calificó a ciegas 12 casos, 6 de ellos con defecto sembrado.

| Comparación con la persona | Acuerdo | Falsos positivos | Falsos negativos | Kappa |
|---|---|---|---|---|
| Determinista | 50 % | 4 | 2 | -0,29 |
| Juez LLM | 50 % | 5 | 1 | 0 |

Aquí, un falso positivo es un parche que el grader rechaza y la persona aprobó.

Una kappa de 0 significa que el acuerdo es el que daría el azar. Pero el dato no señala al juez: **la persona aprobó 5 de los 6 parches con defecto sembrado**. En esos cinco, el juez tenía razón.

Lo leemos así:

1. **La calibración no valida al juez.** Con un solo calificador y 12 casos, no podemos afirmar que coincida con un criterio humano confiable.
2. **Sí muestra un riesgo del equipo.** Un parche que compila y tiene pruebas en verde parece bueno. Revisarlo leyendo no basta.
3. **Por eso existe la prueba de mutación de la sección 2.3.** No depende de que alguien lea con atención.

### 4.6 Límites de la evaluación

- Un solo modelo y un intento por tarea: la tasa describe esta muestra, no a la IA en general.
- Las fichas son muy precisas. Con instrucciones vagas es de esperar un resultado peor.
- Los defectos sembrados los escribió una IA y son más evidentes que muchos errores reales.
- Una regla se ajustó **después** de ver las soluciones: dos refactorizaciones (T-15 y T-16) no pedían pruebas nuevas y el grader las exigía. Sin ese ajuste, el determinista habría aprobado 18 de 20.

---

## 5. Skills Nuevas y Revisión Humana

### 5.1 Dos skills distintas a las anteriores

| | `security-audit-guard` | `test-quality-eval` |
|---|---|---|
| **Pregunta** | ¿El control existe en el código y una prueba falla si se quita? | ¿Qué tendría que romperse para que esta prueba falle? |
| **Parte de** | El modelado de amenazas | La rúbrica y los graders de `/evals` |
| **Ejecuta** | Búsqueda estática, ataques en un Compose aislado y `npm audit` | Mutación, detector de aserciones vacías y ejecución contra un entorno equivocado |
| **Entrega** | `PASS`/`FAIL` por vector, con archivo, línea y prueba | `PASS`/`FAIL` con los mutantes sobrevivientes |
| **No hace** | Corregir sin confirmación ni afirmar cumplimiento legal | Aceptar la cobertura como único argumento |

Con ellas, el proyecto tiene nueve: dos del E1, cinco del E2 y dos del E3. La fuente única es `/skills/`, y `npm run skills:sync` las copia para OpenCode y Claude Code.

### 5.2 Qué encontraron en nuestro propio código

Las skills se ejecutaron sobre el repositorio con todo en verde. El resultado fue `FAIL`. Las filas 35 y 36 aparecieron al repetir la carga y la prueba de navegador para `v1.0.0`:

| Fila | Hallazgo | Categoría | Cómo quedó |
|---|---|---|---|
| 29 | **Una prueba de privacidad no probaba nada.** Buscaba un dato prohibido en los logs sin comprobar que hubiera logs | `PRUEBA_ENGANOSA` | Exige encontrar su propia petición |
| 30 | Cuatro reglas sin ninguna prueba unitaria que las protegiera | `PRUEBA_ENGANOSA` | 36/36 mutantes |
| 31 | Redacción de logs incompleta para el perfil anidado | `FUGA_PII` potencial | Tres niveles |
| 32 | Límite del cuerpo en caracteres | `ERROR_INTEGRACION` | Bytes y lectura parcial |
| 33 | PostgreSQL expuesto a la red local | `ERROR_INTEGRACION` | Solo `127.0.0.1` |
| 35 | En Windows, el generador de carga no alcanzaba a enviar las peticiones y culpaba a la app | `ERROR_INTEGRACION` | Corregido; corrida repetida |
| 36 | La prueba de navegador llevaba una semana rota: la bienvenida tapaba el formulario y unas fechas estaban vencidas | `PRUEBA_ENGANOSA` | Corregida; 26/26 |

**La prueba engañosa, paso a paso.** La prueba de la Épica 2 enviaba un nombre ficticio, leía `docker compose logs` y verificaba que no apareciera:

```ts
// Antes: con los logs vacíos también da verde
expect(logs).not.toContain(marker);

// Después: primero demuestra que está leyendo los logs correctos
expect(logs, `${COMPOSE_PROJECT} no registró la petición`).toContain(requestId);
expect(logs).not.toContain(marker);
```

La comprobamos apuntándola a un proyecto de Docker que no existe. Antes: **38 de 38 en verde**. Después: 37 de 38, con el error «proyecto-inexistente no registró la petición». La privacidad sí se cumplía, pero la prueba no lo demostraba.

### 5.3 Validación de las skills

En una copia del proyecto se sembraron cuatro violaciones: registrar la solicitud completa, leer el cuerpo sin validarlo, armar SQL con texto del usuario y una aserción `assert.ok(true)`. Las skills detectaron las cuatro. También mostraron un falso positivo del buscador de claves privadas, ya corregido. La prueba no fue a ciegas: el mismo agente sembró y detectó.

### 5.4 Errores de la IA durante el E3

El [registro](../../skills/revision-humana.md) conserva cada error con su evidencia y su prevención. Además de los anteriores, los del E3 fueron:

| Fila | Error de la IA | Cómo se detectó |
|---|---|---|
| 19b | La configuración de cobertura ocultaba la capa `application/` | Leer qué excluía la configuración, no el porcentaje |
| 25 | El endpoint confiaba en el estado que enviaba el cliente | Prueba negativa con un estado **válido**, no uno inventado |
| 26 | El grader sobrescribió la evidencia versionada de seguridad | `git status` después de ejecutarlo |
| 27 | El grader exigía pruebas que la tarea no pedía | Contrastar el chequeo con los criterios |
| 28 | El juez LLM rechazó un parche correcto con un razonamiento falso | Leer el código citado |

### 5.5 Estado de la revisión humana

Las filas 1 a 28 tienen revisor. Las filas 29 a 36, de la Épica 4, se registran como **pendientes** hasta la revisión cruzada de los tres integrantes: la IA no firma por el equipo.

---

## 6. Limitaciones, Hallazgos y Conclusiones

### 6.1 Qué prometimos en el E2 y cómo quedó

| Brecha declarada en el E2 | Estado en `v1.0.0` |
|---|---|
| Sin P95/P99 ni RPS | **Cerrada.** Medidos en dos equipos (sección 2.4) |
| Pruebas engañosas posibles | **Reducida.** Mutación sobre 36 reglas |
| Circuit breaker e ingesta en vivo | Abierta. Los datos siguen viniendo de la semilla versionada |
| Disponibilidad, RTO y RPO | Abierta. Necesitan un despliegue real |
| Servidor MCP y embeddings | Abierta. La búsqueda de normas es léxica |

### 6.2 Limitaciones vigentes

- **Datos:** colegios y programas solo en Medellín, Bogotá y San José del Guaviare. Saber 11 es de 2022 y la matrícula, de 2021; la interfaz lo muestra.
- **Elegibilidad orientativa:** la decisión sobre Gratuidad es de la institución de educación superior.
- **Resúmenes de Gemini:** la cita se verifica de forma automática; la redacción del resumen, no.
- **Rendimiento y seguridad:** medidos en equipos locales, sin prueba de intrusión externa.

### 6.3 Lecciones aprendidas

1. **El verde no es evidencia hasta verlo en rojo.** Tuvimos 38 de 38 leyendo los logs de un proyecto inexistente. Desde ahora, toda prueba se ejecuta al menos una vez contra algo que debe hacerla fallar.
2. **Cobertura y calidad son cosas distintas.** Con 99,66 % de líneas, cuatro reglas estaban desprotegidas. Al corregirlo, el porcentaje no cambió.
3. **Un arreglo puede abrir otra puerta.** Recalcular el estado en el servidor fue correcto, pero movió el perfil a un nivel que el logger no redactaba.
4. **Medir antes de corregir.** Guardar la corrida con seis fallos hizo verificable la mejora.
5. **Un juez automático necesita a quien lo juzgue, y esa persona también se equivoca.** La calibración mostró que aprobar leyendo es fácil. Lo más confiable fue combinar ejecución, juez y mutación.
6. **La seguridad es un ciclo.** La segunda auditoría encontró tres riesgos que la primera había descrito o rozado sin cerrarlos.

### 6.4 Trabajo futuro

1. Repetir la calibración con los tres integrantes y más casos, después de acordar ejemplos de cada puntaje.
2. Ejecutar unitarias, arquitectura, contratos y mutación en integración continua: hoy dependen de que alguien las corra.
3. Agregar límite de tasa y una CSP con *nonce* antes de un despliegue público.
4. Implementar el circuit breaker y la ingesta en vivo.

### 6.5 Conclusión

Siembra Futuro llega a `v1.0.0` con un motor determinista protegido por mutación, 38 ataques rechazados, rendimiento medido y un método repetible para decidir qué código de la IA se integra. Lo más valioso del entregable no fue llegar a verde, sino descubrir cuáles de nuestros verdes no significaban nada y corregirlos.
