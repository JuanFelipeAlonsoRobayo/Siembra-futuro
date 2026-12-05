import { describe, expect, it } from 'vitest';
import { ErrorConfiguracion, leerConfiguracion } from '@/config/env';

const BASE = { DATABASE_URL: 'postgres://u:p@localhost:5432/db' };

describe('leerConfiguracion (OPS-02)', () => {
  it('aplica los valores por defecto documentados en .env.example', () => {
    const config = leerConfiguracion(BASE);
    expect(config.modoExplicador).toBe('extractivo');
    expect(config.ragTimeoutMs).toBe(3000);
    expect(config.breakerTimeoutMs).toBe(2000);
    expect(config.logLevel).toBe('info');
    expect(config.avisos).toEqual([]);
  });

  it('modo gemini sin clave cae a extractivo y lo avisa', () => {
    const config = leerConfiguracion({ ...BASE, EXPLICADOR_MODO: 'gemini', GEMINI_API_KEY: '' });
    expect(config.modoExplicadorSolicitado).toBe('gemini');
    expect(config.modoExplicador).toBe('extractivo');
    expect(config.avisos[0]).toMatch(/modo extractivo/);
  });

  it('modo gemini con clave y modelo se respeta', () => {
    const config = leerConfiguracion({
      ...BASE,
      EXPLICADOR_MODO: 'gemini',
      GEMINI_API_KEY: 'clave-de-prueba',
      GEMINI_MODEL: 'modelo-de-prueba',
    });
    expect(config.modoExplicador).toBe('gemini');
    expect(config.gemini.modelo).toBe('modelo-de-prueba');
  });

  it('rechaza configuración inválida listando las variables, no los valores', () => {
    try {
      leerConfiguracion({ DATABASE_URL: 'mysql://secreto@host/db', RAG_TIMEOUT_MS: '-1' });
      expect.fail('debió lanzar');
    } catch (error) {
      expect(error).toBeInstanceOf(ErrorConfiguracion);
      const e = error as ErrorConfiguracion;
      expect(e.variables).toEqual(expect.arrayContaining(['DATABASE_URL', 'RAG_TIMEOUT_MS']));
      expect(e.message).not.toContain('secreto');
    }
  });

  it('exige DATABASE_URL', () => {
    expect(() => leerConfiguracion({})).toThrow(ErrorConfiguracion);
  });
});
