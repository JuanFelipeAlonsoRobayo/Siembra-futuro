/**
 * Descarga de datos.gov.co el subconjunto de colegios (ICFES Saber 11) y programas de educación
 * superior (MEN) de los municipios del MVP y lo guarda como CSV versionado (IMP-05, ADR-007).
 * Se ejecuta manualmente (`npm run seed:oferta`); el prototipo carga los CSV sin red.
 *
 * La traducción de códigos y textos la hace la ACL del módulo `fuentes-publicas`.
 */
import { writeFileSync } from 'node:fs';
import { stringify } from 'csv-stringify/sync';
import {
  normalizarMetodologiaSnies,
  normalizarNaturalezaIcfes,
  normalizarNivelSnies,
  normalizarPuntaje,
  normalizarSectorSnies,
  normalizarTexto,
} from '@/modules/fuentes-publicas';

/** Municipios del MVP (requerimientos/mvp.md §2). 95001 no tiene oferta universitaria presencial. */
export const MUNICIPIOS_MVP = ['05001', '11001', '95001'] as const;

const ICFES = { datasetId: 'kgxf-xxbe', periodo: '20224' };
const MEN = { datasetId: '5wck-szir', anio: '2021' };

async function consultar<T>(datasetId: string, parametros: Record<string, string>): Promise<T[]> {
  const url = new URL(`https://www.datos.gov.co/resource/${datasetId}.json`);
  for (const [clave, valor] of Object.entries(parametros)) url.searchParams.set(clave, valor);
  const respuesta = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!respuesta.ok) throw new Error(`datos.gov.co ${datasetId} respondió ${respuesta.status}`);
  return (await respuesta.json()) as T[];
}

/** Fecha de la última actualización de filas del dataset en el portal (fecha de corte). */
async function fechaCorte(datasetId: string): Promise<string> {
  const respuesta = await fetch(`https://www.datos.gov.co/api/views/${datasetId}.json`, {
    signal: AbortSignal.timeout(60_000),
  });
  if (!respuesta.ok) throw new Error(`metadatos ${datasetId}: ${respuesta.status}`);
  const { rowsUpdatedAt } = (await respuesta.json()) as { rowsUpdatedAt: number };
  return new Date(rowsUpdatedAt * 1000).toISOString().slice(0, 10);
}

interface FilaIcfes {
  cole_cod_dane_sede: string;
  nombre_sede: string;
  naturaleza_min: string;
  naturaleza_max: string;
  promedio: string;
  evaluados: string;
}

async function colegios(codigoDane: string) {
  // ICFES publica el municipio sin cero inicial en algunos periodos: se consultan ambas formas.
  const variantes = [codigoDane, String(Number(codigoDane))].map((c) => `'${c}'`).join(',');
  const filas = await consultar<FilaIcfes>(ICFES.datasetId, {
    $select:
      'cole_cod_dane_sede, max(cole_nombre_sede) as nombre_sede, min(cole_naturaleza) as naturaleza_min, ' +
      'max(cole_naturaleza) as naturaleza_max, avg(punt_global::number) as promedio, count(punt_global) as evaluados',
    $where: `periodo='${ICFES.periodo}' AND cole_cod_mcpio_ubicacion in (${variantes}) AND estu_estudiante='ESTUDIANTE' AND cole_cod_dane_sede IS NOT NULL`,
    $group: 'cole_cod_dane_sede',
    $order: 'cole_cod_dane_sede',
    $limit: '50000',
  });
  let descartadas = 0;
  const salida = filas.flatMap((f) => {
    const sector =
      f.naturaleza_min === f.naturaleza_max ? normalizarNaturalezaIcfes(f.naturaleza_min) : null;
    const puntaje = normalizarPuntaje(f.promedio);
    const nombre = normalizarTexto(f.nombre_sede);
    const evaluados = Number.parseInt(f.evaluados, 10);
    if (!sector || puntaje === null || !nombre || !(evaluados > 0)) {
      descartadas += 1;
      return [];
    }
    return [
      [f.cole_cod_dane_sede.trim(), ICFES.periodo, codigoDane, nombre, sector, puntaje, evaluados],
    ];
  });
  return { salida, descartadas };
}

interface FilaMen {
  codigo_snies: string;
  programa: string;
  ies: string;
  sector_min: string;
  sector_max: string;
  nivel_min: string;
  nivel_max: string;
  metodologia_min: string;
  metodologia_max: string;
  matriculados: string;
}

async function programas(codigoDane: string) {
  const filas = await consultar<FilaMen>(MEN.datasetId, {
    $select:
      'c_digo_snies_delprograma as codigo_snies, max(programa_acad_mico) as programa, ' +
      'max(instituci_n_de_educaci_n_superior_ies) as ies, min(id_sector) as sector_min, max(id_sector) as sector_max, ' +
      'min(id_nivel_formacion) as nivel_min, max(id_nivel_formacion) as nivel_max, ' +
      'min(id_metodologia) as metodologia_min, max(id_metodologia) as metodologia_max, sum(matriculados_2015) as matriculados',
    // id_nivel = 1: pregrado. La columna de matriculados conserva el nombre del primer año publicado.
    $where: `a_o='${MEN.anio}' AND id_nivel='1' AND c_digo_del_municipio_programa='${codigoDane}'`,
    $group: 'c_digo_snies_delprograma',
    $order: 'c_digo_snies_delprograma',
    $limit: '50000',
  });
  let descartadas = 0;
  const salida = filas.flatMap((f) => {
    const coherente =
      f.sector_min === f.sector_max &&
      f.nivel_min === f.nivel_max &&
      f.metodologia_min === f.metodologia_max;
    const sector = coherente ? normalizarSectorSnies(f.sector_min) : null;
    const nivel = coherente ? normalizarNivelSnies(f.nivel_min) : null;
    const modalidad = coherente ? normalizarMetodologiaSnies(f.metodologia_min) : null;
    const institucion = normalizarTexto(f.ies);
    const nombre = normalizarTexto(f.programa);
    if (
      !sector ||
      !nivel ||
      !modalidad ||
      !institucion ||
      !nombre ||
      !(Number(f.matriculados) > 0)
    ) {
      descartadas += 1;
      return [];
    }
    return [[f.codigo_snies.trim(), codigoDane, institucion, nombre, nivel, modalidad, sector]];
  });
  return { salida, descartadas };
}

async function main() {
  const filasColegios: unknown[][] = [];
  const filasProgramas: unknown[][] = [];
  for (const codigo of MUNICIPIOS_MVP) {
    const c = await colegios(codigo);
    const p = await programas(codigo);
    filasColegios.push(...c.salida);
    filasProgramas.push(...p.salida);
    console.warn(
      `${codigo}: ${c.salida.length} sedes (${c.descartadas} descartadas), ${p.salida.length} programas (${p.descartadas} descartados)`,
    );
  }

  writeFileSync(
    'data/seed/colegios_saber11.csv',
    stringify(filasColegios, {
      header: true,
      columns: [
        'codigo_dane_sede',
        'periodo_icfes',
        'codigo_dane_municipio',
        'nombre',
        'sector',
        'puntaje_global',
        'numero_evaluados',
      ],
    }),
    'utf8',
  );
  writeFileSync(
    'data/seed/programas_superior.csv',
    stringify(filasProgramas, {
      header: true,
      columns: [
        'codigo_snies',
        'codigo_dane_municipio',
        'institucion',
        'nombre_programa',
        'nivel_formacion',
        'modalidad',
        'sector',
      ],
    }),
    'utf8',
  );
  const metadatos = {
    colegios: {
      fuente: 'ICFES Saber 11 resultados únicos (datos.gov.co)',
      datasetId: ICFES.datasetId,
      periodo: ICFES.periodo,
      fechaCorte: await fechaCorte(ICFES.datasetId),
    },
    programas: {
      fuente: 'MEN matrícula educación superior (datos.gov.co)',
      datasetId: MEN.datasetId,
      periodo: MEN.anio,
      fechaCorte: await fechaCorte(MEN.datasetId),
    },
  };
  writeFileSync(
    'data/seed/oferta-metadatos.json',
    `${JSON.stringify(metadatos, null, 2)}\n`,
    'utf8',
  );
  console.warn(`Escritos ${filasColegios.length} colegios y ${filasProgramas.length} programas.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
