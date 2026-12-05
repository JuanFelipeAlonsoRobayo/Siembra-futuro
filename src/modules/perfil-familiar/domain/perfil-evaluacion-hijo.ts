import { err, ok, type Result } from '@/shared/kernel';
import { normalizarCodigoDane } from './codigo-dane';
import type { ErrorCampoPerfil } from './errores-perfil';
import { crearFechaNacimiento } from './fecha-nacimiento';
import { edadEnAnios, edadEnDias, esFechaIsoValida } from './fechas';
import { crearSexoRegistrado, type SexoRegistrado } from './sexo-registrado';

/**
 * Published Language de PerfilFamiliar (ddd.md §2): snapshot inmutable y sin PII
 * que consumen NormativaYTramites y OfertaEducativaYBecas.
 */
export interface PerfilEvaluacionHijo {
  readonly fechaNacimiento: string;
  readonly sexoRegistrado: SexoRegistrado;
  readonly codigoDane: string;
  readonly fechaReferencia: string;
  readonly edadAnios: number;
  readonly edadDias: number;
}

export interface EntradaPerfil {
  readonly fechaNacimiento: string;
  readonly sexoRegistrado: string;
  readonly codigoDane: string;
  readonly fechaReferencia: string;
}

/** Valida todos los campos y devuelve todos los errores juntos (escenario @RF-01 #2). */
export function construirPerfil(
  entrada: EntradaPerfil,
): Result<PerfilEvaluacionHijo, readonly ErrorCampoPerfil[]> {
  if (!esFechaIsoValida(entrada.fechaReferencia)) {
    return err([
      {
        campo: 'fechaReferencia',
        codigo: 'FECHA_REFERENCIA_INVALIDA',
        mensaje: 'La fecha de referencia debe ser una fecha real en formato AAAA-MM-DD.',
      },
    ]);
  }
  const fecha = crearFechaNacimiento(entrada.fechaNacimiento, entrada.fechaReferencia);
  const sexo = crearSexoRegistrado(entrada.sexoRegistrado);
  const dane = normalizarCodigoDane(entrada.codigoDane);

  const errores = [fecha, sexo, dane].flatMap((r) => (r.ok ? [] : [r.error]));
  if (!fecha.ok || !sexo.ok || !dane.ok) return err(errores);

  return ok(
    Object.freeze({
      fechaNacimiento: fecha.value,
      sexoRegistrado: sexo.value,
      codigoDane: dane.value,
      fechaReferencia: entrada.fechaReferencia,
      edadAnios: edadEnAnios(fecha.value, entrada.fechaReferencia),
      edadDias: edadEnDias(fecha.value, entrada.fechaReferencia),
    }),
  );
}
