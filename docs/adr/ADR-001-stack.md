# ADR-001: Selección del Stack Tecnológico y Arquitectura Propuesta

- **Estado**: Aceptado
- **Fecha**: 2026-11-28
- **Autores**: Equipo Siembra Futuro

## Contexto
Siembra Futuro es una plataforma determinista de información pública colombiana para padres de familia con un MVP acotado a 2 semanas y un equipo de 3 personas. Además, el ciclo completo del curso contempla evolución hacia técnicas de IA Generativa (RAG, Server-Side Agents y MCP) sobre documentación normativa oficial sin comprometer el núcleo determinista del MVP.

Opciones evaluadas:
1. **Opción A**: TypeScript end-to-end (**Next.js App Router + PostgreSQL + Prisma/Drizzle**).
2. **Opción B**: Backend separado (**Spring Boot o .NET + React + PostgreSQL**).

## Decisión
Se selecciona la **Opción A: Next.js (TypeScript full-stack) + PostgreSQL**, estructurado en **Monolito Modular** alineado a los 3 Bounded Contexts (`PerfilFamiliar`, `NormativaYTramites`, `OfertaEducativaYBecas`).

## Justificación
1. **Velocidad de entrega (plazo MVP de 2 semanas, 3 personas)**: Un solo lenguaje (TypeScript) y un solo repositorio eliminan fricción de contratos DTO, CORS y despliegues duplicados.
2. **Soporte óptimo para agentes de código y MCP**: TypeScript/Next.js cuenta con soporte de primera clase en SDKs de MCP, herramientas SDD/BDD (Cucumber/Playwright) y agentes de código.
3. **Datos relacionales y consultas tabulares**: PostgreSQL maneja eficientemente filtros por municipio DANE, ordenamiento por puntaje Saber 11 y catálogos SNIES sin sobrecarga operativa.
4. **Evolución hacia GenAI/RAG/MCP**: La capa de motor de reglas determinista queda desacoplada en módulos de dominio puros; en fases posteriores se acoplará un Server-Side Agent con RAG (sobre PDFs oficiales como el Reglamento de Gratuidad v8 y fichas SUIT) y servidores MCP de consulta normativa como capa de asistencia explicativa, sin reemplazar las reglas deterministas.

## Consecuencias
- **Positivas**: Menor tiempo de arranque, tipado compartido entre dominio y UI, despliegue sencillo en contenedores.
- **Negativas / Mitigación**: Riesgo de acoplar UI con reglas de negocio; se mitiga aislando el motor determinista en `src/domain/<bounded-context>/` sin dependencias de Next.js.
