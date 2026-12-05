# OPS-02 — `.env.example` completo y sin secretos

| Campo | Valor |
|---|---|
| Estado | 🟡 En progreso |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §4.2 |
| Depende de | IMP-06 |

## Descripción
Variables documentadas en [arquitectura.md](../arquitectura.md) §7.

## Criterios de aceptación
- [ ] Contiene todas las variables usadas por el código (verificado con búsqueda de `process.env`)
- [x] Ninguna clave real en el repositorio; `.env` en `.gitignore`
- [ ] Validación de variables al arrancar (hoy se valida en el primer uso; falta forzarla al iniciar el proceso) con `zod` (error claro si falta algo obligatorio)

## Tareas
- [x] Crear `.env.example`
- [x] Módulo de configuración validada

## Evidencia
- Prompt / herramienta IA: Claude Code (2026-12-05) — ver bitácora #3 en `docs/entregable-2/bitacora-generacion.md`
- Revisión humana:
- Commits / PR:
