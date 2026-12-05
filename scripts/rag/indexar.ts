/**
 * Construye el índice normativo (IMP-06, ADR-005) desde los textos versionados en data/normativa/:
 * `documento_normativo` + `fragmento_normativo` (el `tsvector` lo calcula PostgreSQL). Idempotente.
 * Lo ejecuta `npm run db:setup` (servicio `migrate`); no necesita red ni API key.
 * Los embeddings (columna `embedding`) quedan vacíos en el MVP: la recuperación es léxica.
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '@/db/schema';
import { DOCUMENTOS_NORMATIVOS, fragmentarPorArticulos } from '@/modules/asistente-normativo';

interface EntradaManifiesto {
  id: string;
  fechaDescarga: string;
  hashSha256: string;
}

export async function indexarNormativa(url: string): Promise<void> {
  const manifiesto = JSON.parse(
    readFileSync('data/normativa/manifiesto.json', 'utf8'),
  ) as EntradaManifiesto[];
  const pool = new Pool({ connectionString: url });
  const db = drizzle({ client: pool, schema });
  try {
    const resumen = await db.transaction(async (tx) => {
      const conteo: string[] = [];
      for (const doc of DOCUMENTOS_NORMATIVOS) {
        const entrada = manifiesto.find((m) => m.id === doc.id);
        if (!entrada) throw new Error(`${doc.id} no está en data/normativa/manifiesto.json`);
        const fragmentos = fragmentarPorArticulos(
          readFileSync(`data/normativa/${doc.id}.txt`, 'utf8'),
        );
        const fila = {
          titulo: doc.titulo,
          norma: doc.norma,
          entidad: doc.entidad,
          urlOficial: doc.urlOficial,
          fechaDescarga: entrada.fechaDescarga,
          hashSha256: entrada.hashSha256,
        };
        await tx
          .insert(schema.documentoNormativo)
          .values({ id: doc.id, ...fila })
          .onConflictDoUpdate({ target: schema.documentoNormativo.id, set: fila });
        await tx
          .delete(schema.fragmentoNormativo)
          .where(eq(schema.fragmentoNormativo.documentoId, doc.id));
        await tx.insert(schema.fragmentoNormativo).values(
          fragmentos.map((f) => ({
            documentoId: doc.id,
            orden: f.orden,
            articulo: f.articulo,
            texto: f.texto,
          })),
        );
        conteo.push(`${doc.id} (${fragmentos.length})`);
      }
      return conteo;
    });
    console.warn(`Índice normativo: ${resumen.join(', ')}.`);
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = process.env.DATABASE_URL ?? 'postgres://siembra:siembra@localhost:54329/siembra';
  indexarNormativa(url).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
