import { describe, expect, it } from 'vitest';
import { loggerNulo } from '@/shared/kernel';

describe('loggerNulo', () => {
  it('acepta todos los niveles sin efectos y su hijo es él mismo', () => {
    expect(() => {
      loggerNulo.debug({ a: 1 });
      loggerNulo.info({ a: 1 }, 'm');
      loggerNulo.warn({ a: 1 });
      loggerNulo.error({ a: 1 });
    }).not.toThrow();
    expect(loggerNulo.child({ requestId: 'x' })).toBe(loggerNulo);
  });
});
