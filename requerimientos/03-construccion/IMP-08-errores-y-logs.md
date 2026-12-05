# IMP-08 — Manejo de errores y logs por petición

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §3 (errores y logs), ADR-008, NFR-05 |
| Depende de | IMP-01 |

## Descripción
Middleware que asigna/propaga `x-request-id`; logs JSON con `pino` por petición; errores en `problem+json`.

## Criterios de aceptación
- [x] Cada respuesta incluye `x-request-id` y cada log lo contiene
- [x] Log por petición: `requestId, ruta, metodo, status, duracionMs, modulo`
- [x] `fechaNacimiento` y demás datos del perfil nunca aparecen en logs (prueba)
- [x] Errores de dominio → 4xx; infraestructura → 503 con fallback; inesperados → 500 sin stack trace
- [x] Ningún `catch` vacío (regla de lint)

## Tareas
- [x] Middleware de request id
- [x] Logger con redacción
- [x] Mapeador de errores a `problem+json`

## Evidencia
- Prompt / herramienta IA: Claude Code (2026-12-05) — ver bitácora #3 en `docs/entregable-2/bitacora-generacion.md` (wrapper `manejadorApi` en lugar de middleware de Next.js, porque pino necesita el runtime de Node)
- Revisión humana:
- Commits / PR:
