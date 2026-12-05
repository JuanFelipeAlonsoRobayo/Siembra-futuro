/** Lenguaje ubicuo de OfertaEducativaYBecas (docs/specs/ddd.md §4). */
export type Sector = 'OFICIAL' | 'PRIVADO';
export type NivelFormacion = 'TECNICO' | 'TECNOLOGICO' | 'UNIVERSITARIO';
export type Modalidad = 'PRESENCIAL' | 'VIRTUAL' | 'DISTANCIA';

/** Entidad ColegioSaber11 (puntaje global agregado por sede y periodo ICFES). */
export interface ColegioSaber11 {
  readonly codigoDaneSede: string;
  readonly nombre: string;
  readonly sector: Sector;
  readonly puntajeGlobal: number;
  readonly periodoIcfes: string;
  readonly numeroEvaluados: number | null;
}

/** Entidad ProgramaSuperior (SNIES/MEN). */
export interface ProgramaSuperior {
  readonly codigoSnies: string;
  readonly institucion: string;
  readonly nombrePrograma: string;
  readonly nivelFormacion: NivelFormacion;
  readonly modalidad: Modalidad;
  readonly sector: Sector;
}

/** Procedencia de un conjunto de datos público (ADR-007): se muestra siempre al padre. */
export interface FuenteDatos {
  readonly nombre: string;
  readonly datasetId: string;
  readonly fechaCorte: string;
}

export interface Paginacion {
  readonly pagina: number;
  readonly tamanoPagina: number;
}

export interface Pagina<T> {
  readonly items: readonly T[];
  readonly pagina: number;
  readonly tamanoPagina: number;
  readonly total: number;
}

/** Paginación determinista sobre una lista ya ordenada (páginas desde 1). */
export function paginar<T>(lista: readonly T[], { pagina, tamanoPagina }: Paginacion): Pagina<T> {
  const inicio = (pagina - 1) * tamanoPagina;
  return {
    items: lista.slice(inicio, inicio + tamanoPagina),
    pagina,
    tamanoPagina,
    total: lista.length,
  };
}
