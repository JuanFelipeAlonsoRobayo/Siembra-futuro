import { EventBusEnMemoria, type EventBus } from '@/shared/kernel';
import { obtenerLogger } from './logger';

/** Nombres de evento de DIS-03 que se registran en el log. */
const EVENTOS_OBSERVADOS = [
  'LineaDeTiempoCalculada',
  'EvaluacionGratuidadEmitida',
  'ExplicacionGenerada',
  'ExplicacionDegradada',
  'DatasetIngestado',
  'FuenteExternaDegradada',
] as const;

const globalBus = globalThis as unknown as { __siembraBus?: EventBus };

/** EventBus del proceso con el suscriptor de observabilidad (ADR-003, ADR-008). */
export function obtenerEventBus(): EventBus {
  if (!globalBus.__siembraBus) {
    const logger = obtenerLogger().child({ componente: 'eventos' });
    const bus = new EventBusEnMemoria((error, evento) =>
      logger.error({ err: error, evento: evento.nombre }, 'fallo en suscriptor de evento'),
    );
    for (const nombre of EVENTOS_OBSERVADOS) {
      bus.suscribir(nombre, (evento) =>
        logger.info(
          {
            evento: evento.nombre,
            version: evento.version,
            requestId: evento.requestId,
            payload: evento.payload,
          },
          'evento de dominio',
        ),
      );
    }
    globalBus.__siembraBus = bus;
  }
  return globalBus.__siembraBus;
}
