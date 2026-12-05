/**
 * Carga los datos semilla versionados en PostgreSQL (ADR-007). Idempotente: se puede ejecutar
 * varias veces. Lo ejecuta el servicio `migrate` de docker-compose (`npm run db:setup`).
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parse } from 'csv-parse/sync';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { CATALOGO_TRAMITES, VERSION_CATALOGO_TRAMITES } from '@/modules/normativa-tramites';
import * as schema from '@/db/schema';

const FUENTE_DIVIPOLA = {
  fuente: 'DANE DIVIPOLA (datos.gov.co)',
  datasetId: 'gdxc-w37w',
  fechaCorte: '2026-12-05',
};

function leerCsv(ruta: string) {
  const contenido = readFileSync(ruta, 'utf8');
  const filas = parse(contenido, { columns: true, skip_empty_lines: true }) as Record<
    string,
    string
  >[];
  return { filas, hash: createHash('sha256').update(contenido).digest('hex') };
}

export async function cargarSemilla(url: string): Promise<void> {
  const pool = new Pool({ connectionString: url });
  const db = drizzle({ client: pool, schema });
  try {
    const { filas, hash } = leerCsv('data/seed/municipios.csv');
    await db.transaction(async (tx) => {
      for (let i = 0; i < filas.length; i += 500) {
        const lote = filas.slice(i, i + 500).map((f) => ({
          codigoDane: f.codigo_dane!,
          nombre: f.nombre!,
          codigoDepartamento: f.codigo_departamento!,
          departamento: f.departamento!,
        }));
        await tx
          .insert(schema.municipio)
          .values(lote)
          .onConflictDoUpdate({
            target: schema.municipio.codigoDane,
            set: {
              nombre: sql`excluded.nombre`,
              codigoDepartamento: sql`excluded.codigo_departamento`,
              departamento: sql`excluded.departamento`,
            },
          });
      }
      await tx.insert(schema.datasetSnapshot).values({
        ...FUENTE_DIVIPOLA,
        hashSha256: hash,
        filas: filas.length,
        estado: 'COMPLETO',
      });

      await tx.delete(schema.reglaTramite);
      await tx.insert(schema.reglaTramite).values(
        CATALOGO_TRAMITES.map((r) => ({
          codigo: r.codigo,
          orden: r.orden,
          nombre: r.nombre,
          entidad: r.entidad,
          rangoMin: r.rangoEdad.minValor,
          rangoMax: r.rangoEdad.maxValor,
          unidad: r.rangoEdad.unidad,
          aplicaASexo: r.aplicaASexo,
          norma: r.referenciaNormativa.norma,
          urlOficial: r.referenciaNormativa.urlOficial,
          versionCatalogo: VERSION_CATALOGO_TRAMITES,
          fechaVerificacion: r.referenciaNormativa.fechaVerificacion,
        })),
      );
    });
    console.warn(
      `Semilla cargada: ${filas.length} municipios, ${CATALOGO_TRAMITES.length} reglas de trámite (${VERSION_CATALOGO_TRAMITES}).`,
    );
  } finally {
    await pool.end();
  }
}

// Ejecución directa (`npm run db:seed`); al importarlo desde las pruebas no se ejecuta.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = process.env.DATABASE_URL ?? 'postgres://siembra:siembra@localhost:54329/siembra';
  cargarSemilla(url).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
