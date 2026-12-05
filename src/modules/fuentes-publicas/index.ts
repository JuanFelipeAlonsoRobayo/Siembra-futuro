/**
 * API pública del módulo `fuentes-publicas` (ACL de datos abiertos, ADR-007).
 * Otros módulos, src/app y los scripts de ingesta solo pueden importar desde este archivo (ARQ-01).
 */
export type { Modalidad, NivelFormacion, Sector } from './domain/normalizadores';
export {
  normalizarCodigoMunicipio,
  normalizarMetodologiaSnies,
  normalizarNaturalezaIcfes,
  normalizarNivelSnies,
  normalizarPuntaje,
  normalizarSectorSnies,
  normalizarTexto,
} from './domain/normalizadores';
