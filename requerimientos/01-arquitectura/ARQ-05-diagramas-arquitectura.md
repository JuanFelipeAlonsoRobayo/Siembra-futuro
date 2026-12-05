# ARQ-05 — Diagramas de arquitectura (C4 y despliegue)

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §2 (diagramas), §4.1 sección 3 |
| Depende de | ARQ-01 |

## Descripción
Representar el sistema desde su contexto general hasta sus componentes, en Mermaid dentro de `docs/specs/diagrams/`.

## Criterios de aceptación
- [x] `c4-contexto.mmd` (Padre, Siembra Futuro, ICFES/datos.gov.co, MEN/SNIES, SUIT/normas, Gemini)
- [x] `c4-contenedores.mmd` (Next.js, PostgreSQL+pgvector, ingesta, MCP, Gemini)
- [x] `c4-componentes.mmd` (módulos y capas)
- [x] `despliegue.mmd` (servicios de docker-compose)
- [x] Todos renderizan sin errores (validado con `minlag/mermaid-cli` en Docker)

## Tareas
- [x] Generar los 4 diagramas
- [x] Exportarlos como imagen para el informe (`docs/specs/diagrams/img/*.png`)

## Evidencia
- Prompt / herramienta IA: Claude Code (2026-12-05) — diagramas C4 en Mermaid (flowchart, por compatibilidad con GitHub)
- Revisión humana:
- Commits / PR:
