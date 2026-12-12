import { describe, expect, it } from 'vitest';
import {
  obtenerMunicipio,
  type CatalogoMunicipios,
  type Municipio,
} from '@/modules/perfil-familiar';
import { ErrorDominio } from '@/shared/kernel';

const MEDELLIN: Municipio = { codigoDane: '05001', nombre: 'MEDELLÍN', departamento: 'ANTIOQUIA' };

function catalogoCon(municipio: Municipio | null): CatalogoMunicipios {
  return {
    buscarPorCodigo: async (codigo) => (codigo === '05001' ? municipio : null),
    buscarPorNombre: async () => [],
  };
}

describe('obtenerMunicipio', () => {
  it('normaliza un código de cuatro dígitos y devuelve el municipio del catálogo', async () => {
    await expect(obtenerMunicipio(' 5001 ', catalogoCon(MEDELLIN))).resolves.toBe(MEDELLIN);
  });

  it('reporta el código inválido como error de validación', async () => {
    await expect(obtenerMunicipio('abc', catalogoCon(MEDELLIN))).rejects.toMatchObject({
      codigo: 'CODIGO_DANE_FORMATO_INVALIDO',
      tipo: 'VALIDACION',
      detalles: { errores: [{ campo: 'codigoDane' }] },
    });
  });

  it('distingue un código válido que no existe en el catálogo', async () => {
    const error = await obtenerMunicipio('99999', catalogoCon(null)).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ErrorDominio);
    expect(error).toMatchObject({ codigo: 'MUNICIPIO_INEXISTENTE', tipo: 'NO_ENCONTRADO' });
    expect((error as ErrorDominio).message).toContain('99999');
  });
});
