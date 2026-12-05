# IMP-06 — Módulo `asistente-normativo`: RAG con Gemini y modo extractivo (RF-06)

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | RF-06, ADR-005, NFR-06 (propuesto) |
| Depende de | IMP-03, IMP-04, DIS-01 |

## Descripción
Puerto `ExplicadorNormativo` con adaptadores `GeminiRagExplicador` (SHOULD), `ExtractivoExplicador` (MUST, búsqueda de texto completo en PostgreSQL, sin API key) y `FakeExplicador` (pruebas). Indexación de documentos oficiales en `fragmento_normativo`. Ver [arquitectura.md](../arquitectura.md) §4.

## Criterios de aceptación
- [ ] Modo extractivo devuelve fragmento oficial + `citaLiteral` + `referenciaNormativa` sin API key
- [ ] Modo Gemini: `citaLiteral` verificada textualmente contra un fragmento recuperado; si no, cae al modo extractivo
- [ ] Timeout `RAG_TIMEOUT_MS` → `degradado: true` + `referenciaNormativa`
- [ ] El `estado` de la respuesta es siempre el del motor
- [ ] La petición a Gemini no contiene datos del perfil (prueba que inspecciona el payload)
- [ ] Sin `GEMINI_API_KEY` el sistema arranca en modo extractivo

## Tareas
- [ ] Script de indexación (`npm run rag:index`) con los documentos oficiales del E1
- [ ] Adaptador extractivo
- [ ] Adaptador Gemini con `@google/genai`, temperatura 0 y salida JSON validada
- [ ] (SHOULD) Servidor MCP mínimo de solo lectura

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
