# Bitácora de generación con IA — Entregable 2

Requerimiento: [IA-04](../../requerimientos/06-control-ia/IA-04-bitacora-generacion.md). Regla del curso: el 100 % del código y la configuración lo genera la IA bajo supervisión del equipo.

- **Herramienta**: Claude Code (CLI), modelo Claude Opus 5.5.
- **Evidencia en git**: todo commit de código o configuración lleva el trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Transcripciones**: se exportan con `/export` a `docs/entregable-2/transcripciones/`.
- **Errores de la IA**: se registran en [`/skills/revision-humana.md`](../../skills/revision-humana.md).

| # | Fecha | Requerimientos | Prompt (resumen) | Archivos generados | Verificación ejecutada | Revisor | Veredicto | Commit |
|---|---|---|---|---|---|---|---|---|
| 1 | 2026-12-05 | — | "Revisa docs/entregable-2 y, con base en entregable-1, crea requerimientos para implementar el sistema" | `requerimientos/**` (47 requerimientos, README, plantilla, arquitectura.md, skills.md) | Script de verificación de enlaces internos: 0 rotos | Juan Carranza (aprobó la estructura en la sesión) | Aprobado con ajustes (estructura por carpetas propuesta por el equipo) | `ccb565c` |
| 2 | 2026-12-05 | ARQ-05, ARQ-06 | "Comencemos con los ADR, la tabla comparativa y los 4 diagramas" | `docs/adr/ADR-003..009`, `tabla-comparativa-nfr.md`, `docs/specs/diagrams/c4-*.mmd`, `despliegue.mmd`, PNG | Render con `minlag/mermaid-cli` (4/4 sin errores); revisión visual; se corrigió una flecha de dependencia en `despliegue.mmd` | *pendiente* | *pendiente* | `6d427dd` |
| 3 | 2026-12-05 | IMP-01, IMP-08, OPS-01, OPS-02, ARQ-01, ARQ-02 | "Armemos la base del proyecto" + "genera un documento del MVP" | `requerimientos/mvp.md`, `package.json`, configs (TS, ESLint, Prettier, Vitest, dependency-cruiser, Drizzle), `src/shared/kernel/*`, `src/shared/infrastructure/*`, `src/config/env.ts`, rutas `/api/v1/health` y `/ready`, `Dockerfile`, `docker-compose.yml`, `.env.example`, migración 0000, pruebas | `typecheck`, `lint`, `lint:arch` (+ 5 violaciones sembradas detectadas), 33 pruebas unitarias (kernel 97,8 %), 4 de integración contra PostgreSQL real, `docker compose up` desde volumen vacío → `/ready` 200 en 15 s | *pendiente* | *pendiente* | *este commit* |
