# ARQ-02 — Capas `domain` / `application` / `infrastructure` por módulo

| Campo | Valor |
|---|---|
| Estado | 🟡 En progreso |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §3 (código por capas), ADR-001 |
| Depende de | ARQ-01 |

## Descripción
Separar la lógica de negocio de las interfaces y de las llamadas a IA. Reglas de dependencia en [arquitectura.md](../arquitectura.md) §3.

## Criterios de aceptación
- [ ] `domain/` no importa Next.js, Drizzle, `@google/genai`, `fetch` ni `process.env`
- [ ] `application/` solo depende de `domain/` y de puertos
- [ ] Los Route Handlers no contienen reglas de negocio
- [ ] `layer-boundary-guard` → PASS

## Tareas
- [ ] Definir puertos por módulo
- [x] Crear reglas en `dependency-cruiser`
- [ ] Documentar ejemplos en [arquitectura.md](../arquitectura.md)

## Evidencia
- Prompt / herramienta IA: Claude Code (2026-12-05) — ver bitácora #3 en `docs/entregable-2/bitacora-generacion.md`
- Revisión humana:
- Commits / PR:
