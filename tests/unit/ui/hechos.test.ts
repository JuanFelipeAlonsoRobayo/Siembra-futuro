import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * IA-08 — marcas "Ya lo hicimos": solo en el navegador, validadas con zod y borradas con el
 * perfil (Ley 1581 de 2012). Se usa un localStorage en memoria: el entorno de pruebas es Node.
 */
const CLAVE_HECHOS = 'siembra-futuro:hechos:v1';
const CLAVE_PERFILES = 'siembra-futuro:perfiles:v1';

class AlmacenEnMemoria {
  readonly datos = new Map<string, string>();
  getItem(clave: string) {
    return this.datos.get(clave) ?? null;
  }
  setItem(clave: string, valor: string) {
    this.datos.set(clave, valor);
  }
  removeItem(clave: string) {
    this.datos.delete(clave);
  }
}

let almacen: AlmacenEnMemoria;
const guardado = () => JSON.parse(almacen.getItem(CLAVE_HECHOS) ?? 'null') as unknown;

/** Cada prueba carga módulos nuevos: la caché interna de hechos.ts no se comparte. */
const cargar = async () => {
  vi.resetModules();
  return {
    hechos: await import('@/app/_ui/hechos'),
    perfiles: await import('@/app/_ui/perfiles'),
  };
};

beforeEach(() => {
  almacen = new AlmacenEnMemoria();
  vi.stubGlobal('localStorage', almacen);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('marcas "Ya lo hicimos"', () => {
  it('marca y desmarca un trámite por perfil, guardando solo códigos de trámite', async () => {
    const { hechos } = await cargar();
    hechos.marcarHecho('p1', 'REGISTRO_CIVIL_NACIMIENTO', true);
    hechos.marcarHecho('p1', 'AFILIACION_EPS_RECIEN_NACIDO', true);
    hechos.marcarHecho('p2', 'REGISTRO_CIVIL_NACIMIENTO', true);
    expect(guardado()).toEqual({
      p1: ['REGISTRO_CIVIL_NACIMIENTO', 'AFILIACION_EPS_RECIEN_NACIDO'],
      p2: ['REGISTRO_CIVIL_NACIMIENTO'],
    });

    hechos.marcarHecho('p1', 'REGISTRO_CIVIL_NACIMIENTO', false);
    expect(guardado()).toEqual({
      p1: ['AFILIACION_EPS_RECIEN_NACIDO'],
      p2: ['REGISTRO_CIVIL_NACIMIENTO'],
    });
  });

  it('marcar dos veces el mismo trámite no lo duplica', async () => {
    const { hechos } = await cargar();
    hechos.marcarHecho('p1', 'PAI', true);
    hechos.marcarHecho('p1', 'PAI', true);
    expect(guardado()).toEqual({ p1: ['PAI'] });
  });

  it('eliminarHechos borra solo las marcas de ese perfil', async () => {
    const { hechos } = await cargar();
    hechos.marcarHecho('p1', 'PAI', true);
    hechos.marcarHecho('p2', 'PAI', true);
    hechos.eliminarHechos('p1');
    expect(guardado()).toEqual({ p2: ['PAI'] });
  });

  it('al eliminar un perfil también se borran sus marcas', async () => {
    almacen.setItem(
      CLAVE_PERFILES,
      JSON.stringify([
        {
          id: 'p1',
          alias: 'Sofi',
          fechaNacimiento: '2012-05-10',
          sexoRegistrado: 'FEMENINO',
          municipio: { codigoDane: '05001', nombre: 'Medellín', departamento: 'Antioquia' },
        },
      ]),
    );
    const { hechos, perfiles } = await cargar();
    hechos.marcarHecho('p1', 'PAI', true);
    hechos.marcarHecho('p2', 'PAI', true);

    perfiles.eliminarPerfil('p1');

    expect(JSON.parse(almacen.getItem(CLAVE_PERFILES) ?? 'null')).toEqual([]);
    expect(guardado()).toEqual({ p2: ['PAI'] });
  });

  it.each([
    ['JSON corrupto', '{no es json'],
    ['forma inválida (zod)', JSON.stringify({ p1: [{ fecha: '2026-01-01', lote: 'A1' }] })],
    ['no es un objeto', JSON.stringify(['PAI'])],
  ])('almacenamiento con %s: se descarta y se empieza de cero', async (_caso, contenido) => {
    almacen.setItem(CLAVE_HECHOS, contenido);
    const { hechos } = await cargar();
    hechos.marcarHecho('p1', 'PAI', true);
    expect(guardado()).toEqual({ p1: ['PAI'] });
  });
});
