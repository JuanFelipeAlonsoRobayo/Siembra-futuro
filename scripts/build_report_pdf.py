#!/usr/bin/env python3
"""Genera el PDF del Entregable 1 (`docs/entregable-1/grupo-4-e1.pdf`).

Pipeline:
  1. Renderiza los diagramas Mermaid (`docs/specs/diagrams/*.mmd`) a SVG con
     `@mermaid-js/mermaid-cli` usando Microsoft Edge como navegador headless.
  2. Convierte `docs/entregable-1/grupo-4-e1.md` a HTML (tablas GFM, bloques
     de código Gherkin, portada y hoja de estilos de impresión).
  3. Inserta los diagramas renderizados como figuras y agrega el Anexo A con la
     matriz de trazabilidad `docs/specs/rtm.csv`.
  4. Imprime el HTML a PDF con Edge (`--headless=new --print-to-pdf`).
  5. Numera las páginas y fija los metadatos del documento con PyMuPDF.

Requisitos: Python 3.10+, `markdown` (obligatorio), `pymupdf` (opcional, para
numeración/metadatos), Node.js con `npx` y Microsoft Edge instalado.

Uso:
    python scripts/build_report_pdf.py [--out docs/entregable-1/grupo-4-e1.pdf]
"""

from __future__ import annotations

import argparse
import base64
import csv
import html
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE_MD = ROOT / "docs" / "entregable-1" / "grupo-4-e1.md"
RTM_CSV = ROOT / "docs" / "specs" / "rtm.csv"
DEFAULT_OUT = ROOT / "docs" / "entregable-1" / "grupo-4-e1.pdf"

DIAGRAMS = [
    ("bounded-contexts", ROOT / "docs" / "specs" / "diagrams" / "bounded-contexts.mmd"),
    ("flujo-timeline", ROOT / "docs" / "specs" / "diagrams" / "flujo-timeline.mmd"),
]

EDGE_CANDIDATES = [
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
    Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
    Path("/usr/bin/microsoft-edge"),
    Path("/usr/bin/google-chrome"),
]

FOOTER_LEFT = "Grupo 04 · Siembra Futuro · Entregable 1 · v0.1.0"

FIG_WIDTH_MM = 277  # ancho útil de una página A4 horizontal con márgenes de 10 mm


def safe_write(stream, message: str) -> None:
    """Escribe sin romper en consolas con codificación limitada (cp932, cp850…)."""
    try:
        print(message, file=stream)
    except UnicodeEncodeError:
        encoding = getattr(stream, "encoding", None) or "utf-8"
        print(message.encode(encoding, "replace").decode(encoding, "replace"), file=stream)


def log(message: str) -> None:
    safe_write(sys.stdout, f"[build-pdf] {message}")


def die(message: str) -> None:
    safe_write(sys.stderr, f"[build-pdf] ERROR: {message}")
    raise SystemExit(1)


def find_edge() -> Path:
    env = os.environ.get("EDGE_PATH")
    if env and Path(env).exists():
        return Path(env)
    for candidate in EDGE_CANDIDATES:
        if candidate.exists():
            return candidate
    found = shutil.which("msedge") or shutil.which("google-chrome") or shutil.which("chromium")
    if found:
        return Path(found)
    die("no se encontró Microsoft Edge ni Chrome; define EDGE_PATH")


def npx_command(args: list[str]) -> list[str]:
    npx = shutil.which("npx") or shutil.which("npx.cmd")
    if not npx:
        die("no se encontró `npx` en PATH (requerido para renderizar Mermaid)")
    if npx.lower().endswith((".cmd", ".bat")):
        return ["cmd.exe", "/c", npx, *args]
    return [npx, *args]


