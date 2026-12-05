import type { Sector } from './tipos';

/**
 * EvaluacionGratuidad determinista (RF-05) según el Reglamento Operativo versión 8 de la Política de
 * Gratuidad en la Matrícula (MinEducación, agosto de 2026), Artículo 11 "Requisitos de acceso".
 * Texto verificado en el PDF oficial el 2026-12-05 (data/normativa/gratuidad-v8.txt):
 *   1. Estar matriculado en un programa de pregrado de una IES pública registrada en el SNIES.
 *   2. No tener título profesional universitario.
 *   3. Pertenecer a alguno de los grupos: estrato 1, 2, 3 o sin estrato; población indígena; Rrom;
 *      comunidades NARP; víctimas del conflicto; población con discapacidad; comunidades campesinas;
 *      población privada de la libertad; grupos A, B o C del Sisbén IV.
 *
 * Los criterios son declarativos y no se almacenan ni se registran en logs. Para no recibir datos
 * sensibles (Ley 1581), los grupos 2 a 8 del numeral 3 se declaran con una sola respuesta agregada
 * (`perteneceGrupoPriorizado`) sin indicar cuál.
 */
export type EstadoGratuidad = 'ELEGIBLE' | 'NO_ELEGIBLE' | 'REQUIERE_VERIFICACION';
export type GrupoSisben = 'A' | 'B' | 'C' | 'D' | 'NO_REGISTRADO';
export type Estrato = '1' | '2' | '3' | '4' | '5' | '6' | 'SIN_ESTRATO';

/** VO CriteriosGratuidad (ddd.md). Un criterio sin responder es `undefined`. */
export interface CriteriosGratuidad {
  readonly sectorInstitucion: Sector;
  readonly tieneTituloProfesional?: boolean;
  readonly grupoSisben?: GrupoSisben;
  readonly estrato?: Estrato;
  readonly perteneceGrupoPriorizado?: boolean;
}

export type CodigoCriterio = 'IES_PUBLICA' | 'SIN_TITULO_PROFESIONAL' | 'GRUPO_POBLACIONAL';

export interface CriterioEvaluado {
  readonly codigo: CodigoCriterio;
  readonly numeral: string;
  readonly descripcion: string;
  readonly detalle: string;
}

export interface LineaInformativa {
  readonly nombre: string;
  readonly descripcion: string;
  readonly urlOficial: string;
}

/** VO EvaluacionGratuidad (ddd.md). */
export interface EvaluacionGratuidad {
  readonly estado: EstadoGratuidad;
  readonly criteriosCumplidos: readonly CriterioEvaluado[];
  readonly criteriosNoCumplidos: readonly CriterioEvaluado[];
  readonly criteriosFaltantes: readonly CriterioEvaluado[];
  readonly articulosAplicables: readonly string[];
  readonly referenciaNormativa: {
    readonly entidad: string;
    readonly norma: string;
    readonly urlOficial: string;
    readonly fechaVerificacion: string;
    readonly metodoVerificacion: 'HTTP_200';
  };
  readonly aviso: string;
  readonly lineasInformativas: readonly LineaInformativa[];
}

export const ARTICULO_GRATUIDAD = 'Reglamento Operativo de Gratuidad v8, Art. 11';

export const REFERENCIA_GRATUIDAD = Object.freeze({
  entidad: 'Ministerio de Educación Nacional',
  norma: 'Reglamento Operativo versión 8 — Política de Gratuidad en la Matrícula (agosto de 2026)',
  urlOficial: 'https://www.mineducacion.gov.co/1780/articles-419531_recurso_8.pdf',
  fechaVerificacion: '2026-12-05',
  metodoVerificacion: 'HTTP_200' as const,
});

export const AVISO_GRATUIDAD =
  'Resultado orientativo calculado con sus respuestas. La validación final corresponde a la Institución de Educación Superior pública y al Ministerio de Educación Nacional (Reglamento Operativo v8, Art. 11, parágrafos 1 y 2, y Art. 12).';

/** Enlaces verificados el 2026-12-05 (HTTP 200 y título de la página). */
export const LINEAS_INFORMATIVAS: readonly LineaInformativa[] = Object.freeze([
  {
    nombre: 'ICETEX — créditos educativos, becas y fondos',
    descripcion:
      'Las líneas de crédito y sus requisitos cambian en cada convocatoria: consulte las vigentes en el portal oficial del ICETEX.',
    urlOficial: 'https://web.icetex.gov.co/',
  },
  {
    nombre: 'Distinción Andrés Bello (Ministerio de Educación Nacional)',
    descripcion:
      'Reconocimiento que se otorga a los estudiantes de grado undécimo (11), que en el nivel nacional obtengan las más altas puntuaciones en cada una de las pruebas del núcleo común del examen de Estado para ingreso a la educación superior.',
    urlOficial: 'https://www.mineducacion.gov.co/1780/w3-article-422538.html',
  },
  {
    nombre: 'Política de Gratuidad "Puedo Estudiar" (Ministerio de Educación Nacional)',
    descripcion: 'Información oficial de la política y del proceso de validación ante la IES.',
    urlOficial:
      'https://www.mineducacion.gov.co/portal/419531:Politica-de-Gratuidad-Puedo-Estudiar',
  },
]);

const DESCRIPCION: Readonly<Record<CodigoCriterio, { numeral: string; descripcion: string }>> = {
  IES_PUBLICA: {
    numeral: '1',
    descripcion:
      'Estar matriculado(a) en un programa de pregrado en una Institución de Educación Superior pública registrada en el SNIES.',
  },
  SIN_TITULO_PROFESIONAL: {
    numeral: '2',
    descripcion: 'No tener título profesional universitario.',
  },
  GRUPO_POBLACIONAL: {
    numeral: '3',
    descripcion:
      'Pertenecer a alguno de los grupos del numeral 3: estrato 1, 2, 3 o sin estrato; grupos A, B o C del Sisbén IV; o población indígena, Rrom, NARP, víctima del conflicto, con discapacidad, campesina o privada de la libertad.',
  },
};

type Resultado = 'CUMPLE' | 'NO_CUMPLE' | 'FALTA';

function criterio(codigo: CodigoCriterio, detalle: string): CriterioEvaluado {
  return { codigo, ...DESCRIPCION[codigo], detalle };
}

function evaluarSector(c: CriteriosGratuidad): [Resultado, string] {
  return c.sectorInstitucion === 'OFICIAL'
    ? ['CUMPLE', 'La institución es de sector oficial (pública).']
    : [
        'NO_CUMPLE',
        'La Política de Gratuidad aplica solo a Instituciones de Educación Superior públicas.',
      ];
}

function evaluarTitulo(c: CriteriosGratuidad): [Resultado, string] {
  if (c.tieneTituloProfesional === undefined) {
    return ['FALTA', 'Indique si tiene título profesional universitario.'];
  }
  return c.tieneTituloProfesional
    ? ['NO_CUMPLE', 'Declaró tener título profesional universitario.']
    : ['CUMPLE', 'Declaró no tener título profesional universitario.'];
}

const SISBEN_VALIDO: readonly GrupoSisben[] = ['A', 'B', 'C'];
const ESTRATO_VALIDO: readonly Estrato[] = ['1', '2', '3', 'SIN_ESTRATO'];

function evaluarGrupo(c: CriteriosGratuidad): [Resultado, string] {
  if (c.grupoSisben && SISBEN_VALIDO.includes(c.grupoSisben)) {
    return ['CUMPLE', `Declaró grupo ${c.grupoSisben} del Sisbén IV.`];
  }
  if (c.estrato && ESTRATO_VALIDO.includes(c.estrato)) {
    return [
      'CUMPLE',
      c.estrato === 'SIN_ESTRATO'
        ? 'Declaró vivienda sin estrato.'
        : `Declaró estrato ${c.estrato}.`,
    ];
  }
  if (c.perteneceGrupoPriorizado === true) {
    return ['CUMPLE', 'Declaró pertenecer a una población priorizada del numeral 3.'];
  }
  const todoRespondido =
    c.grupoSisben !== undefined &&
    c.estrato !== undefined &&
    c.perteneceGrupoPriorizado !== undefined;
  return todoRespondido
    ? ['NO_CUMPLE', 'Las respuestas no corresponden a ninguno de los grupos del numeral 3.']
    : [
        'FALTA',
        'Indique su grupo del Sisbén IV, su estrato o si pertenece a una población priorizada.',
      ];
}

/** Función pura y total: misma entrada ⇒ misma evaluación (CAL-06). */
export function evaluarGratuidad(criterios: CriteriosGratuidad): EvaluacionGratuidad {
  const evaluados: [CodigoCriterio, [Resultado, string]][] = [
    ['IES_PUBLICA', evaluarSector(criterios)],
    ['SIN_TITULO_PROFESIONAL', evaluarTitulo(criterios)],
    ['GRUPO_POBLACIONAL', evaluarGrupo(criterios)],
  ];
  const por = (r: Resultado) =>
    evaluados
      .filter(([, [res]]) => res === r)
      .map(([codigo, [, detalle]]) => criterio(codigo, detalle));
  const criteriosNoCumplidos = por('NO_CUMPLE');
  const criteriosFaltantes = por('FALTA');
  const estado: EstadoGratuidad =
    criteriosNoCumplidos.length > 0
      ? 'NO_ELEGIBLE'
      : criteriosFaltantes.length > 0
        ? 'REQUIERE_VERIFICACION'
        : 'ELEGIBLE';
  return Object.freeze({
    estado,
    criteriosCumplidos: por('CUMPLE'),
    criteriosNoCumplidos,
    criteriosFaltantes,
    articulosAplicables: [`${ARTICULO_GRATUIDAD}, numerales 1, 2 y 3`],
    referenciaNormativa: REFERENCIA_GRATUIDAD,
    aviso: AVISO_GRATUIDAD,
    lineasInformativas: LINEAS_INFORMATIVAS,
  });
}
