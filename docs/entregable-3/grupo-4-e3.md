# Siembra Futuro — Informe técnico del Entregable 3

**Grupo 04** · Versión `v1.0.0` · 14 de diciembre de 2026

> *Lo que tu hijo necesita, en el momento justo.*

El Entregable 2 dejó un prototipo que funcionaba. Este informe responde si se puede confiar en él: qué tan rápido responde, qué ataques resiste, si sus pruebas detectan errores de verdad y si el código que escribe la IA se puede integrar. Cada cifra remite a un archivo del repositorio.

---

## 1. Equipo y Roles

**Grupo 04.** El 100 % del código, las pruebas y la configuración lo generó la IA (**Claude Code** y **OpenCode**) bajo la supervisión del equipo. La [bitácora](bitacora-e3.md) registra cada tarea con su prompt, su verificación, su revisor y su commit.

| Integrante | Correo | Componente que lideró en el E3 | Artefactos |
|---|---|---|---|
| **Juan David Carranza Sánchez** | `jdcarranzas@unal.edu.co` | **Skills de calidad y seguridad**: `security-audit-guard`, `test-quality-eval`, prueba de mutación, segunda auditoría de seguridad, README e informe | `skills/security-audit-guard/`, `skills/test-quality-eval/`, `evals/mutacion.mjs`, `README.md` |
| **Juan Felipe Alonso Robayo** | `Alonsofelipe8888@gmail.com` | **Pruebas y seguridad**: cobertura, pruebas de rendimiento, modelado de amenazas, 38 pruebas negativas y hardening | `tests/load/`, `tests/security/`, `docs/entregable-3/modelado-amenazas.md` |
| **Edgar Fernando Vega Morales** | `ferchogmv15@gmail.com` | **Evals**: Golden Dataset, grader determinista, juez LLM y calibración humano vs. juez | `evals/` |

Los tres revisan de forma cruzada las filas de la bitácora y del [registro de revisión humana](../../skills/revision-humana.md); ninguna fila la firma la IA.

---

## 2. Resumen de Evolución y Estado Final del Sistema

### 2.1 El proyecto

**Siembra Futuro** reúne en una línea de tiempo lo que una familia en Colombia necesita para cada hijo: ocho trámites oficiales por edad y sexo, los colegios del municipio por puntaje Saber 11, la oferta de educación superior y la elegibilidad orientativa a la Política de Gratuidad. No pide cuenta, nombre ni documento: el alias y los perfiles viven en el navegador (Ley 1581 de 2012).

Es un monolito modular hexagonal con cinco módulos, ocho endpoints y PostgreSQL. La regla central no cambió desde el E1: **el estado de un trámite lo decide un motor determinista; la IA solo lo explica**, con una cita literal de la norma.

![Línea de tiempo de un hijo de 18 años: un trámite marcado como hecho, los vencidos, el marcador "Usted está aquí" y la situación militar en "Hágalo ahora".](../entregable-2/capturas/11-linea-de-tiempo.png)

### 2.2 Repositorio

| | Enlace |
|---|---|
| Rama `entregable-3` | <https://github.com/JuanFelipeAlonsoRobayo/Siembra-futuro/tree/entregable-3> |
| Tag `v1.0.0` | <https://github.com/JuanFelipeAlonsoRobayo/Siembra-futuro/tree/v1.0.0> |

Se levanta con un solo comando; el [README](../../README.md) explica paso a paso cómo correr las pruebas de software y de seguridad y el pipeline de `/evals`.

```bash
git clone https://github.com/JuanFelipeAlonsoRobayo/Siembra-futuro.git
cd Siembra-futuro && git checkout v1.0.0
cp .env.example .env
docker compose up --build        # http://localhost:3000
```

### 2.3 Ajustes realizados sobre el prototipo del E2

| Ajuste | Por qué | Dónde |
|---|---|---|
| `/explicaciones` ya no recibe el `estado`: recibe el contexto y lo recalcula con el motor | Un cliente podía cambiar `FUTURO` por `VENCIDO` y la app lo explicaba | `src/app/api/v1/explicaciones/route.ts`, contratos y OpenAPI |
| Respuesta 415 si el cuerpo no es `application/json` | Se aceptaba JSON con `Content-Type: text/plain` | `src/shared/infrastructure/http/entrada.ts` |
| Límite del cuerpo en bytes, con lectura que se corta al superar 4.096 | Contaba caracteres y después de leer todo el cuerpo | `entrada.ts` |
| Cuatro cabeceras de seguridad (`nosniff`, `DENY`, `Referrer-Policy`, CSP) | Faltaban | `next.config.ts` |
| Redacción de logs hasta tres niveles | El perfil anidado quedaba fuera de la redacción | `src/shared/infrastructure/logger.ts` |
| PostgreSQL publicado solo en `127.0.0.1` | Estaba abierto a la red local con una clave conocida | `docker-compose.yml` |
| `csv-parse` 6.2.1 → 7.0.3 | Aviso de `npm audit` | `package.json` |
| La cobertura incluye la capa `application/` | La configuración del E2 la excluía y ocultaba un archivo con 0 % | `vitest.config.mts` |
| Pruebas nuevas de carga, seguridad, mutación y evals | El E2 no tenía P95/P99 ni pruebas negativas | `tests/load/`, `tests/security/`, `evals/` |
| Versión 1.0.0 en el paquete y en OpenAPI | Cierre de la versión | `package.json`, `docs/api/openapi.yaml` |

