/** Municipio del catálogo DIVIPOLA (ddd.md: VO Municipio). */
export interface Municipio {
  readonly codigoDane: string;
  readonly nombre: string;
  readonly departamento: string;
}

/** Puerto de salida: catálogo oficial de municipios (implementado en infrastructure/). */
export interface CatalogoMunicipios {
  buscarPorCodigo(codigoDane: string): Promise<Municipio | null>;
  buscarPorNombre(texto: string, limite: number): Promise<readonly Municipio[]>;
}
