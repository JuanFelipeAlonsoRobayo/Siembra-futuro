# Contratos de eventos de dominio — API v1

> Fuente de verdad de los esquemas: [`src/contratos/eventos-v1.ts`](../../src/contratos/eventos-v1.ts).
> Referencias: [ADR-003](../adr/ADR-003-comunicacion-modulos.md), [DIS-03](../../requerimientos/02-diseno/DIS-03-eventos-dominio.md).
> Estado: `v1` congelado. Cualquier cambio incompatible exige `v2`.

## Convenciones

Todos los eventos comparten el mismo sobre (`Envelope`) y se publican en el `EventBus` en memoria
del proceso (`src/shared/kernel/event-bus.ts`) a través de `obtenerEventBus()`
(`src/shared/infrastructure/eventos.ts`).

```ts
interface EventoDominio<TNombre extends string, TPayload> {
  nombre: TNombre;
  version: 1;
  ocurridoEn: string;      // ISO 8601 UTC, p. ej. 2026-12-06T14:03:11.482Z
  requestId?: string;      // x-request-id de la petición que originó el evento
  payload: TPayload;       // sin PII (Ley 1581 de 2012)
}
```

Reglas de privacidad aplicadas a **todos** los payloads:

- No incluyen `alias`, `fechaNacimiento`, `codigoDane`, `sexoRegistrado`, documentos de identidad
  ni datos de salud. `codigoDane` y `sexoRegistrado` se omiten incluso cuando no son PII directa,
  porque combinados con `edadAnios` reducen el anonimato (decisión DIS-03 del 2026-12-05).
- `requestId` es un identificador opaco de correlación, no un identificador de persona.
- Los esquemas usan `.strict()`: un campo no declarado invalida el evento.

Suscriptores actuales: el bus registra un único suscriptor de observabilidad por evento
(`src/shared/infrastructure/eventos.ts:23-33`) que escribe nombre, versión, `requestId` y payload en
el log estructurado. No hay consumidores de negocio en el MVP: los eventos son de observabilidad e
invalidación futura de caché (ADR-003).

| Evento | Versión | Emisor | Suscriptores | Estado de emisión |
|---|---|---|---|---|
| `LineaDeTiempoCalculada` | 1 | `normativa-tramites` | Log de observabilidad | Implementado |
| `EvaluacionGratuidadEmitida` | 1 | `oferta-educativa` | Log de observabilidad | Implementado |
| `ExplicacionGenerada` | 1 | `asistente-normativo` | Log de observabilidad | Implementado |
| `ExplicacionDegradada` | 1 | `asistente-normativo` | Log de observabilidad | Implementado |
| `DatasetIngestado` | 1 | `fuentes-publicas` (ETL) | Log de observabilidad | Contrato definido; emisión pendiente (IMP-05 recortado a COULD) |
| `FuenteExternaDegradada` | 1 | `fuentes-publicas` (ETL) | Log de observabilidad | Contrato definido; emisión pendiente (IMP-05 recortado a COULD) |

---

## 1. `LineaDeTiempoCalculada`

- **Emisor:** `calcularLineaDeTiempo` — `src/modules/normativa-tramites/application/calcular-linea-de-tiempo.ts:18-27`.
- **Cuándo:** después de generar la línea de tiempo determinista de RF-02.
- **Payload:** edad, versión del catálogo y conteo por estado. No incluye sexo, municipio ni nombre.

```ts
const PayloadLineaDeTiempoCalculada = z.object({
  edadAnios: z.number().int().min(0).max(30),
  versionCatalogo: z.string().min(1).max(20),
  conteoPorEstado: z.object({
    VENCIDO: z.number().int().nonnegative(),
    ACTUAL: z.number().int().nonnegative(),
    FUTURO: z.number().int().nonnegative(),
  }).strict(),
}).strict();
```

