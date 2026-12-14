import { describe, expect, it } from 'vitest';
import { TEXTO_REDACTADO } from '@/shared/infrastructure/logger';
import { loggerCapturado } from './captura-logs';

type Reg = Record<string, unknown>;

/** Lee un valor anidado por ruta separada con puntos. */
function en(r: Reg, ruta: string): unknown {
  return ruta.split('.').reduce<unknown>((acc, k) => (acc as Reg | undefined)?.[k], r);
}

function primero(registros: () => unknown[]): Reg {
  const r = registros()[0];
  if (!r) throw new Error('sin registros');
  return r as Reg;
}

function dos(registros: () => unknown[]): [Reg, Reg] {
  const [a, b] = registros();
  if (!a || !b) throw new Error('faltan registros');
  return [a as Reg, b as Reg];
}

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

  it('redacta los cuatro campos en la raíz y a 1, 2 y 3 niveles', () => {
    const { logger, lineas, registros } = loggerCapturado();
    const sensibles = {
      fechaNacimiento: '2010-03-15',
      sexoRegistrado: 'FEMENINO',
      alias: 'Mi hija',
      body: 'cuerpo-secreto',
    };
    logger.info({
      ...sensibles,
      a: { ...sensibles },
      b: { c: { ...sensibles } },
      d: { e: { f: { ...sensibles } } },
      edadAnios: 16,
    });
    const texto = lineas.join('\n');
    for (const valor of Object.values(sensibles)) expect(texto).not.toContain(valor);
    const r = primero(registros);
    for (const campo of Object.keys(sensibles)) {
      expect(r[campo]).toBe(TEXTO_REDACTADO);
      expect(en(r, `a.${campo}`)).toBe(TEXTO_REDACTADO);
      expect(en(r, `b.c.${campo}`)).toBe(TEXTO_REDACTADO);
      expect(en(r, `d.e.f.${campo}`)).toBe(TEXTO_REDACTADO);
    }
    expect(r.edadAnios).toBe(16);
  });

  it('redacta contexto.perfil de la solicitud de explicaciones y deja intactos los campos no sensibles', () => {
    const { logger, lineas, registros } = loggerCapturado();
    logger.info({
      contexto: {
        perfil: { fechaNacimiento: '2012-07-01', sexoRegistrado: 'MASCULINO', alias: 'Juan' },
        tramite: 'REGISTRO_CIVIL',
      },
    });
    const texto = lineas.join('\n');
    expect(texto).not.toContain('2012-07-01');
    expect(texto).not.toContain('MASCULINO');
    expect(texto).not.toContain('Juan');
    const r = primero(registros);
    expect(en(r, 'contexto.perfil.fechaNacimiento')).toBe(TEXTO_REDACTADO);
    expect(en(r, 'contexto.tramite')).toBe('REGISTRO_CIVIL');
  });

  it('sigue redactando cookie y authorization dentro de headers', () => {
    const { logger, registros } = loggerCapturado();
    logger.info({ headers: { cookie: 'sid=1', authorization: 'Bearer x', accept: 'json' } });
    logger.info({ req: { headers: { cookie: 'sid=1', authorization: 'Bearer x' } } });
    const [a, b] = dos(registros);
    expect(a.headers).toEqual({
      cookie: TEXTO_REDACTADO,
      authorization: TEXTO_REDACTADO,
      accept: 'json',
    });
    expect(en(b, 'req.headers.cookie')).toBe(TEXTO_REDACTADO);
    expect(en(b, 'req.headers.authorization')).toBe(TEXTO_REDACTADO);
  });

  it('redacta también en loggers hijos a profundidad 3', () => {
    const { logger, registros } = loggerCapturado();
    logger.child({ requestId: 'req-12345678' }).info({ a: { b: { c: { alias: 'x' } } } });
    const r = primero(registros);
    expect(en(r, 'a.b.c.alias')).toBe(TEXTO_REDACTADO);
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
