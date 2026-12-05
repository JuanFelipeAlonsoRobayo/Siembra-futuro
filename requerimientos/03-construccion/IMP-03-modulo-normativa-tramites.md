# IMP-03 — Módulo `normativa-tramites` (RF-02)

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | RF-02, NFR-01, NFR-05, `tramites-normativos.feature` @RF-02 |
| Depende de | IMP-02 |

## Descripción
Motor puro `evaluarLineaDeTiempo(perfil, fechaReferencia, reglas)` con los **8** `TramiteNormativo` exactamente como en `docs/specs/sdd.md` (seed versionado en `regla_tramite`), unidad `DIAS|ANIOS`.

## Criterios de aceptación
- [ ] Exactamente 8 reglas, sin agregar ni quitar
- [ ] 27 días → Registro civil `ACTUAL`; 32 días → `VENCIDO`
- [ ] Situación militar solo para `MASCULINO`
- [ ] Escenarios @RF-02 en verde
- [ ] Cada ítem incluye `referenciaNormativa` con URL oficial

## Tareas
- [ ] Seed de reglas
- [ ] Motor puro + pruebas unitarias
- [ ] Caso de uso + endpoint `POST /linea-de-tiempo`

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
