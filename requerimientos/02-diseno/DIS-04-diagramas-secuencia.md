# DIS-04 — Diagramas de secuencia de 3 flujos principales

| Campo | Valor |
|---|---|
| Estado | ✅ Hecho (2026-12-06) |
| Prioridad | MUST |
| Responsable | — |
| Trazabilidad | Enunciado §4.1 sección 4 (≥3 flujos) |
| Depende de | DIS-02 |

## Descripción
Diagramas Mermaid en `docs/specs/diagrams/`.

## Criterios de aceptación
- [x] `secuencia-linea-de-tiempo.mmd` (RF-01..RF-04)
- [x] `secuencia-explicacion-rag.mmd` con rama de degradación (RF-06)
- [x] `secuencia-oferta-gratuidad.mmd` (RF-03, RF-04, RF-05)
- [x] Los diagramas coinciden con el código implementado (revisado al final)
- [ ] *(COULD / futuro)* `seq-ingesta-acl.mmd` con circuit breaker y fallback a snapshot (NFR-04): no existe ingesta en vivo porque IMP-05 quedó recortado a COULD

## Tareas
- [x] Generar los diagramas (fuente `.mmd` + PNG en `img/`)
- [x] (COULD) `seq-evaluacion-gratuidad.mmd` → cubierto por `secuencia-oferta-gratuidad.mmd`

## Evidencia
- Prompt / herramienta IA: 3 diagramas de secuencia construidos a partir de los Route Handlers, casos de uso y adaptadores reales; renderizados a PNG con `minlag/mermaid-cli` y Chromium del contenedor.
- Revisión humana: pendiente de firma del equipo.
- Commits / PR: pendiente de commit en la rama `entregable-2`.

## Notas de alcance
Los nombres `secuencia-*` se adoptaron para los tres flujos implementados y sustituyen a los `seq-*` del borrador. El flujo de ingesta ACL no se diagrama porque el MVP no descarga portales en vivo: `scripts/seed/cargar-semilla.ts` carga datos semilla y `CatalogoEducativoDrizzle` lee siempre PostgreSQL. Cuando se implemente IMP-05 se agregará `seq-ingesta-acl.mmd` con breaker y fallback.

### Render reproducible

```bash
for f in secuencia-linea-de-tiempo secuencia-oferta-gratuidad secuencia-explicacion-rag; do
  docker run --rm -u "$(id -u):$(id -g)" \
    -e PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium -e HOME=/tmp \
    -v "$PWD/docs/specs/diagrams:/data" \
    -v /tmp/puppeteer-config.json:/puppeteer-config.json \
    minlag/mermaid-cli -p /puppeteer-config.json \
    -i "/data/$f.mmd" -o "/data/img/$f.png" --size 2000 -b white
done
```

`/tmp/puppeteer-config.json` contiene `{ "args": ["--no-sandbox", "--disable-setuid-sandbox"] }`.
