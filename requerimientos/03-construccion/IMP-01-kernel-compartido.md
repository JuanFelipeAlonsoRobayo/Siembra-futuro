# IMP-01 — Scaffolding y kernel compartido

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | ADR-001, ARQ-02 |
| Depende de | ARQ-01 |

## Descripción
Proyecto Next.js + TypeScript estricto y `src/shared/kernel`: `Result<T,E>`, errores de dominio tipados, `Clock` inyectable, puertos `Logger` y `EventBus`.

## Criterios de aceptación
- [x] `npm run build`, `npm run lint`, `npm run typecheck` pasan
- [x] `tsconfig` con `strict: true`
- [x] `Clock` permite fijar `fechaReferencia` en pruebas

## Tareas
- [x] Inicializar Next.js (App Router) y dependencias
- [x] Configurar ESLint, Prettier, Vitest
- [x] Crear kernel

## Evidencia
- Prompt / herramienta IA: Claude Code (2026-12-05) — ver bitácora #3 en `docs/entregable-2/bitacora-generacion.md`
- Revisión humana:
- Commits / PR:
