# OPS-01 — `docker-compose.yml` para levantar todo

| Campo | Valor |
|---|---|
| Estado | 🟡 En progreso |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §4.2 |
| Depende de | IMP-01, DIS-01 |

## Descripción
`docker compose up` deja el sistema usable con datos semilla. Servicios en [arquitectura.md](../arquitectura.md) §6.

## Criterios de aceptación
- [x] Servicios `db` (pgvector/pgvector:pg16), `migrate` (migraciones + seed + índice RAG), `app`
- [ ] *(COULD — recorte MVP)* Perfiles opcionales `ingesta` y `mcp`
- [x] Healthchecks configurados
- [ ] Desde un clon limpio: `docker compose up` → UI en `http://localhost:3000` funcionando

## Tareas
- [x] Dockerfile multi-stage
- [x] docker-compose con dependencias por healthcheck

## Evidencia
- Prompt / herramienta IA: Claude Code (2026-12-05) — ver bitácora #3 en `docs/entregable-2/bitacora-generacion.md`. Arranque desde volumen vacío: `/ready` 200 en 15 s. Puerto del host configurable con `APP_HOST_PORT`.
- Revisión humana:
- Commits / PR:
