import { randomUUID } from 'node:crypto';
import type { Logger } from '@/shared/kernel';
import { obtenerLogger } from '../logger';
import { errorARespuesta } from './problema';

export interface ContextoApi {
  readonly requestId: string;
  readonly logger: Logger;
}

type ContextoRuta<P> = { params: Promise<P> };

export type FuncionApi<P> = (req: Request, ctx: ContextoApi, params: P) => Promise<Response>;

/** Solo se acepta un `x-request-id` del cliente si es seguro para registrar en logs. */
const REQUEST_ID_VALIDO = /^[A-Za-z0-9-]{8,64}$/;

export function resolverRequestId(cabecera: string | null): string {
  return cabecera && REQUEST_ID_VALIDO.test(cabecera) ? cabecera : randomUUID();
}

/**
 * Envuelve un Route Handler (IMP-08, ADR-008):
 * - asigna o propaga `x-request-id` y lo devuelve en la respuesta;
 * - registra una línea por petición (sin cuerpo ni datos del perfil);
 * - traduce cualquier error a `application/problem+json`.
 */
export function manejadorApi<P = Record<string, string>>(
  modulo: string,
  funcion: FuncionApi<P>,
  opciones: { logger?: Logger } = {},
) {
  return async (req: Request, contextoRuta?: ContextoRuta<P>): Promise<Response> => {
    const inicio = performance.now();
    const requestId = resolverRequestId(req.headers.get('x-request-id'));
    const ruta = new URL(req.url).pathname;
    const logger = (opciones.logger ?? obtenerLogger()).child({ requestId, modulo });

    let respuesta: Response;
    try {
      const params = contextoRuta ? await contextoRuta.params : ({} as P);
      respuesta = await funcion(req, { requestId, logger }, params);
    } catch (error) {
      respuesta = errorARespuesta(error, { requestId, instancia: ruta, logger });
    }

    respuesta.headers.set('x-request-id', requestId);
    logger.info(
      {
        metodo: req.method,
        ruta,
        status: respuesta.status,
        duracionMs: Math.round((performance.now() - inicio) * 100) / 100,
      },
      'peticion atendida',
    );
    return respuesta;
  };
}