def render_mermaid(name: str, mmd: Path, svg: Path, force: bool) -> Path:
    if svg.exists() and not force:
        log(f"reutiliza diagrama {svg.name}")
        return svg
    if not mmd.exists():
        die(f"no existe el diagrama fuente {mmd}")
    svg.parent.mkdir(parents=True, exist_ok=True)
    env = os.environ.copy()
    env["PUPPETEER_SKIP_DOWNLOAD"] = "true"
    env["PUPPETEER_EXECUTABLE_PATH"] = str(find_edge())
    cmd = npx_command(
        [
            "--yes",
            "@mermaid-js/mermaid-cli",
            "-i",
            str(mmd),
            "-o",
            str(svg),
            "-b",
            "transparent",
            "-s",
            "2",
        ]
    )
    log(f"renderizando {mmd.name} → {svg.name}")
    result = subprocess.run(cmd, cwd=ROOT, env=env, capture_output=True, text=True)
    if not svg.exists() or svg.stat().st_size == 0:
        die(f"falló el render de {mmd.name}:\n{result.stdout}\n{result.stderr}")
    return svg


def svg_data_uri(svg: Path) -> str:
    payload = base64.b64encode(svg.read_bytes()).decode("ascii")
    return f"data:image/svg+xml;base64,{payload}"


def figure(svg: Path, caption: str, css_class: str) -> str:
    return (
        f'<figure class="fig {css_class}">'
        f'<img src="{svg_data_uri(svg)}" alt="{html.escape(caption)}">'
        f"<figcaption>{caption}</figcaption>"
        "</figure>"
    )


def build_cover() -> str:
    return """
<section class="cover">
  <div class="cover-eyebrow">Entregable 1 · Informe Técnico</div>
  <h1 class="cover-title">Siembra Futuro</h1>
  <p class="cover-tagline">Lo que tu hijo necesita, en el momento justo</p>
  <p class="cover-sub">
    Diseño dirigido por el dominio (DDD), especificación formal de requisitos (SDD)
    y escenarios ejecutables (BDD) para una plataforma determinista que integra
    trámites oficiales, colegios (Saber 11) y oferta de educación superior en Colombia.
  </p>
  <table class="cover-meta">
    <tr><th>Grupo</th><td><strong>Grupo 04</strong></td></tr>
    <tr>
      <th>Integrantes</th>
      <td>
        Juan Felipe Alonso Robayo<br>
        Edgar Fernando Vega Morales<br>
        Juan David Carranza Sánchez
      </td>
    </tr>
    <tr><th>Repositorio</th><td>github.com/JuanFelipeAlonsoRobayo/Siembra-futuro</td></tr>
    <tr><th>Versión</th><td>Tag / Release <code>v0.1.0</code></td></tr>
    <tr><th>Fecha de entrega</th><td>30 de noviembre de 2026</td></tr>
  </table>
  <div class="cover-note">
    11 requisitos especificados (6 funcionales y 5 no funcionales) · 23 escenarios Gherkin ·
    3 Bounded Contexts · 2 diagramas
  </div>
</section>
"""


