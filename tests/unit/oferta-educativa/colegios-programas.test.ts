import { describe, expect, it } from 'vitest';
import {
  consultarColegios,
  consultarProgramas,
  evaluarOfertaLocal,
  filtrarProgramas,
  ordenarColegios,
  PERIODO_ICFES_VIGENTE,
  type CatalogoEducativo,
  type ColegioSaber11,
  type ProgramaSuperior,
} from '@/modules/oferta-educativa';
import {
  formatearPeriodoIcfes,
  periodoMasReciente,
} from '@/modules/oferta-educativa/domain/colegios';

const colegio = (
  codigo: string,
  puntaje: number,
  nombre = `C${codigo}`,
  periodo = '20242',
): ColegioSaber11 => ({
  codigoDaneSede: codigo,
  nombre,
  sector: 'OFICIAL',
  puntajeGlobal: puntaje,
  periodoIcfes: periodo,
  numeroEvaluados: 10,
});

const programa = (
  codigo: string,
  nivelFormacion: ProgramaSuperior['nivelFormacion'],
  modalidad: ProgramaSuperior['modalidad'],
  sector: ProgramaSuperior['sector'] = 'OFICIAL',
): ProgramaSuperior => ({
  codigoSnies: codigo,
  institucion: `IES ${codigo}`,
  nombrePrograma: `Programa ${codigo}`,
  nivelFormacion,
  modalidad,
  sector,
});

const FUENTE = { nombre: 'ICFES', datasetId: 'kgxf-xxbe', fechaCorte: '2023-08-23' };

function catalogo(
  colegios: ColegioSaber11[],
  programas: ProgramaSuperior[] = [],
): CatalogoEducativo {
  return {
    colegiosDelMunicipio: async () => ({
      items: colegios,
      fuente: colegios.length ? FUENTE : null,
    }),
    programasDelMunicipio: async () => ({
      items: programas,
      fuente: programas.length ? FUENTE : null,
    }),
  };
}

describe('Colegios Saber 11 (RF-03)', () => {
  it('orden: puntaje descendente; empates por nombre y luego por código (determinista)', () => {
    const lista = [
      colegio('3', 250, 'B'),
      colegio('1', 300),
      colegio('4', 250, 'A'),
      colegio('2', 250, 'A'),
    ];
    expect(ordenarColegios(lista).map((c) => c.codigoDaneSede)).toEqual(['1', '2', '4', '3']);
    expect(lista.map((c) => c.codigoDaneSede)).toEqual(['3', '1', '4', '2']); // no muta la entrada
  });

  it('periodo más reciente y formato', () => {
    expect(periodoMasReciente([colegio('1', 1, 'a', '20224'), colegio('2', 1, 'b', '20242')])).toBe(
      '20242',
    );
    expect(periodoMasReciente([])).toBeNull();
    expect(formatearPeriodoIcfes('20224')).toBe('2022-4');
    expect(formatearPeriodoIcfes('2022')).toBe('2022');
  });

  it(`@RF-03 escenario 1: con datos del periodo vigente (${PERIODO_ICFES_VIGENTE}) no se usa respaldo`, async () => {
    const r = await consultarColegios(
      '05001',
      { pagina: 1, tamanoPagina: 10 },
      catalogo([colegio('1', 200), colegio('2', 300)]),
    );
    expect(r.usaRespaldo).toBe(false);
    expect(r.aviso).toBeUndefined();
    expect(r.items.map((c) => c.puntajeGlobal)).toEqual([300, 200]);
    expect(r.fuente?.periodoIcfes).toBe('20242');
  });

  it('@RF-03 escenario 3: solo datos históricos ⇒ usaRespaldo con fuente y fecha de corte en el aviso', async () => {
    const r = await consultarColegios(
      '05001',
      { pagina: 1, tamanoPagina: 10 },
      catalogo([colegio('1', 200, 'X', '20224')]),
    );
    expect(r.usaRespaldo).toBe(true);
    expect(r.aviso).toContain('2022-4');
    expect(r.aviso).toContain('kgxf-xxbe');
    expect(r.aviso).toContain('2023-08-23');
  });

  it('sin datos ⇒ lista vacía con aviso y total 0; paginación', async () => {
    const vacio = await consultarColegios('05002', { pagina: 1, tamanoPagina: 10 }, catalogo([]));
    expect(vacio).toMatchObject({ items: [], total: 0, fuente: null, usaRespaldo: false });
    expect(vacio.aviso).toMatch(/no tiene datos/);
    const muchos = Array.from({ length: 25 }, (_, i) =>
      colegio(String(i).padStart(2, '0'), 400 - i),
    );
    const p3 = await consultarColegios('05001', { pagina: 3, tamanoPagina: 10 }, catalogo(muchos));
    expect(p3.items.map((c) => c.codigoDaneSede)).toEqual(['20', '21', '22', '23', '24']);
    expect(p3.total).toBe(25);
  });
});

describe('Programas de educación superior (RF-04)', () => {
  const oferta = [
    programa('1', 'UNIVERSITARIO', 'PRESENCIAL', 'PRIVADO'),
    programa('2', 'TECNICO', 'PRESENCIAL'),
    programa('3', 'TECNOLOGICO', 'VIRTUAL'),
    programa('4', 'UNIVERSITARIO', 'DISTANCIA'),
  ];

  it('@RF-04 escenario 1: filtros por sector, nivel y modalidad; sin filtros devuelve todo', () => {
    expect(filtrarProgramas(oferta, { sector: 'OFICIAL' }).map((p) => p.codigoSnies)).toEqual([
      '2',
      '3',
      '4',
    ]);
    expect(
      filtrarProgramas(oferta, { nivelFormacion: 'UNIVERSITARIO', modalidad: 'DISTANCIA' }),
    ).toHaveLength(1);
    expect(filtrarProgramas(oferta, {})).toHaveLength(4);
  });

  it('con universitario presencial no hay destacados', () => {
    expect(evaluarOfertaLocal(oferta)).toEqual({
      tieneUniversitarioPresencial: true,
      destacados: null,
    });
    expect(evaluarOfertaLocal([])).toEqual({
      tieneUniversitarioPresencial: false,
      destacados: null,
    });
  });

  it('@RF-04 escenario 2: sin universitario presencial se destacan técnico/tecnológico y virtual/distancia', () => {
    const sinUniversidad = oferta.slice(1);
    const { tieneUniversitarioPresencial, destacados } = evaluarOfertaLocal(sinUniversidad);
    expect(tieneUniversitarioPresencial).toBe(false);
    expect(destacados?.tecnicosYTecnologicos.map((p) => p.codigoSnies)).toEqual(['2', '3']);
    expect(destacados?.virtualesYDistancia.map((p) => p.codigoSnies)).toEqual(['3', '4']);
  });

  it('los destacados se calculan sobre toda la oferta, no sobre el resultado filtrado', async () => {
    const r = await consultarProgramas(
      '95001',
      { nivelFormacion: 'UNIVERSITARIO' },
      { pagina: 1, tamanoPagina: 10 },
      catalogo([], oferta.slice(1)),
    );
    expect(r.items.map((p) => p.codigoSnies)).toEqual(['4']);
    expect(r.ofertaLocal.destacados?.tecnicosYTecnologicos).toHaveLength(2);
    const vacio = await consultarProgramas(
      '05002',
      {},
      { pagina: 1, tamanoPagina: 10 },
      catalogo([]),
    );
    expect(vacio.aviso).toMatch(/no tiene datos/);
  });
});