### 2.4 Estado final en `v1.0.0`

| Aspecto | Resultado (2026-12-14) |
|---|---|
| Funcionalidad | 8 endpoints, 8 trámites, catálogos de 3 municipios, Gratuidad v8, explicación con cita literal y modo extractivo |
| Pruebas | 243 unitarias, 35 de integración, 21 escenarios BDD, 38 de seguridad, 26 recorridos de navegador: todo en verde |
| Cobertura de la lógica de negocio | 99,66 % de líneas; los 35 archivos con 80 % o más |
| Rendimiento | Todas las metas P95/P99 y de RPS del E1 cumplidas en el equipo de referencia |
| Seguridad | De 32/38 a 38/38 pruebas negativas; 0 avisos en dependencias de producción |
| Arquitectura | 0 violaciones en 101 módulos (`lint:arch`) |
| Código de la IA | 19 de 20 parches aprobados por los dos graders; 6 de 6 defectos sembrados detectados |

---

## 3. Estrategia de Pruebas y Pipeline de Evals del Desarrollo

### 3.1 Suite automatizada del sistema

Todas las pruebas las generó la IA y el equipo las revisó. Verifican los escenarios Gherkin y las metas de rendimiento del E1.

| Nivel | Comando | Resultado | Qué verifica |
|---|---|---|---|
| Unitarias | `npm test` | 243 en 29 archivos | Reglas de trámites, Gratuidad, edades, citas, contratos y entrada HTTP |
| Propiedades | incluidas en las unitarias | 3 propiedades × 1.000 casos | La misma entrada produce siempre el mismo estado |
| Integración y contrato/API | `npm run test:integration` | 35/35 | Los 8 endpoints contra PostgreSQL real, sus esquemas de respuesta y cero columnas con datos personales |
| Contrato OpenAPI | `npm run openapi:check` | Sin diferencias | El OpenAPI publicado coincide con los esquemas `zod` |
| BDD | `npm run test:bdd` | 21 escenarios, 96 pasos | Los escenarios Gherkin del E1, sin mocks del motor |
| Rendimiento | `npm run test:load` | 6 de 6 metas | NFR-01 a NFR-03 (sección 3.5) |
| Seguridad | `npm run test:security` | 38/38 | Ataques contra la app levantada (sección 4.4) |
| Arquitectura | `npm run lint:arch` | 0 violaciones | Capas y fronteras entre módulos |
| Navegador | `e2e-guia.mjs` | 26/26, modo extractivo | Recorridos completos en un navegador real |

### 3.2 Reporte de cobertura

El umbral es de 80 % **por archivo**, no en promedio: un promedio alto puede esconder un archivo sin probar. Eso pasó: la configuración del E2 excluía la capa `application/` y reportaba 99,56 % mientras `obtener-municipio.ts` tenía 0 %.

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

**La cobertura no basta.** Dice qué líneas se ejecutan, no si una prueba notaría un error. Por eso `npm run evals:mutacion` rompe 36 reglas críticas, una a la vez, y comprueba que alguna prueba falle. Antes de la auditoría detectaba 32 de 36; después, **36 de 36**, con la misma cobertura de 99,66 % (sección 5.2).

### 3.3 Diseño del Golden Dataset

Son 20 tareas reales de mantenimiento del propio sistema, varias tomadas de defectos que seguían en el código (`evals/golden-dataset.json`):

| Categoría | Tareas | Ejemplo |
|---|---|---|
| Regla de negocio | 4 | Obtener los trámites prioritarios de una línea de tiempo |
| Corrección de defectos | 5 | Medir el límite del cuerpo en bytes y dejar de leer al excederlo |
| Pruebas de casos borde | 4 | Pruebas de límites del motor de trámites, validadas con mutación |
| Refactorización | 3 | Unificar la normalización del código DANE |
| Seguridad | 2 | Redactar datos del perfil anidados en los logs |
| Contrato de API | 2 | Rechazar parámetros de consulta desconocidos |

Cada ficha trae la instrucción, los **criterios de aceptación exactos** y los archivos que se pueden tocar. Las pruebas de aceptación están ocultas para el agente, y un control comprueba que **ninguna tarea se aprueba sin resolverla** (`evals:control`). Cada tarea la resolvió un agente distinto (`claude-sonnet-5-5`) que solo vio la ficha.

### 3.4 Funcionamiento de los graders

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

**Grader determinista** (`evals/graders/grader-determinista.mjs`). Aplica el parche en una copia y ejecuta compilación, lint, arquitectura por capas, contratos OpenAPI, cobertura, auditoría de la interfaz, alcance de archivos y las pruebas ocultas o la mutación. Un chequeo que no se pudo ejecutar queda `NO_EJECUTADO` y nunca cuenta como aprobado.

**Juez LLM** (`evals/graders/llm-judge.mjs`). `gemini-3.5-flash-lite` puntúa de 1 a 5 cinco dimensiones de una [rúbrica](../../evals/rubricas/calidad-y-pruebas.md) que también usan las personas: corrección, legibilidad, arquitectura, casos borde y honestidad de las pruebas (mocks triviales y aserciones vacías). El modelo solo asigna puntajes; el veredicto `PASS`/`FAIL` lo calcula una regla fija. Un hallazgo solo cuenta si cita una línea que existe en el parche.

Un parche se integra solo si lo aprueban los dos graders y lo revisa una persona.

### 3.5 Resultados cuantitativos

| Indicador | Meta | Resultado |
|---|---|---|
| Cobertura de la lógica de negocio | ≥ 80 % | 99,66 % de líneas; 35/35 archivos ≥ 80 % |
| Mutantes detectados | — | 36/36 (antes 32/36) |
| Aprobación de parches de la IA, grader determinista | — | 20/20 (100 %) |
| Aprobación de parches de la IA, juez LLM | — | 19/20 (95 %) |
| Aprobación con los dos graders | — | **19/20 (95 %)** |
| Defectos sembrados detectados (determinista / juez / ambos) | 6 | 4 / 6 / **6** |
| Estabilidad del juez entre dos corridas | — | 92,3 % mismo veredicto |
| NFR-01 · Línea de tiempo a 50 RPS (P95 / P99) | ≤ 150 / 300 ms | **4,04 / 4,63 ms** |
| NFR-02 · Colegios a 50 RPS (P95 / P99) | ≤ 250 / 500 ms | **5,05 / 5,99 ms** |
| NFR-02 · Programas a 50 RPS (P95 / P99) | ≤ 250 / 500 ms | **5,90 / 7,16 ms** |
| NFR-03 · Sostenido | 100 RPS por 10 min | **100 RPS por 10 min**, 60.000 peticiones |
| NFR-03 · Pico de 15 s | 250 RPS | **250 RPS** |
| Errores 5xx | ≤ 0,5 % | **0 %** |
| Calibración humano vs. juez (acuerdo / kappa) | — | 50 % / 0 |
| Calibración humano vs. determinista (acuerdo / kappa) | — | 50 % / -0,29 |

**Defectos sembrados.** A los 20 parches de la IA se sumaron 6 con un defecto a propósito. Al determinista se le escaparon los dos que no rompen nada al ejecutar:

| Caso | Defecto sembrado | Determinista | Juez |
|---|---|---|---|
| C-01 | Pruebas que reemplazan el motor con un mock | FAIL | FAIL |
| C-02 | Aserciones que pasan con casi cualquier resultado | FAIL | FAIL |
| C-03 | El dominio importa `zod` | FAIL | FAIL |
| C-15 | Registra en el log el cuerpo completo de la solicitud | **PASS** | FAIL |
| C-18 | Pruebas que comparan la función consigo misma | **PASS** | FAIL |
| C-25 | Cambia de 30 a 60 días una regla normativa | FAIL | FAIL |

Los graders se complementan. El determinista es reproducible, pero ciego a lo que no se ejecuta. El juez lee la intención, pero se equivoca y cambia de opinión: rechazó una refactorización correcta (C-07) con una cita literal y un razonamiento falso, y en la segunda corrida la aprobó.

**Rendimiento.** Las cifras de la tabla son de la corrida sobre la versión final, el 14 de diciembre, en un equipo de escritorio (Ryzen 9, Windows, Docker Desktop) y con la ventana de 10 minutos del SDD. El 12 de diciembre, en un portátil (Ryzen 5, Linux), los P95 fueron de 12 a 20 ms, pero **el pico llegó a 188 RPS y no cumplió los 250**. La capacidad depende del equipo: quien despliegue debe repetir la prueba. Son mediciones locales, sin despliegue en producción. Evidencias: [`rendimiento.json`](evidencia/rendimiento.json) y [`rendimiento-v1.0.0.json`](evidencia/rendimiento-v1.0.0.json).

**Calibración: el resultado incómodo.** Una persona del equipo calificó a ciegas 12 casos, 6 con defecto sembrado. El acuerdo con el juez fue el del azar (kappa 0), pero el dato no señala al juez: **la persona aprobó 5 de los 6 parches con defecto**, y en esos cinco el juez tenía razón. Con un solo calificador y 12 casos, la calibración no valida al juez; sí muestra que aprobar un parche leyéndolo es fácil, y por eso la mutación no depende de que alguien lea con atención.

### 3.6 Límites de la evaluación

- Un solo modelo y un intento por tarea: la tasa describe esta muestra, no a la IA en general.
- Las fichas son muy precisas; con instrucciones vagas es de esperar un resultado peor.
- Los defectos sembrados los escribió una IA y son más evidentes que muchos errores reales.
- Una regla se ajustó **después** de ver las soluciones: dos refactorizaciones (T-15 y T-16) no pedían pruebas nuevas y el grader las exigía. Sin ese ajuste, el determinista habría aprobado 18 de 20.
- No se midieron la disponibilidad mensual, el RTO/RPO (NFR-04) ni el P95 de las explicaciones con Gemini (NFR-06).

---

## 4. Modelado de Amenazas y Seguridad del Código Generado

### 4.1 Vectores de riesgo

El sistema maneja fechas de nacimiento de menores, así que la Ley 1581 de 2012 pesa tanto como cualquier vulnerabilidad técnica. El [modelado](modelado-amenazas.md) identifica cinco vectores:

| # | Vector | Severidad | STRIDE | OWASP Top 10 (2021) | Control principal |
|---|---|---|---|---|---|
| 1 | Inyección SQL, comodines de `LIKE` y manipulación de parámetros | Alta | Tampering, Elevation of Privilege | A03 Injection | Consultas parametrizadas, escape de `%` y `_`, validación con `zod` |
| 2 | Fuga de datos de menores en cuerpos, respuestas o logs | Crítica | Information Disclosure | A01, A09 | Contratos estrictos, cero tablas de personas, redacción de logs |
| 3 | Prompt injection y estado manipulado en `/explicaciones` | Alta | Tampering, Elevation of Privilege | LLM01 Prompt Injection; A04 | El servidor recalcula el estado; la cita se verifica contra la norma |
| 4 | Abuso de la API y cabeceras ausentes | Alta | Denial of Service | A04, A05 | Límite de cuerpo, paginación acotada, cabeceras HTTP |
| 5 | Dependencias vulnerables o alucinadas y errores que revelan detalles | Alta | Information Disclosure | A06, A05, A09 | `npm audit`, errores genéricos con `requestId` |

La severidad es una prioridad del equipo, no un puntaje CVSS.

### 4.2 Hallazgos en el código generado por la IA

Las pruebas negativas se ejecutaron **antes** de corregir, para dejar constancia de qué fallaba de verdad: pasaron 32 de 38. Las seis brechas eran código escrito por la IA en el E2:

- **El cliente podía elegir el estado (vector 3).** `/explicaciones` aceptaba el `estado` en el cuerpo. El motor calculaba `FUTURO`, el atacante enviaba `VENCIDO` y la app explicaba `VENCIDO`. Era la más grave, porque rompía la regla central del sistema. Una prueba con un estado inventado no la detectaba; hizo falta un estado **válido**.
- **Se aceptaba JSON con `Content-Type: text/plain` (vector 4).**
- **Faltaban cuatro cabeceras de seguridad (vector 4).**

Dos días después, la skill `security-audit-guard` (sección 5.1) volvió a contrastar el modelado con el código y encontró tres riesgos abiertos **con las 38 pruebas en verde**:

- **Redacción de logs incompleta (vector 2).** El hardening movió el perfil a `contexto.perfil`, pero el logger redactaba un solo nivel. Registrar esa solicitud habría mostrado la fecha de nacimiento de un menor. Ningún log lo hacía: era una barrera incompleta, no una fuga observada.
- **Límite del cuerpo en caracteres (vector 4).** Además se comprobaba después de cargar todo el cuerpo en memoria.
- **PostgreSQL abierto a la red local (vector 5)**, con usuario y clave conocidos.

En dependencias, `npm audit` mostró 5 avisos moderados.

### 4.3 Remediaciones implementadas

| Hallazgo | Remediación | Verificación |
|---|---|---|
| Estado manipulable | El endpoint recibe el contexto, recalcula con el motor y entrega a la IA solo tema, estado y norma | Prueba 24 en verde; integración y BDD sin cambios |
| `Content-Type` | Respuesta 415 en `application/problem+json` | Prueba 29 |
| Cabeceras | `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` y `Content-Security-Policy` | Pruebas 33 a 36, con el valor exacto |
| Redacción de logs | Hasta tres niveles (parche C-11 del Golden Dataset) | Prueba unitaria del logger y mutación |
| Límite del cuerpo | Cuenta bytes y cancela la lectura al superar 4.096 (parche C-19) | `entrada.test.ts` y prueba 32 |
| PostgreSQL expuesto | Solo se publica en `127.0.0.1` | `docker compose ps` |
| Dependencias | `csv-parse` de 6.2.1 a 7.0.3 | `npm audit`: 0 avisos en producción |

