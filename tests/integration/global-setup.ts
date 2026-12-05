import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { indexarNormativa } from '../../scripts/rag/indexar';
import { cargarSemilla } from '../../scripts/seed/cargar-semilla';

export const URL_PRUEBAS =
  process.env.DATABASE_URL ?? 'postgres://siembra:siembra@localhost:54329/siembra';

/** Aplica las migraciones y carga la semilla antes de las pruebas de integración (requiere `docker compose up db`). */
export default async function setup() {
  const pool = new Pool({ connectionString: URL_PRUEBAS, connectionTimeoutMillis: 5000 });
  try {
    await migrate(drizzle({ client: pool }), { migrationsFolder: 'drizzle' });
    await cargarSemilla(URL_PRUEBAS);
    await indexarNormativa(URL_PRUEBAS);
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