```json
{
  "nombre": "LineaDeTiempoCalculada",
  "version": 1,
  "ocurridoEn": "2026-12-06T14:03:11.482Z",
  "requestId": "3f2a9c1e-7b44-4d1e-9a0b-6c5d8e2f1a30",
  "payload": {
    "edadAnios": 18,
    "versionCatalogo": "2026-12-05.v1",
    "conteoPorEstado": { "VENCIDO": 3, "ACTUAL": 2, "FUTURO": 3 }
  }
}
```

## 2. `EvaluacionGratuidadEmitida`

- **Emisor:** `evaluarElegibilidadGratuidad` — `src/modules/oferta-educativa/application/evaluar-elegibilidad-gratuidad.ts:23-32`.
- **Cuándo:** después de evaluar los criterios de Gratuidad v8 (RF-05).
- **Payload:** solo el estado y cuántos criterios faltan. Las respuestas del padre (Sisbén, estrato,
  población priorizada) nunca salen del caso de uso.

```ts
const PayloadEvaluacionGratuidadEmitida = z.object({
  estado: z.enum(['ELEGIBLE', 'NO_ELEGIBLE', 'REQUIERE_VERIFICACION']),
  criteriosFaltantes: z.number().int().nonnegative(),
}).strict();
```

```json
{
  "nombre": "EvaluacionGratuidadEmitida",
  "version": 1,
  "ocurridoEn": "2026-12-06T14:05:42.011Z",
  "requestId": "8d1c4b7a-2e93-4f60-b5a1-0c9e7f3d2b84",
  "payload": { "estado": "ELEGIBLE", "criteriosFaltantes": 0 }
}
```

## 3. `ExplicacionGenerada`

- **Emisor:** `explicarResultado` — `src/modules/asistente-normativo/application/explicar-resultado.ts:82-101`.
- **Cuándo:** la explicación termina sin degradación (modo extractivo sin generador, o generador con
  cita literal verificada).
- **Payload:** tema del catálogo y modo de generación. No incluye el texto generado ni datos del perfil.

```ts
const PayloadExplicacionGenerada = z.object({
  tema: z.string().regex(/^[A-Z0-9_]{3,60}$/),
  modo: z.enum(['gemini', 'extractivo', 'fake']),
}).strict();
```

```json
{
  "nombre": "ExplicacionGenerada",
  "version": 1,
  "ocurridoEn": "2026-12-06T14:07:19.905Z",
  "requestId": "5b6e2f8c-1a47-4c09-8d3e-7f2a9b4c6e10",
  "payload": { "tema": "DEFINICION_SITUACION_MILITAR", "modo": "gemini" }
}
```

## 4. `ExplicacionDegradada`

- **Emisor:** `explicarResultado` — `src/modules/asistente-normativo/application/explicar-resultado.ts:82-101, 106-152`.
- **Cuándo:** no hay texto indexado, se agota el tiempo, el generador falla o la cita no es literal.
  La respuesta mantiene el `estado` determinista y usa la cita extractiva.
- **Payload:** tema, modo, motivo de degradación y, solo si aplica, la categoría de la falla. Nunca
  incluye el mensaje del error ni la respuesta del modelo.

```ts
const PayloadExplicacionDegradada = z.object({
  tema: z.string().regex(/^[A-Z0-9_]{3,60}$/),
  modo: z.enum(['gemini', 'extractivo', 'fake']),
  motivo: z.enum([
    'SIN_TEXTO_INDEXADO',
    'TIEMPO_AGOTADO',
    'GENERADOR_NO_DISPONIBLE',
    'CITA_NO_VERIFICADA',
  ]),
  causa: z.union([
    z.string().regex(/^HTTP_[1-5][0-9]{2}$/),
    z.enum(['RESPUESTA_INVALIDA', 'OTRO']),
  ]).optional(),
}).strict();
```

```json
{
  "nombre": "ExplicacionDegradada",
  "version": 1,
  "ocurridoEn": "2026-12-06T14:08:03.377Z",
  "requestId": "c7a1f0d4-6b28-4e51-9f3a-2d8c5b7e1a96",
  "payload": {
    "tema": "DEFINICION_SITUACION_MILITAR",
    "modo": "extractivo",
    "motivo": "GENERADOR_NO_DISPONIBLE",
    "causa": "HTTP_429"
  }
}
```