def build_annex() -> str:
    if not RTM_CSV.exists():
        die(f"no existe {RTM_CSV}")
    with RTM_CSV.open(encoding="utf-8", newline="") as handle:
        rows = list(csv.DictReader(handle))
    if not rows:
        die("la matriz RTM está vacía")

    total_scenarios = sum(
        len([s for s in row["escenarios"].split(";") if s.strip()]) for row in rows
    )

    body = []
    for row in rows:
        scenarios = [s.strip() for s in row["escenarios"].split(";") if s.strip()]
        scenarios_html = "<br>".join(f"• {html.escape(s)}" for s in scenarios)
        feature_path = html.escape(row["archivo_feature"].replace("docs/specs/", "", 1))
        body.append(
            "<tr>"
            f'<td class="req">{html.escape(row["req_id"])}</td>'
            f'<td>{html.escape(row["tipo"])}</td>'
            f'<td>{html.escape(row["bounded_context"])}</td>'
            f'<td>{html.escape(row["resumen"])}</td>'
            f'<td class="path">{feature_path}</td>'
            f'<td class="esc">{scenarios_html}</td>'
            f'<td class="status">{html.escape(row["estado_validacion"])}</td>'
            "</tr>"
        )

    return f"""
<section class="annex">
  <h2>Anexo A. Matriz de Trazabilidad de Requisitos (RTM)</h2>
  <p class="annex-intro">
    Contenido íntegro de <code>docs/specs/rtm.csv</code>: <strong>{len(rows)} requisitos</strong>
    ({sum(1 for r in rows if r["tipo"] == "Funcional")} funcionales y
    {sum(1 for r in rows if r["tipo"] != "Funcional")} no funcionales) y
    <strong>{total_scenarios} escenarios Gherkin</strong> trazados a
    <code>docs/specs/features/*.feature</code> (rutas de la columna «Archivo .feature»
    relativas a <code>docs/specs/</code>). Estado de validación:
    <strong>PASS / VALIDADO</strong> tras la auditoría con la skill
    <code>spec-rtm-auditor</code>; la matriz se regenera desde las etiquetas
    <code>@RF-XX</code> / <code>@NFR-XX</code> y toda discrepancia entre
    <code>ddd.md</code>, <code>sdd.md</code> y los <code>.feature</code> se reporta
    como hallazgo.
  </p>
  <table class="rtm">
    <colgroup>
      <col style="width: 8%">
      <col style="width: 6.5%">
      <col style="width: 12.5%">
      <col style="width: 24%">
      <col style="width: 13%">
      <col style="width: 30%">
      <col style="width: 6%">
    </colgroup>
    <thead>
      <tr>
        <th>Requisito</th>
        <th>Tipo</th>
        <th>Bounded Context</th>
        <th>Resumen</th>
        <th>Archivo .feature</th>
        <th>Escenarios cubiertos</th>
        <th>Estado</th>
      </tr>
    </thead>
    <tbody>
      {''.join(body)}
    </tbody>
  </table>
</section>
"""


