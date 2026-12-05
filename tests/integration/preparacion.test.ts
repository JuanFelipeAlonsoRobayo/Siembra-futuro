import { Pool } from 'pg';
import { afterAll, describe, expect, it } from 'vitest';
import { GET as getHealth } from '@/app/api/v1/health/route';
import { GET as getReady } from '@/app/api/v1/ready/route';
import { verificarPreparacion } from '@/shared/infrastructure/preparacion';
import { obtenerPool } from '@/shared/infrastructure/db';

describe('preparación del sistema contra PostgreSQL real (OPS-01, ADR-006)', () => {
  afterAll(async () => {
    await obtenerPool().end();
  });

  it('la BD responde y la extensión pgvector está instalada por la migración 0000', async () => {
    const preparacion = await verificarPreparacion(obtenerPool());
    expect(preparacion).toEqual({ listo: true, chequeos: { baseDatos: 'ok', pgvector: 'ok' } });
  });

  it('con la BD inaccesible reporta error en lugar de lanzar', async () => {
    const poolRoto = new Pool({
      connectionString: 'postgres://nadie:nada@127.0.0.1:1/nada',
      connectionTimeoutMillis: 500,
    });
    try {
      const preparacion = await verificarPreparacion(poolRoto);
      expect(preparacion.listo).toBe(false);
      expect(preparacion.chequeos.baseDatos).toBe('error');
    } finally {
      await poolRoto.end();
    }
  });

  it('GET /api/v1/ready → 200 listo con x-request-id', async () => {
    const respuesta = await getReady(new Request('http://localhost/api/v1/ready'));
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('x-request-id')).toBeTruthy();
    expect(await respuesta.json()).toEqual({
      estado: 'listo',
      chequeos: { baseDatos: 'ok', pgvector: 'ok' },
    });
  });

  it('GET /api/v1/health → 200', async () => {
    const respuesta = await getHealth(new Request('http://localhost/api/v1/health'));
    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ estado: 'ok', servicio: 'siembra-futuro' });
  });
});
