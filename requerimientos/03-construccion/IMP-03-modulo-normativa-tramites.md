# IMP-03 — Módulo `normativa-tramites` (RF-02)

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | RF-02, NFR-01, NFR-05, `tramites-normativos.feature` @RF-02 |
| Depende de | IMP-02 |

## Descripción
Motor puro `evaluarLineaDeTiempo(perfil, fechaReferencia, reglas)` con los **8** `TramiteNormativo` exactamente como en `docs/specs/sdd.md` (seed versionado en `regla_tramite`), unidad `DIAS|ANIOS`.

## Criterios de aceptación
- [x] Exactamente 8 reglas, sin agregar ni quitar
- [x] 27 días → Registro civil `ACTUAL`; 32 días → `VENCIDO`
- [x] Situación militar solo para `MASCULINO`
- [x] Escenarios @RF-02 en verde
- [x] Cada ítem incluye `referenciaNormativa` con URL oficial

## Tareas
- [x] Seed de reglas
- [x] Motor puro + pruebas unitarias
- [x] Caso de uso + endpoint `POST /linea-de-tiempo`

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:

## Evidencia (2026-12-05)
- Catálogo `2026-12-05.v1` en `src/modules/normativa-tramites/domain/catalogo-tramites.ts`; URLs verificadas por HTTP o por índice del buscador (Registraduría bloquea bots), ver `skills/revision-humana.md` #5.
- Los 4 escenarios @RF-02 pasan en Vitest con los nombres exactos del `.feature`; límites min−1/min/max/max+1 de cada regla; prueba de URL `https` en `.gov.co`/`.mil.co`.
- Mutaciones manuales: situación militar para `AMBOS` → 2 pruebas fallan; `>=` en lugar de `>` para `VENCIDO` → 13 fallan.
- Evento `LineaDeTiempoCalculada` v1 sin sexo ni municipio en el payload (decisión de privacidad; ver DIS-03).
