import { err, ok, type Result } from '@/shared/kernel';
import type { ErrorCampoPerfil } from './errores-perfil';
import { esFechaIsoValida, restarAnios } from './fechas';

/** Invariante del agregado Hijo (ddd.md §4): no futura y no mayor a 30 años atrás. */
export const EDAD_MAXIMA_ANIOS = 30;

export function crearFechaNacimiento(
  valor: string,
  fechaReferencia: string,
): Result<string, ErrorCampoPerfil> {
  if (!esFechaIsoValida(valor)) {
    return err({
      campo: 'fechaNacimiento',
      codigo: 'FECHA_NACIMIENTO_INVALIDA',
      mensaje: 'La fecha de nacimiento debe ser una fecha real en formato AAAA-MM-DD.',
    });
  }
  if (valor > fechaReferencia) {
    return err({
      campo: 'fechaNacimiento',
      codigo: 'FECHA_NACIMIENTO_FUTURA',
      mensaje: 'La fecha de nacimiento no puede ser posterior a la fecha de referencia.',
    });
  }
  if (valor < restarAnios(fechaReferencia, EDAD_MAXIMA_ANIOS)) {
    return err({
      campo: 'fechaNacimiento',
      codigo: 'FECHA_NACIMIENTO_FUERA_DE_RANGO',
      mensaje: `La fecha de nacimiento no puede ser de hace más de ${EDAD_MAXIMA_ANIOS} años.`,
    });
  }
  return ok(valor);
}
