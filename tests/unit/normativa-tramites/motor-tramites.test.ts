import { describe, expect, it } from 'vitest';
import {
  CATALOGO_TRAMITES,
  type EstadoTramite,
  generarLineaDeTiempo,
  VERSION_CATALOGO_TRAMITES,
} from '@/modules/normativa-tramites';
import { edadEnAnios, edadEnDias } from '@/modules/perfil-familiar/domain/fechas';

type Sexo = 'MASCULINO' | 'FEMENINO';

/** Igual que en los .feature: fecha de nacimiento + sexo + fecha de referencia. */
function linea(fechaNacimiento: string, sexo: Sexo, referencia: string) {
  return generarLineaDeTiempo(
    {
      edadAnios: edadEnAnios(fechaNacimiento, referencia),
      edadDias: edadEnDias(fechaNacimiento, referencia),
      sexoRegistrado: sexo,
    },
    CATALOGO_TRAMITES,
    VERSION_CATALOGO_TRAMITES,
  );
}

function estadoDe(l: ReturnType<typeof linea>, nombre: string): EstadoTramite | undefined {
  return l.items.find((i) => i.nombre === nombre)?.estado;
}

describe('Escenarios @RF-02 (tramites-normativos.feature)', () => {
  it('Hijo de 18 años MASCULINO: situación militar ACTUAL (Ley 1861 de 2017), cédula ACTUAL, TI primera vez VENCIDO', () => {
    const l = linea('2008-06-01', 'MASCULINO', '2026-11-28');
    const militar = l.items.find((i) => i.nombre === 'Definición de la situación militar');
    expect(militar?.estado).toBe('ACTUAL');
    expect(militar?.referenciaNormativa.norma).toBe('Ley 1861 de 2017');
    expect(estadoDe(l, 'Cédula por primera vez e inscripción para votar')).toBe('ACTUAL');
    expect(estadoDe(l, 'Tarjeta de identidad: primera vez (7 años)')).toBe('VENCIDO');
  });

  it('Hija de 18 años FEMENINO: cédula ACTUAL y la situación militar no aparece', () => {
    const l = linea('2008-06-01', 'FEMENINO', '2026-11-28');
    expect(estadoDe(l, 'Cédula por primera vez e inscripción para votar')).toBe('ACTUAL');
    expect(l.items.some((i) => i.codigo === 'SITUACION_MILITAR')).toBe(false);
    expect(l.items).toHaveLength(7);
  });

  it('Recién nacida de 27 días: registro civil, EPS y PAI ACTUAL; TI FUTURO. A los 32 días, registro civil VENCIDO', () => {
    const l27 = linea('2026-11-01', 'FEMENINO', '2026-11-28');
    expect(estadoDe(l27, 'Registro civil de nacimiento')).toBe('ACTUAL');
    expect(estadoDe(l27, 'Afiliación del recién nacido a la EPS')).toBe('ACTUAL');
    expect(estadoDe(l27, 'Esquema de vacunación PAI')).toBe('ACTUAL');
    expect(estadoDe(l27, 'Tarjeta de identidad: primera vez (7 años)')).toBe('FUTURO');

    const l32 = linea('2026-11-01', 'FEMENINO', '2026-12-03');
    expect(estadoDe(l32, 'Registro civil de nacimiento')).toBe('VENCIDO');
  });

  it('Hijo de 14 años: TI renovación ACTUAL, TI primera vez VENCIDO, Saber 11 FUTURO', () => {
    const l = linea('2012-05-10', 'MASCULINO', '2026-11-28');
    expect(estadoDe(l, 'Tarjeta de identidad: renovación (14 años)')).toBe('ACTUAL');
    expect(estadoDe(l, 'Tarjeta de identidad: primera vez (7 años)')).toBe('VENCIDO');
    expect(estadoDe(l, 'Inscripción a la prueba Saber 11')).toBe('FUTURO');
  });
});

