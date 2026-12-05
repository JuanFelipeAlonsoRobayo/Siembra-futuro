import { describe, expect, it } from 'vitest';
import { bloquesPorEdad } from '@/modules/oferta-educativa';

describe('bloquesPorEdad (RF-03, RF-04)', () => {
  it.each([
    [2, 'ETAPA_FUTURA', 'ETAPA_FUTURA'],
    [3, 'ACTIVO', 'ETAPA_FUTURA'],
    [10, 'ACTIVO', 'ETAPA_FUTURA'],
    [14, 'ACTIVO', 'ETAPA_FUTURA'],
    [15, 'ACTIVO', 'ACTIVO'],
    [17, 'ACTIVO', 'ACTIVO'],
    [18, 'FUERA_DE_RANGO', 'ACTIVO'],
  ])('%i años → colegios %s, educación superior %s', (edad, colegios, superior) => {
    const b = bloquesPorEdad(edad);
    expect(b.colegios.estado).toBe(colegios);
    expect(b.educacionSuperior.estado).toBe(superior);
  });

  it('@RF-03 escenario 2: a los 2 años avisa que la consulta escolar aplica de 3 a 17 años', () => {
    expect(bloquesPorEdad(2).colegios.aviso).toBe('La consulta escolar aplica de 3 a 17 años.');
  });

  it('@RF-04 escenario 3: a los 13 años la educación superior es etapa futura desde los 15', () => {
    expect(bloquesPorEdad(13).educacionSuperior).toEqual({
      estado: 'ETAPA_FUTURA',
      aviso:
        'La oferta de educación superior y la evaluación de Gratuidad aplican desde los 15 años.',
    });
  });
});
