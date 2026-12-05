/**
 * API pública del módulo `oferta-educativa` (RF-03, RF-04, RF-05).
 * Otros módulos y src/app solo pueden importar desde este archivo (ARQ-01).
 */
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
