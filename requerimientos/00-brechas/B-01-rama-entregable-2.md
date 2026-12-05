# B-01 — Rama `entregable-2` en repositorio público

| Campo | Valor |
|---|---|
| Estado | 🟡 En progreso |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §4.2 |
| Depende de | — |

## Descripción
El enunciado exige un repositorio **público** con una rama llamada **exactamente** `entregable-2`. La rama local actual se llama `entrega_2`.

## Criterios de aceptación
- [x] La rama `entregable-2` existe en `origin`
- [x] El repositorio se abre sin iniciar sesión en GitHub
- [x] No queda ninguna rama `entrega_2` local ni remota
- [ ] El enlace directo a la rama aparece en la sección 2 del informe

## Tareas
- [x] `git branch -m entrega_2 entregable-2`
- [x] `git push -u origin entregable-2`
- [x] Verificar visibilidad pública en GitHub (Settings → General)
- [ ] Configurar CI ([CAL-09](../04-calidad/CAL-09-ci.md)) sobre esta rama

## Evidencia
- Prompt / herramienta IA: Claude Code — renombrar rama y publicar (2026-12-05)
- Revisión humana:
- Commits / PR: `ccb565c` en https://github.com/JuanFelipeAlonsoRobayo/Siembra-futuro/tree/entregable-2 (repo público: HTTP 200 sin sesión)
