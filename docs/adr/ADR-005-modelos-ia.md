# ADR-005: Selección de modelos de IA — Gemini Flash + embeddings Gemini, con modo extractivo sin LLM

- **Estado**: Aceptado
- **Fecha**: 2026-12-05
- **Autores**: Equipo Siembra Futuro (Grupo 04)
- **Requerimientos**: ARQ-03, IMP-06, CAL-03, CAL-08 · **NFR**: NFR-01, NFR-04, NFR-05, NFR-06 (propuesto) · **RF**: RF-06

## Contexto
`RF-06` pide una `ExplicacionNormativa` en lenguaje claro con **cita literal** de la norma, sin alterar jamás los estados calculados por el motor determinista (ADR-002). Es el **único** punto del sistema que usa IA en tiempo de ejecución.

Restricciones:
- El equipo dispone de una **API key de Google Gemini** y no tiene presupuesto para otros proveedores.
- El prototipo debe funcionar y probarse **sin red y sin clave** (evaluación del curso, CI).
- Ley 1581 de 2012: ningún dato de un menor puede salir hacia un tercero.
- La explicación no puede retrasar la línea de tiempo (NFR-01).

## Alternativas consideradas
| Criterio | A. Gemini Flash + embeddings Gemini + modo extractivo | B. LLM grande (p. ej. Gemini Pro u otro proveedor premium) | C. Modelo local (Ollama, 7–8B) | D. Sin LLM (solo extractivo) |
|---|---|---|---|---|
| Latencia típica de explicación | Baja (modelo optimizado para velocidad) | Mayor | Alta en CPU de portátil | Muy baja (consulta SQL) |
| Costo | Capa gratuita / bajo | Mayor | Hardware propio | Cero |
| Calidad del lenguaje claro | Buena para resúmenes cortos | Mejor | Variable en español | Solo texto literal de la norma |
| Funciona sin red ni clave | Sí, cae al modo extractivo | No | Sí, pero imagen de varios GB | Sí |
| Datos enviados a terceros | Solo fragmentos públicos + estado | Igual que A | Ninguno | Ninguno |
| Encaja en docker-compose del curso | Sí | Sí | Pesado | Sí |

## Decisión
1. **Generación**: Gemini, familia **Flash**, vía SDK oficial `@google/genai`. El nombre exacto del modelo se configura en `GEMINI_MODEL` (se verifica en Google AI Studio al implementar; no se fija en el código).
   - `temperature: 0` y salida JSON validada con `zod` (`{ resumenClaro, citaLiteral, fragmentoId }`).
   - El prompt contiene solo: código del trámite o de la evaluación, su estado determinista y los fragmentos recuperados. **Nunca** `alias`, `fechaNacimiento`, `codigoDane` ni datos del perfil.
2. **Embeddings**: modelo de embeddings de Gemini (`GEMINI_EMBEDDING_MODEL`) con salida de **768 dimensiones**, calculados una sola vez al indexar (`npm run rag:index`) y una vez por consulta en modo Gemini.
3. **Modo extractivo (obligatorio)**: búsqueda de texto completo de PostgreSQL (`tsvector`, diccionario `spanish`) que devuelve el fragmento oficial completo como `citaLiteral`, sin resumen. Se activa si `EXPLICADOR_MODO=extractivo`, si falta `GEMINI_API_KEY` o como respaldo ante cualquier fallo del modo Gemini.
4. **Validación anti-alucinación**: la `citaLiteral` devuelta por Gemini debe aparecer **textualmente** (tras normalizar espacios) en el fragmento citado; si no, se descarta y se responde en modo extractivo.
5. **Guardia determinista**: el puerto `ExplicadorNormativo` recibe el resultado congelado (`Readonly` + `Object.freeze`) y la respuesta se arma con el `estado` del motor, nunca con el del modelo.
6. **Asíncrono respecto a la línea de tiempo**: la explicación se pide por un endpoint aparte (`POST /api/v1/explicaciones`), así que nunca entra en la medición de NFR-01.
7. Tercer adaptador `FakeExplicador` para pruebas, incluido uno "malicioso" que intenta cambiar el estado (CAL-03).

## Consecuencias
- **Positivas**: el sistema funciona siempre (con o sin Gemini); las decisiones legales no dependen del modelo; cero datos personales enviados; costo nulo o bajo.
- **Negativas**: dependencia de un proveedor externo para la mejor experiencia; límites de cuota de la capa gratuita (respuestas 429).
- **Mitigación**: las respuestas 429/5xx/timeout abren el circuit breaker de Gemini (ADR-006) y se responde en modo extractivo con `degradado: true`. Como Google puede usar los datos de la capa gratuita para mejorar sus productos, la regla de no enviar datos del perfil se verifica con una prueba que inspecciona el payload.
