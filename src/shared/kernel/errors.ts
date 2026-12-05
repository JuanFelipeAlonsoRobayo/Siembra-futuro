/**
 * Tipos de error de dominio. No dependen de HTTP: el adaptador HTTP decide el código de estado
 * (ver src/shared/infrastructure/http/problem.ts).
 */
export type TipoErrorDominio = 'VALIDACION' | 'NO_ENCONTRADO' | 'PII_PROHIBIDA';

export class ErrorDominio extends Error {
  constructor(
    /** Código estable para clientes, p. ej. `FECHA_NACIMIENTO_FUTURA`, `MUNICIPIO_INEXISTENTE`. */
    readonly codigo: string,
    message: string,
    readonly tipo: TipoErrorDominio = 'VALIDACION',
    readonly detalles?: Readonly<Record<string, unknown>>,
  ) {
    super(message);
    this.name = 'ErrorDominio';
  }
}

/** Falla de una dependencia externa (BD, Gemini, portal). Se traduce a 503. */
export class ErrorInfraestructura extends Error {
  constructor(
    readonly dependencia: string,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'ErrorInfraestructura';
  }
}
