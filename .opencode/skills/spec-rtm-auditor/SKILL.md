---
name: spec-rtm-auditor
description: Audita la consistencia entre DDD, SDD y escenarios BDD (.feature), detecta alucinaciones, ambigüedades o NFRs no cuantitativos y actualiza automáticamente docs/specs/rtm.csv.
---

# Skill: Auditor de Consistencia y Matriz RTM (`spec-rtm-auditor`)

## Propósito
Garantizar trazabilidad total y cero regresiones entre `docs/specs/ddd.md`, `docs/specs/sdd.md`, `docs/specs/features/*.feature` y `docs/specs/rtm.csv`.

## Entradas requeridas
- `docs/specs/ddd.md`
- `docs/specs/sdd.md`
- `docs/specs/features/*.feature`
- `docs/specs/rtm.csv`

## Checklist de auditoría obligatoria
1. **Trazabilidad bidireccional**:
   - Todo `RF-XX` y `NFR-XX` definido en `sdd.md` debe tener al menos un escenario etiquetado (`@RF-XX` / `@NFR-XX`) en `docs/specs/features/*.feature`.
   - Todo tag `@RF-XX` / `@NFR-XX` en un `.feature` debe existir en `sdd.md` (sin huérfanos).
2. **Lenguaje Ubicuo**:
   - Verificar que los escenarios Gherkin usen exactamente los términos del glosario en `ddd.md` (ej. `Hijo`, `SexoRegistrado`, `Municipio`, `TramiteNormativo`, `EstadoTramite`). Señalar sinónimos inconsistentes.
3. **Rigor cuantitativo en NFRs**:
   - Confirmar que existan métricas numéricas explícitas para: latencia `P95` y `P99` (ms), throughput (`RPS`), disponibilidad (`%`) y tolerancia a fallos (`RTO`/circuit breaker/fallback). Rechazar adjetivos vagos ("rápido", "escalable", "seguro").
4. **Control de alucinaciones y privacidad**:
   - Detectar cualquier mención a campos prohibidos (cédula, NUIP, geolocalización, notificaciones push, login o modelos predictivos fuera del MVP).
   - Verificar que las reglas de edad y sexo coincidan con las normas oficiales declaradas.
5. **Actualización de `docs/specs/rtm.csv`**:
   - Regenerar/sincronizar filas con columnas: `req_id,tipo,bounded_context,resumen,archivo_feature,escenarios,estado_validacion`.

## Formato del reporte de auditoría
1. **Resumen**: Total RF, total NFR, cobertura BDD (%), estado (`PASS` / `FAIL`).
2. **Hallazgos (Esperado vs. Observado)**: Tabla con severidad (`CRITICO`, `MEDIO`, `BAJO`), archivo, problema detectado y corrección propuesta.
3. **Actualización RTM**: Confirmación de filas sincronizadas en `docs/specs/rtm.csv`.
