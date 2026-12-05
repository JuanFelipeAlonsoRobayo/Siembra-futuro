import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import {
  serviciosOfertaEducativa,
  type CatalogoEducativo,
  type ColegioSaber11,
} from '@/modules/oferta-educativa';
import { obtenerPool } from '@/shared/infrastructure/db';
import { nacidoHace, type Mundo } from '../soporte/mundo';

function hijoDe(mundo: Mundo, anios: number, codigoDane: string) {
  mundo.perfil = { ...mundo.perfil, fechaNacimiento: nacidoHace(anios), codigoDane };
}

Given(
  'un Hijo de {int} años en el Municipio con codigoDane {string}',
  function (this: Mundo, anios: number, codigoDane: string) {
    hijoDe(this, anios, codigoDane);
  },
);

When('consulta su LineaDeTiempo completa', async function (this: Mundo) {
  await this.lineaDeTiempoValida();
});

// ---------- RF-03: colegios por puntaje Saber 11 ----------

/**
 * Los datos ICFES 2024-2 no están publicados en datos.gov.co (data/seed/FUENTES.md), así que la
 * semilla real no puede cumplir esta precondición. Se usa un catálogo en memoria con registros del
 * periodo 20242 detrás del puerto CatalogoEducativo; el ordenamiento y la regla de respaldo son los
 * del caso de uso real.
 */
function catalogoIcfes20242(codigoDane: string): CatalogoEducativo {
  const colegio = (
    codigo: string,
    nombre: string,
    sector: 'OFICIAL' | 'PRIVADO',
    puntaje: number,
  ) =>
    ({
      codigoDaneSede: codigo,
      nombre,
      sector,
      puntajeGlobal: puntaje,
      periodoIcfes: '20242',
      numeroEvaluados: 40,
    }) satisfies ColegioSaber11;
  return {
    colegiosDelMunicipio: async (dane) =>
      dane !== codigoDane
        ? { items: [], fuente: null }
        : {
            items: [
              colegio(`${codigoDane}0000101`, 'SEDE B', 'OFICIAL', 251.4),
              colegio(`${codigoDane}0000102`, 'SEDE C', 'PRIVADO', 318.75),
              colegio(`${codigoDane}0000103`, 'SEDE A', 'OFICIAL', 251.4),
              colegio(`${codigoDane}0000104`, 'SEDE D', 'PRIVADO', 199),
            ],
            fuente: {
              nombre: 'ICFES Saber 11 2024-2 (registros de prueba)',
              datasetId: 'icfes-20242',
              fechaCorte: '2025-03-01',
            },
          },
    programasDelMunicipio: async () => ({ items: [], fuente: null }),
  };
}

Given(
  'el catálogo local cuenta con registros ICFES 2024-2 para el Municipio {string}',
  function (this: Mundo, codigoDane: string) {
    this.catalogo = catalogoIcfes20242(codigoDane);
  },
);

Given(
  'un Hijo de {int} años en un Municipio sin registros en el archivo ICFES 2024',
  async function (this: Mundo, anios: number) {
    // Bogotá: la semilla real solo tiene el periodo histórico 20224 del dataset kgxf-xxbe.
    const codigoDane = '11001';
    const { rows } = await obtenerPool().query<{ n: number }>(
      "SELECT count(*)::int AS n FROM colegio_saber11 WHERE codigo_dane_municipio = $1 AND periodo_icfes LIKE '2024%'",
      [codigoDane],
    );
    assert.equal(rows[0]!.n, 0);
    hijoDe(this, anios, codigoDane);
  },
);

Given(
  'existe información histórica en el dataset de respaldo {string}',
  async function (this: Mundo, fuente: string) {
    const datasetId = fuente.split(' ').at(-1)!;
    const { rows } = await obtenerPool().query<{ n: number }>(
      `SELECT count(*)::int AS n FROM colegio_saber11 c JOIN dataset_snapshot s ON s.id = c.dataset_snapshot_id
       WHERE c.codigo_dane_municipio = $1 AND s.dataset_id = $2`,
      [this.perfil.codigoDane, datasetId],
    );
    assert.ok(rows[0]!.n > 0, `sin registros de ${datasetId} para ${this.perfil.codigoDane}`);
  },
);

When('consulta el módulo de colegios en OfertaEducativaYBecas', async function (this: Mundo) {
  const linea = await this.lineaDeTiempoValida();
  assert.equal(linea.bloques.colegios.estado, 'ACTIVO');
  const { codigoDane } = this.perfil;
  if (this.catalogo) {
    const r = await serviciosOfertaEducativa(this.catalogo).consultarColegios(codigoDane, {
      pagina: 1,
      tamanoPagina: 100,
    });
    this.colegios = {
      codigoDane,
      fuente: r.fuente,
      fechaCorteDatos: r.fuente?.fechaCorte ?? null,
      usaRespaldo: r.usaRespaldo,
      aviso: r.aviso,
      items: [...r.items],
    };
  } else {
    const r = await this.consultarColegios(codigoDane);
    this.colegios = { ...r, codigoDane: r.municipio.codigoDane };
  }
});

Then(
  'el sistema retorna los ColegioSaber11 del Municipio {string} ordenados de mayor a menor por puntajeGlobal',
  function (this: Mundo, codigoDane: string) {
    const { items } = this.colegios!;
    assert.equal(this.colegios!.codigoDane, codigoDane);
    assert.ok(items.length > 1);
    for (let i = 1; i < items.length; i++) {
      assert.ok(items[i - 1]!.puntajeGlobal >= items[i]!.puntajeGlobal, `posición ${i}`);
    }
    // Empates: orden determinista por nombre.
    assert.deepEqual(
      items.map((c) => c.nombre),
      ['SEDE C', 'SEDE A', 'SEDE B', 'SEDE D'],
    );
    assert.equal(this.colegios!.usaRespaldo, false);
  },
);

Then(
  'cada registro muestra nombre del establecimiento, sector y periodoIcfes',
  function (this: Mundo) {
    for (const c of this.colegios!.items) {
      assert.ok(c.nombre.trim().length > 0);
      assert.ok(['OFICIAL', 'PRIVADO'].includes(c.sector));
      assert.equal(c.periodoIcfes, '20242');
    }
    assert.equal(this.colegios!.fuente?.periodoIcfes, '20242');
  },
);

Then(
  'el bloque de ColegioSaber11 no se despliega como recomendación activa',
  function (this: Mundo) {
    assert.notEqual(this.lineaDeTiempo!.bloques.colegios.estado, 'ACTIVO');
  },
);

Then(
  'el sistema muestra un aviso indicando que la consulta escolar aplica de 3 a 17 años',
  function (this: Mundo) {
    assert.match(this.lineaDeTiempo!.bloques.colegios.aviso ?? '', /aplica de 3 a 17 años/);
  },
);

Then('el sistema retorna los ColegioSaber11 del dataset de respaldo', function (this: Mundo) {
  const c = this.colegios!;
  assert.equal(c.usaRespaldo, true);
  assert.equal(c.fuente?.datasetId, 'kgxf-xxbe');
  assert.ok(c.items.length > 0);
  assert.ok(c.items.every((x) => x.periodoIcfes === c.fuente!.periodoIcfes));
  assert.ok(c.fuente!.periodoIcfes < '20242');
});

Then('muestra explícitamente la fuente y la fecha de corte histórica', function (this: Mundo) {
  const c = this.colegios!;
  assert.ok(c.fuente!.nombre.length > 0);
  assert.equal(c.fechaCorteDatos, c.fuente!.fechaCorte);
  assert.ok(c.fechaCorteDatos! < '2024-01-01', c.fechaCorteDatos!);
  assert.ok(c.aviso?.includes(c.fuente!.datasetId), c.aviso);
  assert.ok(c.aviso?.includes(c.fechaCorteDatos!), c.aviso);
});

