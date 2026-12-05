# ADR-008: Observabilidad — logs JSON estructurados, `requestId` y redacción de datos del perfil

- **Estado**: Aceptado
- **Fecha**: 2026-12-05
- **Autores**: Equipo Siembra Futuro (Grupo 04)
- **Requerimientos**: IMP-08, ARQ-04, OPS-01 · **NFR**: NFR-04, NFR-05, NFR-01..03 (medición)

## Contexto
El enunciado del Entregable 2 exige "registros de actividad (logs) para rastrear qué ocurre en cada petición". Al mismo tiempo, NFR-05 y la Ley 1581 prohíben guardar datos de menores: las peticiones incluyen `fechaNacimiento` y `sexoRegistrado`, que no pueden terminar en un archivo de log.

## Alternativas consideradas
| Criterio | A. `pino` JSON + `requestId` + redacción | B. `console.log` | C. APM SaaS (Datadog, New Relic) |
|---|---|---|---|
| Trazar una petición de punta a punta | Sí (`requestId` en todo log y respuesta) | No | Sí |
| Control de datos personales | Redacción declarativa por rutas de campo | Manual, propenso a fugas | Los datos salen a un tercero |
| Costo y operación | Librería, sin servicios extra | Ninguno | Pago + agente |
| Rendimiento (NFR-01) | Bajo costo por línea | Síncrono, más lento | Agente adicional |

## Decisión
1. **`pino`** con salida JSON a stdout (docker la recoge); `pino-pretty` solo en desarrollo.
2. **`x-request-id`**: se respeta si llega del cliente o se genera (UUID v4); se propaga con `AsyncLocalStorage` a todos los logs y eventos, y se devuelve en cada respuesta y en cada error `problem+json`.
3. **Log por petición**: `requestId, metodo, ruta, status, duracionMs, modulo`; y por evento de dominio: nombre, versión y payload (sin datos personales por diseño, ver DIS-03).
4. **Redacción**: `pino.redact` sobre `fechaNacimiento`, `sexoRegistrado`, `alias`, `body`, `headers.cookie`. La edad solo se registra en años enteros. Una prueba verifica que los logs de una petición completa no contienen la fecha enviada.
5. **Salud**: `GET /api/v1/health` (vivo) y `GET /api/v1/ready` (BD, breakers, último snapshot).
6. **Niveles**: `info` para peticiones, `warn` para degradaciones, `error` para fallos inesperados (con stack solo en el log, nunca en la respuesta).

## Consecuencias
- **Positivas**: cada petición se puede seguir por su `requestId`; cumple la ley por diseño; sin servicios externos.
- **Negativas**: sin panel de métricas; la latencia P95/P99 se mide con k6 (ADR-009), no en producción.
