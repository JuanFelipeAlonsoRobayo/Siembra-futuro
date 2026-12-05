import type { ColegioSaber11, FuenteDatos, ProgramaSuperior } from '../domain/tipos';

export interface DatosConFuente<T> {
  readonly items: readonly T[];
  /** `null` si el municipio no tiene datos en el catálogo local. */
  readonly fuente: FuenteDatos | null;
}

/** Puerto de salida: catálogo educativo municipal (implementado con PostgreSQL). */
export interface CatalogoEducativo {
  /** Colegios del periodo ICFES más reciente disponible para el municipio. */
  colegiosDelMunicipio(codigoDane: string): Promise<DatosConFuente<ColegioSaber11>>;
  programasDelMunicipio(codigoDane: string): Promise<DatosConFuente<ProgramaSuperior>>;
}
