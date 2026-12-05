# ADR-009: Estrategia de pruebas — Vitest, Cucumber-js sobre los `.feature` del E1, fast-check y k6

- **Estado**: Aceptado
- **Fecha**: 2026-12-05
- **Autores**: Equipo Siembra Futuro (Grupo 04)
- **Requerimientos**: CAL-01..CAL-09 · **NFR**: NFR-01..NFR-05

## Contexto
El Entregable 1 dejó **23 escenarios Gherkin** trazados en la RTM y **5 NFR cuantitativos**. Todo el código del Entregable 2 lo genera la IA, que tiende a escribir pruebas que pasan sin verificar nada (pruebas tautológicas o que simulan el propio código bajo prueba). La estrategia de pruebas tiene que demostrar que el sistema cumple las especificaciones, no solo que "hay pruebas".

## Alternativas consideradas
| Criterio | A. Vitest + Cucumber-js + fast-check + k6 | B. Solo Vitest | C. Jest + Playwright E2E |
|---|---|---|---|
| Ejecuta los `.feature` del E1 tal cual | Sí | No (reescritura manual) | No |
| Determinismo (NFR-05) con muchos casos | Pruebas por propiedades | Casos puntuales | Casos puntuales |
| Latencia y throughput (NFR-01..03) | k6 con umbrales P95/P99 | No | No |
| Velocidad con TypeScript/ESM | Alta | Alta | Media |

## Decisión
| Nivel | Herramienta | Qué verifica | Requerimiento |
|---|---|---|---|
| Unitario | Vitest | `domain/` de todos los módulos (≥ 90 % de cobertura) | CAL-01 |
| BDD | Cucumber-js (`# language: es`) | Los 23 escenarios de `docs/specs/features/`, sin modificarlos | CAL-02 |
| Contrato | Vitest | Guardia determinista con explicador malicioso | CAL-03 |
| Integración | Vitest + PostgreSQL real (servicio `db`) | Cada endpoint: camino feliz + error `problem+json` | CAL-04 |
| Privacidad | Vitest + `information_schema` + logs | 0 columnas prohibidas; logs sin `fechaNacimiento` | CAL-05 |
| Propiedades | fast-check | Misma entrada ⇒ misma salida (1 000 ejecuciones) | CAL-06 |
| Carga | k6 (thresholds `p(95)<150`, `p(99)<300`, etc.) | NFR-01..03 | CAL-07 |
| Fallos | Vitest con dobles de red | Degradación y breakers | CAL-08 |
| CI | GitHub Actions | Todo lo anterior salvo carga | CAL-09 |

Reglas contra pruebas engañosas (las aplica la skill `gherkin-step-implementer` y la revisión humana):
1. Prohibido simular (*mock*) el motor determinista en las pruebas que lo verifican.
2. Prohibidas las aserciones tautológicas o que solo comprueban que algo "está definido".
3. `fechaReferencia` siempre fija mediante `Clock` inyectado.
4. Prueba de mutación manual: al romper una regla (p. ej. situación militar para `FEMENINO`) debe fallar al menos una prueba; se documenta en `/skills/revision-humana.md`.

## Consecuencias
- **Positivas**: trazabilidad directa RTM → `.feature` → prueba ejecutable; NFR verificados con números.
- **Negativas**: más herramientas que configurar; los resultados de k6 en un portátil con Docker Desktop no representan producción.
- **Mitigación**: se documenta el entorno de medición y se reportan los resultados reales aunque no alcancen la meta.
