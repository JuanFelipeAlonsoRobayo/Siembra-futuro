import { ZodError } from 'zod';
import { ErrorDominio, ErrorInfraestructura, type Logger } from '@/shared/kernel';

export interface ErrorDeCampo {
  readonly campo: string;
  readonly codigo?: string;
  readonly mensaje: string;
}

/** Cuerpo `application/problem+json` (RFC 9457) con extensiones del proyecto. */
export interface Problema {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly detail: string;
  readonly instance?: string;
  readonly codigo: string;
  readonly requestId: string;
  readonly errores?: ReadonlyArray<ErrorDeCampo>;
}

export const TIPO_PROBLEMA_BASE = 'https://siembra-futuro.local/problemas/';

export function respuestaProblema(problema: Problema): Response {
  return new Response(JSON.stringify(problema), {
    status: problema.status,
    headers: { 'content-type': 'application/problem+json; charset=utf-8' },
  });
}

export class ErrorContenidoNoSoportado extends Error {
  readonly codigo = 'ENTRADA_INVALIDA';

  constructor() {
    super('El Content-Type debe ser application/json.');
    this.name = 'ErrorContenidoNoSoportado';
  }
}

/** Extrae `detalles.errores` si tiene la forma { campo, codigo?, mensaje }[]. */
function erroresDeCampo(detalles?: Readonly<Record<string, unknown>>): ErrorDeCampo[] | undefined {
  const errores = detalles?.errores;
  if (!Array.isArray(errores)) return undefined;
  return errores
    .filter(
      (e): e is ErrorDeCampo => typeof e?.campo === 'string' && typeof e?.mensaje === 'string',
    )
    .map(({ campo, codigo, mensaje }) => ({ campo, codigo, mensaje }));
}

const ESTADO_POR_TIPO = { VALIDACION: 400, PII_PROHIBIDA: 400, NO_ENCONTRADO: 404 } as const;

/**
 * Traduce cualquier error a `problem+json` (IMP-08):
 * dominio → 4xx · entrada inválida → 400 · infraestructura → 503 · inesperado → 500 sin detalles.
 */
export function errorARespuesta(
  error: unknown,
  contexto: { requestId: string; instancia: string; logger: Logger },
): Response {
  const { requestId, instancia, logger } = contexto;

  if (error instanceof ErrorContenidoNoSoportado) {
    logger.warn({ codigo: error.codigo, status: 415 }, 'tipo de contenido no soportado');
    return respuestaProblema({
      type: TIPO_PROBLEMA_BASE + 'entrada_invalida',
      title: 'Tipo de contenido no soportado',
      status: 415,
      detail: error.message,
      instance: instancia,
      codigo: error.codigo,
      requestId,
    });
  }

  if (error instanceof ErrorDominio) {
    const status = ESTADO_POR_TIPO[error.tipo];
    logger.warn({ codigo: error.codigo, status }, 'error de dominio');
    return respuestaProblema({
      type: TIPO_PROBLEMA_BASE + error.codigo.toLowerCase(),
      title: error.tipo === 'NO_ENCONTRADO' ? 'Recurso no encontrado' : 'Solicitud inválida',
      status,
      detail: error.message,
      instance: instancia,
      codigo: error.codigo,
      requestId,
      ...(erroresDeCampo(error.detalles) ? { errores: erroresDeCampo(error.detalles) } : {}),
    });
  }

  if (error instanceof ZodError) {
    const errores = error.issues.map((issue) => ({
      campo: issue.path.join('.') || '(raíz)',
      mensaje: issue.message,
    }));
    logger.warn(
      { codigo: 'ENTRADA_INVALIDA', campos: errores.map((e) => e.campo) },
      'entrada inválida',
    );
    return respuestaProblema({
      type: TIPO_PROBLEMA_BASE + 'entrada_invalida',
      title: 'Solicitud inválida',
      status: 400,
      detail: 'La solicitud no cumple el contrato de la API.',
      instance: instancia,
      codigo: 'ENTRADA_INVALIDA',
      requestId,
      errores,
    });
  }

  if (error instanceof ErrorInfraestructura) {
    logger.error({ err: error, dependencia: error.dependencia }, 'dependencia no disponible');
    return respuestaProblema({
      type: TIPO_PROBLEMA_BASE + 'servicio_no_disponible',
      title: 'Servicio no disponible',
      status: 503,
      detail: 'Una dependencia del sistema no está disponible. Intente de nuevo más tarde.',
      instance: instancia,
      codigo: 'SERVICIO_NO_DISPONIBLE',
      requestId,
    });
  }

  logger.error({ err: error }, 'error inesperado');
  return respuestaProblema({
    type: TIPO_PROBLEMA_BASE + 'error_interno',
    title: 'Error interno',
    status: 500,
    detail: 'Ocurrió un error inesperado. Use el requestId para reportarlo.',
    instance: instancia,
    codigo: 'ERROR_INTERNO',
    requestId,
  });
}
