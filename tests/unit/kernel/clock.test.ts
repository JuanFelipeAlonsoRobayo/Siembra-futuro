import { describe, expect, it } from 'vitest';
import { esFechaIsoValida, fechaEnColombia, RelojFijo, RelojSistema } from '@/shared/kernel';

describe('Clock', () => {
  it('RelojFijo devuelve siempre la fecha dada', () => {
    const reloj = new RelojFijo('2026-12-05');
    expect(reloj.hoy()).toBe('2026-12-05');
    expect(reloj.hoy()).toBe('2026-12-05');
  });

  it.each(['2026-02-30', '2026-13-01', '05/12/2026', '2026-1-5', ''])(
    'RelojFijo rechaza la fecha inválida "%s"',
    (fecha) => {
      expect(() => new RelojFijo(fecha)).toThrow(/Fecha inválida/);
    },
  );

  it('esFechaIsoValida acepta el 29 de febrero solo en años bisiestos', () => {
    expect(esFechaIsoValida('2024-02-29')).toBe(true);
    expect(esFechaIsoValida('2026-02-29')).toBe(false);
  });

  it('fechaEnColombia usa UTC-5: las 03:00 UTC todavía son el día anterior en Bogotá', () => {
    expect(fechaEnColombia(new Date('2026-12-06T03:00:00Z'))).toBe('2026-12-05');
    expect(fechaEnColombia(new Date('2026-12-06T05:00:00Z'))).toBe('2026-12-06');
  });

  it('RelojSistema devuelve una fecha ISO válida', () => {
    expect(esFechaIsoValida(new RelojSistema().hoy())).toBe(true);
  });
});
