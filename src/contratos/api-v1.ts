import { z } from 'zod';

/**
 * Contratos HTTP de /api/v1 (DIS-02). Fuente única para:
 *  - validación en los Route Handlers,
 *  - generación de docs/api/openapi.yaml (`npm run openapi:gen`),
 *  - cliente tipado de la interfaz.
 * Solo depende de zod (regla `contratos-puros` de dependency-cruiser).
 * Regla de privacidad: ninguna solicitud acepta `alias`, nombres ni documentos de identidad.
 */

export const FechaIso = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use el formato AAAA-MM-DD')
  .meta({ description: 'Fecha ISO-8601 (AAAA-MM-DD)', example: '2012-05-10' });

export const SexoRegistrado = z.enum(['MASCULINO', 'FEMENINO']);
export const EstadoTramite = z.enum(['VENCIDO', 'ACTUAL', 'FUTURO']);
export const EstadoBloque = z.enum(['ACTIVO', 'FUERA_DE_RANGO', 'ETAPA_FUTURA']);

export const Municipio = z
  .object({
    codigoDane: z.string().regex(/^\d{5}$/),
    nombre: z.string(),
    departamento: z.string(),
  })
  .meta({ id: 'Municipio' });

// ---------- POST /api/v1/linea-de-tiempo (RF-01, RF-02) ----------

export const SolicitudLineaDeTiempo = z
  .object({
    fechaNacimiento: FechaIso,
    sexoRegistrado: SexoRegistrado,
    codigoDane: z
      .string()
      .meta({ description: 'Código DIVIPOLA de 4 o 5 dígitos; se normaliza a 5', example: '5001' }),
    fechaReferencia: FechaIso.optional().meta({
      description: 'Fecha de evaluación; por defecto, hoy en Colombia',
    }),
  })
  .strict()
  .meta({ id: 'SolicitudLineaDeTiempo' });

export const ReferenciaNormativa = z
  .object({
    entidad: z.string(),
    norma: z.string(),
    urlOficial: z.url(),
    fechaVerificacion: FechaIso,
    metodoVerificacion: z.enum(['HTTP_200', 'INDICE_BUSCADOR']),
  })
  .meta({ id: 'ReferenciaNormativa' });

export const ItemTramite = z
  .object({
    codigo: z.string(),
    nombre: z.string(),
    entidad: z.string(),
    estado: EstadoTramite,
    rangoEdad: z.object({
      minValor: z.number().int(),
      maxValor: z.number().int(),
      unidad: z.enum(['DIAS', 'ANIOS']),
    }),
    referenciaNormativa: ReferenciaNormativa,
  })
  .meta({ id: 'ItemTramite' });

export const Bloque = z.object({ estado: EstadoBloque, aviso: z.string().optional() });

export const RespuestaLineaDeTiempo = z
  .object({
    perfil: z.object({
      edadAnios: z.number().int(),
      edadDias: z.number().int(),
      fechaReferencia: FechaIso,
      municipio: Municipio,
    }),
    tramites: z.object({
      versionCatalogo: z.string(),
      items: z.array(ItemTramite),
      resumen: z.object({
        VENCIDO: z.number().int(),
        ACTUAL: z.number().int(),
        FUTURO: z.number().int(),
      }),
    }),
    bloques: z.object({ colegios: Bloque, educacionSuperior: Bloque }),
  })
  .meta({ id: 'RespuestaLineaDeTiempo' });

// ---------- GET /api/v1/municipios?q= (RF-01) ----------

export const ConsultaMunicipios = z.object({
  q: z
    .string()
    .max(60)
    .meta({ description: 'Nombre (sin tildes) o código DANE', example: 'medellin' }),
});

export const RespuestaMunicipios = z
  .object({ items: z.array(Municipio) })
  .meta({ id: 'RespuestaMunicipios' });

// ---------- Salud ----------

export const RespuestaSalud = z.object({ estado: z.literal('ok'), servicio: z.string() });
export const RespuestaPreparacion = z.object({
  estado: z.enum(['listo', 'no_listo']),
  chequeos: z.object({
    baseDatos: z.enum(['ok', 'error', 'ausente']),
    pgvector: z.enum(['ok', 'error', 'ausente']),
  }),
});

// ---------- Errores (RFC 9457) ----------

export const Problema = z
  .object({
    type: z.string(),
    title: z.string(),
    status: z.number().int(),
    detail: z.string(),
    instance: z.string().optional(),
    codigo: z.string(),
    requestId: z.string(),
    errores: z
      .array(z.object({ campo: z.string(), codigo: z.string().optional(), mensaje: z.string() }))
      .optional(),
  })
  .meta({ id: 'Problema' });

export type SolicitudLineaDeTiempo = z.infer<typeof SolicitudLineaDeTiempo>;
export type RespuestaLineaDeTiempo = z.infer<typeof RespuestaLineaDeTiempo>;
export type RespuestaMunicipios = z.infer<typeof RespuestaMunicipios>;
export type ProblemaApi = z.infer<typeof Problema>;
