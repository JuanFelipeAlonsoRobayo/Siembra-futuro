import {
  evaluarOfertaLocal,
  filtrarProgramas,
  ordenarProgramas,
  type FiltrosProgramas,
  type OfertaLocal,
} from '../domain/programas';
import {
  paginar,
  type FuenteDatos,
  type Pagina,
  type Paginacion,
  type ProgramaSuperior,
} from '../domain/tipos';
import type { CatalogoEducativo } from './puertos';

export interface ResultadoProgramas extends Pagina<ProgramaSuperior> {
  readonly fuente: FuenteDatos | null;
  readonly filtros: FiltrosProgramas;
  readonly ofertaLocal: OfertaLocal;
  readonly aviso?: string;
}

/** Caso de uso RF-04: programas del municipio con filtros y oferta destacada. */
export async function consultarProgramas(
  codigoDane: string,
  filtros: FiltrosProgramas,
  paginacion: Paginacion,
  catalogo: CatalogoEducativo,
): Promise<ResultadoProgramas> {
  const { items, fuente } = await catalogo.programasDelMunicipio(codigoDane);
  const filtrados = ordenarProgramas(filtrarProgramas(items, filtros));
  return {
    ...paginar(filtrados, paginacion),
    fuente,
    filtros,
    ofertaLocal: evaluarOfertaLocal(items),
    ...(items.length === 0
      ? {
          aviso:
            'El prototipo no tiene datos de programas de educación superior para este municipio.',
        }
      : {}),
  };
}
