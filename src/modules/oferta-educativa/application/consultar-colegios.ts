import {
  formatearPeriodoIcfes,
  ordenarColegios,
  periodoMasReciente,
  usaDatosDeRespaldo,
} from '../domain/colegios';
import {
  paginar,
  type ColegioSaber11,
  type FuenteDatos,
  type Pagina,
  type Paginacion,
} from '../domain/tipos';
import type { CatalogoEducativo } from './puertos';

export interface ResultadoColegios extends Pagina<ColegioSaber11> {
  readonly fuente: (FuenteDatos & { readonly periodoIcfes: string }) | null;
  readonly usaRespaldo: boolean;
  readonly aviso?: string;
}

/** Caso de uso RF-03: colegios del municipio ordenados por puntaje Saber 11, con su procedencia. */
export async function consultarColegios(
  codigoDane: string,
  paginacion: Paginacion,
  catalogo: CatalogoEducativo,
): Promise<ResultadoColegios> {
  const { items, fuente } = await catalogo.colegiosDelMunicipio(codigoDane);
  const periodo = periodoMasReciente(items);
  if (!fuente || !periodo) {
    return {
      ...paginar([], paginacion),
      fuente: null,
      usaRespaldo: false,
      aviso: 'El prototipo no tiene datos de colegios para este municipio.',
    };
  }
  const usaRespaldo = usaDatosDeRespaldo(periodo);
  return {
    ...paginar(ordenarColegios(items), paginacion),
    fuente: { ...fuente, periodoIcfes: periodo },
    usaRespaldo,
    ...(usaRespaldo
      ? {
          aviso: `No hay resultados del periodo vigente para este municipio: se muestran los del periodo ${formatearPeriodoIcfes(periodo)} del dataset histórico ${fuente.nombre} (${fuente.datasetId}), con fecha de corte ${fuente.fechaCorte}.`,
        }
      : {}),
  };
}
