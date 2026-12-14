# Evidencia de cobertura — E3-02

- **Fecha:** 2026-12-12
- **Comando:** `npm run test:coverage`
- **Alcance:** `src/modules/*/{domain,application}/**/*.ts` y `src/shared/kernel/**/*.ts`
- **Umbral:** al menos 80 % por archivo en líneas, funciones, ramas y sentencias.
- **Resultado:** 27 archivos de prueba y 216 pruebas pasan; los 35 archivos del alcance cumplen el umbral.

> **Reverificación 2026-12-14 (E3-11):** 29 archivos y 243 pruebas en verde, con los mismos porcentajes. Se sumaron las pruebas de los graders (E3-08) y las que exigió la prueba de mutación, que detecta 36 de 36 mutantes (antes, 32): [`mutacion-repo.json`](../../../evals/reportes/mutacion-repo.json).

## Resultado global

| Métrica | Cobertura | Cubiertas / total |
| --- | ---: | ---: |
| Líneas | 99.66 % | 295 / 296 |
| Funciones | 97.97 % | 97 / 99 |
| Ramas | 97.85 % | 228 / 233 |
| Sentencias | 99.37 % | 316 / 318 |

## Resultado por módulo

| Módulo | Archivos | Líneas | Funciones | Ramas | Sentencias | < 80 % |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| asistente-normativo | 5 | 98.70 % | 95.00 % | 96.15 % | 98.84 % | 0 |
| fuentes-publicas | 1 | 100 % | 100 % | 100 % | 100 % | 0 |
| normativa-tramites | 4 | 100 % | 100 % | 100 % | 100 % | 0 |
| oferta-educativa | 9 | 100 % | 100 % | 97.18 % | 100 % | 0 |
| perfil-familiar | 11 | 100 % | 100 % | 100 % | 100 % | 0 |
| `shared/kernel` | 5 | 100 % | 95.65 % | 93.75 % | 97.83 % | 0 |

## Cobertura incompleta restante

No hay archivos bajo 80 %. Las métricas parciales más bajas, aún sobre el umbral, son:

| Archivo | Métrica parcial | Cobertura |
| --- | --- | ---: |
| `src/shared/kernel/event-bus.ts` | Ramas | 80 % |
| `src/modules/oferta-educativa/domain/programas.ts` | Ramas | 89.47 % |
| `src/modules/asistente-normativo/application/explicar-resultado.ts` | Funciones | 91.67 % |
| `src/modules/asistente-normativo/domain/fragmentar.ts` | Ramas | 94.44 % |

Los archivos de tipos/interfaces sin código ejecutable tienen denominador cero y Vitest los reporta con 100 %; no representan lógica ejecutada. El detalle numérico por módulo y los archivos con cobertura parcial están en [`cobertura.json`](./cobertura.json).
