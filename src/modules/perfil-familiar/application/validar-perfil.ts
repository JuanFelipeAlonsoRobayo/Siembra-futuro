import { type Clock, ErrorDominio } from '@/shared/kernel';
import { normalizarCodigoDane } from '../domain/codigo-dane';
import type { ErrorCampoPerfil } from '../domain/errores-perfil';
import { construirPerfil, type PerfilEvaluacionHijo } from '../domain/perfil-evaluacion-hijo';
import type { CatalogoMunicipios, Municipio } from './puertos';

export interface SolicitudPerfil {
  readonly fechaNacimiento: string;
  readonly sexoRegistrado: string;
  readonly codigoDane: string;
  /** Si se omite, se usa la fecha actual en Colombia. */
  readonly fechaReferencia?: string;
}

export interface PerfilValidado extends PerfilEvaluacionHijo {
  readonly municipio: Municipio;
}

export interface DependenciasValidarPerfil {
  readonly catalogo: CatalogoMunicipios;
  readonly reloj: Clock;
}

/**
 * Caso de uso RF-01: valida el perfil mínimo (sin PII) y verifica el municipio en DIVIPOLA.
 * Lanza ErrorDominio `PERFIL_INVALIDO` con todos los errores de campo en `detalles.errores`.
 */
export async function validarPerfil(
  solicitud: SolicitudPerfil,
  deps: DependenciasValidarPerfil,
): Promise<PerfilValidado> {
  const fechaReferencia = solicitud.fechaReferencia ?? deps.reloj.hoy();
  const resultado = construirPerfil({ ...solicitud, fechaReferencia });

  const errores: ErrorCampoPerfil[] = resultado.ok ? [] : [...resultado.error];
  const dane = normalizarCodigoDane(solicitud.codigoDane);
  const codigoNormalizado = dane.ok ? dane.value : null;

  // Se consulta el catálogo aunque haya otros errores: el padre recibe todos los problemas juntos.
  const municipio = codigoNormalizado
    ? await deps.catalogo.buscarPorCodigo(codigoNormalizado)
    : null;
  if (codigoNormalizado && !municipio) {
    errores.push({
      campo: 'codigoDane',
      codigo: 'MUNICIPIO_INEXISTENTE',
      mensaje: `El código DANE ${codigoNormalizado} no corresponde a un municipio del catálogo DIVIPOLA.`,
    });
  }

  if (!resultado.ok || !municipio || errores.length > 0) {
    throw new ErrorDominio(
      'PERFIL_INVALIDO',
      'El perfil del hijo tiene datos inválidos.',
      'VALIDACION',
      {
        errores,
      },
    );
  }
  return Object.freeze({ ...resultado.value, municipio });
}
