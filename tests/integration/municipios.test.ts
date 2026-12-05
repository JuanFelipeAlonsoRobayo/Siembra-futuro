import { afterAll, describe, expect, it } from 'vitest';
import { RespuestaMunicipios } from '@/contratos/api-v1';
import { GET } from '@/app/api/v1/municipios/route';
import { obtenerPool } from '@/shared/infrastructure/db';

async function buscar(q: string) {
  const respuesta = await GET(
    new Request(`http://localhost/api/v1/municipios?q=${encodeURIComponent(q)}`),
  );
  return { status: respuesta.status, cuerpo: await respuesta.json() };
}

describe('GET /api/v1/municipios (RF-01, catálogo DIVIPOLA real)', () => {
  afterAll(async () => {
    await obtenerPool().end();
  });

  it('busca sin tildes ni mayúsculas: "bogota" encuentra BOGOTÁ, D.C. (11001)', async () => {
    const { status, cuerpo } = await buscar('bogota');
    expect(status).toBe(200);
    const { items } = RespuestaMunicipios.parse(cuerpo);
    expect(items).toContainEqual({
      codigoDane: '11001',
      nombre: 'BOGOTÁ, D.C.',
      departamento: 'BOGOTÁ, D.C.',
    });
  });

  it('por código de 4 dígitos normaliza y encuentra Medellín', async () => {
    const { cuerpo } = await buscar('5001');
    expect(cuerpo.items).toEqual([
      { codigoDane: '05001', nombre: 'MEDELLÍN', departamento: 'ANTIOQUIA' },
    ]);
  });

  it('los comodines de LIKE se buscan literalmente (no devuelven todo el catálogo)', async () => {
    expect((await buscar('%%')).cuerpo.items).toEqual([]);
  });

  it('consulta de más de 60 caracteres → 400 ENTRADA_INVALIDA', async () => {
    const { status, cuerpo } = await buscar('a'.repeat(61));
    expect(status).toBe(400);
    expect(cuerpo.codigo).toBe('ENTRADA_INVALIDA');
  });
});
