import { describe, expect, it } from 'vitest';
import {
  buscarMunicipios,
  type CatalogoMunicipios,
  type Municipio,
  validarPerfil,
} from '@/modules/perfil-familiar';
import { ErrorDominio, RelojFijo } from '@/shared/kernel';

const MEDELLIN: Municipio = { codigoDane: '05001', nombre: 'MEDELLÍN', departamento: 'ANTIOQUIA' };

/** Doble de prueba del puerto: catálogo en memoria con un solo municipio. */
const catalogo: CatalogoMunicipios = {
  buscarPorCodigo: async (codigo) => (codigo === '05001' ? MEDELLIN : null),
  buscarPorNombre: async (texto) => (texto.toLowerCase().startsWith('med') ? [MEDELLIN] : []),
};
const deps = { catalogo, reloj: new RelojFijo('2026-11-28') };

async function erroresDe(promesa: Promise<unknown>) {
  try {
    await promesa;
  } catch (error) {
    expect(error).toBeInstanceOf(ErrorDominio);
    const e = error as ErrorDominio;
    expect(e.codigo).toBe('PERFIL_INVALIDO');
    return (e.detalles?.errores as { codigo: string }[]).map((x) => x.codigo);
  }
  throw new Error('se esperaba un ErrorDominio');
}

describe('validarPerfil (caso de uso RF-01)', () => {
  it('perfil válido: devuelve el snapshot con el municipio del catálogo', async () => {
    const perfil = await validarPerfil(
      { fechaNacimiento: '2012-05-10', sexoRegistrado: 'MASCULINO', codigoDane: '5001' },
      deps,
    );
    expect(perfil).toMatchObject({ codigoDane: '05001', edadAnios: 14, municipio: MEDELLIN });
    expect(perfil.fechaReferencia).toBe('2026-11-28'); // tomada del reloj
  });

  it('@RF-01 escenario 2: fecha futura y DANE "99999" se reportan juntos', async () => {
    const codigos = await erroresDe(
      validarPerfil(
        { fechaNacimiento: '2030-01-01', sexoRegistrado: 'FEMENINO', codigoDane: '99999' },
        deps,
      ),
    );
    expect(codigos).toEqual(['FECHA_NACIMIENTO_FUTURA', 'MUNICIPIO_INEXISTENTE']);
  });

  it('respeta la fechaReferencia explícita', async () => {
    const perfil = await validarPerfil(
      {
        fechaNacimiento: '2026-11-01',
        sexoRegistrado: 'FEMENINO',
        codigoDane: '05001',
        fechaReferencia: '2026-12-03',
      },
      deps,
    );
    expect(perfil.edadDias).toBe(32);
  });

  it('con formato DANE inválido no consulta el catálogo y reporta solo el error de formato', async () => {
    const codigos = await erroresDe(
      validarPerfil(
        { fechaNacimiento: '2012-05-10', sexoRegistrado: 'MASCULINO', codigoDane: 'abc' },
        deps,
      ),
    );
    expect(codigos).toEqual(['CODIGO_DANE_FORMATO_INVALIDO']);
  });
});

describe('buscarMunicipios', () => {
  it('por código de 4 o 5 dígitos busca exacto; por texto delega en el catálogo', async () => {
    expect(await buscarMunicipios('5001', catalogo)).toEqual([MEDELLIN]);
    expect(await buscarMunicipios('99999', catalogo)).toEqual([]);
    expect(await buscarMunicipios('Med', catalogo)).toEqual([MEDELLIN]);
  });

  it('textos de menos de 2 caracteres no consultan nada', async () => {
    expect(await buscarMunicipios(' m ', catalogo)).toEqual([]);
  });
});
