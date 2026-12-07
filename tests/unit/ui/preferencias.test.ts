import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Bienvenida y aviso de almacenamiento: las preferencias viven solo en el navegador (sin
 * cookies), y "Borrar todos mis datos" quita perfiles, marcas y preferencias (Ley 1581 de 2012).
 * Se usa un localStorage en memoria: el entorno de pruebas es Node.
 */
const CLAVE_PREFERENCIAS = 'siembra-futuro:preferencias:v1';
const CLAVE_PERFILES = 'siembra-futuro:perfiles:v1';
const CLAVE_HECHOS = 'siembra-futuro:hechos:v1';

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
const guardadas = () => JSON.parse(almacen.getItem(CLAVE_PREFERENCIAS) ?? 'null') as unknown;

/** Módulos nuevos en cada prueba: las cachés internas no se comparten. */
const cargar = async () => {
  vi.resetModules();
  return {
    preferencias: await import('@/app/_ui/preferencias'),
    perfiles: await import('@/app/_ui/perfiles'),
    hechos: await import('@/app/_ui/hechos'),
  };
};

beforeEach(() => {
  almacen = new AlmacenEnMemoria();
  vi.stubGlobal('localStorage', almacen);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('preferencias de bienvenida y aviso', () => {
  it('sin nada guardado, no escribe nada hasta que el usuario actúa', async () => {
    await cargar();
    expect(almacen.datos.size).toBe(0);
  });

  it('recuerda que vio la bienvenida y que aceptó el aviso, por separado', async () => {
    const { preferencias } = await cargar();
    preferencias.marcarBienvenidaVista();
    expect(guardadas()).toEqual({ bienvenidaVista: true, avisoAceptado: false });

    preferencias.aceptarAviso();
    expect(guardadas()).toEqual({ bienvenidaVista: true, avisoAceptado: true });
  });

  it('"¿Cómo funciona?" vuelve a abrir la bienvenida sin volver a mostrar el aviso', async () => {
    const { preferencias } = await cargar();
    preferencias.marcarBienvenidaVista();
    preferencias.aceptarAviso();
    preferencias.volverAVerBienvenida();
    expect(guardadas()).toEqual({ bienvenidaVista: false, avisoAceptado: true });
  });

  it('lo guardado sobrevive a una recarga (módulos nuevos)', async () => {
    const primera = await cargar();
    primera.preferencias.marcarBienvenidaVista();
    const segunda = await cargar();
    segunda.preferencias.aceptarAviso();
    expect(guardadas()).toEqual({ bienvenidaVista: true, avisoAceptado: true });
  });

  it.each([
    ['JSON corrupto', '{no es json'],
    ['forma inválida (zod)', JSON.stringify({ bienvenidaVista: 'sí' })],
  ])('almacenamiento con %s: se descarta y se empieza de cero', async (_caso, contenido) => {
    almacen.setItem(CLAVE_PREFERENCIAS, contenido);
    const { preferencias } = await cargar();
    preferencias.aceptarAviso();
    expect(guardadas()).toEqual({ bienvenidaVista: false, avisoAceptado: true });
  });
});

describe('"Borrar todos mis datos"', () => {
  it('quita perfiles, marcas "Ya lo hicimos" y preferencias del navegador', async () => {
    const { preferencias, perfiles, hechos } = await cargar();
    perfiles.guardarPerfil({
      id: 'p1',
      alias: 'Sofi',
      fechaNacimiento: '2012-05-10',
      sexoRegistrado: 'FEMENINO',
      municipio: { codigoDane: '05001', nombre: 'Medellín', departamento: 'Antioquia' },
    });
    hechos.marcarHecho('p1', 'PAI', true);
    preferencias.marcarBienvenidaVista();
    preferencias.aceptarAviso();
    expect([...almacen.datos.keys()].sort()).toEqual(
      [CLAVE_HECHOS, CLAVE_PERFILES, CLAVE_PREFERENCIAS].sort(),
    );

    perfiles.borrarTodosLosPerfiles();
    preferencias.borrarPreferencias();

    expect(almacen.datos.size).toBe(0);
    // Tras borrar, la siguiente escritura parte de cero (la caché también se limpió).
    hechos.marcarHecho('p2', 'PAI', true);
    expect(JSON.parse(almacen.getItem(CLAVE_HECHOS) ?? 'null')).toEqual({ p2: ['PAI'] });
  });
});
