#!/usr/bin/env python3
"""Genera el PDF del informe del Entregable 2 (`docs/entregable-2/grupo-4-e2.pdf`).

Pipeline:
  1. Lee `docs/entregable-2/grupo-4-e2.md` y convierte el cuerpo (desde la
     sección 1) a HTML con tablas GFM y bloques de código.
  2. Embebe las capturas y los diagramas como data URI para que el PDF sea
     autocontenido y ninguna imagen dependa de rutas relativas.
  3. Añade portada, tabla de contenido con números de página y hoja de estilos
     de impresión A4.
  4. Imprime el HTML a PDF con WeasyPrint.

Requisitos: Python 3.10+ y `weasyprint` (ver README de la sección de pruebas).

Uso:
    python scripts/build_e2_pdf.py [--out docs/entregable-2/grupo-4-e2.pdf]
"""

from __future__ import annotations

import argparse
import base64
import re
import sys
from pathlib import Path

try:
    import markdown
    from weasyprint import HTML
except ImportError as exc:  # pragma: no cover - mensaje para el usuario
    raise SystemExit(
        "Faltan dependencias: instala `markdown` y `weasyprint` "
        "(por ejemplo, en un venv: `pip install markdown weasyprint`)."
    ) from exc

ROOT = Path(__file__).resolve().parents[1]
SOURCE_MD = ROOT / "docs" / "entregable-2" / "grupo-4-e2.md"
DEFAULT_OUT = ROOT / "docs" / "entregable-2" / "grupo-4-e2.pdf"

TITLE = "Siembra Futuro"
SUBTITLE = "Informe técnico del Entregable 2"
TAGLINE = "Lo que tu hijo necesita, en el momento justo."
VERSION = "v0.2.0"
DATE = "7 de diciembre de 2026"
REPO = "github.com/JuanFelipeAlonsoRobayo/Siembra-futuro · rama <code>entregable-2</code>"

TEAM = [
    ("Juan David Carranza Sánchez", "jdcarranzas@unal.edu.co", "Arquitectura, núcleo determinista y RAG"),
    ("Juan Felipe Alonso Robayo", "Alonsofelipe8888@gmail.com", "Base de datos, contratos, frontend y datos"),
    ("Edgar Fernando Vega Morales", "ferchogmv15@gmail.com", "Skills, pruebas, Docker y documentación"),
]

# Textos propios de cada informe; `build_e3_pdf.py` los reemplaza y reutiliza el resto.
DELIVERABLE = "Entregable 2"
STATS = [
    ("8", "endpoints REST"),
    ("6", "eventos de dominio"),
    ("206", "pruebas unitarias"),
    ("0", "campos de PII"),
]
TOC_NOTE = """<p><strong>Figuras incluidas:</strong> 2 capturas del prototipo, 4 diagramas C4/despliegue,
        1 modelo de datos y 3 diagramas de secuencia.</p>
        <p><strong>Fuente de verdad:</strong> rama <code>entregable-2</code> del repositorio y
        documentación en <code>docs/</code>, <code>requerimientos/</code> y <code>skills/</code>.</p>"""
DESCRIPTION = "Informe técnico del Entregable 2 de Siembra Futuro: arquitectura, diseño detallado, construcción con IA y limitaciones."
KEYWORDS = "Siembra Futuro, arquitectura, DDD, RAG, Gemini, Ley 1581, Entregable 2"

# Clase CSS por imagen (ancho controlado para que el informe no explote en páginas).
IMAGE_CLASSES = {
    "01-inicio.png": "fig-half",
    "11-linea-de-tiempo.png": "fig-tall",
    "05-explicacion-militar.png": "fig-half",
    "c4-contexto.png": "fig-c4",
    "c4-contenedores.png": "fig-c4",
    "c4-componentes.png": "fig-c4",
    "despliegue.png": "fig-wide",
    "modelo-datos.png": "fig-wide",
    "secuencia-linea-de-tiempo.png": "fig-wide",
    "secuencia-oferta-gratuidad.png": "fig-seq",
    "secuencia-explicacion-rag.png": "fig-seq",
}

IMAGE_RE = re.compile(
    r'(?:<p>\s*)?<img\s+alt="([^"]*)"\s+src="([^"]+)"\s*/?>(?:\s*</p>)?',
    re.IGNORECASE,
)


def log(message: str) -> None:
    print(f"[build-e2-pdf] {message}", file=sys.stderr)


