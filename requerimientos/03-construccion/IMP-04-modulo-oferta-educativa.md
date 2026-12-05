# IMP-04 — Módulo `oferta-educativa` (RF-03, RF-04, RF-05)

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | RF-03, RF-04, RF-05, NFR-02, `colegios-saber11.feature`, `universidades-becas.feature` |
| Depende de | IMP-02, IMP-05 |

## Descripción
Colegios por Saber 11 (3–17 años), programas SNIES con filtros y destacados (15+ años) y `EvaluacionGratuidad` determinista (Reglamento v8, Art. 11).

## Criterios de aceptación
- [x] Colegios ordenados por `puntaje_global DESC` e indican `fechaCorteDatos`/respaldo
- [x] Fuera de 3–17 años el bloque de colegios no se activa; < 15 años el bloque superior se marca "etapa futura"
- [x] Sin `UNIVERSITARIO`+`PRESENCIAL` → se destacan técnico/tecnológico y virtual/distancia
- [x] Gratuidad: `ELEGIBLE` / `NO_ELEGIBLE` (privada) / `REQUIERE_VERIFICACION` con criterios faltantes, cita del Art. 11 y leyenda de validación por la IES
- [x] Escenarios @RF-03, @RF-04, @RF-05 en verde

## Tareas
- [x] Repositorios Drizzle
- [x] Casos de uso y endpoints
- [x] Pruebas unitarias e integración

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:

## Evidencia (2026-12-05)
- Dominio: `colegios.ts` (orden determinista puntaje → nombre → código; `usaRespaldo` si el periodo es anterior a `20242`), `programas.ts` (filtros y destacados calculados sobre toda la oferta), `gratuidad.ts` (Art. 11 del Reglamento v8 **verificado en el PDF oficial**: numerales 1, 2 y 3 con sus 9 grupos poblacionales).
- Endpoints: `GET /municipios/{codigoDane}/colegios`, `GET /municipios/{codigoDane}/programas`, `POST /gratuidad/evaluaciones`.
- Los 9 escenarios @RF-03/04/05 tienen prueba con su nombre: 11 de integración contra PostgreSQL con la semilla real (`tests/integration/oferta-educativa.test.ts`) y unitarias con dobles (`tests/unit/oferta-educativa/`), incluidas 1 000 entradas *property-based* de Gratuidad.
- Mutación manual: aceptar Sisbén D como grupo válido → 1 prueba falla.
- Desviación respecto del E1 (registrada en `skills/revision-humana.md` #9): el Art. 11 v8 también acepta estrato 1–3 o sin estrato; `sdd.md` solo mencionaba Sisbén o población priorizada. Propagado a `ddd.md`, `sdd.md` y 2 escenarios `@RF-05` nuevos con `ddd-to-bdd-impact` y re-auditado con `spec-rtm-auditor` (PASS, `docs/specs/prompt-logbook.md`).
- Privacidad: los grupos 3.2–3.8 (incluida discapacidad) se declaran con una sola respuesta agregada; el evento `EvaluacionGratuidadEmitida` solo lleva el estado.
