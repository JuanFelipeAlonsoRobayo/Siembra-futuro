import type { ColegioSaber11 } from './tipos';

/**
 * RF-03 (sdd.md): periodo ICFES que el sistema considera vigente. Si el municipio solo tiene datos de
 * periodos anteriores (dataset histórico `datos.gov.co kgxf-xxbe`), la respuesta lo dice
 * explícitamente junto con la fuente y la fecha de corte.
 */
export const PERIODO_ICFES_VIGENTE = '20242';

/** "20224" → "2022-4". */
export function formatearPeriodoIcfes(periodo: string): string {
  return /^\d{5}$/.test(periodo) ? `${periodo.slice(0, 4)}-${periodo.slice(4)}` : periodo;
}

/**
 * Orden determinista de RF-03: puntaje global descendente; empates por nombre y luego por código
 * DANE de la sede, para que la misma entrada produzca siempre la misma lista (CAL-06).
 */
export function ordenarColegios(colegios: readonly ColegioSaber11[]): ColegioSaber11[] {
  return [...colegios].sort(
    (a, b) =>
      b.puntajeGlobal - a.puntajeGlobal ||
      a.nombre.localeCompare(b.nombre, 'es') ||
      a.codigoDaneSede.localeCompare(b.codigoDaneSede),
  );
}

/** El periodo más reciente presente en la lista (los periodos ICFES ordenan como texto). */
export function periodoMasReciente(colegios: readonly ColegioSaber11[]): string | null {
  return colegios.reduce<string | null>(
    (max, c) => (max === null || c.periodoIcfes > max ? c.periodoIcfes : max),
    null,
  );
}

export function usaDatosDeRespaldo(periodo: string): boolean {
  return periodo < PERIODO_ICFES_VIGENTE;
}
