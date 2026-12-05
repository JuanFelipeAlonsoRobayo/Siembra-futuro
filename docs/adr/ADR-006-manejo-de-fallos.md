# ADR-006: Manejo de fallos — timeouts, circuit breaker, snapshot local y degradación elegante

- **Estado**: Aceptado
- **Fecha**: 2026-12-05
- **Autores**: Equipo Siembra Futuro (Grupo 04)
- **Requerimientos**: IMP-05, IMP-06, IMP-08, CAL-08, OPS-01 · **NFR**: NFR-04, NFR-03, NFR-06 (propuesto)

## Contexto
NFR-04 exige **disponibilidad mensual ≥ 99,5 %, RTO ≤ 300 s, RPO ≤ 24 h** y que el núcleo determinista **nunca dependa en tiempo real de portales gubernamentales**, con circuit breaker cuando `datos.gov.co` o SNIES no respondan en **≤ 2000 ms**. La capa RAG depende de Gemini, que puede fallar, tardar o rechazar por cuota.

Dependencias que pueden fallar:
| Dependencia | ¿En el camino de la petición del usuario? | Efecto si falla |
|---|---|---|
| PostgreSQL | Sí (catálogos, reglas) | Sin catálogos |
| Gemini | Solo en `POST /explicaciones` | Sin resumen en lenguaje claro |
| datos.gov.co / ICFES / SNIES | **No** (solo en la ingesta batch, ADR-007) | Datos menos recientes |

## Alternativas consideradas
| Criterio | A. Timeouts + circuit breaker + snapshot + degradación | B. Reintentos simples | C. Llamadas en vivo sin respaldo |
|---|---|---|---|
| Comportamiento con un portal caído | Breaker abierto, se usa el último snapshot | Reintentos acumulan latencia | Error al usuario |
| Riesgo de sobrecargar un servicio caído | Bajo (breaker abierto) | Alto (tormenta de reintentos) | Medio |
| Cumple "nunca depender en tiempo real" (NFR-04) | Sí | No | No |
| Complejidad | Media (librería `opossum`) | Baja | Baja |

## Decisión
1. **Timeouts explícitos en toda llamada de I/O**:
   | Llamada | Timeout |
   |---|---|
   | Consulta SQL (`statement_timeout`) | 1000 ms |
   | Portales públicos (ingesta) | 2000 ms (NFR-04) |
   | Gemini (generación + embedding de consulta) | `RAG_TIMEOUT_MS` = 3000 ms (NFR-06 propuesto) |
2. **Circuit breaker** (`opossum`) para portales públicos y para Gemini: se abre con ≥ 50 % de errores en una ventana mínima de 5 llamadas y se prueba de nuevo (semiabierto) a los 30 s. Al abrirse emite `FuenteExternaDegradada` o `ExplicacionDegradada`.
3. **Snapshot local**: los catálogos se sirven siempre desde PostgreSQL. Si la ingesta falla, se conserva el último `dataset_snapshot` válido y la respuesta indica `fechaCorteDatos`.
4. **Degradación elegante en RF-06**: Gemini → modo extractivo → solo `referenciaNormativa` con `degradado: true`. La línea de tiempo nunca falla por la IA.
5. **Errores al cliente**: `application/problem+json`; 4xx para errores de dominio, 503 cuando falta una dependencia y no hay respaldo, 500 sin detalles internos.
6. **Recuperación (RTO)**: `restart: unless-stopped` y healthchecks en docker-compose; `/health` (proceso vivo) y `/ready` (BD accesible, breakers, último snapshot). El arranque completo con migraciones e índice debe tardar menos de 300 s.
7. **RPO**: no hay datos de usuario en el servidor; los catálogos se reconstruyen desde `data/seed/` (git) y la última ingesta, así que la pérdida máxima es la ingesta del día (≤ 24 h).

## Consecuencias
- **Positivas**: la caída de un portal o de Gemini no tumba ninguna funcionalidad determinista; el usuario ve claramente cuándo los datos o la explicación están degradados.
- **Negativas**: los datos pueden estar desactualizados mientras un portal siga caído; hay que calibrar los umbrales del breaker.
- **Verificación**: CAL-08 simula cada fallo y comprueba respuesta determinista + `degradado: true` + evento emitido.
