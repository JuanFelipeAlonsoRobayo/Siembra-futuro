# ARQ-03 — Frontera determinista vs. IA y guardia de RF-06

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | RF-06, AGENTS.md regla 1, ADR-002 |
| Depende de | ARQ-02 |

## Descripción
La IA (Gemini o modo extractivo) solo agrega `ExplicacionNormativa`; nunca decide estados. El resultado determinista se entrega congelado. Ver [arquitectura.md](../arquitectura.md) §4.

## Criterios de aceptación
- [ ] Tabla de componentes determinista/IA publicada en el informe (sección 3)
- [ ] El puerto `ExplicadorNormativo` recibe `Readonly<ResultadoDeterminista>` congelado
- [ ] Prueba [CAL-03](../04-calidad/CAL-03-contrato-guardia-determinista.md) en verde
- [ ] A Gemini no se envía ningún dato del perfil (verificado en prueba)

## Tareas
- [ ] Definir tipos `ResultadoDeterminista` y `ExplicacionNormativa`
- [ ] Implementar la fusión que preserva `estado`

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