## 5. `DatasetIngestado`

- **Emisor previsto:** ETL de `fuentes-publicas` (IMP-05). Hoy el MVP carga datos semilla con
  `scripts/seed/cargar-semilla.ts` y **no emite** este evento.
- **Cuándo (contrato):** cada carga de un dataset público que registra un `dataset_snapshot`.
- **Payload:** procedencia, fecha de corte, hash del archivo, filas cargadas y estado. Sin datos de personas.

```ts
const PayloadDatasetIngestado = z.object({
  fuente: z.string().min(1).max(60),
  datasetId: z.string().min(1).max(120),
  fechaCorte: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hashSha256: z.string().regex(/^[a-f0-9]{64}$/),
  filas: z.number().int().nonnegative(),
  estado: z.enum(['COMPLETO', 'FALLIDO']),
}).strict();
```

```json
{
  "nombre": "DatasetIngestado",
  "version": 1,
  "ocurridoEn": "2026-12-06T03:00:00.000Z",
  "payload": {
    "fuente": "ICFES",
    "datasetId": "kgxf-xxbe",
    "fechaCorte": "2024-12-31",
    "hashSha256": "9f2c1d7e4b8a6c0d3e5f7a9b1c2d4e6f8a0b2c4d6e8f0a1b3c5d7e9f1a2b4c6d",
    "filas": 1511,
    "estado": "COMPLETO"
  }
}
```

## 6. `FuenteExternaDegradada`

- **Emisor previsto:** ACL/ETL de `fuentes-publicas` (IMP-05). La consulta en vivo con circuit
  breaker y fallback a snapshot está recortada a COULD; hoy el servicio lee siempre el snapshot local.
- **Cuándo (contrato):** el portal oficial agota el tiempo, responde error o el breaker está abierto
  y se sirve el último snapshot.
- **Payload:** fuente, motivo, si se usó snapshot y categoría de la falla. Sin datos de personas.

```ts
const PayloadFuenteExternaDegradada = z.object({
  fuente: z.string().min(1).max(60),
  motivo: z.enum(['TIMEOUT', 'HTTP_ERROR', 'BREAKER_ABIERTO', 'RESPUESTA_INVALIDA']),
  usaSnapshot: z.boolean(),
  causa: z.union([
    z.string().regex(/^HTTP_[1-5][0-9]{2}$/),
    z.enum(['RESPUESTA_INVALIDA', 'OTRO']),
  ]).optional(),
}).strict();
```

```json
{
  "nombre": "FuenteExternaDegradada",
  "version": 1,
  "ocurridoEn": "2026-12-06T03:00:02.184Z",
  "payload": {
    "fuente": "SNIES",
    "motivo": "BREAKER_ABIERTO",
    "usaSnapshot": true,
    "causa": "HTTP_503"
  }
}
```

---

## Verificación de privacidad

| Campo prohibido | ¿Aparece en algún payload? | Evidencia |
|---|---|---|
| `alias` | No | `grep -R "alias" src/contratos/eventos-v1.ts` → sin resultados |
| `fechaNacimiento` | No | `grep -R "fechaNacimiento" src/contratos/eventos-v1.ts` → sin resultados |
| `codigoDane` / `municipio` | No | Se envía `versionCatalogo` y conteos, no el municipio |
| `sexoRegistrado` | No | Decisión DIS-03: omitido por reducción de anonimato |
| Documentos de identidad / salud | No | Los payloads solo contienen enums, conteos y metadatos de dataset |

Los esquemas se validaron contra payloads reales de los cuatro emisores implementados con
`EVENTOS_V1[nombre].safeParse(...)`. `npm run test` incluye las pruebas de determinismo y
`tests/integration/esquema-sin-pii.test.ts` verifica el esquema de persistencia.
