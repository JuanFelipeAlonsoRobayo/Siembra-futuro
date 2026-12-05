import { esFechaIsoValida } from '@/shared/kernel';

/** Operaciones puras de calendario sobre fechas ISO `YYYY-MM-DD` (sin zona horaria). */

const MS_POR_DIA = 86_400_000;

function partes(fecha: string): [number, number, number] {
  const [anio, mes, dia] = fecha.split('-').map(Number) as [number, number, number];
  return [anio, mes, dia];
}

function aUtc(fecha: string): number {
  const [anio, mes, dia] = partes(fecha);
  return Date.UTC(anio, mes - 1, dia);
}

/**
 * Edad en años cumplidos. Quien nace un 29 de febrero cumple años el 1 de marzo
 * en los años no bisiestos (comparación mes/día).
 */
export function edadEnAnios(fechaNacimiento: string, fechaReferencia: string): number {
  const [an, mn, dn] = partes(fechaNacimiento);
  const [ar, mr, dr] = partes(fechaReferencia);
  const yaCumplio = mr > mn || (mr === mn && dr >= dn);
  return ar - an - (yaCumplio ? 0 : 1);
}

/** Días transcurridos desde el nacimiento (el día del nacimiento es el día 0). */
export function edadEnDias(fechaNacimiento: string, fechaReferencia: string): number {
  return Math.round((aUtc(fechaReferencia) - aUtc(fechaNacimiento)) / MS_POR_DIA);
}

/** Resta años conservando mes y día; el 29 de febrero pasa a 28 si el año destino no es bisiesto. */
export function restarAnios(fecha: string, anios: number): string {
  const [anio, mes, dia] = partes(fecha);
  const destino = `${String(anio - anios).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  return esFechaIsoValida(destino) ? destino : `${destino.slice(0, 8)}28`;
}

export { esFechaIsoValida };