def body_markdown(text: str) -> str:
    """Devuelve el Markdown desde la sección 1 (descarta el título e intro)."""
    match = re.search(r"^##\s+1\.\s", text, re.MULTILINE)
    if not match:
        raise SystemExit("No se encontró la sección '## 1.' en el Markdown.")
    return text[match.start() :]


def image_class(src: str) -> str:
    name = Path(src).name
    if name in IMAGE_CLASSES:
        return IMAGE_CLASSES[name]
    if name.startswith("secuencia-"):
        return "fig-seq"
    if name.startswith("c4-"):
        return "fig-c4"
    return "fig-wide"


def embed_images(html_body: str, base_dir: Path) -> str:
    missing: list[str] = []

    def repl(match: re.Match[str]) -> str:
        alt, src = match.group(1), match.group(2)
        if src.startswith("data:"):
            return match.group(0)
        path = (base_dir / src).resolve()
        if not path.exists():
            missing.append(src)
            return match.group(0)
        data = base64.b64encode(path.read_bytes()).decode("ascii")
        suffix = path.suffix.lower().lstrip(".") or "png"
        mime = "jpeg" if suffix in {"jpg", "jpeg"} else suffix
        css = image_class(src)
        return (
            f'<figure class="{css}">'
            f'<img alt="{alt}" src="data:image/{mime};base64,{data}">'
            f"<figcaption>{alt}</figcaption>"
            "</figure>"
        )

    result = IMAGE_RE.sub(repl, html_body)
    if missing:
        raise SystemExit(f"No existen las imágenes: {', '.join(missing)}")
    return result


def build_toc(html_body: str) -> str:
    headings = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', html_body, flags=re.S)
    if not headings:
        return ""
    items = "\n".join(
        f'<li><a href="#{anchor}">{text}</a></li>' for anchor, text in headings
    )
    return f"""
    <section class="toc">
      <h2 class="toc-title">Contenido</h2>
      <ol class="toc-list">
        {items}
      </ol>
      <div class="toc-note">
        {TOC_NOTE}
      </div>
    </section>
    """


def cover_html() -> str:
    rows = "\n".join(
        f"<tr><td><strong>{name}</strong><br><span class=\"mail\">{mail}</span></td>"
        f"<td>{role}</td></tr>"
        for name, mail, role in TEAM
    )
    stats = "\n".join(
        f'<div class="stat"><strong>{value}</strong><span>{label}</span></div>'
        for value, label in STATS
    )
    return f"""
    <section class="cover">
      <div class="cover-band"></div>
      <div class="cover-content">
        <p class="kicker">Ingeniería de Software con IA · Grupo 04</p>
        <h1>{TITLE}</h1>
        <p class="subtitle">{SUBTITLE}</p>
        <p class="tagline">“{TAGLINE}”</p>
        <div class="cover-meta">
          <p><strong>Prototipo:</strong> {VERSION}</p>
          <p><strong>Fecha:</strong> {DATE}</p>
          <p><strong>Repositorio:</strong> {REPO}</p>
        </div>
        <table class="team">
          <thead><tr><th>Integrante</th><th>Rol técnico liderado</th></tr></thead>
          <tbody>{rows}</tbody>
        </table>
        <div class="cover-stats">
          {stats}
        </div>
        <p class="cover-foot">100 % del código y la configuración generado por IA bajo supervisión humana.</p>
      </div>
    </section>
    """


