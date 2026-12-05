# ADR-003: Comunicación entre módulos in-process mediante puertos y eventos de dominio en memoria

- **Estado**: Aceptado
- **Fecha**: 2026-12-05
- **Autores**: Equipo Siembra Futuro (Grupo 04)
- **Requerimientos**: ARQ-01, ARQ-04, DIS-03 · **NFR**: NFR-01, NFR-03, NFR-04

## Contexto
ADR-001 eligió un monolito modular con 3 Bounded Contexts (`PerfilFamiliar`, `NormativaYTramites`, `OfertaEducativaYBecas`). El Entregable 2 agrega dos módulos de soporte (`fuentes-publicas` como ACL e `asistente-normativo` para RAG) y exige explicar cómo se comunican.

Las consultas entre módulos son síncronas y de baja complejidad: `perfil-familiar` entrega un `PerfilEvaluacionHijo` validado y los demás módulos lo consumen. Además hay efectos secundarios (logs, métricas, invalidar caché tras una ingesta) que no deben acoplar a los módulos entre sí.

La meta más exigente es **NFR-01: P95 ≤ 150 ms y P99 ≤ 300 ms** para la línea de tiempo con 50 RPS, y **NFR-03: 100 RPS sostenidos / 250 RPS pico con error ≤ 0,5 %**.

## Alternativas consideradas
| Criterio | A. In-process: puertos + EventBus en memoria | B. Microservicios HTTP/REST o gRPC | C. Monolito + broker (RabbitMQ/Kafka) |
|---|---|---|---|
| Latencia añadida por llamada entre módulos | Despreciable (llamada a función) | Un salto de red por módulo (serialización + red) | Asíncrona; no sirve para consultas síncronas |
| Impacto en NFR-01 (P95 ≤ 150 ms) | Ninguno | Consume presupuesto en cada salto | Neutro para consultas, no las resuelve |
| Puntos de fallo nuevos (NFR-04) | Ninguno | Uno por servicio + red + descubrimiento | El broker |
| Contenedores que operar | 1 app + 1 BD | ≥ 5 servicios + gateway | app + BD + broker |
| Fronteras de módulo | Por reglas de lint (`dependency-cruiser`) + `index.ts` | Físicas (procesos separados) | Por reglas de lint |
| Esfuerzo con 3 personas y 2 días | Bajo | Alto | Medio |

## Decisión
**Alternativa A.**
1. **Consultas**: cada módulo expone un único `index.ts` con casos de uso; los demás módulos lo llaman de forma síncrona en el mismo proceso. Las dependencias se inyectan por puertos (interfaces TypeScript).
2. **Efectos secundarios**: `EventBus` tipado en memoria (`shared/kernel`) con eventos versionados (`v1`) y esquema `zod` (ver `docs/api/eventos.md`). Los suscriptores no pueden lanzar errores hacia el emisor: un fallo en un suscriptor se registra y no afecta la respuesta.
3. **Fronteras**: `dependency-cruiser` (`npm run lint:arch`) y la skill `layer-boundary-guard` impiden importar archivos internos de otro módulo.
4. **HTTP solo hacia afuera**: UI → API (`/api/v1`) y app → Gemini / portales públicos.

## Consecuencias
- **Positivas**: la comunicación interna no consume presupuesto de NFR-01; un solo proceso que escalar horizontalmente para NFR-03 (la app es *stateless*); menos piezas que puedan fallar para NFR-04.
- **Negativas**: los módulos no se despliegan por separado; un fallo de memoria afecta a toda la app. Los eventos en memoria se pierden si el proceso cae.
- **Mitigación**: los eventos solo alimentan observabilidad e invalidación de caché (nada de negocio depende de ellos). Si en el futuro un módulo necesita escalar distinto, su `index.ts` ya es el contrato que se convertiría en API.
