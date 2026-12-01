# Siembra Futuro

> *Lo que tu hijo necesita, en el momento justo.*

Plataforma de software **determinista** para padres y acudientes en Colombia que integra en una sola **línea de tiempo por hijo**:
- **Trámites normativos** por edad y sexo (`VENCIDO`, `ACTUAL`, `FUTURO`) basados en fuentes oficiales (Registraduría, MinSalud PAI, Decreto 64/2020, ICFES, Ley 1861/2017).
- **Colegios del municipio** ordenados por puntaje global Saber 11 (hijos de 3 a 17 años).
- **Educación superior y becas** (SNIES/MEN, Política de Gratuidad v8, Distinción Andrés Bello e ICETEX informativo para 15+ años).
- **Capa explicativa asistida por RAG y MCP** (`RF-06`) que traduce normas oficiales con cita literal sin alterar jamás las decisiones deterministas.
- **Privacidad por diseño (Ley 1581 de 2012)**: sin login ni almacenamiento de PII en servidor (`alias`, `fechaNacimiento`, `sexoRegistrado` y `codigoDane` DIVIPOLA).

---

## Estructura del Repositorio (`v0.1.0` — Entregable 1)

```text
.
├── AGENTS.md                                      # Reglas globales del proyecto para OpenCode
├── .opencode/skills/
│   ├── ddd-to-bdd-impact/SKILL.md                 # Skill 1: impacto incremental DDD -> SDD/BDD
│   └── spec-rtm-auditor/SKILL.md                  # Skill 2: auditoría de consistencia y RTM
├── docs/
│   ├── adr/
│   │   ├── ADR-001-stack.md                       # Next.js + TypeScript + PostgreSQL (Monolito Modular)
│   │   └── ADR-002-datos-y-genai.md               # Normalización DIVIPOLA, Local-First y RAG/MCP
│   ├── entregable-1/
│   │   ├── grupo-4-e1.md                          # Informe técnico Entregable 1
│   │   └── grupo-4-e1.pdf                         # PDF de entrega (diagramas + Anexo A RTM)
│   └── specs/
│       ├── ddd.md                                 # Problema en Colombia, Bounded Contexts, Lenguaje Ubicuo, Agregados
│       ├── sdd.md                                 # Requisitos Funcionales (RF-01..RF-06) y NFRs cuantitativos (NFR-01..NFR-05)
│       ├── rtm.csv                                # Matriz de Trazabilidad (11 requisitos, 100% cobertura BDD)
│       ├── prompt-logbook.md                      # Bitácora de Prompt Engineering y validaciones en OpenCode
│       ├── diagrams/
│       │   ├── bounded-contexts.mmd               # Context Map y arquitectura híbrida (Mermaid)
│       │   └── flujo-timeline.mmd                 # Flujo de generación de LineaDeTiempo (Mermaid)
│       └── features/                              # 23 escenarios Gherkin (Given-When-Then)
│           ├── tramites-normativos.feature
│           ├── colegios-saber11.feature
│           ├── universidades-becas.feature
│           └── nfrs-calidad.feature
├── scripts/
│   └── build_report_pdf.py                        # Markdown + Mermaid -> PDF (Edge headless)
```

---

## Arquitectura Propuesta
- **Stack (ADR-001)**: Next.js (TypeScript full-stack) + PostgreSQL en **Monolito Modular** (`PerfilFamiliar`, `NormativaYTramites`, `OfertaEducativaYBecas`).
- **Datos y GenAI (ADR-002)**: Anti-Corruption Layer (ACL) con normalización DIVIPOLA de 5 dígitos, persistencia *Local-First* sin login y capa explicativa **RAG + Server-Side Agent + MCP** de solo lectura sobre el núcleo determinista.

## Validación de Especificaciones con OpenCode
El repositorio incluye dos skills reutilizables en `.opencode/skills/`:
- `spec-rtm-auditor`: valida trazabilidad bidireccional `SDD ↔ BDD ↔ RTM`, Lenguaje Ubicuo, NFRs cuantitativos y cero PII (`Resultado: PASS`, 11/11 requisitos, 23 escenarios).
- `ddd-to-bdd-impact`: evalúa cambios normativos de forma incremental sin reescribir especificaciones desde cero.

## Generación del PDF del Entregable 1
`docs/entregable-1/grupo-4-e1.pdf` se regenera desde el Markdown con:

```bash
python scripts/build_report_pdf.py            # reutiliza los SVG ya renderizados
python scripts/build_report_pdf.py --force-mermaid   # vuelve a renderizar los diagramas
```

El script renderiza los diagramas Mermaid (`@mermaid-js/mermaid-cli`), convierte el Markdown a HTML con tablas y bloques Gherkin, construye el Anexo A desde `docs/specs/rtm.csv`, imprime a PDF con Microsoft Edge headless y numera las páginas. Requiere Python 3.10+, `markdown`, `pymupdf` (opcional), Node.js y Edge.