CSS = """
@page {
  size: A4;
  margin: 21mm 18mm 17mm 18mm;
  @top-left {
    content: "Siembra Futuro · Entregable 2";
    font-family: "Adwaita Sans", sans-serif;
    font-size: 7.6pt;
    color: #6b7c6e;
    padding-bottom: 1.2mm;
  }
  @top-right {
    content: "Grupo 04 · v0.2.0";
    font-family: "Adwaita Sans", sans-serif;
    font-size: 7.6pt;
    color: #6b7c6e;
    text-align: right;
    padding-bottom: 1.2mm;
  }
  @bottom-center {
    content: counter(page) " / " counter(pages);
    font-family: "Adwaita Sans", sans-serif;
    font-size: 8pt;
    color: #6b7c6e;
  }
}

@page cover {
  margin: 0;
  @top-left { content: none; border: none; }
  @top-right { content: none; border: none; }
  @bottom-center { content: none; }
}

html {
  font-family: "Adwaita Sans", "Noto Sans", sans-serif;
  font-size: 10pt;
  line-height: 1.38;
  color: #1c241d;
  hyphens: auto;
}

body { margin: 0; }

/* Portada */
.cover {
  page: cover;
  height: 297mm;
  position: relative;
  background: #ffffff;
}
.cover-band {
  height: 38mm;
  background: linear-gradient(105deg, #1b5e20 0%, #2e7d32 55%, #66bb6a 100%);
}
.cover-content {
  padding: 18mm 22mm 0 22mm;
}
.kicker {
  margin: 0 0 4mm 0;
  color: #2e7d32;
  font-size: 10pt;
  font-weight: 700;
  letter-spacing: 0.6pt;
  text-transform: uppercase;
}
.cover h1 {
  margin: 0;
  color: #1b5e20;
  font-size: 34pt;
  line-height: 1.02;
  letter-spacing: -0.6pt;
}
.cover .subtitle {
  margin: 4mm 0 0 0;
  font-size: 19pt;
  color: #37474f;
}
.cover .tagline {
  margin: 7mm 0 12mm 0;
  font-size: 12.5pt;
  color: #558b2f;
  font-style: italic;
}
.cover-meta {
  border-left: 3pt solid #2e7d32;
  padding: 1mm 0 1mm 5mm;
  margin-bottom: 9mm;
  font-size: 9.6pt;
  color: #37474f;
}
.cover-meta p { margin: 1.6mm 0; }
.cover-meta code { background: none; padding: 0; color: #1b5e20; }
.cover table.team {
  width: 100%;
  border-collapse: collapse;
  font-size: 8.8pt;
}
.cover table.team th {
  background: #e8f5e9;
  color: #1b5e20;
  text-align: left;
  padding: 2mm 2.5mm;
  border: 0.4pt solid #a5d6a7;
}
.cover table.team td {
  padding: 2mm 2.5mm;
  border: 0.4pt solid #c8e6c9;
  vertical-align: top;
}
.cover table.team .mail { color: #607d8b; font-size: 8pt; }
.cover-foot {
  position: absolute;
  left: 22mm;
  right: 22mm;
  bottom: 18mm;
  font-size: 8.2pt;
  color: #78909c;
  border-top: 0.4pt solid #c8e6c9;
  padding-top: 2.5mm;
}
.cover-stats {
  margin: 10mm 0 0 0;
  text-align: center;
}
.cover-stats .stat {
  display: inline-block;
  width: 23%;
  padding: 3mm 0;
  margin: 0 0.5%;
  background: #f1f8e9;
  border-top: 2.4pt solid #2e7d32;
}
.cover-stats .stat strong {
  display: block;
  font-size: 18pt;
  line-height: 1;
  color: #1b5e20;
}
.cover-stats .stat span {
  display: block;
  margin-top: 1.4mm;
  font-size: 7.8pt;
  color: #558b2f;
  text-transform: uppercase;
  letter-spacing: 0.3pt;
}

/* Tabla de contenido */
.toc { break-after: page; }
.toc-title {
  font-size: 18pt;
  color: #1b5e20;
  border-bottom: 2pt solid #2e7d32;
  padding-bottom: 2.5mm;
  margin: 0 0 8mm 0;
  break-before: auto;
}
.toc-list {
  list-style: none;
  padding: 0;
  margin: 0;
  font-size: 11pt;
}
.toc-list li {
  margin: 0 0 4.2mm 0;
}
.toc-list a {
  color: #1c241d;
  text-decoration: none;
}
.toc-list a::after {
  content: leader('.') target-counter(attr(href), page);
  color: #2e7d32;
  font-weight: 700;
}
.toc-note {
  margin-top: 14mm;
  padding: 4mm 5mm;
  background: #f1f8e9;
  border-left: 3pt solid #7cb342;
  font-size: 8.8pt;
  color: #455a45;
}
.toc-note p { margin: 1.5mm 0; }

/* Cuerpo */
h2 {
  break-before: page;
  font-size: 17pt;
  line-height: 1.15;
  color: #1b5e20;
  border-bottom: 1.6pt solid #2e7d32;
  padding-bottom: 2mm;
  margin: 0 0 5mm 0;
  break-after: avoid;
  hyphens: none;
}
h3 {
  font-size: 11.6pt;
  color: #2e7d32;
  margin: 5mm 0 1.8mm 0;
  break-after: avoid;
  hyphens: none;
}
p { margin: 0 0 2.6mm 0; text-align: left; }
ul, ol { margin: 0 0 2.8mm 0; padding-left: 6mm; }
li { margin: 0 0 1.3mm 0; text-align: left; }
strong { color: #17251a; }

a { color: #1b5e20; text-decoration: none; }
a:hover { text-decoration: underline; }

code {
  font-family: "Adwaita Mono", monospace;
  font-size: 8.3pt;
  background: #f1f8e9;
  color: #1b5e20;
  padding: 0 0.5mm;
  border-radius: 0.5mm;
  overflow-wrap: anywhere;
  word-break: break-word;
  hyphens: none;
}
hr { display: none; }
pre {
  background: #f7faf6;
  border: 0.4pt solid #dcedc8;
  border-left: 2.4pt solid #7cb342;
  padding: 2.4mm 3mm;
  margin: 2mm 0 4mm 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 8.2pt;
  line-height: 1.3;
}
pre code { background: none; padding: 0; font-size: inherit; white-space: pre-wrap; }

blockquote {
  margin: 2mm 0 4mm 0;
  padding: 2mm 4mm;
  border-left: 2.4pt solid #aed581;
  background: #f9fbe7;
  color: #455a45;
  font-size: 9.2pt;
}

table {
  width: 100%;
  max-width: 100%;
  border-collapse: collapse;
  margin: 2mm 0 4mm 0;
  font-size: 8.1pt;
  line-height: 1.28;
  hyphens: none;
}
thead { display: table-header-group; }
th {
  background: #e8f5e9;
  color: #1b5e20;
  text-align: left;
  font-weight: 700;
  padding: 1.3mm 1.5mm;
  border: 0.4pt solid #a5d6a7;
  white-space: nowrap;
  hyphens: none;
}
td {
  padding: 1.2mm 1.5mm;
  border: 0.4pt solid #cfd8dc;
  vertical-align: top;
  overflow-wrap: break-word;
  word-break: normal;
  hyphens: none;
}
table code {
  white-space: normal;
  overflow-wrap: break-word;
  word-break: normal;
  font-size: 7.7pt;
}
tr { break-inside: avoid; }

figure {
  margin: 2.5mm 0 4.5mm 0;
  text-align: center;
  break-inside: avoid;
}
figure img {
  display: block;
  margin: 0 auto;
  height: auto;
  border: 0.4pt solid #e0e0e0;
}
figcaption {
  margin-top: 1.4mm;
  font-size: 7.9pt;
  line-height: 1.28;
  color: #546e5a;
  font-style: italic;
  text-align: center;
}
.fig-half img { width: 122mm; max-width: 100%; }
.fig-c4 img { width: 120mm; max-width: 100%; }
.fig-wide img { width: 172mm; max-width: 100%; }
.fig-seq img { width: 170mm; max-width: 100%; }
.fig-tall img { width: 78mm; max-width: 100%; }
"""


