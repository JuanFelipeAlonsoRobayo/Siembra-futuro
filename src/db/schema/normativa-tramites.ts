import { sql } from 'drizzle-orm';
import { check, date, integer, pgTable, text, varchar } from 'drizzle-orm/pg-core';
import { aplicaASexoEnum, unidadEdadEnum } from './comunes';

/**
 * Copia consultable del catálogo versionado de los 8 TramiteNormativo (RF-02).
 * Fuente de verdad: src/modules/normativa-tramites/domain/catalogo-tramites.ts (se carga con el seed).
 */
export const reglaTramite = pgTable(
  'regla_tramite',
  {
    codigo: varchar('codigo', { length: 60 }).primaryKey(),
    orden: integer('orden').notNull(),
    nombre: text('nombre').notNull(),
    entidad: text('entidad').notNull(),
    rangoMin: integer('rango_min').notNull(),
    rangoMax: integer('rango_max').notNull(),
    unidad: unidadEdadEnum('unidad').notNull(),
    aplicaASexo: aplicaASexoEnum('aplica_a_sexo').notNull(),
    norma: text('norma').notNull(),
    urlOficial: text('url_oficial').notNull(),
    versionCatalogo: varchar('version_catalogo', { length: 20 }).notNull(),
    fechaVerificacion: date('fecha_verificacion').notNull(),
  },
  (t) => [
    check('regla_rango_valido', sql`${t.rangoMin} >= 0 AND ${t.rangoMin} <= ${t.rangoMax}`),
    check('regla_url_https', sql`${t.urlOficial} LIKE 'https://%'`),
  ],
);
