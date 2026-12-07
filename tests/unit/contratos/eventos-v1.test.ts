import { describe, expect, it } from 'vitest';
import { EVENTOS_V1 } from '@/contratos/eventos-v1';

const ocurridoEn = '2026-12-06T14:03:11.482Z';

/** Payloads válidos de los 6 eventos de DIS-03 (ver docs/api/eventos.md). */
const EJEMPLOS = {
  LineaDeTiempoCalculada: {
    nombre: 'LineaDeTiempoCalculada',
    version: 1,
    ocurridoEn,
    requestId: '3f2a9c1e-7b44-4d1e-9a0b-6c5d8e2f1a30',
    payload: {
      edadAnios: 18,
      versionCatalogo: '2026-12-05.v1',
      conteoPorEstado: { VENCIDO: 3, ACTUAL: 2, FUTURO: 3 },
    },
  },
  EvaluacionGratuidadEmitida: {
    nombre: 'EvaluacionGratuidadEmitida',
    version: 1,
    ocurridoEn,
    payload: { estado: 'ELEGIBLE', criteriosFaltantes: 0 },
  },
  ExplicacionGenerada: {
    nombre: 'ExplicacionGenerada',
    version: 1,
    ocurridoEn,
    payload: { tema: 'DEFINICION_SITUACION_MILITAR', modo: 'gemini' },
  },
  ExplicacionDegradada: {
    nombre: 'ExplicacionDegradada',
    version: 1,
    ocurridoEn,
    payload: {
      tema: 'DEFINICION_SITUACION_MILITAR',
      modo: 'extractivo',
      motivo: 'GENERADOR_NO_DISPONIBLE',
      causa: 'HTTP_429',
    },
  },
  DatasetIngestado: {
    nombre: 'DatasetIngestado',
    version: 1,
    ocurridoEn,
    payload: {
      fuente: 'ICFES',
      datasetId: 'kgxf-xxbe',
      fechaCorte: '2024-12-31',
      hashSha256: '9f2c1d7e4b8a6c0d3e5f7a9b1c2d4e6f8a0b2c4d6e8f0a1b3c5d7e9f1a2b4c6d',
      filas: 1511,
      estado: 'COMPLETO',
    },
  },
  FuenteExternaDegradada: {
    nombre: 'FuenteExternaDegradada',
    version: 1,
    ocurridoEn,
    payload: { fuente: 'SNIES', motivo: 'BREAKER_ABIERTO', usaSnapshot: true, causa: 'HTTP_503' },
  },
} as const;

describe('contratos de eventos v1 (DIS-03)', () => {
  it('documenta exactamente los 6 eventos del catálogo', () => {
    expect(Object.keys(EVENTOS_V1).sort()).toEqual(Object.keys(EJEMPLOS).sort());
  });

  it.each(Object.entries(EJEMPLOS))('%s valida con su esquema', (nombre, evento) => {
    const schema = EVENTOS_V1[nombre as keyof typeof EVENTOS_V1];
    expect(schema.safeParse(evento).success).toBe(true);
  });

  it.each(Object.entries(EJEMPLOS))('%s rechaza PII en el payload', (nombre, evento) => {
    const schema = EVENTOS_V1[nombre as keyof typeof EVENTOS_V1];
    for (const campo of ['alias', 'fechaNacimiento', 'codigoDane', 'sexoRegistrado']) {
      const conPii = { ...evento, payload: { ...evento.payload, [campo]: 'dato-prohibido' } };
      expect(schema.safeParse(conPii).success, `${nombre} aceptó ${campo}`).toBe(false);
    }
  });

  it('exige la versión 1 y un ocurridoEn ISO 8601', () => {
    const base = EJEMPLOS.LineaDeTiempoCalculada;
    expect(EVENTOS_V1.LineaDeTiempoCalculada.safeParse({ ...base, version: 2 }).success).toBe(false);
    expect(
      EVENTOS_V1.LineaDeTiempoCalculada.safeParse({ ...base, ocurridoEn: '06/12/2026' }).success,
    ).toBe(false);
  });
});
