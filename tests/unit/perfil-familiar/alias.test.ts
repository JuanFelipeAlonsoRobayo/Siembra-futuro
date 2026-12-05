import { describe, expect, it } from 'vitest';
import { validarAlias } from '@/modules/perfil-familiar';

describe('validarAlias (VO Alias, solo cliente)', () => {
  it.each(['Santi', 'Mi hija mayor', 'Bebé 2', 'Jo'])('acepta "%s"', (alias) => {
    expect(validarAlias(alias).ok).toBe(true);
  });

  it.each([
    ['S', /entre 2 y 40/],
    ['x'.repeat(41), /entre 2 y 40/],
    ['1.023.456.789', /documento/],
    ['TI 1023456789', /documento/],
  ])('rechaza "%s"', (alias, mensaje) => {
    const r = validarAlias(alias);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error).toMatch(mensaje);
  });
});
