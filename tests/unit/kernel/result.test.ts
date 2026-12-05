import { describe, expect, it } from 'vitest';
import { andThen, err, isOk, map, ok, type Result } from '@/shared/kernel';

const dividir = (a: number, b: number): Result<number, string> =>
  b === 0 ? err('DIVISION_POR_CERO') : ok(a / b);

describe('Result', () => {
  it('ok y err construyen las dos variantes', () => {
    expect(ok(5)).toEqual({ ok: true, value: 5 });
    expect(err('X')).toEqual({ ok: false, error: 'X' });
  });

  it('isOk distingue éxito de error', () => {
    expect(isOk(ok(1))).toBe(true);
    expect(isOk(err('E'))).toBe(false);
  });

  it('map transforma solo el valor exitoso', () => {
    expect(map(ok(2), (n) => n * 10)).toEqual(ok(20));
    expect(map(err<string>('E') as Result<number, string>, (n) => n * 10)).toEqual(err('E'));
  });

  it('andThen encadena operaciones y corta en el primer error', () => {
    expect(andThen(ok(10), (n) => dividir(n, 2))).toEqual(ok(5));
    expect(andThen(ok(10), (n) => dividir(n, 0))).toEqual(err('DIVISION_POR_CERO'));
    expect(andThen(err('PREVIO') as Result<number, string>, (n) => dividir(n, 2))).toEqual(
      err('PREVIO'),
    );
  });
});