describe('Límites de cada regla (min-1 → FUTURO, min y max → ACTUAL, max+1 → VENCIDO)', () => {
  const reglasEnAnios = CATALOGO_TRAMITES.filter((r) => r.rangoEdad.unidad === 'ANIOS');

  it.each(reglasEnAnios.map((r) => [r.codigo, r] as const))('%s', (_codigo, regla) => {
    const { minValor, maxValor } = regla.rangoEdad;
    const sexo: Sexo = regla.aplicaASexo === 'FEMENINO' ? 'FEMENINO' : 'MASCULINO';
    const estado = (anios: number) =>
      generarLineaDeTiempo(
        { edadAnios: anios, edadDias: anios * 365, sexoRegistrado: sexo },
        [regla],
        'v',
      ).items[0]?.estado;
    if (minValor > 0) expect(estado(minValor - 1)).toBe('FUTURO');
    expect(estado(minValor)).toBe('ACTUAL');
    expect(estado(maxValor)).toBe('ACTUAL');
    expect(estado(maxValor + 1)).toBe('VENCIDO');
  });

  it('Registro civil se mide en DÍAS: 30 → ACTUAL, 31 → VENCIDO (aunque la edad en años sea 0)', () => {
    const registro = CATALOGO_TRAMITES.find((r) => r.codigo === 'REGISTRO_CIVIL_NACIMIENTO')!;
    const estado = (dias: number) =>
      generarLineaDeTiempo(
        { edadAnios: 0, edadDias: dias, sexoRegistrado: 'FEMENINO' },
        [registro],
        'v',
      ).items[0]?.estado;
    expect(estado(0)).toBe('ACTUAL');
    expect(estado(30)).toBe('ACTUAL');
    expect(estado(31)).toBe('VENCIDO');
  });
});

describe('Invariantes del catálogo (AGENTS.md regla 1: sin requisitos inventados)', () => {
  it('contiene exactamente los 8 trámites de docs/specs/sdd.md, en orden cronológico', () => {
    expect(CATALOGO_TRAMITES.map((r) => r.nombre)).toEqual([
      'Registro civil de nacimiento',
      'Afiliación del recién nacido a la EPS',
      'Esquema de vacunación PAI',
      'Tarjeta de identidad: primera vez (7 años)',
      'Tarjeta de identidad: renovación (14 años)',
      'Inscripción a la prueba Saber 11',
      'Cédula por primera vez e inscripción para votar',
      'Definición de la situación militar',
    ]);
    expect(new Set(CATALOGO_TRAMITES.map((r) => r.codigo)).size).toBe(8);
  });

  it('solo la situación militar es exclusiva de un sexo (MASCULINO)', () => {
    const exclusivas = CATALOGO_TRAMITES.filter((r) => r.aplicaASexo !== 'AMBOS');
    expect(exclusivas.map((r) => [r.codigo, r.aplicaASexo])).toEqual([
      ['SITUACION_MILITAR', 'MASCULINO'],
    ]);
  });

  it.each(CATALOGO_TRAMITES.map((r) => [r.codigo, r] as const))(
    '%s: rango válido y referencia oficial https en dominio .gov.co o .mil.co con fecha de verificación',
    (_codigo, regla) => {
      expect(regla.rangoEdad.minValor).toBeGreaterThanOrEqual(0);
      expect(regla.rangoEdad.minValor).toBeLessThanOrEqual(regla.rangoEdad.maxValor);
      const url = new URL(regla.referenciaNormativa.urlOficial);
      expect(url.protocol).toBe('https:');
      expect(url.hostname).toMatch(/\.(gov|mil)\.co$/);
      expect(regla.referenciaNormativa.fechaVerificacion).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    },
  );

  it('el catálogo es inmutable', () => {
    expect(Object.isFrozen(CATALOGO_TRAMITES)).toBe(true);
  });
});

describe('Resumen y orden', () => {
  it('cuenta los estados y conserva el orden del catálogo', () => {
    const l = linea('2012-05-10', 'MASCULINO', '2026-11-28');
    expect(l.resumen).toEqual({ VENCIDO: 4, ACTUAL: 1, FUTURO: 3 });
    expect(l.items.map((i) => i.codigo)[0]).toBe('REGISTRO_CIVIL_NACIMIENTO');
    expect(l.versionCatalogo).toBe(VERSION_CATALOGO_TRAMITES);
  });
});
