import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  estadoVisual,
  ETIQUETAS,
  ordenar,
  vaAntesDelMarcador,
  type EstadoVisual,
  type ItemTramite,
} from '@/app/_ui/estado-visual';

/** IA-08 — la UI solo traduce el estado del motor a presentación (RF-02, guardia de RF-06). */
const item = (estado: ItemTramite['estado'], codigo = 'X'): ItemTramite => ({
  codigo,
  nombre: `Trámite ${codigo}`,
  entidad: 'Entidad',
  estado,
  rangoEdad: { minValor: 7, maxValor: 7, unidad: 'ANIOS' },
  referenciaNormativa: {
    entidad: 'Entidad',
    norma: 'Norma',
    urlOficial: 'https://www.funcionpublica.gov.co/',
    fechaVerificacion: '2026-12-05',
    metodoVerificacion: 'HTTP_200',
  },
});

describe('estadoVisual', () => {
  it.each([
    ['VENCIDO', false, 'VENCIDO'],
    ['ACTUAL', false, 'AHORA'],
    ['FUTURO', false, 'FUTURO'],
    ['VENCIDO', true, 'HECHO'],
    ['ACTUAL', true, 'HECHO'],
  ] as const)('estado del motor %s, hecho=%s → %s', (estado, hecho, esperado) => {
    expect(estadoVisual(item(estado), hecho)).toBe(esperado);
  });

  it('un trámite FUTURO no se ve como hecho aunque haya una marca guardada', () => {
    expect(estadoVisual(item('FUTURO'), true)).toBe('FUTURO');
  });

  it('no existe el estado visual "próximo": la UI no lo calcula', () => {
    expect(Object.keys(ETIQUETAS).sort()).toEqual(['AHORA', 'FUTURO', 'HECHO', 'VENCIDO']);
  });

  it('cada estado visual tiene una etiqueta de texto (el estado nunca es solo color)', () => {
    for (const etiqueta of Object.values(ETIQUETAS))
      expect(etiqueta.trim().length).toBeGreaterThan(3);
  });

  it('propiedad: el estado visual no depende del rango de edad ni de las fechas del ítem', () => {
    const rango = fc.record({
      minValor: fc.integer({ min: 0, max: 40 }),
      maxValor: fc.integer({ min: 0, max: 40 }),
      unidad: fc.constantFrom('DIAS' as const, 'ANIOS' as const),
    });
    fc.assert(
      fc.property(
        fc.constantFrom('VENCIDO' as const, 'ACTUAL' as const, 'FUTURO' as const),
        fc.boolean(),
        rango,
        (estado, hecho, rangoEdad) => {
          const base = estadoVisual(item(estado), hecho);
          expect(estadoVisual({ ...item(estado), rangoEdad }, hecho)).toBe(base);
        },
      ),
      { numRuns: 500 },
    );
  });
});

describe('orden de lectura y marcador "Usted está aquí"', () => {
  it('antes del marcador van solo lo hecho y lo vencido', () => {
    const antes = (['HECHO', 'VENCIDO', 'AHORA', 'FUTURO'] as const).filter(vaAntesDelMarcador);
    expect(antes).toEqual(['HECHO', 'VENCIDO']);
  });

  it('ordena hecho → vencido → ahora → futuro y conserva el orden de la API dentro de cada grupo', () => {
    const pasos: { visual: EstadoVisual; codigo: string }[] = [
      { visual: 'FUTURO', codigo: 'f1' },
      { visual: 'AHORA', codigo: 'a1' },
      { visual: 'VENCIDO', codigo: 'v1' },
      { visual: 'HECHO', codigo: 'h1' },
      { visual: 'FUTURO', codigo: 'f2' },
      { visual: 'VENCIDO', codigo: 'v2' },
    ];
    expect(ordenar(pasos).map((p) => p.codigo)).toEqual(['h1', 'v1', 'v2', 'a1', 'f1', 'f2']);
    expect(pasos[0]?.codigo).toBe('f1'); // no muta la entrada
  });
});