CSS = """
@page { size: A4 portrait; margin: 20mm 18mm 20mm; }
@page wide { size: A4 landscape; margin: 12mm 10mm; }

* { box-sizing: border-box; }

html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }

body {
  margin: 0;
  font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  font-size: 10.2pt;
  line-height: 1.46;
  color: #1c1c1c;
}

/* ---------- Portada ---------- */
.cover {
  min-height: 228mm;
  display: flex;
  flex-direction: column;
  justify-content: center;
  break-after: page;
}
.cover-eyebrow {
  font-size: 10pt;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #2e7d32;
  font-weight: 700;
}
.cover-title {
  font-size: 40pt;
  line-height: 1.05;
  margin: 4mm 0 2mm;
  color: #14401a;
  letter-spacing: -0.02em;
  border: 0;
  padding: 0;
}
.cover-tagline {
  font-size: 14pt;
  font-style: italic;
  color: #3d6b43;
  margin: 0 0 8mm;
}
.cover-sub {
  font-size: 10.5pt;
  color: #333;
  max-width: 150mm;
  text-align: left;
  border-left: 3pt solid #a5d6a7;
  padding-left: 4mm;
  margin: 0 0 12mm;
}
.cover-meta {
  width: 100%;
  border-collapse: collapse;
  font-size: 9.6pt;
  margin: 0;
}
.cover-meta th {
  width: 34mm;
  text-align: left;
  font-weight: 600;
  color: #2e7d32;
  background: #f1f8f2;
  border: 0.5pt solid #cfe3d3;
  padding: 2.2mm 3mm;
  vertical-align: top;
}
.cover-meta td {
  border: 0.5pt solid #cfe3d3;
  padding: 2.2mm 3mm;
}
.cover-note {
  margin-top: 10mm;
  font-size: 9pt;
  color: #555;
  border-top: 0.8pt solid #cfe3d3;
  padding-top: 3mm;
}

/* ---------- Jerarquía ---------- */
h1 {
  font-size: 19pt;
  color: #14401a;
  margin: 0 0 6mm;
  break-after: avoid;
}
h2 {
  font-size: 15pt;
  color: #14401a;
  margin: 9mm 0 3.5mm;
  padding-bottom: 1.6mm;
  border-bottom: 1.1pt solid #a5d6a7;
  break-after: avoid;
}
h3 {
  font-size: 11.8pt;
  color: #1b5e20;
  margin: 6.5mm 0 2.5mm;
  break-after: avoid;
}
h4 {
  font-size: 10.6pt;
  color: #2e7d32;
  margin: 5mm 0 2mm;
  break-after: avoid;
}
p, li { text-align: left; }
p { margin: 0 0 3mm; }
ul, ol { margin: 0 0 3.5mm; padding-left: 5.5mm; }
li { margin-bottom: 1.2mm; }
li > p { margin: 0; }
li > p + p { margin-top: 1.5mm; }
strong { color: #12210f; }
hr { border: 0; border-top: 0.6pt solid #e0e0e0; margin: 6mm 0; }

a { color: #1b5e20; text-decoration: none; }

code {
  font-family: "Cascadia Mono", Consolas, "Courier New", monospace;
  font-size: 0.9em;
  background: #f2f5f2;
  border: 0.4pt solid #e2e8e3;
  border-radius: 1.2mm;
  padding: 0 0.4mm;
}
pre {
  background: #f7f9f7;
  border-left: 2.4pt solid #2e7d32;
  border-radius: 1.2mm;
  padding: 3mm 3.5mm;
  margin: 3mm 0 4mm;
  font-size: 8.3pt;
  line-height: 1.4;
  white-space: pre-wrap;
  break-inside: avoid;
}
pre code {
  background: none;
  border: 0;
  padding: 0;
  font-size: 1em;
}

/* ---------- Tablas ---------- */
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 8.5pt;
  margin: 3mm 0 4.5mm;
}
thead { display: table-header-group; }
th, td {
  border: 0.5pt solid #b9c9bb;
  padding: 1.8mm 2.2mm;
  vertical-align: top;
  text-align: left;
}
th {
  background: #e8f3e9;
  color: #14401a;
  font-weight: 600;
  font-size: 8.4pt;
}
tbody tr:nth-child(even) td { background: #fbfdfb; }
tr { break-inside: avoid; }

/* ---------- Saltos y tablas densas ---------- */
.pb { break-after: page; height: 0; }
table.findings { font-size: 7.9pt; line-height: 1.34; }
table.findings th { font-size: 7.9pt; }
table.findings th, table.findings td { padding: 1.3mm 1.8mm; }

table.nfr td:first-child,
table.nfr th:first-child { width: 19mm; white-space: nowrap; }

/* ---------- Figuras ---------- */.fig {
  margin: 4mm 0 5mm;
  padding: 0;
  text-align: center;
  break-inside: avoid;
}
.fig img { display: block; margin: 0 auto; }
.fig figcaption {
  font-size: 8.6pt;
  color: #4a4a4a;
  margin-top: 2.5mm;
  text-align: center;
}
.fig-wide {
  page: wide;
  break-before: page;
  break-after: page;
  min-height: 180mm;
  display: flex;
  flex-direction: column;
  justify-content: center;
  margin: 0;
}
.fig-wide img { width: 100%; max-width: 277mm; height: auto; }
.fig-tall img { max-height: 208mm; width: auto; max-width: 100%; }

/* ---------- Anexo A ---------- */
.annex { page: wide; break-before: page; }
.annex h2 { margin-top: 0; font-size: 13.5pt; }
.annex-intro { font-size: 9pt; margin-bottom: 3.5mm; text-align: left; }
table.rtm { font-size: 7.1pt; line-height: 1.26; table-layout: fixed; }
table.rtm th { font-size: 7.1pt; }
table.rtm th, table.rtm td { padding: 1.05mm 1.7mm; }
table.rtm td.req { font-family: "Cascadia Mono", Consolas, monospace; font-weight: 700; color: #14401a; }
table.rtm td.path { font-family: "Cascadia Mono", Consolas, monospace; font-size: 6.4pt; color: #37474f; overflow-wrap: break-word; }
table.rtm td.esc { font-size: 6.9pt; }
table.rtm td.status { font-size: 6.6pt; font-weight: 700; color: #1b5e20; }
.annex-foot { font-size: 8pt; color: #555; margin-top: 4mm; text-align: left; }
"""


