# DIS-02 — Contratos de API (OpenAPI 3.1 generado desde zod)

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | RF-01..RF-06, NFR-01, NFR-02, enunciado §4.1 sección 4 |
| Depende de | DIS-01 |

## Descripción
API `/api/v1`, JSON, sin estado y sin autenticación. El `alias` nunca se envía al servidor. Errores en `application/problem+json` (RFC 9457) con `requestId` y `codigo` de dominio.

## Criterios de aceptación
- [x] `POST /linea-de-tiempo` (RF-01, RF-02)
- [x] `GET /municipios?q=` (RF-01)
- [x] `GET /municipios/{codigoDane}/colegios` paginado con `fechaCorteDatos` y `usaRespaldo` (RF-03)
- [x] `GET /municipios/{codigoDane}/programas` con filtros y `destacados` (RF-04)
- [x] `POST /gratuidad/evaluaciones` (RF-05)
- [x] `POST /explicaciones` con `degradado` (RF-06); recibe `tema` y `contexto` discriminado (`TRAMITE` + perfil mínimo o `GRATUIDAD` + criterios), no acepta `estado` del cliente y recalcula el resultado en el motor.
- [x] El generador de la explicación recibe solo tema/estado/referencia y fragmentos públicos; perfil y criterios se usan para recalcular antes y nunca se envían a Gemini.
- [x] `GET /health` y `GET /ready` (NFR-04)
- [x] Los POST exigen `Content-Type: application/json`; otro tipo responde 415 en `application/problem+json` con `ENTRADA_INVALIDA`.
- [x] `docs/api/openapi.yaml` se genera con `npm run openapi:gen` y `api-contract-sync` → PASS

## Tareas
- [x] Definir esquemas `zod` por caso de uso
- [x] Configurar generación de OpenAPI
- [x] Catálogo de códigos de error de dominio

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:

## Evidencia parcial (2026-12-05)
- Contratos en `src/contratos/api-v1.ts` (solo dependen de zod; regla `contratos-puros` de dependency-cruiser).
- `docs/api/openapi.yaml` generado con `npm run openapi:gen`; `npm run openapi:check` verifica que esté sincronizado.
- Hechos: `POST /linea-de-tiempo`, `GET /municipios`, `/health`, `/ready`. Pendientes en esa fecha: colegios, programas, gratuidad y explicaciones; **cerrados** con IMP-04 e IMP-06 (ver la evidencia siguiente).
- Códigos de error hasta ahora: `PERFIL_INVALIDO` (con `errores[]`: `FECHA_NACIMIENTO_INVALIDA|FUTURA|FUERA_DE_RANGO`, `FECHA_REFERENCIA_INVALIDA`, `SEXO_REGISTRADO_INVALIDO`, `CODIGO_DANE_FORMATO_INVALIDO`, `MUNICIPIO_INEXISTENTE`), `PII_PROHIBIDA`, `JSON_INVALIDO`, `CUERPO_DEMASIADO_GRANDE`, `ENTRADA_INVALIDA`, `SERVICIO_NO_DISPONIBLE`, `ERROR_INTERNO`.

## Evidencia (2026-12-05, IMP-04 e IMP-06)
- 8 rutas y 16 esquemas en `docs/api/openapi.yaml`; `npm run openapi:check` → sincronizado.
- Códigos nuevos: `CODIGO_DANE_FORMATO_INVALIDO` (400) y `MUNICIPIO_INEXISTENTE` (404) en las rutas de municipio; `TEMA_DESCONOCIDO` y `ESTADO_NO_CORRESPONDE` (400) en `/explicaciones`. `PII_PROHIBIDA` aplica también a `/gratuidad/evaluaciones` y `/explicaciones`.
