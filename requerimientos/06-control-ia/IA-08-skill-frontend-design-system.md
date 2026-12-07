# IA-08 — Skill `frontend-design-system` (interfaz web y móvil)

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho |
| Prioridad | COULD |
| Responsable | Edgar Vega |
| Trazabilidad | RF-01, RF-02, RF-06 (guardia determinista en la UI), Ley 1581 de 2012 |
| Depende de | B-03, IA-01 |

## Descripción
Skill que define un sistema visual único para la web y el móvil de Siembra Futuro y guía la implementación de la línea de tiempo de trámites ("Usted está aquí", vencidos, hechos con chulo) sin reglas de negocio en `src/app/**`. Especificación en [skills.md](../skills.md) §3c.

## Criterios de aceptación
- [x] `/skills/frontend-design-system/SKILL.md`
- [x] Detecta las violaciones de la prueba de validación (cálculo de "próximo" en la UI, color literal sin texto de estado, marcas de "hecho" y `alias` enviados a la API, contraste insuficiente) — automatizado en `tests/unit/ui/auditar-ui.test.ts`
- [x] Auditor ejecutable `npm run ui:audit` (`scripts/auditar-ui.ts`) en `PASS` sobre el código real
- [x] Pruebas de la UI (`tests/unit/ui/estado-visual.test.ts`, `hechos.test.ts`) validadas con mutación
- [x] "Próximo (< 1 año)" descartado del diseño con justificación: el contrato no lo trae y la UI no puede calcularlo
- [x] Fila de `skills/revision-humana.md` firmada por un revisor humano (filas 22 y 24, Edgar Fernando Vega Morales)

## Tareas
- [x] Redactar SKILL.md
- [x] Sincronizar (`npm run skills:sync`)
- [x] Prueba de validación (automatizada)
- [x] Registrar resultado en `skills/revision-humana.md` (fila 22)

## Evidencia
- Prompt / herramienta IA: Claude Code (Opus 5.5)
- Revisión humana: `skills/revision-humana.md` fila 22 (pendiente de firma)
- Bitácora: `docs/entregable-2/bitacora-generacion.md` entrada 16
- E2E sobre la interfaz rediseñada: 26/26 (`docs/entregable-2/evidencia/resultados-e2e-extractivo-2026-12-07.json`)
- Commits / PR:
