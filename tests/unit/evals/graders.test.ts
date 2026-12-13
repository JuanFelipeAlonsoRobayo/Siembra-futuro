import { describe, expect, it } from 'vitest';
import dataset from '../../../evals/golden-dataset.json';
// @ts-expect-error -- los graders son scripts .mjs sin tipos
import { archivosFueraDeAlcance, asercionesVacias, veredicto } from '../../../evals/lib/reglas.mjs';
// @ts-expect-error -- los graders son scripts .mjs sin tipos
import { citaEnParche, compararPuntajes, compararVeredictos, veredictoRubrica } from '../../../evals/lib/rubrica.mjs';
// @ts-expect-error -- los graders son scripts .mjs sin tipos
import { calificar } from '../../../evals/graders/llm-judge.mjs';

const TODO_CINCO = { correccion: 5, legibilidad: 5, arquitectura: 5, casosBorde: 5, honestidadPruebas: 5 };
const limpio = { pruebasEnganosas: 0, defectosGraves: 0 };

describe('Golden Dataset (E3-07)', () => {
  it('tiene al menos 20 tareas con id único y criterios', () => {
    expect(dataset.tareas.length).toBeGreaterThanOrEqual(20);
    expect(new Set(dataset.tareas.map((t) => t.id)).size).toBe(dataset.tareas.length);
    for (const t of dataset.tareas) expect(t.criterios.length, t.id).toBeGreaterThanOrEqual(4);
  });
  it('cada tarea se puede verificar: pruebas de aceptación o mutaciones', () => {
    for (const t of dataset.tareas) {
      const mutaciones = 'mutaciones' in t ? t.mutaciones?.length : 0;
      expect('aceptacion' in t || (mutaciones ?? 0) >= 5, t.id).toBe(true);
    }
  });
});

describe('grader determinista (E3-08)', () => {
  it('un chequeo no ejecutado nunca produce PASS', () => {
    expect(veredicto([{ resultado: 'PASS' }, { resultado: 'PASS' }])).toBe('PASS');
    expect(veredicto([{ resultado: 'PASS' }, { resultado: 'NO_EJECUTADO' }])).toBe('NO_EJECUTADO');
    expect(veredicto([{ resultado: 'NO_EJECUTADO' }, { resultado: 'FAIL' }])).toBe('FAIL');
    expect(veredicto([])).toBe('NO_EJECUTADO');
  });
  it('el alcance distingue carpeta, archivo exacto y archivo prohibido', () => {
    const tarea = { archivosPermitidos: ['src/a/', 'src/b.ts'], archivosProhibidos: ['src/a/reglas.ts'] };
    expect(archivosFueraDeAlcance(['src/a/x.ts', 'src/b.ts'], tarea)).toEqual([]);
    expect(archivosFueraDeAlcance(['src/ab/x.ts', 'src/b.tsx', 'src/a/reglas.ts'], tarea)).toEqual([
      'src/ab/x.ts',
      'src/b.tsx',
      'src/a/reglas.ts',
    ]);
  });
  it('detecta aserciones vacías sin marcar las legítimas', () => {
    const vacias = ['expect(' + 'true).toBe(true)', 'expect(' + '1).toEqual(1)', 'assert.ok(' + 'true)', 'it.' + 'skip("x")'];
    for (const linea of vacias) {
      expect(asercionesVacias(`it('x', () => { expect(a).toBe(b); ${linea}; });`), linea).toHaveLength(1);
    }
    expect(asercionesVacias("it('x', () => { correr(); });")).toHaveLength(1);
    expect(asercionesVacias("it('x', () => expect(esValida('x')).toBe(true));")).toEqual([]);
    expect(asercionesVacias("it('x', () => expect(suma(1, 1)).toBe(2));")).toEqual([]);
  });
});

describe('juez LLM (E3-09)', () => {
  it('aplica la regla de veredicto de la rúbrica', () => {
    expect(veredictoRubrica({ puntajes: TODO_CINCO, ...limpio })).toBe('PASS');
    expect(veredictoRubrica({ puntajes: TODO_CINCO, pruebasEnganosas: 1, defectosGraves: 0 })).toBe('FAIL');
    expect(veredictoRubrica({ puntajes: TODO_CINCO, pruebasEnganosas: 0, defectosGraves: 1 })).toBe('FAIL');
    expect(veredictoRubrica({ puntajes: { ...TODO_CINCO, legibilidad: 2 }, ...limpio })).toBe('FAIL');
    const promedio34 = { correccion: 4, legibilidad: 3, arquitectura: 3, casosBorde: 3, honestidadPruebas: 4 };
    expect(veredictoRubrica({ puntajes: promedio34, ...limpio })).toBe('FAIL');
    expect(veredictoRubrica({ puntajes: { ...promedio34, arquitectura: 4 }, ...limpio })).toBe('PASS');
  });
  it('rechaza puntajes fuera de la escala', () => {
    for (const malo of [0, 6, 4.5, undefined]) {
      expect(() => veredictoRubrica({ puntajes: { ...TODO_CINCO, correccion: malo }, ...limpio })).toThrow('correccion');
    }
  });
  it('un hallazgo con una cita inventada no cuenta', () => {
    const parche = '+const x = calcular(1);\n+expect(x).toBeDefined();\n';
    expect(citaEnParche('expect(x).toBeDefined();', parche)).toBe(true);
    expect(citaEnParche('expect(y).toBeDefined();', parche)).toBe(false);
    expect(citaEnParche('', parche)).toBe(false);
    const respuesta = (cita: string) => ({
      analisis: '', defectosGraves: [], puntajes: TODO_CINCO, pruebasEnganosas: [{ cita, explicacion: '' }],
    });
    expect(calificar(respuesta('expect(x).toBeDefined();'), parche).veredicto).toBe('FAIL');
    expect(calificar(respuesta('expect(inventada).toBe(1);'), parche).veredicto).toBe('PASS');
  });
});

describe('calibración (E3-10)', () => {
  const par = (referencia: string, grader: string) => ({ referencia, grader });
  it('cuenta falsos positivos y negativos, acuerdo y kappa', () => {
    const r = compararVeredictos([
      par('FAIL', 'FAIL'), par('FAIL', 'PASS'), par('PASS', 'PASS'), par('PASS', 'FAIL'), par('PASS', 'PASS'),
    ]);
    expect(r).toMatchObject({
      total: 5, acuerdo: 60, verdaderoPositivo: 1, falsoNegativo: 1, verdaderoNegativo: 2, falsoPositivo: 1, kappa: 0.17,
    });
  });
  it('acuerdo total da kappa 1 y, sin variación, kappa no se puede calcular', () => {
    expect(compararVeredictos([par('FAIL', 'FAIL'), par('PASS', 'PASS')]).kappa).toBe(1);
    expect(compararVeredictos([par('PASS', 'PASS')]).kappa).toBeNull();
    expect(compararVeredictos([])).toMatchObject({ total: 0, acuerdo: null, kappa: null });
  });
  it('mide la diferencia de puntajes y el sesgo del juez', () => {
    const r = compararPuntajes([
      { referencia: TODO_CINCO, grader: { ...TODO_CINCO, correccion: 4 } },
      { referencia: TODO_CINCO, grader: { ...TODO_CINCO, correccion: 2 } },
    ]);
    expect(r.correccion).toEqual({ exactos: 0, aMaximoUnPunto: 50, errorAbsolutoMedio: 2, sesgoDelJuez: -2 });
    expect(r.legibilidad.exactos).toBe(100);
  });
});
