import { describe, expect, it } from 'vitest';
import {
  normalizarCodigoMunicipio,
  normalizarMetodologiaSnies,
  normalizarNaturalezaIcfes,
  normalizarNivelSnies,
  normalizarPuntaje,
  normalizarSectorSnies,
  normalizarTexto,
} from '@/modules/fuentes-publicas';

describe('ACL de fuentes públicas (IMP-05, ADR-007)', () => {
  it.each([
    ['5001', '05001'],
    [' 11001 ', '11001'],
    ['95001', '95001'],
    ['123', null],
    ['050011', null],
    ['5OO1', null],
    [null, null],
  ])('código municipal %s → %s', (entrada, salida) => {
    expect(normalizarCodigoMunicipio(entrada)).toBe(salida);
  });

  it('naturaleza ICFES: OFICIAL / NO OFICIAL; cualquier otro valor no se adivina', () => {
    expect(normalizarNaturalezaIcfes('OFICIAL')).toBe('OFICIAL');
    expect(normalizarNaturalezaIcfes(' no oficial ')).toBe('PRIVADO');
    expect(normalizarNaturalezaIcfes('MIXTO')).toBeNull();
    expect(normalizarNaturalezaIcfes(undefined)).toBeNull();
  });

  it('códigos SNIES de sector, nivel (solo pregrado) y metodología', () => {
    expect([
      normalizarSectorSnies('1'),
      normalizarSectorSnies('2'),
      normalizarSectorSnies('3'),
    ]).toEqual(['OFICIAL', 'PRIVADO', null]);
    expect(['4', '5', '6', '1', '2'].map(normalizarNivelSnies)).toEqual([
      'TECNICO',
      'TECNOLOGICO',
      'UNIVERSITARIO',
      null,
      null,
    ]);
    expect(['1', '2', '3', '4', '7', null].map(normalizarMetodologiaSnies)).toEqual([
      'PRESENCIAL',
      'DISTANCIA',
      'VIRTUAL',
      null,
      null,
      null,
    ]);
  });

  it('puntaje: redondeo a 2 decimales y rango 0–500', () => {
    expect(normalizarPuntaje('281.2608695652173913')).toBe(281.26);
    expect(normalizarPuntaje(0)).toBe(0);
    expect(normalizarPuntaje('500')).toBe(500);
    expect(normalizarPuntaje('500.01')).toBeNull();
    expect(normalizarPuntaje('-1')).toBeNull();
    expect(normalizarPuntaje('abc')).toBeNull();
    expect(normalizarPuntaje(undefined)).toBeNull();
  });

  it('texto: colapsa espacios; vacío ⇒ null', () => {
    expect(normalizarTexto('COLEGIO  ADVENTISTA ')).toBe('COLEGIO ADVENTISTA');
    expect(normalizarTexto('   ')).toBeNull();
    expect(normalizarTexto(null)).toBeNull();
  });
});
