# OPS-01 — `docker-compose.yml` para levantar todo

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §4.2 |
| Depende de | IMP-01, DIS-01 |

## Descripción
`docker compose up` deja el sistema usable con datos semilla. Servicios en [arquitectura.md](../arquitectura.md) §6.

## Criterios de aceptación
- [ ] Servicios `db` (pgvector/pgvector:pg16), `migrate` (migraciones + seed + índice RAG), `app`
- [ ] Perfiles opcionales `ingesta` y `mcp`
- [ ] Healthchecks configurados
- [ ] Desde un clon limpio: `docker compose up` → UI en `http://localhost:3000` funcionando

## Tareas
- [ ] Dockerfile multi-stage
- [ ] docker-compose con dependencias por healthcheck

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
