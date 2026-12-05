import { describe, expect, it } from 'vitest';
import { edadEnAnios, edadEnDias, restarAnios } from '@/modules/perfil-familiar/domain/fechas';

describe('fechas (operaciones puras de PerfilFamiliar)', () => {
  it.each([
    ['2012-05-10', '2026-11-28', 14],
    ['2008-06-01', '2026-11-28', 18],
    ['2008-11-28', '2026-11-28', 18], // cumple ese mismo día
    ['2008-11-29', '2026-11-28', 17], // le falta un día
    ['2026-11-01', '2026-11-28', 0],
  ])('edadEnAnios(%s, %s) = %i', (nacimiento, referencia, esperado) => {
    expect(edadEnAnios(nacimiento, referencia)).toBe(esperado);
  });

  it('quien nace un 29 de febrero cumple el 1 de marzo en años no bisiestos', () => {
    expect(edadEnAnios('2008-02-29', '2026-02-28')).toBe(17);
    expect(edadEnAnios('2008-02-29', '2026-03-01')).toBe(18);
    expect(edadEnAnios('2008-02-29', '2028-02-29')).toBe(20);
  });

  it.each([
    ['2026-11-01', '2026-11-28', 27],
    ['2026-11-01', '2026-12-03', 32],
    ['2026-11-01', '2026-11-01', 0],
    ['2024-02-28', '2024-03-01', 2], // cruza un 29 de febrero
  ])('edadEnDias(%s, %s) = %i', (nacimiento, referencia, esperado) => {
    expect(edadEnDias(nacimiento, referencia)).toBe(esperado);
  });

  it('restarAnios conserva mes y día, y ajusta el 29 de febrero', () => {
    expect(restarAnios('2026-11-28', 30)).toBe('1996-11-28');
    expect(restarAnios('2024-02-29', 30)).toBe('1994-02-28');
    expect(restarAnios('2024-02-29', 4)).toBe('2020-02-29');
  });
});
