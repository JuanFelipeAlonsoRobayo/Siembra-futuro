import { Writable } from 'node:stream';
import { crearLogger } from '@/shared/infrastructure/logger';

/** Logger real (pino) que escribe en memoria para inspeccionar lo que se registraría. */
export function loggerCapturado() {
  const lineas: string[] = [];
  const destino = new Writable({
    write(chunk, _encoding, callback) {
      lineas.push(...String(chunk).trim().split('\n'));
      callback();
    },
  });
  const logger = crearLogger({ nivel: 'debug', destino });
  return {
    logger,
    lineas,
    registros: () => lineas.map((l) => JSON.parse(l) as Record<string, unknown>),
  };
}
