import type { EventBus } from '@/shared/kernel';
import {
  evaluarGratuidad,
  type CriteriosGratuidad,
  type EvaluacionGratuidad,
} from '../domain/gratuidad';

export interface DependenciasGratuidad {
  readonly eventos: EventBus;
  readonly ahora: () => string;
}

/**
 * Caso de uso RF-05. Emite `EvaluacionGratuidadEmitida` (DIS-03) solo con el estado: las respuestas
 * del padre (Sisbén, estrato, población priorizada) nunca salen del caso de uso.
 */
export async function evaluarElegibilidadGratuidad(
  criterios: CriteriosGratuidad,
  deps: DependenciasGratuidad,
  requestId?: string,
): Promise<EvaluacionGratuidad> {
  const evaluacion = evaluarGratuidad(criterios);
  await deps.eventos.publicar({
    nombre: 'EvaluacionGratuidadEmitida',
    version: 1,
    ocurridoEn: deps.ahora(),
    requestId,
    payload: {
      estado: evaluacion.estado,
      criteriosFaltantes: evaluacion.criteriosFaltantes.length,
    },
  });
  return evaluacion;
}
