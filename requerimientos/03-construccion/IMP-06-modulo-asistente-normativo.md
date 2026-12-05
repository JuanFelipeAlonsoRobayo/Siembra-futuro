# IMP-06 — Módulo `asistente-normativo`: RAG con Gemini y modo extractivo (RF-06)

| Campo | Valor |
|---|---|
| Estado | 🟡 MUST completo (Gemini probado con la API real; MCP: SHOULD pendiente) |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | RF-06, ADR-005, NFR-06 (propuesto) |
| Depende de | IMP-03, IMP-04, DIS-01 |

## Descripción
Puerto `ExplicadorNormativo` con adaptadores `GeminiRagExplicador` (SHOULD), `ExtractivoExplicador` (MUST, búsqueda de texto completo en PostgreSQL, sin API key) y `FakeExplicador` (pruebas). Indexación de documentos oficiales en `fragmento_normativo`. Ver [arquitectura.md](../arquitectura.md) §4.

## Criterios de aceptación
- [x] Modo extractivo devuelve fragmento oficial + `citaLiteral` + `referenciaNormativa` sin API key
- [x] Modo Gemini: `citaLiteral` verificada textualmente contra un fragmento recuperado; si no, cae al modo extractivo
- [x] Timeout `RAG_TIMEOUT_MS` → `degradado: true` + `referenciaNormativa`
- [x] El `estado` de la respuesta es siempre el del motor
- [x] La petición a Gemini no contiene datos del perfil (prueba que inspecciona el payload)
- [x] Sin `GEMINI_API_KEY` el sistema arranca en modo extractivo

## Tareas
- [x] Script de indexación (`npm run rag:index`) con los documentos oficiales del E1
- [x] Adaptador extractivo
- [x] Adaptador Gemini con `@google/genai`, temperatura 0 y salida JSON validada
- [ ] (SHOULD) Servidor MCP mínimo de solo lectura

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:

## Evidencia (2026-12-05)
- Corpus oficial en `data/normativa/` (Decreto Ley 1260/1970, Decreto 64/2020, Ley 1861/2017, Reglamento de Gratuidad v8), descargado con `npm run rag:descargar` e indexado por artículos con `npm run rag:index` (incluido en `db:setup`): 284 fragmentos (el PDF de Gratuidad se extrae con `pdftotext -raw` desde el 2026-12-05, revision-humana.md #16).
- Modo extractivo: búsqueda de texto completo (`tsvector` `spanish`) restringida al documento del tema y priorizando el artículo que fundamenta la regla. 5 de los 6 temas con norma descargable devuelven la cita literal; PAI, Saber 11 y cédula devuelven `degradado: true` + `SIN_TEXTO_INDEXADO` con el enlace oficial.
- Guardia: el estado se copia del motor y la respuesta se congela; una cita del generador que no aparece en los fragmentos se descarta (`CITA_NO_VERIFICADA`); timeout → `TIEMPO_AGOTADO` con la cita extractiva. 13 pruebas (`tests/unit/asistente-normativo/`, `tests/integration/explicaciones.test.ts`), incluida la del payload del generador (solo `tema`, `nombreTema`, `estado`, `fragmentos`).
- Mutación manual: desactivar la verificación de cita literal → 2 pruebas fallan.
- Adaptador `GeneradorGemini` (`@google/genai` 3.7, temperatura 0, `responseJsonSchema`, `abortSignal`): probado contra la API real el 2026-12-05 con `gemini-3.5-flash-lite` (prueba manual: los 6 temas con texto indexado × sus 3 estados = 18 llamadas):
  - Latencia 0,8–1,5 s por explicación, dentro de `RAG_TIMEOUT_MS = 3000`.
  - Todas las citas devueltas por Gemini pasaron la guardia de cita literal; ningún estado cambió.
  - Defecto encontrado y corregido: el modelo leía `ACTUAL` como "está al día" (revision-humana.md #14). El prompt ahora incluye el significado fijo de cada estado (`SIGNIFICADO_ESTADO`) y una prueba unitaria lo verifica.
  - El plan de la clave admite unas 9–10 llamadas por minuto; las demás responden HTTP 429 y la explicación se degrada a la cita extractiva (`GENERADOR_NO_DISPONIBLE`), como exige RF-06.
- Caché de explicaciones (`GeneradorConCache`, 2026-12-05): una instancia por proceso, clave SHA-256 de lo enviado al modelo (tema, estado, fragmentos; sin datos del perfil), máximo 200 entradas. No guarda errores (HTTP 429/503, tiempo agotado) ni citas que la guardia rechazaría; dos solicitudes simultáneas comparten una llamada. 8 pruebas unitarias; quitar el guardado rompe 6.
  - Medido contra la API real, 3 rondas de las 18 combinaciones tema × estado: ronda 1 → 18/18 con resumen de Gemini en 17,8 s; rondas 2 y 3 → 18/18 en 22 ms y 33 ms en total, sin llamar a Gemini. Estados intactos en las 54 respuestas.
  - El prompt ahora pide de 1 a 3 oraciones completas sin puntos suspensivos (revision-humana.md #15).
- Los embeddings quedan vacíos: la recuperación es léxica.
- Pendiente (SHOULD): servidor MCP de solo lectura.
- Observabilidad (2026-12-05): el evento `ExplicacionDegradada` incluye `causa` (`HTTP_429`, `HTTP_503`, `RESPUESTA_INVALIDA`, `OTRO`) cuando el generador falla; solo la categoría, nunca el mensaje del proveedor. En la prueba de la app identificó un `HTTP_503` de Gemini.
- Prueba de la app completa en navegador: 22/22 casos con Gemini y 22/22 en modo extractivo, documentados en `docs/entregable-2/guia-de-uso.md`.
