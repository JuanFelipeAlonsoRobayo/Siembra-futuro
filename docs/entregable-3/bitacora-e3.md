# Bitácora de generación con IA — Entregable 3

Registro de las tareas ejecutadas con agentes de IA en la rama `entregable-3` (meta `v1.0.0`), con su verificación y revisión humana. Los errores, pruebas engañosas o vulnerabilidades detectadas se documentan en [`skills/revision-humana.md`](../../skills/revision-humana.md).

- **Herramientas:** OpenCode (CLI, `github-copilot/gpt-6-luna`), Claude Code / agentes del equipo.
- **Rama:** `entregable-3` (creada desde `entregable-2`, commit base `d26ef5c`).

| # | Fecha | Ticket(s) | Herramienta / Prompt (resumen) | Archivos generados o actualizados | Verificación ejecutada | Revisor | Veredicto | Commit |
|---|---|---|---|---|---|---|---|---|
| 1 | 2026-12-12 | E3-01 | Rama base `entregable-3` desde `entregable-2` (`d26ef5c`) | Rama `entregable-3` publicada en `origin` | `git branch` y `git push -u origin entregable-3` | Edgar Fernando Vega Morales | Aprobado | `d26ef5c` (base) |
| 2 | 2026-12-12 | E3-02 | OpenCode (`gpt-6-luna`): "Medir cobertura real, cubrir huecos en dominio/aplicación/kernel >= 80 % por archivo y guardar evidencia" | `vitest.config.mts` (incluye `application/`, `json-summary` y umbral ≥ 80 % por archivo), `tests/unit/perfil-familiar/obtener-municipio.test.ts`, `docs/entregable-3/evidencia/cobertura.json`, `cobertura.md`, `skills/revision-humana.md` (#19) | `typecheck`, `lint`, `lint:arch`, `npm run test:coverage` → 27 archivos / 216 pruebas; 35/35 archivos ≥ 80 % (global: 99,66 % líneas, 97,97 % funciones, 97,85 % ramas, 99,37 % sentencias) | Edgar Fernando Vega Morales | Aprobado | *por commitear* |
| 3 | 2026-12-12 | E3-03 | OpenCode (`gpt-6-luna`): "Crear tests/load/rendimiento.mjs + npm run test:load, medir P50/P95/P99 y % 5xx contra Docker y actualizar tabla-comparativa-nfr.md" | `tests/load/rendimiento.mjs`, `package.json` (`test:load`), `docs/entregable-3/evidencia/rendimiento.json`, `docs/adr/tabla-comparativa-nfr.md` | Docker Compose healthy (`/ready` 200); NFR-01 (20 s, 50 RPS): P95 12,31 ms / P99 16,93 ms / 0 % 5xx; NFR-02 colegios/programas (20 s, 50 RPS): P95 18,26 / 20,43 ms / P99 53,14 / 26,40 ms / 0 % 5xx; NFR-03 sostenido (60 s, 100 RPS): P95 18,90 ms / 0 % 5xx; pico (15 s): 188,01 RPS / 0 % 5xx (limitado localmente por `maxInFlight=100`); `lint` y `typecheck` OK | Edgar Fernando Vega Morales | Aprobado | *por commitear* |
