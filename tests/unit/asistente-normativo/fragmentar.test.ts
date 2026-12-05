import { describe, expect, it } from 'vitest';
import { citaEsLiteral, fragmentarPorArticulos } from '@/modules/asistente-normativo';
import { MAX_CARACTERES_FRAGMENTO } from '@/modules/asistente-normativo/domain/fragmentar';

const NORMA = [
  'DECRETO 1 DE 2000',
  'CONSIDERANDO que el artículo 5 dispone…',
  'ARTÍCULO 1o. Objeto. Este decreto regula algo.',
  'Parágrafo. Continúa el artículo 1.',
  'TÍTULO II',
  'DEL REGISTRO',
  'ARTÍCULO 48.- La inscripción del nacimiento deberá hacerse dentro del mes siguiente.',
  'según el artículo 90 del Código Civil.',
  '"ARTÍCULO 2.1.3.11 Afiliación de recién nacido.',
  'Artículo 11. Requisitos de acceso.\r\n1. Estar matriculado.',
  'PUBLÍQUESE Y CÚMPLASE.',
  'EL PRESIDENTE',
].join('\n');

describe('Fragmentación por artículos del índice normativo (IMP-06)', () => {
  const fragmentos = fragmentarPorArticulos(NORMA);

  it('reconoce encabezados en mayúsculas, ordinales, numeración decimal y comillas; ignora el preámbulo', () => {
    expect(fragmentos.map((f) => f.articulo)).toEqual([
      'Artículo 1',
      'Artículo 48',
      'Artículo 2.1.3.11',
      'Artículo 11',
    ]);
    expect(fragmentos.map((f) => f.orden)).toEqual([1, 2, 3, 4]);
    expect(fragmentos.some((f) => f.texto.includes('CONSIDERANDO'))).toBe(false);
  });

  it('una mención "artículo 90" en minúscula no abre un artículo; los títulos y el cierre no se pegan al anterior', () => {
    expect(fragmentos[1]!.texto).toContain('artículo 90 del Código Civil');
    expect(fragmentos[0]!.texto).not.toContain('TÍTULO II');
    expect(fragmentos[0]!.texto).not.toContain('DEL REGISTRO');
    expect(fragmentos[3]!.texto).toBe('Artículo 11. Requisitos de acceso.\n1. Estar matriculado.');
  });

  it('parte artículos largos por párrafos sin perder texto', () => {
    const parrafos = Array.from({ length: 30 }, (_, i) =>
      `${i + 1}. ${'texto '.repeat(20)}`.trim(),
    );
    const largo = fragmentarPorArticulos(['ARTÍCULO 7. Largo.', ...parrafos].join('\n'));
    expect(largo.length).toBeGreaterThan(1);
    expect(
      largo.every((f) => f.articulo === 'Artículo 7' && f.texto.length <= MAX_CARACTERES_FRAGMENTO),
    ).toBe(true);
    expect(largo.map((f) => f.texto).join('\n')).toBe(
      ['ARTÍCULO 7. Largo.', ...parrafos].join('\n'),
    );
  });

  it('guardia de cita literal: tolera espacios y comillas tipográficas, rechaza paráfrasis y citas cortas', () => {
    const recuperados = [
      {
        texto:
          'Todo varón colombiano está obligado a definir\nsu situación militar “como reservista”.',
      },
    ];
    expect(
      citaEsLiteral(
        'todo varón colombiano está obligado a definir su situación militar "como reservista"',
        recuperados,
      ),
    ).toBe(true);
    expect(
      citaEsLiteral('Todo hombre colombiano debe definir su situación militar', recuperados),
    ).toBe(false);
    expect(citaEsLiteral('Todo varón', recuperados)).toBe(false);
  });
});
