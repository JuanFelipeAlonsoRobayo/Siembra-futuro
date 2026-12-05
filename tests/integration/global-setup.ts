import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

export const URL_PRUEBAS =
  process.env.DATABASE_URL ?? 'postgres://siembra:siembra@localhost:54329/siembra';

/** Aplica las migraciones antes de las pruebas de integración (requiere `docker compose up db`). */
export default async function setup() {
  const pool = new Pool({ connectionString: URL_PRUEBAS, connectionTimeoutMillis: 5000 });
  try {
    await migrate(drizzle({ client: pool }), { migrationsFolder: 'drizzle' });
  } catch (error) {
    throw new Error(
      `No se pudo preparar la BD de pruebas en ${URL_PRUEBAS.replace(/\/\/.*@/, '//***@')}. ` +
        '¿Está corriendo `docker compose up -d db`?',
      { cause: error },
    );
  } finally {
    await pool.end();
  }
}
