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

// ---------- Oferta educativa: comunes ----------

export const Sector = z.enum(['OFICIAL', 'PRIVADO']);
export const NivelFormacion = z.enum(['TECNICO', 'TECNOLOGICO', 'UNIVERSITARIO']);
export const Modalidad = z.enum(['PRESENCIAL', 'VIRTUAL', 'DISTANCIA']);

const numeroDeConsulta = (porDefecto: number, maximo: number) =>
  z.coerce.number().int().min(1).max(maximo).default(porDefecto);

export const ConsultaPaginada = z.object({
  pagina: numeroDeConsulta(1, 10_000).meta({ description: 'Página (desde 1)' }),
  tamanoPagina: numeroDeConsulta(20, 100).meta({ description: 'Elementos por página (máx. 100)' }),
});

export const PaginacionRespuesta = z.object({
  pagina: z.number().int(),
  tamanoPagina: z.number().int(),
  total: z.number().int(),
});

export const FuenteDatos = z
  .object({
    nombre: z.string(),
    datasetId: z.string(),
    fechaCorte: FechaIso,
  })
  .meta({ id: 'FuenteDatos', description: 'Procedencia del dataset público y su fecha de corte' });

// ---------- GET /api/v1/municipios/{codigoDane}/colegios (RF-03) ----------

export const ColegioSaber11 = z
  .object({
    codigoDaneSede: z.string(),
    nombre: z.string(),
    sector: Sector,
    puntajeGlobal: z.number(),
    periodoIcfes: z.string(),
    numeroEvaluados: z.number().int().nullable(),
  })
  .meta({ id: 'ColegioSaber11' });

export const RespuestaColegios = z
  .object({
    municipio: Municipio,
    fuente: FuenteDatos.extend({ periodoIcfes: z.string() }).nullable(),
    fechaCorteDatos: FechaIso.nullable(),
    usaRespaldo: z.boolean(),
    aviso: z.string().optional(),
    paginacion: PaginacionRespuesta,
    items: z.array(ColegioSaber11),
  })
  .meta({ id: 'RespuestaColegios' });

// ---------- GET /api/v1/municipios/{codigoDane}/programas (RF-04) ----------

export const ConsultaProgramas = ConsultaPaginada.extend({
  sector: Sector.optional(),
  nivelFormacion: NivelFormacion.optional(),
  modalidad: Modalidad.optional(),
});

export const ProgramaSuperior = z
  .object({
    codigoSnies: z.string(),
    institucion: z.string(),
    nombrePrograma: z.string(),
    nivelFormacion: NivelFormacion,
    modalidad: Modalidad,
    sector: Sector,
  })
  .meta({ id: 'ProgramaSuperior' });

export const RespuestaProgramas = z
  .object({
    municipio: Municipio,
    fuente: FuenteDatos.nullable(),
    fechaCorteDatos: FechaIso.nullable(),
    filtros: z.object({
      sector: Sector.optional(),
      nivelFormacion: NivelFormacion.optional(),
      modalidad: Modalidad.optional(),
    }),
    aviso: z.string().optional(),
    ofertaLocal: z.object({ tieneUniversitarioPresencial: z.boolean() }),
    destacados: z
      .object({
        motivo: z.string(),
        tecnicosYTecnologicos: z.array(ProgramaSuperior),
        virtualesYDistancia: z.array(ProgramaSuperior),
      })
      .nullable(),
    paginacion: PaginacionRespuesta,
    items: z.array(ProgramaSuperior),
  })
  .meta({ id: 'RespuestaProgramas' });

// ---------- POST /api/v1/gratuidad/evaluaciones (RF-05) ----------

export const EstadoGratuidad = z.enum(['ELEGIBLE', 'NO_ELEGIBLE', 'REQUIERE_VERIFICACION']);

