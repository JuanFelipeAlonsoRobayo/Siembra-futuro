# AGENTS.md — Siembra Futuro

Proyecto: **Siembra Futuro** — plataforma determinista para padres en Colombia que integra trámites oficiales, colegios (Saber 11) y oferta de educación superior/becas por perfil de hijo.

## Reglas obligatorias del proyecto
1. **Motor determinista**: Todas las reglas de trámites y elegibilidad a gratuidad provienen de normas oficiales colombianas verificadas (Registraduría, MinSalud PAI, Decreto 64/2020, ICFES, Ley 1861/2017, Reglamento Operativo de Gratuidad v8). No inventar requisitos ni usar predicciones probabilísticas en el MVP.
2. **Privacidad de menores (Ley 1581 de 2012)**: Prohibido almacenar documentos de identidad (NUIP, TI, CC), nombres completos reales o datos sensibles de salud. Solo se usa `alias`, `fechaNacimiento`, `sexoRegistrado` y `municipioCodigoDane`.
3. **Fuente de verdad de especificaciones**:
   - Modelo de dominio (DDD): `docs/specs/ddd.md`
   - Especificación formal (SDD + NFRs): `docs/specs/sdd.md`
   - Escenarios BDD (Gherkin): `docs/specs/features/*.feature`
   - Matriz de trazabilidad (RTM): `docs/specs/rtm.csv`
   - Diagramas Mermaid: `docs/specs/diagrams/*.mmd`
   - Bitácora de prompts y validaciones: `docs/specs/prompt-logbook.md`
4. **Skills disponibles** (en `.opencode/skills/`):
   - `ddd-to-bdd-impact`: Propaga cambios de reglas de dominio/DDD hacia `sdd.md` y `docs/specs/features/*.feature`.
   - `spec-rtm-auditor`: Audita consistencia entre DDD, SDD y BDD, detecta alucinaciones/ambigüedades y actualiza `docs/specs/rtm.csv`.
