import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  CATALOGO_TRAMITES,
  generarLineaDeTiempo,
  VERSION_CATALOGO_TRAMITES,
} from '@/modules/normativa-tramites';

/** CAL-06 / NFR-05: misma entrada ⇒ salida idéntica byte a byte. */
const edadYSexo = fc.record({
  edadAnios: fc.integer({ min: 0, max: 30 }),
  edadDias: fc.integer({ min: 0, max: 30 * 366 }),
  sexoRegistrado: fc.constantFrom('MASCULINO' as const, 'FEMENINO' as const),
});

describe('Determinismo del motor (CAL-06)', () => {
  it('1 000 entradas aleatorias: dos evaluaciones de la misma entrada son idénticas', () => {
    fc.assert(
      fc.property(edadYSexo, (edad) => {
        const a = JSON.stringify(
          generarLineaDeTiempo(edad, CATALOGO_TRAMITES, VERSION_CATALOGO_TRAMITES),
        );
        const b = JSON.stringify(
          generarLineaDeTiempo({ ...edad }, CATALOGO_TRAMITES, VERSION_CATALOGO_TRAMITES),
        );
        return a === b;
      }),
      { numRuns: 1000 },
    );
  });

  it('@NFR-05: 100 evaluaciones consecutivas del mismo perfil producen la misma salida', () => {
    const edad = { edadAnios: 18, edadDias: 6754, sexoRegistrado: 'MASCULINO' as const };
    const salidas = new Set(
      Array.from({ length: 100 }, () =>
        JSON.stringify(generarLineaDeTiempo(edad, CATALOGO_TRAMITES, VERSION_CATALOGO_TRAMITES)),
      ),
    );
    expect(salidas.size).toBe(1);
  });

  it('monotonía: con más edad, ningún trámite pasa de VENCIDO a ACTUAL ni de ACTUAL a FUTURO', () => {
    const orden = { FUTURO: 0, ACTUAL: 1, VENCIDO: 2 } as const;
    fc.assert(
      fc.property(edadYSexo, fc.integer({ min: 1, max: 5 }), (edad, delta) => {
        const antes = generarLineaDeTiempo(edad, CATALOGO_TRAMITES, VERSION_CATALOGO_TRAMITES);
        const despues = generarLineaDeTiempo(
          { ...edad, edadAnios: edad.edadAnios + delta, edadDias: edad.edadDias + delta * 365 },
          CATALOGO_TRAMITES,
          VERSION_CATALOGO_TRAMITES,
        );
        return antes.items.every(
          (item, i) => orden[despues.items[i]!.estado] >= orden[item.estado],
        );
      }),
      { numRuns: 1000 },
    );
  });
});
