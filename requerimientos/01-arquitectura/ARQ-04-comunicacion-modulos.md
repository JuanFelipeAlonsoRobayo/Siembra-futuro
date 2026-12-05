# ARQ-04 — Comunicación in-process y eventos de dominio

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | ADR-003, NFR-01, NFR-03 |
| Depende de | ARQ-01 |

## Descripción
Llamadas síncronas en el mismo proceso a través de puertos para consultas; `EventBus` tipado en memoria para efectos secundarios (logs, métricas). Sin HTTP entre módulos internos.

## Criterios de aceptación
- [ ] Existe `EventBus` tipado en `shared/kernel` con al menos los eventos de [DIS-03](../02-diseno/DIS-03-eventos-dominio.md)
- [ ] Ningún módulo hace HTTP a otro módulo

## Tareas
- [ ] Implementar `EventBus` (puerto + adaptador en memoria)
- [ ] Suscribir observabilidad a los eventos

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