// ---------- RF-04: programas de educación superior ----------

Given(
  /^el catálogo local SNIES\/MEN contiene programas activos para "([0-9]{5})"$/,
  async function (this: Mundo, codigoDane: string) {
    this.programasSinFiltro = await this.consultarProgramas(codigoDane);
    assert.ok(this.programasSinFiltro.paginacion.total > 0);
  },
);

When(
  'consulta los ProgramaSuperior filtrando por sector {string}',
  async function (this: Mundo, sector: string) {
    const linea = await this.lineaDeTiempoValida();
    assert.equal(linea.bloques.educacionSuperior.estado, 'ACTIVO');
    this.programas = await this.consultarProgramas(this.perfil.codigoDane, { sector });
  },
);

Then(
  'el sistema retorna únicamente programas con sector {string} en el Municipio {string}',
  function (this: Mundo, sector: string, codigoDane: string) {
    const p = this.programas!;
    assert.equal(p.municipio.codigoDane, codigoDane);
    assert.ok(p.items.length > 0);
    assert.ok(p.items.every((x) => x.sector === sector));
    // El filtro discrimina: hay programas de otro sector en el municipio.
    assert.ok(p.paginacion.total < this.programasSinFiltro!.paginacion.total);
  },
);

Then(
  'cada programa incluye codigoSnies, institucion, nombrePrograma, nivelFormacion y modalidad',
  function (this: Mundo) {
    for (const x of this.programas!.items) {
      for (const campo of ['codigoSnies', 'institucion', 'nombrePrograma'] as const) {
        assert.ok(x[campo].trim().length > 0, campo);
      }
      assert.ok(['TECNICO', 'TECNOLOGICO', 'UNIVERSITARIO'].includes(x.nivelFormacion));
      assert.ok(['PRESENCIAL', 'VIRTUAL', 'DISTANCIA'].includes(x.modalidad));
    }
  },
);

Given(
  /^un Hijo de (\d+) años en un Municipio sin programas de nivelFormacion "([A-Z]+)" en modalidad "([A-Z]+)"$/,
  async function (this: Mundo, anios: string, nivelFormacion: string, modalidad: string) {
    // San José del Guaviare (data/seed/FUENTES.md): sin universitario presencial en 5wck-szir 2021.
    const codigoDane = '95001';
    hijoDe(this, Number(anios), codigoDane);
    const sinCombinacion = await this.consultarProgramas(codigoDane, { nivelFormacion, modalidad });
    assert.equal(sinCombinacion.paginacion.total, 0);
  },
);

When('consulta los ProgramaSuperior en OfertaEducativaYBecas', async function (this: Mundo) {
  const linea = await this.lineaDeTiempoValida();
  assert.equal(linea.bloques.educacionSuperior.estado, 'ACTIVO');
  this.programas = await this.consultarProgramas(this.perfil.codigoDane);
});

async function totalCon(mundo: Mundo, filtros: Record<string, string>) {
  return (await mundo.consultarProgramas(mundo.perfil.codigoDane, filtros)).paginacion.total;
}

Then(
  'el sistema muestra los ProgramaSuperior de nivelFormacion {string} y {string} disponibles en el Municipio',
  async function (this: Mundo, n1: string, n2: string) {
    const d = this.programas!.destacados;
    assert.ok(d, 'sin destacados');
    assert.equal(this.programas!.ofertaLocal.tieneUniversitarioPresencial, false);
    assert.ok(d.tecnicosYTecnologicos.length > 0);
    assert.ok(d.tecnicosYTecnologicos.every((x) => [n1, n2].includes(x.nivelFormacion)));
    const esperados =
      (await totalCon(this, { nivelFormacion: n1 })) +
      (await totalCon(this, { nivelFormacion: n2 }));
    assert.equal(d.tecnicosYTecnologicos.length, esperados);
  },
);

