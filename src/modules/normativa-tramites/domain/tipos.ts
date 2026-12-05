/** Lenguaje ubicuo de NormativaYTramites (docs/specs/ddd.md §3–4). */

export type EstadoTramite = 'VENCIDO' | 'ACTUAL' | 'FUTURO';
export type UnidadEdad = 'DIAS' | 'ANIOS';
export type AplicaASexo = 'AMBOS' | 'MASCULINO' | 'FEMENINO';
export type SexoRegistrado = 'MASCULINO' | 'FEMENINO';

/** VO RangoEdad: invariante minValor <= maxValor. */
export interface RangoEdad {
  readonly minValor: number;
  readonly maxValor: number;
  readonly unidad: UnidadEdad;
}

/**
 * VO ReferenciaNormativa. `metodoVerificacion` documenta cómo se comprobó la URL:
 * - HTTP_200: la página respondió 200 y su título corresponde a la norma (verificación automática).
 * - INDICE_BUSCADOR: el sitio bloquea clientes automáticos (403); la URL proviene del índice de un
 *   buscador sobre el dominio oficial y debe revisarse manualmente.
 */
export interface ReferenciaNormativa {
  readonly entidad: string;
  readonly norma: string;
  readonly urlOficial: string;
  readonly fechaVerificacion: string;
  readonly metodoVerificacion: 'HTTP_200' | 'INDICE_BUSCADOR';
}

/** Entidad ReglaTramite. */
export interface ReglaTramite {
  readonly codigo: string;
  readonly orden: number;
  readonly nombre: string;
  readonly entidad: string;
  readonly rangoEdad: RangoEdad;
  readonly aplicaASexo: AplicaASexo;
  readonly referenciaNormativa: ReferenciaNormativa;
}

/** Entrada del motor (Published Language recibido de PerfilFamiliar). */
export interface EdadYSexo {
  readonly edadAnios: number;
  readonly edadDias: number;
  readonly sexoRegistrado: SexoRegistrado;
}

export interface ItemTramite {
  readonly codigo: string;
  readonly nombre: string;
  readonly entidad: string;
  readonly estado: EstadoTramite;
  readonly rangoEdad: RangoEdad;
  readonly referenciaNormativa: ReferenciaNormativa;
}

/** Agregado LineaDeTiempoTramites. */
export interface LineaDeTiempoTramites {
  readonly versionCatalogo: string;
  readonly items: readonly ItemTramite[];
  readonly resumen: Readonly<Record<EstadoTramite, number>>;
}
