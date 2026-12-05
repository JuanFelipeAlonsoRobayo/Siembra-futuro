/**
 * API pública del módulo `perfil-familiar` (RF-01).
 * Otros módulos y src/app solo pueden importar desde este archivo (ARQ-01).
 */
import { RelojSistema } from '@/shared/kernel';
import { obtenerDb } from '@/shared/infrastructure/db';
import { buscarMunicipios } from './application/buscar-municipios';
import { obtenerMunicipio } from './application/obtener-municipio';
import type { CatalogoMunicipios, Municipio } from './application/puertos';
import {
  validarPerfil,
  type PerfilValidado,
  type SolicitudPerfil,
} from './application/validar-perfil';
import { CatalogoMunicipiosDrizzle } from './infrastructure/catalogo-municipios-drizzle';

export type { Municipio, CatalogoMunicipios, PerfilValidado, SolicitudPerfil };
export type { PerfilEvaluacionHijo } from './domain/perfil-evaluacion-hijo';
export type { SexoRegistrado } from './domain/sexo-registrado';
export type { ErrorCampoPerfil } from './domain/errores-perfil';
export { SEXOS_REGISTRADOS } from './domain/sexo-registrado';
export { validarAlias } from './domain/alias';
export { validarPerfil, buscarMunicipios, obtenerMunicipio };

/** Servicios del módulo conectados a PostgreSQL (raíz de composición). */
export function serviciosPerfilFamiliar() {
  const catalogo = new CatalogoMunicipiosDrizzle(obtenerDb());
  const reloj = new RelojSistema();
  return {
    validarPerfil: (solicitud: SolicitudPerfil) => validarPerfil(solicitud, { catalogo, reloj }),
    buscarMunicipios: (texto: string) => buscarMunicipios(texto, catalogo),
    obtenerMunicipio: (codigoDane: string) => obtenerMunicipio(codigoDane, catalogo),
  };
}
