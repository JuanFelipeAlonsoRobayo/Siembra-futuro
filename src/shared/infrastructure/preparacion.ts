import type { Pool } from 'pg';

export type EstadoChequeo = 'ok' | 'error' | 'ausente';

export interface Preparacion {
  readonly listo: boolean;
  readonly chequeos: {
    readonly baseDatos: EstadoChequeo;
    readonly pgvector: EstadoChequeo;
  };
}

/**
 * Chequeo de preparación para `/api/v1/ready` (ADR-006, ADR-008).
 * No lanza: cualquier fallo se reporta como `error`.
 */
export async function verificarPreparacion(pool: Pool): Promise<Preparacion> {
  try {
    await pool.query('SELECT 1');
  } catch {
    return { listo: false, chequeos: { baseDatos: 'error', pgvector: 'error' } };
  }
  let pgvector: EstadoChequeo;
  try {
    const { rowCount } = await pool.query("SELECT 1 FROM pg_extension WHERE extname = 'vector'");
    pgvector = rowCount === 1 ? 'ok' : 'ausente';
  } catch {
    pgvector = 'error';
  }
  return { listo: pgvector === 'ok', chequeos: { baseDatos: 'ok', pgvector } };
}
