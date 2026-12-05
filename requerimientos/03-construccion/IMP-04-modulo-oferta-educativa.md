# IMP-04 — Módulo `oferta-educativa` (RF-03, RF-04, RF-05)

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | RF-03, RF-04, RF-05, NFR-02, `colegios-saber11.feature`, `universidades-becas.feature` |
| Depende de | IMP-02, IMP-05 |

## Descripción
Colegios por Saber 11 (3–17 años), programas SNIES con filtros y destacados (15+ años) y `EvaluacionGratuidad` determinista (Reglamento v8, Art. 11).

## Criterios de aceptación
- [ ] Colegios ordenados por `puntaje_global DESC` e indican `fechaCorteDatos`/respaldo
- [ ] Fuera de 3–17 años el bloque de colegios no se activa; < 15 años el bloque superior se marca "etapa futura"
- [ ] Sin `UNIVERSITARIO`+`PRESENCIAL` → se destacan técnico/tecnológico y virtual/distancia
- [ ] Gratuidad: `ELEGIBLE` / `NO_ELEGIBLE` (privada) / `REQUIERE_VERIFICACION` con criterios faltantes, cita del Art. 11 y leyenda de validación por la IES
- [ ] Escenarios @RF-03, @RF-04, @RF-05 en verde

## Tareas
- [ ] Repositorios Drizzle
- [ ] Casos de uso y endpoints
- [ ] Pruebas unitarias e integración

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
