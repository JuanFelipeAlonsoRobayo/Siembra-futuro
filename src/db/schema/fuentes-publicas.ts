import { sql } from 'drizzle-orm';
import {
  check,
  char,
  date,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { estadoSnapshotEnum } from './comunes';

/** Catálogo DIVIPOLA (DANE) normalizado a 5 dígitos (ADR-002, ADR-007). */
export const municipio = pgTable(
  'municipio',
  {
    codigoDane: char('codigo_dane', { length: 5 }).primaryKey(),
    nombre: text('nombre').notNull(),
    codigoDepartamento: char('codigo_departamento', { length: 2 }).notNull(),
    departamento: text('departamento').notNull(),
  },
  (t) => [
    check('municipio_codigo_dane_formato', sql`${t.codigoDane} ~ '^[0-9]{5}$'`),
    check(
      'municipio_departamento_coherente',
      sql`left(${t.codigoDane}, 2) = ${t.codigoDepartamento}`,
    ),
    index('municipio_nombre_idx').on(t.nombre),
  ],
);

/** Registro de cada carga de un dataset público (ADR-007): trazabilidad y fecha de corte. */
export const datasetSnapshot = pgTable(
  'dataset_snapshot',
  {
    id: serial('id').primaryKey(),
    fuente: varchar('fuente', { length: 60 }).notNull(),
    datasetId: varchar('dataset_id', { length: 120 }).notNull(),
    fechaCorte: date('fecha_corte').notNull(),
    hashSha256: char('hash_sha256', { length: 64 }).notNull(),
    filas: integer('filas').notNull(),
    estado: estadoSnapshotEnum('estado').notNull(),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('dataset_snapshot_fuente_idx').on(t.fuente, t.fechaCorte.desc()),
    check('dataset_snapshot_filas_no_negativas', sql`${t.filas} >= 0`),
  ],
);
