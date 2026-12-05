/**
 * API pública del módulo `normativa-tramites` (RF-02).
 * Otros módulos y src/app solo pueden importar desde este archivo (ARQ-01).
 */
import { obtenerEventBus } from '@/shared/infrastructure/eventos';
import { calcularLineaDeTiempo } from './application/calcular-linea-de-tiempo';
import type { EdadYSexo } from './domain/tipos';

export type {
  EstadoTramite,
  ItemTramite,
  LineaDeTiempoTramites,
  RangoEdad,
  ReferenciaNormativa,
  ReglaTramite,
  EdadYSexo,
} from './domain/tipos';
export { CATALOGO_TRAMITES, VERSION_CATALOGO_TRAMITES } from './domain/catalogo-tramites';
export { generarLineaDeTiempo, clasificarTramite } from './domain/motor-tramites';
export { calcularLineaDeTiempo };

export function serviciosNormativaTramites() {
  const eventos = obtenerEventBus();
  return {
    calcularLineaDeTiempo: (edad: EdadYSexo, requestId?: string) =>
      calcularLineaDeTiempo(edad, { eventos, ahora: () => new Date().toISOString() }, requestId),
  };
}
