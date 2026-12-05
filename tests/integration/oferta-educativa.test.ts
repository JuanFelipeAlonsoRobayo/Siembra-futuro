import { afterAll, describe, expect, it } from 'vitest';
import {
  Problema,
  RespuestaColegios,
  RespuestaEvaluacionGratuidad,
  RespuestaProgramas,
} from '@/contratos/api-v1';
import { GET as getColegios } from '@/app/api/v1/municipios/[codigoDane]/colegios/route';
import { GET as getProgramas } from '@/app/api/v1/municipios/[codigoDane]/programas/route';
import { POST as postGratuidad } from '@/app/api/v1/gratuidad/evaluaciones/route';
import { obtenerPool } from '@/shared/infrastructure/db';

const BASE = 'http://localhost/api/v1';

async function colegios(codigoDane: string, consulta = '') {
  const r = await getColegios(new Request(`${BASE}/municipios/${codigoDane}/colegios${consulta}`), {
    params: Promise.resolve({ codigoDane }),
  });
  return { status: r.status, cuerpo: await r.json() };
}

async function programas(codigoDane: string, consulta = '') {
  const r = await getProgramas(
    new Request(`${BASE}/municipios/${codigoDane}/programas${consulta}`),
    {
      params: Promise.resolve({ codigoDane }),
    },
  );
  return { status: r.status, cuerpo: await r.json() };
}

async function gratuidad(cuerpo: unknown) {
  const r = await postGratuidad(
    new Request(`${BASE}/gratuidad/evaluaciones`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(cuerpo),
    }),
  );
  return { status: r.status, cuerpo: await r.json() };
}

describe('Oferta educativa contra PostgreSQL real con la semilla oficial (RF-03, RF-04, RF-05)', () => {
  afterAll(async () => {
    await obtenerPool().end();
  });

  it('@RF-03 escenario 1: colegios de 05001 ordenados por puntaje global descendente, con nombre, sector y periodo', async () => {
    const { status, cuerpo } = await colegios('5001', '?tamanoPagina=100');
    expect(status).toBe(200);
    const datos = RespuestaColegios.parse(cuerpo);
    expect(datos.municipio.codigoDane).toBe('05001');
    expect(datos.paginacion.total).toBeGreaterThan(100);
    const puntajes = datos.items.map((c) => c.puntajeGlobal);
    expect(puntajes).toEqual([...puntajes].sort((a, b) => b - a));
    for (const c of datos.items) {
      expect(c.nombre).not.toBe('');
      expect(['OFICIAL', 'PRIVADO']).toContain(c.sector);
      expect(c.periodoIcfes).toMatch(/^\d{5}$/);
    }
  });

  it('@RF-03 escenario 3: datos históricos kgxf-xxbe → usaRespaldo, fuente y fecha de corte explícitas', async () => {
    const datos = RespuestaColegios.parse((await colegios('11001')).cuerpo);
    expect(datos.usaRespaldo).toBe(true);
    expect(datos.fuente?.datasetId).toBe('kgxf-xxbe');
    expect(datos.fechaCorteDatos).toBe(datos.fuente?.fechaCorte);
    expect(datos.aviso).toContain('kgxf-xxbe');
    expect(datos.aviso).toContain(datos.fechaCorteDatos!);
  });

  it('la paginación no repite ni pierde colegios entre páginas', async () => {
    const p1 = RespuestaColegios.parse(
      (await colegios('95001', '?tamanoPagina=10&pagina=1')).cuerpo,
    );
    const p2 = RespuestaColegios.parse(
      (await colegios('95001', '?tamanoPagina=10&pagina=2')).cuerpo,
    );
    const todos = RespuestaColegios.parse((await colegios('95001', '?tamanoPagina=100')).cuerpo);
    expect([...p1.items, ...p2.items].map((c) => c.codigoDaneSede)).toEqual(
      todos.items.slice(0, 20).map((c) => c.codigoDaneSede),
    );
  });

  it('municipio sin datos en el prototipo → 200 con lista vacía y aviso; inexistente → 404; formato inválido → 400', async () => {
    const sinDatos = RespuestaColegios.parse((await colegios('05002')).cuerpo);
    expect(sinDatos.items).toEqual([]);
    expect(sinDatos.aviso).toMatch(/no tiene datos/);
    const inexistente = await colegios('99999');
    expect(inexistente.status).toBe(404);
    expect(Problema.parse(inexistente.cuerpo).codigo).toBe('MUNICIPIO_INEXISTENTE');
    expect((await colegios('12a')).cuerpo.codigo).toBe('CODIGO_DANE_FORMATO_INVALIDO');
    expect((await colegios('05001', '?tamanoPagina=500')).cuerpo.codigo).toBe('ENTRADA_INVALIDA');
  });

  it('@RF-04 escenario 1: 11001 filtrado por sector OFICIAL devuelve solo programas oficiales con sus campos', async () => {
    const { status, cuerpo } = await programas('11001', '?sector=OFICIAL&tamanoPagina=100');
    expect(status).toBe(200);
    const datos = RespuestaProgramas.parse(cuerpo);
    expect(datos.paginacion.total).toBeGreaterThan(0);
    expect(new Set(datos.items.map((p) => p.sector))).toEqual(new Set(['OFICIAL']));
    expect(datos.ofertaLocal.tieneUniversitarioPresencial).toBe(true);
    expect(datos.destacados).toBeNull();
    expect(datos.fuente?.datasetId).toBe('5wck-szir');
  });

  it('@RF-04 escenario 2: 95001 sin universitario presencial → se destacan técnico/tecnológico y virtual/distancia', async () => {
    const datos = RespuestaProgramas.parse((await programas('95001')).cuerpo);
    expect(datos.ofertaLocal.tieneUniversitarioPresencial).toBe(false);
    expect(datos.destacados).not.toBeNull();
    const { tecnicosYTecnologicos, virtualesYDistancia } = datos.destacados!;
    expect(tecnicosYTecnologicos.length).toBeGreaterThan(0);
    expect(virtualesYDistancia.length).toBeGreaterThan(0);
    expect(tecnicosYTecnologicos.every((p) => p.nivelFormacion !== 'UNIVERSITARIO')).toBe(true);
    expect(virtualesYDistancia.every((p) => p.modalidad !== 'PRESENCIAL')).toBe(true);
  });

  it('filtros combinados y valor de filtro inválido', async () => {
    const datos = RespuestaProgramas.parse(
      (await programas('05001', '?nivelFormacion=TECNOLOGICO&modalidad=PRESENCIAL&sector=PRIVADO'))
        .cuerpo,
    );
    for (const p of datos.items) {
      expect([p.nivelFormacion, p.modalidad, p.sector]).toEqual([
        'TECNOLOGICO',
        'PRESENCIAL',
        'PRIVADO',
      ]);
    }
    expect((await programas('05001', '?sector=MIXTO')).status).toBe(400);
  });

  it('@RF-05 escenario 1: oficial + sin título + Sisbén B → ELEGIBLE con cita del Art. 11 y líneas ICETEX / Andrés Bello', async () => {
    const { status, cuerpo } = await gratuidad({
      sectorInstitucion: 'OFICIAL',
      tieneTituloProfesional: false,
      grupoSisben: 'B',
    });
    expect(status).toBe(200);
    const e = RespuestaEvaluacionGratuidad.parse(cuerpo);
    expect(e.estado).toBe('ELEGIBLE');
    expect(e.articulosAplicables.join()).toContain('Reglamento Operativo de Gratuidad v8, Art. 11');
    expect(e.lineasInformativas.map((l) => l.nombre).join()).toMatch(/ICETEX.*Andrés Bello/);
  });

  it('@RF-05 escenario 2: institución privada → NO_ELEGIBLE (aplica a IES públicas) con líneas ICETEX', async () => {
    const e = RespuestaEvaluacionGratuidad.parse(
      (await gratuidad({ sectorInstitucion: 'PRIVADO' })).cuerpo,
    );
    expect(e.estado).toBe('NO_ELEGIBLE');
    expect(e.criteriosNoCumplidos[0]?.detalle).toMatch(/públicas/);
    expect(e.lineasInformativas.some((l) => l.urlOficial.includes('icetex.gov.co'))).toBe(true);
  });

  it('@RF-05 escenario 3: oficial sin Sisbén ni población priorizada → REQUIERE_VERIFICACION con faltantes y aviso de la IES', async () => {
    const e = RespuestaEvaluacionGratuidad.parse(
      (await gratuidad({ sectorInstitucion: 'OFICIAL' })).cuerpo,
    );
    expect(e.estado).toBe('REQUIERE_VERIFICACION');
    expect(e.criteriosFaltantes.map((c) => c.codigo)).toContain('GRUPO_POBLACIONAL');
    expect(e.aviso).toMatch(/validación final corresponde a la Institución de Educación Superior/);
  });

  it('NFR-05: la evaluación rechaza campos de identidad sin devolver su valor', async () => {
    const { status, cuerpo } = await gratuidad({
      sectorInstitucion: 'OFICIAL',
      documento: '1023456789',
    });
    expect(status).toBe(400);
    expect(cuerpo.codigo).toBe('PII_PROHIBIDA');
    expect(JSON.stringify(cuerpo)).not.toContain('1023456789');
  });
});
