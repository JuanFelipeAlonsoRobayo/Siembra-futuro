import { z } from 'zod';

/**
 * Configuración validada al arrancar (OPS-02). Ver `.env.example`.
 * Los mensajes de error listan variables, nunca sus valores (pueden ser secretos).
 */
const textoOpcional = z
  .string()
  .trim()
  .optional()
  .transform((valor) => (valor ? valor : undefined));

const esquema = z.object({
  DATABASE_URL: z
    .string()
    .trim()
    .regex(/^postgres(ql)?:\/\//, 'debe ser una URL postgres://'),
  EXPLICADOR_MODO: z.enum(['gemini', 'extractivo', 'fake']).default('extractivo'),
  GEMINI_API_KEY: textoOpcional,
  GEMINI_MODEL: textoOpcional,
  GEMINI_EMBEDDING_MODEL: textoOpcional,
  RAG_TIMEOUT_MS: z.coerce.number().int().positive().default(3000),
  BREAKER_TIMEOUT_MS: z.coerce.number().int().positive().default(2000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export type ModoExplicador = 'gemini' | 'extractivo' | 'fake';

export interface Configuracion {
  readonly databaseUrl: string;
  /** Modo pedido en `EXPLICADOR_MODO`. */
  readonly modoExplicadorSolicitado: ModoExplicador;
  /** Modo que realmente se usa (gemini sin clave o sin modelo ⇒ extractivo). */
  readonly modoExplicador: ModoExplicador;
  readonly gemini: {
    readonly apiKey?: string;
    readonly modelo?: string;
    readonly modeloEmbeddings?: string;
  };
  readonly ragTimeoutMs: number;
  readonly breakerTimeoutMs: number;
  readonly logLevel: string;
  readonly avisos: readonly string[];
}

export class ErrorConfiguracion extends Error {
  constructor(readonly variables: readonly string[]) {
    super(`Configuración inválida en: ${variables.join(', ')}. Revise .env (ver .env.example).`);
    this.name = 'ErrorConfiguracion';
  }
}

export function leerConfiguracion(env: Record<string, string | undefined>): Configuracion {
  const resultado = esquema.safeParse(env);
  if (!resultado.success) {
    const variables = [...new Set(resultado.error.issues.map((i) => String(i.path[0])))];
    throw new ErrorConfiguracion(variables);
  }
  const datos = resultado.data;
  const avisos: string[] = [];
  let modoExplicador: ModoExplicador = datos.EXPLICADOR_MODO;
  if (modoExplicador === 'gemini' && (!datos.GEMINI_API_KEY || !datos.GEMINI_MODEL)) {
    modoExplicador = 'extractivo';
    avisos.push(
      'EXPLICADOR_MODO=gemini sin GEMINI_API_KEY o GEMINI_MODEL: se usa el modo extractivo.',
    );
  }
  return {
    databaseUrl: datos.DATABASE_URL,
    modoExplicadorSolicitado: datos.EXPLICADOR_MODO,
    modoExplicador,
    gemini: {
      apiKey: datos.GEMINI_API_KEY,
      modelo: datos.GEMINI_MODEL,
      modeloEmbeddings: datos.GEMINI_EMBEDDING_MODEL,
    },
    ragTimeoutMs: datos.RAG_TIMEOUT_MS,
    breakerTimeoutMs: datos.BREAKER_TIMEOUT_MS,
    logLevel: datos.LOG_LEVEL,
    avisos,
  };
}

let cache: Configuracion | undefined;

/** Configuración del proceso (se lee una sola vez). */
export function obtenerConfiguracion(): Configuracion {
  cache ??= leerConfiguracion(process.env);
  return cache;
}
