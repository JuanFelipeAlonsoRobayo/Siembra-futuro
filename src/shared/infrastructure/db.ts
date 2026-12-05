import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { obtenerConfiguracion } from '@/config/env';
import * as schema from '@/db/schema';

/** ADR-004: ninguna consulta puede tardar más de 1 s. */
export const STATEMENT_TIMEOUT_MS = 1000;

export type BaseDatos = NodePgDatabase<typeof schema>;

export function crearPool(databaseUrl: string): Pool {
  return new Pool({
    connectionString: databaseUrl,
    max: 10,
    statement_timeout: STATEMENT_TIMEOUT_MS,
    connectionTimeoutMillis: 2000,
    idleTimeoutMillis: 30_000,
  });
}

// En desarrollo Next.js recarga módulos: se reutiliza el pool entre recargas.
const globalDb = globalThis as unknown as { __siembraPool?: Pool; __siembraDb?: BaseDatos };

export function obtenerPool(): Pool {
  globalDb.__siembraPool ??= crearPool(obtenerConfiguracion().databaseUrl);
  return globalDb.__siembraPool;
}

export function obtenerDb(): BaseDatos {
  globalDb.__siembraDb ??= drizzle({ client: obtenerPool(), schema });
  return globalDb.__siembraDb;
}
