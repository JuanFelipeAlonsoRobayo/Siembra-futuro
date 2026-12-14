import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  ARTICULO_GRATUIDAD,
  evaluarElegibilidadGratuidad,
  evaluarGratuidad,
  type CriteriosGratuidad,
} from '@/modules/oferta-educativa';
import { EventBusEnMemoria, type EventoDominio } from '@/shared/kernel';

const codigos = (lista: readonly { codigo: string }[]) => lista.map((c) => c.codigo);

describe('EvaluacionGratuidad — Reglamento Operativo v8, Art. 11 (RF-05)', () => {
  it('@RF-05 escenario 1: oficial + sin título + Sisbén A/B/C ⇒ ELEGIBLE con cita y líneas informativas', () => {
    for (const grupoSisben of ['A', 'B', 'C'] as const) {
      const e = evaluarGratuidad({
        sectorInstitucion: 'OFICIAL',
        tieneTituloProfesional: false,
        grupoSisben,
      });
      expect(e.estado).toBe('ELEGIBLE');
      expect(e.criteriosFaltantes).toEqual([]);
    }
    const e = evaluarGratuidad({
      sectorInstitucion: 'OFICIAL',
      tieneTituloProfesional: false,
      grupoSisben: 'A',
    });
    expect(e.articulosAplicables[0]).toContain(ARTICULO_GRATUIDAD);
    expect(e.lineasInformativas.map((l) => l.nombre).join(' ')).toMatch(
      /ICETEX[\s\S]*Andrés Bello/,
    );
  });

  it('@RF-05 escenario 2: institución privada ⇒ NO_ELEGIBLE aunque cumpla lo demás', () => {
    const e = evaluarGratuidad({
      sectorInstitucion: 'PRIVADO',
      tieneTituloProfesional: false,
      grupoSisben: 'A',
    });
    expect(e.estado).toBe('NO_ELEGIBLE');
    expect(codigos(e.criteriosNoCumplidos)).toEqual(['IES_PUBLICA']);
    expect(e.criteriosNoCumplidos[0]!.detalle).toMatch(/públicas/);
  });

  it('@RF-05 escenario 3: oficial sin Sisbén ni población priorizada ⇒ REQUIERE_VERIFICACION con faltantes', () => {
    const e = evaluarGratuidad({ sectorInstitucion: 'OFICIAL' });
    expect(e.estado).toBe('REQUIERE_VERIFICACION');
    expect(codigos(e.criteriosFaltantes)).toEqual(['SIN_TITULO_PROFESIONAL', 'GRUPO_POBLACIONAL']);
    expect(e.aviso).toMatch(/validación final corresponde a la Institución de Educación Superior/);
  });

  it('Art. 11 numeral 3: estrato 1–3 o sin estrato, o población priorizada, también cumplen', () => {
    const base = { sectorInstitucion: 'OFICIAL', tieneTituloProfesional: false } as const;
    for (const estrato of ['1', '2', '3', 'SIN_ESTRATO'] as const) {
      expect(evaluarGratuidad({ ...base, estrato }).estado).toBe('ELEGIBLE');
    }
    expect(
      evaluarGratuidad({ ...base, grupoSisben: 'D', perteneceGrupoPriorizado: true }).estado,
    ).toBe('ELEGIBLE');
  });

  it('numeral 3: si falta una sola de las tres respuestas, no se puede negar ⇒ REQUIERE_VERIFICACION', () => {
    const ninguno = { grupoSisben: 'D', estrato: '4', perteneceGrupoPriorizado: false } as const;
    for (const omitido of ['grupoSisben', 'estrato', 'perteneceGrupoPriorizado'] as const) {
      const e = evaluarGratuidad({
        sectorInstitucion: 'OFICIAL',
        tieneTituloProfesional: false,
        ...ninguno,
        [omitido]: undefined,
      });
      expect(e.estado, omitido).toBe('REQUIERE_VERIFICACION');
      expect(codigos(e.criteriosFaltantes), omitido).toEqual(['GRUPO_POBLACIONAL']);
    }
  });

  it('título profesional ⇒ NO_ELEGIBLE; ningún grupo con todo respondido ⇒ NO_ELEGIBLE', () => {
    expect(
      evaluarGratuidad({
        sectorInstitucion: 'OFICIAL',
        tieneTituloProfesional: true,
        grupoSisben: 'A',
      }).estado,
    ).toBe('NO_ELEGIBLE');
    const e = evaluarGratuidad({
      sectorInstitucion: 'OFICIAL',
      tieneTituloProfesional: false,
      grupoSisben: 'NO_REGISTRADO',
      estrato: '4',
      perteneceGrupoPriorizado: false,
    });
    expect(e.estado).toBe('NO_ELEGIBLE');
    expect(codigos(e.criteriosNoCumplidos)).toEqual(['GRUPO_POBLACIONAL']);
  });

  it('Sisbén D sin responder estrato ni población priorizada ⇒ REQUIERE_VERIFICACION (no se adivina)', () => {
    const e = evaluarGratuidad({
      sectorInstitucion: 'OFICIAL',
      tieneTituloProfesional: false,
      grupoSisben: 'D',
    });
    expect(e.estado).toBe('REQUIERE_VERIFICACION');
  });

  const criterios: fc.Arbitrary<CriteriosGratuidad> = fc.record(
    {
      sectorInstitucion: fc.constantFrom('OFICIAL' as const, 'PRIVADO' as const),
      tieneTituloProfesional: fc.boolean(),
      grupoSisben: fc.constantFrom(
        'A' as const,
        'B' as const,
        'C' as const,
        'D' as const,
        'NO_REGISTRADO' as const,
      ),
      estrato: fc.constantFrom(
        '1' as const,
        '2' as const,
        '3' as const,
        '4' as const,
        '5' as const,
        '6' as const,
        'SIN_ESTRATO' as const,
      ),
      perteneceGrupoPriorizado: fc.boolean(),
    },
    { requiredKeys: ['sectorInstitucion'] },
  );

  it('propiedades (1 000 casos): determinista, criterios particionados y estado coherente', () => {
    fc.assert(
      fc.property(criterios, (c) => {
        const e = evaluarGratuidad(c);
        expect(JSON.stringify(evaluarGratuidad({ ...c }))).toBe(JSON.stringify(e));
        expect(
          e.criteriosCumplidos.length + e.criteriosNoCumplidos.length + e.criteriosFaltantes.length,
        ).toBe(3);
        if (c.sectorInstitucion === 'PRIVADO' || c.tieneTituloProfesional === true)
          expect(e.estado).toBe('NO_ELEGIBLE');
        if (e.estado === 'ELEGIBLE') expect(c.sectorInstitucion).toBe('OFICIAL');
        expect(Object.isFrozen(e)).toBe(true);
      }),
      { numRuns: 1000 },
    );
  });

  it('el evento EvaluacionGratuidadEmitida no contiene las respuestas del padre', async () => {
    const eventos: EventoDominio[] = [];
    const bus = new EventBusEnMemoria();
    bus.suscribir('EvaluacionGratuidadEmitida', (e) => {
      eventos.push(e);
    });
    await evaluarElegibilidadGratuidad(
      {
        sectorInstitucion: 'OFICIAL',
        tieneTituloProfesional: false,
        grupoSisben: 'B',
        estrato: '2',
      },
      { eventos: bus, ahora: () => '2026-12-05T00:00:00.000Z' },
      'req-12345678',
    );
    expect(eventos).toHaveLength(1);
    expect(eventos[0]!.payload).toEqual({ estado: 'ELEGIBLE', criteriosFaltantes: 0 });
    expect(JSON.stringify(eventos[0])).not.toMatch(/sisben|estrato|"B"/i);
  });
});
