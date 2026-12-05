# IMP-02 — Módulo `perfil-familiar` (RF-01)

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | RF-01, NFR-05, `tramites-normativos.feature` @RF-01 |
| Depende de | IMP-01, DIS-01 |

## Descripción
Objetos de valor `FechaNacimiento`, `SexoRegistrado`, `CodigoDane` (normalización `LPAD(…,5,'0')` y validación contra catálogo) y validación estricta de entrada que rechaza campos desconocidos o con forma de documento.

## Criterios de aceptación
- [ ] Rechaza `fechaNacimiento` futura y mayor a 30 años
- [ ] `"5001"` → `"05001"`; código inexistente → `MUNICIPIO_INEXISTENTE`
- [ ] Entrada con campos extra (p. ej. `nuip`) → `PII_PROHIBIDA`
- [ ] Escenarios @RF-01 en verde

## Tareas
- [ ] Implementar VOs y casos de uso
- [ ] Pruebas unitarias

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