Then(
  'destaca las opciones de modalidad {string} y {string}',
  async function (this: Mundo, m1: string, m2: string) {
    const d = this.programas!.destacados!;
    assert.ok(d.virtualesYDistancia.length > 0);
    assert.ok(d.virtualesYDistancia.every((x) => [m1, m2].includes(x.modalidad)));
    const esperados =
      (await totalCon(this, { modalidad: m1 })) + (await totalCon(this, { modalidad: m2 }));
    assert.equal(d.virtualesYDistancia.length, esperados);
  },
);

Then(
  /^el bloque de ProgramaSuperior y EvaluacionGratuidad se marca como etapa futura \(desde los 15 años\)$/,
  function (this: Mundo) {
    const bloque = this.lineaDeTiempo!.bloques.educacionSuperior;
    assert.equal(bloque.estado, 'ETAPA_FUTURA');
    assert.match(bloque.aviso ?? '', /desde los 15 años/);
  },
);

// ---------- RF-05: EvaluacionGratuidad ----------

Given(
  'un Hijo de {int} años aspirante a una institución de sector {string}',
  function (this: Mundo, anios: number, sector: string) {
    hijoDe(this, anios, '11001');
    this.solicitudesGratuidad = [{ sectorInstitucion: sector }];
  },
);

function completar(mundo: Mundo, variantes: Record<string, unknown>[]) {
  const [base] = mundo.solicitudesGratuidad;
  mundo.solicitudesGratuidad = variantes.map((v) => ({ ...base, ...v }));
}

Given(
  'declara no tener título profesional previo y pertenecer a grupo Sisbén IV A, B o C',
  function (this: Mundo) {
    completar(
      this,
      ['A', 'B', 'C'].map((grupoSisben) => ({ tieneTituloProfesional: false, grupoSisben })),
    );
  },
);

Given(
  'no suministra su grupoSisben ni declara condición de población priorizada',
  function (this: Mundo) {
    completar(this, [{}]);
  },
);

Given(
  'declara no tener título profesional previo, grupo Sisbén IV {string} y estrato {string}',
  function (this: Mundo, grupoSisben: string, estrato: string) {
    completar(this, [{ tieneTituloProfesional: false, grupoSisben, estrato }]);
  },
);

Given(
  'declara no tener título profesional previo, grupo Sisbén IV {string}, estrato {string} y no pertenecer a una población priorizada',
  function (this: Mundo, grupoSisben: string, estrato: string) {
    completar(this, [
      { tieneTituloProfesional: false, grupoSisben, estrato, perteneceGrupoPriorizado: false },
    ]);
  },
);

When('solicita la EvaluacionGratuidad en OfertaEducativaYBecas', async function (this: Mundo) {
  const linea = await this.lineaDeTiempoValida();
  assert.equal(linea.bloques.educacionSuperior.estado, 'ACTIVO');
  this.evaluaciones = [];
  for (const solicitud of this.solicitudesGratuidad) {
    this.evaluaciones.push(await this.evaluarGratuidad(solicitud));
  }
  // La edad y el municipio nunca viajan a la evaluación: solo criterios declarativos.
  for (const enviado of this.enviados.filter((e) => e.includes('sectorInstitucion'))) {
    assert.ok(!enviado.includes('fechaNacimiento') && !enviado.includes('codigoDane'));
  }
});

Then('el resultado es {string}', function (this: Mundo, estado: string) {
  assert.ok(this.evaluaciones.length > 0);
  for (const e of this.evaluaciones) assert.equal(e.estado, estado);
});

function citaElArticulo(mundo: Mundo, articulo: string) {
  for (const e of mundo.evaluaciones) {
    // El motor cita "<articulo>, numerales 1, 2 y 3".
    assert.ok(
      e.articulosAplicables.some((a) => a === articulo || a.startsWith(`${articulo},`)),
      e.articulosAplicables.join(),
    );
    assert.match(e.referenciaNormativa.urlOficial, /^https:\/\/www\.mineducacion\.gov\.co\//);
  }
}

Then('el sistema cita explícitamente el {string}', function (this: Mundo, articulo: string) {
  citaElArticulo(this, articulo);
});

function lineaInformativa(mundo: Mundo, nombre: string, dominio: RegExp) {
  for (const e of mundo.evaluaciones) {
    const linea = e.lineasInformativas.find((l) => l.nombre.includes(nombre));
    assert.ok(linea, `sin línea informativa de ${nombre}`);
    assert.match(linea.urlOficial, dominio);
    return linea;
  }
}

Then(
  /^muestra las líneas informativas vigentes de ICETEX y los criterios de mérito de la Distinción Andrés Bello \(Saber 11\)$/,
  function (this: Mundo) {
    lineaInformativa(this, 'ICETEX', /^https:\/\/web\.icetex\.gov\.co\//);
    const andresBello = lineaInformativa(
      this,
      'Andrés Bello',
      /^https:\/\/www\.mineducacion\.gov\.co\//,
    );
    assert.match(andresBello!.descripcion, /más altas puntuaciones/);
    assert.match(andresBello!.descripcion, /examen de Estado/);
  },
);

Then(
  'el resultado es {string} indicando que la política de gratuidad aplica a IES públicas',
  function (this: Mundo, estado: string) {
    for (const e of this.evaluaciones) {
      assert.equal(e.estado, estado);
      assert.deepEqual(
        e.criteriosNoCumplidos.map((c) => c.codigo),
        ['IES_PUBLICA'],
      );
    }
  },
);

Then('el sistema muestra las líneas informativas vigentes de ICETEX', function (this: Mundo) {
  lineaInformativa(this, 'ICETEX', /^https:\/\/web\.icetex\.gov\.co\//);
});

Then(
  'el sistema detalla los criteriosFaltantes y articulosAplicables del {string}',
  function (this: Mundo, articulo: string) {
    for (const e of this.evaluaciones) {
      assert.deepEqual(
        e.criteriosFaltantes.map((c) => c.codigo),
        ['SIN_TITULO_PROFESIONAL', 'GRUPO_POBLACIONAL'],
      );
      assert.equal(e.criteriosNoCumplidos.length, 0);
    }
    citaElArticulo(this, articulo);
  },
);

Then('aclara que la validación final corresponde a la IES', function (this: Mundo) {
  for (const e of this.evaluaciones) {
    assert.match(e.aviso, /validación final corresponde a la Institución de Educación Superior/);
  }
});

function grupoPoblacional(mundo: Mundo, lista: 'criteriosCumplidos' | 'criteriosNoCumplidos') {
  for (const e of mundo.evaluaciones) {
    const criterio = e[lista].find((c) => c.codigo === 'GRUPO_POBLACIONAL');
    assert.ok(criterio, `GRUPO_POBLACIONAL no está en ${lista}`);
    assert.equal(criterio.numeral, '3');
  }
}

Then(
  'el criterio de grupo poblacional se cumple por el numeral 3 del {string}',
  function (this: Mundo, articulo: string) {
    grupoPoblacional(this, 'criteriosCumplidos');
    citaElArticulo(this, articulo);
  },
);

Then(
  'el sistema indica como criterio no cumplido el grupo poblacional del numeral 3 del {string}',
  function (this: Mundo, articulo: string) {
    grupoPoblacional(this, 'criteriosNoCumplidos');
    for (const e of this.evaluaciones) {
      assert.deepEqual(
        e.criteriosNoCumplidos.map((c) => c.codigo),
        ['GRUPO_POBLACIONAL'],
      );
    }
    citaElArticulo(this, articulo);
  },
);
