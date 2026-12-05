import { describe, expect, it } from 'vitest';
import { TEXTO_REDACTADO } from '@/shared/infrastructure/logger';
import { loggerCapturado } from './captura-logs';

describe('logger (ADR-008, NFR-05)', () => {
  it('redacta los datos del perfil en la raíz y un nivel de profundidad', () => {
    const { logger, lineas, registros } = loggerCapturado();
    logger.info({
      fechaNacimiento: '2010-03-15',
      sexoRegistrado: 'FEMENINO',
      alias: 'Mi hija',
      perfil: { fechaNacimiento: '2010-03-15', alias: 'Mi hija' },
      edadAnios: 16,
    });

    const texto = lineas.join('\n');
    expect(texto).not.toContain('2010-03-15');
    expect(texto).not.toContain('Mi hija');
    expect(texto).not.toContain('FEMENINO');
    const [registro] = registros();
    expect(registro?.fechaNacimiento).toBe(TEXTO_REDACTADO);
    expect((registro?.perfil as Record<string, unknown>).alias).toBe(TEXTO_REDACTADO);
    // La edad en años sí se puede registrar.
    expect(registro?.edadAnios).toBe(16);
  });

  it('los loggers hijos heredan los campos y la redacción', () => {
    const { logger, registros } = loggerCapturado();
    logger.child({ requestId: 'req-12345678' }).warn({ alias: 'x' }, 'aviso');
    const [registro] = registros();
    expect(registro).toMatchObject({
      requestId: 'req-12345678',
      alias: TEXTO_REDACTADO,
      nivel: 'warn',
    });
  });
});
