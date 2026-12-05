# IMP-08 — Manejo de errores y logs por petición

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §3 (errores y logs), ADR-008, NFR-05 |
| Depende de | IMP-01 |

## Descripción
Middleware que asigna/propaga `x-request-id`; logs JSON con `pino` por petición; errores en `problem+json`.

## Criterios de aceptación
- [ ] Cada respuesta incluye `x-request-id` y cada log lo contiene
- [ ] Log por petición: `requestId, ruta, metodo, status, duracionMs, modulo`
- [ ] `fechaNacimiento` y demás datos del perfil nunca aparecen en logs (prueba)
- [ ] Errores de dominio → 4xx; infraestructura → 503 con fallback; inesperados → 500 sin stack trace
- [ ] Ningún `catch` vacío (regla de lint)

## Tareas
- [ ] Middleware de request id
- [ ] Logger con redacción
- [ ] Mapeador de errores a `problem+json`

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
