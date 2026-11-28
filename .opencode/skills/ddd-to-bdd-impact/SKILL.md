---
name: ddd-to-bdd-impact
description: Analiza el impacto de cambios en el modelo de dominio DDD o en normas colombianas y propaga actualizaciones incrementales a SDD y escenarios Gherkin (.feature) sin reescribir desde cero.
---

# Skill: Análisis de Impacto DDD → BDD (`ddd-to-bdd-impact`)

## Propósito
Permitir que **Siembra Futuro** evolucione de forma incremental cuando cambie una norma oficial colombiana (ej. edad de trámite, requisito del Reglamento de Gratuidad) o una entidad/agregado en `docs/specs/ddd.md`, propagando únicamente los cambios necesarios a `docs/specs/sdd.md` y `docs/specs/features/*.feature`.

## Entradas requeridas
1. Descripción del cambio normativo o de dominio (con fuente oficial).
2. Archivos actuales:
   - `docs/specs/ddd.md`
   - `docs/specs/sdd.md`
   - `docs/specs/features/*.feature`

## Procedimiento paso a paso
1. **Clasificación del cambio**: Identificar el `Bounded Context` afectado (`PerfilFamiliar`, `NormativaYTramites`, `OfertaEducativaYBecas`) y si altera un Agregado, Entidad, Objeto de Valor o Regla de Negocio.
2. **Verificación de cumplimiento**:
   - Confirmar que el cambio no introduce datos personales prohibidos por la Ley 1581 de 2012 (sin NUIP/TI/CC ni nombres reales).
   - Confirmar que la regla es 100% determinista y cita la fuente oficial.
3. **Mapa de impacto**: Listar exactamente qué IDs (`RF-XX`, `NFR-XX`) y qué archivos `.feature` se ven afectados. No tocar escenarios no relacionados.
4. **Propuesta de diff incremental**:
   - Actualizar la sección puntual en `docs/specs/ddd.md`.
   - Actualizar el criterio en `docs/specs/sdd.md`.
   - Añadir o modificar escenarios `Given-When-Then` en el `.feature` correspondiente, incluyendo al menos 1 caso feliz y 1 caso borde (boundary).
5. **Salida obligatoria**: Entregar un resumen estructurado con:
   - `Bounded Context` afectado
   - Fuente normativa citada
   - Lista de archivos y escenarios modificados/agregados
   - Alerta explícita si falta ejecutar `spec-rtm-auditor` para regenerar `docs/specs/rtm.csv`.

## Reglas anti-alucinación
- Si la fuente oficial no especifica un valor exacto (ej. costo o fecha límite), marcar como `[PENDIENTE_VERIFICACION_OFICIAL]` en lugar de inventarlo.
- Nunca modificar escenarios fuera del `Bounded Context` afectado sin justificación explícita.
