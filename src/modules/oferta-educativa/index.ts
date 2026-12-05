/**
 * API pública del módulo `oferta-educativa` (RF-03, RF-04, RF-05).
 * Otros módulos y src/app solo pueden importar desde este archivo (ARQ-01).
 */
import { obtenerDb } from '@/shared/infrastructure/db';
import { obtenerEventBus } from '@/shared/infrastructure/eventos';
import { consultarColegios } from './application/consultar-colegios';
import { consultarProgramas } from './application/consultar-programas';
import { evaluarElegibilidadGratuidad } from './application/evaluar-elegibilidad-gratuidad';
import type { CatalogoEducativo } from './application/puertos';
import type { CriteriosGratuidad } from './domain/gratuidad';
import type { FiltrosProgramas } from './domain/programas';
import type { Paginacion } from './domain/tipos';
import { CatalogoEducativoDrizzle } from './infrastructure/catalogo-educativo-drizzle';

export type {
  BloqueEducativo,
  BloquesEducativos,
  EstadoBloque,
} from './domain/activacion-por-edad';
export {
  bloquesPorEdad,
  EDAD_MIN_COLEGIOS,
  EDAD_MAX_COLEGIOS,
  EDAD_MIN_EDUCACION_SUPERIOR,
} from './domain/activacion-por-edad';
export type * from './domain/tipos';
export type { CatalogoEducativo, DatosConFuente } from './application/puertos';
export type { ResultadoColegios } from './application/consultar-colegios';
export type { ResultadoProgramas } from './application/consultar-programas';
export type { FiltrosProgramas, OfertaLocal } from './domain/programas';
export type {
  CriteriosGratuidad,
  EstadoGratuidad,
  EvaluacionGratuidad,
  Estrato,
  GrupoSisben,
} from './domain/gratuidad';
export { PERIODO_ICFES_VIGENTE, ordenarColegios } from './domain/colegios';
export { evaluarOfertaLocal, filtrarProgramas } from './domain/programas';
export { ARTICULO_GRATUIDAD, REFERENCIA_GRATUIDAD, evaluarGratuidad } from './domain/gratuidad';
export { consultarColegios, consultarProgramas, evaluarElegibilidadGratuidad };

/** Servicios del módulo conectados a PostgreSQL (raíz de composición). */
export function serviciosOfertaEducativa(
  catalogo: CatalogoEducativo = new CatalogoEducativoDrizzle(obtenerDb()),
) {
  const eventos = obtenerEventBus();
  return {
    consultarColegios: (codigoDane: string, paginacion: Paginacion) =>
      consultarColegios(codigoDane, paginacion, catalogo),
    consultarProgramas: (codigoDane: string, filtros: FiltrosProgramas, paginacion: Paginacion) =>
      consultarProgramas(codigoDane, filtros, paginacion, catalogo),
    evaluarGratuidad: (criterios: CriteriosGratuidad, requestId?: string) =>
      evaluarElegibilidadGratuidad(
        criterios,
        { eventos, ahora: () => new Date().toISOString() },
        requestId,
      ),
  };
}
