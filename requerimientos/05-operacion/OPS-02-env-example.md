# OPS-02 — `.env.example` completo y sin secretos

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §4.2 |
| Depende de | IMP-06 |

## Descripción
Variables documentadas en [arquitectura.md](../arquitectura.md) §7.

## Criterios de aceptación
- [ ] Contiene todas las variables usadas por el código (verificado con búsqueda de `process.env`)
- [ ] Ninguna clave real en el repositorio; `.env` en `.gitignore`
- [ ] Validación de variables al arrancar con `zod` (error claro si falta algo obligatorio)

## Tareas
- [ ] Crear `.env.example`
- [ ] Módulo de configuración validada

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
