import { sql } from 'drizzle-orm';
import {
  char,
  date,
  index,
  integer,
  pgTable,
  serial,
  text,
  varchar,
  vector,
} from 'drizzle-orm/pg-core';
import { tsvector } from './comunes';

/** Documento normativo oficial descargado para el índice RAG (RF-06, ADR-005). */
export const documentoNormativo = pgTable('documento_normativo', {
  id: varchar('id', { length: 60 }).primaryKey(),
  titulo: text('titulo').notNull(),
  norma: text('norma').notNull(),
  entidad: text('entidad').notNull(),
  urlOficial: text('url_oficial').notNull(),
  fechaDescarga: date('fecha_descarga').notNull(),
  hashSha256: char('hash_sha256', { length: 64 }).notNull(),
});

/** Fragmento literal de una norma, con embedding (modo Gemini) y tsvector (modo extractivo). */
export const fragmentoNormativo = pgTable(
  'fragmento_normativo',
  {
    id: serial('id').primaryKey(),
    documentoId: varchar('documento_id', { length: 60 })
      .notNull()
      .references(() => documentoNormativo.id, { onDelete: 'cascade' }),
    orden: integer('orden').notNull(),
    articulo: varchar('articulo', { length: 120 }),
    texto: text('texto').notNull(),
    embedding: vector('embedding', { dimensions: 768 }),
    tsv: tsvector('tsv').generatedAlwaysAs(
      sql`to_tsvector('spanish', coalesce(articulo, '') || ' ' || texto)`,
    ),
  },
  (t) => [
    index('fragmento_embedding_hnsw_idx').using('hnsw', t.embedding.op('vector_cosine_ops')),
    index('fragmento_tsv_gin_idx').using('gin', t.tsv),
    index('fragmento_documento_idx').on(t.documentoId, t.orden),
  ],
);
