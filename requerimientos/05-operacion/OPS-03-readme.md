# OPS-03 — README para instalar, ejecutar y probar desde cero

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho (2026-12-06) |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §4.2 |
| Depende de | OPS-01, OPS-02 |

## Descripción
Reescribir `README.md` para el E2.

## Criterios de aceptación
- [x] Requisitos previos (Docker Compose v2 y Node >= 24 para pruebas locales)
- [x] Instalación con Docker y sin Docker (app local + PostgreSQL en Docker)
- [x] Cómo obtener y configurar `GEMINI_API_KEY` (opcional)
- [x] Comandos: `typecheck`, `lint`, `lint:arch`, `openapi:check`, `skills:check`, `test`, `test:integration`, `test:bdd`. `test:load` se documenta como **no disponible**: CAL-07 sigue pendiente y no se inventan percentiles.
- [x] Arquitectura resumida y enlaces a `requerimientos/`, `docs/adr/`, `/skills`
- [x] Verificación técnica desde cero ejecutada (build, `/health`, `/ready`, suites automáticas). La prueba de humo por un integrante distinto queda pendiente de firma en la revisión humana.

## Tareas
- [x] Redactar
- [x] Verificación técnica de humo desde volumen vacío

## Evidencia
- Prompt / herramienta IA: `README.md` reescrito para el E2 con arranque Docker, configuración `gemini`/`extractivo`, puertos `APP_HOST_PORT`/`DB_HOST_PORT`, comandos exactos de `package.json`, mapa del repositorio y limitaciones.
- Verificación ejecutada el 2026-12-06: `docker compose down -v && docker compose up --build --wait` → app/db `healthy`, `GET /api/v1/health` = 200 y `GET /api/v1/ready` = 200 (`baseDatos: ok`, `pgvector: ok`); `typecheck`, `lint`, `lint:arch`, `openapi:check`, `skills:check` en verde; `npm test` 22 archivos/174 pruebas; `test:integration` 6 archivos/35 pruebas; `test:bdd` 21 escenarios/96 pasos.
- Revisión humana: pendiente de firma de un integrante que no haya participado.
- Commits / PR: pendiente de commit en la rama `entregable-2`.