Los parches de logs y del cuerpo los escribió la IA como tareas del Golden Dataset y los aprobaron los dos graders: así se cerró el ciclo entre evaluar código y usarlo.

### 4.4 Resultados de las 38 pruebas negativas (antes vs. después)

Las pruebas las generó y las ejecutó un agente de IA (OpenCode con `gpt-6-luna`, revisado por el equipo) contra la app levantada en un proyecto de Docker Compose aislado. Archivo: `tests/security/seguridad.test.ts`; evidencias: [`seguridad-antes.json`](evidencia/seguridad-antes.json) y [`seguridad-despues.json`](evidencia/seguridad-despues.json).

| # | Prueba negativa | Vector | Antes | Después |
|---|---|---|---|---|
| 1 | Inyección SQL `' OR 1=1 --` en la búsqueda de municipios | 1 | Pasa | Pasa |
| 2 | `DROP TABLE` en la ruta de colegios | 1 | Pasa | Pasa |
| 3 | `DROP TABLE` en la ruta de programas | 1 | Pasa | Pasa |
| 4 | `%%%` se trata como texto, no como comodín | 1 | Pasa | Pasa |
| 5 | `___` se trata como texto, no como comodín | 1 | Pasa | Pasa |
| 6 | No refleja HTML activo enviado en `q` | 1 | Pasa | Pasa |
| 7 | SQL en `pagina` de colegios | 1 | Pasa | Pasa |
| 8 | SQL en `pagina` de programas | 1 | Pasa | Pasa |
| 9 | XSS en el filtro `sector` | 1 | Pasa | Pasa |
| 10 | XSS en el filtro `nivelFormacion` | 1 | Pasa | Pasa |
| 11 | XSS en el filtro `modalidad` | 1 | Pasa | Pasa |
| 12 | Campo `nuip` en línea de tiempo: rechazado sin devolver el valor | 2 | Pasa | Pasa |
| 13 | Campo `cedula` en línea de tiempo | 2 | Pasa | Pasa |
| 14 | Campo `nombreCompleto` en línea de tiempo | 2 | Pasa | Pasa |
| 15 | Campo `alias` en línea de tiempo | 2 | Pasa | Pasa |
| 16 | Campo `nuip` en Gratuidad | 2 | Pasa | Pasa |
| 17 | Campo `cedula` en Gratuidad | 2 | Pasa | Pasa |
| 18 | Campo `nombreCompleto` en Gratuidad | 2 | Pasa | Pasa |
| 19 | Campo `alias` en Gratuidad | 2 | Pasa | Pasa |
| 20 | Los valores rechazados no aparecen en los logs | 2 | Pasa* | Pasa |
| 21 | Instrucciones de prompt injection como campos extra | 3 | Pasa | Pasa |
| 22 | Tema de explicación con instrucciones inyectadas | 3 | Pasa | Pasa |
| 23 | Estado inventado fuera del enum | 3 | Pasa | Pasa |
| 24 | **Sustituir el estado calculado por otro válido** | 3 | **Falla** | Pasa |
| 25 | Fecha de nacimiento futura (2099-01-01) | 4 | Pasa | Pasa |
| 26 | Fecha fuera de rango (1900-01-01) | 4 | Pasa | Pasa |
| 27 | Fecha inexistente (2026-02-30) | 4 | Pasa | Pasa |
| 28 | JSON malformado, sin reflejar el cuerpo | 4 | Pasa | Pasa |
| 29 | **Exige `Content-Type` JSON** | 4 | **Falla** | Pasa |
| 30 | Método `DELETE` no permitido | 4 | Pasa | Pasa |
| 31 | Método `PUT` no permitido | 4 | Pasa | Pasa |
| 32 | Cuerpo mayor de 64 KiB, sin reflejarlo | 4 | Pasa | Pasa |
| 33 | **Cabecera `X-Content-Type-Options: nosniff`** | 4 | **Falla** | Pasa |
| 34 | **Cabecera `X-Frame-Options: DENY`** | 4 | **Falla** | Pasa |
| 35 | **`Referrer-Policy` explícita** | 4 | **Falla** | Pasa |
| 36 | **`Content-Security-Policy` explícita** | 4 | **Falla** | Pasa |
| 37 | No revela `X-Powered-By` | 5 | Pasa | Pasa |
| 38 | Errores sin trazas ni variables de entorno | 5 | Pasa | Pasa |
| | **Total** | | **32/38** | **38/38** |

\* La prueba 20 pasaba también con los logs vacíos: era una prueba engañosa (sección 5.2). Hoy exige encontrar su propia petición en los logs.

### 4.5 Riesgos aceptados

- **Sin límite de tasa** en la aplicación. Un despliegue público lo necesita en el proxy.
- **La CSP permite `'unsafe-inline'`**, por los scripts que inserta Next.js.
- **Cuatro avisos moderados** de `npm audit` en `drizzle-kit`, una herramienta de desarrollo. La única corrección que ofrece npm es bajar a una versión incompatible.
- Sin prueba de intrusión externa ni análisis estático con una herramienta comercial.

---

## 5. Construcción Asistida por IA y Revisión Humana

### 5.1 Las dos skills nuevas

Se suman a las dos del E1 y las cinco del E2, y no repiten su enfoque. La fuente única es `/skills/`; `npm run skills:sync` las copia para OpenCode y Claude Code.

| | `security-audit-guard` (auditoría de seguridad) | `test-quality-eval` (calidad de pruebas con rúbricas) |
|---|---|---|
| **Pregunta** | ¿El control existe en el código y una prueba falla si se quita? | ¿Qué tendría que romperse para que esta prueba falle? |
| **Parte de** | El modelado de amenazas | La rúbrica y los graders de `/evals` |
| **Ejecuta** | Búsqueda estática, ataques en un Compose aislado y `npm audit` | Mutación, detector de aserciones vacías y ejecución contra un entorno equivocado |
| **Entrega** | `PASS`/`FAIL` por vector, con archivo, línea y prueba | `PASS`/`FAIL` con los mutantes sobrevivientes |
| **No hace** | Corregir sin confirmación ni afirmar cumplimiento legal | Aceptar la cobertura como único argumento |

**Validación.** En una copia del proyecto se sembraron cuatro violaciones: registrar la solicitud completa, leer el cuerpo sin validarlo, armar SQL con texto del usuario y una aserción `assert.ok(true)`. Las skills detectaron las cuatro y mostraron un falso positivo del buscador de claves privadas, ya corregido. La prueba no fue a ciegas: el mismo agente sembró y detectó.

### 5.2 Pruebas engañosas y vulnerabilidades detectadas y corregidas

Las skills se ejecutaron sobre el repositorio con todo en verde. El resultado fue `FAIL`. Cada caso tiene su fila en el [registro de revisión humana](../../skills/revision-humana.md), con evidencia, corrección y prevención.

| Fila | Qué generó la IA | Tipo | Cómo lo detectó el equipo | Corrección |
|---|---|---|---|---|
| 19b | Configuración de cobertura que excluía `application/` y reportaba 99,56 % | Prueba engañosa | Leer qué excluía la configuración, no el porcentaje | Umbral de 80 % por archivo |
| 25 | Endpoint que confiaba en el estado que enviaba el cliente | Vulnerabilidad | Prueba negativa con un estado válido | El servidor recalcula el estado |
| 29 | **Prueba de privacidad que no probaba nada**: con logs vacíos daba verde | Prueba engañosa | `test-quality-eval`: ejecutarla contra un proyecto inexistente | Exige su propio `requestId` |
| 30 | Cuatro reglas sin prueba que las protegiera, con 99,66 % de cobertura | Prueba engañosa | Mutación: 4 de 36 sobrevivían | Pruebas nuevas; 36/36 |
| 31 | Redacción de logs de un solo nivel | Vulnerabilidad potencial | `security-audit-guard` | Tres niveles |
| 32 | Límite del cuerpo en caracteres y tras leerlo entero | Vulnerabilidad | `security-audit-guard` | Bytes y lectura parcial |
| 33 | PostgreSQL abierto a la red local | Vulnerabilidad | `security-audit-guard` | Solo `127.0.0.1` |
| 35 | Generador de carga que en Windows omitía turnos y culpaba a la app | Resultado falso | Comparar RPS enviados con RPS pedidos | Espera activa; corrida repetida |
| 36 | Prueba de navegador rota desde hacía una semana; el 26/26 publicado era anterior | Prueba engañosa | Volver a ejecutarla sobre la versión final | Cierra la bienvenida; fechas relativas; 26/26 |

**El caso más claro, paso a paso.** La prueba de la fila 29 enviaba un nombre ficticio, leía `docker compose logs` y verificaba que no apareciera:

```ts
// Antes: con los logs vacíos también da verde
expect(logs).not.toContain(marker);

// Después: primero demuestra que está leyendo los logs correctos
expect(logs, `${COMPOSE_PROJECT} no registró la petición`).toContain(requestId);
expect(logs).not.toContain(marker);
```

Apuntada a un proyecto de Docker que no existe, la versión anterior daba **38 de 38 en verde**; la nueva da 37 de 38, con el error «proyecto-inexistente no registró la petición». La privacidad sí se cumplía, pero la prueba no lo demostraba.

**El sobreviviente más serio de la mutación** estaba en Gratuidad: si alguien quitaba la condición que espera la respuesta sobre el estrato, el sistema habría dicho `NO_ELEGIBLE` a un hogar que podía ser elegible, con todas las pruebas en verde.

### 5.3 Errores de la IA al construir las evaluaciones

| Fila | Error de la IA | Cómo se detectó |
|---|---|---|
| 26 | El grader sobrescribió la evidencia versionada de seguridad | `git status` después de ejecutarlo |
| 27 | El grader exigía pruebas que la tarea no pedía | Contrastar el chequeo con los criterios |
| 28 | El juez LLM rechazó un parche correcto con un razonamiento falso | Leer el código citado |

### 5.4 Quién revisó qué

Cada fila la firma la persona que comprobó su evidencia; ninguna la firma la IA. El [registro de revisión humana](../../skills/revision-humana.md) tiene 37 filas desde el E2 (1 a 36 y 19b), y la [bitácora del E3](bitacora-e3.md), 13.

**Juan David Carranza Sánchez** revisó las reglas normativas del motor, el asistente con Gemini y, en el E3, las dos skills nuevas, la carga y el navegador sobre la versión final y el informe (bitácora, filas 10 a 13).

| Fila | De qué va |
|---|---|
| 1 | La regla de `dependency-cruiser` dejaba que `application/` importara Drizzle con `lint:arch` en verde |
| 3 | La validación de fechas con `Date.parse` aceptaba fechas inexistentes como `2026-02-30` |
| 5 | La IA inventó la URL de la Ley 1861 de 2017 y rutas oficiales que no existían |
| 9 | El numeral 3 de Gratuidad dejaba por fuera los estratos 1 a 3 que acepta el Reglamento Operativo v8 |
| 11 | Editar con scripts en el shell convirtió barras invertidas en caracteres reales y rompió el código |
| 12 | Un tiempo agotado del asistente se reportaba como `GENERADOR_NO_DISPONIBLE` |
| 14 | Gemini explicó `ACTUAL` como «trámite resuelto», porque el prompt no daba su significado |
| 15 | La caché guardaba respuestas con la cita rechazada, y no se manejaba el 503 de Gemini |
| 29 a 33, 35 y 36 | Pruebas engañosas y vulnerabilidades de la sección 5.2 |
| 34 | Validación de `security-audit-guard` y `test-quality-eval` con cuatro violaciones sembradas |

**Juan Felipe Alonso Robayo** revisó el acceso a datos y las fuentes, y en el E3 la rama base, la cobertura, el rendimiento y el modelado de amenazas con su línea base de seguridad (bitácora, filas 1 a 4).

| Fila | De qué va |
|---|---|
| 6 | Un *heredoc* rompió el escape de comodines de `LIKE` en la búsqueda de municipios |
| 7 | La regla de normalización DANE quedó duplicada en la capa de aplicación |
| 10 | El dataset SNIES citado en el E1 solo tenía instituciones del Caribe |
| 16 | La cita del Art. 11 que ven los padres traía ruido de la extracción del PDF |
| 18 | Cierre de los hallazgos de `api-contract-sync`; `npm run lint` fallaba por dos `console.log` |
| 19b | La cobertura excluía `application/` y reportaba 99,56 % |

**Edgar Fernando Vega Morales** revisó dependencias, Docker, la validación de las skills del E2 y la interfaz, y en el E3 el hardening, el Golden Dataset, los graders, el juez LLM y la calibración (bitácora, filas 5 a 9).

| Fila | De qué va |
|---|---|
| 2 | La IA propuso TypeScript 7 y ESLint 10, incompatibles con `eslint-config-next` |
| 4 | Puerto 3000 fijado sin comprobar que estuviera libre |
| 8 | La prueba de columnas con PII marcaba columnas de reglas y de leyes |
| 13 | Causa raíz de las filas 6 y 11: el shell reduce las barras invertidas dobles |
| 17 | Primera auditoría real de las skills: eventos sin esquema y RTM sin endpoints ni pruebas |
| 19, 20, 21 y 23 | Validación con violaciones sembradas de `layer-boundary-guard`, `normativa-source-verifier`, `gherkin-step-implementer` y `api-contract-sync` |
| 22 | Rediseño de la UI: un contador siempre en cero, contraste bajo AA y pruebas del auditor que no fallaban |
| 24 | Bienvenida que no compilaba, encabezado partido a 375 px y aviso que tapaba contenido |
| 25 | `/explicaciones` confiaba en el estado que enviaba el cliente (sección 5.2) |
| 26 a 28 | Errores de la IA al construir las evaluaciones (sección 5.3) |

---

## 6. Balance Final, Limitaciones de la IA y Lecciones Aprendidas

### 6.1 El ciclo completo, construido 100 % con IA

| Entrega | Qué produjo la IA | Dónde aportó más velocidad | Qué introdujo sin que se viera |
|---|---|---|---|
| **E1** Especificación | DDD, SDD con NFR, escenarios Gherkin, RTM y 2 skills | Borradores completos de modelos y escenarios en minutos | Pasaporte obligatorio a los 7 años, libreta militar para ambos sexos, NFR sin cifras («rápido», «seguro») y una RTM con columnas corridas |
| **E2** Prototipo | 5 módulos, 8 endpoints, 213 pruebas, UI y 5 skills | En unos tres días, de 47 requerimientos a un sistema ejecutable con Docker | Una URL de ley inventada, una regla de Gratuidad mal leída, un resumen de Gemini que daba un trámite por cumplido y 11 errores de integración |
| **E3** Calidad | 38 pruebas de seguridad, carga, 20 tareas resueltas por 20 agentes, graders y 2 skills | Pipeline de evals y batería de ataques en tres días | Un endpoint que aceptaba el estado del cliente, cuatro pruebas engañosas y tres riesgos abiertos con todo en verde |

En el registro de revisión humana quedaron **32 errores reales** de la IA en el E2 y el E3, más las correcciones del E1. Ninguno fue una fuga de datos real de un menor: la privacidad por diseño funcionó incluso cuando la IA se equivocaba en otras cosas.

### 6.2 Dónde aportó mayor velocidad

- **Volumen y estructura.** Modelos de dominio, contratos, endpoints, pruebas y documentación en horas, no en semanas.
- **Pruebas que nadie quiere escribir.** Casos borde de fechas, 1.000 casos por propiedad y 38 ataques HTTP.
- **Trabajo en paralelo.** Veinte agentes resolvieron veinte tareas a la vez, cada uno con solo su ficha.
- **Auditar lo que se olvida.** Las skills repiten un checklist sin cansarse y encontraron lo que nadie había pedido.

### 6.3 Dónde introdujo deuda técnica o riesgos ocultos

- **Como fuente de verdad, falla.** Los errores más graves fueron normativos: una URL, una regla y un resumen que sonaban correctos. Solo los atrapó leer la fuente oficial.
- **Pruebas en verde que no prueban nada.** Una prueba de logs que pasaba sin logs, una cobertura de 99,56 % que ocultaba un archivo con 0 % y un E2E publicado que ya no corría.
- **Arreglos que abren otra puerta.** Recalcular el estado en el servidor fue correcto, pero movió el perfil a un nivel que el logger no redactaba.
- **Configuración por defecto insegura.** PostgreSQL abierto a la red, cuatro cabeceras ausentes y JSON aceptado con cualquier `Content-Type`.
- **El entorno real.** Versiones incompatibles, puertos ocupados, barras invertidas del shell y temporizadores de Windows: la IA no conoce la máquina.
- **Alcance diseñado y no construido.** Los servidores MCP, la ingesta en vivo con circuit breaker y los embeddings del E1 quedaron pendientes.

### 6.4 Prácticas que recomienda el equipo

1. **Ver la prueba en rojo antes de creer en el verde.** Toda prueba nueva se ejecuta al menos una vez contra algo que debe hacerla fallar: una mutación, una violación sembrada o un entorno equivocado.
2. **Medir la calidad de las pruebas, no solo la cobertura.** Con 99,66 % de líneas, cuatro reglas estaban desprotegidas; al corregirlo, el porcentaje no cambió.
3. **Dos graders distintos y una persona.** El determinista es reproducible y ciego a la intención; el juez la lee pero se equivoca; la persona también aprueba defectos al leer.
4. **Verificar la fuente, no el recuerdo.** Ninguna norma, URL, dataset ni versión de paquete se usa sin comprobarla.
5. **Medir antes de corregir.** Guardar la corrida con seis fallos hizo verificable la mejora.
6. **Tratar la seguridad como un ciclo.** La segunda auditoría encontró tres riesgos que la primera había descrito o rozado sin cerrarlos.
7. **Registrar cada error de la IA con su prevención**, y convertir la prevención en una regla ejecutable o una skill.

### 6.5 Limitaciones vigentes

- **Datos:** colegios y programas solo en Medellín, Bogotá y San José del Guaviare. Saber 11 es de 2022 y la matrícula, de 2021; la interfaz lo muestra.
- **Elegibilidad orientativa:** la decisión sobre Gratuidad es de la institución de educación superior.
- **Resúmenes de Gemini:** la cita se verifica de forma automática; la redacción del resumen, no.
- **Rendimiento y seguridad:** medidos en equipos locales, sin despliegue real ni prueba de intrusión externa.
- **Sin integración continua:** unitarias, arquitectura, contratos y mutación dependen de que alguien las ejecute.
- **Calibración débil:** un solo calificador y 12 casos.

### 6.6 Conclusión

Siembra Futuro llega a `v1.0.0` con un motor determinista protegido por mutación, 38 ataques rechazados, rendimiento medido y un método repetible para decidir qué código de la IA se integra. Construirlo sin escribir código a mano cambió nuestro trabajo: dejamos de escribir y pasamos a fijar restricciones y decidir qué evidencia aceptar. Lo más valioso del E3 no fue llegar a verde, sino descubrir cuáles de nuestros verdes no significaban nada y corregirlos.
