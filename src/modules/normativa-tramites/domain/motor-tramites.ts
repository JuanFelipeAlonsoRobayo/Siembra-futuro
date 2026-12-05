import type {
  EdadYSexo,
  EstadoTramite,
  ItemTramite,
  LineaDeTiempoTramites,
  ReglaTramite,
} from './tipos';

/**
 * Motor determinista de RF-02 (función pura, sin I/O ni reloj):
 *   edadEnUnidad > maxValor            → VENCIDO
 *   minValor <= edadEnUnidad <= maxValor → ACTUAL
 *   edadEnUnidad < minValor            → FUTURO
 */
export function clasificarTramite(regla: ReglaTramite, edad: EdadYSexo): EstadoTramite {
  const valor = regla.rangoEdad.unidad === 'DIAS' ? edad.edadDias : edad.edadAnios;
  if (valor > regla.rangoEdad.maxValor) return 'VENCIDO';
  if (valor >= regla.rangoEdad.minValor) return 'ACTUAL';
  return 'FUTURO';
}

/** Una regla aplica si es para ambos sexos o coincide con el sexo registrado (Ley 1861 de 2017). */
export function aplicaAlSexo(regla: ReglaTramite, edad: EdadYSexo): boolean {
  return regla.aplicaASexo === 'AMBOS' || regla.aplicaASexo === edad.sexoRegistrado;
}

export function generarLineaDeTiempo(
  edad: EdadYSexo,
  reglas: readonly ReglaTramite[],
  versionCatalogo: string,
): LineaDeTiempoTramites {
  const items: ItemTramite[] = [...reglas]
    .filter((regla) => aplicaAlSexo(regla, edad))
    .sort((a, b) => a.orden - b.orden)
    .map((regla) => ({
      codigo: regla.codigo,
      nombre: regla.nombre,
      entidad: regla.entidad,
      estado: clasificarTramite(regla, edad),
      rangoEdad: regla.rangoEdad,
      referenciaNormativa: regla.referenciaNormativa,
    }));

  const resumen: Record<EstadoTramite, number> = { VENCIDO: 0, ACTUAL: 0, FUTURO: 0 };
  for (const item of items) resumen[item.estado] += 1;

  return Object.freeze({
    versionCatalogo,
    items: Object.freeze(items),
    resumen: Object.freeze(resumen),
  });
}
