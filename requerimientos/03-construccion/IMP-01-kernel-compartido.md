# IMP-01 — Scaffolding y kernel compartido

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | ADR-001, ARQ-02 |
| Depende de | ARQ-01 |

## Descripción
Proyecto Next.js + TypeScript estricto y `src/shared/kernel`: `Result<T,E>`, errores de dominio tipados, `Clock` inyectable, puertos `Logger` y `EventBus`.

## Criterios de aceptación
- [ ] `npm run build`, `npm run lint`, `npm run typecheck` pasan
- [ ] `tsconfig` con `strict: true`
- [ ] `Clock` permite fijar `fechaReferencia` en pruebas

## Tareas
- [ ] Inicializar Next.js (App Router) y dependencias
- [ ] Configurar ESLint, Prettier, Vitest
- [ ] Crear kernel

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