export const SolicitudEvaluacionGratuidad = z
  .object({
    sectorInstitucion: Sector,
    tieneTituloProfesional: z.boolean().optional(),
    grupoSisben: z.enum(['A', 'B', 'C', 'D', 'NO_REGISTRADO']).optional(),
    estrato: z.enum(['1', '2', '3', '4', '5', '6', 'SIN_ESTRATO']).optional(),
    perteneceGrupoPriorizado: z.boolean().optional().meta({
      description:
        'Pertenece a alguna población de los numerales 3.2 a 3.8 del Art. 11 (indígena, Rrom, NARP, víctima, discapacidad, campesina, privada de la libertad). Se responde sin indicar cuál.',
    }),
  })
  .strict()
  .meta({ id: 'SolicitudEvaluacionGratuidad' });

const CriterioEvaluado = z.object({
  codigo: z.enum(['IES_PUBLICA', 'SIN_TITULO_PROFESIONAL', 'GRUPO_POBLACIONAL']),
  numeral: z.string(),
  descripcion: z.string(),
  detalle: z.string(),
});

export const RespuestaEvaluacionGratuidad = z
  .object({
    estado: EstadoGratuidad,
    criteriosCumplidos: z.array(CriterioEvaluado),
    criteriosNoCumplidos: z.array(CriterioEvaluado),
    criteriosFaltantes: z.array(CriterioEvaluado),
    articulosAplicables: z.array(z.string()),
    referenciaNormativa: ReferenciaNormativa,
    aviso: z.string(),
    lineasInformativas: z.array(
      z.object({ nombre: z.string(), descripcion: z.string(), urlOficial: z.url() }),
    ),
  })
  .meta({ id: 'RespuestaEvaluacionGratuidad' });

// ---------- POST /api/v1/explicaciones (RF-06) ----------

export const EstadoDeterminista = z.enum([...EstadoTramite.options, ...EstadoGratuidad.options]);

export const ContextoExplicacion = z
  .discriminatedUnion('tipo', [
    z.object({ tipo: z.literal('TRAMITE'), perfil: SolicitudLineaDeTiempo }).strict(),
    z.object({ tipo: z.literal('GRATUIDAD'), criterios: SolicitudEvaluacionGratuidad }).strict(),
  ])
  .meta({ id: 'ContextoExplicacion' });

export const SolicitudExplicacion = z
  .object({
    tema: z
      .string()
      .regex(/^[A-Z0-9_]{3,60}$/)
      .meta({
        description: 'Código del trámite (p. ej. SITUACION_MILITAR) o GRATUIDAD',
        example: 'SITUACION_MILITAR',
      }),
    contexto: ContextoExplicacion,
  })
  .strict()
  .meta({ id: 'SolicitudExplicacion' });

export const RespuestaExplicacion = z
  .object({
    tema: z.string(),
    estado: EstadoDeterminista,
    modo: z.enum(['gemini', 'extractivo', 'fake']),
    resumenClaro: z.string().optional(),
    citaLiteral: z.string().optional(),
    articulo: z.string().optional(),
    documento: z.object({ titulo: z.string(), norma: z.string(), urlOficial: z.url() }).optional(),
    referenciaNormativa: ReferenciaNormativa,
    degradado: z.boolean(),
    motivoDegradacion: z
      .enum([
        'SIN_TEXTO_INDEXADO',
        'TIEMPO_AGOTADO',
        'GENERADOR_NO_DISPONIBLE',
        'CITA_NO_VERIFICADA',
      ])
      .optional(),
  })
  .meta({ id: 'RespuestaExplicacion' });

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
export type RespuestaColegios = z.infer<typeof RespuestaColegios>;
export type RespuestaProgramas = z.infer<typeof RespuestaProgramas>;
export type SolicitudEvaluacionGratuidad = z.infer<typeof SolicitudEvaluacionGratuidad>;
export type RespuestaEvaluacionGratuidad = z.infer<typeof RespuestaEvaluacionGratuidad>;
export type SolicitudExplicacion = z.infer<typeof SolicitudExplicacion>;
export type RespuestaExplicacion = z.infer<typeof RespuestaExplicacion>;
