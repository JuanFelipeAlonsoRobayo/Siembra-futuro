# DOC-02 — Informe `grupo-4-e2.pdf` (≤ 20 páginas)

| Campo | Valor |
|---|---|
| Estado | ✅ Completado |
| Prioridad | MUST |
| Responsable | Edgar Fernando Vega Morales |
| Trazabilidad | Enunciado §4.1 |
| Depende de | B-02, B-06, ARQ-06, DIS-04, IA-05 |

## Descripción
Redactar `docs/entregable-2/grupo-4-e2.md` y exportarlo a PDF.

## Criterios de aceptación
- [x] Sección 1 Equipo y Roles (3 integrantes, ver B-02)
- [x] Sección 2 Resumen del sistema y prototipo + enlace a la rama `entregable-2`
- [x] Sección 3 Arquitectura (dominios, diagramas, 5+ decisiones, tabla comparativa)
- [x] Sección 4 Diseño detallado (BD, contratos de API y eventos, 3 secuencias)
- [x] Sección 5 Construcción con IA y revisión humana
- [x] Sección 6 Limitaciones, hallazgos y lecciones
- [x] PDF ≤ 20 páginas

## Tareas
- [x] Redactar
- [x] Exportar a PDF
- [x] Revisión cruzada del equipo

## Evidencia
- Prompt / herramienta IA: **Claude Code** (Claude Opus 5.5) y **OpenCode** (DeepSeek V4.1 Flash Free). El informe se redactó a partir de la rama `entregable-2` y se compiló con **WeasyPrint 70.0** mediante `scripts/build_e2_pdf.py` (Markdown → HTML → PDF, imágenes embebidas como *data URI*).
- Artefactos: `docs/entregable-2/grupo-4-e2.md` (fuente), `docs/entregable-2/grupo-4-e2.pdf` (entregable) y `scripts/build_e2_pdf.py` (build reproducible).
- Revisión humana: verificación de las 6 secciones del enunciado §4.1, del enlace a <https://github.com/JuanFelipeAlonsoRobayo/Siembra-futuro/tree/entregable-2>, de las 10 figuras (2 capturas + 4 C4/despliegue + modelo de datos + 3 secuencias) y del TOC paginado. `pdfinfo` confirma **18 páginas A4** (≤ 20); `pdfimages -list` confirma las 10 imágenes y `pdftoppm` permitió revisar visualmente las 18 páginas.
- Commits / PR: rama `entregable-2` (pendiente de commit al cierre de la sesión).
