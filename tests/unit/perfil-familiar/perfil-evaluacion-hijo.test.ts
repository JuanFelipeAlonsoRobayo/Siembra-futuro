import { describe, expect, it } from 'vitest';
import { normalizarCodigoDane } from '@/modules/perfil-familiar/domain/codigo-dane';
import { construirPerfil } from '@/modules/perfil-familiar/domain/perfil-evaluacion-hijo';

const codigos = (r: ReturnType<typeof construirPerfil>) =>
  r.ok ? [] : r.error.map((e) => e.codigo);

describe('construirPerfil (RF-01)', () => {
  it('@RF-01 escenario 1: normaliza "5001" a "05001" y calcula la edad a la fecha de referencia', () => {
    const r = construirPerfil({
      fechaNacimiento: '2012-05-10',
      sexoRegistrado: 'MASCULINO',
      codigoDane: '5001',
      fechaReferencia: '2026-11-28',
    });
    expect(r).toEqual({
      ok: true,
      value: {
        fechaNacimiento: '2012-05-10',
        sexoRegistrado: 'MASCULINO',
        codigoDane: '05001',
        fechaReferencia: '2026-11-28',
        edadAnios: 14,
        edadDias: 5315,
      },
    });
    expect(r.ok && Object.isFrozen(r.value)).toBe(true);
  });

  it('acumula todos los errores en lugar de detenerse en el primero', () => {
    const r = construirPerfil({
      fechaNacimiento: '2030-01-01',
      sexoRegistrado: 'OTRO',
      codigoDane: 'ABC',
      fechaReferencia: '2026-11-28',
    });
    expect(codigos(r)).toEqual([
      'FECHA_NACIMIENTO_FUTURA',
      'SEXO_REGISTRADO_INVALIDO',
      'CODIGO_DANE_FORMATO_INVALIDO',
    ]);
  });

  it('@RF-01 escenario 3: rechaza 1996-11-27 (30 años y 1 día) con referencia 2026-11-28', () => {
    const r = construirPerfil({
      fechaNacimiento: '1996-11-27',
      sexoRegistrado: 'MASCULINO',
      codigoDane: '11001',
      fechaReferencia: '2026-11-28',
    });
    expect(codigos(r)).toEqual(['FECHA_NACIMIENTO_FUERA_DE_RANGO']);
  });

  it('acepta exactamente 30 años (límite inclusivo) y el mismo día de la referencia', () => {
    const base = { sexoRegistrado: 'FEMENINO', codigoDane: '11001', fechaReferencia: '2026-11-28' };
    expect(construirPerfil({ ...base, fechaNacimiento: '1996-11-28' }).ok).toBe(true);
    expect(construirPerfil({ ...base, fechaNacimiento: '2026-11-28' }).ok).toBe(true);
    expect(codigos(construirPerfil({ ...base, fechaNacimiento: '2026-11-29' }))).toEqual([
      'FECHA_NACIMIENTO_FUTURA',
    ]);
  });

  it('rechaza fechas que no existen en el calendario y fechas de referencia inválidas', () => {
    const base = { sexoRegistrado: 'FEMENINO', codigoDane: '11001', fechaReferencia: '2026-11-28' };
    expect(codigos(construirPerfil({ ...base, fechaNacimiento: '2020-02-30' }))).toEqual([
      'FECHA_NACIMIENTO_INVALIDA',
    ]);
    expect(
      codigos(
        construirPerfil({ ...base, fechaNacimiento: '2020-01-01', fechaReferencia: '28/11/2026' }),
      ),
    ).toEqual(['FECHA_REFERENCIA_INVALIDA']);
  });
});

describe('normalizarCodigoDane (ACL DIVIPOLA)', () => {
  it.each([
    ['5001', '05001'],
    ['05001', '05001'],
    [' 11001 ', '11001'],
  ])('%s → %s', (entrada, esperado) => {
    expect(normalizarCodigoDane(entrada)).toEqual({ ok: true, value: esperado });
  });

  it.each(['500', '123456', '5OO1', '', '05-001'])('rechaza "%s"', (entrada) => {
    expect(normalizarCodigoDane(entrada).ok).toBe(false);
  });
});
