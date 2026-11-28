# ADR-002: Normalización DIVIPOLA (ACL), Persistencia Local-First y Capa Híbrida Determinista + RAG/MCP

- **Estado**: Aceptado
- **Fecha**: 2026-11-28
- **Autores**: Equipo Siembra Futuro

## Contexto
Durante el análisis de dominio y auditoría de especificaciones de **Siembra Futuro** surgieron tres retos arquitectónicos clave:
1. **Heterogeneidad en datos públicos (`datos.gov.co`, ICFES, SNIES)**: Los códigos DANE municipales aparecen truncados sin cero inicial (ej. `5001` en vez de `05001` para Medellín) o con nombres en texto libre (`BOGOTA D.C.` vs `BOGOTÁ, D.C.`), y existen municipios sin sedes universitarias presenciales pero con oferta técnica/tecnológica (SENA/SNIES) o virtual.
2. **Privacidad de menores sin login (Ley 1581 de 2012)**: El MVP excluye autenticación y prohíbe almacenar PII de menores en bases de datos de usuarios, pero el padre necesita conservar su consulta entre sesiones.
3. **Integración de GenAI, Server-Side Agents, RAG y MCP sin sacrificar el determinismo**: El curso exige integrar estas tecnologías en el SDLC, pero un LLM libre no debe decidir si un trámite está vencido o si un joven aplica a Gratuidad.

## Decisión
1. **Anti-Corruption Layer (ACL) con Normalización DIVIPOLA Estricta**:
   - Todo pipeline de ingesta desde ICFES (`.xlsx` y `kgxf-xxbe`) y MEN/SNIES (`2p93-tnnf`) normaliza el código municipal al estándar DIVIPOLA de **5 dígitos exactos** (`LPAD(codigoDane, 5, '0')`) y cataloga `nivelFormacion` (`TECNICO | TECNOLOGICO | UNIVERSITARIO`) y `modalidad` (`PRESENCIAL | VIRTUAL | DISTANCIA`).
2. **Persistencia Local-First / Stateless URL (Cero PII en Servidor)**:
   - El servidor evalúa peticiones *stateless* a partir de `PerfilEvaluacionHijo`. En el cliente, los perfiles (`alias`, `fechaNacimiento`, `sexoRegistrado`, `codigoDane`) se guardan en `localStorage` o en parámetros de URL compartibles, sin tabla de usuarios ni PII persistida en backend.
3. **Patrón Núcleo Determinista + Capa Explicativa Asistida por RAG y MCP (`RF-06`)**:
   - **Núcleo Determinista (Inmutable)**: El cálculo de `EstadoTramite` (`VENCIDO | ACTUAL | FUTURO`) y `EvaluacionGratuidad` (`ELEGIBLE | NO_ELEGIBLE | REQUIERE_VERIFICACION`) es 100% algorítmico.
   - **RAG Normativo**: Indexa los documentos oficiales verificados (Reglamento Operativo de Gratuidad v8, Ley 1861 de 2017, Decreto 64 de 2020, lineamientos PAI 2026, fichas SUIT) para generar un objeto `ExplicacionNormativa` en lenguaje claro para padres, incluyendo obligatoriamente la cita literal y la fuente oficial.
   - **Server-Side Agent + MCP**: Un agente de servidor consume herramientas MCP (`datos-abiertos-colombia-mcp` para Socrata `datos.gov.co` y `suit-normativa-mcp` para fichas SUIT) para asistir en la verificación de vigencia normativa y cortes de datos públicos, sin modificar reglas en producción sin pasar por las skills `ddd-to-bdd-impact` y `spec-rtm-auditor`.

## Consecuencias
- **Positivas**: Cero riesgo de alucinación en decisiones legales, cumplimiento estricto de la Ley 1581 de 2012, cobertura real para municipios sin universidades presenciales y alineación total con el stack GenAI/RAG/MCP del curso.
- **Negativas / Mitigación**: Si el servicio RAG falla o supera el timeout, el sistema entrega de inmediato el resultado determinista con el enlace directo a la `ReferenciaNormativa` oficial (degradación elegante).
