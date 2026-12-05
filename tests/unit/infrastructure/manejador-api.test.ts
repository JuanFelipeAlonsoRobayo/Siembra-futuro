import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { manejadorApi, resolverRequestId } from '@/shared/infrastructure/http/manejador-api';
import { ErrorDominio, ErrorInfraestructura } from '@/shared/kernel';
import { loggerCapturado } from './captura-logs';

const URL_PRUEBA = 'http://localhost/api/v1/prueba';

async function invocar(funcion: () => Promise<Response>, cabeceras: Record<string, string> = {}) {
  const captura = loggerCapturado();
  const handler = manejadorApi('prueba', funcion, { logger: captura.logger });
  const respuesta = await handler(new Request(URL_PRUEBA, { headers: cabeceras }), {
    params: Promise.resolve({}),
  });
  return { respuesta, ...captura };
}

describe('manejadorApi (IMP-08)', () => {
  it('genera un requestId, lo devuelve en la cabecera y registra la petición', async () => {
    const { respuesta, registros } = await invocar(async () => Response.json({ hola: 1 }));
    const requestId = respuesta.headers.get('x-request-id');
    expect(respuesta.status).toBe(200);
    expect(requestId).toMatch(/^[0-9a-f-]{36}$/);
    const [registro] = registros();
    expect(registro).toMatchObject({
      requestId,
      modulo: 'prueba',
      metodo: 'GET',
      ruta: '/api/v1/prueba',
      status: 200,
    });
    expect(typeof registro?.duracionMs).toBe('number');
  });

  it('propaga un x-request-id válido del cliente y reemplaza uno inseguro', async () => {
    const valido = await invocar(async () => Response.json({}), {
      'x-request-id': 'cliente-abc-123',
    });
    expect(valido.respuesta.headers.get('x-request-id')).toBe('cliente-abc-123');
    expect(resolverRequestId('malo\ninyectado')).not.toContain('\n');
    expect(resolverRequestId(null)).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('ErrorDominio de validación → 400 problem+json con código y requestId', async () => {
    const { respuesta } = await invocar(async () => {
      throw new ErrorDominio(
        'FECHA_NACIMIENTO_FUTURA',
        'La fecha de nacimiento no puede ser futura.',
      );
    });
    expect(respuesta.status).toBe(400);
    expect(respuesta.headers.get('content-type')).toContain('application/problem+json');
    const cuerpo = await respuesta.json();
    expect(cuerpo).toMatchObject({
      status: 400,
      codigo: 'FECHA_NACIMIENTO_FUTURA',
      requestId: respuesta.headers.get('x-request-id'),
      instance: '/api/v1/prueba',
    });
  });

  it('ErrorDominio NO_ENCONTRADO → 404', async () => {
    const { respuesta } = await invocar(async () => {
      throw new ErrorDominio('MUNICIPIO_INEXISTENTE', 'No existe.', 'NO_ENCONTRADO');
    });
    expect(respuesta.status).toBe(404);
  });

  it('ZodError → 400 ENTRADA_INVALIDA con la lista de campos', async () => {
    const { respuesta } = await invocar(async () => {
      z.object({ codigoDane: z.string().length(5) }).parse({ codigoDane: '1' });
      return Response.json({});
    });
    const cuerpo = await respuesta.json();
    expect(respuesta.status).toBe(400);
    expect(cuerpo.codigo).toBe('ENTRADA_INVALIDA');
    expect(cuerpo.errores[0].campo).toBe('codigoDane');
  });

  it('ErrorInfraestructura → 503 sin detalles internos', async () => {
    const { respuesta } = await invocar(async () => {
      throw new ErrorInfraestructura('postgres', 'conexión rechazada en 10.0.0.5:5432');
    });
    const cuerpo = await respuesta.json();
    expect(respuesta.status).toBe(503);
    expect(JSON.stringify(cuerpo)).not.toContain('10.0.0.5');
  });

  it('error inesperado → 500 sin stack trace en la respuesta, pero sí en el log', async () => {
    const { respuesta, registros } = await invocar(async () => {
      throw new Error('detalle interno secreto');
    });
    const cuerpo = await respuesta.json();
    expect(respuesta.status).toBe(500);
    expect(cuerpo.codigo).toBe('ERROR_INTERNO');
    expect(JSON.stringify(cuerpo)).not.toContain('secreto');
    const errorLog = registros().find((r) => r.nivel === 'error');
    expect(JSON.stringify(errorLog)).toContain('detalle interno secreto');
  });
});
