import type { RespuestaLineaDeTiempo } from '@/contratos/api-v1';

/**
 * Traducción del estado del motor determinista a presentación (skill frontend-design-system §2.2).
 * Sin fechas, sin edades y sin rangos: la UI nunca decide un estado (RF-02, guardia de RF-06).
 * La UI no muestra "próximo (< 1 año)": el motor no lo calcula y la UI no puede inventarlo.
 */
export type ItemTramite = RespuestaLineaDeTiempo['tramites']['items'][number];
export type EstadoVisual = 'HECHO' | 'VENCIDO' | 'AHORA' | 'FUTURO';

export function estadoVisual(item: ItemTramite, hecho: boolean): EstadoVisual {
  if (hecho && item.estado !== 'FUTURO') return 'HECHO';
  if (item.estado === 'VENCIDO') return 'VENCIDO';
  if (item.estado === 'ACTUAL') return 'AHORA';
  return 'FUTURO';
}

export const ETIQUETAS: Record<EstadoVisual, string> = {
  HECHO: 'Hecho',
  VENCIDO: 'Plazo vencido',
  AHORA: 'Hágalo ahora',
  FUTURO: 'Más adelante',
};

/** Orden de lectura (§2.3): antes del marcador lo hecho y lo vencido; después lo pendiente. */
const ORDEN: Record<EstadoVisual, number> = { HECHO: 0, VENCIDO: 1, AHORA: 2, FUTURO: 3 };

export function vaAntesDelMarcador(estado: EstadoVisual): boolean {
  return estado === 'HECHO' || estado === 'VENCIDO';
}

/** Ordena para lectura conservando el orden de la API dentro de cada grupo (sort estable). */
export function ordenar<T extends { visual: EstadoVisual }>(pasos: readonly T[]): T[] {
  return [...pasos].sort((a, b) => ORDEN[a.visual] - ORDEN[b.visual]);
}
