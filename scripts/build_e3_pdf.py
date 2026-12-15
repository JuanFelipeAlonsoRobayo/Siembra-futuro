#!/usr/bin/env python3
"""Genera el PDF del informe del Entregable 3 (`docs/entregable-3/grupo-4-e3.pdf`).

Reutiliza el diseño y el proceso de `build_e2_pdf.py`; aquí solo están los textos propios del E3.

Uso (con `markdown` y `weasyprint` instalados, o en Docker: ver README §4.6):
    python scripts/build_e3_pdf.py [--out docs/entregable-3/grupo-4-e3.pdf]
"""

import build_e2_pdf as base

CARPETA = base.ROOT / "docs" / "entregable-3"

base.SOURCE_MD = CARPETA / "grupo-4-e3.md"
base.DEFAULT_OUT = CARPETA / "grupo-4-e3.pdf"
base.DELIVERABLE = "Entregable 3"
base.SUBTITLE = "Informe técnico del Entregable 3"
base.VERSION = "v1.0.0"
base.DATE = "14 de diciembre de 2026"
base.REPO = "github.com/JuanFelipeAlonsoRobayo/Siembra-futuro · rama <code>entregable-3</code> · tag <code>v1.0.0</code>"
base.TEAM = [
    ("Juan David Carranza Sánchez", "jdcarranzas@unal.edu.co", "Skills de seguridad y pruebas, mutación, operación e informe"),
    ("Juan Felipe Alonso Robayo", "Alonsofelipe8888@gmail.com", "Cobertura, rendimiento, modelado de amenazas y hardening"),
    ("Edgar Fernando Vega Morales", "ferchogmv15@gmail.com", "Golden Dataset, graders, juez LLM y calibración"),
]
base.STATS = [
    ("243", "pruebas unitarias"),
    ("38/38", "pruebas de seguridad"),
    ("36/36", "mutantes detectados"),
    ("20", "tareas evaluadas"),
]
base.TOC_NOTE = """<p><strong>Evidencia:</strong> cada cifra remite a un archivo de
    <code>docs/entregable-3/evidencia/</code> o <code>evals/reportes/</code>.</p>
    <p><strong>Fuente de verdad:</strong> rama <code>entregable-3</code> del repositorio.</p>"""
base.DESCRIPTION = "Informe técnico del Entregable 3 de Siembra Futuro: pruebas, seguridad, evaluación del código de la IA y operación."
base.KEYWORDS = "Siembra Futuro, pruebas, STRIDE, OWASP, evals, LLM-as-a-judge, Ley 1581, Entregable 3"

# La captura cabe en la página de la sección 1.2 sin dejar un hueco.
base.IMAGE_CLASSES["11-linea-de-tiempo.png"] = "fig-chica"
base.CSS += ".fig-chica img { width: 54mm; }"

if __name__ == "__main__":
    base.main()
