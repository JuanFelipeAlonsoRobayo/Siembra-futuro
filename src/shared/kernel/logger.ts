/**
 * Puerto de logging. La implementación (pino) vive en shared/infrastructure/logger.ts.
 * Regla (ADR-008): nunca se registran datos del perfil del hijo.
 */
export interface Logger {
  debug(obj: Record<string, unknown>, msg?: string): void;
  info(obj: Record<string, unknown>, msg?: string): void;
  warn(obj: Record<string, unknown>, msg?: string): void;
  error(obj: Record<string, unknown>, msg?: string): void;
  child(bindings: Record<string, unknown>): Logger;
}

/** Logger que descarta todo; útil en pruebas unitarias. */
export const loggerNulo: Logger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
  child: () => loggerNulo,
};