def normalize_lists(text: str) -> str:
    """Normaliza listas del Markdown para que Python-Markdown las estructure bien.

    - Reindenta los sub-elementos (2-3 espacios) a 4, que es lo que exige el parser.
    - Deja una línea en blanco entre elementos consecutivos: sin ella el parser
      fusiona elementos de distinto tipo (p. ej. un `1.` seguido de un `-`) dentro
      del párrafo del elemento anterior.
    """
    import re

    list_item = re.compile(r"^(?P<indent>[ ]*)(?P<marker>[-*+]|\d+[.)])\s+(?P<rest>\S.*)$")

    def reindent(line: str) -> str:
        match = list_item.match(line)
        if match and 0 < len(match.group("indent")) < 4:
            return "    " + match.group("marker") + " " + match.group("rest")
        return line

    lines = [reindent(line) for line in text.splitlines()]
    out: list[str] = []
    in_fence = False
    for line in lines:
        if line.strip().startswith("```"):
            in_fence = not in_fence
            out.append(line)
            continue
        if not in_fence and list_item.match(line) and out and out[-1].strip():
            out.append("")
        out.append(line)
    return "\n".join(out)


def markdown_to_html(source: str, figures: dict[str, str]) -> str:
    try:
        import markdown
    except ImportError:
        die("falta la dependencia `markdown` (pip install markdown)")

    text = source
    # La portada ya muestra el título del informe.
    lines = text.splitlines()
    if lines and lines[0].startswith("# "):
        del lines[0]
        while lines and lines[0].strip() in ("", "---"):
            del lines[0]
    text = "\n".join(lines)

    text = normalize_lists(text)

    # §7 arranca en página nueva para que su tabla de hallazgos no quede partida.
    text = text.replace(
        "## 7. Hallazgos y Lecciones Aprendidas (Findings)",
        '<div class="pb"></div>\n\n## 7. Hallazgos y Lecciones Aprendidas (Findings)',
        1,
    )

    # La referencia a la fuente Mermaid se sustituye por los diagramas renderizados.
    text = text.replace(
        "*(Fuente Mermaid en `docs/specs/diagrams/bounded-contexts.mmd`)*:",
        "",
    )

    anchor = "### 3.4 Lenguaje Ubicuo (extracto)"
    if anchor not in text:
        die("no se encontró el ancla de §3.4 para insertar los diagramas")
    text = text.replace(anchor, figures["block"] + "\n" + anchor, 1)

    body = markdown.markdown(
        text,
        extensions=["tables", "fenced_code", "sane_lists", "attr_list"],
        output_format="html5",
    )
    return mark_tables(body)


TABLE_MARKERS = {
    "4.2 Requisitos No Funcionales": "nfr",
    "7. Hallazgos": "findings",
}


def mark_tables(body: str) -> str:
    """Añade clases a tablas concretas para ajustes de maquetación."""
    for marker, css_class in TABLE_MARKERS.items():
        position = body.find(marker)
        if position == -1:
            continue
        start = body.find("<table>", position)
        if start == -1:
            continue
        body = body[:start] + f'<table class="{css_class}">' + body[start + len("<table>") :]
    return body


