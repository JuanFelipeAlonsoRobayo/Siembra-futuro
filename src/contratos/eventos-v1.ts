import { z } from 'zod';

/**
 * Contratos `zod` de los eventos de dominio v1 (ADR-003, DIS-03).
 *
 * Solo depende de `zod` (regla `contratos-puros`). No incluye `alias`, `fechaNacimiento`,
 * `codigoDane`, `sexoRegistrado` ni datos de salud: los eventos son de observabilidad.
 */

const FechaIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use el formato AAAA-MM-DD');
const OcurridoEn = z.iso.datetime();
const RequestId = z.string().regex(/^[A-Za-z0-9-]{8,64}$/);

const envoltorio = {
  version: z.literal(1),
  ocurridoEn: OcurridoEn,
  requestId: RequestId.optional(),
};

export const EstadoTramiteV1 = z.enum(['VENCIDO', 'ACTUAL', 'FUTURO']);
export const EstadoGratuidadV1 = z.enum(['ELEGIBLE', 'NO_ELEGIBLE', 'REQUIERE_VERIFICACION']);
export const ModoExplicacionV1 = z.enum(['gemini', 'extractivo', 'fake']);
export const MotivoDegradacionV1 = z.enum([
  'SIN_TEXTO_INDEXADO',
  'TIEMPO_AGOTADO',
  'GENERADOR_NO_DISPONIBLE',
  'CITA_NO_VERIFICADA',
]);
export const CausaFallaV1 = z.union([
  z.string().regex(/^HTTP_[1-5][0-9]{2}$/),
  z.enum(['RESPUESTA_INVALIDA', 'OTRO']),
]);

// ---------- LineaDeTiempoCalculada ----------

export const PayloadLineaDeTiempoCalculada = z
  .object({
    edadAnios: z.number().int().min(0).max(30),
    versionCatalogo: z.string().min(1).max(20),
    conteoPorEstado: z
      .object({
        VENCIDO: z.number().int().nonnegative(),
        ACTUAL: z.number().int().nonnegative(),
        FUTURO: z.number().int().nonnegative(),
      })
      .strict(),
  })
  .strict();

export const EventoLineaDeTiempoCalculada = z
  .object({
    nombre: z.literal('LineaDeTiempoCalculada'),
    ...envoltorio,
    payload: PayloadLineaDeTiempoCalculada,
  })
  .strict();

// ---------- EvaluacionGratuidadEmitida ----------

export const PayloadEvaluacionGratuidadEmitida = z
  .object({
    estado: EstadoGratuidadV1,
    criteriosFaltantes: z.number().int().nonnegative(),
  })
  .strict();

export const EventoEvaluacionGratuidadEmitida = z
  .object({
    nombre: z.literal('EvaluacionGratuidadEmitida'),
    ...envoltorio,
    payload: PayloadEvaluacionGratuidadEmitida,
  })
  .strict();

// ---------- ExplicacionGenerada ----------

export const PayloadExplicacionGenerada = z
  .object({
    tema: z.string().regex(/^[A-Z0-9_]{3,60}$/),
    modo: ModoExplicacionV1,
  })
  .strict();

export const EventoExplicacionGenerada = z
  .object({
    nombre: z.literal('ExplicacionGenerada'),
    ...envoltorio,
    payload: PayloadExplicacionGenerada,
  })
  .strict();

// ---------- ExplicacionDegradada ----------

export const PayloadExplicacionDegradada = z
  .object({
    tema: z.string().regex(/^[A-Z0-9_]{3,60}$/),
    modo: ModoExplicacionV1,
    motivo: MotivoDegradacionV1,
    causa: CausaFallaV1.optional(),
  })
  .strict();

export const EventoExplicacionDegradada = z
  .object({
    nombre: z.literal('ExplicacionDegradada'),
    ...envoltorio,
    payload: PayloadExplicacionDegradada,
  })
  .strict();

// ---------- DatasetIngestado (contrato definido; emisión pendiente IMP-05) ----------

export const PayloadDatasetIngestado = z
  .object({
    fuente: z.string().min(1).max(60),
    datasetId: z.string().min(1).max(120),
    fechaCorte: FechaIso,
    hashSha256: z.string().regex(/^[a-f0-9]{64}$/),
    filas: z.number().int().nonnegative(),
    estado: z.enum(['COMPLETO', 'FALLIDO']),
  })
  .strict();

export const EventoDatasetIngestado = z
  .object({
    nombre: z.literal('DatasetIngestado'),
    ...envoltorio,
    payload: PayloadDatasetIngestado,
  })
  .strict();

// ---------- FuenteExternaDegradada (contrato definido; emisión pendiente IMP-05) ----------

export const PayloadFuenteExternaDegradada = z
  .object({
    fuente: z.string().min(1).max(60),
    motivo: z.enum(['TIMEOUT', 'HTTP_ERROR', 'BREAKER_ABIERTO', 'RESPUESTA_INVALIDA']),
    usaSnapshot: z.boolean(),
    causa: CausaFallaV1.optional(),
  })
  .strict();

export const EventoFuenteExternaDegradada = z
  .object({
    nombre: z.literal('FuenteExternaDegradada'),
    ...envoltorio,
    payload: PayloadFuenteExternaDegradada,
  })
  .strict();

/** Catálogo de eventos v1 para validación y pruebas de contrato. */
export const EVENTOS_V1 = {
  LineaDeTiempoCalculada: EventoLineaDeTiempoCalculada,
  EvaluacionGratuidadEmitida: EventoEvaluacionGratuidadEmitida,
  ExplicacionGenerada: EventoExplicacionGenerada,
  ExplicacionDegradada: EventoExplicacionDegradada,
  DatasetIngestado: EventoDatasetIngestado,
  FuenteExternaDegradada: EventoFuenteExternaDegradada,
} as const;

export type NombreEventoV1 = keyof typeof EVENTOS_V1;
export type EventoV1 = z.infer<(typeof EVENTOS_V1)[NombreEventoV1]>;
