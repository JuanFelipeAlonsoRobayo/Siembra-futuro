import { afterAll, describe, expect, it } from 'vitest';
import { Problema, RespuestaLineaDeTiempo } from '@/contratos/api-v1';
import { POST } from '@/app/api/v1/linea-de-tiempo/route';
import { obtenerPool } from '@/shared/infrastructure/db';

const URL = 'http://localhost/api/v1/linea-de-tiempo';

async function enviar(cuerpo: unknown | string) {
  const respuesta = await POST(
    new Request(URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
    }),
  );
  return { respuesta, cuerpo: await respuesta.json() };
}

describe('POST /api/v1/linea-de-tiempo contra PostgreSQL real (RF-01, RF-02, DIS-02)', () => {
  afterAll(async () => {
    await obtenerPool().end();
  });

  it('@RF-01 escenario 1: "5001" → Medellín 05001, edad calculada; respuesta conforme al contrato', async () => {
    const { respuesta, cuerpo } = await enviar({
      fechaNacimiento: '2012-05-10',
      sexoRegistrado: 'MASCULINO',
      codigoDane: '5001',
      fechaReferencia: '2026-11-28',
    });
    expect(respuesta.status).toBe(200);
    const datos = RespuestaLineaDeTiempo.parse(cuerpo);
    expect(datos.perfil).toEqual({
      edadAnios: 14,
      edadDias: 5315,
      fechaReferencia: '2026-11-28',
      municipio: { codigoDane: '05001', nombre: 'MEDELLÍN', departamento: 'ANTIOQUIA' },
    });
    expect(datos.tramites.items).toHaveLength(8);
    expect(datos.bloques.colegios.estado).toBe('ACTIVO');
    expect(datos.bloques.educacionSuperior.estado).toBe('ETAPA_FUTURA');
    // La respuesta no devuelve los datos del perfil que envió el cliente.
    expect(JSON.stringify(cuerpo)).not.toContain('2012-05-10');
  });

  it('@RF-01 escenario 2: fecha 2030-01-01 y DANE 99999 → 400 con ambos errores', async () => {
    const { respuesta, cuerpo } = await enviar({
      fechaNacimiento: '2030-01-01',
      sexoRegistrado: 'FEMENINO',
      codigoDane: '99999',
      fechaReferencia: '2026-11-28',
    });
    expect(respuesta.status).toBe(400);
    const problema = Problema.parse(cuerpo);
    expect(problema.codigo).toBe('PERFIL_INVALIDO');
    expect(problema.errores?.map((e) => e.codigo)).toEqual([
      'FECHA_NACIMIENTO_FUTURA',
      'MUNICIPIO_INEXISTENTE',
    ]);
  });

  it('@RF-01 escenario 3: más de 30 años → FECHA_NACIMIENTO_FUERA_DE_RANGO', async () => {
    const { respuesta, cuerpo } = await enviar({
      fechaNacimiento: '1996-11-27',
      sexoRegistrado: 'MASCULINO',
      codigoDane: '11001',
      fechaReferencia: '2026-11-28',
    });
    expect(respuesta.status).toBe(400);
    expect(cuerpo.errores.map((e: { codigo: string }) => e.codigo)).toEqual([
      'FECHA_NACIMIENTO_FUERA_DE_RANGO',
    ]);
  });

  it('@RF-02: hija de 18 años en Bogotá no tiene situación militar; hijo sí, en ACTUAL', async () => {
    const base = {
      fechaNacimiento: '2008-06-01',
      codigoDane: '11001',
      fechaReferencia: '2026-11-28',
    };
    const hija = RespuestaLineaDeTiempo.parse(
      (await enviar({ ...base, sexoRegistrado: 'FEMENINO' })).cuerpo,
    );
    const hijo = RespuestaLineaDeTiempo.parse(
      (await enviar({ ...base, sexoRegistrado: 'MASCULINO' })).cuerpo,
    );
    expect(hija.tramites.items.map((i) => i.codigo)).not.toContain('SITUACION_MILITAR');
    expect(hijo.tramites.items.find((i) => i.codigo === 'SITUACION_MILITAR')?.estado).toBe(
      'ACTUAL',
    );
    expect(hija.bloques.colegios.estado).toBe('FUERA_DE_RANGO');
  });

  it('NFR-05: un campo de documento (nuip) se rechaza con PII_PROHIBIDA sin devolver su valor', async () => {
    const { respuesta, cuerpo } = await enviar({
      fechaNacimiento: '2012-05-10',
      sexoRegistrado: 'MASCULINO',
      codigoDane: '05001',
      nuip: '1023456789',
    });
    expect(respuesta.status).toBe(400);
    expect(cuerpo.codigo).toBe('PII_PROHIBIDA');
    expect(cuerpo.errores).toEqual([
      {
        campo: 'nuip',
        codigo: 'CAMPO_NO_PERMITIDO',
        mensaje: 'Campo no permitido (Ley 1581 de 2012).',
      },
    ]);
    expect(JSON.stringify(cuerpo)).not.toContain('1023456789');
  });

  it('el alias tampoco se acepta en el servidor (se queda en el navegador)', async () => {
    const { cuerpo } = await enviar({
      alias: 'Santi',
      fechaNacimiento: '2012-05-10',
      sexoRegistrado: 'MASCULINO',
      codigoDane: '05001',
    });
    expect(cuerpo.codigo).toBe('PII_PROHIBIDA');
    expect(JSON.stringify(cuerpo)).not.toContain('Santi');
  });

  it('JSON mal formado → 400 JSON_INVALIDO; sexo fuera del enum → 400 ENTRADA_INVALIDA', async () => {
    expect((await enviar('{no es json')).cuerpo.codigo).toBe('JSON_INVALIDO');
    const { cuerpo } = await enviar({
      fechaNacimiento: '2012-05-10',
      sexoRegistrado: 'X',
      codigoDane: '05001',
    });
    expect(cuerpo.codigo).toBe('ENTRADA_INVALIDA');
    expect(cuerpo.errores[0].campo).toBe('sexoRegistrado');
  });
});