def build_html(body: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Siembra Futuro — Entregable 1 (Grupo 04)</title>
<meta name="author" content="Grupo 04: Juan Felipe Alonso Robayo, Edgar Fernando Vega Morales, Juan David Carranza Sánchez">
<meta name="description" content="Informe técnico DDD, SDD y BDD de Siembra Futuro">
<style>{CSS}</style>
</head>
<body>
{build_cover()}
<main>
{body}
</main>
{build_annex()}
</body>
</html>
"""


def html_to_pdf(html_path: Path, pdf_path: Path, edge: Path) -> None:
    pdf_path.parent.mkdir(parents=True, exist_ok=True)
    if pdf_path.exists():
        pdf_path.unlink()
    profile = Path(tempfile.mkdtemp(prefix="sf-edge-"))
    cmd = [
        str(edge),
        "--headless=new",
        "--disable-gpu",
        "--no-pdf-header-footer",
        "--print-to-pdf-no-header",
        "--virtual-time-budget=30000",
        f"--user-data-dir={profile}",
        f"--print-to-pdf={pdf_path}",
        html_path.as_uri(),
    ]
    log("imprimiendo HTML → PDF con Edge")
    subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    if not pdf_path.exists() or pdf_path.stat().st_size < 20_000:
        die(f"Edge no generó el PDF en {pdf_path}")


def stamp_pdf(pdf_path: Path) -> int:
    try:
        import fitz  # PyMuPDF
    except ImportError:
        log("PyMuPDF no disponible: se omite numeración de páginas y metadatos")
        return 0

    doc = fitz.open(pdf_path)
    total = doc.page_count
    color = (0.42, 0.42, 0.42)
    size = 7.2
    for index, page in enumerate(doc, start=1):
        rect = page.rect
        page.insert_text((28, rect.height - 16), FOOTER_LEFT, fontsize=size, fontname="helv", color=color)
        label = f"Página {index} de {total}"
        width = fitz.get_text_length(label, fontname="helv", fontsize=size)
        page.insert_text((rect.width - 28 - width, rect.height - 16), label, fontsize=size, fontname="helv", color=color)

    doc.set_metadata(
        {
            "title": "Siembra Futuro — Entregable 1 (Grupo 04)",
            "author": "Juan Felipe Alonso Robayo; Edgar Fernando Vega Morales; Juan David Carranza Sánchez",
            "subject": "Informe técnico DDD / SDD / BDD — Siembra Futuro v0.1.0",
            "keywords": "DDD, SDD, BDD, Gherkin, RTM, Colombia, Siembra Futuro",
            "creator": "scripts/build_report_pdf.py",
            "producer": "Microsoft Edge + PyMuPDF",
        }
    )
    tmp = pdf_path.with_suffix(".tmp.pdf")
    doc.save(tmp, garbage=3, deflate=True)
    doc.close()
    tmp.replace(pdf_path)
    return total


def main() -> None:
    parser = argparse.ArgumentParser(description="Genera el PDF del Entregable 1 de Siembra Futuro.")
    parser.add_argument("--out", default=str(DEFAULT_OUT), help="ruta del PDF de salida")
    parser.add_argument("--force-mermaid", action="store_true", help="re-renderiza los diagramas Mermaid")
    args = parser.parse_args()

    out = Path(args.out)
    if not out.is_absolute():
        out = (ROOT / out).resolve()

    if not SOURCE_MD.exists():
        die(f"no existe {SOURCE_MD}")

    build_dir = Path(tempfile.mkdtemp(prefix="sf-pdf-"))
    svg_paths: dict[str, Path] = {}
    for name, mmd in DIAGRAMS:
        svg_paths[name] = render_mermaid(name, mmd, build_dir / f"{name}.svg", args.force_mermaid)

    figures_block = (
        figure(
            svg_paths["bounded-contexts"],
            "Figura 1. Context Map: Bounded Contexts, Anti-Corruption Layer y capa asistiva GenAI (RAG + MCP).",
            "fig-wide",
        )
        + "\n"
        + figure(
            svg_paths["flujo-timeline"],
            "Figura 2. Flujo determinista de la línea de tiempo por hijo (validación del perfil, evaluación de trámites y oferta educativa).",
            "fig-tall",
        )
    )

    source = SOURCE_MD.read_text(encoding="utf-8")
    body = markdown_to_html(source, {"block": figures_block})
    document = build_html(body)

    html_path = build_dir / "grupo-4-e1.html"
    html_path.write_text(document, encoding="utf-8")

    html_to_pdf(html_path, out, find_edge())
    pages = stamp_pdf(out)

    size_kb = out.stat().st_size / 1024
    log(f"OK → {out.relative_to(ROOT) if out.is_relative_to(ROOT) else out} ({pages or '?'} páginas, {size_kb:.0f} KB)")


if __name__ == "__main__":
    main()
