import pino, { type DestinationStream } from 'pino';
import type { Logger } from '@/shared/kernel';

/**
 * Campos que nunca deben quedar en un log (ADR-008, NFR-05, Ley 1581 de 2012).
 * Se redactan en la raíz y hasta tres niveles por debajo (p. ej. `contexto.perfil.alias`).
 */
const CAMPOS_PROHIBIDOS = ['fechaNacimiento', 'sexoRegistrado', 'alias', 'body'];
const CAMPOS_CABECERA = ['cookie', 'authorization'];
const PROFUNDIDAD_MAXIMA = 3;

/** Prefijos de ruta: '' (raíz), '*.', '*.*.', '*.*.*.'. */
const PREFIJOS = Array.from({ length: PROFUNDIDAD_MAXIMA + 1 }, (_, n) => '*.'.repeat(n));

export const RUTAS_REDACTADAS = [
  ...PREFIJOS.flatMap((prefijo) => CAMPOS_PROHIBIDOS.map((campo) => `${prefijo}${campo}`)),
  ...PREFIJOS.slice(0, PROFUNDIDAD_MAXIMA).flatMap((prefijo) =>
    CAMPOS_CABECERA.map((campo) => `${prefijo}headers.${campo}`),
  ),
];

export const TEXTO_REDACTADO = '[REDACTADO]';

export function crearLogger(
  opciones: { nivel?: string; destino?: DestinationStream } = {},
): Logger {
  const nivel = opciones.nivel ?? process.env.LOG_LEVEL ?? 'info';
  const base = pino(
    {
      level: nivel,
      base: { servicio: 'siembra-futuro' },
      timestamp: pino.stdTimeFunctions.isoTime,
      redact: { paths: RUTAS_REDACTADAS, censor: TEXTO_REDACTADO },
      formatters: { level: (label) => ({ nivel: label }) },
    },
    opciones.destino,
  );
  return adaptar(base);
}

function adaptar(base: pino.Logger): Logger {
  return {
    debug: (obj, msg) => base.debug(obj, msg),
    info: (obj, msg) => base.info(obj, msg),
    warn: (obj, msg) => base.warn(obj, msg),
    error: (obj, msg) => base.error(obj, msg),
    child: (bindings) => adaptar(base.child(bindings)),
  };
}

let loggerProceso: Logger | undefined;

export function obtenerLogger(): Logger {
  loggerProceso ??= crearLogger();
  return loggerProceso;
}
