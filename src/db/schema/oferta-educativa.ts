import { sql } from 'drizzle-orm';
import {
  char,
  check,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  varchar,
} from 'drizzle-orm/pg-core';
import { modalidadEnum, nivelFormacionEnum, sectorEnum } from './comunes';
import { datasetSnapshot, municipio } from './fuentes-publicas';

/** Resultado agregado Saber 11 por establecimiento y periodo (RF-03). */
export const colegioSaber11 = pgTable(
  'colegio_saber11',
  {
    codigoDaneSede: varchar('codigo_dane_sede', { length: 15 }).notNull(),
    periodoIcfes: varchar('periodo_icfes', { length: 10 }).notNull(),
    codigoDaneMunicipio: char('codigo_dane_municipio', { length: 5 })
      .notNull()
      .references(() => municipio.codigoDane),
    nombre: text('nombre').notNull(),
    sector: sectorEnum('sector').notNull(),
    puntajeGlobal: numeric('puntaje_global', { precision: 5, scale: 2, mode: 'number' }).notNull(),
    numeroEvaluados: integer('numero_evaluados'),
    fuente: varchar('fuente', { length: 120 }).notNull(),
    datasetSnapshotId: integer('dataset_snapshot_id').references(() => datasetSnapshot.id),
  },
  (t) => [
    primaryKey({ columns: [t.codigoDaneSede, t.periodoIcfes] }),
    check('colegio_puntaje_rango', sql`${t.puntajeGlobal} BETWEEN 0 AND 500`),
    // NFR-02: consulta por municipio ordenada por puntaje.
    index('colegio_municipio_puntaje_idx').on(t.codigoDaneMunicipio, t.puntajeGlobal.desc()),
  ],
);

/** Programa de educación superior SNIES ofrecido en un municipio (RF-04). */
export const programaSuperior = pgTable(
  'programa_superior',
  {
    codigoSnies: varchar('codigo_snies', { length: 12 }).notNull(),
    codigoDaneMunicipio: char('codigo_dane_municipio', { length: 5 })
      .notNull()
      .references(() => municipio.codigoDane),
    institucion: text('institucion').notNull(),
    nombrePrograma: text('nombre_programa').notNull(),
    nivelFormacion: nivelFormacionEnum('nivel_formacion').notNull(),
    modalidad: modalidadEnum('modalidad').notNull(),
    sector: sectorEnum('sector').notNull(),
    fuente: varchar('fuente', { length: 120 }).notNull(),
    datasetSnapshotId: integer('dataset_snapshot_id').references(() => datasetSnapshot.id),
  },
  (t) => [
    primaryKey({ columns: [t.codigoSnies, t.codigoDaneMunicipio] }),
    // NFR-02: filtros de RF-04.
    index('programa_filtros_idx').on(
      t.codigoDaneMunicipio,
      t.sector,
      t.nivelFormacion,
      t.modalidad,
    ),
  ],
);