def build_html(html_body: str) -> str:
    toc = build_toc(html_body)
    css = CSS.replace("Entregable 2", DELIVERABLE).replace("v0.2.0", VERSION)
    return f"""<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>{TITLE} — {SUBTITLE}</title>
  <meta name="author" content="Grupo 04 — Juan David Carranza Sánchez, Juan Felipe Alonso Robayo, Edgar Fernando Vega Morales">
  <meta name="description" content="{DESCRIPTION}">
  <meta name="keywords" content="{KEYWORDS}">
  <style>{css}</style>
</head>
<body>
{cover_html()}
{toc}
{html_body}
</body>
</html>
"""


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="Ruta del PDF de salida")
    parser.add_argument("--html", type=Path, default=None, help="Guardar también el HTML intermedio")
    args = parser.parse_args()

    if not SOURCE_MD.exists():
        raise SystemExit(f"No existe el Markdown de origen: {SOURCE_MD}")

    raw = SOURCE_MD.read_text(encoding="utf-8")
    md = markdown.Markdown(
        extensions=["tables", "fenced_code", "toc", "sane_lists", "attr_list"],
        output_format="html",
    )
    html_body = md.convert(body_markdown(raw))
    html_body = embed_images(html_body, SOURCE_MD.parent)
    document = build_html(html_body)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    if args.html:
        args.html.write_text(document, encoding="utf-8")
        log(f"HTML intermedio: {args.html}")

    log(f"renderizando {args.out.relative_to(ROOT)}…")
    HTML(string=document, base_url=str(SOURCE_MD.parent)).write_pdf(str(args.out))
    log("PDF generado.")


if __name__ == "__main__":
    main()
