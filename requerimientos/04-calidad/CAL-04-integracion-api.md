# CAL-04 — Pruebas de integración de la API con PostgreSQL real

| Campo | Valor |
|---|---|
| Estado | ⬜ Pendiente |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | DIS-02 |
| Depende de | IMP-02..IMP-06 |

## Descripción
Pruebas de cada endpoint contra PostgreSQL real (servicio `db` de docker-compose o Testcontainers).

## Criterios de aceptación
- [ ] Cada endpoint de DIS-02: camino feliz + al menos un error `problem+json`
- [ ] `npm run test:integration` en verde

## Tareas
- [ ] Configurar base de datos de pruebas
- [ ] Generar pruebas (ver `api-contract-sync`)

## Evidencia
- Prompt / herramienta IA:
- Revisión humana:
- Commits / PR:
